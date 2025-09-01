import React, { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  Activity,
  Calendar,
  CheckCircle,
  Circle,
  Clock,
  FileText,
  Image,
  Monitor,
  MousePointer,
  Pause,
  Play,
  Square,
  Target,
  TrendingUp,
  User,
  Zap,
  AlertCircle,
  Coffee,
  Brain,
  Camera,
  MoreHorizontal,
  Filter,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { format, formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns'

interface ActivityItem {
  id: string
  type: 'session_start' | 'session_end' | 'screenshot' | 'task_complete' | 'break' | 'milestone' | 'productivity_peak' | 'focus_time'
  title: string
  description?: string
  timestamp: string
  duration?: number
  metadata?: {
    productivity?: number
    taskCount?: number
    screenshotUrl?: string
    sessionId?: string
    taskId?: string
  }
  icon?: React.ReactNode
  color?: string
}

interface ActivityTimelineProps {
  activities?: ActivityItem[]
  loading?: boolean
  groupBy?: 'time' | 'type' | 'session'
  showFilters?: boolean
  maxItems?: number
  className?: string
  onActivityClick?: (activity: ActivityItem) => void
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities: propActivities,
  loading = false,
  groupBy = 'time',
  showFilters = true,
  maxItems = 20,
  className,
  onActivityClick,
}) => {
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [viewMode, setViewMode] = useState<'compact' | 'detailed'>('detailed')

  // Generate sample activities if none provided
  const activities = propActivities || generateSampleActivities()

  // Activity type configurations
  const activityConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    session_start: {
      icon: <Play className="h-4 w-4" />,
      color: 'bg-green-500',
      label: 'Session Started',
    },
    session_end: {
      icon: <Square className="h-4 w-4" />,
      color: 'bg-gray-500',
      label: 'Session Ended',
    },
    screenshot: {
      icon: <Camera className="h-4 w-4" />,
      color: 'bg-blue-500',
      label: 'Screenshot Captured',
    },
    task_complete: {
      icon: <CheckCircle className="h-4 w-4" />,
      color: 'bg-purple-500',
      label: 'Task Completed',
    },
    break: {
      icon: <Coffee className="h-4 w-4" />,
      color: 'bg-amber-500',
      label: 'Break Time',
    },
    milestone: {
      icon: <Target className="h-4 w-4" />,
      color: 'bg-indigo-500',
      label: 'Milestone Reached',
    },
    productivity_peak: {
      icon: <TrendingUp className="h-4 w-4" />,
      color: 'bg-green-600',
      label: 'Productivity Peak',
    },
    focus_time: {
      icon: <Brain className="h-4 w-4" />,
      color: 'bg-pink-500',
      label: 'Deep Focus',
    },
  }

  // Filter activities
  const filteredActivities = activities.filter((activity) => {
    if (selectedTypes.size === 0) return true
    return selectedTypes.has(activity.type)
  }).slice(0, maxItems)

  // Group activities
  const groupedActivities = groupActivities(filteredActivities, groupBy)

  function groupActivities(items: ActivityItem[], by: string) {
    const groups: Record<string, ActivityItem[]> = {}

    items.forEach((item) => {
      let key = ''
      const date = parseISO(item.timestamp)

      switch (by) {
        case 'time':
          if (isToday(date)) {
            key = 'Today'
          } else if (isYesterday(date)) {
            key = 'Yesterday'
          } else {
            key = format(date, 'EEEE, MMMM d')
          }
          break
        case 'type':
          key = activityConfig[item.type]?.label || item.type
          break
        case 'session':
          key = item.metadata?.sessionId || 'No Session'
          break
        default:
          key = 'All Activities'
      }

      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(item)
    })

    return groups
  }

  const toggleGroup = (group: string) => {
    const newExpanded = new Set(expandedGroups)
    if (newExpanded.has(group)) {
      newExpanded.delete(group)
    } else {
      newExpanded.add(group)
    }
    setExpandedGroups(newExpanded)
  }

  const toggleTypeFilter = (type: string) => {
    const newTypes = new Set(selectedTypes)
    if (newTypes.has(type)) {
      newTypes.delete(type)
    } else {
      newTypes.add(type)
    }
    setSelectedTypes(newTypes)
  }

  const formatTime = (timestamp: string) => {
    const date = parseISO(timestamp)
    return format(date, 'h:mm a')
  }

  const formatDuration = (minutes?: number) => {
    if (!minutes) return ''
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">Activity Timeline</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Track your daily activities and milestones
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
              <button
                onClick={() => setViewMode('compact')}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium transition-colors',
                  viewMode === 'compact'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                )}
              >
                Compact
              </button>
              <button
                onClick={() => setViewMode('detailed')}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium transition-colors',
                  viewMode === 'detailed'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                )}
              >
                Detailed
              </button>
            </div>

            {showFilters && (
              <Button variant="outline" size="sm">
                <Filter className="mr-1 h-3 w-3" />
                Filter
              </Button>
            )}
          </div>
        </div>

        {/* Type Filters */}
        {showFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(activityConfig).map(([type, config]) => (
              <button
                key={type}
                onClick={() => toggleTypeFilter(type)}
                className={cn(
                  'flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  selectedTypes.size === 0 || selectedTypes.has(type)
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                )}
              >
                {config.icon}
                {config.label}
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-4">
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />

          {/* Grouped Activities */}
          <div className="space-y-6">
            {Object.entries(groupedActivities).map(([group, items]) => (
              <div key={group}>
                {/* Group Header */}
                {groupBy !== 'time' && (
                  <button
                    onClick={() => toggleGroup(group)}
                    className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    {expandedGroups.has(group) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    {group}
                    <span className="text-xs text-gray-500">({items.length})</span>
                  </button>
                )}

                {groupBy === 'time' && (
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {group}
                    </span>
                    <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                  </div>
                )}

                {/* Activity Items */}
                {(groupBy === 'time' || expandedGroups.has(group)) && (
                  <div className="space-y-4">
                    {items.map((activity) => {
                      const config = activityConfig[activity.type]

                      return (
                        <div
                          key={activity.id}
                          onClick={() => onActivityClick?.(activity)}
                          className={cn(
                            'relative flex gap-3 rounded-lg p-2 transition-colors',
                            onActivityClick && 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50'
                          )}
                        >
                          {/* Activity Icon */}
                          <div className="relative z-10">
                            <div
                              className={cn(
                                'flex h-8 w-8 items-center justify-center rounded-full text-white',
                                config?.color || 'bg-gray-500'
                              )}
                            >
                              {activity.icon || config?.icon}
                            </div>
                          </div>

                          {/* Activity Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="font-medium text-sm">
                                  {activity.title}
                                </p>
                                {viewMode === 'detailed' && activity.description && (
                                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    {activity.description}
                                  </p>
                                )}

                                {/* Metadata */}
                                {viewMode === 'detailed' && activity.metadata && (
                                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                    {activity.metadata.productivity && (
                                      <div className="flex items-center gap-1">
                                        <Activity className="h-3 w-3" />
                                        {activity.metadata.productivity}% productivity
                                      </div>
                                    )}
                                    {activity.metadata.taskCount && (
                                      <div className="flex items-center gap-1">
                                        <CheckCircle className="h-3 w-3" />
                                        {activity.metadata.taskCount} tasks
                                      </div>
                                    )}
                                    {activity.duration && (
                                      <div className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {formatDuration(activity.duration)}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Timestamp */}
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                <SimpleTooltip content={format(parseISO(activity.timestamp), 'PPpp')}>
                                  <span>{formatTime(activity.timestamp)}</span>
                                </SimpleTooltip>
                              </div>
                            </div>

                            {/* Screenshot Preview */}
                            {viewMode === 'detailed' && activity.metadata?.screenshotUrl && (
                              <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                                <img
                                  src={activity.metadata.screenshotUrl}
                                  alt="Screenshot"
                                  className="h-24 w-full object-cover"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Load More */}
          {activities.length > maxItems && (
            <div className="mt-6 text-center">
              <Button variant="outline" size="sm">
                <MoreHorizontal className="mr-2 h-4 w-4" />
                Load More Activities
              </Button>
            </div>
          )}

          {/* Empty State */}
          {filteredActivities.length === 0 && (
            <div className="py-8 text-center">
              <Activity className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                No activities to display
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Helper function to generate sample activities
function generateSampleActivities(): ActivityItem[] {
  const now = new Date()
  const activities: ActivityItem[] = []
  const types: ActivityItem['type'][] = [
    'session_start',
    'screenshot',
    'task_complete',
    'break',
    'productivity_peak',
    'focus_time',
    'milestone',
    'session_end',
  ]

  for (let i = 0; i < 15; i++) {
    const type = types[Math.floor(Math.random() * types.length)]
    const timestamp = new Date(now.getTime() - i * 30 * 60 * 1000) // 30 minutes apart

    activities.push({
      id: `activity-${i}`,
      type,
      title: getActivityTitle(type),
      description: getActivityDescription(type),
      timestamp: timestamp.toISOString(),
      duration: type === 'focus_time' ? Math.floor(Math.random() * 60) + 30 : undefined,
      metadata: {
        productivity: type === 'productivity_peak' ? Math.floor(Math.random() * 20) + 80 : undefined,
        taskCount: type === 'task_complete' ? Math.floor(Math.random() * 5) + 1 : undefined,
        sessionId: `session-${Math.floor(i / 5)}`,
      },
    })
  }

  return activities
}

function getActivityTitle(type: ActivityItem['type']): string {
  const titles = {
    session_start: 'Started work session',
    session_end: 'Ended work session',
    screenshot: 'Activity captured',
    task_complete: 'Task completed',
    break: 'Took a break',
    milestone: 'Milestone achieved!',
    productivity_peak: 'Peak productivity',
    focus_time: 'Deep focus session',
  }
  return titles[type]
}

function getActivityDescription(type: ActivityItem['type']): string {
  const descriptions = {
    session_start: 'Beginning a new productive session',
    session_end: 'Wrapping up current work session',
    screenshot: 'Automatic screenshot captured for analysis',
    task_complete: 'Successfully finished assigned task',
    break: 'Taking a well-deserved break',
    milestone: 'Reached an important goal',
    productivity_peak: 'Exceptional focus and output detected',
    focus_time: 'Maintained deep concentration',
  }
  return descriptions[type]
}