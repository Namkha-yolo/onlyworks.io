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
    const { taskId, title, description, priority, estimatedHours } = body

    if (!taskId && !title) {
      return NextResponse.json(
        { error: 'Task ID or title required' },
        { status: 400 }
      )
    }

    // If taskId provided, fetch task details
    let task = null
    if (taskId) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .eq('user_id', user.id)
        .single()

      if (error || !data) {
        return NextResponse.json(
          { error: 'Task not found' },
          { status: 404 }
        )
      }

      task = data

      // Check if already elaborated
      if (task.ai_elaborated_description) {
        return NextResponse.json({
          success: true,
          cached: true,
          elaboration: task.ai_elaborated_description,
          message: 'Task already has AI elaboration'
        })
      }
    }

    // Check daily AI limit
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
          error: `Daily AI limit reached (${limit} for ${userData?.subscription_tier} plan)`,
          upgradeRequired: true
        },
        { status: 429 }
      )
    }

    // Invoke AI elaboration
    const { data, error } = await supabase.functions.invoke('elaborate-task', {
      body: {
        taskId: taskId || 'temp-' + Date.now(),
        title: task?.title || title,
        description: task?.description || description,
        userId: user.id,
        priority: task?.priority || priority || 'medium',
        estimatedHours: task?.estimated_hours || estimatedHours
      }
    })

    if (error) {
      console.error('Elaboration error:', error)
      return NextResponse.json(
        { error: 'Failed to elaborate task' },
        { status: 500 }
      )
    }

    // If this was a new task (no taskId), create it
    if (!taskId && title) {
      const { data: newTask, error: createError } = await supabase
        .from('tasks')
        .insert({
          user_id: user.id,
          title,
          description,
          priority: priority || 'medium',
          estimated_hours: data.elaboration?.estimatedHours || estimatedHours,
          ai_elaborated_description: data.elaboration,
          status: 'pending',
          date: new Date().toISOString().split('T')[0]
        })
        .select()
        .single()

      if (createError) {
        console.error('Task creation error:', createError)
        return NextResponse.json(
          { error: 'Failed to create task' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        task: newTask,
        elaboration: data.elaboration,
        message: 'Task created and elaborated successfully'
      })
    }

    return NextResponse.json({
      success: true,
      elaboration: data.elaboration,
      message: 'Task elaborated successfully'
    })

  } catch (error) {
    console.error('Task elaboration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve task elaborations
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
    const taskId = searchParams.get('taskId')
    const date = searchParams.get('date')

    let query = supabase
      .from('tasks')
      .select('id, title, description, ai_elaborated_description, estimated_hours, priority, status')
      .eq('user_id', user.id)
      .not('ai_elaborated_description', 'is', null)

    if (taskId) {
      query = query.eq('id', taskId)
    }

    if (date) {
      query = query.eq('date', date)
    }

    query = query.order('created_at', { ascending: false })
      .limit(50)

    const { data: tasks, error: fetchError } = await query

    if (fetchError) {
      console.error('Fetch error:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch elaborated tasks' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      tasks: tasks || [],
      count: tasks?.length || 0
    })

  } catch (error) {
    console.error('Task fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
