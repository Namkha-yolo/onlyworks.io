import * as React from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Info, AlertCircle } from 'lucide-react'
import { SimpleTooltip } from '@/components/ui/tooltip'

const labelVariants = cva(
  'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  {
    variants: {
      variant: {
        default: 'text-gray-700 dark:text-gray-300',
        required: 'text-gray-700 dark:text-gray-300 after:content-["*"] after:ml-0.5 after:text-red-500',
        optional: 'text-gray-600 dark:text-gray-400',
        error: 'text-red-600 dark:text-red-400',
        success: 'text-green-600 dark:text-green-400',
        warning: 'text-amber-600 dark:text-amber-400',
      },
      size: {
        default: 'text-sm',
        xs: 'text-xs',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface LabelProps
  extends React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>,
    VariantProps<typeof labelVariants> {
  required?: boolean
  optional?: boolean
  tooltip?: string
  helperText?: string
  error?: string
  warning?: string
}

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  LabelProps
>(({ 
  className, 
  variant, 
  size, 
  required, 
  optional, 
  tooltip, 
  helperText, 
  error, 
  warning,
  children,
  ...props 
}, ref) => {
  const finalVariant = error ? 'error' : warning ? 'warning' : required ? 'required' : variant

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <LabelPrimitive.Root
          ref={ref}
          className={cn(labelVariants({ variant: finalVariant, size }), className)}
          {...props}
        >
          {children}
          {optional && !required && (
            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">(optional)</span>
          )}
        </LabelPrimitive.Root>
        {tooltip && (
          <SimpleTooltip content={tooltip}>
            <Info className="h-3 w-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" />
          </SimpleTooltip>
        )}
      </div>
      {(helperText || error || warning) && (
        <p className={cn(
          'text-xs',
          error && 'text-red-600 dark:text-red-400',
          warning && 'text-amber-600 dark:text-amber-400',
          !error && !warning && 'text-gray-500 dark:text-gray-400'
        )}>
          {error || warning || helperText}
        </p>
      )}
    </div>
  )
})
Label.displayName = LabelPrimitive.Root.displayName

// Form field label with additional features
interface FormLabelProps {
  label: string
  htmlFor?: string
  required?: boolean
  optional?: boolean
  tooltip?: string
  helperText?: string
  error?: string
  className?: string
  children?: React.ReactNode
}

export const FormLabel: React.FC<FormLabelProps> = ({
  label,
  htmlFor,
  required,
  optional,
  tooltip,
  helperText,
  error,
  className,
  children,
}) => {
  return (
    <div className={cn('space-y-2', className)}>
      <Label
        htmlFor={htmlFor}
        required={required}
        optional={optional}
        tooltip={tooltip}
        error={error}
      >
        {label}
      </Label>
      {children}
      {(helperText || error) && (
        <p className={cn(
          'text-xs',
          error ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'
        )}>
          {error || helperText}
        </p>
      )}
    </div>
  )
}

// Inline label for checkboxes and radios
interface InlineLabelProps {
  label: string
  description?: string
  className?: string
  children?: React.ReactNode
}

export const InlineLabel: React.FC<InlineLabelProps> = ({
  label,
  description,
  className,
  children,
}) => {
  return (
    <div className={cn('flex items-start space-x-2', className)}>
      {children}
      <div className="space-y-1">
        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          {label}
        </label>
        {description && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

// Section label for form sections
interface SectionLabelProps {
  title: string
  description?: string
  required?: boolean
  className?: string
  children?: React.ReactNode
}

export const SectionLabel: React.FC<SectionLabelProps> = ({
  title,
  description,
  required,
  className,
  children,
}) => {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {title}
          {required && <span className="ml-1 text-red-500">*</span>}
        </h3>
        {description && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  )
}

// Field group label
interface FieldGroupLabelProps {
  label: string
  required?: boolean
  error?: string
  className?: string
  children?: React.ReactNode
}

export const FieldGroupLabel: React.FC<FieldGroupLabelProps> = ({
  label,
  required,
  error,
  className,
  children,
}) => {
  return (
    <fieldset className={cn('space-y-3', className)}>
      <legend className={cn(
        'text-sm font-medium',
        error ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'
      )}>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </legend>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </fieldset>
  )
}

export { Label, labelVariants }