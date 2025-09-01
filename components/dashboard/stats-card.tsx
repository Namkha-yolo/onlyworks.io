import React from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  ArrowUp,
  ArrowDown,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  MoreVertical,
  ExternalLink,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown'

interface StatsCardProps {
  title: string
  value: string | number
  unit?: string
  description?: string
  icon?: React.ReactNode
  trend?: {
    value: number
    label?: string
    isPositive?: boolean
  }
  change?: {
    value: number
    period?: string
  }
  progress?: {
    value: number
    max: number
    showBar?: boolean
  }
  status?: 'success' | 'warning' | 'danger' | 'info' | 'default'
  loading?: boolean
  onClick?: () => void
  onAction?: () => void
  actionLabel?: string
  tooltip?: string
  className?: string
  variant?: 'default' | 'gradient' | 'outlined' | 'elevated'
  size?: 'sm' | 'md' | 'lg'
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  unit,
  description,
  icon,
  trend,
  change,
  progress,
  status = 'default',
  loading = false,
  onClick,
  onAction,
  actionLabel = 'View Details',
  tooltip,
  className,
  variant = 'default',
  size = 'md',
}) => {
  const statusColors = {
    success: {
      bg: 'bg-green-50 dark:bg-green-950/20',
      border: 'border-green-200 dark:border-green-800',
      text: 'text-green-700 dark:text-green-300',
      icon: 'bg-green-100 dark:bg-green-900/50',
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-950/20',
      border: 'border-amber-200 dark:border-amber-800',
      text: 'text-amber-700 dark:text-amber-300',
      icon: 'bg-amber-100 dark:bg-amber-900/50',
    },
    danger: {
      bg: 'bg-red-50 dark:bg-red-950/20',
      border: 'border-red-200 dark:border-red-800',
      text: 'text-red-700 dark:text-red-300',
      icon: 'bg-red-100 dark:bg-red-900/50',
    },
    info: {
      bg: 'bg-blue-50 dark:bg-blue-950/20',
      border: 'border-blue-200 dark:border-blue-800',
      text: 'text-blue-700 dark:text-blue-300',
      icon: 'bg-blue-100 dark:bg-blue-900/50',
    },
    default: {
      bg: 'bg-white dark:bg-gray-900',
      border: 'border-gray-200 dark:border-gray-800',
      text: 'text-gray-700 dark:text-gray-300',
      icon: 'bg-gray-100 dark:bg-gray-800',
    },
  }

  const sizeClasses = {
    sm: {
      padding: 'p-3',
      title: 'text-xs',
      value: 'text-lg',
      icon: 'h-8 w-8',
      iconSize: 'h-4 w-4',
    },
    md: {
      padding: 'p-4',
      title: 'text-sm',
      value: 'text-2xl',
      icon: 'h-10 w-10',
      iconSize: 'h-5 w-5',
    },
    lg: {
      padding: 'p-6',
      title: 'text-base',
      value: 'text-3xl',
      icon: 'h-12 w-12',
      iconSize: 'h-6 w-6',
    },
  }

  const variantClasses = {
    default: '',
    gradient: 'bg-gradient-to-br from-purple-500/10 via-transparent to-blue-500/10',
    outlined: 'border-2',
    elevated: 'shadow-lg hover:shadow-xl transition-shadow',
  }

  const colors = statusColors[status]
  const sizes = sizeClasses[size]

  if (loading) {
    return (
      <Card className={cn('relative overflow-hidden', className)}>
        <CardContent className={sizes.padding}>
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className={cn('rounded-lg', sizes.icon)} />
          </div>
        </CardContent>
      </Card>
    )
  }

  const renderTrend = () => {
    if (!trend) return null

    const isPositive = trend.isPositive !== undefined ? trend.isPositive : trend.value >= 0
    const TrendIcon = trend.value > 0 ? ArrowUp : trend.value < 0 ? ArrowDown : Minus

    return (
      <div
        className={cn(
          'flex items-center gap-1 text-xs font-medium',
          isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
        )}
      >
        <TrendIcon className="h-3 w-3" />
        <span>{Math.abs(trend.value)}%</span>
        {trend.label && <span className="text-gray-500 dark:text-gray-400">{trend.label}</span>}
      </div>
    )
  }

  const renderChange = () => {
    if (!change) return null

    const isPositive = change.value >= 0
    const Icon = isPositive ? TrendingUp : TrendingDown

    return (
      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
        <Icon
          className={cn(
            'h-3 w-3',
            isPositive ? 'text-green-500' : 'text-red-500'
          )}
        />
        <span>
          {isPositive ? '+' : ''}{change.value}% {change.period || 'vs last period'}
        </span>
      </div>
    )
  }

  const renderProgress = () => {
    if (!progress) return null

    const percentage = Math.min(Math.round((progress.value / progress.max) * 100), 100)

    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-500 dark:text-gray-400">
            {progress.value} / {progress.max}
          </span>
          <span className="font-medium">{percentage}%</span>
        </div>
        {progress.showBar !== false && (
          <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                percentage >= 80
                  ? 'bg-green-500'
                  : percentage >= 50
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
        )}
      </div>
    )
  }

  const cardContent = (
    <div className="flex items-start justify-between">
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <p className={cn('font-medium uppercase tracking-wider', colors.text, sizes.title)}>
            {title}
          </p>
          {tooltip && (
            <SimpleTooltip content={tooltip}>
              <Info className="h-3 w-3 text-gray-400" />
            </SimpleTooltip>
          )}
        </div>

        <div className="flex items-baseline gap-1">
          <p className={cn('font-bold', sizes.value)}>{value}</p>
          {unit && (
            <span className="text-sm text-gray-500 dark:text-gray-400">{unit}</span>
          )}
        </div>

        {description && (
          <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
        )}

        {renderTrend()}
        {renderChange()}
        {renderProgress()}
      </div>

      <div className="flex flex-col items-end gap-2">
        {icon && (
          <div
            className={cn(
              'flex items-center justify-center rounded-lg',
              colors.icon,
              sizes.icon
            )}
          >
            <div className={sizes.iconSize}>{icon}</div>
          </div>
        )}

        {onAction && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-800">
                <MoreVertical className="h-4 w-4 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onAction}>
                <ExternalLink className="mr-2 h-4 w-4" />
                {actionLabel}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  )

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all',
        colors.bg,
        colors.border,
        variantClasses[variant],
        onClick && 'cursor-pointer hover:scale-[1.02]',
        className
      )}
      onClick={onClick}
    >
      <CardContent className={sizes.padding}>{cardContent}</CardContent>
    </Card>
  )
}

