import React, { useState, useEffect, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Brush,
  ComposedChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts'
import {
  TrendingUp,
  TrendingDown,
  Download,
  Maximize2,
  Settings,
  Eye,
  EyeOff,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Activity,
  Calendar,
  Clock,
  Target,
  Award,
  AlertCircle,
  Info,
  ChevronDown,
  Zap,
  Brain,
  Coffee,
  CheckCircle,
  Filter,
} from 'lucide-react'
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from 'date-fns'

interface ProductivityGraphProps {
  data?: ProductivityData[]
  loading?: boolean
  variant?: 'line' | 'area' | 'bar' | 'composed' | 'radial' | 'pie'
  showComparison?: boolean
  showTrend?: boolean
  showAverage?: boolean
  showGoals?: boolean
  showBrush?: boolean
  showLegend?: boolean
  showGrid?: boolean
  height?: number
  className?: string
  onDataPointClick?: (data: any) => void
  onExport?: () => void
}

interface ProductivityData {
  date: string
  productivity: number
  focusTime?: number
  breakTime?: number
  tasks?: number
  sessions?: number
  goal?: number
  previousPeriod?: number
}

interface ChartConfig {
  colors: {
    productivity: string
    focusTime: string
    breakTime: string
    tasks: string
    goal: string
    average: string
  }
  gradients: {
    productivity: string
    focusTime: string
  }
}

const chartConfig: ChartConfig = {
  colors: {
    productivity: '#8b5cf6',
    focusTime: '#3b82f6',
    breakTime: '#10b981',
    tasks: '#f59e0b',
    goal: '#ef4444',
    average: '#6b7280',
  },
  gradients: {
    productivity: 'productivityGradient',
    focusTime: 'focusGradient',
  },
}

export const ProductivityGraph: React.FC<ProductivityGraphProps> = ({
  data: propData,
  loading = false,
  variant = 'area',
  showComparison = false,
  showTrend = true,
  showAverage = true,
  showGoals = false,
  showBrush = false,
  showLegend = true,
  showGrid = true,
  height = 400,
  className,
  onDataPointClick,
  onExport,
}) => {
  const [selectedVariant, setSelectedVariant] = useState(variant)
  const [hiddenLines, setHiddenLines] = useState<Set<string>>(new Set())
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('week')
  const [comparisonMode, setComparisonMode] = useState<'none' | 'previous' | 'average'>('none')

  // Generate sample data if none provided
  const data = useMemo(() => {
    if (propData) return propData

    const days = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : timeRange === 'quarter' ? 90 : 365
    const now = new Date()
    
    return Array.from({ length: days }, (_, i) => {
      const date = subDays(now, days - i - 1)
      const baseProductivity = 70 + Math.random() * 20
      
      return {
        date: format(date, timeRange === 'week' ? 'EEE' : timeRange === 'month' ? 'MMM d' : 'MMM'),
        productivity: Math.round(baseProductivity),
        focusTime: Math.round(4 + Math.random() * 4),
        breakTime: Math.round(0.5 + Math.random() * 1.5),
        tasks: Math.floor(5 + Math.random() * 10),
        sessions: Math.floor(3 + Math.random() * 5),
        goal: 80,
        previousPeriod: Math.round(baseProductivity - 5 + Math.random() * 10),
      }
    })
  }, [propData, timeRange])

  // Calculate statistics
  const stats = useMemo(() => {
    const productivityValues = data.map(d => d.productivity)
    const average = productivityValues.reduce((a, b) => a + b, 0) / productivityValues.length
    const max = Math.max(...productivityValues)
    const min = Math.min(...productivityValues)
    const trend = data.length > 1 
      ? ((data[data.length - 1].productivity - data[0].productivity) / data[0].productivity) * 100
      : 0

    return {
      average: Math.round(average),
      max,
      min,
      trend: Math.round(trend * 10) / 10,
      totalFocusTime: data.reduce((acc, d) => acc + (d.focusTime || 0), 0),
      totalTasks: data.reduce((acc, d) => acc + (d.tasks || 0), 0),
    }
  }, [data])

  // Toggle line visibility
  const toggleLine = (dataKey: string) => {
    setHiddenLines(prev => {
      const next = new Set(prev)
      if (next.has(dataKey)) {
        next.delete(dataKey)
      } else {
        next.add(dataKey)
      }
      return next
    })
  }

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-white p-3 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <p className="font-medium text-sm mb-2">{label}</p>
          <div className="space-y-1">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}:
                </span>
                <span className="font-medium">
                  {entry.name === 'Productivity' || entry.name === 'Goal' 
                    ? `${entry.value}%`
                    : entry.name === 'Focus Time' || entry.name === 'Break Time'
                    ? `${entry.value}h`
                    : entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return null
  }

  // Custom legend
  const CustomLegend = (props: any) => {
    const { payload } = props
    return (
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
        {payload.map((entry: any, index: number) => (
          <button
            key={`item-${index}`}
            onClick={() => toggleLine(entry.dataKey)}
            className={cn(
              'flex items-center gap-2 text-sm',
              hiddenLines.has(entry.dataKey) && 'opacity-50'
            )}
          >
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.value}</span>
          </button>
        ))}
      </div>
    )
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="w-full" style={{ height }} />
        </CardContent>
      </Card>
    )
  }

  const renderChart = () => {
    switch (selectedVariant) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} onClick={onDataPointClick}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis dataKey="date" className="text-xs" stroke="#888888" />
              <YAxis className="text-xs" stroke="#888888" />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend content={<CustomLegend />} />}
              
              {!hiddenLines.has('productivity') && (
                <Line
                  type="monotone"
                  dataKey="productivity"
                  name="Productivity"
                  stroke={chartConfig.colors.productivity}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              )}
              
              {showComparison && !hiddenLines.has('previousPeriod') && (
                <Line
                  type="monotone"
                  dataKey="previousPeriod"
                  name="Previous Period"
                  stroke={chartConfig.colors.average}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
              )}
              
              {showGoals && !hiddenLines.has('goal') && (
                <ReferenceLine 
                  y={80} 
                  stroke={chartConfig.colors.goal}
                  strokeDasharray="5 5"
                  label="Goal"
                />
              )}
              
              {showAverage && (
                <ReferenceLine 
                  y={stats.average} 
                  stroke={chartConfig.colors.average}
                  strokeDasharray="3 3"
                  label={`Avg: ${stats.average}%`}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} onClick={onDataPointClick}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis dataKey="date" className="text-xs" stroke="#888888" />
              <YAxis className="text-xs" stroke="#888888" />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend content={<CustomLegend />} />}
              
              <defs>
                <linearGradient id="productivityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartConfig.colors.productivity} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={chartConfig.colors.productivity} stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartConfig.colors.focusTime} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={chartConfig.colors.focusTime} stopOpacity={0.1} />
                </linearGradient>
              </defs>
              
              {!hiddenLines.has('productivity') && (
                <Area
                  type="monotone"
                  dataKey="productivity"
                  name="Productivity"
                  stroke={chartConfig.colors.productivity}
                  fillOpacity={1}
                  fill="url(#productivityGradient)"
                  strokeWidth={2}
                />
              )}
              
              {!hiddenLines.has('focusTime') && (
                <Area
                  type="monotone"
                  dataKey="focusTime"
                  name="Focus Time"
                  stroke={chartConfig.colors.focusTime}
                  fillOpacity={1}
                  fill="url(#focusGradient)"
                  strokeWidth={2}
                />
              )}
              
              {showGoals && (
                <ReferenceLine 
                  y={80} 
                  stroke={chartConfig.colors.goal}
                  strokeDasharray="5 5"
                  label="Goal"
                />
              )}
              
              {showBrush && (
                <Brush 
                  dataKey="date" 
                  height={30} 
                  stroke={chartConfig.colors.productivity}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} onClick={onDataPointClick}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis dataKey="date" className="text-xs" stroke="#888888" />
              <YAxis className="text-xs" stroke="#888888" />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend content={<CustomLegend />} />}
              
              {!hiddenLines.has('productivity') && (
                <Bar
                  dataKey="productivity"
                  name="Productivity"
                  fill={chartConfig.colors.productivity}
                  radius={[4, 4, 0, 0]}
                />
              )}
              
              {!hiddenLines.has('tasks') && (
                <Bar
                  dataKey="tasks"
                  name="Tasks"
                  fill={chartConfig.colors.tasks}
                  radius={[4, 4, 0, 0]}
                />
              )}
              
              {showAverage && (
                <ReferenceLine 
                  y={stats.average} 
                  stroke={chartConfig.colors.average}
                  strokeDasharray="3 3"
                  label={`Avg: ${stats.average}%`}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        )

      case 'composed':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={data} onClick={onDataPointClick}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis dataKey="date" className="text-xs" stroke="#888888" />
              <YAxis yAxisId="left" className="text-xs" stroke="#888888" />
              <YAxis yAxisId="right" orientation="right" className="text-xs" stroke="#888888" />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend content={<CustomLegend />} />}
              
              {!hiddenLines.has('productivity') && (
                <Bar
                  yAxisId="left"
                  dataKey="productivity"
                  name="Productivity"
                  fill={chartConfig.colors.productivity}
                  radius={[4, 4, 0, 0]}
                />
              )}
              
              {!hiddenLines.has('focusTime') && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="focusTime"
                  name="Focus Time"
                  stroke={chartConfig.colors.focusTime}
                  strokeWidth={2}
                />
              )}
              
              {!hiddenLines.has('tasks') && (
                <Scatter
                  yAxisId="left"
                  dataKey="tasks"
                  name="Tasks"
                  fill={chartConfig.colors.tasks}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )

      case 'radial':
        const radialData = [
          { name: 'Productivity', value: stats.average, fill: chartConfig.colors.productivity },
          { name: 'Focus', value: 75, fill: chartConfig.colors.focusTime },
          { name: 'Tasks', value: 85, fill: chartConfig.colors.tasks },
          { name: 'Efficiency', value: 70, fill: chartConfig.colors.breakTime },
        ]

        return (
          <ResponsiveContainer width="100%" height={height}>
            <RadialBarChart cx="50%" cy="50%" innerRadius="10%" outerRadius="90%" data={radialData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="name" className="text-xs" />
              <PolarRadiusAxis angle={90} domain={[0, 100]} />
              <RadialBar dataKey="value" cornerRadius={10} fill="#8884d8" />
              {showLegend && <Legend />}
              <Tooltip />
            </RadialBarChart>
          </ResponsiveContainer>
        )

      case 'pie':
        const pieData = [
          { name: 'Productive', value: 65, fill: chartConfig.colors.productivity },
          { name: 'Focus', value: 20, fill: chartConfig.colors.focusTime },
          { name: 'Break', value: 10, fill: chartConfig.colors.breakTime },
          { name: 'Idle', value: 5, fill: chartConfig.colors.average },
        ]

        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              {showLegend && <Legend />}
            </PieChart>
          </ResponsiveContainer>
        )

      default:
        return null
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Productivity Analysis</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Track your productivity trends and patterns
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Time range selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Calendar className="mr-2 h-4 w-4" />
                  {timeRange === 'week' ? 'Week' : timeRange === 'month' ? 'Month' : timeRange === 'quarter' ? 'Quarter' : 'Year'}
                  <ChevronDown className="ml-2 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTimeRange('week')}>
                  Last Week
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeRange('month')}>
                  Last Month
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeRange('quarter')}>
                  Last Quarter
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeRange('year')}>
                  Last Year
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Chart type selector */}
            <div className="flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
              <SimpleTooltip content="Area chart">
                <button
                  onClick={() => setSelectedVariant('area')}
                  className={cn(
                    'rounded p-1 transition-colors',
                    selectedVariant === 'area'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                  )}
                >
                  <BarChart3 className="h-4 w-4" />
                </button>
              </SimpleTooltip>
              <SimpleTooltip content="Line chart">
                <button
                  onClick={() => setSelectedVariant('line')}
                  className={cn(
                    'rounded p-1 transition-colors',
                    selectedVariant === 'line'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                  )}
                >
                  <LineChartIcon className="h-4 w-4" />
                </button>
              </SimpleTooltip>
              <SimpleTooltip content="Bar chart">
                <button
                  onClick={() => setSelectedVariant('bar')}
                  className={cn(
                    'rounded p-1 transition-colors',
                    selectedVariant === 'bar'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                  )}
                >
                  <BarChart3 className="h-4 w-4 rotate-90" />
                </button>
              </SimpleTooltip>
              <SimpleTooltip content="Pie chart">
                <button
                  onClick={() => setSelectedVariant('pie')}
                  className={cn(
                    'rounded p-1 transition-colors',
                    selectedVariant === 'pie'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                  )}
                >
                  <PieChartIcon className="h-4 w-4" />
                </button>
              </SimpleTooltip>
            </div>

            {/* Export button */}
            {onExport && (
              <SimpleTooltip content="Export chart">
                <Button variant="outline" size="sm" onClick={onExport}>
                  <Download className="h-4 w-4" />
                </Button>
              </SimpleTooltip>
            )}
          </div>
        </div>

        {/* Statistics summary */}
        <div className="mt-4 grid grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Average</p>
            <p className="text-xl font-bold">{stats.average}%</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Peak</p>
            <p className="text-xl font-bold">{stats.max}%</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Trend</p>
            <div className={cn('flex items-center gap-1', stats.trend >= 0 ? 'text-green-600' : 'text-red-600')}>
              {stats.trend >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              <span className="text-xl font-bold">{Math.abs(stats.trend)}%</span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Tasks</p>
            <p className="text-xl font-bold">{stats.totalTasks}</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {renderChart()}
        
        {/* Insights */}
        {showTrend && (
          <div className="mt-4 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-500 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">Productivity Insights</p>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {stats.trend > 0 
                    ? `Your productivity has increased by ${stats.trend}% compared to the beginning of this period. Keep up the great work!`
                    : stats.trend < 0
                    ? `Your productivity has decreased by ${Math.abs(stats.trend)}%. Consider taking regular breaks and focusing on high-priority tasks.`
                    : 'Your productivity has remained stable. Try setting challenging goals to push yourself further.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}