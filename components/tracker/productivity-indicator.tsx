import React, { useState, useEffect, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SimpleTooltip, RichTooltip, ProgressTooltip } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Zap,
  Target,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Brain,
  Coffee,
  Flame,
  Award,
  Star,
  AlertTriangle,
  Info,
  ChevronUp,
  ChevronDown,
  BarChart3,
  Sparkles,
  Timer,
  MousePointer,
  Keyboard,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface ProductivityIndicatorProps {
  value: number // 0-100
  trend?: number // percentage change
  focusLevel?: 'deep' | 'moderate' | 'shallow' | 'distracted'
  activityType?: 'active' | 'passive' | 'idle' | 'break'
  streak?: number // productive minutes
  goals?: {
    daily: number
    achieved: number
  }
  variant?: 'default' | 'compact' | 'detailed' | 'minimal'
  showTips?: boolean
  showHistory?: boolean
  animated?: boolean
  className?: string
  onTipDismiss?: () => void
}

interface ProductivityTip {
  id: string
  type: 'improvement' | 'motivation' | 'warning' | 'achievement'
  message: string
  icon: React.ReactNode
}

interface HistoryPoint {
  time: string
  value: number
  event?: string
}

export const ProductivityIndicator: React.FC<ProductivityIndicatorProps> = ({
  value,
  trend = 0,
  focusLevel = 'moderate',
  activityType = 'active',
  streak = 0,
  goals,
  variant = 'default',
  showTips = true,
  showHistory = false,
  animated = true,
  className,
  onTipDismiss,
}) => {
  const [displayValue, setDisplayValue] = useState(animated ? 0 : value)
  const [showDetails, setShowDetails] = useState(false)
  const [currentTip, setCurrentTip] = useState<ProductivityTip | null>(null)
  const [history, setHistory] = useState<HistoryPoint[]>([])

  // Animate value changes
  useEffect(() => {
    if (!animated) {
      setDisplayValue(value)
      return
    }

    const duration = 1000
    const steps = 30
    const increment = (value - displayValue) / steps
    let current = displayValue
    let step = 0

    const timer = setInterval(() => {
      step++
      current += increment
      
      if (step >= steps) {
        setDisplayValue(value)
        clearInterval(timer)
      } else {
        setDisplayValue(Math.round(current))
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [value, animated])

  // Generate productivity tips
  useEffect(() => {
    if (!showTips) return

    const tips: ProductivityTip[] = []

    if (value < 30) {
      tips.push({
        id: 'low-productivity',
        type: 'warning',
        message: 'Your productivity is low. Try taking a short break or switching tasks.',
        icon: <AlertTriangle className="h-4 w-4" />,
      })
    } else if (value > 80) {
      tips.push({
        id: 'high-productivity',
        type: 'achievement',
        message: "Great job! You're in the zone. Keep it up!",
        icon: <Award className="h-4 w-4" />,
      })
    }

    if (focusLevel === 'distracted') {
      tips.push({
        id: 'distracted',
        type: 'improvement',
        message: 'Consider closing unnecessary tabs or using focus mode.',
        icon: <Brain className="h-4 w-4" />,
      })
    }

    if (streak > 60) {
      tips.push({
        id: 'long-streak',
        type: 'warning',
        message: `You've been working for ${streak} minutes. Time for a break?`,
        icon: <Coffee className="h-4 w-4" />,
      })
    }

    if (tips.length > 0) {
      setCurrentTip(tips[Math.floor(Math.random() * tips.length)])
    }
  }, [value, focusLevel, streak, showTips])

  // Generate sample history
  useEffect(() => {
    if (!showHistory) return

    const points: HistoryPoint[] = []
    const now = new Date()
    
    for (let i = 10; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 5 * 60000)
      points.push({
        time: time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        value: Math.max(0, Math.min(100, value + (Math.random() - 0.5) * 20)),
        event: i === 5 ? 'Break taken' : undefined,
      })
    }
    
    setHistory(points)
  }, [showHistory, value])

  // Calculate color based on value
  const getColor = (val: number) => {
    if (val >= 80) return 'text-green-600 dark:text-green-400'
    if (val >= 60) return 'text-blue-600 dark:text-blue-400'
    if (val >= 40) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-600 dark:text-red-400'
  }

  const getBackgroundColor = (val: number) => {
    if (val >= 80) return 'from-green-500 to-emerald-600'
    if (val >= 60) return 'from-blue-500 to-cyan-600'
    if (val >= 40) return 'from-amber-500 to-orange-600'
    return 'from-red-500 to-pink-600'
  }

  // Focus level configurations
  const focusConfig = {
    deep: {
      label: 'Deep Focus',
      icon: <Brain className="h-4 w-4" />,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-100 dark:bg-purple-900/30',
    },
    moderate: {
      label: 'Focused',
      icon: <Target className="h-4 w-4" />,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-100 dark:bg-blue-900/30',
    },
    shallow: {
      label: 'Light Focus',
      icon: <Activity className="h-4 w-4" />,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-900/30',
    },
    distracted: {
      label: 'Distracted',
      icon: <AlertCircle className="h-4 w-4" />,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-100 dark:bg-red-900/30',
    },
  }

  // Activity type configurations
  const activityConfig = {
    active: {
      label: 'Active Work',
      icon: <MousePointer className="h-4 w-4" />,
      description: 'High engagement detected',
    },
    passive: {
      label: 'Passive',
      icon: <Clock className="h-4 w-4" />,
      description: 'Low activity detected',
    },
    idle: {
      label: 'Idle',
      icon: <Minus className="h-4 w-4" />,
      description: 'No activity detected',
    },
    break: {
      label: 'On Break',
      icon: <Coffee className="h-4 w-4" />,
      description: 'Taking a break',
    },
  }

  const focus = focusConfig[focusLevel]
  const activity = activityConfig[activityType]

  // Render minimal variant
  if (variant === 'minimal') {
    return (
      <SimpleTooltip content={`Productivity: ${displayValue}%`}>
        <div className={cn('flex items-center gap-2', className)}>
          <Activity className={cn('h-5 w-5', getColor(displayValue))} />
          <span className={cn('text-lg font-bold', getColor(displayValue))}>
            {displayValue}%
          </span>
          {trend !== 0 && (
            trend > 0 ? (
              <TrendingUp className="h-4 w-4 text-green-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )
          )}
        </div>
      </SimpleTooltip>
    )
  }

  // Render compact variant
  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900', className)}>
        <div className="flex items-center gap-3">
          <div className={cn(
            'flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br text-white',
            getBackgroundColor(displayValue)
          )}>
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{displayValue}%</span>
              {trend !== 0 && (
                <span className={cn(
                  'text-xs font-medium',
                  trend > 0 ? 'text-green-600' : 'text-red-600'
                )}>
                  {trend > 0 ? '+' : ''}{trend}%
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Productivity</p>
          </div>
        </div>
        
        {focusLevel && (
          <div className={cn('flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium', focus.bg, focus.color)}>
            {focus.icon}
            {focus.label}
          </div>
        )}
      </div>
    )
  }

  // Render detailed variant
  if (variant === 'detailed') {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Productivity Analysis</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              Details
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Main indicator */}
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Current Productivity</span>
              <span className={cn('text-3xl font-bold', getColor(displayValue))}>
                {displayValue}%
              </span>
            </div>
            
            {/* Progress bar */}
            <div className="h-4 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
              <motion.div
                className={cn('h-full bg-gradient-to-r', getBackgroundColor(displayValue))}
                initial={{ width: 0 }}
                animate={{ width: `${displayValue}%` }}
                transition={{ duration: animated ? 1 : 0 }}
              />
            </div>

            {/* Markers */}
            <div className="flex justify-between mt-1 text-xs text-gray-500">
              <span>Low</span>
              <span>Moderate</span>
              <span>High</span>
              <span>Excellent</span>
            </div>
          </div>

          {/* Focus and Activity */}
          <div className="grid grid-cols-2 gap-3">
            <div className={cn('p-3 rounded-lg', focus.bg)}>
              <div className={cn('flex items-center gap-2 mb-1', focus.color)}>
                {focus.icon}
                <span className="text-sm font-medium">{focus.label}</span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {focusLevel === 'deep' && 'Maximum concentration'}
                {focusLevel === 'moderate' && 'Good concentration'}
                {focusLevel === 'shallow' && 'Some distractions'}
                {focusLevel === 'distracted' && 'Many interruptions'}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <div className="flex items-center gap-2 mb-1">
                {activity.icon}
                <span className="text-sm font-medium">{activity.label}</span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {activity.description}
              </p>
            </div>
          </div>

          {/* Streak and Goals */}
          {(streak > 0 || goals) && (
            <div className="grid grid-cols-2 gap-3">
              {streak > 0 && (
                <div className="flex items-center gap-3">
                  <Flame className={cn(
                    'h-8 w-8',
                    streak > 30 ? 'text-orange-500' : 'text-gray-400'
                  )} />
                  <div>
                    <p className="text-sm font-medium">{streak} min streak</p>
                    <p className="text-xs text-gray-500">Keep going!</p>
                  </div>
                </div>
              )}
              
              {goals && (
                <div className="flex items-center gap-3">
                  <Target className="h-8 w-8 text-purple-500" />
                  <div>
                    <p className="text-sm font-medium">
                      {goals.achieved}/{goals.daily} goals
                    </p>
                    <p className="text-xs text-gray-500">
                      {Math.round((goals.achieved / goals.daily) * 100)}% complete
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Detailed stats (expandable) */}
          <AnimatePresence>
            {showDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-3 overflow-hidden"
              >
                <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="text-sm font-medium mb-2">Activity Breakdown</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Keyboard Activity</span>
                      <span className="font-medium">72%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Mouse Activity</span>
                      <span className="font-medium">85%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">App Switches</span>
                      <span className="font-medium">12 times</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Idle Time</span>
                      <span className="font-medium">5 min</span>
                    </div>
                  </div>
                </div>

                {/* Mini history chart */}
                {showHistory && history.length > 0 && (
                  <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                    <h4 className="text-sm font-medium mb-2">Recent Trend</h4>
                    <div className="h-20 flex items-end gap-1">
                      {history.map((point, index) => (
                        <SimpleTooltip
                          key={index}
                          content={`${point.time}: ${point.value}%${point.event ? ` - ${point.event}` : ''}`}
                        >
                          <div
                            className={cn(
                              'flex-1 rounded-t transition-all hover:opacity-80',
                              point.value >= 80 ? 'bg-green-500' :
                              point.value >= 60 ? 'bg-blue-500' :
                              point.value >= 40 ? 'bg-amber-500' :
                              'bg-red-500'
                            )}
                            style={{ height: `${point.value}%` }}
                          />
                        </SimpleTooltip>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tips */}
          {showTips && currentTip && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'p-3 rounded-lg flex items-start gap-2',
                currentTip.type === 'achievement' && 'bg-green-50 dark:bg-green-900/20',
                currentTip.type === 'improvement' && 'bg-blue-50 dark:bg-blue-900/20',
                currentTip.type === 'warning' && 'bg-amber-50 dark:bg-amber-900/20',
                currentTip.type === 'motivation' && 'bg-purple-50 dark:bg-purple-900/20'
              )}
            >
              {currentTip.icon}
              <div className="flex-1">
                <p className="text-sm">{currentTip.message}</p>
              </div>
              {onTipDismiss && (
                <button
                  onClick={onTipDismiss}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>
    )
  }

  // Default variant
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className={cn('h-5 w-5', getColor(displayValue))} />
              <span className="font-medium">Productivity</span>
            </div>
            {trend !== 0 && (
              <div className={cn(
                'flex items-center gap-1 text-sm',
                trend > 0 ? 'text-green-600' : 'text-red-600'
              )}>
                {trend > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {Math.abs(trend)}%
              </div>
            )}
          </div>

          {/* Main value */}
          <div className="text-center py-2">
            <div className={cn('text-4xl font-bold', getColor(displayValue))}>
              {displayValue}%
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {displayValue >= 80 && 'Excellent productivity'}
              {displayValue >= 60 && displayValue < 80 && 'Good productivity'}
              {displayValue >= 40 && displayValue < 60 && 'Moderate productivity'}
              {displayValue < 40 && 'Low productivity'}
            </p>
          </div>

          {/* Progress bar */}
          <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div
              className={cn('h-full bg-gradient-to-r transition-all duration-500', getBackgroundColor(displayValue))}
              style={{ width: `${displayValue}%` }}
            />
          </div>

          {/* Focus level */}
          <div className="flex items-center justify-between">
            <div className={cn('flex items-center gap-2 px-2 py-1 rounded-lg text-xs', focus.bg, focus.color)}>
              {focus.icon}
              <span className="font-medium">{focus.label}</span>
            </div>
            
            {streak > 0 && (
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Timer className="h-3 w-3" />
                {streak}m streak
              </div>
            )}
          </div>

          {/* Tip */}
          {showTips && currentTip && (
            <div className={cn(
              'p-2 rounded-lg text-xs flex items-center gap-2',
              'bg-gray-50 dark:bg-gray-800/50'
            )}>
              <Sparkles className="h-3 w-3 text-purple-500 shrink-0" />
              <span className="text-gray-600 dark:text-gray-400">
                {currentTip.message}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}