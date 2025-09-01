import React, { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SimpleTooltip, KeyboardTooltip } from '@/components/ui/tooltip'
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown'
import { toast } from '@/components/ui/toast'
import {
  Play,
  Pause,
  Square,
  Circle,
  Camera,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Monitor,
  Settings,
  MoreVertical,
  Clock,
  Calendar,
  Target,
  Coffee,
  Brain,
  Zap,
  ChevronUp,
  ChevronDown,
  Minimize2,
  Maximize2,
  X,
  AlertCircle,
  CheckCircle,
  Loader2,
  SkipForward,
  RotateCcw,
  Save,
  Upload,
  Trash2,
  Flag,
  Timer,
  Activity,
} from 'lucide-react'

interface RecordingControlsProps {
  sessionId?: string
  isRecording: boolean
  isPaused?: boolean
  duration?: number
  onStart: () => void | Promise<void>
  onStop: () => void | Promise<void>
  onPause?: () => void | Promise<void>
  onResume?: () => void | Promise<void>
  onScreenshot?: () => void | Promise<void>
  onBreak?: () => void | Promise<void>
  onTaskComplete?: () => void | Promise<void>
  variant?: 'default' | 'compact' | 'floating' | 'minimal'
  position?: 'top' | 'bottom' | 'center'
  showStats?: boolean
  showQuickActions?: boolean
  className?: string
}

interface RecordingStats {
  productivity: number
  focusTime: number
  breakTime: number
  screenshots: number
  tasks: number
}

