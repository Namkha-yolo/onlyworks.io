'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  BarChart3,
  Brain,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Flame,
  TrendingDown,
  TrendingUp,
  Trophy,
  Share2,
  ArrowUp,
  ArrowDown,
  Target,
  Activity,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  formatDate,
  formatMinutes,
  getProductivityColor,
  calculatePercentageChange,
  formatPercentage,
} from '@/lib/utils'
import type { DailyReport, Activity as ActivityType } from '@/types'

// Chart component (simplified)
const ProductivityChart = ({ data }: { data: number[] }) => {
  const max = Math.max(...data, 100)
  const chartHeight = 200

  return (
    <div className="relative h-[200px] w-full">
      <div className="absolute inset-0 flex items-end justify-between gap-1">
        {data.map((value, index) => (
          <div
            key={index}
            className="flex-1 bg-gradient-to-t from-blue-600 to-purple-600 rounded-t-sm transition-all hover:opacity-80"
            style={{
              height: `${(value / max) * 100}%`,
              minHeight: value > 0 ? '4px' : '0',
            }}
            title={`${value}%`}
          />
        ))}
      </div>
      {/* Y-axis labels */}
      <div className="absolute left-0 inset-y-0 flex flex-col justify-between text-xs text-muted-foreground pr-2">
        <span>100%</span>
        <span>50%</span>
        <span>0%</span>
      </div>
    </div>
  )
}

interface ReportPeriod {
  start: string
  end: string
  label: string
}

