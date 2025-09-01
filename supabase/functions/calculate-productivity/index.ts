import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CalculationRequest {
  userId: string
  sessionId?: string
  dateRange?: {
    start: string
    end: string
  }
  groupBy?: 'hour' | 'day' | 'week' | 'month'
}

interface ProductivityMetrics {
  overallScore: number
  focusScore: number
  consistencyScore: number
  distractionScore: number
  peakHours: { hour: number; productivity: number }[]
  lowHours: { hour: number; productivity: number }[]
  topApplications: { name: string; time: number; productive: boolean }[]
  workPatterns: {
    averageSessionLength: number
    sessionsPerDay: number
    breakFrequency: number
    deepWorkPercentage: number
  }
  trends: {
    direction: 'improving' | 'declining' | 'stable'
    changePercentage: number
    projection: number
  }
  recommendations: string[]
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { 
      userId, 
      sessionId, 
      dateRange,
      groupBy = 'day'
    } = await req.json() as CalculationRequest

    console.log(`Calculating productivity for user ${userId}`)

    // Determine date range
    let startDate: string
    let endDate: string

    if (dateRange) {
      startDate = dateRange.start
      endDate = dateRange.end
    } else {
      // Default to last 7 days
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 7)
      startDate = start.toISOString().split('T')[0]
      endDate = end.toISOString().split('T')[0]
    }

    // Fetch screenshots with AI analysis
    let screenshotQuery = supabaseClient
      .from('screenshots')
      .select('*, sessions(started_at, ended_at)')
      .eq('user_id', userId)
      .gte('captured_at', `${startDate}T00:00:00`)
      .lte('captured_at', `${endDate}T23:59:59`)
      .eq('processed', true)
      .not('ai_analysis', 'is', null)
      .order('captured_at', { ascending: true })

    if (sessionId) {
      screenshotQuery = screenshotQuery.eq('session_id', sessionId)
    }

    const { data: screenshots, error: screenshotError } = await screenshotQuery

    if (screenshotError) {
      throw new Error(`Failed to fetch screenshots: ${screenshotError.message}`)
    }

    if (!screenshots || screenshots.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No data available for the specified period',
          metrics: null
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize metrics collectors
    const productivityScores: number[] = []
    const focusScores: number[] = []
    const distractionScores: number[] = []
    const hourlyProductivity: Map<number, number[]> = new Map()
    const applicationUsage: Map<string, { time: number; scores: number[] }> = new Map()
    const sessionLengths: number[] = []
    const dailyScores: Map<string, number[]> = new Map()

    // Process each screenshot
    screenshots.forEach(screenshot => {
      const analysis = screenshot.ai_analysis as any
      if (!analysis) return

      // Collect scores
      productivityScores.push(analysis.productivityScore || 0)
      focusScores.push(analysis.focusLevel || 0)
      distractionScores.push(analysis.distractionLevel || 0)

      // Track hourly patterns
      const hour = new Date(screenshot.captured_at).getHours()
      if (!hourlyProductivity.has(hour)) {
        hourlyProductivity.set(hour, [])
      }
      hourlyProductivity.get(hour)?.push(analysis.productivityScore || 0)

      // Track daily patterns
      const day = new Date(screenshot.captured_at).toISOString().split('T')[0]
      if (!dailyScores.has(day)) {
        dailyScores.set(day, [])
      }
      dailyScores.get(day)?.push(analysis.productivityScore || 0)

      // Track application usage
      if (analysis.applications && Array.isArray(analysis.applications)) {
        analysis.applications.forEach((app: string) => {
          const current = applicationUsage.get(app) || { time: 0, scores: [] }
          current.time += 1 // Each screenshot represents time
          current.scores.push(analysis.productivityScore || 0)
          applicationUsage.set(app, current)
        })
      }
    })

    // Calculate session metrics
    const sessions = new Map<string, any>()
    screenshots.forEach(s => {
      if (s.sessions) {
        sessions.set(s.session_id, s.sessions)
      }
    })

    sessions.forEach(session => {
      if (session.started_at && session.ended_at) {
        const duration = new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()
        sessionLengths.push(duration / 60000) // Convert to minutes
      }
    })

    // Calculate overall metrics
    const calculateAverage = (scores: number[]) => 
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0

    const overallScore = calculateAverage(productivityScores)
    const focusScore = calculateAverage(focusScores)
    const distractionScore = calculateAverage(distractionScores)

    // Calculate consistency score (lower variance = higher consistency)
    const variance = productivityScores.length > 1
      ? productivityScores.reduce((sum, score) => {
          const diff = score - overallScore
          return sum + diff * diff
        }, 0) / productivityScores.length
      : 0
    const consistencyScore = Math.max(0, 100 - Math.sqrt(variance) * 2)

    // Find peak and low productivity hours
    const hourlyAverages = Array.from(hourlyProductivity.entries())
      .map(([hour, scores]) => ({
        hour,
        productivity: calculateAverage(scores)
      }))
      .sort((a, b) => b.productivity - a.productivity)

    const peakHours = hourlyAverages.slice(0, 3)
    const lowHours = hourlyAverages.slice(-3).reverse()

    // Process application usage
    const topApplications = Array.from(applicationUsage.entries())
      .map(([name, data]) => ({
        name,
        time: data.time * 30, // Convert to seconds (30s per screenshot)
        productive: calculateAverage(data.scores) >= 60
      }))
      .sort((a, b) => b.time - a.time)
      .slice(0, 10)

    // Calculate work patterns
    const averageSessionLength = calculateAverage(sessionLengths)
    const uniqueDays = new Set(screenshots.map(s => 
      new Date(s.captured_at).toISOString().split('T')[0]
    )).size
    const sessionsPerDay = sessions.size / Math.max(uniqueDays, 1)
    
    // Calculate deep work percentage (sessions with >70% productivity)
    const deepWorkSessions = Array.from(sessions.values()).filter(session => {
      const sessionScreenshots = screenshots.filter(s => s.session_id === session.id)
      const avgScore = calculateAverage(
        sessionScreenshots.map(s => (s.ai_analysis as any)?.productivityScore || 0)
      )
      return avgScore >= 70
    }).length
    const deepWorkPercentage = sessions.size > 0 
      ? (deepWorkSessions / sessions.size) * 100 
      : 0

    // Calculate breaks (gaps between screenshots > 10 minutes)
    let breakCount = 0
    for (let i = 1; i < screenshots.length; i++) {
      const gap = new Date(screenshots[i].captured_at).getTime() - 
                  new Date(screenshots[i - 1].captured_at).getTime()
      if (gap > 10 * 60 * 1000) { // 10 minutes
        breakCount++
      }
    }
    const breakFrequency = screenshots.length > 0 ? breakCount / screenshots.length : 0

    // Calculate trends
    const dailyAverages = Array.from(dailyScores.entries())
      .map(([date, scores]) => ({
        date,
        score: calculateAverage(scores)
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    let trend: 'improving' | 'declining' | 'stable' = 'stable'
    let changePercentage = 0
    let projection = overallScore

    if (dailyAverages.length >= 3) {
      const firstHalf = dailyAverages.slice(0, Math.floor(dailyAverages.length / 2))
      const secondHalf = dailyAverages.slice(Math.floor(dailyAverages.length / 2))
      
      const firstAvg = calculateAverage(firstHalf.map(d => d.score))
      const secondAvg = calculateAverage(secondHalf.map(d => d.score))
      
      changePercentage = ((secondAvg - firstAvg) / Math.max(firstAvg, 1)) * 100
      
      if (changePercentage > 5) trend = 'improving'
      else if (changePercentage < -5) trend = 'declining'
      
      // Simple linear projection
      projection = Math.min(100, Math.max(0, secondAvg + (secondAvg - firstAvg)))
    }

    // Generate recommendations
    const recommendations: string[] = []

    if (overallScore < 50) {
      recommendations.push('Consider using time-blocking to improve focus')
      recommendations.push('Try the Pomodoro technique for better productivity')
    }

    if (distractionScore > 40) {
      recommendations.push('Minimize distractions by closing unnecessary tabs and apps')
      recommendations.push('Use website blockers during focus hours')
    }

    if (consistencyScore < 60) {
      recommendations.push('Work on maintaining consistent productivity throughout the day')
      recommendations.push('Establish a regular work routine')
    }

    if (deepWorkPercentage < 30) {
      recommendations.push('Increase deep work sessions for complex tasks')
      recommendations.push('Schedule dedicated focus time without interruptions')
    }

    if (breakFrequency < 0.1) {
      recommendations.push('Take more regular breaks to maintain energy')
      recommendations.push('Follow the 20-20-20 rule for eye health')
    }

    if (peakHours.length > 0) {
      const peakHour = peakHours[0].hour
      recommendations.push(`Schedule important tasks during your peak hours (around ${peakHour}:00)`)
    }

    if (trend === 'declining') {
      recommendations.push('Review recent changes in work habits or environment')
      recommendations.push('Consider adjusting your work schedule or approach')
    }

    const metrics: ProductivityMetrics = {
      overallScore: Math.round(overallScore),
      focusScore: Math.round(focusScore),
      consistencyScore: Math.round(consistencyScore),
      distractionScore: Math.round(distractionScore),
      peakHours,
      lowHours,
      topApplications,
      workPatterns: {
        averageSessionLength: Math.round(averageSessionLength),
        sessionsPerDay: Math.round(sessionsPerDay * 10) / 10,
        breakFrequency: Math.round(breakFrequency * 100) / 100,
        deepWorkPercentage: Math.round(deepWorkPercentage)
      },
      trends: {
        direction: trend,
        changePercentage: Math.round(changePercentage * 10) / 10,
        projection: Math.round(projection)
      },
      recommendations: recommendations.slice(0, 5) // Limit to 5 recommendations
    }

    // Store calculated metrics for caching
    if (!sessionId) {
      const today = new Date().toISOString().split('T')[0]
      await supabaseClient
        .from('daily_reports')
        .upsert({
          user_id: userId,
          date: today,
          avg_productivity_score: overallScore,
          ai_insights: recommendations
        }, {
          onConflict: 'user_id,date',
          ignoreDuplicates: false
        })
    }

    return new Response(
      JSON.stringify({
        success: true,
        metrics,
        dataPoints: screenshots.length,
        dateRange: { start: startDate, end: endDate }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in calculate-productivity function:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'An unexpected error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})