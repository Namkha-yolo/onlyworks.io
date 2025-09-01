'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Brain,
  Calendar,
  Clock,
  Flame,
  MousePointer,
  Play,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  formatDuration,
  formatMinutes,
  formatTimeAgo,
  getGreeting,
  getProductivityColor,
  calculatePercentageChange,
  formatPercentage,
} from '@/lib/utils'
import type { User, Session, Task, DailyReport } from '@/types'

interface DashboardStats {
  todayProductiveMinutes: number
  todayProductivityScore: number
  todaySessions: number
  weekProductiveMinutes: number
  weekProductivityScore: number
  activeStreak: number
  todayChange: number
  weekChange: number
}

interface RecentSession {
  id: string
  title: string
  started_at: string
  ended_at: string | null
  avg_productivity_score: number | null
  status: string
}

export default function DashboardPage() {
  const supabase = createClient()
  
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [todayTasks, setTodayTasks] = useState<Task[]>([])
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([])
  const [todayReport, setTodayReport] = useState<DailyReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    loadDashboardData()
    const timer = setInterval(() => setCurrentTime(new Date()), 60000) // Update every minute
    return () => clearInterval(timer)
  }, [])

  const loadDashboardData = async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      // Load user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()
      
      if (profile) setUser(profile)

      // Load today's tasks
      const today = new Date().toISOString().split('T')[0]
      const { data: tasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', authUser.id)
        .eq('date', today)
        .order('priority', { ascending: false })
        .limit(5)
      
      if (tasks) setTodayTasks(tasks)

      // Load recent sessions
      const { data: sessions } = await supabase
        .from('sessions')
        .select('id, title, started_at, ended_at, avg_productivity_score, status')
        .eq('user_id', authUser.id)
        .order('started_at', { ascending: false })
        .limit(5)
      
      if (sessions) setRecentSessions(sessions)

      // Load today's report
      const { data: report } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', authUser.id)
        .eq('date', today)
        .single()
      
      if (report) setTodayReport(report)

      // Calculate stats
      await loadStats(authUser.id)
      
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async (userId: string) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      
      // Get today's stats
      const { data: todayData } = await supabase
        .from('daily_reports')
        .select('total_productive_time, avg_productivity_score, total_sessions')
        .eq('user_id', userId)
        .eq('date', today)
        .single()

      // Get this week's stats
      const { data: weekData } = await supabase
        .from('daily_reports')
        .select('total_productive_time, avg_productivity_score')
        .eq('user_id', userId)
        .gte('date', weekAgo)
        .lte('date', today)

      // Calculate aggregates
      const todayProductiveMinutes = todayData?.total_productive_time || 0
      const todayProductivityScore = todayData?.avg_productivity_score || 0
      const todaySessions = todayData?.total_sessions || 0

      const weekProductiveMinutes = weekData?.reduce((acc, day) => acc + (day.total_productive_time || 0), 0) || 0
      const weekProductivityScore = weekData?.length 
        ? weekData.reduce((acc, day) => acc + (day.avg_productivity_score || 0), 0) / weekData.length 
        : 0

      // Get yesterday's data for comparison
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const { data: yesterdayData } = await supabase
        .from('daily_reports')
        .select('avg_productivity_score')
        .eq('user_id', userId)
        .eq('date', yesterday)
        .single()

      const todayChange = calculatePercentageChange(
        todayProductivityScore,
        yesterdayData?.avg_productivity_score || 0
      )

      // Get last week's average for comparison
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const { data: lastWeekData } = await supabase
        .from('daily_reports')
        .select('avg_productivity_score')
        .eq('user_id', userId)
        .gte('date', twoWeeksAgo)
        .lt('date', weekAgo)

      const lastWeekAvg = lastWeekData?.length
        ? lastWeekData.reduce((acc, day) => acc + (day.avg_productivity_score || 0), 0) / lastWeekData.length
        : 0

      const weekChange = calculatePercentageChange(weekProductivityScore, lastWeekAvg)

      // Calculate streak (consecutive days with sessions)
      const { data: streakData } = await supabase
        .from('daily_reports')
        .select('date')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(30)

      let activeStreak = 0
      const todayDate = new Date()
      for (let i = 0; i < (streakData?.length || 0); i++) {
        const checkDate = new Date(todayDate)
        checkDate.setDate(checkDate.getDate() - i)
        const dateStr = checkDate.toISOString().split('T')[0]
        
        if (streakData?.some(d => d.date === dateStr)) {
          activeStreak++
        } else if (i > 0) {
          break
        }
      }

      setStats({
        todayProductiveMinutes,
        todayProductivityScore,
        todaySessions,
        weekProductiveMinutes,
        weekProductivityScore,
        activeStreak,
        todayChange,
        weekChange,
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const startNewSession = () => {
    // Navigate to tracker page
    window.location.href = '/dashboard/tracker'
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4">
            {/* Pinecone logo animation */}
            <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 animate-pulse flex items-center justify-center">
              <div className="text-white text-2xl">🌲</div>
            </div>
          </div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          {getGreeting()}, {user?.full_name?.split(' ')[0] || 'there'}! 👋
        </h1>
        <p className="text-muted-foreground">
          {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <button
          onClick={startNewSession}
          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5"
        >
          <Play className="h-5 w-5" />
          Start New Session
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Today's Productivity */}
        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <span className={`text-sm font-medium flex items-center gap-1 ${
              stats?.todayChange && stats.todayChange > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stats?.todayChange && stats.todayChange > 0 ? (
                <ArrowUp className="h-3 w-3" />
              ) : (
                <ArrowDown className="h-3 w-3" />
              )}
              {formatPercentage(stats?.todayChange || 0)}
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-bold">
              {stats?.todayProductivityScore.toFixed(0) || 0}%
            </p>
            <p className="text-sm text-muted-foreground">Today's Productivity</p>
          </div>
        </div>

        {/* Productive Time */}
        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Clock className="h-5 w-5 text-primary" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-bold">
              {formatMinutes(stats?.todayProductiveMinutes || 0)}
            </p>
            <p className="text-sm text-muted-foreground">Productive Time Today</p>
          </div>
        </div>

        {/* Sessions */}
        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Target className="h-5 w-5 text-primary" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-bold">{stats?.todaySessions || 0}</p>
            <p className="text-sm text-muted-foreground">Sessions Today</p>
          </div>
        </div>

        {/* Streak */}
        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Flame className="h-5 w-5 text-primary" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-bold">{stats?.activeStreak || 0}</p>
            <p className="text-sm text-muted-foreground">Day Streak</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Tasks */}
        <div className="lg:col-span-1">
          <div className="bg-card rounded-lg border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Today's Tasks</h2>
              <Link
                href="/dashboard/tasks"
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                View all
              </Link>
            </div>
            {todayTasks.length > 0 ? (
              <div className="space-y-3">
                {todayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.estimated_hours ? `${task.estimated_hours}h estimated` : 'No estimate'}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      task.status === 'completed' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                        : task.status === 'active'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-3">No tasks for today</p>
                <Link
                  href="/dashboard/tasks"
                  className="text-sm text-primary hover:text-primary/80 transition-colors"
                >
                  Add your first task →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-lg border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Recent Sessions</h2>
              <Link
                href="/dashboard/history"
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                View history
              </Link>
            </div>
            {recentSessions.length > 0 ? (
              <div className="space-y-3">
                {recentSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{session.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTimeAgo(session.started_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {session.avg_productivity_score && (
                        <span className={`text-sm font-medium ${getProductivityColor(session.avg_productivity_score)}`}>
                          {session.avg_productivity_score.toFixed(0)}%
                        </span>
                      )}
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        session.status === 'completed'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                          : session.status === 'active'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400'
                      }`}>
                        {session.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-3">No sessions yet</p>
                <button
                  onClick={startNewSession}
                  className="text-sm text-primary hover:text-primary/80 transition-colors"
                >
                  Start your first session →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      {todayReport?.ai_insights && todayReport.ai_insights.length > 0 && (
        <div className="mt-6">
          <div className="bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-lg border border-primary/20 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">AI Insights</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(todayReport.ai_insights as string[]).slice(0, 4).map((insight, index) => (
                <div key={index} className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <p className="text-sm">{insight}</p>
                </div>
              ))}
            </div>
            {todayReport.motivational_quote && (
              <div className="mt-4 pt-4 border-t border-primary/20">
                <p className="text-sm italic text-muted-foreground">
                  "{todayReport.motivational_quote}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}