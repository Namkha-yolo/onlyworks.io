// workers/screenshot-worker.js

/**
 * Web Worker for processing screenshots in the background
 * Handles image compression, analysis preparation, and caching
 */

// ============================================================================
// Constants
// ============================================================================

const COMPRESSION_QUALITY = 0.85;
const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1080;
const THUMBNAIL_WIDTH = 320;
const THUMBNAIL_HEIGHT = 180;
const CACHE_NAME = 'screenshot-cache-v1';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Supported image formats
const SUPPORTED_FORMATS = ['image/png', 'image/jpeg', 'image/webp'];

// ============================================================================
// Message Handler
// ============================================================================

self.addEventListener('message', async (event) => {
  const { type, payload, id } = event.data;

  try {
    let result;

    switch (type) {
      case 'PROCESS_SCREENSHOT':
        result = await processScreenshot(payload);
        break;
      
      case 'COMPRESS_IMAGE':
        result = await compressImage(payload);
        break;
      
      case 'GENERATE_THUMBNAIL':
        result = await generateThumbnail(payload);
        break;
      
      case 'BATCH_PROCESS':
        result = await batchProcess(payload);
        break;
      
      case 'ANALYZE_IMAGE':
        result = await analyzeImage(payload);
        break;
      
      case 'CACHE_SCREENSHOT':
        result = await cacheScreenshot(payload);
        break;
      
      case 'GET_CACHED_SCREENSHOT':
        result = await getCachedScreenshot(payload);
        break;
      
      case 'CLEAR_CACHE':
        result = await clearCache();
        break;
      
      case 'EXTRACT_METADATA':
        result = await extractMetadata(payload);
        break;
      
      default:
        throw new Error(`Unknown message type: ${type}`);
    }

    // Send success response
    self.postMessage({
      type: 'SUCCESS',
      payload: result,
      id,
    });
  } catch (error) {
    // Send error response
    self.postMessage({
      type: 'ERROR',
      payload: {
        message: error.message,
        stack: error.stack,
      },
      id,
    });
  }
});

// ============================================================================
// Screenshot Processing
// ============================================================================

/**
 * Process a screenshot with compression and thumbnail generation
 */
async function processScreenshot(payload) {
  const { imageData, options = {} } = payload;
  
  // Validate input
  if (!imageData) {
    throw new Error('No image data provided');
  }

  const startTime = performance.now();
  
  // Convert base64 to blob if needed
  const blob = await dataToBlob(imageData);
  
  // Compress the image
  const compressed = await compressImage({
    blob,
    quality: options.quality || COMPRESSION_QUALITY,
    maxWidth: options.maxWidth || MAX_WIDTH,
    maxHeight: options.maxHeight || MAX_HEIGHT,
  });
  
  // Generate thumbnail
  const thumbnail = await generateThumbnail({
    blob: compressed.blob,
    width: options.thumbnailWidth || THUMBNAIL_WIDTH,
    height: options.thumbnailHeight || THUMBNAIL_HEIGHT,
  });
  
  // Extract metadata
  const metadata = await extractMetadata({ blob: compressed.blob });
  
  // Calculate processing time
  const processingTime = performance.now() - startTime;
  
  // Cache if requested
  if (options.cache) {
    await cacheScreenshot({
      id: options.id || generateId(),
      compressed: compressed.dataUrl,
      thumbnail: thumbnail.dataUrl,
      metadata,
    });
  }
  
  return {
    original: {
      size: blob.size,
      type: blob.type,
    },
    compressed: {
      dataUrl: compressed.dataUrl,
      blob: compressed.blob,
      size: compressed.size,
      compressionRatio: compressed.compressionRatio,
    },
    thumbnail: {
      dataUrl: thumbnail.dataUrl,
      blob: thumbnail.blob,
      size: thumbnail.size,
    },
    metadata,
    processingTime,
  };
}

/**
 * Compress an image
 */
async function compressImage(payload) {
  const { blob, quality = COMPRESSION_QUALITY, maxWidth = MAX_WIDTH, maxHeight = MAX_HEIGHT } = payload;
  
  // Create image bitmap
  const bitmap = await createImageBitmap(blob);
  
  // Calculate new dimensions
  let { width, height } = calculateDimensions(
    bitmap.width,
    bitmap.height,
    maxWidth,
    maxHeight
  );
  
  // Create canvas
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Set quality settings
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  
  // Draw and compress
  ctx.drawImage(bitmap, 0, 0, width, height);
  
  // Convert to blob
  const compressedBlob = await canvas.convertToBlob({
    type: 'image/webp',
    quality,
  });
  
  // Convert to data URL
  const dataUrl = await blobToDataUrl(compressedBlob);
  
  // Calculate compression ratio
  const originalSize = blob.size;
  const compressedSize = compressedBlob.size;
  const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(2);
  
  return {
    blob: compressedBlob,
    dataUrl,
    size: compressedSize,
    width,
    height,
    compressionRatio: parseFloat(compressionRatio),
  };
}

