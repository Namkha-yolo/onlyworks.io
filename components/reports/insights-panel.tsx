import React, { useState, useEffect, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip, RichTooltip } from '@/components/ui/tooltip'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Brain,
  Target,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  Lightbulb,
  Award,
  Clock,
  Calendar,
  Activity,
  Coffee,
  Zap,
  Flag,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Share2,
  Bookmark,
  RefreshCw,
  Filter,
  BarChart3,
  Users,
  Briefcase,
  Star,
  AlertTriangle,
  Bell,
  Gift,
  Trophy,
  Flame,
  Heart,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface InsightsPanelProps {
  data?: InsightData[]
  loading?: boolean
  variant?: 'default' | 'compact' | 'detailed' | 'cards'
  showCategories?: boolean
  showActions?: boolean
  showPriority?: boolean
  maxInsights?: number
  autoRefresh?: boolean
  refreshInterval?: number // in seconds
  onInsightClick?: (insight: InsightData) => void
  onActionClick?: (insight: InsightData, action: string) => void
  onRefresh?: () => void
  className?: string
}

interface InsightData {
  id: string
  type: 'achievement' | 'improvement' | 'warning' | 'tip' | 'trend' | 'milestone'
  category: 'productivity' | 'focus' | 'health' | 'tasks' | 'goals' | 'general'
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
  metric?: {
    value: number
    unit?: string
    change?: number
    target?: number
  }
  actions?: {
    label: string
    action: string
    primary?: boolean
  }[]
  timestamp?: string
  read?: boolean
  pinned?: boolean
}

const INSIGHT_ICONS = {
  achievement: <Trophy className="h-5 w-5" />,
  improvement: <TrendingUp className="h-5 w-5" />,
  warning: <AlertTriangle className="h-5 w-5" />,
  tip: <Lightbulb className="h-5 w-5" />,
  trend: <BarChart3 className="h-5 w-5" />,
  milestone: <Flag className="h-5 w-5" />,
}

const CATEGORY_ICONS = {
  productivity: <Activity className="h-4 w-4" />,
  focus: <Brain className="h-4 w-4" />,
  health: <Heart className="h-4 w-4" />,
  tasks: <CheckCircle className="h-4 w-4" />,
  goals: <Target className="h-4 w-4" />,
  general: <Info className="h-4 w-4" />,
}

const TYPE_COLORS = {
  achievement: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  improvement: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  tip: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  trend: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  milestone: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
}

const PRIORITY_COLORS = {
  high: 'border-red-500',
  medium: 'border-amber-500',
  low: 'border-gray-300',
}

