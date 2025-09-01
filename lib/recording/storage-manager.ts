import { createClient } from '@/lib/supabase/client'
import type { SupabaseClient } from '@supabase/supabase-js'

interface StorageConfig {
  bucket: string
  maxFileSize: number
  allowedTypes: string[]
  pathStructure: 'flat' | 'hierarchical'
  compression: boolean
  encryption: boolean
}

interface UploadOptions {
  path?: string
  contentType?: string
  cacheControl?: string
  upsert?: boolean
  metadata?: Record<string, any>
}

interface StorageStats {
  totalSize: number
  fileCount: number
  averageFileSize: number
  largestFile: FileInfo | null
  oldestFile: FileInfo | null
}

interface FileInfo {
  name: string
  size: number
  type: string
  lastModified: Date
  url?: string
}

interface QuotaInfo {
  used: number
  limit: number
  percentage: number
  remaining: number
}

export class StorageManager {
  private supabase: SupabaseClient
  private config: StorageConfig
  private uploadQueue: Map<string, UploadTask> = new Map()
  private downloadCache: Map<string, Blob> = new Map()
  private cacheSize = 0
  private maxCacheSize = 100 * 1024 * 1024 // 100MB

  constructor(config?: Partial<StorageConfig>) {
    this.supabase = createClient()
    this.config = {
      bucket: config?.bucket || 'screenshots',
      maxFileSize: config?.maxFileSize || 10 * 1024 * 1024, // 10MB
      allowedTypes: config?.allowedTypes || ['image/webp', 'image/jpeg', 'image/png'],
      pathStructure: config?.pathStructure || 'hierarchical',
      compression: config?.compression ?? true,
      encryption: config?.encryption ?? false
    }
  }

  async upload(
    file: File | Blob,
    userId: string,
    sessionId?: string,
    options?: UploadOptions
  ): Promise<UploadResult> {
    try {
      // Validate file
      this.validateFile(file)

      // Generate path
      const path = options?.path || this.generatePath(userId, sessionId, file)

      // Process file (compress if needed)
      const processedFile = await this.processFile(file)

      // Check quota
      const quota = await this.checkUserQuota(userId)
      if (quota.percentage >= 100) {
        throw new Error('Storage quota exceeded')
      }

      // Create upload task
      const task = new UploadTask(
        processedFile,
        path,
        options,
        this.supabase,
        this.config.bucket
      )

      // Add to queue
      this.uploadQueue.set(task.id, task)

      // Execute upload
      const result = await task.execute()

      // Remove from queue
      this.uploadQueue.delete(task.id)

      // Update usage tracking
      await this.updateUsageTracking(userId, file.size)

      return result
    } catch (error) {
      console.error('Upload error:', error)
      throw error
    }
  }

  async uploadBatch(
    files: Array<File | Blob>,
    userId: string,
    sessionId?: string,
    options?: UploadOptions
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = []
    const batchSize = 5 // Upload 5 files concurrently

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize)
      
      const promises = batch.map(file => 
        this.upload(file, userId, sessionId, options)
          .catch(error => ({ 
            success: false, 
            error: error.message 
          } as UploadResult))
      )

