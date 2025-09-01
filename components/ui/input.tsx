import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { AlertCircle, Check, Eye, EyeOff, Search, X } from 'lucide-react'

const inputVariants = cva(
  'flex w-full rounded-lg border bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-950 dark:placeholder:text-gray-500 transition-all duration-200',
  {
    variants: {
      variant: {
        default:
          'border-gray-200 focus-visible:ring-purple-500 dark:border-gray-800',
        error:
          'border-red-500 focus-visible:ring-red-500 dark:border-red-500',
        success:
          'border-green-500 focus-visible:ring-green-500 dark:border-green-500',
        ghost:
          'border-transparent bg-gray-100 focus-visible:ring-purple-500 dark:bg-gray-800',
      },
      inputSize: {
        sm: 'h-8 text-xs',
        default: 'h-10',
        lg: 'h-12 text-base',
        xl: 'h-14 text-lg px-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      inputSize: 'default',
    },
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  error?: string
  success?: string
  label?: string
  helperText?: string
  fullWidth?: boolean
  onClear?: () => void
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = 'text',
      variant,
      inputSize,
      leftIcon,
      rightIcon,
      error,
      success,
      label,
      helperText,
      fullWidth,
      onClear,
      disabled,
      ...props
    },
    ref
  ) => {
    const inputVariant = error ? 'error' : success ? 'success' : variant

    return (
      <div className={cn('space-y-2', fullWidth && 'w-full')}>
        {label && (
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {label}
            {props.required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {leftIcon}
            </div>
          )}
          <input
            type={type}
            className={cn(
              inputVariants({ variant: inputVariant, inputSize, className }),
              leftIcon && 'pl-10',
              (rightIcon || onClear) && 'pr-10',
              fullWidth && 'w-full'
            )}
            ref={ref}
            disabled={disabled}
            {...props}
          />
          {(rightIcon || onClear) && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {onClear && props.value && !disabled ? (
                <button
                  type="button"
                  onClick={onClear}
                  className="hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                rightIcon
              )}
            </div>
          )}
        </div>
        {(error || success || helperText) && (
          <p
            className={cn(
              'text-xs',
              error && 'text-red-500',
              success && 'text-green-500',
              !error && !success && 'text-gray-500 dark:text-gray-400'
            )}
          >
            {error || success || helperText}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

// Password Input Component
interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightIcon'> {
  showStrength?: boolean
}

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(({ showStrength, ...props }, ref) => {
  const [showPassword, setShowPassword] = React.useState(false)
  const [strength, setStrength] = React.useState(0)

  const calculateStrength = (password: string) => {
    let score = 0
    if (password.length > 8) score++
    if (password.length > 12) score++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^a-zA-Z\d]/.test(password)) score++
    return score
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (showStrength) {
      setStrength(calculateStrength(e.target.value))
    }
    props.onChange?.(e)
  }

  const strengthColors = [
    'bg-gray-300',
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-green-600',
  ]

  const strengthTexts = [
    '',
    'Very Weak',
    'Weak',
    'Fair',
    'Good',
    'Strong',
  ]

  return (
    <div className="space-y-2">
      <Input
        ref={ref}
        type={showPassword ? 'text' : 'password'}
        rightIcon={
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="hover:text-gray-600 dark:hover:text-gray-200"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        }
        onChange={handleChange}
        {...props}
      />
      {showStrength && props.value && (
        <div className="space-y-1">
          <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors',
                  i < strength ? strengthColors[strength] : 'bg-gray-200 dark:bg-gray-700'
                )}
              />
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {strengthTexts[strength]}
          </p>
        </div>
      )}
    </div>
  )
})
PasswordInput.displayName = 'PasswordInput'

// Search Input Component
interface SearchInputProps extends Omit<InputProps, 'type' | 'leftIcon'> {
  onSearch?: (value: string) => void
  loading?: boolean
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ onSearch, loading, ...props }, ref) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && onSearch) {
        onSearch(e.currentTarget.value)
      }
      props.onKeyDown?.(e)
    }

    return (
      <Input
        ref={ref}
        type="search"
        leftIcon={
          loading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-purple-600" />
          ) : (
            <Search className="h-4 w-4" />
          )
        }
        onKeyDown={handleKeyDown}
        {...props}
      />
    )
  }
)
SearchInput.displayName = 'SearchInput'

// Textarea Component
const textareaVariants = cva(
  'flex min-h-[80px] w-full rounded-lg border bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-950 dark:placeholder:text-gray-500 transition-all duration-200',
  {
    variants: {
      variant: {
        default:
          'border-gray-200 focus-visible:ring-purple-500 dark:border-gray-800',
        error:
          'border-red-500 focus-visible:ring-red-500 dark:border-red-500',
        success:
          'border-green-500 focus-visible:ring-green-500 dark:border-green-500',
        ghost:
          'border-transparent bg-gray-100 focus-visible:ring-purple-500 dark:bg-gray-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  error?: string
  success?: string
  label?: string
  helperText?: string
  fullWidth?: boolean
  showCount?: boolean
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      variant,
      error,
      success,
      label,
      helperText,
      fullWidth,
      showCount,
      maxLength,
      ...props
    },
    ref
  ) => {
    const [count, setCount] = React.useState(0)
    const textareaVariant = error ? 'error' : success ? 'success' : variant

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCount(e.target.value.length)
      props.onChange?.(e)
    }

    return (
      <div className={cn('space-y-2', fullWidth && 'w-full')}>
        {label && (
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {label}
            {props.required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}
        <textarea
          className={cn(
            textareaVariants({ variant: textareaVariant, className }),
            fullWidth && 'w-full'
          )}
          ref={ref}
          maxLength={maxLength}
          onChange={showCount ? handleChange : props.onChange}
          {...props}
        />
        <div className="flex justify-between">
          {(error || success || helperText) && (
            <p
              className={cn(
                'text-xs',
                error && 'text-red-500',
                success && 'text-green-500',
                !error && !success && 'text-gray-500 dark:text-gray-400'
              )}
            >
              {error || success || helperText}
            </p>
          )}
          {showCount && maxLength && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {count}/{maxLength}
            </p>
          )}
        </div>
      </div>
    )
  }
)
Textarea.displayName = 'Textarea'

// Checkbox Component
interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  indeterminate?: boolean
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, error, indeterminate, ...props }, ref) => {
    const checkboxRef = React.useRef<HTMLInputElement>(null)

    React.useEffect(() => {
      if (checkboxRef.current) {
        checkboxRef.current.indeterminate = indeterminate || false
      }
    }, [indeterminate])

    return (
      <div className="flex items-start space-x-2">
        <input
          type="checkbox"
          ref={checkboxRef}
          className={cn(
            'h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800',
            error && 'border-red-500',
            className
          )}
          {...props}
        />
        {label && (
          <label className="text-sm text-gray-700 dark:text-gray-300">
            {label}
          </label>
        )}
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    )
  }
)
Checkbox.displayName = 'Checkbox'

// Radio Component
interface RadioProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="flex items-start space-x-2">
        <input
          type="radio"
          ref={ref}
          className={cn(
            'h-4 w-4 border-gray-300 text-purple-600 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800',
            error && 'border-red-500',
            className
          )}
          {...props}
        />
        {label && (
          <label className="text-sm text-gray-700 dark:text-gray-300">
            {label}
          </label>
        )}
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    )
  }
)
Radio.displayName = 'Radio'

export { Input, inputVariants }