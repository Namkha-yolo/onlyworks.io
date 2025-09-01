import React, { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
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
import { SimpleTooltip } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import {
  Camera,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Maximize2,
  Copy,
  Share2,
  Edit2,
  Flag,
  Clock,
  Calendar,
  Activity,
  Brain,
  CheckCircle,
  AlertCircle,
  Info,
  MoreVertical,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Play,
  Pause,
  X,
  Loader2,
  Upload,
  FileImage,
  Lock,
  Unlock,
} from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'

interface Screenshot {
  id: string
  url: string
  thumbnailUrl?: string
  timestamp: string
  sessionId?: string
  metadata?: {
    productivity?: number
    application?: string
    title?: string
    tags?: string[]
    isPrivate?: boolean
    analysis?: {
      description?: string
      activities?: string[]
      suggestions?: string[]
    }
  }
  fileSize?: number
}

interface ScreenshotPreviewProps {
  screenshots?: Screenshot[]
  currentIndex?: number
  loading?: boolean
  variant?: 'grid' | 'list' | 'carousel' | 'timeline'
  showAnalysis?: boolean
  showMetadata?: boolean
  enableActions?: boolean
  autoPlay?: boolean
  autoPlayInterval?: number // in seconds
  onScreenshotClick?: (screenshot: Screenshot, index: number) => void
  onDelete?: (screenshot: Screenshot) => void
  onDownload?: (screenshot: Screenshot) => void
  onAnalyze?: (screenshot: Screenshot) => void
  className?: string
}

export const ScreenshotPreview: React.FC<ScreenshotPreviewProps> = ({
  screenshots: propScreenshots,
  currentIndex: propIndex = 0,
  loading = false,
  variant = 'grid',
  showAnalysis = true,
  showMetadata = true,
  enableActions = true,
  autoPlay: initialAutoPlay = false,
  autoPlayInterval = 5,
  onScreenshotClick,
  onDelete,
  onDownload,
  onAnalyze,
  className,
}) => {
  const [screenshots, setScreenshots] = useState<Screenshot[]>(propScreenshots || generateSampleScreenshots())
  const [currentIndex, setCurrentIndex] = useState(propIndex)
  const [selectedScreenshot, setSelectedScreenshot] = useState<Screenshot | null>(null)
  const [viewMode, setViewMode] = useState(variant)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [autoPlay, setAutoPlay] = useState(initialAutoPlay)
  const [isDeleting, setIsDeleting] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [privacyMode, setPrivacyMode] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null)

  // Update screenshots when prop changes
  useEffect(() => {
    if (propScreenshots) {
      setScreenshots(propScreenshots)
    }
  }, [propScreenshots])

  // Auto-play functionality
  useEffect(() => {
    if (autoPlay && variant === 'carousel') {
      autoPlayRef.current = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % screenshots.length)
      }, autoPlayInterval * 1000)

      return () => {
        if (autoPlayRef.current) {
          clearInterval(autoPlayRef.current)
        }
      }
    }
  }, [autoPlay, autoPlayInterval, screenshots.length, variant])

  // Handle screenshot selection
  const handleScreenshotClick = (screenshot: Screenshot, index: number) => {
    setSelectedScreenshot(screenshot)
    setCurrentIndex(index)
    onScreenshotClick?.(screenshot, index)
  }

  // Handle delete
  const handleDelete = async (screenshot: Screenshot) => {
    setIsDeleting(true)
    try {
      await onDelete?.(screenshot)
      setScreenshots(prev => prev.filter(s => s.id !== screenshot.id))
      setSelectedScreenshot(null)
      toast.success('Screenshot deleted')
    } catch (error) {
      toast.error('Failed to delete screenshot')
    } finally {
      setIsDeleting(false)
    }
  }

  // Handle download
  const handleDownload = async (screenshot: Screenshot) => {
    try {
      if (onDownload) {
        await onDownload(screenshot)
      } else {
        // Default download behavior
        const link = document.createElement('a')
        link.href = screenshot.url
        link.download = `screenshot-${format(new Date(screenshot.timestamp), 'yyyy-MM-dd-HHmmss')}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
      toast.success('Screenshot downloaded')
    } catch (error) {
      toast.error('Failed to download screenshot')
    }
  }

  // Handle analysis
  const handleAnalyze = async (screenshot: Screenshot) => {
    setIsAnalyzing(true)
    try {
      await onAnalyze?.(screenshot)
      toast.success('Analysis complete')
    } catch (error) {
      toast.error('Analysis failed')
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Handle copy to clipboard
  const handleCopy = async (screenshot: Screenshot) => {
    try {
      const response = await fetch(screenshot.url)
      const blob = await response.blob()
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ])
      toast.success('Screenshot copied to clipboard')
    } catch (error) {
      toast.error('Failed to copy screenshot')
    }
  }

  // Navigate screenshots (for carousel)
  const navigateScreenshot = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      setCurrentIndex(prev => (prev - 1 + screenshots.length) % screenshots.length)
    } else {
      setCurrentIndex(prev => (prev + 1) % screenshots.length)
    }
  }

  // Handle zoom
  const handleZoom = (action: 'in' | 'out' | 'reset') => {
    if (action === 'in') {
      setZoomLevel(prev => Math.min(prev + 25, 200))
    } else if (action === 'out') {
      setZoomLevel(prev => Math.max(prev - 25, 50))
    } else {
      setZoomLevel(100)
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (selectedScreenshot) {
        switch (e.key) {
          case 'Escape':
            setSelectedScreenshot(null)
            break
          case 'Delete':
            if (enableActions) handleDelete(selectedScreenshot)
            break
          case 'd':
            if (e.ctrlKey && enableActions) {
              e.preventDefault()
              handleDownload(selectedScreenshot)
            }
            break
        }
      }

      if (variant === 'carousel') {
        switch (e.key) {
          case 'ArrowLeft':
            navigateScreenshot('prev')
            break
          case 'ArrowRight':
            navigateScreenshot('next')
            break
          case ' ':
            e.preventDefault()
            setAutoPlay(prev => !prev)
            break
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [selectedScreenshot, variant, enableActions])

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="aspect-video rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Empty state
  if (screenshots.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="py-12">
          <div className="text-center">
            <FileImage className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              No screenshots captured yet
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Screenshots will appear here automatically
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render based on variant
  const renderContent = () => {
    switch (viewMode) {
      case 'grid':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {screenshots.map((screenshot, index) => (
              <div
                key={screenshot.id}
                className="group relative aspect-video rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-lg transition-all"
                onClick={() => handleScreenshotClick(screenshot, index)}
              >
                {/* Privacy overlay */}
                {privacyMode || screenshot.metadata?.isPrivate ? (
                  <div className="absolute inset-0 bg-gray-900/90 flex items-center justify-center">
                    <Lock className="h-8 w-8 text-gray-400" />
                  </div>
                ) : (
                  <img
                    src={screenshot.thumbnailUrl || screenshot.url}
                    alt={`Screenshot ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Overlay with info */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-2 left-2 right-2">
                    <p className="text-xs text-white font-medium">
                      {format(new Date(screenshot.timestamp), 'HH:mm:ss')}
                    </p>
                    {screenshot.metadata?.productivity && (
                      <div className="flex items-center gap-1 mt-1">
                        <Activity className="h-3 w-3 text-white" />
                        <span className="text-xs text-white">
                          {screenshot.metadata.productivity}%
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick actions */}
                  {enableActions && (
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <SimpleTooltip content="View">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedScreenshot(screenshot)
                          }}
                          className="p-1 rounded bg-white/20 backdrop-blur-sm hover:bg-white/30"
                        >
                          <Eye className="h-3 w-3 text-white" />
                        </button>
                      </SimpleTooltip>
                      <SimpleTooltip content="Download">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownload(screenshot)
                          }}
                          className="p-1 rounded bg-white/20 backdrop-blur-sm hover:bg-white/30"
                        >
                          <Download className="h-3 w-3 text-white" />
                        </button>
                      </SimpleTooltip>
                    </div>
                  )}
                </div>

                {/* Metadata badges */}
                {screenshot.metadata?.tags && screenshot.metadata.tags.length > 0 && (
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    {screenshot.metadata.tags.slice(0, 2).map((tag, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-purple-500/80 text-white backdrop-blur-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )

      case 'list':
        return (
          <div className="space-y-2">
            {screenshots.map((screenshot, index) => (
              <div
                key={screenshot.id}
                className="flex items-center gap-4 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors"
                onClick={() => handleScreenshotClick(screenshot, index)}
              >
                {/* Thumbnail */}
                <div className="relative w-24 h-16 rounded overflow-hidden shrink-0">
                  {privacyMode || screenshot.metadata?.isPrivate ? (
                    <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                      <Lock className="h-4 w-4 text-gray-400" />
                    </div>
                  ) : (
                    <img
                      src={screenshot.thumbnailUrl || screenshot.url}
                      alt={`Screenshot ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">
                      {format(new Date(screenshot.timestamp), 'MMM d, HH:mm:ss')}
                    </p>
                    {screenshot.metadata?.productivity && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                        {screenshot.metadata.productivity}% productive
                      </span>
                    )}
                  </div>
                  {screenshot.metadata?.application && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {screenshot.metadata.application}
                      {screenshot.metadata.title && ` - ${screenshot.metadata.title}`}
                    </p>
                  )}
                  {screenshot.metadata?.analysis?.description && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">
                      {screenshot.metadata.analysis.description}
                    </p>
                  )}
                </div>

                {/* Actions */}
                {enableActions && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDownload(screenshot)
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleCopy(screenshot)}>
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAnalyze(screenshot)}>
                          <Brain className="mr-2 h-4 w-4" />
                          Analyze
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDelete(screenshot)}
                          className="text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            ))}
          </div>
        )

      case 'carousel':
        const currentScreenshot = screenshots[currentIndex]
        return (
          <div className="space-y-4">
            {/* Main image */}
            <div className="relative aspect-video rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-black">
              {privacyMode || currentScreenshot.metadata?.isPrivate ? (
                <div className="w-full h-full flex items-center justify-center bg-gray-900">
                  <Lock className="h-16 w-16 text-gray-600" />
                </div>
              ) : (
                <img
                  src={currentScreenshot.url}
                  alt={`Screenshot ${currentIndex + 1}`}
                  className="w-full h-full object-contain"
                  style={{ transform: `scale(${zoomLevel / 100})` }}
                />
              )}

              {/* Controls overlay */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-lg p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigateScreenshot('prev')}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAutoPlay(!autoPlay)}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigateScreenshot('next')}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <div className="mx-2 text-xs text-white">
                  {currentIndex + 1} / {screenshots.length}
                </div>
              </div>

              {/* Zoom controls */}
              <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-lg p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleZoom('out')}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-xs text-white min-w-[3rem] text-center">
                  {zoomLevel}%
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleZoom('in')}
                  className="text-white hover:text-white hover:bg-white/20"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Thumbnails */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {screenshots.map((screenshot, index) => (
                <button
                  key={screenshot.id}
                  onClick={() => setCurrentIndex(index)}
                  className={cn(
                    'relative w-20 h-14 rounded overflow-hidden shrink-0 border-2 transition-all',
                    currentIndex === index
                      ? 'border-purple-500 shadow-lg'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  )}
                >
                  <img
                    src={screenshot.thumbnailUrl || screenshot.url}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )

      case 'timeline':
        return (
          <div className="relative">
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
            <div className="space-y-8">
              {screenshots.map((screenshot, index) => (
                <div key={screenshot.id} className="relative flex gap-4">
                  {/* Time marker */}
                  <div className="w-16 shrink-0 text-right">
                    <p className="text-xs font-medium">
                      {format(new Date(screenshot.timestamp), 'HH:mm')}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {format(new Date(screenshot.timestamp), 'MMM d')}
                    </p>
                  </div>

                  {/* Dot */}
                  <div className="relative">
                    <div className="absolute -left-2 w-4 h-4 rounded-full bg-purple-500 border-2 border-white dark:border-gray-900" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-8">
                    <div
                      className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => handleScreenshotClick(screenshot, index)}
                    >
                      <div className="aspect-video">
                        {privacyMode || screenshot.metadata?.isPrivate ? (
                          <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                            <Lock className="h-8 w-8 text-gray-400" />
                          </div>
                        ) : (
                          <img
                            src={screenshot.url}
                            alt={`Screenshot ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      {showMetadata && screenshot.metadata && (
                        <div className="p-3 bg-white dark:bg-gray-900">
                          <div className="flex items-center justify-between">
                            <div>
                              {screenshot.metadata.application && (
                                <p className="text-sm font-medium">
                                  {screenshot.metadata.application}
                                </p>
                              )}
                              {screenshot.metadata.title && (
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {screenshot.metadata.title}
                                </p>
                              )}
                            </div>
                            {screenshot.metadata.productivity && (
                              <div className="flex items-center gap-1">
                                <Activity className="h-4 w-4 text-purple-500" />
                                <span className="text-sm font-medium">
                                  {screenshot.metadata.productivity}%
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Screenshots</CardTitle>
            <div className="flex items-center gap-2">
              {/* Privacy toggle */}
              <SimpleTooltip content={privacyMode ? 'Show screenshots' : 'Hide screenshots'}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPrivacyMode(!privacyMode)}
                >
                  {privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </SimpleTooltip>

              {/* View mode selector */}
              <div className="flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
                <SimpleTooltip content="Grid view">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      'rounded p-1 transition-colors',
                      viewMode === 'grid'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                    )}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                </SimpleTooltip>
                <SimpleTooltip content="List view">
                  <button
                    onClick={() => setViewMode('list')}
                    className={cn(
                      'rounded p-1 transition-colors',
                      viewMode === 'list'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                    )}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </SimpleTooltip>
                <SimpleTooltip content="Carousel view">
                  <button
                    onClick={() => setViewMode('carousel')}
                    className={cn(
                      'rounded p-1 transition-colors',
                      viewMode === 'carousel'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                    )}
                  >
                    <Play className="h-4 w-4" />
                  </button>
                </SimpleTooltip>
                <SimpleTooltip content="Timeline view">
                  <button
                    onClick={() => setViewMode('timeline')}
                    className={cn(
                      'rounded p-1 transition-colors',
                      viewMode === 'timeline'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                    )}
                  >
                    <Clock className="h-4 w-4" />
                  </button>
                </SimpleTooltip>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>{renderContent()}</CardContent>
      </Card>

      {/* Fullscreen preview dialog */}
      {selectedScreenshot && (
        <Dialog open={!!selectedScreenshot} onOpenChange={() => setSelectedScreenshot(null)}>
          <DialogContent className="max-w-6xl">
            <DialogHeader>
              <DialogTitle>Screenshot Preview</DialogTitle>
              <DialogDescription>
                Captured at {format(new Date(selectedScreenshot.timestamp), 'PPpp')}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                {privacyMode || selectedScreenshot.metadata?.isPrivate ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <Lock className="h-16 w-16 text-gray-400" />
                  </div>
                ) : (
                  <img
                    src={selectedScreenshot.url}
                    alt="Screenshot preview"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {showAnalysis && selectedScreenshot.metadata?.analysis && (
                <div className="space-y-3">
                  <h4 className="font-medium">AI Analysis</h4>
                  <div className="space-y-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                    {selectedScreenshot.metadata.analysis.description && (
                      <p className="text-sm">{selectedScreenshot.metadata.analysis.description}</p>
                    )}
                    {selectedScreenshot.metadata.analysis.activities && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {selectedScreenshot.metadata.analysis.activities.map((activity, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 text-xs rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"
                          >
                            {activity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleCopy(selectedScreenshot)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDownload(selectedScreenshot)}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              {enableActions && (
                <Button
                  variant="destructive"
                  onClick={() => handleDelete(selectedScreenshot)}
                  loading={isDeleting}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

// Helper function to generate sample screenshots
function generateSampleScreenshots(): Screenshot[] {
  const now = new Date()
  const apps = ['VS Code', 'Chrome', 'Slack', 'Figma', 'Terminal']
  const productivities = [95, 87, 72, 65, 91]
  
  return Array.from({ length: 5 }, (_, i) => ({
    id: `screenshot-${i}`,
    url: `https://via.placeholder.com/1920x1080/8b5cf6/ffffff?text=Screenshot+${i + 1}`,
    thumbnailUrl: `https://via.placeholder.com/320x180/8b5cf6/ffffff?text=Thumb+${i + 1}`,
    timestamp: new Date(now.getTime() - i * 30 * 60000).toISOString(),
    sessionId: 'session-1',
    metadata: {
      productivity: productivities[i],
      application: apps[i],
      title: `Working on ${apps[i]}`,
      tags: ['work', 'productive'],
      analysis: {
        description: `Active work session in ${apps[i]} with high engagement`,
        activities: ['Coding', 'Research', 'Documentation'],
      },
    },
    fileSize: Math.floor(Math.random() * 1000000) + 500000,
  }))
}