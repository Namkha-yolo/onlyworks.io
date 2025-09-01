import { createClient } from '@/lib/supabase/client'
import { createClient as createServerClient } from '@/lib/supabase/server'
import type { User, Session } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { 
  AUTH_COOKIE_NAME, 
  SESSION_TIMEOUT, 
  REMEMBER_ME_DURATION,
  SUBSCRIPTION_TIERS 
} from '@/lib/constants'

interface AuthError {
  message: string
  code?: string
}

interface AuthResponse<T = any> {
  data?: T
  error?: AuthError
}

// Client-side auth helpers
export const clientAuth = {
  /**
   * Get the current user from client-side
   */
  async getUser(): Promise<User | null> {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user
  },

  /**
   * Get the current session from client-side
   */
  async getSession(): Promise<Session | null> {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session
  },

  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string, rememberMe: boolean = false): Promise<AuthResponse<Session>> {
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      if (rememberMe && data.session) {
        // Set a longer-lived cookie for remember me
        await this.setRememberMeCookie(data.session.access_token)
      }

      return { data: data.session }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, metadata?: Record<string, any>): Promise<AuthResponse<User>> {
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: data.user }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Sign in with OAuth provider
   */
  async signInWithProvider(provider: 'google' | 'github' | 'discord'): Promise<AuthResponse<boolean>> {
    const supabase = createClient()
    
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: true }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Sign out
   */
  async signOut(): Promise<AuthResponse<boolean>> {
    const supabase = createClient()
    
    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      // Clear remember me cookie
      await this.clearRememberMeCookie()

      return { data: true }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Reset password
   */
  async resetPassword(email: string): Promise<AuthResponse<boolean>> {
    const supabase = createClient()
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: true }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Update password
   */
  async updatePassword(newPassword: string): Promise<AuthResponse<User>> {
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: data.user }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Update user metadata
   */
  async updateUser(updates: Record<string, any>): Promise<AuthResponse<User>> {
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: updates,
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: data.user }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Verify OTP
   */
  async verifyOTP(email: string, token: string): Promise<AuthResponse<Session>> {
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email',
      })

      if (error) {
        return { error: { message: error.message, code: error.name } }
      }

      return { data: data.session }
    } catch (err) {
      return { error: { message: 'An unexpected error occurred' } }
    }
  },

  /**
   * Set remember me cookie
   */
  async setRememberMeCookie(token: string): Promise<void> {
    document.cookie = `${AUTH_COOKIE_NAME}=${token}; max-age=${REMEMBER_ME_DURATION / 1000}; path=/; secure; samesite=lax`
  },

  /**
   * Clear remember me cookie
   */
  async clearRememberMeCookie(): Promise<void> {
    document.cookie = `${AUTH_COOKIE_NAME}=; max-age=0; path=/; secure; samesite=lax`
  },

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const user = await this.getUser()
    return !!user
  },

  /**
   * Get user's subscription tier
   */
  async getSubscriptionTier(): Promise<string> {
    const supabase = createClient()
    const user = await this.getUser()
    
    if (!user) return 'free'

    const { data } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    return data?.subscription_tier || 'free'
  },

  /**
   * Check if user has access to a feature
   */
  async hasFeatureAccess(feature: string): Promise<boolean> {
    const tier = await this.getSubscriptionTier()
    const tierConfig = SUBSCRIPTION_TIERS[tier.toUpperCase() as keyof typeof SUBSCRIPTION_TIERS]
    
    if (!tierConfig) return false

    // Check if feature is in the tier's features list
    return tierConfig.features.some(f => 
      f.toLowerCase().includes(feature.toLowerCase())
    )
  },
}

