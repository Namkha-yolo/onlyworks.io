import React, { useState, useEffect } from 'react'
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from 'date-fns'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  Activity,
  Target,
  Zap,
} from 'lucide-react'

interface ProductivityData {
  date: string
  productivity: number
  focusTime: number
  breakTime: number
  tasks: number
  sessions: number
}

interface ProductivityChartProps {
  data?: ProductivityData[]
  loading?: boolean
  period?: 'daily' | 'weekly' | 'monthly'
  chartType?: 'line' | 'area' | 'bar' | 'radar'
  height?: number
  showLegend?: boolean
  showGrid?: boolean
  className?: string
}

export const ProductivityChart: React.FC<ProductivityChartProps> = ({
  data: propData,
  loading = false,
  period = 'weekly',
  chartType = 'area',
  height = 300,
  showLegend = true,
  showGrid = true,
  className,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState(period)
  const [selectedChart, setSelectedChart] = useState(chartType)
  const [data, setData] = useState<ProductivityData[]>([])

  // Generate sample data if none provided
  useEffect(() => {
    if (!propData) {
      const generateData = () => {
        const days = selectedPeriod === 'daily' ? 24 : selectedPeriod === 'weekly' ? 7 : 30
        const now = new Date()
        
        return Array.from({ length: days }, (_, i) => {
          const date = subDays(now, days - i - 1)
          return {
            date: selectedPeriod === 'daily' 
              ? format(date, 'HH:mm')
              : selectedPeriod === 'weekly'
              ? format(date, 'EEE')
              : format(date, 'MMM dd'),
            productivity: Math.floor(Math.random() * 30) + 70,
            focusTime: Math.floor(Math.random() * 4) + 4,
            breakTime: Math.random() * 2 + 0.5,
            tasks: Math.floor(Math.random() * 10) + 5,
            sessions: Math.floor(Math.random() * 5) + 3,
          }
        })
      }
      setData(generateData())
    } else {
      setData(propData)
    }
  }, [propData, selectedPeriod])

  // Calculate statistics
  const avgProductivity = data.reduce((acc, d) => acc + d.productivity, 0) / data.length || 0
  const totalFocusTime = data.reduce((acc, d) => acc + d.focusTime, 0)
  const totalTasks = data.reduce((acc, d) => acc + d.tasks, 0)
  const trend = data.length > 1 
    ? ((data[data.length - 1].productivity - data[0].productivity) / data[0].productivity) * 100
    : 0

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-white p-3 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm font-medium">{label}</p>
          <div className="mt-2 space-y-1">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-4 text-xs">
                <span className="flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}:
                </span>
                <span className="font-medium">
                  {entry.name === 'Productivity' ? `${entry.value}%` : entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return null
  }

  // Colors for charts
  const colors = {
    productivity: '#8b5cf6',
    focusTime: '#3b82f6',
    breakTime: '#10b981',
    tasks: '#f59e0b',
    sessions: '#ef4444',
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  const renderChart = () => {
    switch (selectedChart) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis 
                dataKey="date" 
                className="text-xs"
                stroke="#888888"
              />
              <YAxis 
                className="text-xs"
                stroke="#888888"
              />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend />}
              <Line
                type="monotone"
                dataKey="productivity"
                name="Productivity"
                stroke={colors.productivity}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="focusTime"
                name="Focus Time"
                stroke={colors.focusTime}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis 
                dataKey="date" 
                className="text-xs"
                stroke="#888888"
              />
              <YAxis 
                className="text-xs"
                stroke="#888888"
              />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend />}
              <defs>
                <linearGradient id="productivityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.productivity} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={colors.productivity} stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.focusTime} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={colors.focusTime} stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="productivity"
                name="Productivity"
                stroke={colors.productivity}
                fillOpacity={1}
                fill="url(#productivityGradient)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="focusTime"
                name="Focus Time"
                stroke={colors.focusTime}
                fillOpacity={1}
                fill="url(#focusGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />}
              <XAxis 
                dataKey="date" 
                className="text-xs"
                stroke="#888888"
              />
              <YAxis 
                className="text-xs"
                stroke="#888888"
              />
              <Tooltip content={<CustomTooltip />} />
              {showLegend && <Legend />}
              <Bar
                dataKey="productivity"
                name="Productivity"
                fill={colors.productivity}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="tasks"
                name="Tasks"
                fill={colors.tasks}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'radar':
        const radarData = [
          { metric: 'Productivity', value: avgProductivity },
          { metric: 'Focus', value: (totalFocusTime / data.length) * 10 },
          { metric: 'Tasks', value: (totalTasks / data.length) * 10 },
          { metric: 'Consistency', value: 85 },
          { metric: 'Efficiency', value: 78 },
        ]

        return (
          <ResponsiveContainer width="100%" height={height}>
            <RadarChart data={radarData}>
              <PolarGrid className="stroke-gray-200 dark:stroke-gray-700" />
              <PolarAngleAxis 
                dataKey="metric" 
                className="text-xs"
                stroke="#888888"
              />
              <PolarRadiusAxis 
                angle={90} 
                domain={[0, 100]} 
                className="text-xs"
                stroke="#888888"
              />
              <Radar
                name="Current"
                dataKey="value"
                stroke={colors.productivity}
                fill={colors.productivity}
                fillOpacity={0.6}
              />
            </RadarChart>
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
            <CardTitle className="text-lg font-semibold">Productivity Overview</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Track your productivity trends and patterns
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Period Selector */}
            <div className="flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setSelectedPeriod(p)}
                  className={cn(
                    'rounded px-3 py-1 text-xs font-medium transition-colors',
                    selectedPeriod === p
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                  )}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>

            {/* Chart Type Selector */}
            <div className="flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
              {(['area', 'line', 'bar', 'radar'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedChart(type)}
                  className={cn(
                    'rounded p-1 transition-colors',
                    selectedChart === type
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                  )}
                  title={type.charAt(0).toUpperCase() + type.slice(1)}
                >
                  <BarChart3 className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="mt-4 grid grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Avg Productivity</p>
            <p className="text-xl font-bold">{avgProductivity.toFixed(0)}%</p>
            <div className={cn('flex items-center gap-1 text-xs', trend >= 0 ? 'text-green-600' : 'text-red-600')}>
              {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(trend).toFixed(1)}%
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Focus</p>
            <p className="text-xl font-bold">{totalFocusTime.toFixed(0)}h</p>
            <p className="text-xs text-gray-500">This period</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Tasks Done</p>
            <p className="text-xl font-bold">{totalTasks}</p>
            <p className="text-xs text-gray-500">Completed</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Streak</p>
            <p className="text-xl font-bold">7</p>
            <p className="text-xs text-green-600">Days</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {renderChart()}
      </CardContent>
    </Card>
  )
}