export default function ReportsPage() {
  const supabase = createClient()

  const [reports, setReports] = useState<DailyReport[]>([])
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'custom'>('week')
  const [customDateRange, setCustomDateRange] = useState({
    start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  })
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    loadReports()
  }, [selectedPeriod, customDateRange])

  const getDateRange = (): ReportPeriod => {
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]

    switch (selectedPeriod) {
      case 'week': {
        const weekAgo = new Date(today)
        weekAgo.setDate(weekAgo.getDate() - 6)
        return {
          start: weekAgo.toISOString().split('T')[0],
          end: todayStr,
          label: 'Last 7 Days',
        }
      }
      case 'month': {
        const monthAgo = new Date(today)
        monthAgo.setDate(monthAgo.getDate() - 29)
        return {
          start: monthAgo.toISOString().split('T')[0],
          end: todayStr,
          label: 'Last 30 Days',
        }
      }
      case 'custom':
        return {
          start: customDateRange.start,
          end: customDateRange.end,
          label: 'Custom Range',
        }
    }
  }

  const loadReports = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      const range = getDateRange()

      const { data, error } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', range.start)
        .lte('date', range.end)
        .order('date', { ascending: true })

      if (error) throw error
      setReports(data || [])
    } catch (error) {
      console.error('Error loading reports:', error)
      toast.error('Failed to load reports')
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = () => {
    if (reports.length === 0) {
      return {
        avgProductivity: 0,
        totalProductiveTime: 0,
        totalSessions: 0,
        bestDay: null,
        worstDay: null,
        currentStreak: 0,
        improvement: 0,
        topActivities: [],
      }
    }

    // Average productivity
    const avgProductivity = reports.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / reports.length

    // Total productive time
    const totalProductiveTime = reports.reduce((sum, r) => sum + (r.total_productive_time || 0), 0)

    // Total sessions
    const totalSessions = reports.reduce((sum, r) => sum + r.total_sessions, 0)

    // Best and worst days
    const sortedByProductivity = [...reports].sort((a, b) => 
      (b.avg_productivity_score || 0) - (a.avg_productivity_score || 0)
    )
    const bestDay = sortedByProductivity[0]
    const worstDay = sortedByProductivity[sortedByProductivity.length - 1]

    // Calculate streak
    let currentStreak = 0
    for (let i = reports.length - 1; i >= 0; i--) {
      if (reports[i].total_sessions > 0) {
        currentStreak++
      } else {
        break
      }
    }

    // Calculate improvement (compare first half to second half)
    const midPoint = Math.floor(reports.length / 2)
    const firstHalf = reports.slice(0, midPoint)
    const secondHalf = reports.slice(midPoint)
    
    const firstHalfAvg = firstHalf.length > 0
      ? firstHalf.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / firstHalf.length
      : 0
    
    const secondHalfAvg = secondHalf.length > 0
      ? secondHalf.reduce((sum, r) => sum + (r.avg_productivity_score || 0), 0) / secondHalf.length
      : 0

    const improvement = calculatePercentageChange(secondHalfAvg, firstHalfAvg)

    // Aggregate top activities
    const activityMap = new Map<string, { duration: number; count: number }>()
    reports.forEach(report => {
      if (report.top_activities) {
        (report.top_activities as ActivityType[]).forEach(activity => {
          const existing = activityMap.get(activity.name) || { duration: 0, count: 0 }
          activityMap.set(activity.name, {
            duration: existing.duration + activity.duration,
            count: existing.count + 1,
          })
        })
      }
    })

    const topActivities = Array.from(activityMap.entries())
      .map(([name, data]) => ({
        name,
        duration: data.duration,
        frequency: data.count,
      }))
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5)

    return {
      avgProductivity,
      totalProductiveTime,
      totalSessions,
      bestDay,
      worstDay,
      currentStreak,
      improvement,
      topActivities,
    }
  }

  const exportReport = async (format: 'pdf' | 'csv') => {
    // This would typically generate and download a report
    toast.info(`Export to ${format.toUpperCase()} coming soon!`)
  }

  const shareReport = async () => {
    // This would generate a shareable link
    toast.info('Share functionality coming soon!')
  }

  const stats = calculateStats()
  const dateRange = getDateRange()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            Track your productivity trends and insights
          </p>
        </div>
        <div className="flex gap-2 mt-4 sm:mt-0">
          <button
            onClick={() => exportReport('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={shareReport}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex gap-2">
          {(['week', 'month', 'custom'] as const).map(period => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-accent'
              }`}
            >
              {period === 'week' ? 'Last 7 Days' : period === 'month' ? 'Last 30 Days' : 'Custom'}
            </button>
          ))}
        </div>
        
        {selectedPeriod === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customDateRange.start}
              onChange={(e) => setCustomDateRange({ ...customDateRange, start: e.target.value })}
              className="form-input"
            />
            <span className="text-muted-foreground">to</span>
            <input
              type="date"
              value={customDateRange.end}
              onChange={(e) => setCustomDateRange({ ...customDateRange, end: e.target.value })}
              className="form-input"
            />
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <span className={`text-sm font-medium flex items-center gap-1 ${
              stats.improvement > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stats.improvement > 0 ? (
                <ArrowUp className="h-3 w-3" />
              ) : (
                <ArrowDown className="h-3 w-3" />
              )}
              {formatPercentage(Math.abs(stats.improvement))}
            </span>
          </div>
          <p className="text-2xl font-bold">{stats.avgProductivity.toFixed(1)}%</p>
          <p className="text-sm text-muted-foreground">Avg Productivity</p>
        </div>

        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Clock className="h-5 w-5 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-bold">{formatMinutes(stats.totalProductiveTime)}</p>
          <p className="text-sm text-muted-foreground">Total Productive Time</p>
        </div>

        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Target className="h-5 w-5 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-bold">{stats.totalSessions}</p>
          <p className="text-sm text-muted-foreground">Total Sessions</p>
        </div>

        <div className="bg-card rounded-lg border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Flame className="h-5 w-5 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-bold">{stats.currentStreak}</p>
          <p className="text-sm text-muted-foreground">Day Streak</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Productivity Chart */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-lg border p-6">
            <h2 className="text-lg font-semibold mb-4">Productivity Trend</h2>
            {reports.length > 0 ? (
              <>
                <ProductivityChart 
                  data={reports.map(r => r.avg_productivity_score || 0)}
                />
                <div className="flex justify-between mt-4 text-xs text-muted-foreground">
                  <span>{formatDate(dateRange.start)}</span>
                  <span>{formatDate(dateRange.end)}</span>
                </div>
              </>
            ) : (
              <div className="h-[200px] flex items-center justify-center">
                <p className="text-muted-foreground">No data available for this period</p>
              </div>
            )}
          </div>

          {/* Best & Worst Days */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            {stats.bestDay && (
              <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-lg border border-green-500/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium">Best Day</span>
                </div>
                <p className="text-2xl font-bold text-green-600">
                  {stats.bestDay.avg_productivity_score?.toFixed(0)}%
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(stats.bestDay.date)}
                </p>
              </div>
            )}

            {stats.worstDay && (
              <div className="bg-gradient-to-br from-red-500/10 to-orange-500/10 rounded-lg border border-red-500/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium">Needs Improvement</span>
                </div>
                <p className="text-2xl font-bold text-red-600">
                  {stats.worstDay.avg_productivity_score?.toFixed(0)}%
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(stats.worstDay.date)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Top Activities */}
          <div className="bg-card rounded-lg border p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Top Activities</h2>
            </div>
            {stats.topActivities.length > 0 ? (
              <div className="space-y-3">
                {stats.topActivities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{activity.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatMinutes(activity.duration)} total
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-primary/10 rounded-full">
                      {activity.frequency}x
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No activity data yet</p>
            )}
          </div>

          {/* AI Insights */}
          <div className="bg-gradient-to-br from-blue-600/10 to-purple-600/10 rounded-lg border border-primary/20 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">AI Insights</h2>
            </div>
            <div className="space-y-3 text-sm">
              {stats.improvement > 0 ? (
                <p>
                  <span className="font-medium text-green-600">Great progress!</span> Your productivity improved by {formatPercentage(Math.abs(stats.improvement))} during this period.
                </p>
              ) : stats.improvement < 0 ? (
                <p>
                  <span className="font-medium text-orange-600">Room for improvement.</span> Your productivity decreased by {formatPercentage(Math.abs(stats.improvement))}. Try focusing on deep work sessions.
                </p>
              ) : (
                <p>Your productivity remained stable during this period.</p>
              )}

              {stats.currentStreak >= 5 && (
                <p>
                  <span className="font-medium">🔥 Amazing streak!</span> You've been consistent for {stats.currentStreak} days straight.
                </p>
              )}

              {stats.avgProductivity >= 80 && (
                <p>
                  <span className="font-medium">⭐ Excellent performance!</span> Your average productivity is in the top tier.
                </p>
              )}

              {stats.avgProductivity < 50 && (
                <p>
                  Consider using the Pomodoro technique to improve focus and reduce distractions.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Reports Table */}
      <div className="mt-6">
        <div className="bg-card rounded-lg border overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold">Daily Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr className="text-left">
                  <th className="px-6 py-3 text-sm font-medium">Date</th>
                  <th className="px-6 py-3 text-sm font-medium">Productivity</th>
                  <th className="px-6 py-3 text-sm font-medium">Time</th>
                  <th className="px-6 py-3 text-sm font-medium">Sessions</th>
                  <th className="px-6 py-3 text-sm font-medium">Top Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 text-sm">
                      {formatDate(report.date, { relative: true })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-medium ${getProductivityColor(report.avg_productivity_score || 0)}`}>
                        {report.avg_productivity_score?.toFixed(0) || 0}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {formatMinutes(report.total_productive_time || 0)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {report.total_sessions}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {report.top_activities && (report.top_activities as ActivityType[]).length > 0
                        ? (report.top_activities as ActivityType[])[0].name
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}