import { createClient } from '@/lib/supabase/client'

export interface CaptureOptions {
  video?: boolean | MediaTrackConstraints
  audio?: boolean | MediaTrackConstraints
  preferCurrentTab?: boolean
  systemAudio?: 'include' | 'exclude'
  selfBrowserSurface?: 'include' | 'exclude'
  surfaceSwitching?: 'include' | 'exclude'
  monitorTypeSurfaces?: 'include' | 'exclude'
}

export interface ScreenRecorder {
  stream: MediaStream | null
  isRecording: boolean
  isPaused: boolean
  startTime: number | null
  sessionId: string | null
  screenshotCount: number
}

export class ScreenCaptureManager {
  private stream: MediaStream | null = null
  private videoElement: HTMLVideoElement | null = null
  private canvasElement: HTMLCanvasElement | null = null
  private screenshotInterval: NodeJS.Timeout | null = null
  private activityDetector: ActivityDetector | null = null
  private isRecording = false
  private isPaused = false
  private sessionId: string | null = null
  private userId: string | null = null
  private taskId: string | null = null
  private screenshotCount = 0
  private lastScreenshotTime: number | null = null
  private screenshotIntervalMs = 30000 // Default 30 seconds
  private onProductivityUpdate?: (score: number) => void
  private onScreenshotCapture?: (screenshot: ScreenshotData) => void
  private onError?: (error: Error) => void

  constructor(options?: {
    screenshotInterval?: number
    onProductivityUpdate?: (score: number) => void
    onScreenshotCapture?: (screenshot: ScreenshotData) => void
    onError?: (error: Error) => void
  }) {
    if (options?.screenshotInterval) {
      this.screenshotIntervalMs = options.screenshotInterval * 1000
    }
    this.onProductivityUpdate = options?.onProductivityUpdate
    this.onScreenshotCapture = options?.onScreenshotCapture
    this.onError = options?.onError
  }

  async startCapture(options?: CaptureOptions): Promise<MediaStream> {
    try {
      // Request screen capture permission
      const constraints: DisplayMediaStreamOptions = {
        video: options?.video !== false ? {
          displaySurface: 'monitor',
          logicalSurface: true,
          cursor: 'always',
          ...(typeof options?.video === 'object' ? options.video : {})
        } as MediaTrackConstraints : false,
        audio: options?.audio || false,
        // @ts-ignore - These are Chrome-specific options
        preferCurrentTab: options?.preferCurrentTab || false,
        systemAudio: options?.systemAudio || 'include',
        selfBrowserSurface: options?.selfBrowserSurface || 'exclude',
        surfaceSwitching: options?.surfaceSwitching || 'include',
        monitorTypeSurfaces: options?.monitorTypeSurfaces || 'include'
      }

      this.stream = await navigator.mediaDevices.getDisplayMedia(constraints)

      // Handle stream ending (user stops sharing)
      const videoTrack = this.stream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          this.stopCapture()
        })

