import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { SubscriptionTier, User } from '@/types'

interface SubscriptionLimits {
  maxSessions: number
  maxScreenshots: number
  maxTasks: number
  maxStorageGB: number
  maxTeamMembers: number
  screenshotInterval: number // in seconds
  aiAnalysis: boolean
  advancedReports: boolean
  apiAccess: boolean
  prioritySupport: boolean
  customIntegrations: boolean
  dataRetentionDays: number
}

interface SubscriptionUsage {
  sessions: number
  screenshots: number
  tasks: number
  storageGB: number
  teamMembers: number
}

interface SubscriptionInfo {
  tier: SubscriptionTier
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  currentPeriodStart: Date | null
  currentPeriodEnd: Date | null
  cancelAtPeriodEnd: boolean
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  trialEndsAt: Date | null
}

interface UseSubscriptionReturn {
  subscription: SubscriptionInfo | null
  limits: SubscriptionLimits
  usage: SubscriptionUsage
  isLoading: boolean
  error: Error | null
  checkLimit: (feature: keyof SubscriptionLimits) => boolean
  isWithinLimit: (feature: keyof SubscriptionUsage, value?: number) => boolean
  percentageUsed: (feature: keyof SubscriptionUsage) => number
  canUpgrade: boolean
  canDowngrade: boolean
  upgradeSubscription: (tier: SubscriptionTier) => Promise<void>
  cancelSubscription: () => Promise<void>
  refreshUsage: () => Promise<void>
}

const SUBSCRIPTION_LIMITS: Record<SubscriptionTier, SubscriptionLimits> = {
  free: {
    maxSessions: 10,
    maxScreenshots: 100,
    maxTasks: 20,
    maxStorageGB: 1,
    maxTeamMembers: 1,
    screenshotInterval: 300, // 5 minutes
    aiAnalysis: false,
    advancedReports: false,
    apiAccess: false,
    prioritySupport: false,
    customIntegrations: false,
    dataRetentionDays: 7
  },
  pro: {
    maxSessions: 100,
    maxScreenshots: 5000,
    maxTasks: 200,
    maxStorageGB: 50,
    maxTeamMembers: 1,
    screenshotInterval: 60, // 1 minute
    aiAnalysis: true,
    advancedReports: true,
    apiAccess: true,
    prioritySupport: false,
    customIntegrations: false,
    dataRetentionDays: 90
  },
  team: {
    maxSessions: -1, // unlimited
    maxScreenshots: -1, // unlimited
    maxTasks: -1, // unlimited
    maxStorageGB: 500,
    maxTeamMembers: 10,
    screenshotInterval: 30, // 30 seconds
    aiAnalysis: true,
    advancedReports: true,
    apiAccess: true,
    prioritySupport: true,
    customIntegrations: true,
    dataRetentionDays: 365
  }
}

