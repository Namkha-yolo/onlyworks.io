import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  const error = searchParams.get('error')
  const error_description = searchParams.get('error_description')

  // Handle OAuth errors
  if (error) {
    console.error('OAuth error:', error, error_description)
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        error_description || 'Authentication failed'
      )}`
    )
  }

  if (code) {
    const supabase = await createClient()
    
    try {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
      
      if (exchangeError) {
        console.error('Code exchange error:', exchangeError)
        return NextResponse.redirect(
          `${origin}/login?error=${encodeURIComponent(exchangeError.message)}`
        )
      }

      // Get the user to check if this is a new signup or existing user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        console.error('User fetch error:', userError)
        return NextResponse.redirect(
          `${origin}/login?error=${encodeURIComponent('Failed to get user information')}`
        )
      }

      // Check if the user has completed onboarding
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('onboarding_completed')
        .eq('id', user.id)
        .single()

      if (profileError) {
        // If profile doesn't exist, this might be a new user
        console.log('Profile not found, likely a new user')
        return NextResponse.redirect(`${origin}/onboarding`)
      }

      // Redirect based on onboarding status
      if (!profile.onboarding_completed) {
        return NextResponse.redirect(`${origin}/onboarding`)
      }

      // Successfully authenticated and onboarded
      return NextResponse.redirect(`${origin}${next}`)
      
    } catch (error) {
      console.error('Unexpected error during auth callback:', error)
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent('An unexpected error occurred')}`
      )
    }
  }

  // No code present, redirect to login
  return NextResponse.redirect(`${origin}/login`)
}