// Server-side auth helpers
export const serverAuth = {
  /**
   * Get the current user from server-side
   */
  async getUser(): Promise<User | null> {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user
  },

  /**
   * Get the current session from server-side
   */
  async getSession(): Promise<Session | null> {
    const supabase = await createServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session
  },

  /**
   * Require authentication or redirect
   */
  async requireAuth(redirectTo: string = '/login'): Promise<User> {
    const user = await this.getUser()
    
    if (!user) {
      redirect(redirectTo)
    }

    return user
  },

  /**
   * Require specific subscription tier or redirect
   */
  async requireSubscription(tier: 'pro' | 'team', redirectTo: string = '/dashboard/settings'): Promise<User> {
    const user = await this.requireAuth()
    const supabase = await createServerClient()

    const { data } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    const userTier = data?.subscription_tier || 'free'

    // Check if user has required tier or higher
    const tierOrder = { free: 0, pro: 1, team: 2 }
    const requiredLevel = tierOrder[tier]
    const userLevel = tierOrder[userTier as keyof typeof tierOrder] || 0

    if (userLevel < requiredLevel) {
      redirect(redirectTo)
    }

    return user
  },

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const user = await this.getUser()
    return !!user
  },

  /**
   * Get user's subscription tier
   */
  async getSubscriptionTier(): Promise<string> {
    const supabase = await createServerClient()
    const user = await this.getUser()
    
    if (!user) return 'free'

    const { data } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    return data?.subscription_tier || 'free'
  },

  /**
   * Check if user has permission
   */
  async hasPermission(permission: string): Promise<boolean> {
    const user = await this.getUser()
    if (!user) return false

    const supabase = await createServerClient()
    const { data } = await supabase
      .from('user_permissions')
      .select('permission')
      .eq('user_id', user.id)
      .eq('permission', permission)
      .single()

    return !!data
  },

  /**
   * Log activity
   */
  async logActivity(action: string, metadata?: Record<string, any>): Promise<void> {
    const user = await this.getUser()
    if (!user) return

    const supabase = await createServerClient()
    await supabase.from('activity_logs').insert({
      user_id: user.id,
      action,
      metadata,
      ip_address: await this.getIpAddress(),
      user_agent: await this.getUserAgent(),
    })
  },

  /**
   * Get user's IP address
   */
  async getIpAddress(): Promise<string | null> {
    // This would need to be implemented based on your hosting setup
    // For now, return null
    return null
  },

  /**
   * Get user agent
   */
  async getUserAgent(): Promise<string | null> {
    // This would need to be implemented based on your setup
    // For now, return null
    return null
  },
}

// Session management utilities
export const sessionUtils = {
  /**
   * Check if session is expired
   */
  isSessionExpired(session: Session): boolean {
    if (!session?.expires_at) return true
    
    const expiresAt = new Date(session.expires_at).getTime()
    const now = Date.now()
    
    return now >= expiresAt
  },

  /**
   * Check if session needs refresh
   */
  shouldRefreshSession(session: Session): boolean {
    if (!session?.expires_at) return false
    
    const expiresAt = new Date(session.expires_at).getTime()
    const now = Date.now()
    const timeUntilExpiry = expiresAt - now
    
    // Refresh if less than 5 minutes until expiry
    return timeUntilExpiry < 5 * 60 * 1000
  },

  /**
   * Calculate session duration
   */
  getSessionDuration(session: Session): number {
    if (!session?.expires_at) return 0
    
    const expiresAt = new Date(session.expires_at).getTime()
    const now = Date.now()
    
    return Math.max(0, expiresAt - now)
  },

  /**
   * Format session duration for display
   */
  formatSessionDuration(duration: number): string {
    const hours = Math.floor(duration / (60 * 60 * 1000))
    const minutes = Math.floor((duration % (60 * 60 * 1000)) / (60 * 1000))
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    
    return `${minutes}m`
  },
}

// Password validation utilities
export const passwordUtils = {
  /**
   * Validate password strength
   */
  validatePassword(password: string): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number')
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  },

  /**
   * Calculate password strength
   */
  getPasswordStrength(password: string): {
    score: number
    label: string
    color: string
  } {
    let score = 0

    if (password.length >= 8) score++
    if (password.length >= 12) score++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^a-zA-Z\d]/.test(password)) score++

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong']
    const colors = ['red', 'orange', 'yellow', 'blue', 'green']

    return {
      score,
      label: labels[score] || 'Very Weak',
      color: colors[score] || 'red',
    }
  },
}

// Export all utilities
export default {
  client: clientAuth,
  server: serverAuth,
  session: sessionUtils,
  password: passwordUtils,
}