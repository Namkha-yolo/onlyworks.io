import * as React from 'react'
import { cn } from '@/lib/utils'

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'circular' | 'rectangular' | 'text'
  animation?: 'pulse' | 'wave' | 'none'
  width?: string | number
  height?: string | number
}

function Skeleton({
  className,
  variant = 'default',
  animation = 'pulse',
  width,
  height,
  ...props
}: SkeletonProps) {
  const animationClasses = {
    pulse: 'animate-pulse',
    wave: 'animate-shimmer',
    none: '',
  }

  const variantClasses = {
    default: 'rounded-md',
    circular: 'rounded-full',
    rectangular: 'rounded-none',
    text: 'rounded-md h-4',
  }

  return (
    <div
      className={cn(
        'bg-gray-200 dark:bg-gray-800',
        animationClasses[animation],
        variantClasses[variant],
        className
      )}
      style={{
        width: width ? (typeof width === 'number' ? `${width}px` : width) : undefined,
        height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
      }}
      {...props}
    />
  )
}

// Skeleton Text Component
interface SkeletonTextProps {
  lines?: number
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
  spacing?: 'sm' | 'md' | 'lg'
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  className,
  animation = 'pulse',
  spacing = 'md',
}) => {
  const spacingClasses = {
    sm: 'space-y-1',
    md: 'space-y-2',
    lg: 'space-y-3',
  }

  return (
    <div className={cn(spacingClasses[spacing], className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          variant="text"
          animation={animation}
          width={index === lines - 1 ? '80%' : '100%'}
        />
      ))}
    </div>
  )
}

// Skeleton Avatar Component
interface SkeletonAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonAvatar: React.FC<SkeletonAvatarProps> = ({
  size = 'md',
  className,
  animation = 'pulse',
}) => {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  }

  return (
    <Skeleton
      variant="circular"
      animation={animation}
      className={cn(sizeClasses[size], className)}
    />
  )
}

// Skeleton Card Component
interface SkeletonCardProps {
  showImage?: boolean
  showAvatar?: boolean
  lines?: number
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  showImage = true,
  showAvatar = false,
  lines = 3,
  className,
  animation = 'pulse',
}) => {
  return (
    <div
      className={cn(
        'rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950',
        className
      )}
    >
      {showImage && (
        <Skeleton
          variant="rectangular"
          animation={animation}
          className="mb-4 h-48 w-full rounded-lg"
        />
      )}
      <div className="space-y-3">
        {showAvatar && (
          <div className="flex items-center space-x-3">
            <SkeletonAvatar size="md" animation={animation} />
            <div className="flex-1 space-y-2">
              <Skeleton animation={animation} className="h-4 w-32" />
              <Skeleton animation={animation} className="h-3 w-24" />
            </div>
          </div>
        )}
        <Skeleton animation={animation} className="h-6 w-3/4" />
        <SkeletonText lines={lines} animation={animation} />
        <div className="flex space-x-2 pt-2">
          <Skeleton animation={animation} className="h-8 w-20 rounded-md" />
          <Skeleton animation={animation} className="h-8 w-20 rounded-md" />
        </div>
      </div>
    </div>
  )
}

// Skeleton Table Component
interface SkeletonTableProps {
  rows?: number
  columns?: number
  showHeader?: boolean
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({
  rows = 5,
  columns = 4,
  showHeader = true,
  className,
  animation = 'pulse',
}) => {
  return (
    <div className={cn('w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800', className)}>
      <table className="w-full">
        {showHeader && (
          <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index} className="p-4">
                  <Skeleton animation={animation} className="h-4 w-full" />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-gray-200 dark:border-gray-800"
            >
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td key={colIndex} className="p-4">
                  <Skeleton
                    animation={animation}
                    className="h-4 w-full"
                    width={colIndex === 0 ? '60%' : '100%'}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Skeleton List Component
interface SkeletonListProps {
  items?: number
  showAvatar?: boolean
  showIcon?: boolean
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonList: React.FC<SkeletonListProps> = ({
  items = 5,
  showAvatar = false,
  showIcon = false,
  className,
  animation = 'pulse',
}) => {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="flex items-center space-x-3">
          {showAvatar && <SkeletonAvatar size="sm" animation={animation} />}
          {showIcon && (
            <Skeleton
              variant="rectangular"
              animation={animation}
              className="h-5 w-5 rounded"
            />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton animation={animation} className="h-4 w-3/4" />
            <Skeleton animation={animation} className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Skeleton Button Component
interface SkeletonButtonProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'outline' | 'ghost'
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonButton: React.FC<SkeletonButtonProps> = ({
  size = 'md',
  variant = 'default',
  className,
  animation = 'pulse',
}) => {
  const sizeClasses = {
    sm: 'h-8 w-20',
    md: 'h-10 w-24',
    lg: 'h-12 w-32',
  }

  const variantClasses = {
    default: '',
    outline: 'border border-gray-200 dark:border-gray-800',
    ghost: 'bg-gray-100 dark:bg-gray-800',
  }

  return (
    <Skeleton
      animation={animation}
      className={cn(
        sizeClasses[size],
        variantClasses[variant],
        'rounded-lg',
        className
      )}
    />
  )
}

// Skeleton Form Component
interface SkeletonFormProps {
  fields?: number
  showLabels?: boolean
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonForm: React.FC<SkeletonFormProps> = ({
  fields = 4,
  showLabels = true,
  className,
  animation = 'pulse',
}) => {
  return (
    <div className={cn('space-y-4', className)}>
      {Array.from({ length: fields }).map((_, index) => (
        <div key={index} className="space-y-2">
          {showLabels && (
            <Skeleton animation={animation} className="h-4 w-20" />
          )}
          <Skeleton animation={animation} className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <div className="flex space-x-2 pt-4">
        <SkeletonButton size="md" animation={animation} />
        <SkeletonButton size="md" variant="outline" animation={animation} />
      </div>
    </div>
  )
}

// Skeleton Dashboard Component
interface SkeletonDashboardProps {
  className?: string
  animation?: 'pulse' | 'wave' | 'none'
}

export const SkeletonDashboard: React.FC<SkeletonDashboardProps> = ({
  className,
  animation = 'pulse',
}) => {
  return (
    <div className={cn('space-y-6', className)}>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton animation={animation} className="h-4 w-20" />
                <Skeleton animation={animation} className="h-8 w-32" />
                <Skeleton animation={animation} className="h-3 w-24" />
              </div>
              <Skeleton
                variant="circular"
                animation={animation}
                className="h-12 w-12"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
        <Skeleton animation={animation} className="mb-4 h-6 w-48" />
        <Skeleton
          variant="rectangular"
          animation={animation}
          className="h-64 w-full rounded"
        />
      </div>

      {/* Table */}
      <SkeletonTable rows={5} columns={5} animation={animation} />
    </div>
  )
}

export { Skeleton }