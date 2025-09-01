export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type SubscriptionTier = 'free' | 'pro' | 'team'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'pending' | 'active' | 'completed' | 'archived'
export type SessionStatus = 'active' | 'paused' | 'completed' | 'error'
export type TriggerType = 'periodic' | 'activity' | 'manual'

export interface User {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  subscription_tier: SubscriptionTier
  onboarding_completed: boolean
  created_at: string
  updated_at?: string
}

export interface Task {
  id: string
  user_id: string
  title: string
  description?: string
  ai_elaborated_description?: TaskElaboration
  estimated_hours?: number
  actual_hours?: number
  priority: TaskPriority
  status: TaskStatus
  date: string
  created_at: string
  updated_at?: string
}

export interface TaskElaboration {
  subtasks: string[]
  estimatedHours: number
  keyActivities: string[]
  successMetrics: string[]
  potentialChallenges: string[]
}

export interface Session {
  id: string
  user_id: string
  task_id?: string
  title: string
  status: SessionStatus
  started_at: string
  ended_at?: string
  total_screenshots: number
  avg_productivity_score?: number
  session_summary?: SessionSummary
}

export interface SessionSummary {
  totalProductiveTime: number
  averageProductivityScore: number
  topActivities: string[]
  keyInsights: string[]
  recommendations: string[]
}

export interface Screenshot {
  id: string
  session_id: string
  user_id: string
  task_id?: string
  file_path: string
  thumbnail_path?: string
  trigger_type: TriggerType
  ai_analysis?: AIAnalysis
  captured_at: string
  processed: boolean
}

export interface AIAnalysis {
  productivityScore: number
  activity: string
  focusLevel: number
  applications: string[]
  insights: string[]
  distractionLevel: number
  categories?: string[]
}

export interface DailyReport {
  id: string
  user_id: string
  date: string
  total_productive_time: number // in minutes
  avg_productivity_score: number
  top_activities: Activity[]
  strengths: string[]
  improvement_areas: string[]
  ai_insights: string[]
  motivational_quote?: string
  created_at: string
}

export interface Activity {
  name: string
  duration: number // in minutes
  productivity_score: number
  percentage: number
}

export interface ProductivityTrend {
  date: string
  productivity_score: number
  productive_hours: number
  sessions_count: number
}

export interface SubscriptionPlan {
  name: string
  price: number
  limits: {
    dailyScreenshots: number
    storageGB: number
    sessionsPerDay: number
    aiAnalysisPerDay: number
  }
  features: string[]
}

export interface RecordingState {
  isRecording: boolean
  sessionId?: string
  taskId?: string
  startTime?: number
  screenshotCount: number
  lastScreenshotTime?: number
  currentProductivityScore?: number
}

export interface NotificationSettings {
  breakReminders: boolean
  productivityAlerts: boolean
  dailyReports: boolean
  weeklyReports: boolean
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system'
  screenshotInterval: number // in seconds
  autoStartRecording: boolean
  showFloatingWidget: boolean
  notifications: NotificationSettings
}