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
    const { 
      date = new Date().toISOString().split('T')[0],
      type = 'daily',
      forceRegenerate = false
    } = body

    // Check if report already exists (unless force regenerate)
    if (!forceRegenerate && type === 'daily') {
      const { data: existingReport } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .single()

      if (existingReport) {
        return NextResponse.json({
          success: true,
          cached: true,
          report: existingReport,
          message: 'Report already exists'
        })
      }
    }

    // Check if user has any sessions for the date
    const { data: sessions, error: sessionError } = await supabase
      .from('sessions')
      .select('id')
      .eq('user_id', user.id)
      .gte('started_at', `${date}T00:00:00`)
      .lte('started_at', `${date}T23:59:59`)
      .limit(1)

    if (sessionError || !sessions || sessions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No sessions found for the specified date',
        noData: true
      })
    }

    // Invoke report generation
    const { data, error } = await supabase.functions.invoke('generate-report', {
      body: {
        userId: user.id,
        date,
        type
      }
    })

    if (error) {
      console.error('Report generation error:', error)
      return NextResponse.json(
        { error: 'Failed to generate report' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      report: data.report,
      message: 'Report generated successfully'
    })

  } catch (error) {
    console.error('Report generation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve reports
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
    const date = searchParams.get('date')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit') || '30')

    let query = supabase
      .from('daily_reports')
      .select('*')
      .eq('user_id', user.id)

    if (date) {
      query = query.eq('date', date)
    } else if (startDate && endDate) {
      query = query
        .gte('date', startDate)
        .lte('date', endDate)
    } else {
      // Default to last 30 days
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      query = query.gte('date', thirtyDaysAgo.toISOString().split('T')[0])
    }

    query = query
      .order('date', { ascending: false })
      .limit(limit)

    const { data: reports, error: fetchError } = await query

    if (fetchError) {
      console.error('Fetch error:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch reports' },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    const summary = {
      totalReports: reports?.length || 0,
      avgProductivity: 0,
      totalProductiveTime: 0,
      totalSessions: 0,
      bestDay: null as any,
      trend: 'stable' as 'improving' | 'declining' | 'stable'
    }

    if (reports && reports.length > 0) {
      // Average productivity
      summary.avgProductivity = reports.reduce((sum, r) => 
        sum + (r.avg_productivity_score || 0), 0) / reports.length

      // Total productive time
      summary.totalProductiveTime = reports.reduce((sum, r) => 
        sum + (r.total_productive_time || 0), 0)

      // Total sessions
      summary.totalSessions = reports.reduce((sum, r) => 
        sum + r.total_sessions, 0)

      // Best day
      summary.bestDay = reports.reduce((best, r) => 
        (r.avg_productivity_score || 0) > (best?.avg_productivity_score || 0) ? r : best
      , reports[0])

      // Calculate trend (compare first half to second half)
      if (reports.length >= 7) {
        const midPoint = Math.floor(reports.length / 2)
        const firstHalf = reports.slice(midPoint) // Older dates
        const secondHalf = reports.slice(0, midPoint) // Newer dates
        
        const firstAvg = firstHalf.reduce((sum, r) => 
          sum + (r.avg_productivity_score || 0), 0) / firstHalf.length
        const secondAvg = secondHalf.reduce((sum, r) => 
          sum + (r.avg_productivity_score || 0), 0) / secondHalf.length
        
        const change = ((secondAvg - firstAvg) / firstAvg) * 100
        
        if (change > 5) summary.trend = 'improving'
        else if (change < -5) summary.trend = 'declining'
      }
    }

    return NextResponse.json({
      success: true,
      reports: reports || [],
      summary
    })

  } catch (error) {
    console.error('Report fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}