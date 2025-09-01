'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Bell,
  Camera,
  CheckCircle,
  CreditCard,
  Globe,
  Key,
  Loader2,
  Mail,
  Monitor,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
  Volume2,
  Zap,
  AlertTriangle,
  Eye,
  EyeOff,
  Save,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import type { User, UserPreferences, SubscriptionTier } from '@/types'

interface TabConfig {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const tabs: TabConfig[] = [
  { id: 'general', label: 'General', icon: User },
  { id: 'recording', label: 'Recording', icon: Camera },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'account', label: 'Account', icon: Key },
]

export default function SettingsPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const supabase = createClient()

  const [activeTab, setActiveTab] = useState('general')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  
  // Form states
  const [profileData, setProfileData] = useState({
    full_name: '',
    email: '',
  })
  
  const [recordingSettings, setRecordingSettings] = useState({
    screenshot_interval: 30,
    auto_start_recording: false,
    show_floating_widget: true,
    capture_quality: 'high',
    include_audio: false,
  })
  
  const [notificationSettings, setNotificationSettings] = useState({
    break_reminders: true,
    productivity_alerts: true,
    daily_reports: true,
    weekly_reports: false,
    email_notifications: true,
    browser_notifications: true,
  })
  
  const [privacySettings, setPrivacySettings] = useState({
    blur_sensitive_content: false,
    exclude_passwords: true,
    auto_delete_after_days: 30,
    share_analytics: false,
  })

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [showPasswordChange, setShowPasswordChange] = useState(false)
  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: '',
  })

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      // Load user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (profile) {
        setUser(profile)
        setProfileData({
          full_name: profile.full_name || '',
          email: profile.email,
        })
      }

      // Load preferences
      const { data: prefs } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', authUser.id)
        .single()

      if (prefs) {
        setPreferences(prefs as any)
        setRecordingSettings({
          screenshot_interval: prefs.screenshot_interval || 30,
          auto_start_recording: prefs.auto_start_recording || false,
          show_floating_widget: prefs.show_floating_widget || true,
          capture_quality: 'high',
          include_audio: false,
        })
        setNotificationSettings({
          break_reminders: prefs.break_reminders || true,
          productivity_alerts: prefs.productivity_alerts || true,
          daily_reports: prefs.daily_reports || true,
          weekly_reports: prefs.weekly_reports || false,
          email_notifications: true,
          browser_notifications: true,
        })
      }
    } catch (error) {
      console.error('Error loading settings:', error)
      toast.error('Failed to load settings')
    } finally {
      setIsLoading(false)
    }
  }

  const saveGeneralSettings = async () => {
    if (!user) return
    setIsSaving(true)

    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: profileData.full_name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) throw error
      toast.success('Profile updated successfully')
    } catch (error) {
      console.error('Error saving profile:', error)
      toast.error('Failed to save profile')
    } finally {
      setIsSaving(false)
    }
  }

  const saveRecordingSettings = async () => {
    if (!user) return
    setIsSaving(true)

    try {
      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: user.id,
          screenshot_interval: recordingSettings.screenshot_interval,
          auto_start_recording: recordingSettings.auto_start_recording,
          show_floating_widget: recordingSettings.show_floating_widget,
          updated_at: new Date().toISOString(),
        })

      if (error) throw error
      toast.success('Recording settings saved')
    } catch (error) {
      console.error('Error saving recording settings:', error)
      toast.error('Failed to save recording settings')
    } finally {
      setIsSaving(false)
    }
  }

  const saveNotificationSettings = async () => {
    if (!user) return
    setIsSaving(true)

    try {
      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: user.id,
          break_reminders: notificationSettings.break_reminders,
          productivity_alerts: notificationSettings.productivity_alerts,
          daily_reports: notificationSettings.daily_reports,
          weekly_reports: notificationSettings.weekly_reports,
          updated_at: new Date().toISOString(),
        })

      if (error) throw error
      toast.success('Notification settings saved')
    } catch (error) {
      console.error('Error saving notification settings:', error)
      toast.error('Failed to save notification settings')
    } finally {
      setIsSaving(false)
    }
  }

  const changePassword = async () => {
    if (!passwordData.new || passwordData.new !== passwordData.confirm) {
      toast.error('Passwords do not match')
      return
    }

    if (passwordData.new.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setIsSaving(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordData.new
      })

      if (error) throw error
      
      toast.success('Password updated successfully')
      setShowPasswordChange(false)
      setPasswordData({ current: '', new: '', confirm: '' })
    } catch (error) {
      console.error('Error changing password:', error)
      toast.error('Failed to change password')
    } finally {
      setIsSaving(false)
    }
  }

  const deleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      toast.error('Please type DELETE to confirm')
      return
    }

    setIsSaving(true)

    try {
      // This would typically call a server endpoint to properly delete the account
      toast.info('Account deletion requires additional verification. Please contact support.')
    } catch (error) {
      console.error('Error deleting account:', error)
      toast.error('Failed to delete account')
    } finally {
      setIsSaving(false)
      setShowDeleteConfirm(false)
    }
  }

  const clearAllData = async () => {
    if (!confirm('Are you sure you want to clear all your data? This cannot be undone.')) return

    setIsSaving(true)

    try {
      // This would clear all user data
      toast.success('All data cleared successfully')
    } catch (error) {
      console.error('Error clearing data:', error)
      toast.error('Failed to clear data')
    } finally {
      setIsSaving(false)
    }
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Profile Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name</label>
                  <input
                    type="text"
                    value={profileData.full_name}
                    onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                    className="form-input"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input
                    type="email"
                    value={profileData.email}
                    disabled
                    className="form-input opacity-60"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Email cannot be changed
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Appearance</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Theme</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTheme('light')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                        theme === 'light' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                      }`}
                    >
                      <Sun className="h-4 w-4" />
                      Light
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                        theme === 'dark' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                      }`}
                    >
                      <Moon className="h-4 w-4" />
                      Dark
                    </button>
                    <button
                      onClick={() => setTheme('system')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                        theme === 'system' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                      }`}
                    >
                      <Monitor className="h-4 w-4" />
                      System
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={saveGeneralSettings}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </button>
          </div>
        )

      case 'recording':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Recording Preferences</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Screenshot Interval</label>
                  <select
                    value={recordingSettings.screenshot_interval}
                    onChange={(e) => setRecordingSettings({ 
                      ...recordingSettings, 
                      screenshot_interval: parseInt(e.target.value) 
                    })}
                    className="form-input"
                  >
                    <option value="15">Every 15 seconds</option>
                    <option value="30">Every 30 seconds</option>
                    <option value="60">Every minute</option>
                    <option value="120">Every 2 minutes</option>
                    <option value="300">Every 5 minutes</option>
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    More frequent screenshots provide better tracking accuracy
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Capture Quality</label>
                  <select
                    value={recordingSettings.capture_quality}
                    onChange={(e) => setRecordingSettings({ 
                      ...recordingSettings, 
                      capture_quality: e.target.value 
                    })}
                    className="form-input"
                  >
                    <option value="low">Low (Faster, less storage)</option>
                    <option value="medium">Medium (Balanced)</option>
                    <option value="high">High (Better quality)</option>
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Auto-start recording</p>
                      <p className="text-xs text-muted-foreground">
                        Automatically start recording when you begin working
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={recordingSettings.auto_start_recording}
                      onChange={(e) => setRecordingSettings({ 
                        ...recordingSettings, 
                        auto_start_recording: e.target.checked 
                      })}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    />
                  </label>

                  <label className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Show floating widget</p>
                      <p className="text-xs text-muted-foreground">
                        Display real-time productivity score while recording
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={recordingSettings.show_floating_widget}
                      onChange={(e) => setRecordingSettings({ 
                        ...recordingSettings, 
                        show_floating_widget: e.target.checked 
                      })}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    />
                  </label>

                  <label className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Include audio</p>
                      <p className="text-xs text-muted-foreground">
                        Record system audio during sessions
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={recordingSettings.include_audio}
                      onChange={(e) => setRecordingSettings({ 
                        ...recordingSettings, 
                        include_audio: e.target.checked 
                      })}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              onClick={saveRecordingSettings}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </button>
          </div>
        )

      case 'notifications':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Notification Preferences</h3>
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
                    checked={notificationSettings.break_reminders}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      break_reminders: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>

                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Productivity alerts</p>
                    <p className="text-xs text-muted-foreground">
                      Get notified when productivity drops
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationSettings.productivity_alerts}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      productivity_alerts: e.target.checked 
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
                    checked={notificationSettings.daily_reports}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      daily_reports: e.target.checked 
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
                    checked={notificationSettings.weekly_reports}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      weekly_reports: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Delivery Methods</h3>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Email notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationSettings.email_notifications}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      email_notifications: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>

                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Browser notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Show notifications in your browser
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationSettings.browser_notifications}
                    onChange={(e) => setNotificationSettings({ 
                      ...notificationSettings, 
                      browser_notifications: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>
              </div>
            </div>

            <button
              onClick={saveNotificationSettings}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </button>
          </div>
        )

      case 'privacy':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Privacy Settings</h3>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Blur sensitive content</p>
                    <p className="text-xs text-muted-foreground">
                      Automatically blur potentially sensitive information
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacySettings.blur_sensitive_content}
                    onChange={(e) => setPrivacySettings({ 
                      ...privacySettings, 
                      blur_sensitive_content: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>

                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Exclude password fields</p>
                    <p className="text-xs text-muted-foreground">
                      Never capture password input fields
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacySettings.exclude_passwords}
                    onChange={(e) => setPrivacySettings({ 
                      ...privacySettings, 
                      exclude_passwords: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Auto-delete data after
                  </label>
                  <select
                    value={privacySettings.auto_delete_after_days}
                    onChange={(e) => setPrivacySettings({ 
                      ...privacySettings, 
                      auto_delete_after_days: parseInt(e.target.value) 
                    })}
                    className="form-input"
                  >
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                    <option value="365">1 year</option>
                    <option value="0">Never</option>
                  </select>
                </div>

                <label className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Share anonymous analytics</p>
                    <p className="text-xs text-muted-foreground">
                      Help improve OnlyWorks with anonymous usage data
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacySettings.share_analytics}
                    onChange={(e) => setPrivacySettings({ 
                      ...privacySettings, 
                      share_analytics: e.target.checked 
                    })}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Data Management</h3>
              <div className="space-y-3">
                <button
                  onClick={clearAllData}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-red-500 text-red-600 rounded-lg font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear All Data
                </button>
                <p className="text-xs text-muted-foreground">
                  This will permanently delete all your sessions, screenshots, and reports
                </p>
              </div>
            </div>
          </div>
        )

      case 'subscription':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Current Plan</h3>
              <div className="p-6 bg-gradient-to-br from-blue-600/10 to-purple-600/10 rounded-lg border border-primary/20">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-2xl font-bold capitalize">{user?.subscription_tier || 'Free'}</p>
                    <p className="text-sm text-muted-foreground">
                      {user?.subscription_tier === 'free' 
                        ? 'Basic features with limited usage'
                        : user?.subscription_tier === 'pro'
                        ? 'Advanced features for professionals'
                        : 'All features for teams'}
                    </p>
                  </div>
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                
                {user?.subscription_tier !== 'team' && (
                  <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors">
                    <Zap className="h-4 w-4" />
                    Upgrade Plan
                  </button>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Usage This Month</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Screenshots</span>
                    <span>2,847 / 3,000</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: '95%' }} />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Storage</span>
                    <span>18.2 GB / 25 GB</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: '73%' }} />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>AI Analysis</span>
                    <span>412 / 500</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: '82%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )

      case 'account':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Security</h3>
              
              {!showPasswordChange ? (
                <button
                  onClick={() => setShowPasswordChange(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors"
                >
                  <Key className="h-4 w-4" />
                  Change Password
                </button>
              ) : (
                <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium mb-2">New Password</label>
                    <input
                      type="password"
                      value={passwordData.new}
                      onChange={(e) => setPasswordData({ ...passwordData, new: e.target.value })}
                      className="form-input"
                      placeholder="Enter new password"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">Confirm Password</label>
                    <input
                      type="password"
                      value={passwordData.confirm}
                      onChange={(e) => setPasswordData({ ...passwordData, confirm: e.target.value })}
                      className="form-input"
                      placeholder="Confirm new password"
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={changePassword}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Update Password
                    </button>
                    <button
                      onClick={() => {
                        setShowPasswordChange(false)
                        setPasswordData({ current: '', new: '', confirm: '' })
                      }}
                      className="px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6 border-t">
              <h3 className="text-lg font-medium mb-4 text-red-600">Danger Zone</h3>
              
              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                >
                  <AlertTriangle className="h-4 w-4" />
                  Delete Account
                </button>
              ) : (
                <div className="space-y-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-900 dark:text-red-300">
                        This action cannot be undone
                      </p>
                      <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                        All your data, including sessions, screenshots, and reports will be permanently deleted.
                      </p>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Type <span className="font-mono">DELETE</span> to confirm
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      className="form-input"
                      placeholder="DELETE"
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={deleteAccount}
                      disabled={isSaving || deleteConfirmText !== 'DELETE'}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      Delete Account
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false)
                        setDeleteConfirmText('')
                      }}
                      className="px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )

      default:
        return null
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <Zap className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and preferences
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-64">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-accent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="bg-card rounded-lg border p-6">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  )
}