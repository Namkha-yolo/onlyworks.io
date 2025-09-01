interface ProcessingOptions {
    quality?: number
    maxWidth?: number
    maxHeight?: number
    format?: 'webp' | 'jpeg' | 'png'
    generateThumbnail?: boolean
    thumbnailSize?: number
    blurSensitiveContent?: boolean
    excludePasswords?: boolean
  }
  
  interface ProcessedImage {
    blob: Blob
    thumbnail?: Blob
    width: number
    height: number
    size: number
    metadata: ImageMetadata
  }
  
  interface ImageMetadata {
    capturedAt: number
    displaySurface?: string
    applications?: string[]
    hasText: boolean
    hasFaces: boolean
    dominantColors: string[]
    brightness: number
    contrast: number
  }
  
  export class ScreenshotProcessor {
    private canvas: HTMLCanvasElement
    private ctx: CanvasRenderingContext2D
    private thumbnailCanvas: HTMLCanvasElement
    private thumbnailCtx: CanvasRenderingContext2D
    private worker: Worker | null = null
  
    constructor() {
      this.canvas = document.createElement('canvas')
      this.ctx = this.canvas.getContext('2d', { 
        willReadFrequently: true,
        alpha: false 
      })!
      
      this.thumbnailCanvas = document.createElement('canvas')
      this.thumbnailCtx = this.thumbnailCanvas.getContext('2d', {
        willReadFrequently: true,
        alpha: false
      })!
  
      // Initialize Web Worker for heavy processing if available
      if (typeof Worker !== 'undefined') {
        try {
          this.worker = new Worker(new URL('./screenshot.worker.ts', import.meta.url))
        } catch (error) {
          console.warn('Web Worker not available, using main thread')
        }
      }
    }
  
    async processScreenshot(
      imageSource: HTMLVideoElement | HTMLCanvasElement | Blob | ImageBitmap,
      options: ProcessingOptions = {}
    ): Promise<ProcessedImage> {
      const {
        quality = 0.8,
        maxWidth = 1920,
        maxHeight = 1080,
        format = 'webp',
        generateThumbnail = true,
        thumbnailSize = 320,
        blurSensitiveContent = false,
        excludePasswords = false
      } = options
  
      try {
        // Convert source to ImageBitmap for consistent processing
        let imageBitmap: ImageBitmap
        
        if (imageSource instanceof Blob) {
          imageBitmap = await createImageBitmap(imageSource)
        } else if (imageSource instanceof ImageBitmap) {
          imageBitmap = imageSource
        } else {
          // For video or canvas elements
          const tempCanvas = document.createElement('canvas')
          const tempCtx = tempCanvas.getContext('2d')!
          
          if (imageSource instanceof HTMLVideoElement) {
            tempCanvas.width = imageSource.videoWidth
            tempCanvas.height = imageSource.videoHeight
          } else {
            tempCanvas.width = imageSource.width
            tempCanvas.height = imageSource.height
          }
          
          tempCtx.drawImage(imageSource, 0, 0)
          imageBitmap = await createImageBitmap(tempCanvas)
        }
  
        // Calculate dimensions maintaining aspect ratio
        const { width, height } = this.calculateDimensions(
          imageBitmap.width,
          imageBitmap.height,
          maxWidth,
          maxHeight
        )
  
        // Set canvas dimensions
        this.canvas.width = width
        this.canvas.height = height
  
        // Draw and process image
        this.ctx.drawImage(imageBitmap, 0, 0, width, height)
  
        // Apply privacy filters
        if (blurSensitiveContent || excludePasswords) {
          await this.applyPrivacyFilters(this.ctx, {
            blurSensitive: blurSensitiveContent,
            excludePasswords
          })
        }
  
        // Extract metadata
        const metadata = await this.extractMetadata(this.ctx, width, height)
  
        // Create main blob
        const blob = await this.canvasToBlob(this.canvas, format, quality)
  
        // Generate thumbnail if requested
        let thumbnail: Blob | undefined
        if (generateThumbnail) {
          thumbnail = await this.generateThumbnail(
            imageBitmap,
            thumbnailSize,
            format,
            quality
          )
        }
  
        // Clean up
        imageBitmap.close()
  
        return {
          blob,
          thumbnail,
          width,
          height,
          size: blob.size,
          metadata
        }
      } catch (error) {
        console.error('Screenshot processing error:', error)
        throw error
      }
    }
  
    private calculateDimensions(
      originalWidth: number,
      originalHeight: number,
      maxWidth: number,
      maxHeight: number
    ): { width: number; height: number } {
      let width = originalWidth
      let height = originalHeight
  
      // Scale down if necessary
      if (width > maxWidth || height > maxHeight) {
        const aspectRatio = width / height
        
        if (width > maxWidth) {
          width = maxWidth
          height = Math.round(width / aspectRatio)
        }
        
        if (height > maxHeight) {
          height = maxHeight
          width = Math.round(height * aspectRatio)
        }
      }
  
      return { width, height }
    }
  
    private async applyPrivacyFilters(
      ctx: CanvasRenderingContext2D,
      options: { blurSensitive?: boolean; excludePasswords?: boolean }
    ): Promise<void> {
      const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
      
      // Detect sensitive regions (simplified - in production, use ML models)
      const sensitiveRegions = await this.detectSensitiveRegions(imageData)
  
      // Apply blur to sensitive regions
      if (options.blurSensitive && sensitiveRegions.length > 0) {
        for (const region of sensitiveRegions) {
          this.applyBlur(ctx, region)
        }
      }
  
      // Detect and obscure password fields
      if (options.excludePasswords) {
        const passwordRegions = await this.detectPasswordFields(imageData)
        for (const region of passwordRegions) {
          this.obscureRegion(ctx, region)
        }
      }
    }
  
    private async detectSensitiveRegions(
      imageData: ImageData
    ): Promise<Region[]> {
      // Simplified detection - in production, use OCR and pattern matching
      const regions: Region[] = []
      
      // This would typically use:
      // - OCR to detect text
      // - Pattern matching for emails, SSNs, credit cards
      // - Face detection for personal photos
      // - etc.
  
      return regions
    }
  
    private async detectPasswordFields(
      imageData: ImageData
    ): Promise<Region[]> {
      // Detect password input fields
      // This would use visual pattern recognition to identify:
      // - Password dots/asterisks
      // - Password field UI patterns
      // - Common password manager overlays
      
      return []
    }
  
    private applyBlur(ctx: CanvasRenderingContext2D, region: Region): void {
      // Save current context
      ctx.save()
      
      // Apply blur filter to region
      ctx.filter = 'blur(10px)'
      
      // Get region image data
      const regionData = ctx.getImageData(region.x, region.y, region.width, region.height)
      
      // Put blurred data back
      ctx.putImageData(regionData, region.x, region.y)
      
      // Restore context
      ctx.restore()
    }
  
    private obscureRegion(ctx: CanvasRenderingContext2D, region: Region): void {
      ctx.fillStyle = '#000000'
      ctx.fillRect(region.x, region.y, region.width, region.height)
    }
  
    private async extractMetadata(
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number
    ): Promise<ImageMetadata> {
      const imageData = ctx.getImageData(0, 0, width, height)
      
      // Extract dominant colors
      const dominantColors = this.extractDominantColors(imageData)
      
      // Calculate brightness and contrast
      const { brightness, contrast } = this.calculateImageStats(imageData)
      
      // Detect content types
      const hasText = await this.detectText(imageData)
      const hasFaces = await this.detectFaces(imageData)
  
      return {
        capturedAt: Date.now(),
        dominantColors,
        brightness,
        contrast,
        hasText,
        hasFaces,
        applications: [] // Would be populated by window detection
      }
    }
  
    private extractDominantColors(imageData: ImageData): string[] {
      const colorMap = new Map<string, number>()
      const data = imageData.data
      const sampleRate = 10 // Sample every 10th pixel for performance
  
      for (let i = 0; i < data.length; i += 4 * sampleRate) {
        const r = Math.round(data[i] / 32) * 32     // Quantize to reduce colors
        const g = Math.round(data[i + 1] / 32) * 32
        const b = Math.round(data[i + 2] / 32) * 32
        
        const color = `rgb(${r},${g},${b})`
        colorMap.set(color, (colorMap.get(color) || 0) + 1)
      }
  
      // Sort by frequency and return top 5
      return Array.from(colorMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([color]) => color)
    }
  
    private calculateImageStats(
      imageData: ImageData
    ): { brightness: number; contrast: number } {
      const data = imageData.data
      let sum = 0
      let min = 255
      let max = 0
  
      for (let i = 0; i < data.length; i += 4) {
        // Calculate luminance
        const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        sum += luminance
        min = Math.min(min, luminance)
        max = Math.max(max, luminance)
      }
  
      const pixelCount = data.length / 4
      const brightness = sum / pixelCount / 255 // Normalize to 0-1
      const contrast = (max - min) / 255 // Normalize to 0-1
  
      return { 
        brightness: Math.round(brightness * 100),
        contrast: Math.round(contrast * 100)
      }
    }
  
    private async detectText(imageData: ImageData): Promise<boolean> {
      // Simplified text detection
      // In production, use OCR library like Tesseract.js
      
      // Look for patterns that suggest text:
      // - High contrast areas
      // - Horizontal line patterns
      // - Regular spacing
      
      const { contrast } = this.calculateImageStats(imageData)
      return contrast > 30 // High contrast suggests text
    }
  
    private async detectFaces(imageData: ImageData): Promise<boolean> {
      // Simplified face detection
      // In production, use face detection API or library
      
      return false
    }
  
    private async generateThumbnail(
      source: ImageBitmap,
      size: number,
      format: string,
      quality: number
    ): Promise<Blob> {
      const aspectRatio = source.width / source.height
      let width = size
      let height = size
  
      if (aspectRatio > 1) {
        height = Math.round(size / aspectRatio)
      } else {
        width = Math.round(size * aspectRatio)
      }
  
      this.thumbnailCanvas.width = width
      this.thumbnailCanvas.height = height
      
      this.thumbnailCtx.drawImage(source, 0, 0, width, height)
      
      return this.canvasToBlob(this.thumbnailCanvas, format, quality)
    }
  
    private canvasToBlob(
      canvas: HTMLCanvasElement,
      format: string,
      quality: number
    ): Promise<Blob> {
      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Failed to create blob'))
          },
          `image/${format}`,
          quality
        )
      })
    }
  
    async compressImage(
      blob: Blob,
      targetSize: number,
      minQuality: number = 0.3
    ): Promise<Blob> {
      if (blob.size <= targetSize) return blob
  
      let quality = 0.9
      let compressedBlob = blob
  
      while (compressedBlob.size > targetSize && quality > minQuality) {
        const imageBitmap = await createImageBitmap(blob)
        
        this.canvas.width = imageBitmap.width
        this.canvas.height = imageBitmap.height
        this.ctx.drawImage(imageBitmap, 0, 0)
        
        compressedBlob = await this.canvasToBlob(this.canvas, 'webp', quality)
        quality -= 0.1
        
        imageBitmap.close()
      }
  
      return compressedBlob
    }
  
    destroy(): void {
      if (this.worker) {
        this.worker.terminate()
        this.worker = null
      }
    }
  }
  
  // Helper types
  interface Region {
    x: number
    y: number
    width: number
    height: number
  }
  
  // Singleton instance
  let processorInstance: ScreenshotProcessor | null = null
  
  export function getScreenshotProcessor(): ScreenshotProcessor {
    if (!processorInstance) {
      processorInstance = new ScreenshotProcessor()
    }
    return processorInstance
  }
  
  // Utility functions
  export async function captureVisibleTab(): Promise<Blob | null> {
    try {
      // For Chrome extensions or Electron apps
      // @ts-ignore
      if (chrome?.tabs?.captureVisibleTab) {
        return new Promise((resolve) => {
          // @ts-ignore
          chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl: string) => {
            fetch(dataUrl)
              .then(res => res.blob())
              .then(resolve)
              .catch(() => resolve(null))
          })
        })
      }
      return null
    } catch {
      return null
    }
  }
  
  export function dataURLToBlob(dataURL: string): Blob {
    const parts = dataURL.split(',')
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png'
    const bstr = atob(parts[1])
    const n = bstr.length
    const u8arr = new Uint8Array(n)
    
    for (let i = 0; i < n; i++) {
      u8arr[i] = bstr.charCodeAt(i)
    }
    
    return new Blob([u8arr], { type: mime })
  }