      const batchResults = await Promise.all(promises)
      results.push(...batchResults)
    }

    return results
  }

  async download(path: string, useCache = true): Promise<Blob | null> {
    try {
      // Check cache first
      if (useCache && this.downloadCache.has(path)) {
        return this.downloadCache.get(path)!
      }

      // Download from storage
      const { data, error } = await this.supabase.storage
        .from(this.config.bucket)
        .download(path)

      if (error) {
        console.error('Download error:', error)
        return null
      }

      // Add to cache if small enough
      if (data.size < this.maxCacheSize / 10) {
        this.addToCache(path, data)
      }

      return data
    } catch (error) {
      console.error('Download error:', error)
      return null
    }
  }

  async delete(paths: string | string[]): Promise<boolean> {
    try {
      const pathArray = Array.isArray(paths) ? paths : [paths]
      
      const { error } = await this.supabase.storage
        .from(this.config.bucket)
        .remove(pathArray)

      if (error) {
        console.error('Delete error:', error)
        return false
      }

      // Remove from cache
      pathArray.forEach(path => this.downloadCache.delete(path))

      return true
    } catch (error) {
      console.error('Delete error:', error)
      return false
    }
  }

  async getPublicUrl(path: string): Promise<string> {
    const { data } = this.supabase.storage
      .from(this.config.bucket)
      .getPublicUrl(path)

    return data.publicUrl
  }

  async createSignedUrl(path: string, expiresIn = 3600): Promise<string | null> {
    const { data, error } = await this.supabase.storage
      .from(this.config.bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      console.error('Signed URL error:', error)
      return null
    }

    return data.signedUrl
  }

  async listFiles(
    prefix: string,
    options?: {
      limit?: number
      offset?: number
      sortBy?: 'name' | 'created_at' | 'updated_at'
    }
  ): Promise<FileInfo[]> {
    const { data, error } = await this.supabase.storage
      .from(this.config.bucket)
      .list(prefix, {
        limit: options?.limit || 100,
        offset: options?.offset || 0,
        sortBy: options?.sortBy ? { column: options.sortBy, order: 'desc' } : undefined
      })

    if (error) {
      console.error('List files error:', error)
      return []
    }

    return (data || []).map(file => ({
      name: file.name,
      size: file.metadata?.size || 0,
      type: file.metadata?.mimetype || 'unknown',
      lastModified: new Date(file.updated_at || file.created_at)
    }))
  }

  async getStorageStats(userId: string): Promise<StorageStats> {
    const files = await this.listFiles(userId)
    
    if (files.length === 0) {
      return {
        totalSize: 0,
        fileCount: 0,
        averageFileSize: 0,
        largestFile: null,
        oldestFile: null
      }
    }

    const totalSize = files.reduce((sum, file) => sum + file.size, 0)
    const largestFile = files.reduce((largest, file) => 
      file.size > (largest?.size || 0) ? file : largest
    , files[0])
    const oldestFile = files.reduce((oldest, file) => 
      file.lastModified < oldest.lastModified ? file : oldest
    , files[0])

    return {
      totalSize,
      fileCount: files.length,
      averageFileSize: Math.round(totalSize / files.length),
      largestFile,
      oldestFile
    }
  }

  async checkUserQuota(userId: string): Promise<QuotaInfo> {
    // Get user's subscription tier
    const { data: user } = await this.supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', userId)
      .single()

    // Define quota limits (in bytes)
    const quotaLimits = {
      free: 1 * 1024 * 1024 * 1024,    // 1GB
      pro: 25 * 1024 * 1024 * 1024,    // 25GB
      team: 100 * 1024 * 1024 * 1024   // 100GB
    }

    const limit = quotaLimits[user?.subscription_tier || 'free']

    // Get current usage
    const stats = await this.getStorageStats(userId)
    const used = stats.totalSize

    return {
      used,
      limit,
      percentage: Math.round((used / limit) * 100),
      remaining: Math.max(0, limit - used)
    }
  }

  async cleanupOldFiles(
    userId: string,
    daysToKeep: number
  ): Promise<CleanupResult> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

    const files = await this.listFiles(userId)
    const filesToDelete = files.filter(file => 
      file.lastModified < cutoffDate
    )

    if (filesToDelete.length === 0) {
      return {
        deletedCount: 0,
        freedSpace: 0,
        errors: []
      }
    }

    const paths = filesToDelete.map(file => `${userId}/${file.name}`)
    const success = await this.delete(paths)

    const freedSpace = filesToDelete.reduce((sum, file) => sum + file.size, 0)

    return {
      deletedCount: success ? filesToDelete.length : 0,
      freedSpace: success ? freedSpace : 0,
      errors: success ? [] : ['Failed to delete files']
    }
  }

  private validateFile(file: File | Blob): void {
    // Check file size
    if (file.size > this.config.maxFileSize) {
      throw new Error(
        `File too large. Maximum size is ${this.formatBytes(this.config.maxFileSize)}`
      )
    }

    // Check file type
    if (!this.config.allowedTypes.includes(file.type)) {
      throw new Error(
        `Invalid file type. Allowed types: ${this.config.allowedTypes.join(', ')}`
      )
    }
  }

  private generatePath(
    userId: string,
    sessionId?: string,
    file: File | Blob
  ): string {
    const timestamp = Date.now()
    const ext = this.getFileExtension(file)

    if (this.config.pathStructure === 'hierarchical' && sessionId) {
      return `${userId}/${sessionId}/${timestamp}.${ext}`
    }

    return `${userId}/${timestamp}.${ext}`
  }

  private getFileExtension(file: File | Blob): string {
    const typeMap: Record<string, string> = {
      'image/webp': 'webp',
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif'
    }

    return typeMap[file.type] || 'bin'
  }

  private async processFile(file: File | Blob): Promise<Blob> {
    if (!this.config.compression) {
      return file
    }

    // Only compress images
    if (!file.type.startsWith('image/')) {
      return file
    }

    // Use the screenshot processor for compression
    const { getScreenshotProcessor } = await import('./screenshot-processor')
    const processor = getScreenshotProcessor()

    const targetSize = this.config.maxFileSize / 2 // Aim for 50% of max size
    return processor.compressImage(file, targetSize)
  }

  private addToCache(path: string, blob: Blob): void {
    // Check cache size limit
    if (this.cacheSize + blob.size > this.maxCacheSize) {
      this.clearOldestFromCache()
    }

    this.downloadCache.set(path, blob)
    this.cacheSize += blob.size
  }

  private clearOldestFromCache(): void {
    if (this.downloadCache.size === 0) return

    // Remove first item (oldest)
    const firstKey = this.downloadCache.keys().next().value
    const firstValue = this.downloadCache.get(firstKey)
    
    if (firstValue) {
      this.cacheSize -= firstValue.size
      this.downloadCache.delete(firstKey)
    }
  }

  private async updateUsageTracking(userId: string, bytes: number): Promise<void> {
    const today = new Date().toISOString().split('T')[0]
    const mb = Math.round(bytes / (1024 * 1024))

    await this.supabase.rpc('increment_usage', {
      p_user_id: userId,
      p_date: today,
      p_storage_mb: mb
    })
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  clearCache(): void {
    this.downloadCache.clear()
    this.cacheSize = 0
  }

  getCacheInfo(): { size: number; count: number } {
    return {
      size: this.cacheSize,
      count: this.downloadCache.size
    }
  }
}

