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

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('screenshot') as File
    const sessionId = formData.get('sessionId') as string
    const taskId = formData.get('taskId') as string | null
    const triggerType = formData.get('triggerType') as 'periodic' | 'activity' | 'manual'

    if (!file || !sessionId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Invalid file type. Only images are allowed.' },
        { status: 400 }
      )
    }

    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      )
    }

    // Check user's daily screenshot limit
    const today = new Date().toISOString().split('T')[0]
    const { data: usageData } = await supabase
      .from('usage_tracking')
      .select('screenshots_count')
      .eq('user_id', user.id)
      .eq('date', today)
      .single()

    const { data: userData } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    const limits = {
      free: 100,
      pro: 1000,
      team: 5000
    }

    const currentCount = usageData?.screenshots_count || 0
    const limit = limits[userData?.subscription_tier || 'free']

    if (currentCount >= limit) {
      return NextResponse.json(
        { error: `Daily screenshot limit reached (${limit} for ${userData?.subscription_tier} plan)` },
        { status: 429 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const fileExt = file.name.split('.').pop() || 'webp'
    const fileName = `${user.id}/${sessionId}/${timestamp}-${triggerType}.${fileExt}`

    // Convert File to ArrayBuffer then to Uint8Array
    const arrayBuffer = await file.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('screenshots')
      .upload(fileName, uint8Array, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload screenshot' },
        { status: 500 }
      )
    }

    // Create screenshot record in database
    const { data: screenshot, error: dbError } = await supabase
      .from('screenshots')
      .insert({
        session_id: sessionId,
        user_id: user.id,
        task_id: taskId,
        file_path: uploadData.path,
        file_size: file.size,
        trigger_type: triggerType,
        processed: false
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      // Try to delete the uploaded file
      await supabase.storage.from('screenshots').remove([uploadData.path])
      
      return NextResponse.json(
        { error: 'Failed to save screenshot record' },
        { status: 500 }
      )
    }

    // Update usage tracking
    await supabase.rpc('increment_usage', {
      p_user_id: user.id,
      p_date: today,
      p_screenshots: 1,
      p_storage_mb: Math.round(file.size / (1024 * 1024))
    })

    // Update session screenshot count
    await supabase.rpc('increment_session_screenshots', {
      p_session_id: sessionId
    })

    // Trigger AI analysis asynchronously
    // We'll use Supabase Edge Function for this
    const { error: functionError } = await supabase.functions.invoke('analyze-screenshot', {
      body: {
        screenshotId: screenshot.id,
        sessionId: sessionId,
        userId: user.id,
        filePath: uploadData.path,
        taskContext: taskId ? await getTaskContext(supabase, taskId) : undefined
      }
    })

    if (functionError) {
      console.error('Failed to trigger AI analysis:', functionError)
      // Don't fail the upload, just log the error
    }

    return NextResponse.json({
      success: true,
      screenshot: {
        id: screenshot.id,
        path: uploadData.path,
        size: file.size,
        triggerType
      },
      message: 'Screenshot uploaded successfully'
    })

  } catch (error) {
    console.error('Screenshot upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to get task context
async function getTaskContext(supabase: any, taskId: string): Promise<string | undefined> {
  const { data: task } = await supabase
    .from('tasks')
    .select('title, description')
    .eq('id', taskId)
    .single()

  if (task) {
    return `Task: ${task.title}. ${task.description || ''}`
  }
  return undefined
}

// GET endpoint to retrieve screenshot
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
    const screenshotId = searchParams.get('id')
    const sessionId = searchParams.get('sessionId')

    if (!screenshotId && !sessionId) {
      return NextResponse.json(
        { error: 'Screenshot ID or Session ID required' },
        { status: 400 }
      )
    }

    let query = supabase
      .from('screenshots')
      .select('*')
      .eq('user_id', user.id)

    if (screenshotId) {
      query = query.eq('id', screenshotId)
    } else if (sessionId) {
      query = query.eq('session_id', sessionId)
        .order('captured_at', { ascending: false })
        .limit(50)
    }

    const { data: screenshots, error: fetchError } = await query

    if (fetchError) {
      console.error('Fetch error:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch screenshots' },
        { status: 500 }
      )
    }

    // Generate signed URLs for the screenshots
    const screenshotsWithUrls = await Promise.all(
      (screenshots || []).map(async (screenshot) => {
        const { data: urlData } = supabase.storage
          .from('screenshots')
          .getPublicUrl(screenshot.file_path)

        return {
          ...screenshot,
          url: urlData?.publicUrl
        }
      })
    )

    return NextResponse.json({
      success: true,
      screenshots: screenshotsWithUrls
    })

  } catch (error) {
    console.error('Screenshot fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}