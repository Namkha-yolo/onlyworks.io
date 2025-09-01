// types/api.ts

// ============================================================================
// API Request & Response Types
// ============================================================================

// Base API Response
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: ApiError;
    metadata?: ResponseMetadata;
  }
  
  export interface ApiError {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    path?: string;
    statusCode: number;
  }
  
  export interface ResponseMetadata {
    timestamp: string;
    version: string;
    requestId: string;
    processingTime: number;
    pagination?: PaginationMetadata;
  }
  
  export interface PaginationMetadata {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  }
  
  // ============================================================================
  // Authentication API
  // ============================================================================
  
  export interface SignUpRequest {
    email: string;
    password: string;
    fullName?: string;
    timezone?: string;
    referralCode?: string;
  }
  
  export interface SignInRequest {
    email: string;
    password: string;
    rememberMe?: boolean;
  }
  
  export interface AuthResponse {
    user: AuthUser;
    session: AuthSession;
    tokens: AuthTokens;
  }
  
  export interface AuthUser {
    id: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
    emailVerified: boolean;
    createdAt: string;
    lastSignIn: string;
    metadata?: Record<string, any>;
  }
  
  export interface AuthSession {
    id: string;
    userId: string;
    expiresAt: string;
    createdAt: string;
    ipAddress?: string;
    userAgent?: string;
  }
  
  export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: string;
  }
  
  export interface RefreshTokenRequest {
    refreshToken: string;
  }
  
  export interface ResetPasswordRequest {
    email: string;
  }
  
  export interface UpdatePasswordRequest {
    token: string;
    newPassword: string;
  }
  
  export interface VerifyEmailRequest {
    token: string;
    email: string;
  }
  
  // ============================================================================
  // Screenshots API
  // ============================================================================
  
  export interface UploadScreenshotRequest {
    sessionId: string;
    image: string; // Base64 encoded
    timestamp: string;
    metadata?: ScreenshotMetadata;
  }
  
  export interface ScreenshotMetadata {
    activeWindow?: string;
    activeUrl?: string;
    idleTime?: number;
    keystrokes?: number;
    clicks?: number;
    scrollDistance?: number;
    applications?: string[];
    productivity?: number;
  }
  
  export interface UploadScreenshotResponse {
    id: string;
    url: string;
    thumbnailUrl: string;
    analysisStatus: 'pending' | 'processing' | 'completed' | 'failed';
    uploadedAt: string;
  }
  
  export interface AnalyzeScreenshotRequest {
    screenshotId: string;
    analyzeContent?: boolean;
    detectText?: boolean;
    categorizeActivity?: boolean;
    assessProductivity?: boolean;
  }
  
  export interface AnalyzeScreenshotResponse {
    screenshotId: string;
    analysis: ScreenshotAnalysis;
    processingTime: number;
  }
  
  export interface ScreenshotAnalysis {
    content?: {
      applications: ApplicationInfo[];
      websites?: WebsiteInfo[];
      documents?: DocumentInfo[];
    };
    text?: {
      extracted: string[];
      languages: string[];
      sensitivity: 'low' | 'medium' | 'high';
    };
    activity?: {
      category: string;
      subcategory?: string;
      productivity: number;
      tags: string[];
    };
    alerts?: AnalysisAlert[];
  }
  
  export interface ApplicationInfo {
    name: string;
    category: string;
    confidence: number;
    bounds?: BoundingBox;
  }
  
  export interface WebsiteInfo {
    url: string;
    title: string;
    category: string;
    productivity: number;
  }
  
  export interface DocumentInfo {
    type: string;
    title?: string;
    confidence: number;
  }
  
  export interface BoundingBox {
    x: number;
    y: number;
    width: number;
    height: number;
  }
  
  export interface AnalysisAlert {
    type: 'security' | 'privacy' | 'productivity' | 'compliance';
    severity: 'low' | 'medium' | 'high';
    message: string;
    action?: string;
  }
  
  // ============================================================================
  // Tasks API
  // ============================================================================
  
  export interface CreateTaskRequest {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    status?: 'todo' | 'in_progress' | 'completed' | 'cancelled';
    dueDate?: string;
    estimatedDuration?: number;
    tags?: string[];
    assignedTo?: string[];
    parentTaskId?: string;
    projectId?: string;
    metadata?: Record<string, any>;
  }
  
  export interface UpdateTaskRequest extends Partial<CreateTaskRequest> {
    id: string;
  }
  
  export interface TaskResponse {
    id: string;
    title: string;
    description?: string;
    priority: string;
    status: string;
    progress: number;
    createdBy: string;
    assignedTo: string[];
    dueDate?: string;
    completedAt?: string;
    estimatedDuration?: number;
    actualDuration?: number;
    tags: string[];
    subtasks?: TaskResponse[];
    attachments?: TaskAttachment[];
    comments?: TaskComment[];
    createdAt: string;
    updatedAt: string;
  }
  
  export interface TaskAttachment {
    id: string;
    filename: string;
    url: string;
    size: number;
    mimeType: string;
    uploadedBy: string;
    uploadedAt: string;
  }
  
  export interface TaskComment {
    id: string;
    content: string;
    author: string;
    createdAt: string;
    updatedAt?: string;
    mentions?: string[];
    attachments?: TaskAttachment[];
  }
  
  export interface ElaborateTaskRequest {
    prompt: string;
    context?: string;
    generateSubtasks?: boolean;
    estimateDuration?: boolean;
    suggestTags?: boolean;
    maxTasks?: number;
  }
  
  export interface ElaborateTaskResponse {
    tasks: SuggestedTask[];
    totalEstimatedDuration?: number;
    suggestedTags?: string[];
    confidence: number;
  }
  
  export interface SuggestedTask {
    title: string;
    description: string;
    priority: string;
    estimatedDuration?: number;
    tags?: string[];
    subtasks?: SuggestedTask[];
    reasoning?: string;
  }
  
  // ============================================================================
  // Reports API
  // ============================================================================
  
  export interface GenerateReportRequest {
    type: 'daily' | 'weekly' | 'monthly' | 'custom';
    dateRange: {
      start: string;
      end: string;
    };
    includeScreenshots?: boolean;
    includeInsights?: boolean;
    compareWithPrevious?: boolean;
    groupBy?: 'hour' | 'day' | 'week' | 'category' | 'application';
    filters?: ReportFilters;
  }
  
  export interface ReportFilters {
    applications?: string[];
    categories?: string[];
    minimumProductivity?: number;
    tags?: string[];
    projects?: string[];
  }
  
  export interface GenerateReportResponse {
    id: string;
    title: string;
    type: string;
    dateRange: {
      start: string;
      end: string;
    };
    summary: ReportSummary;
    sections: ReportSection[];
    insights: ReportInsight[];
    shareUrl?: string;
    generatedAt: string;
  }
  
  export interface ReportSummary {
    totalHours: number;
    productiveHours: number;
    averageProductivity: number;
    tasksCompleted: number;
    goalsAchieved: number;
    topApplications: string[];
    topCategories: string[];
    keyHighlights: string[];
  }
  
  export interface ReportSection {
    id: string;
    title: string;
    type: 'chart' | 'table' | 'metric' | 'text' | 'list';
    data: any;
    visualization?: {
      type: 'line' | 'bar' | 'pie' | 'area' | 'heatmap' | 'scatter';
      config: Record<string, any>;
    };
  }
  
  export interface ReportInsight {
    type: 'positive' | 'negative' | 'neutral' | 'suggestion';
    category: string;
    title: string;
    description: string;
    impact?: 'high' | 'medium' | 'low';
    metric?: {
      value: number;
      unit: string;
      change?: number;
    };
    recommendation?: string;
  }
  
  export interface ExportReportRequest {
    reportId: string;
    format: 'pdf' | 'csv' | 'json' | 'html' | 'xlsx';
    includeCharts?: boolean;
    includeRawData?: boolean;
    template?: string;
  }
  
  // ============================================================================
  // Subscription API
  // ============================================================================
  
  export interface CreateCheckoutRequest {
    priceId: string;
    quantity?: number;
    successUrl: string;
    cancelUrl: string;
    metadata?: Record<string, any>;
    couponCode?: string;
  }
  
  export interface CreateCheckoutResponse {
    sessionId: string;
    checkoutUrl: string;
    expiresAt: string;
  }
  
  export interface CreatePortalRequest {
    returnUrl: string;
  }
  
  export interface CreatePortalResponse {
    portalUrl: string;
  }
  
  export interface WebhookEvent {
    id: string;
    type: string;
    data: Record<string, any>;
    createdAt: string;
    signature: string;
  }
  
  export interface SubscriptionStatus {
    id: string;
    status: 'active' | 'cancelled' | 'past_due' | 'trialing' | 'paused';
    plan: {
      id: string;
      name: string;
      price: number;
      interval: 'month' | 'year';
      features: string[];
    };
    currentPeriod: {
      start: string;
      end: string;
    };
    cancelAtPeriodEnd: boolean;
    trialEnd?: string;
    nextBillingDate?: string;
    paymentMethod?: {
      type: string;
      last4?: string;
      brand?: string;
    };
  }
  
  // ============================================================================
  // Analytics API
  // ============================================================================
  
  export interface TrackEventRequest {
    type: string;
    data: Record<string, any>;
    timestamp?: string;
    sessionId?: string;
    userId?: string;
    metadata?: Record<string, any>;
  }
  
  export interface TrackEventResponse {
    eventId: string;
    processed: boolean;
    timestamp: string;
  }
  
  export interface AnalyticsQueryRequest {
    metrics: string[];
    dimensions?: string[];
    dateRange: {
      start: string;
      end: string;
    };
    filters?: Record<string, any>;
    groupBy?: string[];
    orderBy?: {
      field: string;
      direction: 'asc' | 'desc';
    };
    limit?: number;
    offset?: number;
  }
  
  export interface AnalyticsQueryResponse {
    results: AnalyticsResult[];
    totals?: Record<string, number>;
    metadata: {
      query: AnalyticsQueryRequest;
      executionTime: number;
      rowCount: number;
    };
  }
  
  export interface AnalyticsResult {
    dimensions: Record<string, any>;
    metrics: Record<string, number>;
    timestamp?: string;
  }
  
  // ============================================================================
  // Notification API
  // ============================================================================
  
  export interface SendNotificationRequest {
    userId: string;
    type: 'email' | 'push' | 'in-app' | 'sms';
    template: string;
    data: Record<string, any>;
    scheduled?: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
  }
  
  export interface NotificationResponse {
    id: string;
    status: 'pending' | 'sent' | 'delivered' | 'failed';
    sentAt?: string;
    deliveredAt?: string;
    error?: string;
  }
  
  // ============================================================================
  // Integration API
  // ============================================================================
  
  export interface IntegrationConfig {
    type: 'slack' | 'discord' | 'google' | 'microsoft' | 'notion' | 'jira';
    enabled: boolean;
    settings: Record<string, any>;
    webhooks?: WebhookConfig[];
    syncSettings?: SyncSettings;
  }
  
  export interface WebhookConfig {
    url: string;
    events: string[];
    secret?: string;
    headers?: Record<string, string>;
  }
  
  export interface SyncSettings {
    enabled: boolean;
    frequency: 'realtime' | 'hourly' | 'daily';
    lastSync?: string;
    fields: string[];
  }
  
  // ============================================================================
  // Batch Operations
  // ============================================================================
  
  export interface BatchRequest<T = any> {
    operations: BatchOperation<T>[];
    transaction?: boolean;
    continueOnError?: boolean;
  }
  
  export interface BatchOperation<T = any> {
    id: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    body?: T;
    headers?: Record<string, string>;
  }
  
  export interface BatchResponse<T = any> {
    results: BatchResult<T>[];
    summary: {
      total: number;
      successful: number;
      failed: number;
      duration: number;
    };
  }
  
  export interface BatchResult<T = any> {
    id: string;
    status: number;
    data?: T;
    error?: ApiError;
  }
  
  // ============================================================================
  // WebSocket Events
  // ============================================================================
  
  export interface WebSocketMessage {
    type: 'subscribe' | 'unsubscribe' | 'message' | 'ping' | 'pong';
    channel?: string;
    event?: string;
    data?: any;
    id?: string;
    timestamp: string;
  }
  
  export interface RealtimeEvent {
    channel: string;
    event: string;
    payload: any;
    userId?: string;
    timestamp: string;
  }
  
  // ============================================================================
  // File Upload
  // ============================================================================
  
  export interface FileUploadRequest {
    file: File | Blob;
    path?: string;
    public?: boolean;
    metadata?: Record<string, any>;
    onProgress?: (progress: number) => void;
  }
  
  export interface FileUploadResponse {
    id: string;
    url: string;
    publicUrl?: string;
    size: number;
    mimeType: string;
    metadata?: Record<string, any>;
    uploadedAt: string;
  }
  
  // ============================================================================
  // Search API
  // ============================================================================
  
  export interface SearchRequest {
    query: string;
    types?: ('tasks' | 'screenshots' | 'reports' | 'activities')[];
    filters?: Record<string, any>;
    limit?: number;
    offset?: number;
    highlight?: boolean;
  }
  
  export interface SearchResponse {
    results: SearchResult[];
    facets?: Record<string, Facet[]>;
    suggestions?: string[];
    totalCount: number;
    processingTime: number;
  }
  
  export interface SearchResult {
    id: string;
    type: string;
    title: string;
    description?: string;
    url: string;
    score: number;
    highlights?: Record<string, string[]>;
    metadata?: Record<string, any>;
  }
  
  export interface Facet {
    value: string;
    count: number;
    selected?: boolean;
  }
  
  // ============================================================================
  // Export Types
  // ============================================================================
  
  export interface ExportDataRequest {
    types: ('activities' | 'tasks' | 'screenshots' | 'reports' | 'analytics')[];
    format: 'json' | 'csv' | 'xlsx' | 'pdf';
    dateRange?: {
      start: string;
      end: string;
    };
    compress?: boolean;
    encryption?: {
      enabled: boolean;
      password?: string;
    };
  }
  
  export interface ExportDataResponse {
    exportId: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    downloadUrl?: string;
    expiresAt?: string;
    size?: number;
    checksum?: string;
  }
  
  // ============================================================================
  // Rate Limiting
  // ============================================================================
  
  export interface RateLimitInfo {
    limit: number;
    remaining: number;
    reset: string;
    retryAfter?: number;
  }
  
  // ============================================================================
  // Health Check
  // ============================================================================
  
  export interface HealthCheckResponse {
    status: 'healthy' | 'degraded' | 'unhealthy';
    version: string;
    uptime: number;
    services: {
      database: ServiceStatus;
      storage: ServiceStatus;
      cache: ServiceStatus;
      queue: ServiceStatus;
      [key: string]: ServiceStatus;
    };
    timestamp: string;
  }
  
  export interface ServiceStatus {
    status: 'up' | 'down' | 'degraded';
    latency?: number;
    error?: string;
    lastCheck: string;
  }