/**
 * Generate thumbnail
 */
async function generateThumbnail(payload) {
  const { blob, width = THUMBNAIL_WIDTH, height = THUMBNAIL_HEIGHT } = payload;
  
  // Create image bitmap
  const bitmap = await createImageBitmap(blob);
  
  // Create canvas for thumbnail
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Calculate crop dimensions for center crop
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const scaledWidth = bitmap.width * scale;
  const scaledHeight = bitmap.height * scale;
  const x = (width - scaledWidth) / 2;
  const y = (height - scaledHeight) / 2;
  
  // Draw thumbnail with center crop
  ctx.drawImage(bitmap, x, y, scaledWidth, scaledHeight);
  
  // Add slight vignette effect
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    Math.max(width, height) / 2
  );
  gradient.addColorStop(0.7, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.1)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  // Convert to blob
  const thumbnailBlob = await canvas.convertToBlob({
    type: 'image/jpeg',
    quality: 0.8,
  });
  
  // Convert to data URL
  const dataUrl = await blobToDataUrl(thumbnailBlob);
  
  return {
    blob: thumbnailBlob,
    dataUrl,
    size: thumbnailBlob.size,
    width,
    height,
  };
}

/**
 * Batch process multiple screenshots
 */
async function batchProcess(payload) {
  const { screenshots, options = {} } = payload;
  const results = [];
  const errors = [];
  
  for (let i = 0; i < screenshots.length; i++) {
    try {
      const result = await processScreenshot({
        imageData: screenshots[i],
        options: {
          ...options,
          id: `batch-${i}-${Date.now()}`,
        },
      });
      
      results.push({
        index: i,
        success: true,
        data: result,
      });
      
      // Report progress
      self.postMessage({
        type: 'PROGRESS',
        payload: {
          current: i + 1,
          total: screenshots.length,
          percentage: ((i + 1) / screenshots.length) * 100,
        },
      });
    } catch (error) {
      errors.push({
        index: i,
        error: error.message,
      });
      
      results.push({
        index: i,
        success: false,
        error: error.message,
      });
    }
  }
  
  return {
    results,
    errors,
    processed: results.filter(r => r.success).length,
    failed: errors.length,
    total: screenshots.length,
  };
}

// ============================================================================
// Image Analysis
// ============================================================================

/**
 * Analyze image for productivity tracking
 */
async function analyzeImage(payload) {
  const { blob } = payload;
  
  // Create image bitmap
  const bitmap = await createImageBitmap(blob);
  
  // Create canvas for analysis
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0);
  
  // Get image data
  const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  const pixels = imageData.data;
  
  // Analyze colors
  const colorAnalysis = analyzeColors(pixels);
  
  // Detect regions of interest
  const regions = detectRegions(imageData);
  
  // Calculate image metrics
  const metrics = calculateImageMetrics(imageData);
  
  // Detect UI elements
  const uiElements = detectUIElements(imageData);
  
  return {
    dimensions: {
      width: bitmap.width,
      height: bitmap.height,
    },
    colorAnalysis,
    regions,
    metrics,
    uiElements,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Analyze color distribution
 */
function analyzeColors(pixels) {
  const colorMap = new Map();
  const totalPixels = pixels.length / 4;
  
  // Sample every 10th pixel for performance
  for (let i = 0; i < pixels.length; i += 40) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    
    // Convert to hex
    const hex = rgbToHex(r, g, b);
    
    colorMap.set(hex, (colorMap.get(hex) || 0) + 1);
  }
  
  // Get dominant colors
  const sortedColors = Array.from(colorMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  // Calculate brightness
  let totalBrightness = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
    totalBrightness += brightness;
  }
  const averageBrightness = totalBrightness / totalPixels;
  
  return {
    dominantColors: sortedColors.map(([color, count]) => ({
      color,
      percentage: (count * 10 / totalPixels) * 100,
    })),
    averageBrightness: averageBrightness / 255,
    isDark: averageBrightness < 128,
  };
}

/**
 * Detect regions of interest
 */