export const RecordingControls: React.FC<RecordingControlsProps> = ({
  sessionId,
  isRecording,
  isPaused = false,
  duration = 0,
  onStart,
  onStop,
  onPause,
  onResume,
  onScreenshot,
  onBreak,
  onTaskComplete,
  variant = 'default',
  position = 'bottom',
  showStats = true,
  showQuickActions = true,
  className,
}) => {
  const [isMinimized, setIsMinimized] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showEndDialog, setShowEndDialog] = useState(false)
  const [micEnabled, setMicEnabled] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [stats, setStats] = useState<RecordingStats>({
    productivity: 85,
    focusTime: 0,
    breakTime: 0,
    screenshots: 0,
    tasks: 0,
  })

  // Update focus time
  useEffect(() => {
    if (isRecording && !isPaused) {
      const interval = setInterval(() => {
        setStats(prev => ({
          ...prev,
          focusTime: prev.focusTime + 1,
        }))
      }, 60000) // Update every minute

      return () => clearInterval(interval)
    }
  }, [isRecording, isPaused])

  // Format duration
  const formatDuration = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Handle actions
  const handleStart = async () => {
    setIsLoading(true)
    try {
      await onStart()
    } finally {
      setIsLoading(false)
    }
  }

  const handleStop = () => {
    setShowEndDialog(true)
  }

  const confirmStop = async () => {
    setIsLoading(true)
    try {
      await onStop()
      setShowEndDialog(false)
      toast.success('Session ended', `Total focus time: ${stats.focusTime} minutes`)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePauseResume = async () => {
    setIsLoading(true)
    try {
      if (isPaused) {
        await onResume?.()
        toast.info('Recording resumed')
      } else {
        await onPause?.()
        toast.info('Recording paused')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleScreenshot = async () => {
    await onScreenshot?.()
    setStats(prev => ({ ...prev, screenshots: prev.screenshots + 1 }))
    toast.success('Screenshot captured', undefined, { duration: 2000 })
  }

  const handleBreak = async () => {
    await onBreak?.()
    setStats(prev => ({ ...prev, breakTime: prev.breakTime + 1 }))
    toast.info('Break started', 'Remember to stretch!')
  }

  const handleTaskComplete = async () => {
    await onTaskComplete?.()
    setStats(prev => ({ ...prev, tasks: prev.tasks + 1 }))
    toast.success('Task marked complete')
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 's':
            e.preventDefault()
            if (!isRecording) handleStart()
            else handleStop()
            break
          case 'p':
            e.preventDefault()
            if (isRecording) handlePauseResume()
            break
          case 'c':
            e.preventDefault()
            if (isRecording) handleScreenshot()
            break
          case 'b':
            e.preventDefault()
            if (isRecording) handleBreak()
            break
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isRecording, isPaused])

  // Render based on variant
  if (variant === 'minimal') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {!isRecording ? (
          <Button
            onClick={handleStart}
            size="sm"
            disabled={isLoading}
            leftIcon={isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          >
            Start
          </Button>
        ) : (
          <>
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 dark:bg-red-900/30">
              <Circle className="h-2 w-2 fill-red-500 text-red-500 animate-pulse" />
              <span className="text-xs font-medium text-red-700 dark:text-red-300">
                {formatDuration(duration)}
              </span>
            </div>
            <Button
              onClick={handlePauseResume}
              size="sm"
              variant="outline"
              disabled={isLoading}
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
            <Button
              onClick={handleStop}
              size="sm"
              variant="destructive"
              disabled={isLoading}
            >
              <Square className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    )
  }

  if (variant === 'floating') {
    return (
      <>
        <div className={cn(
          'fixed z-50 bg-white dark:bg-gray-900 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-800 transition-all duration-200',
          position === 'top' && 'top-4 left-1/2 -translate-x-1/2',
          position === 'bottom' && 'bottom-4 left-1/2 -translate-x-1/2',
          position === 'center' && 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
          isMinimized ? 'w-auto' : 'w-96',
          className
        )}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <div className={cn(
                'h-2 w-2 rounded-full',
                isRecording ? 'bg-red-500 animate-pulse' : 'bg-gray-400'
              )} />
              <span className="text-sm font-medium">
                {isRecording ? 'Recording' : 'Ready'}
              </span>
              {isRecording && (
                <span className="text-sm text-gray-500">
                  {formatDuration(duration)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Content */}
          {!isMinimized && (
            <div className="p-4 space-y-3">
              {/* Main controls */}
              <div className="flex items-center justify-center gap-2">
                {!isRecording ? (
                  <Button
                    onClick={handleStart}
                    disabled={isLoading}
                    leftIcon={isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    className="flex-1"
                  >
                    Start Recording
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={handlePauseResume}
                      variant="outline"
                      disabled={isLoading}
                      size="icon"
                    >
                      {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    </Button>
                    <Button
                      onClick={handleStop}
                      variant="destructive"
                      disabled={isLoading}
                      leftIcon={<Square className="h-4 w-4" />}
                    >
                      Stop
                    </Button>
                    <Button
                      onClick={handleScreenshot}
                      variant="outline"
                      disabled={isLoading}
                      size="icon"
                    >
                      <Camera className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* Quick actions */}
              {isRecording && showQuickActions && (
                <div className="grid grid-cols-4 gap-2">
                  <SimpleTooltip content="Take a break">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleBreak}
                      className="flex-col h-auto py-2"
                    >
                      <Coffee className="h-4 w-4 mb-1" />
                      <span className="text-xs">Break</span>
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content="Complete task">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleTaskComplete}
                      className="flex-col h-auto py-2"
                    >
                      <CheckCircle className="h-4 w-4 mb-1" />
                      <span className="text-xs">Task</span>
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content="Focus mode">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-col h-auto py-2"
                    >
                      <Brain className="h-4 w-4 mb-1" />
                      <span className="text-xs">Focus</span>
                    </Button>
                  </SimpleTooltip>
                  <SimpleTooltip content="Add note">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-col h-auto py-2"
                    >
                      <Flag className="h-4 w-4 mb-1" />
                      <span className="text-xs">Note</span>
                    </Button>
                  </SimpleTooltip>
                </div>
              )}

              {/* Stats */}
              {isRecording && showStats && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-2 text-sm">
                    <Activity className="h-4 w-4 text-purple-500" />
                    <span className="text-gray-500">Productivity:</span>
                    <span className="font-medium">{stats.productivity}%</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span className="text-gray-500">Focus:</span>
                    <span className="font-medium">{stats.focusTime}m</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Camera className="h-4 w-4 text-green-500" />
                    <span className="text-gray-500">Screenshots:</span>
                    <span className="font-medium">{stats.screenshots}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-amber-500" />
                    <span className="text-gray-500">Tasks:</span>
                    <span className="font-medium">{stats.tasks}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* End session dialog */}
        <Dialog open={showEndDialog} onOpenChange={setShowEndDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>End Recording Session?</DialogTitle>
              <DialogDescription>
                Are you sure you want to end this recording session? Your progress will be saved.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Duration:</span>
                <span className="font-medium">{formatDuration(duration)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Screenshots:</span>
                <span className="font-medium">{stats.screenshots}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Tasks Completed:</span>
                <span className="font-medium">{stats.tasks}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Productivity:</span>
                <span className="font-medium">{stats.productivity}%</span>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEndDialog(false)}>
                Continue Recording
              </Button>
              <Button onClick={confirmStop} loading={isLoading} variant="destructive">
                End Session
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  if (variant === 'compact') {
    return (
      <Card className={cn('', className)}>
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Status indicator */}
              <div className={cn(
                'flex items-center gap-2 px-2 py-1 rounded-lg',
                isRecording ? 'bg-red-100 dark:bg-red-900/30' : 'bg-gray-100 dark:bg-gray-800'
              )}>
                <Circle className={cn(
                  'h-2 w-2',
                  isRecording ? 'fill-red-500 text-red-500 animate-pulse' : 'fill-gray-400 text-gray-400'
                )} />
                <span className={cn(
                  'text-xs font-medium',
                  isRecording ? 'text-red-700 dark:text-red-300' : 'text-gray-600 dark:text-gray-400'
                )}>
                  {isRecording ? formatDuration(duration) : 'Ready'}
                </span>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-1">
                {!isRecording ? (
                  <Button
                    onClick={handleStart}
                    size="sm"
                    disabled={isLoading}
                    leftIcon={isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  >
                    Start
                  </Button>
                ) : (
                  <>
                    <KeyboardTooltip keys={['Ctrl', 'P']} description="Pause/Resume">
                      <Button
                        onClick={handlePauseResume}
                        size="sm"
                        variant="outline"
                        disabled={isLoading}
                      >
                        {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      </Button>
                    </KeyboardTooltip>
                    <KeyboardTooltip keys={['Ctrl', 'S']} description="Stop">
                      <Button
                        onClick={handleStop}
                        size="sm"
                        variant="destructive"
                        disabled={isLoading}
                      >
                        <Square className="h-4 w-4" />
                      </Button>
                    </KeyboardTooltip>
                    <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-1" />
                    <KeyboardTooltip keys={['Ctrl', 'C']} description="Screenshot">
                      <Button
                        onClick={handleScreenshot}
                        size="sm"
                        variant="ghost"
                        disabled={isLoading}
                      >
                        <Camera className="h-4 w-4" />
                      </Button>
                    </KeyboardTooltip>
                  </>
                )}
              </div>
            </div>

            {/* Quick stats */}
            {isRecording && showStats && (
              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <Activity className="h-3 w-3" />
                  {stats.productivity}%
                </div>
                <div className="flex items-center gap-1">
                  <Camera className="h-3 w-3" />
                  {stats.screenshots}
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {stats.tasks}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Default variant
  return (
    <>
      <Card className={cn('', className)}>
        <CardContent className="p-6">
          <div className="space-y-4">
            {/* Main controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-lg',
                  isRecording
                    ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                )}>
                  <Monitor className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold">
                    {isRecording ? 'Recording Session' : 'Start Recording'}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {isRecording
                      ? isPaused
                        ? 'Session paused'
                        : 'Tracking your productivity'
                      : 'Begin a new work session'}
                  </p>
                </div>
              </div>

              {/* Timer display */}
              {isRecording && (
                <div className="text-2xl font-mono font-bold">
                  {formatDuration(duration)}
                </div>
              )}
            </div>

            {/* Control buttons */}
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <Button
                  onClick={handleStart}
                  disabled={isLoading}
                  leftIcon={isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  className="flex-1"
                >
                  Start Recording
                </Button>
              ) : (
                <>
                  <Button
                    onClick={handlePauseResume}
                    variant="outline"
                    disabled={isLoading}
                    leftIcon={isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  >
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button
                    onClick={handleStop}
                    variant="destructive"
                    disabled={isLoading}
                    leftIcon={<Square className="h-4 w-4" />}
                  >
                    Stop Recording
                  </Button>
                  <div className="flex-1" />
                  <Button
                    onClick={handleScreenshot}
                    variant="outline"
                    disabled={isLoading}
                    size="icon"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={handleBreak}>
                        <Coffee className="mr-2 h-4 w-4" />
                        Take a Break
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleTaskComplete}>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Complete Task
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <Brain className="mr-2 h-4 w-4" />
                        Focus Mode
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Flag className="mr-2 h-4 w-4" />
                        Add Note
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>

            {/* Quick actions */}
            {isRecording && showQuickActions && (
              <div className="grid grid-cols-5 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleBreak}
                  className="flex-col h-auto py-3"
                >
                  <Coffee className="h-5 w-5 mb-1" />
                  <span className="text-xs">Break</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTaskComplete}
                  className="flex-col h-auto py-3"
                >
                  <CheckCircle className="h-5 w-5 mb-1" />
                  <span className="text-xs">Task Done</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-col h-auto py-3"
                >
                  <Brain className="h-5 w-5 mb-1" />
                  <span className="text-xs">Focus</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-col h-auto py-3"
                >
                  <Flag className="h-5 w-5 mb-1" />
                  <span className="text-xs">Note</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-col h-auto py-3"
                >
                  <Target className="h-5 w-5 mb-1" />
                  <span className="text-xs">Goal</span>
                </Button>
              </div>
            )}

            {/* Stats */}
            {isRecording && showStats && (
              <div className="grid grid-cols-4 gap-4 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-purple-600 dark:text-purple-400">
                    <Activity className="h-4 w-4" />
                    <span className="text-lg font-bold">{stats.productivity}%</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Productivity</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-blue-600 dark:text-blue-400">
                    <Clock className="h-4 w-4" />
                    <span className="text-lg font-bold">{stats.focusTime}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Focus (min)</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-green-600 dark:text-green-400">
                    <Camera className="h-4 w-4" />
                    <span className="text-lg font-bold">{stats.screenshots}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Screenshots</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-lg font-bold">{stats.tasks}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Tasks</p>
                </div>
              </div>
            )}

            {/* Audio controls */}
            {isRecording && (
              <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-800">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAudioEnabled(!audioEnabled)}
                  className={cn(!audioEnabled && 'text-gray-400')}
                >
                  {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  System Audio
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMicEnabled(!micEnabled)}
                  className={cn(!micEnabled && 'text-gray-400')}
                >
                  {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  Microphone
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* End session dialog */}
      <Dialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>End Recording Session?</DialogTitle>
            <DialogDescription>
              Your session data will be saved and analyzed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <div className="space-y-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <h4 className="font-medium text-sm">Session Summary</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Duration:</span>
                  <span className="font-medium">{formatDuration(duration)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Productivity:</span>
                  <span className="font-medium">{stats.productivity}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Focus Time:</span>
                  <span className="font-medium">{stats.focusTime} min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Break Time:</span>
                  <span className="font-medium">{stats.breakTime} min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Screenshots:</span>
                  <span className="font-medium">{stats.screenshots}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tasks:</span>
                  <span className="font-medium">{stats.tasks} completed</span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEndDialog(false)}>
              Continue Recording
            </Button>
            <Button onClick={confirmStop} loading={isLoading} variant="destructive">
              End Session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}