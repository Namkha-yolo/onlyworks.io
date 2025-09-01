import { useState, useEffect, useRef, useCallback } from 'react'
import { ScreenCaptureManager } from '@/lib/recording/screen-capture'
import { useSession } from './use-session'
import { useUser } from './use-user'
import type { RecordingState } from '@/types'

interface UseRecordingReturn {
  isRecording: boolean
  isPaused: boolean
  sessionId: string | null
  duration: number
  screenshotCount: number
  currentProductivityScore: number
  stream: MediaStream | null
  error: Error | null
  startRecording: (title: string, taskId?: string) => Promise<boolean>
  stopRecording: () => Promise<void>
  pauseRecording: () => void
  resumeRecording: () => void
  takeScreenshot: () => Promise<void>
  setScreenshotInterval: (seconds: number) => void
  getRecordingState: () => RecordingState
}

export function useRecording(): UseRecordingReturn {
  const { user, preferences } = useUser()
  const { createSession, endSession: endSessionHook } = useSession()
  
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const [screenshotCount, setScreenshotCount] = useState(0)
  const [currentProductivityScore, setCurrentProductivityScore] = useState(0)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<Error | null>(null)

  const captureManager = useRef<ScreenCaptureManager | null>(null)
  const durationInterval = useRef<NodeJS.Timeout | null>(null)
  const startTime = useRef<number | null>(null)

  useEffect(() => {
    // Initialize capture manager with user preferences
    if (!captureManager.current && preferences) {
      captureManager.current = new ScreenCaptureManager({
        screenshotInterval: preferences.screenshotInterval || 30,
        onProductivityUpdate: (score) => setCurrentProductivityScore(score),
        onScreenshotCapture: () => setScreenshotCount(prev => prev + 1),
        onError: (err) => setError(err)
      })
    }

    return () => {
      // Cleanup on unmount
      if (isRecording) {
        stopRecording()
      }
    }
  }, [preferences])

  useEffect(() => {
    // Update duration timer
    if (isRecording && !isPaused) {
      durationInterval.current = setInterval(() => {
        if (startTime.current) {
          setDuration(Math.floor((Date.now() - startTime.current) / 1000))
        }
      }, 1000)
    } else {
      if (durationInterval.current) {
        clearInterval(durationInterval.current)
        durationInterval.current = null
      }
    }

    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current)
      }
    }
  }, [isRecording, isPaused])

  const startRecording = useCallback(async (
    title: string,
    taskId?: string
  ): Promise<boolean> => {
    if (!user) {
      setError(new Error('User not authenticated'))
      return false
    }

    if (!captureManager.current) {
      setError(new Error('Capture manager not initialized'))
      return false
    }

    try {
      setError(null)

      // Create session in database
      const session = await createSession(title, taskId)
      if (!session) {
        throw new Error('Failed to create session')
      }

      // Start screen capture
      const captureStream = await captureManager.current.startCapture({
        video: true,
        audio: preferences?.notifications?.productivityAlerts
      })

      // Start recording
      await captureManager.current.startRecording(
        session.id,
        user.id,
        taskId
      )

      // Update state
      setIsRecording(true)
      setIsPaused(false)
      setSessionId(session.id)
      setStream(captureStream)
      setScreenshotCount(0)
      setDuration(0)
      startTime.current = Date.now()

      // Show notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Recording Started', {
          body: `Now tracking: ${title}`,
          icon: '/logo.png'
        })
      }

      return true
    } catch (err: any) {
      console.error('Error starting recording:', err)
      setError(err)
      
      // Handle specific errors
      if (err.name === 'NotAllowedError') {
        setError(new Error('Screen recording permission denied. Please allow screen sharing and try again.'))
      } else if (err.name === 'NotFoundError') {
        setError(new Error('No screen sources available for capture.'))
      } else if (err.name === 'AbortError') {
        setError(new Error('Screen capture was cancelled.'))
      }

      return false
    }
  }, [user, preferences, createSession])

  const stopRecording = useCallback(async () => {
    if (!captureManager.current || !sessionId) return

    try {
      // Stop capture
      await captureManager.current.stopCapture()

      // End session in database
      if (sessionId) {
        await endSessionHook(sessionId)
      }

      // Reset state
      setIsRecording(false)
      setIsPaused(false)
      setSessionId(null)
      setStream(null)
      setDuration(0)
      setScreenshotCount(0)
      setCurrentProductivityScore(0)
      startTime.current = null

      // Show notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Recording Stopped', {
          body: `Session saved. Total time: ${formatDuration(duration)}`,
          icon: '/logo.png'
        })
      }
    } catch (err) {
      console.error('Error stopping recording:', err)
      setError(err as Error)
    }
  }, [sessionId, duration, endSessionHook])

  const pauseRecording = useCallback(() => {
    if (!captureManager.current || !isRecording) return

    captureManager.current.pauseRecording()
    setIsPaused(true)

    // Pause duration timer
    if (durationInterval.current) {
      clearInterval(durationInterval.current)
      durationInterval.current = null
    }
  }, [isRecording])

  const resumeRecording = useCallback(() => {
    if (!captureManager.current || !isRecording) return

    captureManager.current.resumeRecording()
    setIsPaused(false)

    // Adjust start time to account for pause
    if (startTime.current) {
      const pausedDuration = duration * 1000
      startTime.current = Date.now() - pausedDuration
    }
  }, [isRecording, duration])

  const takeScreenshot = useCallback(async () => {
    if (!captureManager.current || !isRecording) return

    try {
      await captureManager.current.captureScreenshot('manual')
    } catch (err) {
      console.error('Error taking screenshot:', err)
      setError(err as Error)
    }
  }, [isRecording])

  const setScreenshotInterval = useCallback((seconds: number) => {
    if (captureManager.current) {
      captureManager.current.setScreenshotInterval(seconds)
    }
  }, [])

  const getRecordingState = useCallback((): RecordingState => {
    return {
      isRecording,
      sessionId,
      taskId: undefined, // Would need to track this separately
      startTime: startTime.current,
      screenshotCount,
      lastScreenshotTime: undefined, // Would need to track this
      currentProductivityScore
    }
  }, [isRecording, sessionId, screenshotCount, currentProductivityScore])

  return {
    isRecording,
    isPaused,
    sessionId,
    duration,
    screenshotCount,
    currentProductivityScore,
    stream,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    takeScreenshot,
    setScreenshotInterval,
    getRecordingState
  }
}

// Helper function for formatting duration
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`
  } else {
    return `${secs}s`
  }
}