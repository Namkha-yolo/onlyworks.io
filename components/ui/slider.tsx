// components/ui/slider.tsx
'use client';

import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { 
  Volume2, 
  Sun, 
  Zap, 
  Gauge, 
  Clock,
  DollarSign,
  Percent,
  Thermometer,
  Activity,
  Battery
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex w-full touch-none select-none items-center',
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
      <SliderPrimitive.Range className="absolute h-full bg-primary" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

// Labeled Slider
interface LabeledSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  label: string;
  showValue?: boolean;
  formatValue?: (value: number) => string;
}

export function LabeledSlider({ 
  label, 
  showValue = true,
  formatValue = (v) => v.toString(),
  value,
  defaultValue,
  ...props 
}: LabeledSliderProps) {
  const [currentValue, setCurrentValue] = React.useState(
    value?.[0] ?? defaultValue?.[0] ?? 0
  );

  React.useEffect(() => {
    if (value?.[0] !== undefined) {
      setCurrentValue(value[0]);
    }
  }, [value]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        {showValue && (
          <span className="text-sm font-medium text-muted-foreground">
            {formatValue(currentValue)}
          </span>
        )}
      </div>
      <Slider
        value={value}
        defaultValue={defaultValue}
        onValueChange={(newValue) => {
          setCurrentValue(newValue[0]);
          props.onValueChange?.(newValue);
        }}
        {...props}
      />
    </div>
  );
}

// Range Slider
interface RangeSliderProps extends Omit<React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>, 'value' | 'defaultValue' | 'onValueChange'> {
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
  label?: string;
  formatValue?: (value: number) => string;
}

export function RangeSlider({ 
  label,
  value,
  defaultValue = [20, 80],
  onValueChange,
  formatValue = (v) => v.toString(),
  ...props 
}: RangeSliderProps) {
  const [currentValue, setCurrentValue] = React.useState<[number, number]>(
    value ?? defaultValue
  );

  React.useEffect(() => {
    if (value) {
      setCurrentValue(value);
    }
  }, [value]);

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between">
          <Label>{label}</Label>
          <span className="text-sm font-medium text-muted-foreground">
            {formatValue(currentValue[0])} - {formatValue(currentValue[1])}
          </span>
        </div>
      )}
      <SliderPrimitive.Root
        className="relative flex w-full touch-none select-none items-center"
        value={currentValue}
        onValueChange={(newValue) => {
          const typedValue = newValue as [number, number];
          setCurrentValue(typedValue);
          onValueChange?.(typedValue);
        }}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
          <SliderPrimitive.Range className="absolute h-full bg-primary" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
        <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
      </SliderPrimitive.Root>
    </div>
  );
}

// Stepped Slider
interface SteppedSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  steps: number[];
  labels?: string[];
  showSteps?: boolean;
}

