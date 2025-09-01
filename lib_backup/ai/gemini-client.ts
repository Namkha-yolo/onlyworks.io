interface GeminiConfig {
    apiKey: string
    model?: 'gemini-1.5-flash' | 'gemini-1.5-flash-8b' | 'gemini-1.5-pro'
    maxRetries?: number
    timeout?: number
    baseUrl?: string
  }
  
  interface GeminiRequest {
    contents: Content[]
    generationConfig?: GenerationConfig
    safetySettings?: SafetySetting[]
  }
  
  interface Content {
    parts: Part[]
    role?: 'user' | 'model'
  }
  
  interface Part {
    text?: string
    inline_data?: {
      mime_type: string
      data: string // base64
    }
  }
  
  interface GenerationConfig {
    temperature?: number
    topP?: number
    topK?: number
    maxOutputTokens?: number
    stopSequences?: string[]
  }
  
  interface SafetySetting {
    category: string
    threshold: string
  }
  
  interface GeminiResponse {
    candidates: Candidate[]
    promptFeedback?: PromptFeedback
  }
  
  interface Candidate {
    content: Content
    finishReason?: string
    index: number
    safetyRatings?: SafetyRating[]
  }
  
  interface PromptFeedback {
    blockReason?: string
    safetyRatings?: SafetyRating[]
  }
  
  interface SafetyRating {
    category: string
    probability: string
  }
  
  export class GeminiClient {
    private apiKey: string
    private model: string
    private maxRetries: number
    private timeout: number
    private baseUrl: string
  
    constructor(config: GeminiConfig) {
      this.apiKey = config.apiKey
      this.model = config.model || 'gemini-1.5-flash'
      this.maxRetries = config.maxRetries || 3
      this.timeout = config.timeout || 30000
      this.baseUrl = config.baseUrl || 'https://generativelanguage.googleapis.com/v1beta'
    }
  
    async generateContent(
      prompt: string,
      image?: { data: string; mimeType: string },
      config?: GenerationConfig
    ): Promise<string> {
      const parts: Part[] = [{ text: prompt }]
      
      if (image) {
        parts.push({
          inline_data: {
            mime_type: image.mimeType,
            data: image.data
          }
        })
      }
  
      const request: GeminiRequest = {
        contents: [{ parts }],
        generationConfig: config || {
          temperature: 0.7,
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 2048
        }
      }
  
      const response = await this.sendRequest(request)
      return this.extractText(response)
    }
  
    async generateJSON<T>(
      prompt: string,
      image?: { data: string; mimeType: string },
      schema?: object
    ): Promise<T> {
      const jsonPrompt = `${prompt}\n\nReturn ONLY valid JSON matching this format:\n${
        schema ? JSON.stringify(schema, null, 2) : 'Return a valid JSON object'
      }\n\nDo not include any markdown formatting or additional text.`
  
      const response = await this.generateContent(jsonPrompt, image, {
        temperature: 0.3, // Lower temperature for structured output
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 2048
      })
  
      try {
        // Clean response (remove markdown if present)
        const cleaned = response
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim()
        
        return JSON.parse(cleaned) as T
      } catch (error) {
        console.error('Failed to parse JSON response:', response)
        throw new Error('Invalid JSON response from Gemini')
      }
    }
  
    async analyzeScreenshot(
      imageData: string,
      taskContext?: string
    ): Promise<ScreenshotAnalysis> {
      const prompt = `Analyze this screenshot of a computer screen and provide a detailed productivity analysis.
  
  ${taskContext ? `Current task context: ${taskContext}` : ''}
  
  Analyze the following aspects:
  1. What work is being done (be specific)
  2. Productivity level (0-100)
  3. Focus indicators
  4. Potential distractions
  5. Applications in use
  6. Work type classification
  
  Return a JSON object with this structure:
  {
    "productivityScore": 0-100,
    "activity": "brief description of current activity",
    "focusLevel": 0-100,
    "applications": ["app1", "app2"],
    "insights": ["insight1", "insight2"],
    "distractionLevel": 0-100,
    "categories": ["category1", "category2"],
    "workType": "coding|writing|research|communication|browsing|other"
  }`
  
      return this.generateJSON<ScreenshotAnalysis>(
        prompt,
        { data: imageData, mimeType: 'image/jpeg' }
      )
    }
  
    async elaborateTask(
      title: string,
      description?: string,
      priority?: string
    ): Promise<TaskElaboration> {
      const prompt = `You are a productivity expert. Elaborate on this task to help maximize efficiency:
  
  Task: ${title}
  ${description ? `Description: ${description}` : ''}
  ${priority ? `Priority: ${priority}` : ''}
  
  Provide a comprehensive breakdown including:
  1. Specific, actionable subtasks
  2. Realistic time estimates
  3. Key activities and focus areas
  4. Success metrics
  5. Potential challenges
  6. Recommended tools or resources
  7. Time blocking suggestions
  
  Return a JSON object with detailed elaboration.`
  
      const schema = {
        subtasks: ["string"],
        estimatedHours: "number",
        keyActivities: ["string"],
        successMetrics: ["string"],
        potentialChallenges: ["string"],
        suggestedTools: ["string"],
        timeBlocks: [{
          phase: "string",
          duration: "number",
          activities: ["string"]
        }],
        focusAreas: ["string"],
        dependencies: ["string"]
      }
  
      return this.generateJSON<TaskElaboration>(prompt, undefined, schema)
    }
  
    async generateInsights(
      productivityData: ProductivityData
    ): Promise<ProductivityInsights> {
      const prompt = `Analyze this productivity data and provide actionable insights:
  
  Average Productivity: ${productivityData.avgProductivity}%
  Total Productive Time: ${productivityData.totalMinutes} minutes
  Sessions: ${productivityData.sessions}
  Top Activities: ${productivityData.topActivities.join(', ')}
  Date Range: ${productivityData.dateRange}
  
  Provide:
  1. Key insights about work patterns
  2. Identified strengths
  3. Areas for improvement
  4. Specific recommendations
  5. Motivational message
  
  Be specific, actionable, and encouraging.`
  
      return this.generateJSON<ProductivityInsights>(prompt)
    }
  
    async batchAnalyze(
      images: Array<{ id: string; data: string }>,
      batchSize: number = 5
    ): Promise<Map<string, ScreenshotAnalysis>> {
      const results = new Map<string, ScreenshotAnalysis>()
      
      for (let i = 0; i < images.length; i += batchSize) {
        const batch = images.slice(i, i + batchSize)
        
        const promises = batch.map(async (image) => {
          try {
            const analysis = await this.analyzeScreenshot(image.data)
            return { id: image.id, analysis }
          } catch (error) {
            console.error(`Failed to analyze image ${image.id}:`, error)
            return null
          }
        })
  
        const batchResults = await Promise.all(promises)
        
        batchResults.forEach(result => {
          if (result) {
            results.set(result.id, result.analysis)
          }
        })
  
        // Rate limiting delay between batches
        if (i + batchSize < images.length) {
          await this.delay(1000)
        }
      }
  
      return results
    }
  
    private async sendRequest(
      request: GeminiRequest,
      retryCount = 0
    ): Promise<GeminiResponse> {
      const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`
  
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), this.timeout)
  
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(request),
          signal: controller.signal
        })
  
        clearTimeout(timeoutId)
  
        if (!response.ok) {
          const error = await response.text()
          throw new Error(`Gemini API error: ${response.status} - ${error}`)
        }
  
        const data: GeminiResponse = await response.json()
  
        // Check for blocked content
        if (data.promptFeedback?.blockReason) {
          throw new Error(`Content blocked: ${data.promptFeedback.blockReason}`)
        }
  
        return data
      } catch (error: any) {
        if (retryCount < this.maxRetries) {
          const delay = Math.pow(2, retryCount) * 1000 // Exponential backoff
          await this.delay(delay)
          return this.sendRequest(request, retryCount + 1)
        }
        throw error
      }
    }
  
    private extractText(response: GeminiResponse): string {
      if (!response.candidates || response.candidates.length === 0) {
        throw new Error('No response generated')
      }
  
      const candidate = response.candidates[0]
      if (!candidate.content?.parts?.[0]?.text) {
        throw new Error('No text content in response')
      }
  
      return candidate.content.parts[0].text
    }
  
    private delay(ms: number): Promise<void> {
      return new Promise(resolve => setTimeout(resolve, ms))
    }
  
    // Utility methods
    async imageToBase64(blob: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          const base64 = reader.result as string
          resolve(base64.split(',')[1]) // Remove data URL prefix
        }
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    }
  
    estimateTokens(text: string): number {
      // Rough estimation: ~1.3 tokens per word
      const words = text.split(/\s+/).length
      return Math.ceil(words * 1.3)
    }
  
    calculateCost(
      inputTokens: number,
      outputTokens: number,
      model: string = this.model
    ): number {
      // Gemini pricing (as of 2024)
      const pricing = {
        'gemini-1.5-flash': {
          input: 0.00001875, // per 1k tokens
          output: 0.0000375
        },
        'gemini-1.5-flash-8b': {
          input: 0.0000075,
          output: 0.00003
        },
        'gemini-1.5-pro': {
          input: 0.00125,
          output: 0.005
        }
      }
  
      const modelPricing = pricing[model as keyof typeof pricing] || pricing['gemini-1.5-flash']
      
      return (
        (inputTokens / 1000) * modelPricing.input +
        (outputTokens / 1000) * modelPricing.output
      )
    }
  }
  
  // Types
  export interface ScreenshotAnalysis {
    productivityScore: number
    activity: string
    focusLevel: number
    applications: string[]
    insights: string[]
    distractionLevel: number
    categories: string[]
    workType: 'coding' | 'writing' | 'research' | 'communication' | 'browsing' | 'other'
  }
  
  export interface TaskElaboration {
    subtasks: string[]
    estimatedHours: number
    keyActivities: string[]
    successMetrics: string[]
    potentialChallenges: string[]
    suggestedTools: string[]
    timeBlocks: Array<{
      phase: string
      duration: number
      activities: string[]
    }>
    focusAreas: string[]
    dependencies: string[]
  }
  
  export interface ProductivityData {
    avgProductivity: number
    totalMinutes: number
    sessions: number
    topActivities: string[]
    dateRange: string
  }
  
  export interface ProductivityInsights {
    insights: string[]
    strengths: string[]
    improvementAreas: string[]
    recommendations: string[]
    motivationalMessage: string
  }
  
  // Singleton instance management
  let geminiInstance: GeminiClient | null = null
  
  export function initializeGemini(apiKey: string, model?: string): GeminiClient {
    if (!geminiInstance) {
      geminiInstance = new GeminiClient({
        apiKey,
        model: model as any || 'gemini-1.5-flash'
      })
    }
    return geminiInstance
  }
  
  export function getGeminiClient(): GeminiClient | null {
    return geminiInstance
  }