function detectRegions(imageData) {
  const { width, height, data } = imageData;
  const regions = [];
  
  // Simple edge detection for region boundaries
  const edges = detectEdges(data, width, height);
  
  // Find connected components (simplified)
  const visited = new Set();
  
  for (let y = 0; y < height; y += 50) {
    for (let x = 0; x < width; x += 50) {
      const index = y * width + x;
      
      if (!visited.has(index) && edges[index] > 128) {
        const region = floodFill(edges, width, height, x, y, visited);
        
        if (region.pixels > 100) {
          regions.push({
            x: region.minX,
            y: region.minY,
            width: region.maxX - region.minX,
            height: region.maxY - region.minY,
            pixels: region.pixels,
          });
        }
      }
    }
  }
  
  return regions.slice(0, 10); // Limit to 10 regions
}

/**
 * Simple edge detection
 */
function detectEdges(data, width, height) {
  const edges = new Uint8ClampedArray(width * height);
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      
      // Sobel operator (simplified)
      const gx = 
        -1 * data[idx - 4 - width * 4] +
        -2 * data[idx - 4] +
        -1 * data[idx - 4 + width * 4] +
        1 * data[idx + 4 - width * 4] +
        2 * data[idx + 4] +
        1 * data[idx + 4 + width * 4];
      
      const gy = 
        -1 * data[idx - width * 4 - 4] +
        -2 * data[idx - width * 4] +
        -1 * data[idx - width * 4 + 4] +
        1 * data[idx + width * 4 - 4] +
        2 * data[idx + width * 4] +
        1 * data[idx + width * 4 + 4];
      
      const magnitude = Math.sqrt(gx * gx + gy * gy);
      edges[y * width + x] = Math.min(255, magnitude);
    }
  }
  
  return edges;
}

/**
 * Flood fill algorithm for region detection
 */
function floodFill(edges, width, height, startX, startY, visited) {
  const stack = [[startX, startY]];
  const region = {
    minX: startX,
    maxX: startX,
    minY: startY,
    maxY: startY,
    pixels: 0,
  };
  
  while (stack.length > 0) {
    const [x, y] = stack.pop();
    const index = y * width + x;
    
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    if (visited.has(index)) continue;
    if (edges[index] < 128) continue;
    
    visited.add(index);
    region.pixels++;
    region.minX = Math.min(region.minX, x);
    region.maxX = Math.max(region.maxX, x);
    region.minY = Math.min(region.minY, y);
    region.maxY = Math.max(region.maxY, y);
    
    // Add neighbors
    stack.push([x + 1, y]);
    stack.push([x - 1, y]);
    stack.push([x, y + 1]);
    stack.push([x, y - 1]);
  }
  
  return region;
}

/**
 * Calculate image metrics
 */
function calculateImageMetrics(imageData) {
  const { width, height, data } = imageData;
  const totalPixels = width * height;
  
  let contrast = 0;
  let sharpness = 0;
  let noise = 0;
  
  // Calculate metrics (simplified)
  for (let i = 0; i < data.length; i += 4) {
    const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
    
    if (i > 0) {
      const prevBrightness = (data[i - 4] + data[i - 3] + data[i - 2]) / 3;
      const diff = Math.abs(brightness - prevBrightness);
      
      contrast += diff;
      
      if (diff > 30) sharpness++;
      if (diff > 100) noise++;
    }
  }
  
  return {
    contrast: contrast / totalPixels / 255,
    sharpness: sharpness / totalPixels,
    noise: noise / totalPixels,
    aspectRatio: width / height,
    resolution: `${width}x${height}`,
    megapixels: (totalPixels / 1000000).toFixed(2),
  };
}

/**
 * Detect UI elements
 */
function detectUIElements(imageData) {
  const elements = {
    buttons: 0,
    textBlocks: 0,
    images: 0,
    windows: 0,
  };
  
  // This is a simplified detection
  // In production, you'd use more sophisticated algorithms
  const regions = detectRegions(imageData);
  
  regions.forEach(region => {
    const aspectRatio = region.width / region.height;
    
    if (aspectRatio > 2 && aspectRatio < 5 && region.height < 100) {
      elements.buttons++;
    } else if (aspectRatio > 5) {
      elements.textBlocks++;
    } else if (aspectRatio > 0.8 && aspectRatio < 1.2) {
      elements.images++;
    } else if (region.width > imageData.width * 0.3) {
      elements.windows++;
    }
  });
  
  return elements;
}

// ============================================================================
// Caching
// ============================================================================

/**
 * Cache screenshot
 */
