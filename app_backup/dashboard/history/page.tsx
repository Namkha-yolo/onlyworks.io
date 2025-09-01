'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Calendar,
  Camera,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  Filter,
  Image,
  Play,
  Search,
  Target,
  TrendingUp,
  Video,
  X,
  Trash2,
  MoreVertical,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  formatDate,
  formatDuration,
  formatMinutes,
  formatTimeAgo,
  formatBytes,
  getProductivityColor,
  getStatusBadgeVariant,
} from '@/lib/utils'
import type { Session, Screenshot } from '@/types'

interface SessionWithScreenshots extends Session {
  screenshots?: Screenshot[]
  screenshot_count?: number
}

export default function HistoryPage() {
  const supabase = createClient()

  const [sessions, setSessions] = useState<SessionWithScreenshots[]>([])
  const [expandedSessions, setExpandedSessions] = useState<Set<string>>(new Set())
  const [selectedSession, setSelectedSession] = useState<SessionWithScreenshots | null>(null)
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [selectedScreenshot, setSelectedScreenshot] = useState<Screenshot | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingScreenshots, setIsLoadingScreenshots] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  })
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'active' | 'error'>('all')
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    loadSessions()
  }, [dateRange, filterStatus])

  const loadSessions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      let query = supabase
        .from('sessions')
        .select(`
          *,
          screenshot_count:screenshots(count)
        `)
        .eq('user_id', user.id)
        .gte('started_at', dateRange.start)
        .lte('started_at', dateRange.end + 'T23:59:59')
        .order('started_at', { ascending: false })

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus)
      }

      const { data, error } = await query

      if (error) throw error

      // Transform the data to include screenshot count
      const sessionsWithCount = (data || []).map(session => ({
        ...session,
        screenshot_count: session.screenshot_count?.[0]?.count || 0
      }))

      setSessions(sessionsWithCount)
    } catch (error) {
      console.error('Error loading sessions:', error)
      toast.error('Failed to load session history')
    } finally {
      setIsLoading(false)
    }
  }

  const loadSessionScreenshots = async (sessionId: string) => {
    setIsLoadingScreenshots(true)
    
    try {
      const { data, error } = await supabase
        .from('screenshots')
        .select('*')
        .eq('session_id', sessionId)
        .order('captured_at', { ascending: true })

      if (error) throw error
      setScreenshots(data || [])
    } catch (error) {
      console.error('Error loading screenshots:', error)
      toast.error('Failed to load screenshots')
    } finally {
      setIsLoadingScreenshots(false)
    }
  }

  const toggleSessionExpanded = async (sessionId: string) => {
    const newExpanded = new Set(expandedSessions)
    
    if (newExpanded.has(sessionId)) {
      newExpanded.delete(sessionId)
      setScreenshots([])
    } else {
      newExpanded.add(sessionId)
      await loadSessionScreenshots(sessionId)
    }
    
    setExpandedSessions(newExpanded)
  }

  const deleteSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to delete this session and all its screenshots?')) return

    try {
      // Delete all screenshots from storage first
      const { data: screenshots } = await supabase
        .from('screenshots')
        .select('file_path')
        .eq('session_id', sessionId)

      if (screenshots && screenshots.length > 0) {
        const filePaths = screenshots.map(s => s.file_path)
        await supabase.storage
          .from('screenshots')
          .remove(filePaths)
      }

      // Delete session (screenshots will be cascade deleted)
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('id', sessionId)

      if (error) throw error

      setSessions(sessions.filter(s => s.id !== sessionId))
      toast.success('Session deleted successfully')
    } catch (error) {
      console.error('Error deleting session:', error)
      toast.error('Failed to delete session')
    }
  }

  const viewScreenshot = async (screenshot: Screenshot) => {
    try {
      const { data } = supabase.storage
        .from('screenshots')
        .getPublicUrl(screenshot.file_path)

      if (data?.publicUrl) {
        setSelectedScreenshot(screenshot)
      }
    } catch (error) {
      console.error('Error viewing screenshot:', error)
      toast.error('Failed to load screenshot')
    }
  }

  const downloadSession = async (session: SessionWithScreenshots) => {
    toast.info('Download feature coming soon!')
    // This would generate a report or export session data
  }

  const getSessionDuration = (session: SessionWithScreenshots) => {
    if (!session.ended_at) return 'Ongoing'
    
    const start = new Date(session.started_at).getTime()
    const end = new Date(session.ended_at).getTime()
    const durationSeconds = Math.floor((end - start) / 1000)
    
    return formatDuration(durationSeconds)
  }

  const filteredSessions = sessions.filter(session => {
    if (!searchQuery) return true
    return session.title.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const getScreenshotUrl = (path: string) => {
    const { data } = supabase.storage
      .from('screenshots')
      .getPublicUrl(path)
    return data?.publicUrl || ''
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <Clock className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight mb-2">Session History</h1>
        <p className="text-muted-foreground">
          Review your past recording sessions and screenshots
        </p>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions..."
              className="form-input pl-10"
            />
          </div>

          {/* Date Range */}
          <div className="flex gap-2">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="form-input flex-1"
            />
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="form-input flex-1"
            />
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="form-input"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="active">Active</option>
            <option value="error">Error</option>
          </select>

          {/* Stats */}
          <div className="flex items-center justify-end gap-4 text-sm">
            <span className="text-muted-foreground">
              {filteredSessions.length} sessions
            </span>
            <span className="text-muted-foreground">
              {filteredSessions.reduce((acc, s) => acc + (s.screenshot_count || 0), 0)} screenshots
            </span>
          </div>
        </div>
      </div>

      {/* Sessions List */}
      {filteredSessions.length > 0 ? (
        <div className="space-y-4">
          {filteredSessions.map((session) => (
            <div
              key={session.id}
              className="bg-card rounded-lg border overflow-hidden"
            >
              {/* Session Header */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleSessionExpanded(session.id)}
                    className="mt-1 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {expandedSessions.has(session.id) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-medium">{session.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${getStatusBadgeVariant(session.status)}`}>
                            {session.status}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(session.started_at, { relative: true, time: true })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {getSessionDuration(session)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Camera className="h-3 w-3" />
                            {session.screenshot_count || session.total_screenshots || 0} screenshots
                          </span>
                          {session.avg_productivity_score && (
                            <span className={`flex items-center gap-1 font-medium ${getProductivityColor(session.avg_productivity_score)}`}>
                              <TrendingUp className="h-3 w-3" />
                              {session.avg_productivity_score.toFixed(0)}% productivity
                            </span>
                          )}
                        </div>

                        {/* Session Summary */}
                        {session.session_summary && (
                          <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                            <p className="text-sm font-medium mb-1">Session Summary</p>
                            <div className="text-sm text-muted-foreground space-y-1">
                              {(session.session_summary as any).keyInsights?.slice(0, 2).map((insight: string, i: number) => (
                                <p key={i}>• {insight}</p>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => downloadSession(session)}
                          className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                          title="Download session data"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteSession(session.id)}
                          className="p-2 text-muted-foreground hover:text-red-600 transition-colors"
                          title="Delete session"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Screenshots Grid */}
                {expandedSessions.has(session.id) && (
                  <div className="mt-4 pl-7">
                    {isLoadingScreenshots ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="text-center">
                          <Camera className="h-8 w-8 text-muted-foreground mx-auto mb-2 animate-pulse" />
                          <p className="text-sm text-muted-foreground">Loading screenshots...</p>
                        </div>
                      </div>
                    ) : screenshots.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {screenshots.map((screenshot) => (
                          <div
                            key={screenshot.id}
                            className="relative group cursor-pointer"
                            onClick={() => viewScreenshot(screenshot)}
                          >
                            <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                              {screenshot.thumbnail_path ? (
                                <img
                                  src={getScreenshotUrl(screenshot.thumbnail_path)}
                                  alt="Screenshot thumbnail"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Image className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                            </div>
                            
                            {/* Overlay */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                              <Eye className="h-5 w-5 text-white" />
                            </div>

                            {/* Badge */}
                            {screenshot.ai_analysis && (
                              <div className="absolute top-1 right-1">
                                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                                  (screenshot.ai_analysis as any).productivityScore >= 70
                                    ? 'bg-green-500 text-white'
                                    : (screenshot.ai_analysis as any).productivityScore >= 40
                                    ? 'bg-yellow-500 text-white'
                                    : 'bg-red-500 text-white'
                                }`}>
                                  {(screenshot.ai_analysis as any).productivityScore}%
                                </span>
                              </div>
                            )}

                            {/* Timestamp */}
                            <div className="absolute bottom-1 left-1">
                              <span className="text-xs px-1.5 py-0.5 bg-black/70 text-white rounded">
                                {formatTimeAgo(screenshot.captured_at)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">No screenshots found for this session</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border">
          <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">No sessions found</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting your filters or date range
          </p>
        </div>
      )}

      {/* Screenshot Viewer Modal */}
      {selectedScreenshot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setSelectedScreenshot(null)}
        >
          <div
            className="relative max-w-7xl max-h-[90vh] bg-card rounded-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-4">
                <h3 className="font-medium">Screenshot Details</h3>
                <span className="text-sm text-muted-foreground">
                  {formatDate(selectedScreenshot.captured_at, { time: true })}
                </span>
                {selectedScreenshot.ai_analysis && (
                  <span className={`text-sm font-medium ${
                    getProductivityColor((selectedScreenshot.ai_analysis as any).productivityScore || 0)
                  }`}>
                    {(selectedScreenshot.ai_analysis as any).productivityScore}% Productive
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedScreenshot(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Image */}
            <div className="p-4">
              <img
                src={getScreenshotUrl(selectedScreenshot.file_path)}
                alt="Screenshot"
                className="w-full h-auto rounded-lg"
              />
            </div>

            {/* AI Analysis */}
            {selectedScreenshot.ai_analysis && (
              <div className="p-4 border-t">
                <h4 className="font-medium mb-2">AI Analysis</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Activity</p>
                    <p className="font-medium">{(selectedScreenshot.ai_analysis as any).activity}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Focus Level</p>
                    <p className="font-medium">{(selectedScreenshot.ai_analysis as any).focusLevel}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Distraction Level</p>
                    <p className="font-medium">{(selectedScreenshot.ai_analysis as any).distractionLevel}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Applications</p>
                    <p className="font-medium">
                      {(selectedScreenshot.ai_analysis as any).applications?.join(', ') || 'N/A'}
                    </p>
                  </div>
                </div>
                {(selectedScreenshot.ai_analysis as any).insights && (
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-1">Insights</p>
                    <ul className="space-y-1">
                      {(selectedScreenshot.ai_analysis as any).insights.map((insight: string, i: number) => (
                        <li key={i} className="text-sm">• {insight}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}