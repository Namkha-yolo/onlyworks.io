import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CleanupRequest {
  userId?: string
  daysToKeep?: number
  mode: 'dry-run' | 'execute'
  cleanupType: 'old-data' | 'orphaned-files' | 'exceeded-quota' | 'all'
}

interface CleanupResult {
  filesDeleted: number
  storageFreed: number // in bytes
  sessionsDeleted: number
  screenshotsDeleted: number
  errors: string[]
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
      daysToKeep = 30, 
      mode = 'dry-run',
      cleanupType = 'old-data'
    } = await req.json() as CleanupRequest

    console.log(`Running storage cleanup: ${cleanupType} in ${mode} mode`)

    const result: CleanupResult = {
      filesDeleted: 0,
      storageFreed: 0,
      sessionsDeleted: 0,
      screenshotsDeleted: 0,
      errors: []
    }

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)
    const cutoffDateStr = cutoffDate.toISOString()

    // Clean up old data
    if (cleanupType === 'old-data' || cleanupType === 'all') {
      try {
        // Find old screenshots
        let screenshotQuery = supabaseClient
          .from('screenshots')
          .select('id, file_path, thumbnail_path, file_size')
          .lt('captured_at', cutoffDateStr)

        if (userId) {
          screenshotQuery = screenshotQuery.eq('user_id', userId)
        }

        const { data: oldScreenshots, error: screenshotError } = await screenshotQuery

        if (screenshotError) throw screenshotError

        if (oldScreenshots && oldScreenshots.length > 0) {
          console.log(`Found ${oldScreenshots.length} old screenshots to clean up`)

          // Calculate storage to be freed
          const storageToFree = oldScreenshots.reduce((sum, s) => sum + (s.file_size || 0), 0)
          result.storageFreed += storageToFree

          if (mode === 'execute') {
            // Delete files from storage
            const filePaths = oldScreenshots.flatMap(s => {
              const paths = [s.file_path]
              if (s.thumbnail_path) paths.push(s.thumbnail_path)
              return paths
            })

            // Batch delete from storage (max 1000 at a time)
            for (let i = 0; i < filePaths.length; i += 1000) {
              const batch = filePaths.slice(i, i + 1000)
              const { error: deleteError } = await supabaseClient
                .storage
                .from('screenshots')
                .remove(batch)

              if (deleteError) {
                result.errors.push(`Storage delete error: ${deleteError.message}`)
              } else {
                result.filesDeleted += batch.length
              }
            }

            // Delete database records
            const { error: dbDeleteError } = await supabaseClient
              .from('screenshots')
              .delete()
              .in('id', oldScreenshots.map(s => s.id))

            if (dbDeleteError) {
              result.errors.push(`Database delete error: ${dbDeleteError.message}`)
            } else {
              result.screenshotsDeleted = oldScreenshots.length
            }
          } else {
            // Dry run - just count
            result.screenshotsDeleted = oldScreenshots.length
            result.filesDeleted = oldScreenshots.length
          }
        }

        // Find old sessions without screenshots
        let sessionQuery = supabaseClient
          .from('sessions')
          .select('id')
          .lt('started_at', cutoffDateStr)
          .eq('total_screenshots', 0)

        if (userId) {
          sessionQuery = sessionQuery.eq('user_id', userId)
        }

        const { data: oldSessions, error: sessionError } = await sessionQuery

        if (sessionError) throw sessionError

        if (oldSessions && oldSessions.length > 0 && mode === 'execute') {
          const { error: sessionDeleteError } = await supabaseClient
            .from('sessions')
            .delete()
            .in('id', oldSessions.map(s => s.id))

          if (sessionDeleteError) {
            result.errors.push(`Session delete error: ${sessionDeleteError.message}`)
          } else {
            result.sessionsDeleted = oldSessions.length
          }
        } else if (oldSessions) {
          result.sessionsDeleted = oldSessions.length
        }

      } catch (error) {
        result.errors.push(`Old data cleanup error: ${error.message}`)
      }
    }

    // Clean up orphaned files
    if (cleanupType === 'orphaned-files' || cleanupType === 'all') {
      try {
        // List all files in storage
        const { data: storageFiles, error: listError } = await supabaseClient
          .storage
          .from('screenshots')
          .list('', { 
            limit: 10000,
            offset: 0 
          })

        if (listError) throw listError

        if (storageFiles && storageFiles.length > 0) {
          // Get all file paths from database
          const { data: dbScreenshots, error: dbError } = await supabaseClient
            .from('screenshots')
            .select('file_path, thumbnail_path')

          if (dbError) throw dbError

          const dbPaths = new Set(
            dbScreenshots?.flatMap(s => {
              const paths = [s.file_path]
              if (s.thumbnail_path) paths.push(s.thumbnail_path)
              return paths
            }) || []
          )

          // Find orphaned files
          const orphanedFiles = storageFiles.filter(file => !dbPaths.has(file.name))

          if (orphanedFiles.length > 0) {
            console.log(`Found ${orphanedFiles.length} orphaned files`)

            const orphanedSize = orphanedFiles.reduce((sum, f) => sum + (f.metadata?.size || 0), 0)
            result.storageFreed += orphanedSize

            if (mode === 'execute') {
              const orphanedPaths = orphanedFiles.map(f => f.name)
              
              // Batch delete orphaned files
              for (let i = 0; i < orphanedPaths.length; i += 1000) {
                const batch = orphanedPaths.slice(i, i + 1000)
                const { error: deleteError } = await supabaseClient
                  .storage
                  .from('screenshots')
                  .remove(batch)

                if (deleteError) {
                  result.errors.push(`Orphaned file delete error: ${deleteError.message}`)
                } else {
                  result.filesDeleted += batch.length
                }
              }
            } else {
              result.filesDeleted += orphanedFiles.length
            }
          }
        }
      } catch (error) {
        result.errors.push(`Orphaned files cleanup error: ${error.message}`)
      }
    }

    // Clean up users exceeding quota
    if (cleanupType === 'exceeded-quota' || cleanupType === 'all') {
      try {
        // Get subscription limits
        const quotaLimits = {
          free: { storageGB: 1, dailyScreenshots: 100 },
          pro: { storageGB: 25, dailyScreenshots: 1000 },
          team: { storageGB: 100, dailyScreenshots: 5000 }
        }

        // Find users exceeding their storage quota
        const { data: users, error: userError } = await supabaseClient
          .from('users')
          .select('id, subscription_tier')

        if (userError) throw userError

        for (const user of users || []) {
          const limit = quotaLimits[user.subscription_tier]
          const maxBytes = limit.storageGB * 1024 * 1024 * 1024

          // Calculate user's current storage usage
          const { data: userScreenshots, error: usageError } = await supabaseClient
            .from('screenshots')
            .select('id, file_path, file_size, captured_at')
            .eq('user_id', user.id)
            .order('captured_at', { ascending: false })

          if (usageError) continue

          const totalUsage = userScreenshots?.reduce((sum, s) => sum + (s.file_size || 0), 0) || 0

          if (totalUsage > maxBytes) {
            console.log(`User ${user.id} exceeds quota: ${totalUsage} > ${maxBytes}`)

            // Delete oldest screenshots until under quota
            let currentUsage = totalUsage
            const toDelete = []

            for (let i = userScreenshots.length - 1; i >= 0 && currentUsage > maxBytes; i--) {
              const screenshot = userScreenshots[i]
              toDelete.push(screenshot)
              currentUsage -= screenshot.file_size || 0
            }

            if (toDelete.length > 0 && mode === 'execute') {
              // Delete excess files
              const paths = toDelete.map(s => s.file_path)
              const { error: deleteError } = await supabaseClient
                .storage
                .from('screenshots')
                .remove(paths)

              if (!deleteError) {
                // Delete database records
                await supabaseClient
                  .from('screenshots')
                  .delete()
                  .in('id', toDelete.map(s => s.id))

                result.filesDeleted += toDelete.length
                result.screenshotsDeleted += toDelete.length
                result.storageFreed += toDelete.reduce((sum, s) => sum + (s.file_size || 0), 0)
              }
            } else {
              result.filesDeleted += toDelete.length
              result.screenshotsDeleted += toDelete.length
              result.storageFreed += toDelete.reduce((sum, s) => sum + (s.file_size || 0), 0)
            }
          }
        }
      } catch (error) {
        result.errors.push(`Quota cleanup error: ${error.message}`)
      }
    }

    // Format storage freed for readability
    const formatBytes = (bytes: number): string => {
      if (bytes === 0) return '0 Bytes'
      const k = 1024
      const sizes = ['Bytes', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return new Response(
      JSON.stringify({
        success: true,
        mode,
        message: mode === 'dry-run' 
          ? 'Cleanup simulation completed' 
          : 'Cleanup executed successfully',
        result: {
          ...result,
          storageFreedFormatted: formatBytes(result.storageFreed)
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in cleanup-storage function:', error)
    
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