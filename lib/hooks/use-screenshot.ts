import { useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ScreenshotProcessor } from '@/lib/recording/screenshot-processor'
import { StorageManager } from '@/lib/recording/storage-manager'
import type { Screenshot } from '@/types'

interface UseScreenshotOptions {
  autoAnalyze?: boolean
  quality?: number
  maxWidth?: number
  maxHeight?: number
  generateThumbnail?: boolean
}

interface UseScreenshotReturn {
  screenshots: Screenshot[]
  isCapturing: boolean
  isProcessing: boolean
  isAnalyzing: boolean
  error: Error | null
  captureScreenshot: () => Promise<Screenshot | null>
  analyzeScreenshot: (screenshotId: string) => Promise<void>
  deleteScreenshot: (screenshotId: string) => Promise<void>
  getScreenshotUrl: (path: string) => string
  downloadScreenshot: (screenshotId: string) => Promise<void>
}

export function useScreenshot(
  sessionId?: string,
  options: UseScreenshotOptions = {}
): UseScreenshotReturn {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [isCapturing, setIsCapturing] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  
  const processorRef = useRef<ScreenshotProcessor | null>(null)
  const storageRef = useRef<StorageManager | null>(null)
  const supabase = createClient()

  // Initialize processor and storage manager
  if (!processorRef.current) {
    processorRef.current = new ScreenshotProcessor()
  }
  if (!storageRef.current) {
    storageRef.current = new StorageManager(supabase)
  }

  // Capture a screenshot
  const captureScreenshot = useCallback(async (): Promise<Screenshot | null> => {
    if (!sessionId) {
      setError(new Error('No active session'))
      return null
    }

    setIsCapturing(true)
    setError(null)

    try {
      // Capture the screen
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
          logicalSurface: true,
          cursor: 'always',
        }
      })

      // Create video element to capture frame
      const video = document.createElement('video')
      video.srcObject = stream
      video.play()

      // Wait for video to be ready
      await new Promise(resolve => {
        video.onloadedmetadata = resolve
      })

      // Create canvas and capture frame
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      
      if (!ctx) {
        throw new Error('Failed to get canvas context')
      }

      ctx.drawImage(video, 0, 0)
      
      // Stop the stream
      stream.getTracks().forEach(track => track.stop())

      // Convert to blob
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          blob => blob ? resolve(blob) : reject(new Error('Failed to create blob')),
          'image/webp',
          options.quality || 0.8
        )
      })

      setIsProcessing(true)

      // Process the screenshot
      const processed = await processorRef.current!.processScreenshot(blob, {
        quality: options.quality,
        maxWidth: options.maxWidth,
        maxHeight: options.maxHeight,
        generateThumbnail: options.generateThumbnail,
      })

      // Upload to storage
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) throw new Error('Not authenticated')

      const filename = `${Date.now()}_screenshot.webp`
      const path = `${authData.user.id}/${sessionId}/${filename}`
      
      const uploadResult = await storageRef.current!.uploadFile(
        processed.blob,
        path,
        'screenshots'
      )

      // Save thumbnail if generated
      let thumbnailPath = null
      if (processed.thumbnail) {
        const thumbFilename = `${Date.now()}_thumb.webp`
        const thumbPath = `${authData.user.id}/${sessionId}/thumbnails/${thumbFilename}`
        
        await storageRef.current!.uploadFile(
          processed.thumbnail,
          thumbPath,
          'screenshots'
        )
        thumbnailPath = thumbPath
      }

      // Create database entry
      const { data: screenshot, error: dbError } = await supabase
        .from('screenshots')
        .insert({
          session_id: sessionId,
          user_id: authData.user.id,
          screenshot_url: uploadResult.path,
          thumbnail_url: thumbnailPath,
          metadata: processed.metadata,
          file_size: processed.metadata.fileSize,
        })
        .select()
        .single()

      if (dbError) throw dbError

      // Auto-analyze if enabled
      if (options.autoAnalyze && screenshot) {
        setIsAnalyzing(true)
        await analyzeScreenshot(screenshot.id)
      }

      // Update state
      setScreenshots(prev => [...prev, screenshot])
      
      return screenshot
    } catch (err) {
      console.error('Screenshot capture error:', err)
      setError(err instanceof Error ? err : new Error('Failed to capture screenshot'))
      return null
    } finally {
      setIsCapturing(false)
      setIsProcessing(false)
      setIsAnalyzing(false)
    }
  }, [sessionId, options, supabase])

  // Analyze a screenshot with AI
  const analyzeScreenshot = useCallback(async (screenshotId: string) => {
    setIsAnalyzing(true)
    setError(null)

    try {
      const response = await fetch('/api/screenshots/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ screenshotId })
      })

      if (!response.ok) {
        throw new Error('Failed to analyze screenshot')
      }

      const result = await response.json()
      
      // Update the screenshot with analysis results
      setScreenshots(prev =>
        prev.map(s =>
          s.id === screenshotId
            ? { ...s, analysis: result.analysis, ai_description: result.description }
            : s
        )
      )
    } catch (err) {
      console.error('Screenshot analysis error:', err)
      setError(err instanceof Error ? err : new Error('Failed to analyze screenshot'))
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  // Delete a screenshot
  const deleteScreenshot = useCallback(async (screenshotId: string) => {
    setError(null)

    try {
      const screenshot = screenshots.find(s => s.id === screenshotId)
      if (!screenshot) throw new Error('Screenshot not found')

      // Delete from storage
      if (screenshot.screenshot_url) {
        await storageRef.current!.deleteFile(screenshot.screenshot_url, 'screenshots')
      }
      if (screenshot.thumbnail_url) {
        await storageRef.current!.deleteFile(screenshot.thumbnail_url, 'screenshots')
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('screenshots')
        .delete()
        .eq('id', screenshotId)

      if (dbError) throw dbError

      // Update state
      setScreenshots(prev => prev.filter(s => s.id !== screenshotId))
    } catch (err) {
      console.error('Screenshot deletion error:', err)
      setError(err instanceof Error ? err : new Error('Failed to delete screenshot'))
    }
  }, [screenshots, supabase])

  // Get public URL for a screenshot
  const getScreenshotUrl = useCallback((path: string): string => {
    return storageRef.current!.getPublicUrl(path, 'screenshots')
  }, [])

  // Download a screenshot
  const downloadScreenshot = useCallback(async (screenshotId: string) => {
    try {
      const screenshot = screenshots.find(s => s.id === screenshotId)
      if (!screenshot || !screenshot.screenshot_url) {
        throw new Error('Screenshot not found')
      }

      const url = getScreenshotUrl(screenshot.screenshot_url)
      
      // Create download link
      const link = document.createElement('a')
      link.href = url
      link.download = `screenshot_${new Date().toISOString()}.webp`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      console.error('Screenshot download error:', err)
      setError(err instanceof Error ? err : new Error('Failed to download screenshot'))
    }
  }, [screenshots, getScreenshotUrl])

  return {
    screenshots,
    isCapturing,
    isProcessing,
    isAnalyzing,
    error,
    captureScreenshot,
    analyzeScreenshot,
    deleteScreenshot,
    getScreenshotUrl,
    downloadScreenshot,
  }
}