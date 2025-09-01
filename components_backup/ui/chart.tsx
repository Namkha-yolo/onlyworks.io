// components/ui/chart.tsx
'use client';

import * as React from 'react';
import {
  Line,
  Bar,
  Area,
  Pie,
  Radar,
  RadialBar,
  Scatter,
  Composed,
  LineChart as RechartsLineChart,
  BarChart as RechartsBarChart,
  AreaChart as RechartsAreaChart,
  PieChart as RechartsPieChart,
  RadarChart as RechartsRadarChart,
  RadialBarChart as RechartsRadialBarChart,
  ScatterChart as RechartsScatterChart,
  ComposedChart as RechartsComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Brush,
  ReferenceLine,
  ReferenceArea,
  Label,
  LabelList,
} from 'recharts';
import { cn } from '@/lib/utils';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Info,
  Download,
  Maximize2,
  Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Color palette
const CHART_COLORS = {
  primary: 'hsl(var(--primary))',
  secondary: 'hsl(var(--secondary))',
  accent: 'hsl(var(--accent))',
  muted: 'hsl(var(--muted))',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  violet: '#8b5cf6',
  pink: '#ec4899',
};

const DEFAULT_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.info,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  CHART_COLORS.violet,
  CHART_COLORS.pink,
];

// Base Chart Container
interface ChartContainerProps {
  children: React.ReactNode;
  className?: string;
  aspect?: number;
  height?: number;
}

export function ChartContainer({ 
  children, 
  className,
  aspect,
  height = 350
}: ChartContainerProps) {
  return (
    <ResponsiveContainer 
      width="100%" 
      height={height}
      aspect={aspect}
      className={className}
    >
      {children}
    </ResponsiveContainer>
  );
}

// Custom Tooltip
interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  formatter?: (value: any, name: string) => string;
  labelFormatter?: (label: any) => string;
}

export function CustomTooltip({ 
  active, 
  payload, 
  label,
  formatter = (value) => value.toLocaleString(),
  labelFormatter = (label) => label
}: CustomTooltipProps) {
  if (!active || !payload) return null;

  return (
    <div className="rounded-lg border bg-background p-3 shadow-lg">
      <p className="text-sm font-medium">{labelFormatter(label)}</p>
      <div className="mt-2 space-y-1">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="h-3 w-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-muted-foreground">
              {entry.name}:
            </span>
            <span className="text-sm font-medium">
              {formatter(entry.value, entry.name)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Line Chart Component
interface LineChartProps {
  data: any[];
  lines: Array<{
    dataKey: string;
    name?: string;
    color?: string;
    strokeWidth?: number;
    strokeDasharray?: string;
    dot?: boolean;
  }>;
  xAxisKey?: string;
  yAxisLabel?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  className?: string;
  height?: number;
}

export function LineChart({
  data,
  lines,
  xAxisKey = 'name',
  yAxisLabel,
  showGrid = true,
  showLegend = true,
  showTooltip = true,
  className,
  height = 350
}: LineChartProps) {
  return (
    <ChartContainer height={height} className={className}>
      <RechartsLineChart data={data}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />}
        <XAxis 
          dataKey={xAxisKey}
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <YAxis 
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
          label={yAxisLabel ? { 
            value: yAxisLabel, 
            angle: -90, 
            position: 'insideLeft',
            style: { fill: 'hsl(var(--muted-foreground))' }
          } : undefined}
        />
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && <Legend />}
        {lines.map((line, index) => (
          <Line
            key={line.dataKey}
            type="monotone"
            dataKey={line.dataKey}
            name={line.name || line.dataKey}
            stroke={line.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
            strokeWidth={line.strokeWidth || 2}
            strokeDasharray={line.strokeDasharray}
            dot={line.dot ?? false}
          />
        ))}
      </RechartsLineChart>
    </ChartContainer>
  );
}

// Bar Chart Component
interface BarChartProps {
  data: any[];
  bars: Array<{
    dataKey: string;
    name?: string;
    color?: string;
    stackId?: string;
  }>;
  xAxisKey?: string;
  yAxisLabel?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  layout?: 'horizontal' | 'vertical';
  className?: string;
  height?: number;
}

export function BarChart({
  data,
  bars,
  xAxisKey = 'name',
  yAxisLabel,
  showGrid = true,
  showLegend = true,
  showTooltip = true,
  layout = 'vertical',
  className,
  height = 350
}: BarChartProps) {
  return (
    <ChartContainer height={height} className={className}>
      <RechartsBarChart data={data} layout={layout}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />}
        {layout === 'vertical' ? (
          <>
            <XAxis 
              dataKey={xAxisKey}
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
              label={yAxisLabel ? { 
                value: yAxisLabel, 
                angle: -90, 
                position: 'insideLeft',
                style: { fill: 'hsl(var(--muted-foreground))' }
              } : undefined}
            />
          </>
        ) : (
          <>
            <XAxis 
              type="number"
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              dataKey={xAxisKey}
              type="category"
              className="text-xs"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
          </>
        )}
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && <Legend />}
        {bars.map((bar, index) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name || bar.dataKey}
            fill={bar.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
            stackId={bar.stackId}
          />
        ))}
      </RechartsBarChart>
    </ChartContainer>
  );
}

// Area Chart Component
interface AreaChartProps {
  data: any[];
  areas: Array<{
    dataKey: string;
    name?: string;
    color?: string;
    stackId?: string;
    gradient?: boolean;
  }>;
  xAxisKey?: string;
  yAxisLabel?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  className?: string;
  height?: number;
}