export function useSubscription(): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [usage, setUsage] = useState<SubscriptionUsage>({
    sessions: 0,
    screenshots: 0,
    tasks: 0,
    storageGB: 0,
    teamMembers: 1
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  
  const supabase = createClient()

  // Get current subscription limits based on tier
  const limits = subscription 
    ? SUBSCRIPTION_LIMITS[subscription.tier]
    : SUBSCRIPTION_LIMITS.free

  // Fetch subscription info
  const fetchSubscription = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Get user profile with subscription info
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()

      if (profileError) throw profileError

      // Get subscription details if exists
      if (profile.stripe_subscription_id) {
        const { data: subData, error: subError } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (subError && subError.code !== 'PGRST116') throw subError

        if (subData) {
          setSubscription({
            tier: subData.tier as SubscriptionTier,
            status: subData.status,
            currentPeriodStart: subData.current_period_start ? new Date(subData.current_period_start) : null,
            currentPeriodEnd: subData.current_period_end ? new Date(subData.current_period_end) : null,
            cancelAtPeriodEnd: subData.cancel_at_period_end || false,
            stripeCustomerId: profile.stripe_customer_id,
            stripeSubscriptionId: profile.stripe_subscription_id,
            trialEndsAt: subData.trial_ends_at ? new Date(subData.trial_ends_at) : null
          })
        }
      } else {
        // Default to free tier
        setSubscription({
          tier: profile.subscription_tier || 'free',
          status: 'active',
          currentPeriodStart: null,
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          stripeCustomerId: null,
          stripeSubscriptionId: null,
          trialEndsAt: null
        })
      }
    } catch (err) {
      console.error('Error fetching subscription:', err)
      setError(err instanceof Error ? err : new Error('Failed to fetch subscription'))
    }
  }, [supabase])

  // Fetch current usage
  const fetchUsage = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Get current period dates
      const now = new Date()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

      // Fetch session count
      const { count: sessionCount } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString())

      // Fetch screenshot count
      const { count: screenshotCount } = await supabase
        .from('screenshots')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString())

      // Fetch task count
      const { count: taskCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // Calculate storage usage
      const { data: storageData } = await supabase
        .from('screenshots')
        .select('file_size')
        .eq('user_id', user.id)

      const totalBytes = storageData?.reduce((acc, item) => acc + (item.file_size || 0), 0) || 0
      const storageGB = totalBytes / (1024 * 1024 * 1024)

      // Get team member count
      const { count: teamCount } = await supabase
        .from('team_members')
        .select('*', { count: 'exact', head: true })
        .eq('team_id', user.id) // Assuming user.id is team owner

      setUsage({
        sessions: sessionCount || 0,
        screenshots: screenshotCount || 0,
        tasks: taskCount || 0,
        storageGB: Math.round(storageGB * 100) / 100,
        teamMembers: (teamCount || 0) + 1 // +1 for the owner
      })
    } catch (err) {
      console.error('Error fetching usage:', err)
      setError(err instanceof Error ? err : new Error('Failed to fetch usage'))
    }
  }, [supabase])

  // Check if a feature is available
  const checkLimit = useCallback((feature: keyof SubscriptionLimits): boolean => {
    const value = limits[feature]
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    return false
  }, [limits])

  // Check if within usage limit
  const isWithinLimit = useCallback((feature: keyof SubscriptionUsage, additionalValue: number = 0): boolean => {
    const currentUsage = usage[feature] + additionalValue
    const limit = limits[`max${feature.charAt(0).toUpperCase() + feature.slice(1)}` as keyof SubscriptionLimits] as number
    
    if (limit === -1) return true // Unlimited
    return currentUsage <= limit
  }, [usage, limits])

  // Calculate percentage used
  const percentageUsed = useCallback((feature: keyof SubscriptionUsage): number => {
    const currentUsage = usage[feature]
    const limitKey = `max${feature.charAt(0).toUpperCase() + feature.slice(1)}` as keyof SubscriptionLimits
    const limit = limits[limitKey] as number
    
    if (limit === -1) return 0 // Unlimited
    if (limit === 0) return 100 // No access
    
    return Math.min(Math.round((currentUsage / limit) * 100), 100)
  }, [usage, limits])

  // Check if can upgrade/downgrade
  const canUpgrade = subscription?.tier !== 'team'
  const canDowngrade = subscription?.tier !== 'free'

  // Upgrade subscription
  const upgradeSubscription = useCallback(async (newTier: SubscriptionTier) => {
    setError(null)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Call API to create Stripe checkout session
      const response = await fetch('/api/subscriptions/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: newTier })
      })

      if (!response.ok) throw new Error('Failed to upgrade subscription')

      const { checkoutUrl } = await response.json()
      
      // Redirect to Stripe Checkout
      if (checkoutUrl) {
        window.location.href = checkoutUrl
      }
    } catch (err) {
      console.error('Error upgrading subscription:', err)
      setError(err instanceof Error ? err : new Error('Failed to upgrade'))
      throw err
    }
  }, [supabase])

  // Cancel subscription
  const cancelSubscription = useCallback(async () => {
    setError(null)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const response = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      if (!response.ok) throw new Error('Failed to cancel subscription')

      // Update local state
      setSubscription(prev => prev ? {
        ...prev,
        cancelAtPeriodEnd: true
      } : null)

      await fetchSubscription()
    } catch (err) {
      console.error('Error canceling subscription:', err)
      setError(err instanceof Error ? err : new Error('Failed to cancel'))
      throw err
    }
  }, [supabase, fetchSubscription])

  // Refresh usage data
  const refreshUsage = useCallback(async () => {
    setIsLoading(true)
    await Promise.all([
      fetchSubscription(),
      fetchUsage()
    ])
    setIsLoading(false)
  }, [fetchSubscription, fetchUsage])

  // Initial load
  useEffect(() => {
    refreshUsage()
  }, [])

  // Set up interval to refresh usage every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUsage()
    }, 5 * 60 * 1000)

    return () => clearInterval(interval)
  }, [fetchUsage])

  return {
    subscription,
    limits,
    usage,
    isLoading,
    error,
    checkLimit,
    isWithinLimit,
    percentageUsed,
    canUpgrade,
    canDowngrade,
    upgradeSubscription,
    cancelSubscription,
    refreshUsage
  }
}