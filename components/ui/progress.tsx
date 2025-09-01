import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '@/lib/utils'

interface ProgressProps extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  indicatorClassName?: string
  showValue?: boolean
  variant?: 'default' | 'gradient' | 'striped' | 'animated'
}

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps
>(({ className, value = 0, indicatorClassName, showValue = false, variant = 'default', ...props }, ref) => {
  const percentage = Math.min(Math.max(value || 0, 0), 100)

  const getIndicatorStyles = () => {
    switch (variant) {
      case 'gradient':
        return 'bg-gradient-to-r from-purple-600 to-blue-600'
      case 'striped':
        return 'bg-gradient-to-r from-purple-600 to-blue-600 bg-stripes'
      case 'animated':
        return 'bg-gradient-to-r from-purple-600 to-blue-600 animate-pulse'
      default:
        return 'bg-purple-600 dark:bg-purple-500'
    }
  }

  return (
    <div className="relative">
      <ProgressPrimitive.Root
        ref={ref}
        className={cn(
          'relative h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800',
          className
        )}
        {...props}
      >
        <ProgressPrimitive.Indicator
          className={cn(
            'h-full transition-all duration-300 ease-in-out',
            getIndicatorStyles(),
            indicatorClassName
          )}
          style={{ transform: `translateX(-${100 - percentage}%)` }}
        />
      </ProgressPrimitive.Root>
      {showValue && (
        <span className="absolute -top-6 text-xs text-gray-600 dark:text-gray-400">
          {percentage}%
        </span>
      )}
    </div>
  )
})
Progress.displayName = ProgressPrimitive.Root.displayName

// Additional styled progress variants
interface CircularProgressProps {
  value?: number
  size?: 'sm' | 'md' | 'lg'
  strokeWidth?: number
  showValue?: boolean
  className?: string
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  value = 0,
  size = 'md',
  strokeWidth = 4,
  showValue = true,
  className,
}) => {
  const percentage = Math.min(Math.max(value, 0), 100)
  
  const sizeMap = {
    sm: { dimension: 40, fontSize: 'text-xs' },
    md: { dimension: 60, fontSize: 'text-sm' },
    lg: { dimension: 80, fontSize: 'text-base' },
  }

  const { dimension, fontSize } = sizeMap[size]
  const radius = (dimension - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (percentage / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg
        className="transform -rotate-90"
        width={dimension}
        height={dimension}
      >
        <circle
          className="text-gray-200 dark:text-gray-700"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={dimension / 2}
          cy={dimension / 2}
        />
        <circle
          className="text-purple-600 dark:text-purple-500 transition-all duration-300 ease-in-out"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={dimension / 2}
          cy={dimension / 2}
        />
      </svg>
      {showValue && (
        <span className={cn('absolute', fontSize, 'font-medium')}>
          {percentage}%
        </span>
      )}
    </div>
  )
}

// Step progress indicator
interface StepProgressProps {
  currentStep: number
  totalSteps: number
  labels?: string[]
  className?: string
}

export const StepProgress: React.FC<StepProgressProps> = ({
  currentStep,
  totalSteps,
  labels,
  className,
}) => {
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors',
                  step <= currentStep
                    ? 'border-purple-600 bg-purple-600 text-white'
                    : 'border-gray-300 bg-white text-gray-500 dark:border-gray-600 dark:bg-gray-900'
                )}
              >
                {step <= currentStep ? (
                  <svg
                    className="h-4 w-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <span className="text-xs">{step}</span>
                )}
              </div>
              {labels && labels[step - 1] && (
                <span className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  {labels[step - 1]}
                </span>
              )}
            </div>
            {step < totalSteps && (
              <div
                className={cn(
                  'flex-1 h-0.5 transition-colors',
                  step < currentStep
                    ? 'bg-purple-600'
                    : 'bg-gray-300 dark:bg-gray-600'
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

export { Progress }