// components/ui/switch.tsx
'use client';

import * as React from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { 
  Check, 
  X, 
  Sun, 
  Moon, 
  Volume2, 
  VolumeX,
  Wifi,
  WifiOff,
  Bell,
  BellOff,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Play,
  Pause,
  Power,
  PowerOff
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const switchVariants = cva(
  'peer inline-flex shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'h-4 w-8',
        md: 'h-5 w-10',
        lg: 'h-6 w-12',
        xl: 'h-7 w-14',
      },
      variant: {
        default: 'data-[state=checked]:bg-primary data-[state=unchecked]:bg-input',
        success: 'data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-input',
        warning: 'data-[state=checked]:bg-yellow-500 data-[state=unchecked]:bg-input',
        danger: 'data-[state=checked]:bg-red-500 data-[state=unchecked]:bg-input',
        info: 'data-[state=checked]:bg-blue-500 data-[state=unchecked]:bg-input',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
);

const switchThumbVariants = cva(
  'pointer-events-none block rounded-full bg-background shadow-lg ring-0 transition-transform',
  {
    variants: {
      size: {
        sm: 'h-3 w-3 data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0',
        md: 'h-4 w-4 data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0',
        lg: 'h-5 w-5 data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-0',
        xl: 'h-6 w-6 data-[state=checked]:translate-x-7 data-[state=unchecked]:translate-x-0',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

interface SwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>,
    VariantProps<typeof switchVariants> {
  showIcon?: boolean;
  checkedIcon?: React.ReactNode;
  uncheckedIcon?: React.ReactNode;
}

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  SwitchProps
>(({ className, size, variant, showIcon, checkedIcon, uncheckedIcon, ...props }, ref) => {
  const iconSize = {
    sm: 'h-2 w-2',
    md: 'h-2.5 w-2.5',
    lg: 'h-3 w-3',
    xl: 'h-3.5 w-3.5',
  };

  return (
    <SwitchPrimitives.Root
      className={cn(switchVariants({ size, variant }), className)}
      {...props}
      ref={ref}
    >
      <SwitchPrimitives.Thumb
        className={cn(
          switchThumbVariants({ size }),
          'relative flex items-center justify-center'
        )}
      >
        {showIcon && (
          <>
            {props.checked ? (
              checkedIcon || <Check className={cn(iconSize[size || 'md'], 'text-primary')} />
            ) : (
              uncheckedIcon || <X className={cn(iconSize[size || 'md'], 'text-muted-foreground')} />
            )}
          </>
        )}
      </SwitchPrimitives.Thumb>
    </SwitchPrimitives.Root>
  );
});
Switch.displayName = SwitchPrimitives.Root.displayName;

// Switch with Label
interface LabeledSwitchProps extends SwitchProps {
  label: string;
  description?: string;
  labelPosition?: 'left' | 'right';
}

export function LabeledSwitch({
  label,
  description,
  labelPosition = 'right',
  id,
  ...props
}: LabeledSwitchProps) {
  const switchId = id || React.useId();

  return (
    <div className="flex items-center space-x-3">
      {labelPosition === 'left' && (
        <div className="space-y-1">
          <Label htmlFor={switchId} className="cursor-pointer">
            {label}
          </Label>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      )}
      <Switch id={switchId} {...props} />
      {labelPosition === 'right' && (
        <div className="space-y-1">
          <Label htmlFor={switchId} className="cursor-pointer">
            {label}
          </Label>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      )}
    </div>
  );
}

// Icon Switch
interface IconSwitchProps extends Omit<SwitchProps, 'showIcon' | 'checkedIcon' | 'uncheckedIcon'> {
  type: 'theme' | 'sound' | 'wifi' | 'notifications' | 'visibility' | 'lock' | 'playback' | 'power';
}

export function IconSwitch({ type, ...props }: IconSwitchProps) {
  const icons = {
    theme: { checked: <Sun className="h-2.5 w-2.5" />, unchecked: <Moon className="h-2.5 w-2.5" /> },
    sound: { checked: <Volume2 className="h-2.5 w-2.5" />, unchecked: <VolumeX className="h-2.5 w-2.5" /> },
    wifi: { checked: <Wifi className="h-2.5 w-2.5" />, unchecked: <WifiOff className="h-2.5 w-2.5" /> },
    notifications: { checked: <Bell className="h-2.5 w-2.5" />, unchecked: <BellOff className="h-2.5 w-2.5" /> },
    visibility: { checked: <Eye className="h-2.5 w-2.5" />, unchecked: <EyeOff className="h-2.5 w-2.5" /> },
    lock: { checked: <Lock className="h-2.5 w-2.5" />, unchecked: <Unlock className="h-2.5 w-2.5" /> },
    playback: { checked: <Play className="h-2.5 w-2.5" />, unchecked: <Pause className="h-2.5 w-2.5" /> },
    power: { checked: <Power className="h-2.5 w-2.5" />, unchecked: <PowerOff className="h-2.5 w-2.5" /> },
  };

  return (
    <Switch
      showIcon
      checkedIcon={icons[type].checked}
      uncheckedIcon={icons[type].unchecked}
      {...props}
    />
  );
}

// Switch Group
interface SwitchGroupProps {
  items: Array<{
    id: string;
    label: string;
    description?: string;
    defaultChecked?: boolean;
    disabled?: boolean;
    onChange?: (checked: boolean) => void;
  }>;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

export function SwitchGroup({ items, orientation = 'vertical', className }: SwitchGroupProps) {
  return (
    <div
      className={cn(
        'flex',
        orientation === 'vertical' ? 'flex-col space-y-4' : 'flex-row space-x-6',
        className
      )}
    >
      {items.map((item) => (
        <LabeledSwitch
          key={item.id}
          id={item.id}
          label={item.label}
          description={item.description}
          defaultChecked={item.defaultChecked}
          disabled={item.disabled}
          onCheckedChange={item.onChange}
        />
      ))}
    </div>
  );
}

// Settings Switch
interface SettingsSwitchProps extends SwitchProps {
  title: string;
  description: string;
  icon?: React.ElementType;
  badge?: React.ReactNode;
}

export function SettingsSwitch({
  title,
  description,
  icon: Icon,
  badge,
  ...props
}: SettingsSwitchProps) {
  return (
    <div className="flex items-center justify-between space-x-4 rounded-lg border p-4">
      <div className="flex items-start space-x-3">
        {Icon && (
          <div className="mt-0.5">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
        )}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium leading-none">{title}</p>
            {badge}
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch {...props} />
    </div>
  );
}

// Animated Switch
interface AnimatedSwitchProps extends SwitchProps {
  animation?: 'slide' | 'fade' | 'scale';
}

export function AnimatedSwitch({ animation = 'slide', ...props }: AnimatedSwitchProps) {
  const animationClasses = {
    slide: 'transition-all duration-300',
    fade: 'transition-opacity duration-300',
    scale: 'transition-transform duration-300 hover:scale-105',
  };

  return (
    <Switch
      className={cn(animationClasses[animation])}
      {...props}
    />
  );
}

// Color Switch
interface ColorSwitchProps extends Omit<SwitchProps, 'variant'> {
  checkedColor?: string;
  uncheckedColor?: string;
}

export function ColorSwitch({ 
  checkedColor = 'bg-green-500', 
  uncheckedColor = 'bg-gray-300',
  className,
  ...props 
}: ColorSwitchProps) {
  return (
    <Switch
      className={cn(
        'data-[state=checked]:' + checkedColor,
        'data-[state=unchecked]:' + uncheckedColor,
        className
      )}
      {...props}
    />
  );
}

// Loading Switch
interface LoadingSwitchProps extends SwitchProps {
  loading?: boolean;
}

export function LoadingSwitch({ loading, disabled, ...props }: LoadingSwitchProps) {
  return (
    <div className="relative">
      <Switch disabled={disabled || loading} {...props} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
    </div>
  );
}

// Tooltip Switch
interface TooltipSwitchProps extends SwitchProps {
  tooltip: string;
}

export function TooltipSwitch({ tooltip, ...props }: TooltipSwitchProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-block">
            <Switch {...props} />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Controlled Switch Example
interface ControlledSwitchProps extends Omit<SwitchProps, 'checked' | 'onCheckedChange'> {
  value: boolean;
  onChange: (value: boolean) => void;
}

export function ControlledSwitch({ value, onChange, ...props }: ControlledSwitchProps) {
  return (
    <Switch
      checked={value}
      onCheckedChange={onChange}
      {...props}
    />
  );
}

export { Switch, switchVariants };