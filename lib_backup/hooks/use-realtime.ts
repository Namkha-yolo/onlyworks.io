import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

type Tables = Database['public']['Tables']
type TableName = keyof Tables

interface UseRealtimeOptions<T extends TableName> {
  table: T
  filter?: string
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*'
  schema?: string
  enabled?: boolean
}

interface UseRealtimeReturn<T> {
  data: T[]
  isSubscribed: boolean
  error: Error | null
  refresh: () => Promise<void>
  subscribe: () => void
  unsubscribe: () => void
}

export function useRealtime<
  T extends TableName,
  Row = Tables[T]['Row']
>({
  table,
  filter,
  event = '*',
  schema = 'public',
  enabled = true
}: UseRealtimeOptions<T>): UseRealtimeReturn<Row> {
  const [data, setData] = useState<Row[]>([])
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  
  const channelRef = useRef<RealtimeChannel | null>(null)
  const supabase = createClient()

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      let query = supabase.from(table).select('*')
      
      if (filter) {
        // Parse filter string (e.g., "user_id=eq.123")
        const [column, operator, value] = filter.split(/[=.]/)
        if (column && operator && value) {
          query = query.filter(column, operator, value)
        }
      }

      const { data: result, error: fetchError } = await query
      
      if (fetchError) throw fetchError
      
      setData(result as Row[])
      setError(null)
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err instanceof Error ? err : new Error('Failed to fetch data'))
    }
  }, [table, filter, supabase])

  // Handle realtime changes
  const handleChange = useCallback((
    payload: RealtimePostgresChangesPayload<Row>
  ) => {
    console.log('Realtime change:', payload)
    
    if (payload.eventType === 'INSERT' && payload.new) {
      setData(prev => [...prev, payload.new as Row])
    } else if (payload.eventType === 'UPDATE' && payload.new) {
      setData(prev =>
        prev.map(item =>
          (item as any).id === (payload.new as any).id
            ? (payload.new as Row)
            : item
        )
      )
    } else if (payload.eventType === 'DELETE' && payload.old) {
      setData(prev =>
        prev.filter(item => (item as any).id !== (payload.old as any).id)
      )
    }
  }, [])

  // Subscribe to realtime changes
  const subscribe = useCallback(() => {
    if (channelRef.current || !enabled) return

    try {
      let channel = supabase.channel(`${table}_changes`)

      if (filter) {
        // Parse filter for channel subscription
        const [column, , value] = filter.split(/[=.]/)
        channel = channel.on(
          'postgres_changes',
          {
            event,
            schema,
            table,
            filter: `${column}=eq.${value}`
          },
          handleChange
        )
      } else {
        channel = channel.on(
          'postgres_changes',
          {
            event,
            schema,
            table
          },
          handleChange
        )
      }

      channel.subscribe((status) => {
        console.log('Subscription status:', status)
        setIsSubscribed(status === 'SUBSCRIBED')
      })

      channelRef.current = channel
    } catch (err) {
      console.error('Error subscribing:', err)
      setError(err instanceof Error ? err : new Error('Failed to subscribe'))
    }
  }, [table, filter, event, schema, enabled, handleChange, supabase])

  // Unsubscribe from realtime changes
  const unsubscribe = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
      setIsSubscribed(false)
    }
  }, [supabase])

  // Refresh data manually
  const refresh = useCallback(async () => {
    await fetchData()
  }, [fetchData])

  // Setup subscription on mount
  useEffect(() => {
    if (enabled) {
      fetchData()
      subscribe()
    }

    return () => {
      unsubscribe()
    }
  }, [enabled, fetchData, subscribe, unsubscribe])

  return {
    data,
    isSubscribed,
    error,
    refresh,
    subscribe,
    unsubscribe
  }
}

// Specialized hook for session updates
export function useSessionRealtime(sessionId?: string) {
  return useRealtime({
    table: 'sessions',
    filter: sessionId ? `id=eq.${sessionId}` : undefined,
    event: '*',
    enabled: !!sessionId
  })
}

// Specialized hook for task updates
export function useTasksRealtime(userId?: string) {
  return useRealtime({
    table: 'tasks',
    filter: userId ? `user_id=eq.${userId}` : undefined,
    event: '*',
    enabled: !!userId
  })
}

// Specialized hook for screenshot updates
export function useScreenshotsRealtime(sessionId?: string) {
  return useRealtime({
    table: 'screenshots',
    filter: sessionId ? `session_id=eq.${sessionId}` : undefined,
    event: '*',
    enabled: !!sessionId
  })
}

// Hook for presence (who's online)
interface PresenceState {
  userId: string
  email: string
  status: 'online' | 'away' | 'offline'
  lastSeen: string
}

export function usePresence(roomId: string = 'global') {
  const [presences, setPresences] = useState<PresenceState[]>([])
  const [myPresence, setMyPresence] = useState<PresenceState | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const setupPresence = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const channel = supabase.channel(roomId)
      
      const userPresence: PresenceState = {
        userId: user.id,
        email: user.email || '',
        status: 'online',
        lastSeen: new Date().toISOString()
      }

      channel
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState()
          const allPresences: PresenceState[] = []
          
          Object.keys(state).forEach(key => {
            // @ts-ignore - presence state typing
            const presences = state[key] as PresenceState[]
            allPresences.push(...presences)
          })
          
          setPresences(allPresences)
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
          console.log('User joined:', key, newPresences)
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          console.log('User left:', key, leftPresences)
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track(userPresence)
            setMyPresence(userPresence)
          }
        })

      channelRef.current = channel
    }

    setupPresence()

    // Update presence every 30 seconds
    const interval = setInterval(() => {
      if (channelRef.current && myPresence) {
        channelRef.current.track({
          ...myPresence,
          lastSeen: new Date().toISOString()
        })
      }
    }, 30000)

    return () => {
      clearInterval(interval)
      if (channelRef.current) {
        channelRef.current.untrack()
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [roomId, supabase])

  const updateStatus = useCallback(async (status: 'online' | 'away' | 'offline') => {
    if (channelRef.current && myPresence) {
      const updated = {
        ...myPresence,
        status,
        lastSeen: new Date().toISOString()
      }
      await channelRef.current.track(updated)
      setMyPresence(updated)
    }
  }, [myPresence])

  return {
    presences,
    myPresence,
    updateStatus,
    onlineCount: presences.filter(p => p.status === 'online').length
  }
}

// Hook for broadcast messages (notifications, alerts, etc.)
interface BroadcastMessage {
  type: 'notification' | 'alert' | 'update'
  payload: any
  timestamp: string
  sender?: string
}

export function useBroadcast(
  channelName: string,
  onMessage?: (message: BroadcastMessage) => void
) {
  const [messages, setMessages] = useState<BroadcastMessage[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const supabase = createClient()

  const sendMessage = useCallback(async (
    type: BroadcastMessage['type'],
    payload: any
  ) => {
    if (!channelRef.current) return

    const message: BroadcastMessage = {
      type,
      payload,
      timestamp: new Date().toISOString()
    }

    await channelRef.current.send({
      type: 'broadcast',
      event: 'message',
      payload: message
    })
  }, [])

  useEffect(() => {
    const channel = supabase.channel(channelName)

    channel
      .on('broadcast', { event: 'message' }, ({ payload }) => {
        const message = payload as BroadcastMessage
        setMessages(prev => [...prev, message])
        onMessage?.(message)
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [channelName, onMessage, supabase])

  return {
    messages,
    isConnected,
    sendMessage,
    clearMessages: () => setMessages([])
  }
}