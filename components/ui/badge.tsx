import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50',
        secondary:
          'border-transparent bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700',
        destructive:
          'border-transparent bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50',
        success:
          'border-transparent bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50',
        warning:
          'border-transparent bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50',
        info:
          'border-transparent bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50',
        outline:
          'text-gray-700 border border-gray-200 hover:bg-gray-100 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800',
        ghost:
          'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
      },
      size: {
        default: 'px-2.5 py-0.5 text-xs',
        sm: 'px-2 py-0.5 text-[10px]',
        lg: 'px-3 py-1 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  removable?: boolean
  onRemove?: () => void
  icon?: React.ReactNode
  dot?: boolean
  dotColor?: string
  pulse?: boolean
}

function Badge({
  className,
  variant,
  size,
  removable = false,
  onRemove,
  icon,
  dot,
  dotColor,
  pulse = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <div
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    >
      {dot && (
        <span className="relative flex h-2 w-2 mr-1">
          {pulse && (
            <span
              className={cn(
                'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                dotColor || 'bg-purple-400'
              )}
            />
          )}
          <span
            className={cn(
              'relative inline-flex rounded-full h-2 w-2',
              dotColor || 'bg-purple-500'
            )}
          />
        </span>
      )}
      {icon && <span className="mr-1">{icon}</span>}
      {children}
      {removable && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove?.()
          }}
          className="ml-1 hover:text-gray-900 dark:hover:text-gray-100"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

// Additional badge variants

interface CountBadgeProps {
  count: number
  max?: number
  variant?: 'default' | 'destructive' | 'success' | 'warning'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const CountBadge: React.FC<CountBadgeProps> = ({
  count,
  max = 99,
  variant = 'default',
  size = 'md',
  className,
}) => {
  const displayCount = count > max ? `${max}+` : count.toString()
  
  const sizeClasses = {
    sm: 'h-4 min-w-[1rem] text-[10px] px-1',
    md: 'h-5 min-w-[1.25rem] text-xs px-1.5',
    lg: 'h-6 min-w-[1.5rem] text-sm px-2',
  }

  const variantClasses = {
    default: 'bg-purple-600 text-white',
    destructive: 'bg-red-600 text-white',
    success: 'bg-green-600 text-white',
    warning: 'bg-amber-600 text-white',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full font-medium',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
    >
      {displayCount}
    </span>
  )
}

interface StatusBadgeProps {
  status: 'online' | 'offline' | 'away' | 'busy' | 'active' | 'inactive' | 'pending'
  showLabel?: boolean
  pulse?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  showLabel = true,
  pulse = false,
  size = 'md',
  className,
}) => {
  const statusConfig = {
    online: {
      color: 'bg-green-500',
      label: 'Online',
      textColor: 'text-green-700 dark:text-green-300',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
    },
    offline: {
      color: 'bg-gray-400',
      label: 'Offline',
      textColor: 'text-gray-700 dark:text-gray-300',
      bgColor: 'bg-gray-100 dark:bg-gray-900/30',
    },
    away: {
      color: 'bg-amber-500',
      label: 'Away',
      textColor: 'text-amber-700 dark:text-amber-300',
      bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    },
    busy: {
      color: 'bg-red-500',
      label: 'Busy',
      textColor: 'text-red-700 dark:text-red-300',
      bgColor: 'bg-red-100 dark:bg-red-900/30',
    },
    active: {
      color: 'bg-green-500',
      label: 'Active',
      textColor: 'text-green-700 dark:text-green-300',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
    },
    inactive: {
      color: 'bg-gray-400',
      label: 'Inactive',
      textColor: 'text-gray-700 dark:text-gray-300',
      bgColor: 'bg-gray-100 dark:bg-gray-900/30',
    },
    pending: {
      color: 'bg-yellow-500',
      label: 'Pending',
      textColor: 'text-yellow-700 dark:text-yellow-300',
      bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
    },
  }

  const config = statusConfig[status]
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-0.5',
    lg: 'text-sm px-3 py-1',
  }

  const dotSizeClasses = {
    sm: 'h-1.5 w-1.5',
    md: 'h-2 w-2',
    lg: 'h-2.5 w-2.5',
  }

  if (!showLabel) {
    return (
      <span className="relative inline-flex">
        {pulse && (
          <span
            className={cn(
              'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
              config.color
            )}
          />
        )}
        <span
          className={cn(
            'relative inline-flex rounded-full',
            dotSizeClasses[size],
            config.color,
            className
          )}
        />
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        sizeClasses[size],
        config.bgColor,
        config.textColor,
        className
      )}
    >
      <span className="relative flex mr-1.5">
        {pulse && (
          <span
            className={cn(
              'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
              config.color
            )}
          />
        )}
        <span
          className={cn(
            'relative inline-flex rounded-full',
            dotSizeClasses[size],
            config.color
          )}
        />
      </span>
      {config.label}
    </span>
  )
}

interface TagBadgeProps {
  tag: string
  onRemove?: () => void
  variant?: 'default' | 'outline'
  className?: string
}

export const TagBadge: React.FC<TagBadgeProps> = ({
  tag,
  onRemove,
  variant = 'default',
  className,
}) => {
  return (
    <Badge
      variant={variant === 'outline' ? 'outline' : 'secondary'}
      removable={!!onRemove}
      onRemove={onRemove}
      className={className}
    >
      #{tag}
    </Badge>
  )
}

export { Badge, badgeVariants }