        // Get video settings
        const settings = videoTrack.getSettings()
        console.log('Capture started:', {
          width: settings.width,
          height: settings.height,
          frameRate: settings.frameRate,
          displaySurface: settings.displaySurface
        })
      }

      return this.stream
    } catch (error) {
      this.handleError(error as Error)
      throw error
    }
  }

  async startRecording(
    sessionId: string,
    userId: string,
    taskId?: string
  ): Promise<void> {
    if (!this.stream) {
      throw new Error('No stream available. Call startCapture first.')
    }

    this.sessionId = sessionId
    this.userId = userId
    this.taskId = taskId || null
    this.isRecording = true
    this.isPaused = false
    this.screenshotCount = 0

    // Set up video element for screenshot capture
    if (!this.videoElement) {
      this.videoElement = document.createElement('video')
      this.videoElement.autoplay = true
      this.videoElement.muted = true
      this.videoElement.style.display = 'none'
      document.body.appendChild(this.videoElement)
    }
    this.videoElement.srcObject = this.stream

    // Set up canvas for screenshot processing
    if (!this.canvasElement) {
      this.canvasElement = document.createElement('canvas')
    }

    // Start activity detection
    this.activityDetector = new ActivityDetector({
      onActivity: () => this.captureScreenshot('activity'),
      threshold: 100 // Significant activity threshold
    })
    this.activityDetector.start()

    // Start periodic screenshots
    this.startPeriodicScreenshots()

    // Capture initial screenshot
    await this.captureScreenshot('manual')
  }

  private startPeriodicScreenshots(): void {
    if (this.screenshotInterval) {
      clearInterval(this.screenshotInterval)
    }

    this.screenshotInterval = setInterval(async () => {
      if (!this.isPaused) {
        await this.captureScreenshot('periodic')
      }
    }, this.screenshotIntervalMs)
  }

  async captureScreenshot(triggerType: 'periodic' | 'activity' | 'manual'): Promise<ScreenshotData | null> {
    if (!this.isRecording || this.isPaused || !this.videoElement || !this.canvasElement) {
      return null
    }

    try {
      // Wait for video to be ready
      if (this.videoElement.readyState < 2) {
        await new Promise(resolve => {
          this.videoElement!.addEventListener('loadeddata', resolve, { once: true })
        })
      }

      // Set canvas dimensions to match video
      this.canvasElement.width = this.videoElement.videoWidth
      this.canvasElement.height = this.videoElement.videoHeight

      // Draw video frame to canvas
      const ctx = this.canvasElement.getContext('2d')
      if (!ctx) throw new Error('Failed to get canvas context')

      ctx.drawImage(this.videoElement, 0, 0)

      // Convert to blob
      const blob = await new Promise<Blob>((resolve, reject) => {
        this.canvasElement!.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Failed to create blob'))
          },
          'image/webp',
          0.8 // Quality setting
        )
      })

      // Upload screenshot
      const screenshot = await this.uploadScreenshot(blob, triggerType)
      
      if (screenshot) {
        this.screenshotCount++
        this.lastScreenshotTime = Date.now()
        
        // Notify listener
        if (this.onScreenshotCapture) {
          this.onScreenshotCapture(screenshot)
        }

        // Trigger AI analysis
        this.analyzeScreenshot(screenshot.id)
      }

      return screenshot
    } catch (error) {
      this.handleError(error as Error)
      return null
    }
  }

  private async uploadScreenshot(blob: Blob, triggerType: string): Promise<ScreenshotData | null> {
    if (!this.sessionId || !this.userId) return null

    try {
      const formData = new FormData()
      formData.append('screenshot', blob, `screenshot-${Date.now()}.webp`)
      formData.append('sessionId', this.sessionId)
      formData.append('triggerType', triggerType)
      if (this.taskId) {
        formData.append('taskId', this.taskId)
      }

      const response = await fetch('/api/screenshots/upload', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`)
      }

      const data = await response.json()
      return data.screenshot
    } catch (error) {
      this.handleError(error as Error)
      return null
    }
  }

  private async analyzeScreenshot(screenshotId: string): Promise<void> {
    try {
      const response = await fetch('/api/screenshots/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ screenshotId })
      })

      if (response.ok) {
        const data = await response.json()
        if (data.analysis && this.onProductivityUpdate) {
          this.onProductivityUpdate(data.analysis.productivityScore)
        }
      }
    } catch (error) {
      console.error('Analysis error:', error)
    }
  }

  pauseRecording(): void {
    this.isPaused = true
    this.activityDetector?.pause()
  }

  resumeRecording(): void {
    this.isPaused = false
    this.activityDetector?.resume()
  }

  async stopCapture(): Promise<void> {
    this.isRecording = false
    this.isPaused = false

    // Stop intervals
    if (this.screenshotInterval) {
      clearInterval(this.screenshotInterval)
      this.screenshotInterval = null
    }

    // Stop activity detector
    this.activityDetector?.stop()
    this.activityDetector = null

    // Stop media stream
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop())
      this.stream = null
    }

    // Clean up elements
    if (this.videoElement) {
      this.videoElement.srcObject = null
      this.videoElement.remove()
      this.videoElement = null
    }

    // Update session if needed
    if (this.sessionId) {
      await this.updateSession()
    }

    // Reset state
    this.sessionId = null
    this.userId = null
    this.taskId = null
    this.screenshotCount = 0
    this.lastScreenshotTime = null
  }

  private async updateSession(): Promise<void> {
    if (!this.sessionId) return

    try {
      const supabase = createClient()
      await supabase
        .from('sessions')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          total_screenshots: this.screenshotCount
        })
        .eq('id', this.sessionId)
    } catch (error) {
      console.error('Failed to update session:', error)
    }
  }

  private handleError(error: Error): void {
    console.error('ScreenCaptureManager error:', error)
    if (this.onError) {
      this.onError(error)
    }
  }

  // Getters
  getIsRecording(): boolean { return this.isRecording }
  getIsPaused(): boolean { return this.isPaused }
  getScreenshotCount(): number { return this.screenshotCount }
  getSessionId(): string | null { return this.sessionId }
  getStream(): MediaStream | null { return this.stream }
  
  // Setters
  setScreenshotInterval(seconds: number): void {
    this.screenshotIntervalMs = seconds * 1000
    if (this.isRecording && !this.isPaused) {
      this.startPeriodicScreenshots()
    }
  }
}

// Activity Detection
class ActivityDetector {
  private lastActivity = Date.now()
  private activityThreshold = 5000 // 5 seconds
  private checkInterval: NodeJS.Timeout | null = null
  private isPaused = false
  private mouseMovement = 0
  private keyPresses = 0
  private onActivity?: () => void
  private threshold: number

  constructor(options: {
    onActivity?: () => void
    threshold?: number
    activityThreshold?: number
  }) {
    this.onActivity = options.onActivity
    this.threshold = options.threshold || 100
    this.activityThreshold = options.activityThreshold || 5000
  }

  start(): void {
    // Track mouse movement
    document.addEventListener('mousemove', this.handleMouseMove)
    document.addEventListener('keypress', this.handleKeyPress)
    document.addEventListener('click', this.handleClick)

    // Check activity periodically
    this.checkInterval = setInterval(() => {
      this.checkActivity()
    }, 1000)
  }

  stop(): void {
    document.removeEventListener('mousemove', this.handleMouseMove)
    document.removeEventListener('keypress', this.handleKeyPress)
    document.removeEventListener('click', this.handleClick)

    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }
  }

  pause(): void {
    this.isPaused = true
  }

  resume(): void {
    this.isPaused = false
  }

  private handleMouseMove = (): void => {
    if (!this.isPaused) {
      this.mouseMovement++
      this.lastActivity = Date.now()
    }
  }

  private handleKeyPress = (): void => {
    if (!this.isPaused) {
      this.keyPresses++
      this.lastActivity = Date.now()
    }
  }

  private handleClick = (): void => {
    if (!this.isPaused && this.onActivity) {
      // Significant activity - trigger screenshot
      if (Date.now() - this.lastActivity > this.activityThreshold) {
        this.onActivity()
      }
    }
  }

  private checkActivity(): void {
    if (this.isPaused) return

    const totalActivity = this.mouseMovement + (this.keyPresses * 10)
    
    if (totalActivity > this.threshold && this.onActivity) {
      this.onActivity()
    }

    // Reset counters
    this.mouseMovement = 0
    this.keyPresses = 0
  }
}

// Types
export interface ScreenshotData {
  id: string
  path: string
  size: number
  triggerType: string
  timestamp?: number
}