export function SteppedSlider({ 
  steps, 
  labels,
  showSteps = true,
  ...props 
}: SteppedSliderProps) {
  const min = Math.min(...steps);
  const max = Math.max(...steps);

  return (
    <div className="space-y-4">
      <Slider
        min={min}
        max={max}
        step={1}
        {...props}
      />
      {showSteps && (
        <div className="relative flex justify-between px-2.5">
          {steps.map((step, index) => (
            <div key={step} className="flex flex-col items-center">
              <div className="h-1 w-1 rounded-full bg-border" />
              <span className="mt-1 text-xs text-muted-foreground">
                {labels?.[index] ?? step}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Icon Slider
interface IconSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  icon: 'volume' | 'brightness' | 'speed' | 'gauge' | 'time' | 'price' | 'percent' | 'temperature' | 'activity' | 'battery';
  label?: string;
  showValue?: boolean;
}

export function IconSlider({ 
  icon, 
  label,
  showValue = true,
  value,
  defaultValue,
  ...props 
}: IconSliderProps) {
  const [currentValue, setCurrentValue] = React.useState(
    value?.[0] ?? defaultValue?.[0] ?? 50
  );

  const icons = {
    volume: Volume2,
    brightness: Sun,
    speed: Zap,
    gauge: Gauge,
    time: Clock,
    price: DollarSign,
    percent: Percent,
    temperature: Thermometer,
    activity: Activity,
    battery: Battery,
  };

  const Icon = icons[icon];

  const formatValue = () => {
    switch (icon) {
      case 'percent':
      case 'battery':
        return `${currentValue}%`;
      case 'price':
        return `$${currentValue}`;
      case 'temperature':
        return `${currentValue}°`;
      case 'time':
        return `${currentValue}min`;
      default:
        return currentValue.toString();
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label>{label}</Label>}
      <div className="flex items-center space-x-3">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <Slider
          value={[currentValue]}
          onValueChange={([newValue]) => {
            setCurrentValue(newValue);
            props.onValueChange?.([newValue]);
          }}
          className="flex-1"
          {...props}
        />
        {showValue && (
          <span className="w-12 text-sm font-medium text-muted-foreground text-right">
            {formatValue()}
          </span>
        )}
      </div>
    </div>
  );
}

// Color Slider
interface ColorSliderProps extends Omit<React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>, 'value' | 'defaultValue' | 'onValueChange'> {
  type: 'hue' | 'saturation' | 'lightness' | 'alpha';
  color?: string;
  onColorChange?: (value: number) => void;
}

export function ColorSlider({ 
  type, 
  color = '#3b82f6',
  onColorChange,
  ...props 
}: ColorSliderProps) {
  const [value, setValue] = React.useState(50);

  const getBackground = () => {
    switch (type) {
      case 'hue':
        return 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)';
      case 'saturation':
        return `linear-gradient(to right, #808080, ${color})`;
      case 'lightness':
        return `linear-gradient(to right, #000000, ${color}, #ffffff)`;
      case 'alpha':
        return `linear-gradient(to right, transparent, ${color})`;
      default:
        return undefined;
    }
  };

  return (
    <div className="space-y-2">
      <Label className="capitalize">{type}</Label>
      <div className="relative">
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: getBackground() }}
        />
        <Slider
          value={[value]}
          onValueChange={([newValue]) => {
            setValue(newValue);
            onColorChange?.(newValue);
          }}
          max={type === 'hue' ? 360 : 100}
          className="relative"
          {...props}
        />
      </div>
    </div>
  );
}

// Vertical Slider
interface VerticalSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  height?: number;
}

export function VerticalSlider({ 
  height = 200,
  className,
  ...props 
}: VerticalSliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn(
        'relative flex touch-none select-none items-center',
        className
      )}
      orientation="vertical"
      style={{ height }}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-full w-2 grow overflow-hidden rounded-full bg-secondary">
        <SliderPrimitive.Range className="absolute w-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
    </SliderPrimitive.Root>
  );
}

// Tooltip Slider
interface TooltipSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  formatTooltip?: (value: number) => string;
}

export function TooltipSlider({ 
  formatTooltip = (v) => v.toString(),
  value,
  defaultValue,
  ...props 
}: TooltipSliderProps) {
  const [currentValue, setCurrentValue] = React.useState(
    value?.[0] ?? defaultValue?.[0] ?? 0
  );
  const [showTooltip, setShowTooltip] = React.useState(false);

  return (
    <TooltipProvider>
      <SliderPrimitive.Root
        className="relative flex w-full touch-none select-none items-center"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(newValue) => {
          setCurrentValue(newValue[0]);
          props.onValueChange?.(newValue);
        }}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
          <SliderPrimitive.Range className="absolute h-full bg-primary" />
        </SliderPrimitive.Track>
        <Tooltip open={showTooltip}>
          <TooltipTrigger asChild>
            <SliderPrimitive.Thumb
              className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              onFocus={() => setShowTooltip(true)}
              onBlur={() => setShowTooltip(false)}
            />
          </TooltipTrigger>
          <TooltipContent>
            <p>{formatTooltip(currentValue)}</p>
          </TooltipContent>
        </Tooltip>
      </SliderPrimitive.Root>
    </TooltipProvider>
  );
}

// Gradient Slider
interface GradientSliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  gradient: string;
}

export function GradientSlider({ 
  gradient,
  className,
  ...props 
}: GradientSliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn(
        'relative flex w-full touch-none select-none items-center',
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        <SliderPrimitive.Range 
          className="absolute h-full"
          style={{ background: gradient }}
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-white bg-white shadow-lg ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
    </SliderPrimitive.Root>
  );
}

export { Slider };