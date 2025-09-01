// lib/auth/providers.ts

import { createClient } from '@/lib/supabase/client';
import { Provider } from '@supabase/supabase-js';

// ============================================================================
// Types
// ============================================================================

export interface AuthProvider {
  id: Provider;
  name: string;
  displayName: string;
  icon: string;
  color: string;
  scopes?: string[];
  enabled: boolean;
  description?: string;
}

export interface AuthConfig {
  providers: AuthProvider[];
  redirectTo: string;
  emailRedirectTo?: string;
  enableEmailAuth: boolean;
  enableMagicLink: boolean;
  enableOTP: boolean;
  requireEmailVerification: boolean;
  allowRegistration: boolean;
  sessionDuration: number;
  persistSession: boolean;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
  user: AuthUser;
}

export interface AuthUser {
  id: string;
  email?: string;
  phone?: string;
  created_at: string;
  updated_at?: string;
  app_metadata: Record<string, any>;
  user_metadata: Record<string, any>;
  identities?: AuthIdentity[];
  factors?: AuthFactor[];
}

export interface AuthIdentity {
  id: string;
  user_id: string;
  identity_data: Record<string, any>;
  provider: string;
  created_at: string;
  last_sign_in_at: string;
  updated_at?: string;
}

export interface AuthFactor {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'verified' | 'unverified';
  friendly_name?: string;
  factor_type: 'totp' | 'sms';
}

export interface SocialAuthOptions {
  provider: Provider;
  scopes?: string[];
  redirectTo?: string;
  queryParams?: Record<string, string>;
  skipBrowserRedirect?: boolean;
}

export interface EmailAuthOptions {
  email: string;
  password?: string;
  options?: {
    emailRedirectTo?: string;
    data?: Record<string, any>;
    captchaToken?: string;
  };
}

export interface PhoneAuthOptions {
  phone: string;
  password?: string;
  options?: {
    data?: Record<string, any>;
    captchaToken?: string;
    channel?: 'sms' | 'whatsapp';
  };
}

export interface MFAOptions {
  factorType: 'totp' | 'sms';
  issuer?: string;
  friendlyName?: string;
  phone?: string;
}

// ============================================================================
// Provider Configurations
// ============================================================================

export const AUTH_PROVIDERS: AuthProvider[] = [
  {
    id: 'google',
    name: 'google',
    displayName: 'Google',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>`,
    color: '#4285F4',
    scopes: ['email', 'profile'],
    enabled: true,
    description: 'Sign in with your Google account',
  },
  {
    id: 'github',
    name: 'github',
    displayName: 'GitHub',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>`,
    color: '#333',
    scopes: ['user:email', 'read:user'],
    enabled: true,
    description: 'Sign in with your GitHub account',
  },
  {
    id: 'discord',
    name: 'discord',
    displayName: 'Discord',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
    </svg>`,
    color: '#5865F2',
    scopes: ['identify', 'email'],
    enabled: true,
    description: 'Sign in with your Discord account',
  },
  {
    id: 'twitter',
    name: 'twitter',
    displayName: 'Twitter',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
    </svg>`,
    color: '#1DA1F2',
    scopes: ['tweet.read', 'users.read', 'offline.access'],
    enabled: false,
    description: 'Sign in with your Twitter account',
  },
  {
    id: 'facebook',
    name: 'facebook',
    displayName: 'Facebook',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>`,
    color: '#1877F2',
    scopes: ['email', 'public_profile'],
    enabled: false,
    description: 'Sign in with your Facebook account',
  },
  {
    id: 'apple',
    name: 'apple',
    displayName: 'Apple',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
    </svg>`,
    color: '#000',
    scopes: ['name', 'email'],
    enabled: false,
    description: 'Sign in with Apple',
  },
  {
    id: 'linkedin',
    name: 'linkedin',
    displayName: 'LinkedIn',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>`,
    color: '#0A66C2',
    scopes: ['r_liteprofile', 'r_emailaddress'],
    enabled: false,
    description: 'Sign in with your LinkedIn account',
  },
  {
    id: 'slack',
    name: 'slack',
    displayName: 'Slack',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/>
    </svg>`,
    color: '#4A154B',
    scopes: ['identity.basic', 'identity.email'],
    enabled: false,
    description: 'Sign in with your Slack workspace',
  },
];

// ============================================================================
// Auth Configuration
// ============================================================================

