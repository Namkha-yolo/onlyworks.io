import * as React from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { cn } from '@/lib/utils'

const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = TooltipPrimitive.Root

const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      'z-50 overflow-hidden rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100',
      className
    )}
    {...props}
  />
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

// Simple Tooltip wrapper component
interface SimpleTooltipProps {
  content: React.ReactNode
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  delayDuration?: number
  skipDelayDuration?: number
  disableHoverableContent?: boolean
  className?: string
  asChild?: boolean
}

export const SimpleTooltip: React.FC<SimpleTooltipProps> = ({
  content,
  children,
  side = 'top',
  align = 'center',
  delayDuration = 200,
  skipDelayDuration = 300,
  disableHoverableContent = false,
  className,
  asChild = false,
}) => {
  return (
    <TooltipProvider
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      disableHoverableContent={disableHoverableContent}
    >
      <Tooltip>
        <TooltipTrigger asChild={asChild}>{children}</TooltipTrigger>
        <TooltipContent side={side} align={align} className={className}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Info Tooltip component with icon
interface InfoTooltipProps {
  content: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  iconClassName?: string
  contentClassName?: string
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  content,
  side = 'top',
  align = 'center',
  iconClassName,
  contentClassName,
}) => {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={cn(
              'inline-flex h-4 w-4 items-center justify-center rounded-full text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 dark:text-gray-500 dark:hover:text-gray-300',
              iconClassName
            )}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-full w-full"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} align={align} className={contentClassName}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Keyboard Shortcut Tooltip
interface KeyboardTooltipProps {
  keys: string[]
  description?: string
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}

export const KeyboardTooltip: React.FC<KeyboardTooltipProps> = ({
  keys,
  description,
  children,
  side = 'top',
  align = 'center',
}) => {
  const isMac = typeof window !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0

  const formatKey = (key: string) => {
    const keyMap: Record<string, string> = {
      cmd: isMac ? '⌘' : 'Ctrl',
      ctrl: isMac ? '⌃' : 'Ctrl',
      alt: isMac ? '⌥' : 'Alt',
      shift: isMac ? '⇧' : 'Shift',
      enter: isMac ? '↵' : 'Enter',
      delete: isMac ? '⌫' : 'Del',
      escape: 'Esc',
    }
    return keyMap[key.toLowerCase()] || key.toUpperCase()
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side={side} align={align}>
          <div className="flex items-center gap-2">
            {description && <span>{description}</span>}
            <div className="flex items-center gap-1">
              {keys.map((key, index) => (
                <React.Fragment key={index}>
                  <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-gray-200 bg-gray-100 px-1.5 font-mono text-[10px] font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                    {formatKey(key)}
                  </kbd>
                  {index < keys.length - 1 && (
                    <span className="text-xs text-gray-400">+</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Rich Tooltip with custom content
interface RichTooltipProps {
  trigger: React.ReactNode
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  delayDuration?: number
  className?: string
  asChild?: boolean
}

export const RichTooltip: React.FC<RichTooltipProps> = ({
  trigger,
  children,
  side = 'top',
  align = 'center',
  delayDuration = 200,
  className,
  asChild = false,
}) => {
  return (
    <TooltipProvider delayDuration={delayDuration}>
      <Tooltip>
        <TooltipTrigger asChild={asChild}>{trigger}</TooltipTrigger>
        <TooltipContent
          side={side}
          align={align}
          className={cn('max-w-xs p-0', className)}
        >
          <div className="p-3">{children}</div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Status Tooltip
interface StatusTooltipProps {
  status: 'online' | 'offline' | 'away' | 'busy'
  message?: string
  lastSeen?: string
  children: React.ReactNode
}

export const StatusTooltip: React.FC<StatusTooltipProps> = ({
  status,
  message,
  lastSeen,
  children,
}) => {
  const statusConfig = {
    online: {
      label: 'Online',
      color: 'text-green-600 dark:text-green-400',
      dot: 'bg-green-500',
    },
    offline: {
      label: 'Offline',
      color: 'text-gray-500 dark:text-gray-400',
      dot: 'bg-gray-400',
    },
    away: {
      label: 'Away',
      color: 'text-amber-600 dark:text-amber-400',
      dot: 'bg-amber-500',
    },
    busy: {
      label: 'Busy',
      color: 'text-red-600 dark:text-red-400',
      dot: 'bg-red-500',
    },
  }

  const config = statusConfig[status]

  return (
    <RichTooltip trigger={children}>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', config.dot)} />
          <span className={cn('font-medium', config.color)}>
            {config.label}
          </span>
        </div>
        {message && (
          <p className="text-sm text-gray-600 dark:text-gray-300">{message}</p>
        )}
        {lastSeen && status === 'offline' && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Last seen: {lastSeen}
          </p>
        )}
      </div>
    </RichTooltip>
  )
}

// Copy Tooltip
interface CopyTooltipProps {
  text: string
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}

export const CopyTooltip: React.FC<CopyTooltipProps> = ({
  text,
  children,
  side = 'top',
  align = 'center',
}) => {
  const [copied, setCopied] = React.useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleCopy}
            className="cursor-pointer"
          >
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} align={align}>
          {copied ? (
            <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="h-3 w-3"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 12.75l6 6 9-13.5"
                />
              </svg>
              Copied!
            </div>
          ) : (
            'Click to copy'
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Progress Tooltip
interface ProgressTooltipProps {
  value: number
  max: number
  label?: string
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}

export const ProgressTooltip: React.FC<ProgressTooltipProps> = ({
  value,
  max,
  label,
  children,
  side = 'top',
  align = 'center',
}) => {
  const percentage = Math.round((value / max) * 100)

  return (
    <RichTooltip trigger={children} side={side} align={align}>
      <div className="space-y-2">
        {label && <p className="text-sm font-medium">{label}</p>}
        <div className="flex items-center gap-3">
          <div className="h-2 w-32 rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <span className="text-sm font-medium">{percentage}%</span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {value} / {max}
        </p>
      </div>
    </RichTooltip>
  )
}

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
}