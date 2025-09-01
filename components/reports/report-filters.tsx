import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { toast } from '@/components/ui/toast'
import {
  Calendar as CalendarIcon,
  Clock,
  Filter,
  Download,
  RefreshCw,
  Settings,
  ChevronDown,
  Check,
  X,
  Search,
  SlidersHorizontal,
  BarChart3,
  TrendingUp,
  Users,
  Briefcase,
  Tag,
  Target,
  Activity,
  Brain,
  Coffee,
  FileText,
  Save,
  Share2,
  Trash2,
  Plus,
  Minus,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  CalendarRange,
} from 'lucide-react'
import {
  format,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subDays,
  subWeeks,
  subMonths,
  isAfter,
  isBefore,
  isWithinInterval,
} from 'date-fns'

interface ReportFiltersProps {
  onFiltersChange?: (filters: FilterState) => void
  onExport?: (format: 'pdf' | 'csv' | 'json') => void
  onRefresh?: () => void
  showDateRange?: boolean
  showMetrics?: boolean
  showGroupBy?: boolean
  showTags?: boolean
  showAdvanced?: boolean
  defaultFilters?: Partial<FilterState>
  savedFilters?: SavedFilter[]
  className?: string
}

interface FilterState {
  dateRange: {
    start: Date
    end: Date
    preset?: string
  }
  metrics: string[]
  groupBy: string
  tags: string[]
  minProductivity?: number
  maxProductivity?: number
  sessionTypes: string[]
  applications: string[]
  sortBy: string
  sortOrder: 'asc' | 'desc'
}

interface SavedFilter {
  id: string
  name: string
  filters: FilterState
  createdAt: string
}

const DATE_PRESETS = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'Last 7 days', value: 'last7days' },
  { label: 'Last 30 days', value: 'last30days' },
  { label: 'This week', value: 'thisweek' },
  { label: 'Last week', value: 'lastweek' },
  { label: 'This month', value: 'thismonth' },
  { label: 'Last month', value: 'lastmonth' },
  { label: 'This year', value: 'thisyear' },
  { label: 'Custom', value: 'custom' },
]

const METRIC_OPTIONS = [
  { label: 'Productivity', value: 'productivity', icon: <Activity className="h-4 w-4" /> },
  { label: 'Focus Time', value: 'focusTime', icon: <Brain className="h-4 w-4" /> },
  { label: 'Break Time', value: 'breakTime', icon: <Coffee className="h-4 w-4" /> },
  { label: 'Tasks Completed', value: 'tasksCompleted', icon: <Check className="h-4 w-4" /> },
  { label: 'Screenshots', value: 'screenshots', icon: <CalendarIcon className="h-4 w-4" /> },
  { label: 'Sessions', value: 'sessions', icon: <Clock className="h-4 w-4" /> },
  { label: 'Active Time', value: 'activeTime', icon: <TrendingUp className="h-4 w-4" /> },
  { label: 'Idle Time', value: 'idleTime', icon: <Minus className="h-4 w-4" /> },
]

const GROUP_BY_OPTIONS = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'Application', value: 'application' },
  { label: 'Project', value: 'project' },
  { label: 'Tag', value: 'tag' },
  { label: 'Session Type', value: 'sessionType' },
]

const SORT_OPTIONS = [
  { label: 'Date', value: 'date' },
  { label: 'Productivity', value: 'productivity' },
  { label: 'Duration', value: 'duration' },
  { label: 'Tasks', value: 'tasks' },
  { label: 'Focus Time', value: 'focusTime' },
]

export const ReportFilters: React.FC<ReportFiltersProps> = ({
  onFiltersChange,
  onExport,
  onRefresh,
  showDateRange = true,
  showMetrics = true,
  showGroupBy = true,
  showTags = true,
  showAdvanced = false,
  defaultFilters,
  savedFilters: propSavedFilters = [],
  className,
}) => {
  const [filters, setFilters] = useState<FilterState>({
    dateRange: {
      start: defaultFilters?.dateRange?.start || startOfWeek(new Date()),
      end: defaultFilters?.dateRange?.end || endOfWeek(new Date()),
      preset: defaultFilters?.dateRange?.preset || 'thisweek',
    },
    metrics: defaultFilters?.metrics || ['productivity', 'focusTime', 'tasksCompleted'],
    groupBy: defaultFilters?.groupBy || 'day',
    tags: defaultFilters?.tags || [],
    minProductivity: defaultFilters?.minProductivity,
    maxProductivity: defaultFilters?.maxProductivity,
    sessionTypes: defaultFilters?.sessionTypes || [],
    applications: defaultFilters?.applications || [],
    sortBy: defaultFilters?.sortBy || 'date',
    sortOrder: defaultFilters?.sortOrder || 'desc',
  })

  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(propSavedFilters)
  const [filterName, setFilterName] = useState('')
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  // Available options (would normally come from API)
  const [availableTags] = useState(['work', 'personal', 'meeting', 'research', 'coding', 'design'])
  const [availableApplications] = useState(['VS Code', 'Chrome', 'Slack', 'Figma', 'Terminal', 'Zoom'])
  const [availableSessionTypes] = useState(['focused', 'regular', 'break', 'meeting'])

  // Update parent when filters change
  useEffect(() => {
    onFiltersChange?.(filters)
  }, [filters])

  // Handle date preset selection
  const handleDatePreset = (preset: string) => {
    const now = new Date()
    let start: Date, end: Date

    switch (preset) {
      case 'today':
        start = startOfDay(now)
        end = endOfDay(now)
        break
      case 'yesterday':
        start = startOfDay(subDays(now, 1))
        end = endOfDay(subDays(now, 1))
        break
      case 'last7days':
        start = startOfDay(subDays(now, 6))
        end = endOfDay(now)
        break
      case 'last30days':
        start = startOfDay(subDays(now, 29))
        end = endOfDay(now)
        break
      case 'thisweek':
        start = startOfWeek(now)
        end = endOfWeek(now)
        break
      case 'lastweek':
        start = startOfWeek(subWeeks(now, 1))
        end = endOfWeek(subWeeks(now, 1))
        break
      case 'thismonth':
        start = startOfMonth(now)
        end = endOfMonth(now)
        break
      case 'lastmonth':
        start = startOfMonth(subMonths(now, 1))
        end = endOfMonth(subMonths(now, 1))
        break
      case 'thisyear':
        start = startOfYear(now)
        end = endOfYear(now)
        break
      default:
        return
    }

    setFilters(prev => ({
      ...prev,
      dateRange: { start, end, preset },
    }))
  }

  // Toggle metric selection
  const toggleMetric = (metric: string) => {
    setFilters(prev => ({
      ...prev,
      metrics: prev.metrics.includes(metric)
        ? prev.metrics.filter(m => m !== metric)
        : [...prev.metrics, metric],
    }))
  }

  // Toggle tag selection
  const toggleTag = (tag: string) => {
    setFilters(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag],
    }))
  }

  // Toggle application selection
  const toggleApplication = (app: string) => {
    setFilters(prev => ({
      ...prev,
      applications: prev.applications.includes(app)
        ? prev.applications.filter(a => a !== app)
        : [...prev.applications, app],
    }))
  }

  // Toggle session type selection
  const toggleSessionType = (type: string) => {
    setFilters(prev => ({
      ...prev,
      sessionTypes: prev.sessionTypes.includes(type)
        ? prev.sessionTypes.filter(t => t !== type)
        : [...prev.sessionTypes, type],
    }))
  }

  // Save current filters
  const saveFilters = () => {
    if (!filterName.trim()) {
      toast.error('Please enter a filter name')
      return
    }

    const newFilter: SavedFilter = {
      id: `filter-${Date.now()}`,
      name: filterName,
      filters: { ...filters },
      createdAt: new Date().toISOString(),
    }

    setSavedFilters(prev => [...prev, newFilter])
    setFilterName('')
    setShowSaveDialog(false)
    toast.success('Filters saved successfully')
  }

  // Load saved filter
  const loadFilter = (savedFilter: SavedFilter) => {
    setFilters(savedFilter.filters)
    toast.success(`Loaded filter: ${savedFilter.name}`)
  }

  // Delete saved filter
  const deleteFilter = (filterId: string) => {
    setSavedFilters(prev => prev.filter(f => f.id !== filterId))
    toast.success('Filter deleted')
  }

  // Reset filters
  const resetFilters = () => {
    setFilters({
      dateRange: {
        start: startOfWeek(new Date()),
        end: endOfWeek(new Date()),
        preset: 'thisweek',
      },
      metrics: ['productivity', 'focusTime', 'tasksCompleted'],
      groupBy: 'day',
      tags: [],
      minProductivity: undefined,
      maxProductivity: undefined,
      sessionTypes: [],
      applications: [],
      sortBy: 'date',
      sortOrder: 'desc',
    })
    toast.success('Filters reset')
  }

  // Export report
  const handleExport = (format: 'pdf' | 'csv' | 'json') => {
    onExport?.(format)
    toast.success(`Exporting report as ${format.toUpperCase()}`)
  }

  return (
    <Card className={cn('', className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Report Filters</CardTitle>
          <div className="flex items-center gap-2">
            {/* Saved filters */}
            {savedFilters.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Save className="mr-2 h-4 w-4" />
                    Saved Filters
                    <ChevronDown className="ml-2 h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Saved Filters</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {savedFilters.map(filter => (
                    <DropdownMenuItem
                      key={filter.id}
                      className="flex items-center justify-between"
                    >
                      <button
                        onClick={() => loadFilter(filter)}
                        className="flex-1 text-left"
                      >
                        {filter.name}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteFilter(filter.id)
                        }}
                        className="ml-2 text-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Export options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                  <ChevronDown className="ml-2 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport('pdf')}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('csv')}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('json')}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as JSON
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Refresh button */}
            {onRefresh && (
              <SimpleTooltip content="Refresh data">
                <Button variant="outline" size="sm" onClick={onRefresh}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </SimpleTooltip>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Date Range */}
        {showDateRange && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Date Range</label>
            <div className="flex flex-wrap gap-2">
              {DATE_PRESETS.map(preset => (
                <Button
                  key={preset.value}
                  variant={filters.dateRange.preset === preset.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleDatePreset(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            
            {filters.dateRange.preset === 'custom' && (
              <div className="flex items-center gap-2 mt-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(filters.dateRange.start, 'MMM d, yyyy')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={filters.dateRange.start}
                      onSelect={(date) => date && setFilters(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, start: date },
                      }))}
                    />
                  </PopoverContent>
                </Popover>
                
                <span className="text-sm text-gray-500">to</span>
                
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(filters.dateRange.end, 'MMM d, yyyy')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={filters.dateRange.end}
                      onSelect={(date) => date && setFilters(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, end: date },
                      }))}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </div>
        )}

        {/* Metrics */}
        {showMetrics && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Metrics</label>
            <div className="flex flex-wrap gap-2">
              {METRIC_OPTIONS.map(metric => (
                <button
                  key={metric.value}
                  onClick={() => toggleMetric(metric.value)}
                  className={cn(
                    'flex items-center gap-1 px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                    filters.metrics.includes(metric.value)
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                  )}
                >
                  {metric.icon}
                  {metric.label}
                  {filters.metrics.includes(metric.value) && (
                    <Check className="h-3 w-3 ml-1" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Group By */}
        {showGroupBy && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Group By</label>
            <div className="flex flex-wrap gap-2">
              {GROUP_BY_OPTIONS.map(option => (
                <Button
                  key={option.value}
                  variant={filters.groupBy === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, groupBy: option.value }))}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {showTags && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Tags</label>
            <div className="flex flex-wrap gap-2">
              {availableTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={cn(
                    'px-3 py-1 rounded-full text-sm font-medium transition-colors',
                    filters.tags.includes(tag)
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                  )}
                >
                  <Tag className="inline h-3 w-3 mr-1" />
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="space-y-2">
            <button
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              className="flex items-center gap-2 text-sm font-medium hover:text-purple-600 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Advanced Filters
              {isAdvancedOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
            
            {isAdvancedOpen && (
              <div className="space-y-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                {/* Productivity Range */}
                <div className="space-y-2">
                  <label className="text-xs font-medium">Productivity Range</label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={filters.minProductivity || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        minProductivity: e.target.value ? parseInt(e.target.value) : undefined,
                      }))}
                      className="w-20"
                      min="0"
                      max="100"
                    />
                    <span className="text-sm text-gray-500">to</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={filters.maxProductivity || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        maxProductivity: e.target.value ? parseInt(e.target.value) : undefined,
                      }))}
                      className="w-20"
                      min="0"
                      max="100"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </div>

                {/* Applications */}
                <div className="space-y-2">
                  <label className="text-xs font-medium">Applications</label>
                  <div className="flex flex-wrap gap-1">
                    {availableApplications.map(app => (
                      <button
                        key={app}
                        onClick={() => toggleApplication(app)}
                        className={cn(
                          'px-2 py-1 rounded text-xs font-medium transition-colors',
                          filters.applications.includes(app)
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                        )}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Session Types */}
                <div className="space-y-2">
                  <label className="text-xs font-medium">Session Types</label>
                  <div className="flex flex-wrap gap-1">
                    {availableSessionTypes.map(type => (
                      <button
                        key={type}
                        onClick={() => toggleSessionType(type)}
                        className={cn(
                          'px-2 py-1 rounded text-xs font-medium transition-colors capitalize',
                          filters.sessionTypes.includes(type)
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                        )}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sort Options */}
                <div className="space-y-2">
                  <label className="text-xs font-medium">Sort By</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={filters.sortBy}
                      onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                      className="flex-1 px-3 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                    >
                      {SORT_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFilters(prev => ({
                        ...prev,
                        sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc',
                      }))}
                    >
                      {filters.sortOrder === 'asc' ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSaveDialog(true)}
            >
              <Save className="mr-2 h-4 w-4" />
              Save Filters
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
          
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {filters.metrics.length} metrics • {filters.tags.length} tags
          </div>
        </div>

        {/* Save Filter Dialog */}
        {showSaveDialog && (
          <div className="p-3 rounded-lg border border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-900/20">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Enter filter name..."
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                className="flex-1"
              />
              <Button onClick={saveFilters} size="sm">
                Save
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowSaveDialog(false)
                  setFilterName('')
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}