// Upload Task
class UploadTask {
  id: string
  private file: Blob
  private path: string
  private options?: UploadOptions
  private supabase: SupabaseClient
  private bucket: string
  private progress = 0
  private abortController?: AbortController

  constructor(
    file: Blob,
    path: string,
    options: UploadOptions | undefined,
    supabase: SupabaseClient,
    bucket: string
  ) {
    this.id = `upload-${Date.now()}-${Math.random()}`
    this.file = file
    this.path = path
    this.options = options
    this.supabase = supabase
    this.bucket = bucket
  }

  async execute(): Promise<UploadResult> {
    this.abortController = new AbortController()

    try {
      const { data, error } = await this.supabase.storage
        .from(this.bucket)
        .upload(this.path, this.file, {
          contentType: this.options?.contentType || this.file.type,
          cacheControl: this.options?.cacheControl || '3600',
          upsert: this.options?.upsert ?? false
        })

      if (error) throw error

      return {
        success: true,
        path: data.path,
        size: this.file.size,
        id: data.id
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  abort(): void {
    this.abortController?.abort()
  }

  getProgress(): number {
    return this.progress
  }
}

// Types
interface UploadResult {
  success: boolean
  path?: string
  size?: number
  id?: string
  error?: string
}

interface CleanupResult {
  deletedCount: number
  freedSpace: number
  errors: string[]
}

// Singleton instance
let storageInstance: StorageManager | null = null

export function getStorageManager(config?: Partial<StorageConfig>): StorageManager {
  if (!storageInstance) {
    storageInstance = new StorageManager(config)
  }
  return storageInstance
}