export const AUTH_CONFIG: AuthConfig = {
  providers: AUTH_PROVIDERS.filter(p => p.enabled),
  redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
  emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
  enableEmailAuth: true,
  enableMagicLink: true,
  enableOTP: false,
  requireEmailVerification: true,
  allowRegistration: true,
  sessionDuration: 7 * 24 * 60 * 60, // 7 days in seconds
  persistSession: true,
};

// ============================================================================
// Auth Provider Manager
// ============================================================================

export class AuthProviderManager {
  private supabase = createClient();
  private config: AuthConfig;

  constructor(config: AuthConfig = AUTH_CONFIG) {
    this.config = config;
  }

  /**
   * Get enabled providers
   */
  getEnabledProviders(): AuthProvider[] {
    return this.config.providers.filter(p => p.enabled);
  }

  /**
   * Get provider by ID
   */
  getProvider(id: string): AuthProvider | undefined {
    return this.config.providers.find(p => p.id === id);
  }

  /**
   * Sign in with social provider
   */
  async signInWithProvider(options: SocialAuthOptions) {
    const provider = this.getProvider(options.provider);
    
    if (!provider || !provider.enabled) {
      throw new Error(`Provider ${options.provider} is not enabled`);
    }

    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider: options.provider,
      options: {
        redirectTo: options.redirectTo || this.config.redirectTo,
        scopes: options.scopes?.join(' ') || provider.scopes?.join(' '),
        queryParams: options.queryParams,
        skipBrowserRedirect: options.skipBrowserRedirect,
      },
    });

    if (error) throw error;
    return data;
  }

  /**
   * Sign in with email
   */
  async signInWithEmail(options: EmailAuthOptions) {
    if (!this.config.enableEmailAuth) {
      throw new Error('Email authentication is disabled');
    }

    // Sign in with password
    if (options.password) {
      const { data, error } = await this.supabase.auth.signInWithPassword({
        email: options.email,
        password: options.password,
        options: {
          data: options.options?.data,
          captchaToken: options.options?.captchaToken,
        },
      });

      if (error) throw error;
      return data;
    }

    // Sign in with magic link
    if (this.config.enableMagicLink) {
      const { data, error } = await this.supabase.auth.signInWithOtp({
        email: options.email,
        options: {
          emailRedirectTo: options.options?.emailRedirectTo || this.config.emailRedirectTo,
          data: options.options?.data,
        },
      });

      if (error) throw error;
      return data;
    }

    throw new Error('No authentication method available');
  }

  /**
   * Sign in with phone
   */
  async signInWithPhone(options: PhoneAuthOptions) {
    if (options.password) {
      const { data, error } = await this.supabase.auth.signInWithPassword({
        phone: options.phone,
        password: options.password,
        options: {
          data: options.options?.data,
          captchaToken: options.options?.captchaToken,
        },
      });

      if (error) throw error;
      return data;
    }

    // Sign in with OTP
    if (this.config.enableOTP) {
      const { data, error } = await this.supabase.auth.signInWithOtp({
        phone: options.phone,
        options: {
          data: options.options?.data,
          channel: options.options?.channel,
        },
      });

      if (error) throw error;
      return data;
    }

    throw new Error('Phone authentication is not enabled');
  }

  /**
   * Sign up with email
   */
  async signUpWithEmail(
    email: string,
    password: string,
    metadata?: Record<string, any>
  ) {
    if (!this.config.allowRegistration) {
      throw new Error('Registration is disabled');
    }

    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: this.config.emailRedirectTo,
      },
    });

    if (error) throw error;
    return data;
  }

  /**
   * Sign out
   */
  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Get current session
   */
  async getSession() {
    const { data, error } = await this.supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  /**
   * Get current user
   */
  async getUser() {
    const { data, error } = await this.supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  }

  /**
   * Update user metadata
   */
  async updateUser(attributes: {
    email?: string;
    password?: string;
    data?: Record<string, any>;
  }) {
    const { data, error } = await this.supabase.auth.updateUser(attributes);
    if (error) throw error;
    return data;
  }

  /**
   * Reset password
   */
  async resetPassword(email: string) {
    const { data, error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${this.config.redirectTo}?type=recovery`,
    });

    if (error) throw error;
    return data;
  }

  /**
   * Verify OTP
   */
  async verifyOtp(params: {
    email?: string;
    phone?: string;
    token: string;
    type: 'signup' | 'recovery' | 'invite' | 'magiclink' | 'email_change' | 'sms' | 'phone_change';
  }) {
    const { data, error } = await this.supabase.auth.verifyOtp(params);
    if (error) throw error;
    return data;
  }

  /**
   * Resend OTP
   */
  async resendOtp(params: {
    email?: string;
    phone?: string;
    type: 'signup' | 'sms' | 'email_change' | 'phone_change';
  }) {
    const { data, error } = await this.supabase.auth.resend(params);
    if (error) throw error;
    return data;
  }

  /**
   * Set up MFA
   */
  async enrollMFA(options: MFAOptions) {
    const { data, error } = await this.supabase.auth.mfa.enroll({
      factorType: options.factorType,
      issuer: options.issuer,
      friendlyName: options.friendlyName,
      phone: options.phone,
    });

    if (error) throw error;
    return data;
  }

  /**
   * Verify MFA
   */
  async verifyMFA(params: {
    factorId: string;
    challengeId: string;
    code: string;
  }) {
    const { data, error } = await this.supabase.auth.mfa.verify(params);
    if (error) throw error;
    return data;
  }

  /**
   * Unenroll MFA
   */
  async unenrollMFA(factorId: string) {
    const { data, error } = await this.supabase.auth.mfa.unenroll({
      factorId,
    });

    if (error) throw error;
    return data;
  }

  /**
   * Get MFA factors
   */
  async getMFAFactors() {
    const { data, error } = await this.supabase.auth.mfa.listFactors();
    if (error) throw error;
    return data;
  }

  /**
   * Link identity
   */
  async linkIdentity(provider: Provider) {
    const { data, error } = await this.supabase.auth.linkIdentity({
      provider,
    });

    if (error) throw error;
    return data;
  }

  /**
   * Unlink identity
   */
  async unlinkIdentity(identity: AuthIdentity) {
    const { data, error } = await this.supabase.auth.unlinkIdentity(identity);
    if (error) throw error;
    return data;
  }

  /**
   * Get user identities
   */
  async getUserIdentities() {
    const { data, error } = await this.supabase.auth.getUserIdentities();
    if (error) throw error;
    return data;
  }

  /**
   * Exchange code for session
   */
  async exchangeCodeForSession(code: string) {
    const { data, error } = await this.supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return data;
  }

  /**
   * Refresh session
   */
  async refreshSession() {
    const { data, error } = await this.supabase.auth.refreshSession();
    if (error) throw error;
    return data.session;
  }

  /**
   * Start auto refresh
   */
  startAutoRefresh() {
    this.supabase.auth.startAutoRefresh();
  }

  /**
   * Stop auto refresh
   */
  stopAutoRefresh() {
    this.supabase.auth.stopAutoRefresh();
  }

  /**
   * On auth state change
   */
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return this.supabase.auth.onAuthStateChange(callback);
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get provider color
 */
export function getProviderColor(providerId: string): string {
  const provider = AUTH_PROVIDERS.find(p => p.id === providerId);
  return provider?.color || '#000';
}

/**
 * Get provider icon
 */
export function getProviderIcon(providerId: string): string {
  const provider = AUTH_PROVIDERS.find(p => p.id === providerId);
  return provider?.icon || '';
}

/**
 * Get provider display name
 */
export function getProviderDisplayName(providerId: string): string {
  const provider = AUTH_PROVIDERS.find(p => p.id === providerId);
  return provider?.displayName || providerId;
}

/**
 * Check if provider is enabled
 */
export function isProviderEnabled(providerId: string): boolean {
  const provider = AUTH_PROVIDERS.find(p => p.id === providerId);
  return provider?.enabled || false;
}

/**
 * Format auth error
 */
export function formatAuthError(error: any): string {
  const errorMessages: Record<string, string> = {
    'Invalid login credentials': 'Invalid email or password',
    'User not found': 'No account found with this email',
    'Email not confirmed': 'Please verify your email before signing in',
    'Invalid email': 'Please enter a valid email address',
    'Signup requires a valid password': 'Password must be at least 6 characters',
    'User already registered': 'An account with this email already exists',
    'Password should be at least 6 characters': 'Password must be at least 6 characters',
    'Network request failed': 'Network error. Please check your connection',
  };

  const message = error?.message || error?.error_description || error;
  return errorMessages[message] || message || 'An unexpected error occurred';
}

// ============================================================================
// Singleton Instance
// ============================================================================

let authManagerInstance: AuthProviderManager | null = null;

export function getAuthManager(config?: AuthConfig): AuthProviderManager {
  if (!authManagerInstance) {
    authManagerInstance = new AuthProviderManager(config);
  }
  return authManagerInstance;
}

// ============================================================================
// React Hooks
// ============================================================================

export function useAuthProviders() {
  const manager = getAuthManager();
  return manager.getEnabledProviders();
}

export function useAuthManager() {
  return getAuthManager();
}