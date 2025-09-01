import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BatchRequest {
  userId: string
  sessionId?: string
  screenshotIds?: string[]
  limit?: number
  priority?: 'high' | 'normal' | 'low'
}

interface ProcessingResult {
  screenshotId: string
  success: boolean
  productivityScore?: number
  error?: string
}

// Rate limiting configuration
const RATE_LIMITS = {
  high: { batchSize: 10, delayMs: 1000 },
  normal: { batchSize: 5, delayMs: 2000 },
  low: { batchSize: 3, delayMs: 5000 }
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
      screenshotIds, 
      limit = 20, 
      priority = 'normal' 
    } = await req.json() as BatchRequest

    console.log(`Starting batch processing for user ${userId}, priority: ${priority}`)

    // Get unprocessed screenshots
    let query = supabaseClient
      .from('screenshots')
      .select('id, file_path, session_id, task_id')
      .eq('user_id', userId)
      .eq('processed', false)
      .order('captured_at', { ascending: true })
      .limit(Math.min(limit, 50)) // Max 50 per batch

    if (sessionId) {
      query = query.eq('session_id', sessionId)
    }

    if (screenshotIds && screenshotIds.length > 0) {
      query = query.in('id', screenshotIds)
    }

    const { data: screenshots, error: fetchError } = await query

    if (fetchError) {
      throw new Error(`Failed to fetch screenshots: ${fetchError.message}`)
    }

    if (!screenshots || screenshots.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No unprocessed screenshots found',
          processed: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get rate limit settings based on priority
    const rateLimit = RATE_LIMITS[priority]
    const batches = []
    
    // Split screenshots into batches
    for (let i = 0; i < screenshots.length; i += rateLimit.batchSize) {
      batches.push(screenshots.slice(i, i + rateLimit.batchSize))
    }

    const results: ProcessingResult[] = []
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY is not configured')
    }

    // Process each batch with rate limiting
    for (const batch of batches) {
      const batchPromises = batch.map(async (screenshot) => {
        try {
          // Mark as processing started
          await supabaseClient
            .from('screenshots')
            .update({ processing_started_at: new Date().toISOString() })
            .eq('id', screenshot.id)

          // Download image
          const { data: imageData, error: downloadError } = await supabaseClient
            .storage
            .from('screenshots')
            .download(screenshot.file_path)

          if (downloadError) {
            throw new Error(`Download failed: ${downloadError.message}`)
          }

          // Convert to base64
          const arrayBuffer = await imageData.arrayBuffer()
          const base64Image = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))

          // Get task context if available
          let taskContext = ''
          if (screenshot.task_id) {
            const { data: task } = await supabaseClient
              .from('tasks')
              .select('title, description')
              .eq('id', screenshot.task_id)
              .single()
            
            if (task) {
              taskContext = `Task: ${task.title}. ${task.description || ''}`
            }
          }

          // Call Gemini API for analysis
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`
          
          const geminiResponse = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [
                  {
                    text: `Analyze this screenshot for productivity. ${taskContext}
                    
Return a JSON object:
{
  "productivityScore": 0-100,
  "activity": "brief description",
  "focusLevel": 0-100,
  "applications": ["app1", "app2"],
  "insights": ["insight1", "insight2"],
  "distractionLevel": 0-100,
  "categories": ["category1"],
  "workType": "coding|writing|research|communication|browsing|other"
}

Focus on: work relevance, focus indicators, distraction presence.`
                  },
                  {
                    inline_data: {
                      mime_type: "image/jpeg",
                      data: base64Image
                    }
                  }
                ]
              }],
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 512,
              }
            }),
          })

          if (!geminiResponse.ok) {
            throw new Error(`Gemini API error: ${geminiResponse.status}`)
          }

          const geminiData = await geminiResponse.json()
          const generatedText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text
          
          let analysis
          try {
            const cleanedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
            analysis = JSON.parse(cleanedText)
          } catch {
            // Fallback analysis
            analysis = {
              productivityScore: 50,
              activity: "Unable to analyze",
              focusLevel: 50,
              applications: [],
              insights: ["Analysis failed, using defaults"],
              distractionLevel: 50,
              categories: ["unknown"],
              workType: "other"
            }
          }

          // Update screenshot with analysis
          await supabaseClient
            .from('screenshots')
            .update({
              ai_analysis: analysis,
              processed: true,
              processing_completed_at: new Date().toISOString()
            })
            .eq('id', screenshot.id)

          results.push({
            screenshotId: screenshot.id,
            success: true,
            productivityScore: analysis.productivityScore
          })

        } catch (error) {
          console.error(`Error processing screenshot ${screenshot.id}:`, error)
          
          // Mark as failed
          await supabaseClient
            .from('screenshots')
            .update({
              processed: false,
              processing_completed_at: new Date().toISOString()
            })
            .eq('id', screenshot.id)

          results.push({
            screenshotId: screenshot.id,
            success: false,
            error: error.message
          })
        }
      })

      // Wait for batch to complete
      await Promise.all(batchPromises)

      // Rate limiting delay between batches
      if (batches.indexOf(batch) < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, rateLimit.delayMs))
      }
    }

    // Update session statistics if processing a specific session
    if (sessionId) {
      const successfulResults = results.filter(r => r.success && r.productivityScore)
      if (successfulResults.length > 0) {
        const avgScore = successfulResults.reduce((sum, r) => sum + (r.productivityScore || 0), 0) / successfulResults.length
        
        await supabaseClient
          .from('sessions')
          .update({
            avg_productivity_score: avgScore,
            updated_at: new Date().toISOString()
          })
          .eq('id', sessionId)
      }
    }

    // Update usage tracking
    const today = new Date().toISOString().split('T')[0]
    const { error: usageError } = await supabaseClient
      .from('usage_tracking')
      .upsert({
        user_id: userId,
        date: today,
        ai_analysis_count: results.filter(r => r.success).length
      }, {
        onConflict: 'user_id,date',
        ignoreDuplicates: false
      })

    if (usageError) {
      console.error('Failed to update usage tracking:', usageError)
    }

    // Calculate summary statistics
    const processed = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length
    const avgProductivity = processed > 0
      ? results
          .filter(r => r.success && r.productivityScore)
          .reduce((sum, r) => sum + (r.productivityScore || 0), 0) / processed
      : 0

    return new Response(
      JSON.stringify({
        success: true,
        message: `Batch processing completed`,
        processed,
        failed,
        total: screenshots.length,
        avgProductivity: avgProductivity.toFixed(1),
        results
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in process-batch function:', error)
    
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