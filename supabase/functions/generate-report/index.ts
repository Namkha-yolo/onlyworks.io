import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ReportRequest {
  userId: string
  date: string
  type: 'daily' | 'weekly' | 'monthly'
}

interface Activity {
  name: string
  duration: number
  productivity_score: number
  percentage: number
}

interface DailyReportData {
  total_productive_time: number
  total_sessions: number
  avg_productivity_score: number
  top_activities: Activity[]
  strengths: string[]
  improvement_areas: string[]
  ai_insights: string[]
  motivational_quote: string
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

    const { userId, date, type = 'daily' } = await req.json() as ReportRequest

    console.log(`Generating ${type} report for user ${userId} on ${date}`)

    // Get all sessions for the date
    const { data: sessions, error: sessionsError } = await supabaseClient
      .from('sessions')
      .select('*, screenshots(*)')
      .eq('user_id', userId)
      .gte('started_at', `${date}T00:00:00`)
      .lte('started_at', `${date}T23:59:59`)

    if (sessionsError) {
      throw new Error(`Failed to fetch sessions: ${sessionsError.message}`)
    }

    if (!sessions || sessions.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          report: null,
          message: 'No sessions found for this date'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    }

    // Calculate metrics
    let totalProductiveMinutes = 0
    let totalScreenshots = 0
    let productivityScores: number[] = []
    let activities: Map<string, { duration: number, scores: number[] }> = new Map()
    let allInsights: string[] = []
    let applications: Map<string, number> = new Map()

    for (const session of sessions) {
      // Calculate session duration
      if (session.ended_at) {
        const duration = new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()
        totalProductiveMinutes += Math.floor(duration / 60000)
      }

      // Process screenshots
      if (session.screenshots && Array.isArray(session.screenshots)) {
        totalScreenshots += session.screenshots.length
        
        for (const screenshot of session.screenshots) {
          if (screenshot.ai_analysis) {
            const analysis = screenshot.ai_analysis as any
            
            // Collect productivity scores
            if (analysis.productivityScore) {
              productivityScores.push(analysis.productivityScore)
            }

            // Collect activities
            if (analysis.activity) {
              const existing = activities.get(analysis.activity) || { duration: 0, scores: [] }
              existing.duration += 1 // Each screenshot represents time
              existing.scores.push(analysis.productivityScore || 0)
              activities.set(analysis.activity, existing)
            }

            // Collect insights
            if (analysis.insights && Array.isArray(analysis.insights)) {
              allInsights.push(...analysis.insights)
            }

            // Collect applications
            if (analysis.applications && Array.isArray(analysis.applications)) {
              for (const app of analysis.applications) {
                applications.set(app, (applications.get(app) || 0) + 1)
              }
            }
          }
        }
      }
    }

    // Calculate average productivity score
    const avgProductivityScore = productivityScores.length > 0
      ? productivityScores.reduce((a, b) => a + b, 0) / productivityScores.length
      : 0

    // Get top activities
    const topActivities: Activity[] = Array.from(activities.entries())
      .map(([name, data]) => ({
        name,
        duration: data.duration * 30, // Convert to seconds (30s per screenshot)
        productivity_score: data.scores.length > 0 
          ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length 
          : 0,
        percentage: 0 // Will calculate after
      }))
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5)

    // Calculate percentages
    const totalActivityTime = topActivities.reduce((sum, a) => sum + a.duration, 0)
    topActivities.forEach(activity => {
      activity.percentage = totalActivityTime > 0 
        ? Math.round((activity.duration / totalActivityTime) * 100) 
        : 0
    })

    // Generate AI insights using Gemini
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    let aiInsights: string[] = []
    let strengths: string[] = []
    let improvementAreas: string[] = []
    let motivationalQuote = ''

    if (geminiApiKey) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`

      const prompt = `Based on this productivity data, provide insights and recommendations:

Date: ${date}
Average Productivity Score: ${avgProductivityScore.toFixed(1)}%
Total Productive Time: ${totalProductiveMinutes} minutes
Total Sessions: ${sessions.length}
Top Activities: ${topActivities.map(a => `${a.name} (${a.productivity_score.toFixed(0)}%)`).join(', ')}
Most Used Applications: ${Array.from(applications.entries()).slice(0, 5).map(([app, count]) => app).join(', ')}

Provide a JSON response with:
{
  "insights": [
    "Specific insight about the work pattern 1",
    "Specific insight about the work pattern 2",
    "Specific insight about the work pattern 3"
  ],
  "strengths": [
    "Identified strength 1",
    "Identified strength 2",
    "Identified strength 3"
  ],
  "improvementAreas": [
    "Area for improvement 1",
    "Area for improvement 2"
  ],
  "motivationalQuote": "A relevant motivational quote for productivity"
}

Make insights specific, actionable, and encouraging. Focus on patterns and practical advice.`

      try {
        const geminiResponse = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.8,
              maxOutputTokens: 1024,
            }
          }),
        })

        if (geminiResponse.ok) {
          const geminiData = await geminiResponse.json()
          const generatedText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text
          
          if (generatedText) {
            try {
              const cleanedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
              const aiResponse = JSON.parse(cleanedText)
              
              aiInsights = aiResponse.insights || []
              strengths = aiResponse.strengths || []
              improvementAreas = aiResponse.improvementAreas || []
              motivationalQuote = aiResponse.motivationalQuote || ''
            } catch (e) {
              console.error('Failed to parse AI response:', e)
            }
          }
        }
      } catch (e) {
        console.error('AI insight generation failed:', e)
      }
    }

    // Fallback insights if AI fails
    if (aiInsights.length === 0) {
      if (avgProductivityScore >= 80) {
        aiInsights = [
          'Excellent focus and productivity today!',
          'You maintained deep work sessions effectively',
          'Your task completion rate is impressive'
        ]
        strengths = [
          'Strong focus on productive tasks',
          'Minimal distractions detected',
          'Consistent work patterns'
        ]
      } else if (avgProductivityScore >= 60) {
        aiInsights = [
          'Good productivity with room for optimization',
          'Consider batching similar tasks together',
          'Try to minimize context switching'
        ]
        strengths = [
          'Steady work progress',
          'Good session management'
        ]
        improvementAreas = [
          'Reduce time on low-priority activities',
          'Consider time-blocking for deep work'
        ]
      } else {
        aiInsights = [
          'Focus on establishing consistent work patterns',
          'Try the Pomodoro technique for better focus',
          'Identify and eliminate major distractions'
        ]
        improvementAreas = [
          'Increase focused work sessions',
          'Minimize multitasking',
          'Set clearer daily priorities'
        ]
      }

      motivationalQuote = avgProductivityScore >= 60 
        ? "Excellence is not a destination; it's a continuous journey that never ends."
        : "Every expert was once a beginner. Start today, improve tomorrow."
    }

    // Prepare report data
    const reportData: DailyReportData = {
      total_productive_time: totalProductiveMinutes,
      total_sessions: sessions.length,
      avg_productivity_score: avgProductivityScore,
      top_activities: topActivities,
      strengths,
      improvement_areas: improvementAreas,
      ai_insights: aiInsights,
      motivational_quote: motivationalQuote
    }

    // Save or update the daily report
    const { error: upsertError } = await supabaseClient
      .from('daily_reports')
      .upsert({
        user_id: userId,
        date,
        ...reportData,
        created_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,date'
      })

    if (upsertError) {
      console.error('Failed to save report:', upsertError)
      // Continue anyway - report was generated
    }

    return new Response(
      JSON.stringify({
        success: true,
        report: reportData,
        message: 'Report generated successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in generate-report function:', error)
    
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