async function cacheScreenshot(payload) {
  const { id, compressed, thumbnail, metadata } = payload;
  
  try {
    const cache = await caches.open(CACHE_NAME);
    
    const cacheData = {
      id,
      compressed,
      thumbnail,
      metadata,
      timestamp: Date.now(),
    };
    
    const response = new Response(JSON.stringify(cacheData), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `max-age=${CACHE_DURATION / 1000}`,
      },
    });
    
    await cache.put(`/screenshot/${id}`, response);
    
    return { cached: true, id };
  } catch (error) {
    console.error('Cache error:', error);
    return { cached: false, error: error.message };
  }
}

/**
 * Get cached screenshot
 */
async function getCachedScreenshot(payload) {
  const { id } = payload;
  
  try {
    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(`/screenshot/${id}`);
    
    if (!response) {
      return { found: false };
    }
    
    const data = await response.json();
    
    // Check if cache is expired
    if (Date.now() - data.timestamp > CACHE_DURATION) {
      await cache.delete(`/screenshot/${id}`);
      return { found: false, reason: 'expired' };
    }
    
    return {
      found: true,
      data,
    };
  } catch (error) {
    console.error('Cache retrieval error:', error);
    return { found: false, error: error.message };
  }
}

/**
 * Clear cache
 */
async function clearCache() {
  try {
    const deleted = await caches.delete(CACHE_NAME);
    return { cleared: deleted };
  } catch (error) {
    console.error('Cache clear error:', error);
    return { cleared: false, error: error.message };
  }
}

// ============================================================================
// Metadata Extraction
// ============================================================================

/**
 * Extract metadata from image
 */
async function extractMetadata(payload) {
  const { blob } = payload;
  
  return {
    size: blob.size,
    type: blob.type,
    lastModified: blob.lastModified || Date.now(),
    dimensions: await getImageDimensions(blob),
    checksum: await calculateChecksum(blob),
  };
}

/**
 * Get image dimensions
 */
async function getImageDimensions(blob) {
  const bitmap = await createImageBitmap(blob);
  return {
    width: bitmap.width,
    height: bitmap.height,
  };
}

/**
 * Calculate checksum
 */
async function calculateChecksum(blob) {
  const buffer = await blob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert data to blob
 */
async function dataToBlob(data) {
  if (data instanceof Blob) {
    return data;
  }
  
  if (typeof data === 'string') {
    // Handle base64 data URL
    if (data.startsWith('data:')) {
      const [header, base64] = data.split(',');
      const mimeMatch = header.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/png';
      
      const binary = atob(base64);
      const array = new Uint8Array(binary.length);
      
      for (let i = 0; i < binary.length; i++) {
        array[i] = binary.charCodeAt(i);
      }
      
      return new Blob([array], { type: mime });
    }
    
    // Handle URL
    const response = await fetch(data);
    return await response.blob();
  }
  
  // Handle ArrayBuffer
  if (data instanceof ArrayBuffer) {
    return new Blob([data], { type: 'image/png' });
  }
  
  throw new Error('Unsupported data type');
}

/**
 * Convert blob to data URL
 */
async function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Calculate dimensions maintaining aspect ratio
 */
function calculateDimensions(originalWidth, originalHeight, maxWidth, maxHeight) {
  let width = originalWidth;
  let height = originalHeight;
  
  if (width > maxWidth || height > maxHeight) {
    const aspectRatio = width / height;
    
    if (width > maxWidth) {
      width = maxWidth;
      height = width / aspectRatio;
    }
    
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspectRatio;
    }
  }
  
  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Convert RGB to hex
 */
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

/**
 * Generate unique ID
 */
function generateId() {
  return `screenshot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Global error handler
 */
self.addEventListener('error', (event) => {
  console.error('Worker error:', event);
  
  self.postMessage({
    type: 'ERROR',
    payload: {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    },
  });
});

/**
 * Unhandled rejection handler
 */
self.addEventListener('unhandledrejection', (event) => {
  console.error('Worker unhandled rejection:', event);
  
  self.postMessage({
    type: 'ERROR',
    payload: {
      message: event.reason?.message || 'Unhandled promise rejection',
      stack: event.reason?.stack,
    },
  });
});

// ============================================================================
// Initialization
// ============================================================================

// Log worker startup
console.log('Screenshot worker initialized');

// Send ready message
self.postMessage({
  type: 'READY',
  payload: {
    version: '1.0.0',
    capabilities: [
      'process',
      'compress',
      'thumbnail',
      'batch',
      'analyze',
      'cache',
    ],
  },
});