// Generate sample insights if none provided
function generateSampleInsights(): InsightData[] {
  return [
    {
      id: '1',
      type: 'achievement',
      category: 'productivity',
      priority: 'high',
      title: 'New Productivity Record!',
      description: 'You achieved 92% productivity today, your highest this month. Your focus sessions were 20% longer than average.',
      metric: {
        value: 92,
        unit: '%',
        change: 15,
        target: 80,
      },
      actions: [
        { label: 'View Details', action: 'view', primary: true },
        { label: 'Share', action: 'share' },
      ],
      timestamp: new Date().toISOString(),
      pinned: true,
    },
    {
      id: '2',
      type: 'warning',
      category: 'health',
      priority: 'high',
      title: 'Break Time Reminder',
      description: "You've been working for 2 hours straight. Taking regular breaks improves focus and prevents burnout.",
      actions: [
        { label: 'Take a Break', action: 'break', primary: true },
        { label: 'Snooze', action: 'snooze' },
      ],
      timestamp: new Date().toISOString(),
    },
    {
      id: '3',
      type: 'trend',
      category: 'focus',
      priority: 'medium',
      title: 'Focus Pattern Detected',
      description: 'Your peak focus hours are between 2 PM and 5 PM. Schedule important tasks during this time for maximum efficiency.',
      metric: {
        value: 3,
        unit: 'hours',
      },
      actions: [
        { label: 'Optimize Schedule', action: 'schedule' },
      ],
      timestamp: new Date().toISOString(),
    },
    {
      id: '4',
      type: 'tip',
      category: 'tasks',
      priority: 'low',
      title: 'Task Management Tip',
      description: 'Try the Pomodoro Technique: Work for 25 minutes, then take a 5-minute break. This can boost productivity by up to 25%.',
      actions: [
        { label: 'Try It', action: 'pomodoro' },
        { label: 'Learn More', action: 'learn' },
      ],
      timestamp: new Date().toISOString(),
    },
    {
      id: '5',
      type: 'milestone',
      category: 'goals',
      priority: 'medium',
      title: '7-Day Streak Achievement',
      description: "Congratulations! You've maintained consistent productivity for 7 days straight. Keep up the momentum!",
      metric: {
        value: 7,
        unit: 'days',
      },
      actions: [
        { label: 'View Progress', action: 'progress' },
      ],
      timestamp: new Date().toISOString(),
      pinned: true,
    },
    {
      id: '6',
      type: 'improvement',
      category: 'productivity',
      priority: 'medium',
      title: 'Weekly Improvement',
      description: 'Your productivity increased by 12% compared to last week. Focus time improved by 45 minutes daily.',
      metric: {
        value: 12,
        unit: '%',
        change: 12,
      },
      timestamp: new Date().toISOString(),
    },
  ]
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  data: propData,
  loading = false,
  variant = 'default',
  showCategories = true,
  showActions = true,
  showPriority = true,
  maxInsights = 6,
  autoRefresh = false,
  refreshInterval = 60,
  onInsightClick,
  onActionClick,
  onRefresh,
  className,
}) => {
  const [insights, setInsights] = useState<InsightData[]>(propData || generateSampleInsights())
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [expandedInsights, setExpandedInsights] = useState<Set<string>>(new Set())
  const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set())
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Filter insights
  const filteredInsights = useMemo(() => {
    let filtered = insights.filter(i => !dismissedInsights.has(i.id))
    
    if (selectedCategory) {
      filtered = filtered.filter(i => i.category === selectedCategory)
    }

    // Sort by priority and pinned status
    filtered.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1
      
      const priorityOrder = { high: 0, medium: 1, low: 2 }
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    })

    return filtered.slice(0, maxInsights)
  }, [insights, selectedCategory, dismissedInsights, maxInsights])

  // Group insights by category
  const groupedInsights = useMemo(() => {
    const groups: Record<string, InsightData[]> = {}
    
    filteredInsights.forEach(insight => {
      if (!groups[insight.category]) {
        groups[insight.category] = []
      }
      groups[insight.category].push(insight)
    })

    return groups
  }, [filteredInsights])

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh || !onRefresh) return

    const interval = setInterval(() => {
      handleRefresh()
    }, refreshInterval * 1000)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, onRefresh])

  // Update insights when prop changes
  useEffect(() => {
    if (propData) {
      setInsights(propData)
    }
  }, [propData])

  // Handle refresh
  const handleRefresh = async () => {
    setIsRefreshing(true)
    await onRefresh?.()
    
    // Simulate refresh delay
    setTimeout(() => {
      setIsRefreshing(false)
      // Add a new sample insight to show refresh worked
      const newInsight: InsightData = {
        id: `new-${Date.now()}`,
        type: 'tip',
        category: 'general',
        priority: 'low',
        title: 'Fresh Insight',
        description: 'This is a newly generated insight from the refresh.',
        timestamp: new Date().toISOString(),
      }
      setInsights(prev => [newInsight, ...prev])
    }, 1000)
  }

  // Toggle insight expansion
  const toggleExpanded = (insightId: string) => {
    setExpandedInsights(prev => {
      const next = new Set(prev)
      if (next.has(insightId)) {
        next.delete(insightId)
      } else {
        next.add(insightId)
      }
      return next
    })
  }

  // Dismiss insight
  const dismissInsight = (insightId: string) => {
    setDismissedInsights(prev => new Set(prev).add(insightId))
  }

  // Mark as read
  const markAsRead = (insightId: string) => {
    setInsights(prev =>
      prev.map(i => i.id === insightId ? { ...i, read: true } : i)
    )
  }

  // Toggle pin
  const togglePin = (insightId: string) => {
    setInsights(prev =>
      prev.map(i => i.id === insightId ? { ...i, pinned: !i.pinned } : i)
    )
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Empty state
  if (filteredInsights.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="py-12">
          <div className="text-center">
            <Sparkles className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              No insights available
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Check back later for personalized recommendations
            </p>
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="mt-4"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render insight card
  const renderInsight = (insight: InsightData, isExpanded: boolean = false) => {
    const Icon = INSIGHT_ICONS[insight.type]
    const CategoryIcon = CATEGORY_ICONS[insight.category]
    const typeColor = TYPE_COLORS[insight.type]
    const priorityColor = showPriority ? PRIORITY_COLORS[insight.priority] : ''

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: -100 }}
        className={cn(
          'relative rounded-lg border bg-white dark:bg-gray-900 p-4 transition-all',
          priorityColor,
          !insight.read && 'bg-blue-50/50 dark:bg-blue-950/20',
          'hover:shadow-md cursor-pointer'
        )}
        onClick={() => {
          markAsRead(insight.id)
          onInsightClick?.(insight)
        }}
      >
        {/* Pin indicator */}
        {insight.pinned && (
          <div className="absolute -top-2 -right-2">
            <div className="relative">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={cn('p-2 rounded-lg', typeColor)}>
              {Icon}
            </div>
            <div>
              <h4 className="font-medium text-sm">{insight.title}</h4>
              {showCategories && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    {CategoryIcon}
                    {insight.category}
                  </span>
                  {insight.timestamp && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-xs text-gray-500">
                        {new Date(insight.timestamp).toLocaleTimeString()}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Actions menu */}
          <div className="flex items-center gap-1">
            <SimpleTooltip content={insight.pinned ? 'Unpin' : 'Pin'}>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  togglePin(insight.id)
                }}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Star className={cn(
                  'h-3 w-3',
                  insight.pinned ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                )} />
              </button>
            </SimpleTooltip>
            <SimpleTooltip content="Dismiss">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  dismissInsight(insight.id)
                }}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-3 w-3 text-gray-400" />
              </button>
            </SimpleTooltip>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3">
          <p className={cn(
            'text-sm text-gray-600 dark:text-gray-400',
            isExpanded ? '' : 'line-clamp-2'
          )}>
            {insight.description}
          </p>

          {/* Metric */}
          {insight.metric && (
            <div className="flex items-center gap-4">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">
                  {insight.metric.value}
                </span>
                {insight.metric.unit && (
                  <span className="text-sm text-gray-500">
                    {insight.metric.unit}
                  </span>
                )}
              </div>
              {insight.metric.change !== undefined && (
                <div className={cn(
                  'flex items-center gap-1 text-sm',
                  insight.metric.change > 0 ? 'text-green-600' : 'text-red-600'
                )}>
                  {insight.metric.change > 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {Math.abs(insight.metric.change)}%
                </div>
              )}
              {insight.metric.target && (
                <div className="flex-1">
                  <Progress 
                    value={(insight.metric.value / insight.metric.target) * 100}
                    className="h-2"
                  />
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          {showActions && insight.actions && insight.actions.length > 0 && (
            <div className="flex items-center gap-2 pt-2">
              {insight.actions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.primary ? 'default' : 'outline'}
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    onActionClick?.(insight, action.action)
                  }}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Expand/Collapse for long content */}
        {insight.description.length > 100 && variant !== 'cards' && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleExpanded(insight.id)
            }}
            className="mt-2 text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400"
          >
            {isExpanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </motion.div>
    )
  }

  // Render based on variant
  if (variant === 'cards') {
    return (
      <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4', className)}>
        <AnimatePresence>
          {filteredInsights.map(insight => (
            <div key={insight.id}>
              {renderInsight(insight, true)}
            </div>
          ))}
        </AnimatePresence>
      </div>
    )
  }

  if (variant === 'compact') {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Quick Insights</CardTitle>
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={cn(
                  'h-4 w-4',
                  isRefreshing && 'animate-spin'
                )} />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <AnimatePresence>
              {filteredInsights.slice(0, 3).map(insight => (
                <motion.div
                  key={insight.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer"
                  onClick={() => onInsightClick?.(insight)}
                >
                  <div className={cn('p-1.5 rounded', TYPE_COLORS[insight.type])}>
                    {INSIGHT_ICONS[insight.type]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{insight.title}</p>
                    <p className="text-xs text-gray-500 truncate">{insight.description}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Default and detailed variants
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">AI Insights</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Personalized recommendations based on your activity
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Category filter */}
            {showCategories && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={cn(
                    'px-2 py-1 rounded text-xs font-medium transition-colors',
                    !selectedCategory
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  )}
                >
                  All
                </button>
                {Object.keys(CATEGORY_ICONS).map(category => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={cn(
                      'px-2 py-1 rounded text-xs font-medium transition-colors capitalize',
                      selectedCategory === category
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                    )}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {/* Refresh button */}
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={cn(
                  'h-4 w-4',
                  isRefreshing && 'animate-spin'
                )} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredInsights.map(insight => (
              <div key={insight.id}>
                {renderInsight(insight, expandedInsights.has(insight.id))}
              </div>
            ))}
          </AnimatePresence>
        </div>

        {/* Load more */}
        {insights.length > maxInsights && (
          <div className="mt-4 text-center">
            <Button variant="outline" size="sm">
              View All Insights
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}