// Specialized stats card for comparisons
interface ComparisonStatsCardProps {
  title: string
  current: {
    value: number
    label?: string
  }
  previous: {
    value: number
    label?: string
  }
  unit?: string
  icon?: React.ReactNode
  format?: (value: number) => string
  className?: string
}

export const ComparisonStatsCard: React.FC<ComparisonStatsCardProps> = ({
  title,
  current,
  previous,
  unit,
  icon,
  format = (v) => v.toString(),
  className,
}) => {
  const change = previous.value !== 0
    ? ((current.value - previous.value) / previous.value) * 100
    : 0

  const isPositive = change >= 0

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
            
            <div className="mt-2 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {current.label || 'Current'}
                </p>
                <p className="text-lg font-bold">
                  {format(current.value)}{unit && <span className="text-sm ml-1">{unit}</span>}
                </p>
              </div>
              
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {previous.label || 'Previous'}
                </p>
                <p className="text-lg font-bold text-gray-500">
                  {format(previous.value)}{unit && <span className="text-sm ml-1">{unit}</span>}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div
                className={cn(
                  'flex items-center gap-1 text-xs font-medium',
                  isPositive ? 'text-green-600' : 'text-red-600'
                )}
              >
                {isPositive ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                {Math.abs(change).toFixed(1)}%
              </div>
              <span className="text-xs text-gray-500">change</span>
            </div>
          </div>

          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Mini stats card for compact displays
interface MiniStatsCardProps {
  label: string
  value: string | number
  icon?: React.ReactNode
  trend?: number
  className?: string
}

export const MiniStatsCard: React.FC<MiniStatsCardProps> = ({
  label,
  value,
  icon,
  trend,
  className,
}) => {
  return (
    <div className={cn('flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900', className)}>
      {icon && (
        <div className="flex h-8 w-8 items-center justify-center rounded bg-gray-100 dark:bg-gray-800">
          {icon}
        </div>
      )}
      <div className="flex-1">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-lg font-bold">{value}</p>
          {trend !== undefined && (
            <span
              className={cn(
                'text-xs font-medium',
                trend >= 0 ? 'text-green-600' : 'text-red-600'
              )}
            >
              {trend >= 0 ? '+' : ''}{trend}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}