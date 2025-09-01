import React, { useState, useRef, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import {
  Monitor,
  Camera,
  Video,
  Play,
  Pause,
  Square,
  Circle,
  Download,
  Settings,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  MonitorSpeaker,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  HardDrive,
  Wifi,
  WifiOff,
  ScreenShare,
  ScreenShareOff,
  ChevronDown,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown'

interface ScreenRecorderProps {
  sessionId?: string
  autoStart?: boolean
  screenshotInterval?: number // in seconds
  quality?: 'low' | 'medium' | 'high' | 'ultra'
  showPreview?: boolean
  onRecordingStart?: () => void
  onRecordingStop?: (blob: Blob) => void
  onScreenshotCapture?: (blob: Blob) => void
  className?: string
}

type RecordingState = 'idle' | 'starting' | 'recording' | 'paused' | 'stopping'
type ScreenSource = 'screen' | 'window' | 'tab'

export const ScreenRecorder: React.FC<ScreenRecorderProps> = ({
  sessionId,
  autoStart = false,
  screenshotInterval = 300, // 5 minutes default
  quality = 'high',
  showPreview = true,
  onRecordingStart,
  onRecordingStop,
  onScreenshotCapture,
  className,
}) => {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [screenSource, setScreenSource] = useState<ScreenSource>('screen')
  const [duration, setDuration] = useState(0)
  const [fileSize, setFileSize] = useState(0)
  const [screenshotCount, setScreenshotCount] = useState(0)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [micEnabled, setMicEnabled] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isConnected, setIsConnected] = useState(true)
  const [isPreviewing, setIsPreviewing] = useState(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const screenshotIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Quality settings
  const qualitySettings = {
    low: { width: 1280, height: 720, bitrate: 1000000 },
    medium: { width: 1920, height: 1080, bitrate: 2500000 },
    high: { width: 1920, height: 1080, bitrate: 5000000 },
    ultra: { width: 3840, height: 2160, bitrate: 10000000 },
  }

  const settings = qualitySettings[quality]

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      setRecordingState('starting')

      // Request screen capture
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: settings.width },
          height: { ideal: settings.height },
          frameRate: { ideal: 30 },
          displaySurface: screenSource,
          logicalSurface: true,
          cursor: 'always',
        },
        audio: audioEnabled ? {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        } : false,
      })

      // Add microphone if enabled
      if (micEnabled) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
            },
          })

          // Combine audio tracks
          const audioTracks = audioStream.getAudioTracks()
          audioTracks.forEach(track => displayStream.addTrack(track))
        } catch (err) {
          console.warn('Microphone access denied:', err)
          toast.warning('Microphone unavailable', 'Recording without microphone audio')
        }
      }

      streamRef.current = displayStream

      // Show preview if enabled
      if (showPreview && videoRef.current) {
        videoRef.current.srcObject = displayStream
        setIsPreviewing(true)
      }

      // Setup MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm'

      const recorder = new MediaRecorder(displayStream, {
        mimeType,
        videoBitsPerSecond: settings.bitrate,
      })

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data)
          setFileSize(prev => prev + event.data.size)
        }
      }

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType })
        onRecordingStop?.(blob)
        recordedChunksRef.current = []
      }

      // Handle stream end (user stops sharing)
      displayStream.getVideoTracks()[0].onended = () => {
        stopRecording()
      }

      mediaRecorderRef.current = recorder
      recorder.start(1000) // Collect data every second

      // Start duration timer
      durationIntervalRef.current = setInterval(() => {
        setDuration(prev => prev + 1)
      }, 1000)

      // Start screenshot interval
      if (screenshotInterval > 0) {
        screenshotIntervalRef.current = setInterval(() => {
          captureScreenshot()
        }, screenshotInterval * 1000)
      }

      setRecordingState('recording')
      onRecordingStart?.()
      toast.success('Recording started', 'Your screen is being recorded')

    } catch (err) {
      console.error('Failed to start recording:', err)
      setRecordingState('idle')
      
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        toast.error('Permission denied', 'Please allow screen recording access')
      } else {
        toast.error('Recording failed', 'Unable to start screen recording')
      }
    }
  }, [screenSource, audioEnabled, micEnabled, quality, screenshotInterval, showPreview, onRecordingStart, onRecordingStop])

  // Stop recording
  const stopRecording = useCallback(() => {
    setRecordingState('stopping')

    // Stop media recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }

    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    // Clear video preview
    if (videoRef.current) {
      videoRef.current.srcObject = null
      setIsPreviewing(false)
    }

    // Clear intervals
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }

    if (screenshotIntervalRef.current) {
      clearInterval(screenshotIntervalRef.current)
      screenshotIntervalRef.current = null
    }

    setRecordingState('idle')
    toast.success('Recording stopped', `Duration: ${formatDuration(duration)}`)
  }, [duration])

  // Pause/Resume recording
  const togglePause = useCallback(() => {
    if (!mediaRecorderRef.current) return

    if (recordingState === 'recording') {
      mediaRecorderRef.current.pause()
      setRecordingState('paused')
      
      // Pause timers
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current)
        durationIntervalRef.current = null
      }
      if (screenshotIntervalRef.current) {
        clearInterval(screenshotIntervalRef.current)
        screenshotIntervalRef.current = null
      }
      
      toast.info('Recording paused')
    } else if (recordingState === 'paused') {
      mediaRecorderRef.current.resume()
      setRecordingState('recording')
      
      // Resume timers
      durationIntervalRef.current = setInterval(() => {
        setDuration(prev => prev + 1)
      }, 1000)
      
      if (screenshotInterval > 0) {
        screenshotIntervalRef.current = setInterval(() => {
          captureScreenshot()
        }, screenshotInterval * 1000)
      }
      
      toast.info('Recording resumed')
    }
  }, [recordingState, screenshotInterval])

  // Capture screenshot
  const captureScreenshot = useCallback(async () => {
    if (!streamRef.current || !canvasRef.current) return

    const video = document.createElement('video')
    video.srcObject = streamRef.current
    video.play()

    // Wait for video to load
    await new Promise(resolve => {
      video.onloadedmetadata = resolve
    })

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.drawImage(video, 0, 0)

    canvas.toBlob((blob) => {
      if (blob) {
        setScreenshotCount(prev => prev + 1)
        onScreenshotCapture?.(blob)
        toast.success('Screenshot captured', undefined, { duration: 2000 })
      }
    }, 'image/webp', 0.9)

    video.remove()
  }, [onScreenshotCapture])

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

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }

  // Auto-start if enabled
  useEffect(() => {
    if (autoStart && recordingState === 'idle') {
      startRecording()
    }
  }, [autoStart])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingState === 'recording' || recordingState === 'paused') {
        stopRecording()
      }
    }
  }, [])

  const isRecording = recordingState === 'recording' || recordingState === 'paused'

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg',
              isRecording 
                ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
            )}>
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold">Screen Recorder</CardTitle>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {recordingState === 'idle' && 'Ready to record'}
                {recordingState === 'starting' && 'Starting recording...'}
                {recordingState === 'recording' && 'Recording in progress'}
                {recordingState === 'paused' && 'Recording paused'}
                {recordingState === 'stopping' && 'Stopping recording...'}
              </p>
            </div>
          </div>

          {/* Recording indicator */}
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Circle className={cn(
                  'h-3 w-3 fill-current',
                  recordingState === 'recording' ? 'text-red-500 animate-pulse' : 'text-amber-500'
                )} />
              </div>
              <span className="text-sm font-medium">{formatDuration(duration)}</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Preview Area */}
        {showPreview && (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-gray-200 bg-black dark:border-gray-700">
            {isPreviewing ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <Monitor className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-400">
                    Screen preview will appear here
                  </p>
                </div>
              </div>
            )}

            {/* Fullscreen button */}
            {isPreviewing && (
              <button
                onClick={() => {
                  if (videoRef.current) {
                    if (!document.fullscreenElement) {
                      videoRef.current.requestFullscreen()
                      setIsFullscreen(true)
                    } else {
                      document.exitFullscreen()
                      setIsFullscreen(false)
                    }
                  }
                }}
                className="absolute top-2 right-2 rounded-lg bg-black/50 p-2 text-white backdrop-blur-sm hover:bg-black/70"
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Main control button */}
            {recordingState === 'idle' && (
              <Button
                onClick={startRecording}
                disabled={recordingState === 'starting'}
                leftIcon={<Play className="h-4 w-4" />}
              >
                Start Recording
              </Button>
            )}

            {(recordingState === 'recording' || recordingState === 'paused') && (
              <>
                <Button
                  onClick={togglePause}
                  variant="outline"
                  leftIcon={recordingState === 'recording' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                >
                  {recordingState === 'recording' ? 'Pause' : 'Resume'}
                </Button>
                <Button
                  onClick={stopRecording}
                  variant="destructive"
                  leftIcon={<Square className="h-4 w-4" />}
                >
                  Stop
                </Button>
              </>
            )}

            {recordingState === 'starting' && (
              <Button disabled leftIcon={<Loader2 className="h-4 w-4 animate-spin" />}>
                Starting...
              </Button>
            )}

            {/* Screenshot button */}
            {isRecording && (
              <SimpleTooltip content="Capture screenshot">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={captureScreenshot}
                >
                  <Camera className="h-4 w-4" />
                </Button>
              </SimpleTooltip>
            )}
          </div>

          {/* Settings dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Settings
                <ChevronDown className="ml-2 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5 text-sm font-semibold">Recording Source</div>
              <DropdownMenuItem onClick={() => setScreenSource('screen')}>
                <Monitor className="mr-2 h-4 w-4" />
                Entire Screen
                {screenSource === 'screen' && <CheckCircle className="ml-auto h-3 w-3" />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setScreenSource('window')}>
                <MonitorSpeaker className="mr-2 h-4 w-4" />
                Application Window
                {screenSource === 'window' && <CheckCircle className="ml-auto h-3 w-3" />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setScreenSource('tab')}>
                <ScreenShare className="mr-2 h-4 w-4" />
                Browser Tab
                {screenSource === 'tab' && <CheckCircle className="ml-auto h-3 w-3" />}
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <div className="px-2 py-1.5 text-sm font-semibold">Audio Settings</div>
              <DropdownMenuItem onClick={() => setAudioEnabled(!audioEnabled)}>
                {audioEnabled ? <Volume2 className="mr-2 h-4 w-4" /> : <VolumeX className="mr-2 h-4 w-4" />}
                System Audio
                {audioEnabled && <CheckCircle className="ml-auto h-3 w-3" />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setMicEnabled(!micEnabled)}>
                {micEnabled ? <Mic className="mr-2 h-4 w-4" /> : <MicOff className="mr-2 h-4 w-4" />}
                Microphone
                {micEnabled && <CheckCircle className="ml-auto h-3 w-3" />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Stats */}
        {isRecording && (
          <div className="grid grid-cols-4 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">Duration</p>
              <p className="text-sm font-medium">{formatDuration(duration)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">File Size</p>
              <p className="text-sm font-medium">{formatFileSize(fileSize)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">Screenshots</p>
              <p className="text-sm font-medium">{screenshotCount}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">Quality</p>
              <p className="text-sm font-medium capitalize">{quality}</p>
            </div>
          </div>
        )}

        {/* Status indicators */}
        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            {isConnected ? (
              <>
                <Wifi className="h-3 w-3 text-green-500" />
                <span>Connected</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-red-500" />
                <span>Offline</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <HardDrive className="h-3 w-3" />
            <span>Local storage</span>
          </div>
          {sessionId && (
            <div className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-green-500" />
              <span>Session: {sessionId.slice(0, 8)}</span>
            </div>
          )}
        </div>

        {/* Hidden canvas for screenshots */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </CardContent>
    </Card>
  )
}