import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex h-10 items-center justify-center rounded-md bg-gray-100 p-1 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
      className
    )}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm dark:data-[state=active]:bg-gray-950 dark:data-[state=active]:text-gray-100',
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

// Additional styled tabs variants

interface Tab {
  value: string
  label: string
  icon?: React.ReactNode
  badge?: string | number
  disabled?: boolean
}

interface StyledTabsProps {
  tabs: Tab[]
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  variant?: 'default' | 'pills' | 'underline' | 'cards'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  contentClassName?: string
  children?: React.ReactNode
}

export const StyledTabs: React.FC<StyledTabsProps> = ({
  tabs,
  defaultValue,
  value,
  onValueChange,
  variant = 'default',
  size = 'md',
  className,
  contentClassName,
  children,
}) => {
  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  if (variant === 'pills') {
    return (
      <Tabs
        defaultValue={defaultValue || tabs[0]?.value}
        value={value}
        onValueChange={onValueChange}
        className={className}
      >
        <div className="flex items-center gap-2">
          {tabs.map((tab) => (
            <TabsPrimitive.Trigger
              key={tab.value}
              value={tab.value}
              disabled={tab.disabled}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-4 py-2 font-medium transition-colors',
                'hover:bg-gray-100 dark:hover:bg-gray-800',
                'data-[state=active]:bg-purple-600 data-[state=active]:text-white',
                'disabled:cursor-not-allowed disabled:opacity-50',
                sizeClasses[size]
              )}
            >
              {tab.icon && <span>{tab.icon}</span>}
              {tab.label}
              {tab.badge && (
                <Badge size="sm" variant="secondary">
                  {tab.badge}
                </Badge>
              )}
            </TabsPrimitive.Trigger>
          ))}
        </div>
        {children}
      </Tabs>
    )
  }

  if (variant === 'underline') {
    return (
      <Tabs
        defaultValue={defaultValue || tabs[0]?.value}
        value={value}
        onValueChange={onValueChange}
        className={className}
      >
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-6">
            {tabs.map((tab) => (
              <TabsPrimitive.Trigger
                key={tab.value}
                value={tab.value}
                disabled={tab.disabled}
                className={cn(
                  'relative inline-flex items-center gap-2 pb-3 font-medium transition-colors',
                  'hover:text-gray-700 dark:hover:text-gray-300',
                  'data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  'after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5',
                  'data-[state=active]:after:bg-purple-600 dark:data-[state=active]:after:bg-purple-400',
                  sizeClasses[size]
                )}
              >
                {tab.icon && <span>{tab.icon}</span>}
                {tab.label}
                {tab.badge && (
                  <Badge size="sm" variant="secondary">
                    {tab.badge}
                  </Badge>
                )}
              </TabsPrimitive.Trigger>
            ))}
          </div>
        </div>
        <div className={cn('mt-4', contentClassName)}>
          {children}
        </div>
      </Tabs>
    )
  }

  if (variant === 'cards') {
    return (
      <Tabs
        defaultValue={defaultValue || tabs[0]?.value}
        value={value}
        onValueChange={onValueChange}
        className={className}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {tabs.map((tab) => (
            <TabsPrimitive.Trigger
              key={tab.value}
              value={tab.value}
              disabled={tab.disabled}
              className={cn(
                'relative flex flex-col items-center gap-2 rounded-lg border p-4 text-center transition-all',
                'hover:bg-gray-50 dark:hover:bg-gray-800/50',
                'data-[state=active]:border-purple-600 data-[state=active]:bg-purple-50 dark:data-[state=active]:bg-purple-900/20',
                'data-[state=inactive]:border-gray-200 dark:data-[state=inactive]:border-gray-700',
                'disabled:cursor-not-allowed disabled:opacity-50',
                sizeClasses[size]
              )}
            >
              {tab.icon && <span className="text-2xl">{tab.icon}</span>}
              <span className="font-medium">{tab.label}</span>
              {tab.badge && (
                <Badge size="sm" variant="secondary" className="absolute -top-2 -right-2">
                  {tab.badge}
                </Badge>
              )}
            </TabsPrimitive.Trigger>
          ))}
        </div>
        <div className={cn('mt-6', contentClassName)}>
          {children}
        </div>
      </Tabs>
    )
  }

  // Default variant
  return (
    <Tabs
      defaultValue={defaultValue || tabs[0]?.value}
      value={value}
      onValueChange={onValueChange}
      className={className}
    >
      <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            disabled={tab.disabled}
            className={cn('gap-2', sizeClasses[size])}
          >
            {tab.icon && <span>{tab.icon}</span>}
            {tab.label}
            {tab.badge && (
              <Badge size="sm" variant="secondary" className="ml-1">
                {tab.badge}
              </Badge>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  )
}

// Vertical tabs variant
interface VerticalTabsProps {
  tabs: Tab[]
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  children?: React.ReactNode
}

export const VerticalTabs: React.FC<VerticalTabsProps> = ({
  tabs,
  defaultValue,
  value,
  onValueChange,
  className,
  children,
}) => {
  return (
    <Tabs
      defaultValue={defaultValue || tabs[0]?.value}
      value={value}
      onValueChange={onValueChange}
      orientation="vertical"
      className={cn('flex gap-4', className)}
    >
      <TabsPrimitive.List className="flex flex-col gap-1 border-r border-gray-200 pr-4 dark:border-gray-700">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            disabled={tab.disabled}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
              'hover:bg-gray-100 dark:hover:bg-gray-800',
              'data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700',
              'dark:data-[state=active]:bg-purple-900/30 dark:data-[state=active]:text-purple-300',
              'disabled:cursor-not-allowed disabled:opacity-50'
            )}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span className="flex-1">{tab.label}</span>
            {tab.badge && (
              <Badge size="sm" variant="secondary">
                {tab.badge}
              </Badge>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      <div className="flex-1">
        {children}
      </div>
    </Tabs>
  )
}

// Scrollable tabs for many items
interface ScrollableTabsProps {
  tabs: Tab[]
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  children?: React.ReactNode
}

export const ScrollableTabs: React.FC<ScrollableTabsProps> = ({
  tabs,
  defaultValue,
  value,
  onValueChange,
  className,
  children,
}) => {
  return (
    <Tabs
      defaultValue={defaultValue || tabs[0]?.value}
      value={value}
      onValueChange={onValueChange}
      className={className}
    >
      <div className="relative">
        <div className="overflow-x-auto">
          <TabsPrimitive.List className="inline-flex h-10 min-w-full items-center justify-start rounded-md bg-gray-100 p-1 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            {tabs.map((tab) => (
              <TabsPrimitive.Trigger
                key={tab.value}
                value={tab.value}
                disabled={tab.disabled}
                className={cn(
                  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium',
                  'ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  'disabled:pointer-events-none disabled:opacity-50',
                  'data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm',
                  'dark:data-[state=active]:bg-gray-950 dark:data-[state=active]:text-gray-100'
                )}
              >
                {tab.icon && <span>{tab.icon}</span>}
                {tab.label}
                {tab.badge && (
                  <Badge size="sm" variant="secondary">
                    {tab.badge}
                  </Badge>
                )}
              </TabsPrimitive.Trigger>
            ))}
          </TabsPrimitive.List>
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white dark:from-gray-950" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white dark:from-gray-950" />
      </div>
      {children}
    </Tabs>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }