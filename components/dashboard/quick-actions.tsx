import React, { useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import {
  Play,
  Square,
  Camera,
  Plus,
  Target,
  Coffee,
  Brain,
  FileText,
  Download,
  Settings,
  Zap,
  Clock,
  Calendar,
  CheckCircle,
  Flag,
  Timer,
  Pause,
  RotateCcw,
  TrendingUp,
  Users,
  Bell,
  Sparkles,
  ChevronRight,
  Loader2,
  MoreVertical,
  Edit,
  Trash,
  Share,
  Star,
} from 'lucide-react'

interface QuickAction {
  id: string
  label: string
  icon: React.ReactNode
  color?: string
  description?: string
  shortcut?: string
  onClick: () => void | Promise<void>
  disabled?: boolean
  loading?: boolean
  badge?: string | number
  category?: 'session' | 'task' | 'productivity' | 'other'
}

interface QuickActionsProps {
  actions?: QuickAction[]
  layout?: 'grid' | 'list' | 'compact'
  showCategories?: boolean
  maxActions?: number
  className?: string
  onCustomAction?: () => void
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  actions: propActions,
  layout = 'grid',
  showCategories = false,
  maxActions = 8,
  className,
  onCustomAction,
}) => {
  const [loadingActions, setLoadingActions] = useState<Set<string>>(new Set())
  const [showTaskDialog, setShowTaskDialog] = useState(false)
  const [showBreakDialog, setShowBreakDialog] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [breakDuration, setBreakDuration] = useState('15')

  // Default actions if none provided
  const defaultActions: QuickAction[] = [
    {
      id: 'start-session',
      label: 'Start Session',
      icon: <Play className="h-5 w-5" />,
      color: 'from-green-500 to-emerald-600',
      description: 'Begin tracking your work',
      shortcut: 'Ctrl+S',
      category: 'session',
      onClick: async () => {
        await handleAction('start-session', async () => {
          // Simulate API call
          await new Promise(resolve => setTimeout(resolve, 1000))
          toast.success('Session started', 'Your productivity tracking has begun')
        })
      },
    },
    {
      id: 'capture-screenshot',
      label: 'Screenshot',
      icon: <Camera className="h-5 w-5" />,
      color: 'from-blue-500 to-cyan-600',
      description: 'Capture current screen',
      shortcut: 'Ctrl+P',
      category: 'session',
      onClick: async () => {
        await handleAction('capture-screenshot', async () => {
          await new Promise(resolve => setTimeout(resolve, 500))
          toast.success('Screenshot captured', 'Saved to your timeline')
        })
      },
    },
    {
      id: 'add-task',
      label: 'Add Task',
      icon: <Plus className="h-5 w-5" />,
      color: 'from-purple-500 to-pink-600',
      description: 'Create a new task',
      shortcut: 'Ctrl+T',
      category: 'task',
      onClick: () => setShowTaskDialog(true),
    },
    {
      id: 'take-break',
      label: 'Take Break',
      icon: <Coffee className="h-5 w-5" />,
      color: 'from-amber-500 to-orange-600',
      description: 'Start a break timer',
      shortcut: 'Ctrl+B',
      category: 'productivity',
      onClick: () => setShowBreakDialog(true),
    },
    {
      id: 'focus-mode',
      label: 'Focus Mode',
      icon: <Brain className="h-5 w-5" />,
      color: 'from-indigo-500 to-purple-600',
      description: 'Enter deep work mode',
      shortcut: 'Ctrl+F',
      category: 'productivity',
      onClick: async () => {
        await handleAction('focus-mode', async () => {
          await new Promise(resolve => setTimeout(resolve, 500))
          toast.success('Focus mode activated', 'Distractions minimized')
        })
      },
    },
    {
      id: 'generate-report',
      label: 'Quick Report',
      icon: <FileText className="h-5 w-5" />,
      color: 'from-teal-500 to-green-600',
      description: 'Generate daily summary',
      shortcut: 'Ctrl+R',
      category: 'other',
      onClick: async () => {
        await handleAction('generate-report', async () => {
          await new Promise(resolve => setTimeout(resolve, 2000))
          toast.success('Report generated', 'View in reports section')
        })
      },
    },
    {
      id: 'set-goal',
      label: 'Set Goal',
      icon: <Target className="h-5 w-5" />,
      color: 'from-red-500 to-pink-600',
      description: 'Define today\'s target',
      shortcut: 'Ctrl+G',
      category: 'productivity',
      badge: '3',
      onClick: async () => {
        await handleAction('set-goal', async () => {
          await new Promise(resolve => setTimeout(resolve, 500))
          toast.success('Goal set', 'You\'re on track!')
        })
      },
    },
    {
      id: 'ai-insights',
      label: 'AI Insights',
      icon: <Sparkles className="h-5 w-5" />,
      color: 'from-violet-500 to-purple-600',
      description: 'Get AI suggestions',
      category: 'other',
      badge: 'New',
      onClick: async () => {
        await handleAction('ai-insights', async () => {
          await new Promise(resolve => setTimeout(resolve, 1500))
          toast.info('AI Analysis', 'Your productivity peak is between 2-4 PM')
        })
      },
    },
  ]

  const actions = propActions || defaultActions

  // Handle action execution
  const handleAction = async (actionId: string, callback: () => Promise<void>) => {
    setLoadingActions(prev => new Set(prev).add(actionId))
    try {
      await callback()
    } catch (error) {
      toast.error('Action failed', 'Please try again')
    } finally {
      setLoadingActions(prev => {
        const next = new Set(prev)
        next.delete(actionId)
        return next
      })
    }
  }

  // Group actions by category
  const groupedActions = showCategories
    ? actions.reduce((acc, action) => {
        const category = action.category || 'other'
        if (!acc[category]) acc[category] = []
        acc[category].push(action)
        return acc
      }, {} as Record<string, QuickAction[]>)
    : { all: actions }

  const categoryLabels = {
    session: 'Session Control',
    task: 'Task Management',
    productivity: 'Productivity Tools',
    other: 'Other Actions',
    all: 'Quick Actions',
  }

  const categoryIcons = {
    session: <Play className="h-4 w-4" />,
    task: <CheckCircle className="h-4 w-4" />,
    productivity: <TrendingUp className="h-4 w-4" />,
    other: <Zap className="h-4 w-4" />,
    all: <Zap className="h-4 w-4" />,
  }

  // Handle task creation
  const handleCreateTask = async () => {
    if (!taskTitle.trim()) {
      toast.error('Title required', 'Please enter a task title')
      return
    }

    await handleAction('create-task', async () => {
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('Task created', taskTitle)
      setShowTaskDialog(false)
      setTaskTitle('')
      setTaskDescription('')
    })
  }

  // Handle break start
  const handleStartBreak = async () => {
    const duration = parseInt(breakDuration)
    if (isNaN(duration) || duration < 1) {
      toast.error('Invalid duration', 'Please enter a valid number')
      return
    }

    await handleAction('start-break', async () => {
      await new Promise(resolve => setTimeout(resolve, 500))
      toast.success(`Break started`, `Timer set for ${duration} minutes`)
      setShowBreakDialog(false)
      setBreakDuration('15')
    })
  }

  const renderAction = (action: QuickAction) => {
    const isLoading = loadingActions.has(action.id)

    if (layout === 'list') {
      return (
        <button
          key={action.id}
          onClick={action.onClick}
          disabled={action.disabled || isLoading}
          className={cn(
            'flex items-center justify-between w-full rounded-lg border border-gray-200 bg-white p-3 transition-all hover:shadow-md hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-800 dark:bg-gray-900',
            'group'
          )}
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br text-white',
              action.color || 'from-gray-500 to-gray-600'
            )}>
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : action.icon}
            </div>
            <div className="text-left">
              <p className="font-medium text-sm">{action.label}</p>
              {action.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {action.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {action.badge && (
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                {action.badge}
              </span>
            )}
            {action.shortcut && (
              <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-100 px-2 py-1 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                {action.shortcut}
              </kbd>
            )}
            <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
          </div>
        </button>
      )
    }

    if (layout === 'compact') {
      return (
        <SimpleTooltip key={action.id} content={action.description || action.label}>
          <button
            onClick={action.onClick}
            disabled={action.disabled || isLoading}
            className={cn(
              'relative flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br text-white transition-all hover:shadow-lg hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed',
              action.color || 'from-gray-500 to-gray-600'
            )}
          >
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : action.icon}
            {action.badge && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {typeof action.badge === 'number' && action.badge > 9 ? '9+' : action.badge}
              </span>
            )}
          </button>
        </SimpleTooltip>
      )
    }

    // Default grid layout
    return (
      <button
        key={action.id}
        onClick={action.onClick}
        disabled={action.disabled || isLoading}
        className={cn(
          'relative group flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-4 transition-all hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-800 dark:bg-gray-900'
        )}
      >
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br text-white transition-transform group-hover:scale-110',
          action.color || 'from-gray-500 to-gray-600'
        )}>
          {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : action.icon}
        </div>
        <p className="text-sm font-medium">{action.label}</p>
        {action.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            {action.description}
          </p>
        )}
        {action.badge && (
          <span className="absolute top-2 right-2 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
            {action.badge}
          </span>
        )}
        {action.shortcut && (
          <kbd className="absolute bottom-2 right-2 hidden sm:inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
            {action.shortcut}
          </kbd>
        )}
      </button>
    )
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
            {onCustomAction && (
              <Button variant="outline" size="sm" onClick={onCustomAction}>
                <Settings className="mr-1 h-3 w-3" />
                Customize
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {Object.entries(groupedActions).map(([category, categoryActions]) => (
              <div key={category}>
                {showCategories && (
                  <div className="mb-3 flex items-center gap-2">
                    {categoryIcons[category as keyof typeof categoryIcons]}
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {categoryLabels[category as keyof typeof categoryLabels]}
                    </h3>
                  </div>
                )}

                <div className={cn(
                  layout === 'grid' && 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3',
                  layout === 'list' && 'space-y-2',
                  layout === 'compact' && 'flex flex-wrap gap-2'
                )}>
                  {categoryActions.slice(0, maxActions).map(renderAction)}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create Task Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Task</DialogTitle>
            <DialogDescription>
              Add a new task to your list. You can set priority and deadline later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              label="Task Title"
              placeholder="Enter task title..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
            <Textarea
              label="Description (Optional)"
              placeholder="Add task details..."
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTaskDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateTask}
              loading={loadingActions.has('create-task')}
            >
              Create Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start Break Dialog */}
      <Dialog open={showBreakDialog} onOpenChange={setShowBreakDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Take a Break</DialogTitle>
            <DialogDescription>
              How long would you like your break to be? We'll remind you when it's time to get back to work.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {['5', '10', '15', '30'].map((duration) => (
                <Button
                  key={duration}
                  variant={breakDuration === duration ? 'default' : 'outline'}
                  onClick={() => setBreakDuration(duration)}
                >
                  {duration} min
                </Button>
              ))}
            </div>
            <Input
              label="Custom Duration (minutes)"
              type="number"
              placeholder="Enter duration..."
              value={breakDuration}
              onChange={(e) => setBreakDuration(e.target.value)}
              min="1"
              max="60"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBreakDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleStartBreak}
              loading={loadingActions.has('start-break')}
            >
              Start Break
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}