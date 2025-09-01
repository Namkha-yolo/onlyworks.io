import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Session, SessionStatus } from '@/types'

interface UseSessionReturn {
  sessions: Session[]
  activeSession: Session | null
  isLoading: boolean
  error: Error | null
  createSession: (title: string, taskId?: string) => Promise<Session | null>
  updateSession: (sessionId: string, updates: Partial<Session>) => Promise<boolean>
  endSession: (sessionId: string) => Promise<boolean>
  pauseSession: (sessionId: string) => Promise<boolean>
  resumeSession: (sessionId: string) => Promise<boolean>
  deleteSession: (sessionId: string) => Promise<boolean>
  loadSessions: (filters?: SessionFilters) => Promise<void>
  getSessionStats: (sessionId: string) => Promise<SessionStats | null>
}

interface SessionFilters {
  status?: SessionStatus
  taskId?: string
  startDate?: string
  endDate?: string
  limit?: number
}

interface SessionStats {
  duration: number
  screenshotCount: number
  avgProductivity: number
  topActivities: string[]
  focusScore: number
}

export function useSession(): UseSessionReturn {
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSession, setActiveSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadSessions()
    setupRealtimeSubscription()

    return () => {
      supabase.channel('sessions').unsubscribe()
    }
  }, [])

  const setupRealtimeSubscription = () => {
    supabase
      .channel('sessions')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions'
        },
        (payload) => {
          handleRealtimeUpdate(payload)
        }
      )
      .subscribe()
  }

  const handleRealtimeUpdate = (payload: any) => {
    if (payload.eventType === 'INSERT') {
      setSessions(prev => [payload.new as Session, ...prev])
      if (payload.new.status === 'active') {
        setActiveSession(payload.new as Session)
      }
    } else if (payload.eventType === 'UPDATE') {
      setSessions(prev => 
        prev.map(s => s.id === payload.new.id ? payload.new as Session : s)
      )
      if (activeSession?.id === payload.new.id) {
        if (payload.new.status !== 'active') {
          setActiveSession(null)
        } else {
          setActiveSession(payload.new as Session)
        }
      }
    } else if (payload.eventType === 'DELETE') {
      setSessions(prev => prev.filter(s => s.id !== payload.old.id))
      if (activeSession?.id === payload.old.id) {
        setActiveSession(null)
      }
    }
  }

  const loadSessions = useCallback(async (filters?: SessionFilters) => {
    try {
      setIsLoading(true)
      setError(null)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let query = supabase
        .from('sessions')
        .select(`
          *,
          task:tasks(title, description),
          _count:screenshots(count)
        `)
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.taskId) {
        query = query.eq('task_id', filters.taskId)
      }

      if (filters?.startDate) {
        query = query.gte('started_at', filters.startDate)
      }

      if (filters?.endDate) {
        query = query.lte('started_at', filters.endDate)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      setSessions(data || [])

      // Find active session
      const active = data?.find(s => s.status === 'active') || null
      setActiveSession(active)

    } catch (err) {
      console.error('Error loading sessions:', err)
      setError(err as Error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const createSession = async (title: string, taskId?: string): Promise<Session | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('User not authenticated')

      // End any active sessions first
      if (activeSession) {
        await endSession(activeSession.id)
      }

      const { data, error } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          title,
          task_id: taskId || null,
          status: 'active',
          started_at: new Date().toISOString()
        })
        .select()
        .single()

      if (error) throw error

      const session = data as Session
      setActiveSession(session)
      setSessions(prev => [session, ...prev])

      return session
    } catch (err) {
      console.error('Error creating session:', err)
      setError(err as Error)
      return null
    }
  }

  const updateSession = async (
    sessionId: string, 
    updates: Partial<Session>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('sessions')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)

      if (error) throw error

      setSessions(prev =>
        prev.map(s => s.id === sessionId ? { ...s, ...updates } : s)
      )

      if (activeSession?.id === sessionId) {
        setActiveSession({ ...activeSession, ...updates })
      }

      return true
    } catch (err) {
      console.error('Error updating session:', err)
      setError(err as Error)
      return false
    }
  }

  const endSession = async (sessionId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('sessions')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)

      if (error) throw error

      if (activeSession?.id === sessionId) {
        setActiveSession(null)
      }

      setSessions(prev =>
        prev.map(s => 
          s.id === sessionId 
            ? { ...s, status: 'completed' as SessionStatus, ended_at: new Date().toISOString() }
            : s
        )
      )

      // Trigger report generation
      await generateSessionReport(sessionId)

      return true
    } catch (err) {
      console.error('Error ending session:', err)
      setError(err as Error)
      return false
    }
  }

  const pauseSession = async (sessionId: string): Promise<boolean> => {
    return updateSession(sessionId, { status: 'paused' })
  }

  const resumeSession = async (sessionId: string): Promise<boolean> => {
    return updateSession(sessionId, { status: 'active' })
  }

  const deleteSession = async (sessionId: string): Promise<boolean> => {
    try {
      // Delete associated screenshots first
      const { error: screenshotError } = await supabase
        .from('screenshots')
        .delete()
        .eq('session_id', sessionId)

      if (screenshotError) {
        console.warn('Error deleting screenshots:', screenshotError)
      }

      // Delete session
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('id', sessionId)

      if (error) throw error

      setSessions(prev => prev.filter(s => s.id !== sessionId))
      
      if (activeSession?.id === sessionId) {
        setActiveSession(null)
      }

      return true
    } catch (err) {
      console.error('Error deleting session:', err)
      setError(err as Error)
      return false
    }
  }

  const getSessionStats = async (sessionId: string): Promise<SessionStats | null> => {
    try {
      // Get session with screenshots
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .select(`
          *,
          screenshots(ai_analysis, captured_at)
        `)
        .eq('id', sessionId)
        .single()

      if (sessionError || !session) return null

      // Calculate duration
      const start = new Date(session.started_at).getTime()
      const end = session.ended_at 
        ? new Date(session.ended_at).getTime()
        : Date.now()
      const duration = Math.floor((end - start) / 1000) // in seconds

      // Process screenshots for stats
      const screenshots = session.screenshots || []
      const screenshotCount = screenshots.length

      let totalProductivity = 0
      let totalFocus = 0
      const activities = new Map<string, number>()

      screenshots.forEach((s: any) => {
        if (s.ai_analysis) {
          const analysis = s.ai_analysis
          totalProductivity += analysis.productivityScore || 0
          totalFocus += analysis.focusLevel || 0
          
          if (analysis.activity) {
            activities.set(
              analysis.activity,
              (activities.get(analysis.activity) || 0) + 1
            )
          }
        }
      })

      const avgProductivity = screenshotCount > 0 
        ? totalProductivity / screenshotCount 
        : 0
        
      const focusScore = screenshotCount > 0 
        ? totalFocus / screenshotCount 
        : 0

      const topActivities = Array.from(activities.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([activity]) => activity)

      return {
        duration,
        screenshotCount,
        avgProductivity,
        topActivities,
        focusScore
      }
    } catch (err) {
      console.error('Error getting session stats:', err)
      return null
    }
  }

  const generateSessionReport = async (sessionId: string) => {
    try {
      // Call API to generate report
      await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          type: 'session'
        })
      })
    } catch (err) {
      console.error('Error generating report:', err)
    }
  }

  return {
    sessions,
    activeSession,
    isLoading,
    error,
    createSession,
    updateSession,
    endSession,
    pauseSession,
    resumeSession,
    deleteSession,
    loadSessions,
    getSessionStats
  }
}