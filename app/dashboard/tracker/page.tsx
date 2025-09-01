'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Activity,
  Camera,
  Circle,
  Clock,
  Monitor,
  Pause,
  Play,
  Square,
  Target,
  TrendingUp,
  Zap,
  AlertCircle,
  Settings,
  Maximize2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDuration, getProductivityColor, getProductivityGradient } from '@/lib/utils'
import type { Task, Session } from '@/types'

interface RecordingState {
  isRecording: boolean
  isPaused: boolean
  sessionId: string | null
  startTime: number | null
  duration: number
  screenshotCount: number
  lastScreenshotTime: number | null
  currentProductivityScore: number
  stream: MediaStream | null
}

export default function TrackerPage() {
  const supabase = createClient()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const screenshotIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTask, setSelectedTask] = useState<string>('')
  const [sessionTitle, setSessionTitle] = useState('')
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    sessionId: null,
    startTime: null,
    duration: 0,
    screenshotCount: 0,
    lastScreenshotTime: null,
    currentProductivityScore: 0,
    stream: null,
  })
  const [screenshotInterval, setScreenshotInterval] = useState(30) // seconds
  const [showPreview, setShowPreview] = useState(true)
  const [audioEnabled, setAudioEnabled] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    loadUserData()
    return () => {
      // Cleanup on unmount
      if (recordingState.stream) {
        stopRecording()
      }
    }
  }, [])

  useEffect(() => {
    // Update duration timer
    if (recordingState.isRecording && !recordingState.isPaused) {
      intervalRef.current = setInterval(() => {
        setRecordingState(prev => ({
          ...prev,
          duration: prev.startTime ? Math.floor((Date.now() - prev.startTime) / 1000) : 0
        }))
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [recordingState.isRecording, recordingState.isPaused, recordingState.startTime])

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      // Load user preferences
      const { data: prefs } = await supabase
        .from('user_preferences')
        .select('screenshot_interval')
        .eq('user_id', user.id)
        .single()

      if (prefs) {
        setScreenshotInterval(prefs.screenshot_interval)
      }

      // Load today's tasks
      const today = new Date().toISOString().split('T')[0]
      const { data: tasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .in('status', ['pending', 'active'])
        .order('priority', { ascending: false })

      if (tasks) setTasks(tasks)
    } catch (error) {
      console.error('Error loading user data:', error)
      toast.error('Failed to load user data')
    }
  }

  const startRecording = async () => {
    if (!sessionTitle.trim()) {
      toast.error('Please enter a session title')
      return
    }

    if (!userId) {
      toast.error('User not authenticated')
      return
    }

    setIsLoading(true)

    try {
      // Request screen capture permission
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          mediaSource: 'screen',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        } as any,
        audio: audioEnabled,
      })

      // Create session in database
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: userId,
          task_id: selectedTask || null,
          title: sessionTitle,
          status: 'active',
        })
        .select()
        .single()

      if (sessionError) throw sessionError

      // Set up video preview
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      // Handle stream ending (user stops sharing)
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stopRecording()
      })

      // Start taking screenshots
      startScreenshotCapture(session.id)

      setRecordingState({
        isRecording: true,
        isPaused: false,
        sessionId: session.id,
        startTime: Date.now(),
        duration: 0,
        screenshotCount: 0,
        lastScreenshotTime: null,
        currentProductivityScore: 0,
        stream,
      })

      toast.success('Recording started!')
    } catch (error: any) {
      console.error('Error starting recording:', error)
      if (error.name === 'NotAllowedError') {
        toast.error('Screen recording permission denied')
      } else {
        toast.error('Failed to start recording')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const startScreenshotCapture = (sessionId: string) => {
    // Take first screenshot immediately
    captureScreenshot(sessionId, 'manual')

    // Set up interval for periodic screenshots
    screenshotIntervalRef.current = setInterval(() => {
      if (!recordingState.isPaused) {
        captureScreenshot(sessionId, 'periodic')
      }
    }, screenshotInterval * 1000)
  }

  const captureScreenshot = async (sessionId: string, triggerType: 'periodic' | 'manual' | 'activity') => {
    if (!recordingState.stream || !videoRef.current || !canvasRef.current) return

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      
      if (!ctx) return

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      // Draw video frame to canvas
      ctx.drawImage(video, 0, 0)

      // Convert to blob
      canvas.toBlob(async (blob) => {
        if (!blob || !userId) return

        // Generate filename
        const timestamp = Date.now()
        const fileName = `${userId}/${sessionId}/${timestamp}-${triggerType}.webp`

        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('screenshots')
          .upload(fileName, blob, {
            contentType: 'image/webp',
            cacheControl: '3600',
          })

        if (uploadError) {
          console.error('Upload error:', uploadError)
          return
        }

        // Save screenshot record to database
        const { error: dbError } = await supabase
          .from('screenshots')
          .insert({
            session_id: sessionId,
            user_id: userId,
            task_id: selectedTask || null,
            file_path: uploadData.path,
            file_size: blob.size,
            trigger_type: triggerType,
          })

        if (dbError) {
          console.error('Database error:', dbError)
          return
        }

        // Update screenshot count
        setRecordingState(prev => ({
          ...prev,
          screenshotCount: prev.screenshotCount + 1,
          lastScreenshotTime: timestamp,
        }))

        // Simulate productivity score (will be replaced with AI analysis)
        updateProductivityScore()

      }, 'image/webp', 0.8)
    } catch (error) {
      console.error('Error capturing screenshot:', error)
    }
  }

  const updateProductivityScore = () => {
    // Simulate productivity score changes (will be replaced with real AI analysis)
    const variation = (Math.random() - 0.5) * 10
    setRecordingState(prev => ({
      ...prev,
      currentProductivityScore: Math.max(0, Math.min(100, prev.currentProductivityScore + variation || 75))
    }))
  }

  const pauseRecording = () => {
    setRecordingState(prev => ({
      ...prev,
      isPaused: true,
    }))
    toast.info('Recording paused')
  }

  const resumeRecording = () => {
    setRecordingState(prev => ({
      ...prev,
      isPaused: false,
    }))
    toast.info('Recording resumed')
  }

  const stopRecording = async () => {
    if (screenshotIntervalRef.current) {
      clearInterval(screenshotIntervalRef.current)
    }

    if (recordingState.stream) {
      recordingState.stream.getTracks().forEach(track => track.stop())
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    // Update session status in database
    if (recordingState.sessionId && userId) {
      const { error } = await supabase
        .from('sessions')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          total_screenshots: recordingState.screenshotCount,
          avg_productivity_score: recordingState.currentProductivityScore,
        })
        .eq('id', recordingState.sessionId)

      if (error) {
        console.error('Error updating session:', error)
      }
    }

    setRecordingState({
      isRecording: false,
      isPaused: false,
      sessionId: null,
      startTime: null,
      duration: 0,
      screenshotCount: 0,
      lastScreenshotTime: null,
      currentProductivityScore: 0,
      stream: null,
    })

    toast.success('Recording stopped and saved!')
  }

  const takeManualScreenshot = () => {
    if (recordingState.sessionId) {
      captureScreenshot(recordingState.sessionId, 'manual')
      toast.success('Screenshot captured!')
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight mb-2">Productivity Tracker</h1>
        <p className="text-muted-foreground">
          Start a recording session to track your work and analyze productivity
        </p>
      </div>

      {!recordingState.isRecording ? (
        /* Start Recording Form */
        <div className="max-w-2xl">
          <div className="bg-card rounded-lg border p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">
                Session Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g., Working on project proposal"
                className="form-input"
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Task (Optional)
              </label>
              <select
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
                className="form-input"
                disabled={isLoading}
              >
                <option value="">No specific task</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Screenshot Interval
              </label>
              <select
                value={screenshotInterval}
                onChange={(e) => setScreenshotInterval(parseInt(e.target.value))}
                className="form-input"
                disabled={isLoading}
              >
                <option value="15">Every 15 seconds</option>
                <option value="30">Every 30 seconds</option>
                <option value="60">Every minute</option>
                <option value="120">Every 2 minutes</option>
                <option value="300">Every 5 minutes</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={audioEnabled}
                  onChange={(e) => setAudioEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  disabled={isLoading}
                />
                <span className="text-sm">Include audio</span>
              </label>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-300 mb-1">
                    Before starting:
                  </p>
                  <ul className="text-blue-800 dark:text-blue-400 space-y-1">
                    <li>• You'll be prompted to select a screen or window to share</li>
                    <li>• Screenshots are taken automatically at your set interval</li>
                    <li>• You can pause or stop recording at any time</li>
                    <li>• All data is encrypted and private to you</li>
                  </ul>
                </div>
              </div>
            </div>

            <button
              onClick={startRecording}
              disabled={isLoading || !sessionTitle.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Circle className="h-5 w-5 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  Start Recording
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Recording Interface */
        <div className="space-y-6">
          {/* Recording Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Duration</span>
              </div>
              <p className="text-2xl font-bold">{formatDuration(recordingState.duration)}</p>
            </div>

            <div className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <Camera className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Screenshots</span>
              </div>
              <p className="text-2xl font-bold">{recordingState.screenshotCount}</p>
            </div>

            <div className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Productivity</span>
              </div>
              <p className={`text-2xl font-bold ${getProductivityColor(recordingState.currentProductivityScore)}`}>
                {recordingState.currentProductivityScore.toFixed(0)}%
              </p>
            </div>

            <div className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Status</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`inline-block w-2 h-2 rounded-full ${
                  recordingState.isPaused ? 'bg-yellow-500' : 'bg-green-500 animate-pulse'
                }`} />
                <p className="text-lg font-semibold">
                  {recordingState.isPaused ? 'Paused' : 'Recording'}
                </p>
              </div>
            </div>
          </div>

          {/* Preview and Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Video Preview */}
            <div className="lg:col-span-2">
              <div className="bg-card rounded-lg border p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Screen Preview</h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Monitor className="h-4 w-4" />
                    </button>
                    <button
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                {showPreview ? (
                  <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      className="w-full h-full object-contain"
                    />
                    {/* Productivity overlay */}
                    <div className="absolute top-4 right-4">
                      <div className={`px-3 py-1 rounded-full text-white text-sm font-medium ${getProductivityGradient(recordingState.currentProductivityScore)}`}>
                        {recordingState.currentProductivityScore.toFixed(0)}% Productive
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <p className="text-muted-foreground">Preview hidden</p>
                  </div>
                )}
                
                {/* Hidden canvas for screenshot capture */}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            </div>

            {/* Recording Controls */}
            <div className="lg:col-span-1">
              <div className="bg-card rounded-lg border p-4">
                <h2 className="text-lg font-semibold mb-4">Controls</h2>
                
                <div className="space-y-3">
                  {/* Pause/Resume */}
                  {recordingState.isPaused ? (
                    <button
                      onClick={resumeRecording}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                    >
                      <Play className="h-4 w-4" />
                      Resume
                    </button>
                  ) : (
                    <button
                      onClick={pauseRecording}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 transition-colors"
                    >
                      <Pause className="h-4 w-4" />
                      Pause
                    </button>
                  )}

                  {/* Stop */}
                  <button
                    onClick={stopRecording}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                  >
                    <Square className="h-4 w-4" />
                    Stop Recording
                  </button>

                  {/* Manual Screenshot */}
                  <button
                    onClick={takeManualScreenshot}
                    disabled={recordingState.isPaused}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Camera className="h-4 w-4" />
                    Take Screenshot
                  </button>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <h3 className="text-sm font-medium mb-3">Session Info</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Title:</span>
                      <span className="font-medium">{sessionTitle}</span>
                    </div>
                    {selectedTask && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Task:</span>
                        <span className="font-medium">
                          {tasks.find(t => t.id === selectedTask)?.title}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Interval:</span>
                      <span className="font-medium">{screenshotInterval}s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}