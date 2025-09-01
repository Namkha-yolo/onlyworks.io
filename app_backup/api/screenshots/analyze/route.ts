import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { screenshotId, sessionId, mode = 'single' } = body

    if (!screenshotId && !sessionId) {
      return NextResponse.json(
        { error: 'Screenshot ID or Session ID required' },
        { status: 400 }
      )
    }

    // Check user's daily AI analysis limit
    const today = new Date().toISOString().split('T')[0]
    const { data: usageData } = await supabase
      .from('usage_tracking')
      .select('ai_analysis_count')
      .eq('user_id', user.id)
      .eq('date', today)
      .single()

    const { data: userData } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    const limits = {
      free: 50,
      pro: 500,
      team: 2000
    }

    const currentCount = usageData?.ai_analysis_count || 0
    const limit = limits[userData?.subscription_tier || 'free']

    if (currentCount >= limit) {
      return NextResponse.json(
        { 
          error: `Daily AI analysis limit reached (${limit} for ${userData?.subscription_tier} plan)`,
          upgradeRequired: true
        },
        { status: 429 }
      )
    }

    if (mode === 'batch' && sessionId) {
      // Batch processing for entire session
      const { data, error } = await supabase.functions.invoke('process-batch', {
        body: {
          userId: user.id,
          sessionId,
          limit: Math.min(limit - currentCount, 50), // Process up to 50 or remaining limit
          priority: userData?.subscription_tier === 'team' ? 'high' : 
                   userData?.subscription_tier === 'pro' ? 'normal' : 'low'
        }
      })

      if (error) {
        console.error('Batch processing error:', error)
        return NextResponse.json(
          { error: 'Failed to process batch' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        mode: 'batch',
        results: data
      })

    } else {
      // Single screenshot analysis
      if (!screenshotId) {
        return NextResponse.json(
          { error: 'Screenshot ID required for single analysis' },
          { status: 400 }
        )
      }

      // Get screenshot details
      const { data: screenshot, error: fetchError } = await supabase
        .from('screenshots')
        .select('*, sessions(task_id), tasks(title, description)')
        .eq('id', screenshotId)
        .eq('user_id', user.id)
        .single()

      if (fetchError || !screenshot) {
        return NextResponse.json(
          { error: 'Screenshot not found' },
          { status: 404 }
        )
      }

      // Check if already processed
      if (screenshot.processed && screenshot.ai_analysis) {
        return NextResponse.json({
          success: true,
          cached: true,
          analysis: screenshot.ai_analysis
        })
      }

      // Get task context
      let taskContext = undefined
      if (screenshot.tasks) {
        taskContext = `Task: ${screenshot.tasks.title}. ${screenshot.tasks.description || ''}`
      }

      // Invoke AI analysis
      const { data, error } = await supabase.functions.invoke('analyze-screenshot', {
        body: {
          screenshotId,
          sessionId: screenshot.session_id,
          userId: user.id,
          filePath: screenshot.file_path,
          taskContext
        }
      })

      if (error) {
        console.error('Analysis error:', error)
        return NextResponse.json(
          { error: 'Failed to analyze screenshot' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        analysis: data.analysis,
        screenshotId
      })
    }

  } catch (error) {
    console.error('Screenshot analysis error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve analysis results
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const screenshotId = searchParams.get('screenshotId')
    const sessionId = searchParams.get('sessionId')
    const onlyProcessed = searchParams.get('processed') === 'true'

    let query = supabase
      .from('screenshots')
      .select('id, ai_analysis, processed, captured_at, productivity_score:ai_analysis->productivityScore')
      .eq('user_id', user.id)

    if (screenshotId) {
      query = query.eq('id', screenshotId)
    } else if (sessionId) {
      query = query.eq('session_id', sessionId)
    }

    if (onlyProcessed) {
      query = query.eq('processed', true)
    }

    query = query.order('captured_at', { ascending: false })
      .limit(100)

    const { data: analyses, error: fetchError } = await query

    if (fetchError) {
      console.error('Fetch error:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch analyses' },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    const processedAnalyses = (analyses || []).filter(a => a.processed && a.ai_analysis)
    const avgProductivity = processedAnalyses.length > 0
      ? processedAnalyses.reduce((sum, a) => {
          const score = (a.ai_analysis as any)?.productivityScore || 0
          return sum + score
        }, 0) / processedAnalyses.length
      : 0

    return NextResponse.json({
      success: true,
      analyses: analyses || [],
      summary: {
        total: analyses?.length || 0,
        processed: processedAnalyses.length,
        avgProductivity: Math.round(avgProductivity)
      }
    })

  } catch (error) {
    console.error('Analysis fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}