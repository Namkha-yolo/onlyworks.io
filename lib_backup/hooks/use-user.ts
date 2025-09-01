import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User as AuthUser } from '@supabase/supabase-js'
import type { User, UserPreferences } from '@/types'

interface UseUserReturn {
  user: User | null
  authUser: AuthUser | null
  preferences: UserPreferences | null
  isLoading: boolean
  error: Error | null
  refetch: () => Promise<void>
  updateProfile: (updates: Partial<User>) => Promise<boolean>
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<boolean>
  signOut: () => Promise<void>
}

export function useUser(): UseUserReturn {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadUser()

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          await loadUser()
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
          setAuthUser(null)
          setPreferences(null)
          router.push('/login')
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const loadUser = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Get authenticated user
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()

      if (authError || !authUser) {
        setUser(null)
        setAuthUser(null)
        setPreferences(null)
        return
      }

      setAuthUser(authUser)

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (profileError) {
        // If profile doesn't exist, create it
        if (profileError.code === 'PGRST116') {
          const { data: newProfile, error: createError } = await supabase
            .from('users')
            .insert({
              id: authUser.id,
              email: authUser.email!,
              full_name: authUser.user_metadata?.full_name || null,
              avatar_url: authUser.user_metadata?.avatar_url || null,
            })
            .select()
            .single()

          if (createError) {
            throw createError
          }

          setUser(newProfile as User)
        } else {
          throw profileError
        }
      } else {
        setUser(profile as User)
      }

      // Get user preferences
      const { data: prefs, error: prefsError } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', authUser.id)
        .single()

      if (!prefsError && prefs) {
        setPreferences({
          theme: prefs.theme || 'system',
          screenshotInterval: prefs.screenshot_interval || 30,
          autoStartRecording: prefs.auto_start_recording || false,
          showFloatingWidget: prefs.show_floating_widget || true,
          notifications: {
            breakReminders: prefs.break_reminders || true,
            productivityAlerts: prefs.productivity_alerts || true,
            dailyReports: prefs.daily_reports || true,
            weeklyReports: prefs.weekly_reports || false,
          }
        })
      }
    } catch (err) {
      console.error('Error loading user:', err)
      setError(err as Error)
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (updates: Partial<User>): Promise<boolean> => {
    if (!user) return false

    try {
      const { error } = await supabase
        .from('users')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

      if (error) throw error

      // Update local state
      setUser({ ...user, ...updates })
      return true
    } catch (err) {
      console.error('Error updating profile:', err)
      setError(err as Error)
      return false
    }
  }

  const updatePreferences = async (updates: Partial<UserPreferences>): Promise<boolean> => {
    if (!user) return false

    try {
      // Map preferences to database columns
      const dbUpdates: any = {}
      
      if (updates.theme !== undefined) dbUpdates.theme = updates.theme
      if (updates.screenshotInterval !== undefined) dbUpdates.screenshot_interval = updates.screenshotInterval
      if (updates.autoStartRecording !== undefined) dbUpdates.auto_start_recording = updates.autoStartRecording
      if (updates.showFloatingWidget !== undefined) dbUpdates.show_floating_widget = updates.showFloatingWidget
      
      if (updates.notifications) {
        if (updates.notifications.breakReminders !== undefined) 
          dbUpdates.break_reminders = updates.notifications.breakReminders
        if (updates.notifications.productivityAlerts !== undefined) 
          dbUpdates.productivity_alerts = updates.notifications.productivityAlerts
        if (updates.notifications.dailyReports !== undefined) 
          dbUpdates.daily_reports = updates.notifications.dailyReports
        if (updates.notifications.weeklyReports !== undefined) 
          dbUpdates.weekly_reports = updates.notifications.weeklyReports
      }

      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: user.id,
          ...dbUpdates,
          updated_at: new Date().toISOString()
        })

      if (error) throw error

      // Update local state
      setPreferences(prev => ({
        ...prev!,
        ...updates,
        notifications: {
          ...prev?.notifications!,
          ...updates.notifications
        }
      }))

      return true
    } catch (err) {
      console.error('Error updating preferences:', err)
      setError(err as Error)
      return false
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      setUser(null)
      setAuthUser(null)
      setPreferences(null)
      router.push('/login')
    } catch (err) {
      console.error('Error signing out:', err)
      setError(err as Error)
    }
  }

  return {
    user,
    authUser,
    preferences,
    isLoading,
    error,
    refetch: loadUser,
    updateProfile,
    updatePreferences,
    signOut
  }
}