// components/ui/separator.tsx
'use client';

import * as React from 'react';
import * as SeparatorPrimitive from '@radix-ui/react-separator';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { 
  Circle, 
  Square, 
  Diamond, 
  Star, 
  Heart, 
  Plus,
  Minus,
  ChevronDown,
  MoreHorizontal,
  Sparkles,
  Zap
} from 'lucide-react';

const separatorVariants = cva(
  'shrink-0 bg-border',
  {
    variants: {
      orientation: {
        horizontal: 'h-[1px] w-full',
        vertical: 'h-full w-[1px]',
      },
      variant: {
        default: '',
        dashed: 'border-dashed',
        dotted: 'border-dotted',
        thick: '',
        gradient: 'bg-gradient-to-r from-transparent via-foreground/20 to-transparent',
        fade: 'bg-gradient-to-r from-transparent via-border to-transparent',
      },
    },
    defaultVariants: {
      orientation: 'horizontal',
      variant: 'default',
    },
  }
);

const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root> &
    VariantProps<typeof separatorVariants>
>(
  (
    { className, orientation = 'horizontal', decorative = true, variant = 'default', ...props },
    ref
  ) => {
    // Apply different styles based on variant
    const variantClasses = {
      dashed: orientation === 'horizontal' 
        ? 'border-t bg-transparent' 
        : 'border-l bg-transparent',
      dotted: orientation === 'horizontal'
        ? 'border-t bg-transparent'
        : 'border-l bg-transparent',
      thick: orientation === 'horizontal'
        ? 'h-[2px]'
        : 'w-[2px]',
    };

    return (
      <SeparatorPrimitive.Root
        ref={ref}
        decorative={decorative}
        orientation={orientation}
        className={cn(
          separatorVariants({ orientation, variant }),
          variant === 'dashed' && variantClasses.dashed,
          variant === 'dotted' && variantClasses.dotted,
          variant === 'thick' && variantClasses.thick,
          className
        )}
        {...props}
      />
    );
  }
);
Separator.displayName = SeparatorPrimitive.Root.displayName;

// Separator with Text
interface SeparatorWithTextProps {
  text: string;
  className?: string;
  textClassName?: string;
  lineClassName?: string;
}

export function SeparatorWithText({ 
  text, 
  className, 
  textClassName,
  lineClassName 
}: SeparatorWithTextProps) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <div className={cn('flex-grow border-t border-border', lineClassName)} />
      <span className={cn('mx-4 flex-shrink text-sm text-muted-foreground', textClassName)}>
        {text}
      </span>
      <div className={cn('flex-grow border-t border-border', lineClassName)} />
    </div>
  );
}

// Separator with Icon
interface SeparatorWithIconProps {
  icon: React.ElementType;
  className?: string;
  iconClassName?: string;
  lineClassName?: string;
}

export function SeparatorWithIcon({ 
  icon: Icon, 
  className,
  iconClassName,
  lineClassName 
}: SeparatorWithIconProps) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <div className={cn('flex-grow border-t border-border', lineClassName)} />
      <div className="mx-4 flex-shrink-0">
        <Icon className={cn('h-4 w-4 text-muted-foreground', iconClassName)} />
      </div>
      <div className={cn('flex-grow border-t border-border', lineClassName)} />
    </div>
  );
}

// Decorative Separator
interface DecorativeSeparatorProps {
  variant?: 'dots' | 'stars' | 'diamonds' | 'hearts' | 'plus' | 'sparkles';
  count?: number;
  className?: string;
  iconClassName?: string;
}

export function DecorativeSeparator({ 
  variant = 'dots',
  count = 3,
  className,
  iconClassName 
}: DecorativeSeparatorProps) {
  const icons = {
    dots: Circle,
    stars: Star,
    diamonds: Diamond,
    hearts: Heart,
    plus: Plus,
    sparkles: Sparkles,
  };

  const Icon = icons[variant];

  return (
    <div className={cn('flex items-center justify-center gap-2 py-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <Icon
          key={i}
          className={cn(
            'h-2 w-2 text-muted-foreground/50',
            variant === 'dots' && 'fill-current',
            variant === 'hearts' && 'fill-current text-pink-500/30',
            variant === 'stars' && 'fill-current text-yellow-500/30',
            iconClassName
          )}
        />
      ))}
    </div>
  );
}

// Section Separator
interface SectionSeparatorProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionSeparator({ 
  title, 
  description,
  action,
  className 
}: SectionSeparatorProps) {
  return (
    <div className={cn('relative my-8', className)}>
      <Separator />
      {(title || description || action) && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-4">
          <div className="flex items-center gap-4">
            {(title || description) && (
              <div className="text-center">
                {title && (
                  <h3 className="text-sm font-semibold">{title}</h3>
                )}
                {description && (
                  <p className="text-xs text-muted-foreground">{description}</p>
                )}
              </div>
            )}
            {action}
          </div>
        </div>
      )}
    </div>
  );
}

