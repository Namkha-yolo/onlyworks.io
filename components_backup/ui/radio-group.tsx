import * as React from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn('grid gap-2', className)}
      {...props}
      ref={ref}
    />
  )
})
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        'aspect-square h-4 w-4 rounded-full border border-gray-300 text-purple-600 ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-purple-400',
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-2.5 w-2.5 fill-current text-current" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName

// Additional styled radio group variants

interface RadioOption {
  value: string
  label: string
  description?: string
  icon?: React.ReactNode
  disabled?: boolean
}

interface StyledRadioGroupProps {
  options: RadioOption[]
  value?: string
  onValueChange?: (value: string) => void
  orientation?: 'horizontal' | 'vertical'
  variant?: 'default' | 'cards' | 'buttons'
  className?: string
}

export const StyledRadioGroup: React.FC<StyledRadioGroupProps> = ({
  options,
  value,
  onValueChange,
  orientation = 'vertical',
  variant = 'default',
  className,
}) => {
  if (variant === 'cards') {
    return (
      <RadioGroup
        value={value}
        onValueChange={onValueChange}
        className={cn(
          orientation === 'horizontal' ? 'flex flex-row gap-3' : 'space-y-3',
          className
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'relative flex cursor-pointer rounded-lg border p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50',
              value === option.value
                ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/20'
                : 'border-gray-200 dark:border-gray-700',
              option.disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            <RadioGroupItem
              value={option.value}
              id={option.value}
              disabled={option.disabled}
              className="mt-0.5"
            />
            <div className="ml-3 flex-1">
              <div className="flex items-center gap-2">
                {option.icon && <span>{option.icon}</span>}
                <span className="font-medium text-sm">{option.label}</span>
              </div>
              {option.description && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {option.description}
                </p>
              )}
            </div>
            {value === option.value && (
              <div className="absolute top-2 right-2">
                <div className="h-2 w-2 rounded-full bg-purple-600" />
              </div>
            )}
          </label>
        ))}
      </RadioGroup>
    )
  }

  if (variant === 'buttons') {
    return (
      <RadioGroup
        value={value}
        onValueChange={onValueChange}
        className={cn(
          'flex',
          orientation === 'horizontal' ? 'flex-row gap-2' : 'flex-col gap-2',
          className
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              value === option.value
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700',
              option.disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            <RadioGroupItem
              value={option.value}
              id={option.value}
              disabled={option.disabled}
              className="sr-only"
            />
            {option.icon && <span className="mr-2">{option.icon}</span>}
            {option.label}
          </label>
        ))}
      </RadioGroup>
    )
  }

  // Default variant
  return (
    <RadioGroup
      value={value}
      onValueChange={onValueChange}
      className={cn(
        orientation === 'horizontal' ? 'flex flex-row gap-4' : 'space-y-2',
        className
      )}
    >
      {options.map((option) => (
        <div key={option.value} className="flex items-center space-x-2">
          <RadioGroupItem
            value={option.value}
            id={option.value}
            disabled={option.disabled}
          />
          <label
            htmlFor={option.value}
            className={cn(
              'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
              option.disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            <div className="flex items-center gap-2">
              {option.icon && <span>{option.icon}</span>}
              {option.label}
            </div>
            {option.description && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {option.description}
              </p>
            )}
          </label>
        </div>
      ))}
    </RadioGroup>
  )
}

// Toggle group variant (similar to radio but with different styling)
interface ToggleOption {
  value: string
  label: string
  icon?: React.ReactNode
}

interface ToggleGroupProps {
  options: ToggleOption[]
  value?: string
  onValueChange?: (value: string) => void
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const ToggleGroup: React.FC<ToggleGroupProps> = ({
  options,
  value,
  onValueChange,
  size = 'md',
  className,
}) => {
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  }

  return (
    <RadioGroup
      value={value}
      onValueChange={onValueChange}
      className={cn('inline-flex rounded-lg border border-gray-200 p-1 dark:border-gray-700', className)}
    >
      {options.map((option, index) => (
        <label
          key={option.value}
          className={cn(
            'inline-flex cursor-pointer items-center justify-center font-medium transition-all',
            sizeClasses[size],
            value === option.value
              ? 'bg-purple-600 text-white rounded-md shadow-sm'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100',
            index === 0 && 'rounded-l-md',
            index === options.length - 1 && 'rounded-r-md'
          )}
        >
          <RadioGroupItem
            value={option.value}
            id={option.value}
            className="sr-only"
          />
          {option.icon && <span className="mr-1.5">{option.icon}</span>}
          {option.label}
        </label>
      ))}
    </RadioGroup>
  )
}

export { RadioGroup, RadioGroupItem }