export function AreaChart({
  data,
  areas,
  xAxisKey = 'name',
  yAxisLabel,
  showGrid = true,
  showLegend = true,
  showTooltip = true,
  className,
  height = 350
}: AreaChartProps) {
  return (
    <ChartContainer height={height} className={className}>
      <RechartsAreaChart data={data}>
        <defs>
          {areas.map((area, index) => (
            area.gradient && (
              <linearGradient key={area.dataKey} id={`gradient-${area.dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop 
                  offset="5%" 
                  stopColor={area.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]} 
                  stopOpacity={0.8}
                />
                <stop 
                  offset="95%" 
                  stopColor={area.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]} 
                  stopOpacity={0.1}
                />
              </linearGradient>
            )
          ))}
        </defs>
        {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />}
        <XAxis 
          dataKey={xAxisKey}
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <YAxis 
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
          label={yAxisLabel ? { 
            value: yAxisLabel, 
            angle: -90, 
            position: 'insideLeft',
            style: { fill: 'hsl(var(--muted-foreground))' }
          } : undefined}
        />
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && <Legend />}
        {areas.map((area, index) => (
          <Area
            key={area.dataKey}
            type="monotone"
            dataKey={area.dataKey}
            name={area.name || area.dataKey}
            stroke={area.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
            fill={area.gradient ? `url(#gradient-${area.dataKey})` : area.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
            stackId={area.stackId}
          />
        ))}
      </RechartsAreaChart>
    </ChartContainer>
  );
}

// Pie Chart Component
interface PieChartProps {
  data: any[];
  dataKey: string;
  nameKey: string;
  colors?: string[];
  showLabel?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  innerRadius?: number;
  outerRadius?: number;
  className?: string;
  height?: number;
}

export function PieChart({
  data,
  dataKey,
  nameKey,
  colors = DEFAULT_COLORS,
  showLabel = true,
  showLegend = true,
  showTooltip = true,
  innerRadius = 0,
  outerRadius = 80,
  className,
  height = 350
}: PieChartProps) {
  return (
    <ChartContainer height={height} className={className}>
      <RechartsPieChart>
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && <Legend />}
        <Pie
          data={data}
          dataKey={dataKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          label={showLabel}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Pie>
      </RechartsPieChart>
    </ChartContainer>
  );
}

// Radar Chart Component
interface RadarChartProps {
  data: any[];
  dataKey: string;
  categories: string[];
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  className?: string;
  height?: number;
}

export function RadarChart({
  data,
  dataKey,
  categories,
  showGrid = true,
  showLegend = true,
  showTooltip = true,
  className,
  height = 350
}: RadarChartProps) {
  return (
    <ChartContainer height={height} className={className}>
      <RechartsRadarChart data={data}>
        {showGrid && <PolarGrid className="stroke-muted" />}
        <PolarAngleAxis 
          dataKey="category"
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <PolarRadiusAxis 
          angle={90}
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && <Legend />}
        <Radar
          name={dataKey}
          dataKey={dataKey}
          stroke={CHART_COLORS.primary}
          fill={CHART_COLORS.primary}
          fillOpacity={0.6}
        />
      </RechartsRadarChart>
    </ChartContainer>
  );
}

// Chart Card Wrapper
interface ChartCardProps {
  title: string;
  description?: string;
  value?: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  value,
  change,
  trend,
  actions,
  children,
  className
}: ChartCardProps) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground';

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base font-medium">{title}</CardTitle>
          {description && (
            <CardDescription>{description}</CardDescription>
          )}
        </div>
        {actions}
      </CardHeader>
      <CardContent>
        {(value !== undefined || change !== undefined) && (
          <div className="flex items-baseline gap-2 mb-4">
            {value !== undefined && (
              <div className="text-2xl font-bold">{value}</div>
            )}
            {change !== undefined && trend && (
              <div className={cn('flex items-center gap-1 text-sm', trendColor)}>
                <TrendIcon className="h-3 w-3" />
                <span>{Math.abs(change)}%</span>
              </div>
            )}
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

// Mini Chart (Sparkline)
interface SparklineProps {
  data: number[];
  color?: string;
  height?: number;
  className?: string;
}

export function Sparkline({
  data,
  color = CHART_COLORS.primary,
  height = 50,
  className
}: SparklineProps) {
  const chartData = data.map((value, index) => ({ value, index }));

  return (
    <ChartContainer height={height} className={className}>
      <RechartsLineChart data={chartData}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
        />
      </RechartsLineChart>
    </ChartContainer>
  );
}

// Progress Chart
interface ProgressChartProps {
  value: number;
  max?: number;
  label?: string;
  color?: string;
  size?: number;
  className?: string;
}

export function ProgressChart({
  value,
  max = 100,
  label,
  color = CHART_COLORS.primary,
  size = 120,
  className
}: ProgressChartProps) {
  const percentage = (value / max) * 100;
  const data = [
    { name: 'Progress', value: percentage, fill: color },
    { name: 'Remaining', value: 100 - percentage, fill: 'hsl(var(--muted))' },
  ];

  return (
    <div className={cn('relative', className)} style={{ width: size, height: size }}>
      <ChartContainer height={size}>
        <RechartsPieChart>
          <Pie
            data={data}
            dataKey="value"
            cx="50%"
            cy="50%"
            innerRadius={size * 0.3}
            outerRadius={size * 0.4}
            startAngle={90}
            endAngle={-270}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
        </RechartsPieChart>
      </ChartContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-bold">{Math.round(percentage)}%</div>
        {label && <div className="text-xs text-muted-foreground">{label}</div>}
      </div>
    </div>
  );
}

export { CHART_COLORS, DEFAULT_COLORS };