// Collapsible Separator
interface CollapsibleSeparatorProps {
  defaultExpanded?: boolean;
  onToggle?: (expanded: boolean) => void;
  className?: string;
}

export function CollapsibleSeparator({ 
  defaultExpanded = false,
  onToggle,
  className 
}: CollapsibleSeparatorProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  const handleToggle = () => {
    const newExpanded = !expanded;
    setExpanded(newExpanded);
    onToggle?.(newExpanded);
  };

  return (
    <button
      onClick={handleToggle}
      className={cn(
        'group relative flex w-full items-center py-2',
        className
      )}
    >
      <div className="flex-grow border-t border-border" />
      <div className="mx-2 flex-shrink-0 rounded-md p-1 transition-colors hover:bg-accent">
        <ChevronDown 
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform',
            expanded && 'rotate-180'
          )}
        />
      </div>
      <div className="flex-grow border-t border-border" />
    </button>
  );
}

// Gradient Separator
interface GradientSeparatorProps {
  colors?: string[];
  direction?: 'horizontal' | 'vertical' | 'diagonal';
  className?: string;
}

export function GradientSeparator({ 
  colors = ['from-blue-500', 'via-purple-500', 'to-pink-500'],
  direction = 'horizontal',
  className 
}: GradientSeparatorProps) {
  const directionClasses = {
    horizontal: 'bg-gradient-to-r h-[2px] w-full',
    vertical: 'bg-gradient-to-b w-[2px] h-full',
    diagonal: 'bg-gradient-to-br h-[2px] w-full',
  };

  return (
    <div
      className={cn(
        directionClasses[direction],
        ...colors,
        className
      )}
    />
  );
}

// Animated Separator
interface AnimatedSeparatorProps {
  animation?: 'pulse' | 'slide' | 'fade';
  className?: string;
}

export function AnimatedSeparator({ 
  animation = 'pulse',
  className 
}: AnimatedSeparatorProps) {
  const animationClasses = {
    pulse: 'animate-pulse',
    slide: 'bg-gradient-to-r from-transparent via-foreground/20 to-transparent bg-[length:200%_100%] animate-slide',
    fade: 'animate-fade-in-out',
  };

  return (
    <div
      className={cn(
        'h-[1px] w-full bg-border',
        animationClasses[animation],
        className
      )}
    />
  );
}

// Stepped Separator
interface SteppedSeparatorProps {
  steps: number;
  currentStep: number;
  className?: string;
}

export function SteppedSeparator({ 
  steps, 
  currentStep,
  className 
}: SteppedSeparatorProps) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      {Array.from({ length: steps }).map((_, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <div
              className={cn(
                'h-[1px] flex-1',
                index <= currentStep
                  ? 'bg-primary'
                  : 'bg-border'
              )}
            />
          )}
          <div
            className={cn(
              'h-2 w-2 rounded-full',
              index <= currentStep
                ? 'bg-primary'
                : 'bg-border'
            )}
          />
        </React.Fragment>
      ))}
    </div>
  );
}

// Dotted Line Separator
interface DottedLineSeparatorProps {
  spacing?: 'tight' | 'normal' | 'loose';
  className?: string;
}

export function DottedLineSeparator({ 
  spacing = 'normal',
  className 
}: DottedLineSeparatorProps) {
  const spacingClasses = {
    tight: 'gap-1',
    normal: 'gap-2',
    loose: 'gap-4',
  };

  return (
    <div className={cn('flex items-center justify-center', spacingClasses[spacing], className)}>
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="h-1 w-1 rounded-full bg-border"
        />
      ))}
    </div>
  );
}

// Wave Separator
interface WaveSeparatorProps {
  height?: number;
  className?: string;
}

export function WaveSeparator({ 
  height = 20,
  className 
}: WaveSeparatorProps) {
  return (
    <svg
      className={cn('w-full', className)}
      height={height}
      viewBox={`0 0 1200 ${height}`}
      preserveAspectRatio="none"
    >
      <path
        d={`M0,${height/2} Q300,${height} 600,${height/2} T1200,${height/2}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="text-border"
      />
    </svg>
  );
}

// Timeline Separator
interface TimelineSeparatorProps {
  date?: string;
  className?: string;
}

export function TimelineSeparator({ 
  date,
  className 
}: TimelineSeparatorProps) {
  return (
    <div className={cn('relative flex items-center py-4', className)}>
      <div className="flex-grow border-t border-dashed border-border" />
      <div className="mx-4 flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-primary" />
        {date && (
          <span className="text-xs text-muted-foreground">{date}</span>
        )}
        <div className="h-2 w-2 rounded-full bg-primary" />
      </div>
      <div className="flex-grow border-t border-dashed border-border" />
    </div>
  );
}

export { Separator, separatorVariants };