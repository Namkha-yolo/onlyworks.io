'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { 
  Briefcase, 
  Target, 
  Clock, 
  Bell, 
  CheckCircle, 
  Loader2, 
  ArrowRight,
  User,
  Building,
  Zap
} from 'lucide-react'
import { toast } from 'sonner'

type Step = 1 | 2 | 3 | 4

interface ProfileData {
  role: string
  company: string
  workingHours: string
  timezone: string
}

interface GoalsData {
  primaryGoal: string
  trackingFocus: string[]
  targetHours: number
}

interface PreferencesData {
  screenshotInterval: number
  autoStartRecording: boolean
  showFloatingWidget: boolean
}

interface NotificationsData {
  breakReminders: boolean
  productivityAlerts: boolean
  dailyReports: boolean
  weeklyReports: boolean
}

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [isLoading, setIsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  
  // Form data
  const [profileData, setProfileData] = useState<ProfileData>({
    role: '',
    company: '',
    workingHours: 'flexible',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  })
  
  const [goalsData, setGoalsData] = useState<GoalsData>({
    primaryGoal: '',
    trackingFocus: [],
    targetHours: 8
  })
  
  const [preferencesData, setPreferencesData] = useState<PreferencesData>({
    screenshotInterval: 30,
    autoStartRecording: false,
    showFloatingWidget: true
  })
  
  const [notificationsData, setNotificationsData] = useState<NotificationsData>({
    breakReminders: true,
    productivityAlerts: true,
    dailyReports: true,
    weeklyReports: false
  })

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }
    setUserId(user.id)
  }

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep((currentStep + 1) as Step)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as Step)
    }
  }

  const handleComplete = async () => {
    if (!userId) {
      toast.error('User not authenticated')
      return
    }

    setIsLoading(true)

    try {
      // Update user profile
      const { error: profileError } = await supabase
        .from('users')
        .update({
          onboarding_completed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)

      if (profileError) throw profileError

      // Save user preferences
      const { error: prefsError } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          screenshot_interval: preferencesData.screenshotInterval,
          auto_start_recording: preferencesData.autoStartRecording,
          show_floating_widget: preferencesData.showFloatingWidget,
          break_reminders: notificationsData.breakReminders,
          productivity_alerts: notificationsData.productivityAlerts,
          daily_reports: notificationsData.dailyReports,
          weekly_reports: notificationsData.weeklyReports,
          updated_at: new Date().toISOString()
        })

      if (prefsError) throw prefsError

      toast.success('Welcome to OnlyWorks!')
      router.push('/dashboard')
      router.refresh()
    } catch (error) {
      console.error('Onboarding error:', error)
      toast.error('Failed to complete onboarding')
    } finally {
      setIsLoading(false)
    }
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Tell us about yourself</h2>
              <p className="text-muted-foreground">
                Help us personalize your OnlyWorks experience
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  What's your role?
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={profileData.role}
                    onChange={(e) => setProfileData({ ...profileData, role: e.target.value })}
                    placeholder="e.g., Software Developer, Designer, Freelancer"
                    className="form-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Company (optional)
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={profileData.company}
                    onChange={(e) => setProfileData({ ...profileData, company: e.target.value })}
                    placeholder="e.g., Acme Inc."
                    className="form-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Working hours
                </label>
                <select
                  value={profileData.workingHours}
                  onChange={(e) => setProfileData({ ...profileData, workingHours: e.target.value })}
                  className="form-input"
                >
                  <option value="flexible">Flexible</option>
                  <option value="9-5">9 AM - 5 PM</option>
                  <option value="8-4">8 AM - 4 PM</option>
                  <option value="10-6">10 AM - 6 PM</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Set your goals</h2>
              <p className="text-muted-foreground">
                What would you like to achieve with OnlyWorks?
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Primary goal
                </label>
                <select
                  value={goalsData.primaryGoal}
                  onChange={(e) => setGoalsData({ ...goalsData, primaryGoal: e.target.value })}
                  className="form-input"
                >
                  <option value="">Select a goal</option>
                  <option value="improve-productivity">Improve productivity</option>
                  <option value="track-billable-hours">Track billable hours</option>
                  <option value="prove-remote-work">Prove remote work efficiency</option>
                  <option value="identify-distractions">Identify distractions</option>
                  <option value="optimize-workflow">Optimize workflow</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  What do you want to track? (select all that apply)
                </label>
                <div className="space-y-2">
                  {[
                    { id: 'deep-work', label: 'Deep work sessions' },
                    { id: 'meetings', label: 'Meeting time' },
                    { id: 'breaks', label: 'Break patterns' },
                    { id: 'app-usage', label: 'Application usage' },
                    { id: 'project-time', label: 'Time per project' }
                  ].map((item) => (
                    <label key={item.id} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={goalsData.trackingFocus.includes(item.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setGoalsData({
                              ...goalsData,
                              trackingFocus: [...goalsData.trackingFocus, item.id]
                            })
                          } else {
                            setGoalsData({
                              ...goalsData,
                              trackingFocus: goalsData.trackingFocus.filter(id => id !== item.id)
                            })
                          }
                        }}
                        className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                      />
                      <span className="ml-2 text-sm">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Target productive hours per day
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="range"
                    min="1"
                    max="12"
                    value={goalsData.targetHours}
                    onChange={(e) => setGoalsData({ ...goalsData, targetHours: parseInt(e.target.value) })}
                    className="flex-1"
                  />
                  <span className="w-12 text-sm font-medium">{goalsData.targetHours}h</span>
                </div>
              </div>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Tracking preferences</h2>
              <p className="text-muted-foreground">
                Customize how OnlyWorks captures your work
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Screenshot interval
                </label>
                <select
                  value={preferencesData.screenshotInterval}
                  onChange={(e) => setPreferencesData({ 
                    ...preferencesData, 
                    screenshotInterval: parseInt(e.target.value) 
                  })}
                  className="form-input"
                >
                  <option value="15">Every 15 seconds</option>
                  <option value="30">Every 30 seconds</option>
                  <option value="60">Every minute</option>
                  <option value="120">Every 2 minutes</option>
                  <option value="300">Every 5 minutes</option>
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  More frequent = better tracking accuracy
                </p>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Auto-start recording</p>
                    <p className="text-xs text-muted-foreground">
                      Automatically start when you begin working
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferencesData.autoStartRecording}
                    onChange={(e) => setPreferencesData({ 
                      ...preferencesData, 
                      autoStartRecording: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>

                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Show floating widget</p>
                    <p className="text-xs text-muted-foreground">
                      Display productivity score while working
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferencesData.showFloatingWidget}
                    onChange={(e) => setPreferencesData({ 
                      ...preferencesData, 
                      showFloatingWidget: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Notification settings</h2>
              <p className="text-muted-foreground">
                Choose how you want to stay informed
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Break reminders</p>
                  <p className="text-xs text-muted-foreground">
                    Get reminded to take regular breaks
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationsData.breakReminders}
                  onChange={(e) => setNotificationsData({ 
                    ...notificationsData, 
                    breakReminders: e.target.checked 
                  })}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Productivity alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Get notified about productivity changes
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationsData.productivityAlerts}
                  onChange={(e) => setNotificationsData({ 
                    ...notificationsData, 
                    productivityAlerts: e.target.checked 
                  })}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Daily reports</p>
                  <p className="text-xs text-muted-foreground">
                    Receive daily productivity summaries
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationsData.dailyReports}
                  onChange={(e) => setNotificationsData({ 
                    ...notificationsData, 
                    dailyReports: e.target.checked 
                  })}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Weekly reports</p>
                  <p className="text-xs text-muted-foreground">
                    Get weekly productivity insights
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationsData.weeklyReports}
                  onChange={(e) => setNotificationsData({ 
                    ...notificationsData, 
                    weeklyReports: e.target.checked 
                  })}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
              </label>
            </div>

            <div className="p-4 bg-primary/10 rounded-lg">
              <p className="text-sm">
                <span className="font-medium">You're all set!</span> You can change these settings anytime in your profile.
              </p>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Zap className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">OnlyWorks</span>
          </div>
          <h1 className="text-3xl font-bold">Welcome! Let's get you started</h1>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`flex items-center ${step < 4 ? 'flex-1' : ''}`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors ${
                    currentStep >= step
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {currentStep > step ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    step
                  )}
                </div>
                {step < 4 && (
                  <div
                    className={`flex-1 h-1 mx-2 transition-colors ${
                      currentStep > step ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Profile</span>
            <span>Goals</span>
            <span>Preferences</span>
            <span>Notifications</span>
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-card rounded-lg border p-6 mb-6">
          {renderStep()}
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={handleBack}
            disabled={currentStep === 1}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Back
          </button>
          
          {currentStep < 4 ? (
            <button
              onClick={handleNext}
              className="inline-flex items-center px-6 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium shadow transition-colors hover:bg-primary/90"
            >
              Continue
              <ArrowRight className="ml-2 h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleComplete}
              disabled={isLoading}
              className="inline-flex items-center px-6 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium shadow transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                <>
                  Get started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}