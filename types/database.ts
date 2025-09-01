export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          subscription_tier: 'free' | 'pro' | 'team'
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          subscription_tier?: 'free' | 'pro' | 'team'
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          subscription_tier?: 'free' | 'pro' | 'team'
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      user_preferences: {
        Row: {
          id: string
          user_id: string
          theme: string
          screenshot_interval: number
          auto_start_recording: boolean
          show_floating_widget: boolean
          break_reminders: boolean
          productivity_alerts: boolean
          daily_reports: boolean
          weekly_reports: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          theme?: string
          screenshot_interval?: number
          auto_start_recording?: boolean
          show_floating_widget?: boolean
          break_reminders?: boolean
          productivity_alerts?: boolean
          daily_reports?: boolean
          weekly_reports?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          theme?: string
          screenshot_interval?: number
          auto_start_recording?: boolean
          show_floating_widget?: boolean
          break_reminders?: boolean
          productivity_alerts?: boolean
          daily_reports?: boolean
          weekly_reports?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          ai_elaborated_description: Json | null
          estimated_hours: number | null
          actual_hours: number | null
          priority: 'low' | 'medium' | 'high' | 'urgent'
          status: 'pending' | 'active' | 'completed' | 'archived'
          date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          ai_elaborated_description?: Json | null
          estimated_hours?: number | null
          actual_hours?: number | null
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'pending' | 'active' | 'completed' | 'archived'
          date?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          ai_elaborated_description?: Json | null
          estimated_hours?: number | null
          actual_hours?: number | null
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'pending' | 'active' | 'completed' | 'archived'
          date?: string
          created_at?: string
          updated_at?: string
        }
      }
      sessions: {
        Row: {
          id: string
          user_id: string
          task_id: string | null
          title: string
          status: 'active' | 'paused' | 'completed' | 'error'
          started_at: string
          ended_at: string | null
          total_screenshots: number
          avg_productivity_score: number | null
          session_summary: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          task_id?: string | null
          title: string
          status?: 'active' | 'paused' | 'completed' | 'error'
          started_at?: string
          ended_at?: string | null
          total_screenshots?: number
          avg_productivity_score?: number | null
          session_summary?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          task_id?: string | null
          title?: string
          status?: 'active' | 'paused' | 'completed' | 'error'
          started_at?: string
          ended_at?: string | null
          total_screenshots?: number
          avg_productivity_score?: number | null
          session_summary?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      screenshots: {
        Row: {
          id: string
          session_id: string
          user_id: string
          task_id: string | null
          file_path: string
          thumbnail_path: string | null
          file_size: number | null
          trigger_type: 'periodic' | 'activity' | 'manual'
          ai_analysis: Json | null
          captured_at: string
          processed: boolean
          processing_started_at: string | null
          processing_completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          user_id: string
          task_id?: string | null
          file_path: string
          thumbnail_path?: string | null
          file_size?: number | null
          trigger_type: 'periodic' | 'activity' | 'manual'
          ai_analysis?: Json | null
          captured_at?: string
          processed?: boolean
          processing_started_at?: string | null
          processing_completed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string
          task_id?: string | null
          file_path?: string
          thumbnail_path?: string | null
          file_size?: number | null
          trigger_type?: 'periodic' | 'activity' | 'manual'
          ai_analysis?: Json | null
          captured_at?: string
          processed?: boolean
          processing_started_at?: string | null
          processing_completed_at?: string | null
          created_at?: string
        }
      }
      daily_reports: {
        Row: {
          id: string
          user_id: string
          date: string
          total_productive_time: number | null
          total_sessions: number
          avg_productivity_score: number | null
          top_activities: Json | null
          strengths: Json | null
          improvement_areas: Json | null
          ai_insights: Json | null
          motivational_quote: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          total_productive_time?: number | null
          total_sessions?: number
          avg_productivity_score?: number | null
          top_activities?: Json | null
          strengths?: Json | null
          improvement_areas?: Json | null
          ai_insights?: Json | null
          motivational_quote?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          total_productive_time?: number | null
          total_sessions?: number
          avg_productivity_score?: number | null
          top_activities?: Json | null
          strengths?: Json | null
          improvement_areas?: Json | null
          ai_insights?: Json | null
          motivational_quote?: string | null
          created_at?: string
        }
      }
      usage_tracking: {
        Row: {
          id: string
          user_id: string
          date: string
          screenshots_count: number
          ai_analysis_count: number
          storage_used_mb: number
          sessions_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          screenshots_count?: number
          ai_analysis_count?: number
          storage_used_mb?: number
          sessions_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          screenshots_count?: number
          ai_analysis_count?: number
          storage_used_mb?: number
          sessions_count?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      subscription_tier: 'free' | 'pro' | 'team'
      task_priority: 'low' | 'medium' | 'high' | 'urgent'
      task_status: 'pending' | 'active' | 'completed' | 'archived'
      session_status: 'active' | 'paused' | 'completed' | 'error'
      trigger_type: 'periodic' | 'activity' | 'manual'
    }
  }
}