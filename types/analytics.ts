// types/analytics.ts

// ============================================================================
// Core Analytics Types
// ============================================================================

export interface TimeRange {
    start: Date | string;
    end: Date | string;
    timezone?: string;
  }
  
  export interface DataPoint {
    timestamp: string;
    value: number;
    metadata?: Record<string, any>;
  }
  
  export interface TimeSeries {
    label: string;
    data: DataPoint[];
    color?: string;
    type?: 'line' | 'bar' | 'area';
  }
  
  export interface Dimension {
    name: string;
    value: string | number;
    displayName?: string;
  }
  
  export interface Metric {
    name: string;
    value: number;
    unit?: string;
    change?: number;
    changePercent?: number;
    trend?: 'up' | 'down' | 'stable';
    target?: number;
    status?: 'good' | 'warning' | 'critical';
  }
  
  // ============================================================================
  // Productivity Analytics
  // ============================================================================
  
  export interface ProductivityData {
    score: number;
    level: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
    timestamp: string;
    duration: number;
    factors: ProductivityFactor[];
  }
  
  export interface ProductivityFactor {
    name: string;
    impact: number; // -100 to 100
    weight: number;
    description?: string;
  }
  
  export interface ProductivityMetrics {
    current: number;
    average: number;
    peak: number;
    trend: TrendData;
    distribution: ProductivityDistribution;
    comparison: ComparisonData;
    forecast?: ForecastData;
  }
  
  export interface ProductivityDistribution {
    veryLow: number;    // 0-20
    low: number;        // 20-40
    medium: number;     // 40-60
    high: number;       // 60-80
    veryHigh: number;   // 80-100
  }
  
  export interface TrendData {
    direction: 'increasing' | 'decreasing' | 'stable';
    change: number;
    changePercent: number;
    momentum: number;
    forecast?: number;
  }
  
  export interface ComparisonData {
    previousPeriod: number;
    percentChange: number;
    weekOverWeek?: number;
    monthOverMonth?: number;
    yearOverYear?: number;
    benchmark?: number;
    percentile?: number;
  }
  
  export interface ForecastData {
    nextHour?: number;
    nextDay?: number;
    nextWeek?: number;
    confidence: number;
    factors: string[];
  }
  
  // ============================================================================
  // Activity Analytics
  // ============================================================================
  
  export interface ActivityData {
    id: string;
    type: ActivityType;
    application?: string;
    website?: string;
    title?: string;
    category: string;
    startTime: string;
    endTime: string;
    duration: number;
    productivity?: number;
    metadata?: ActivityMetadata;
  }
  
  export type ActivityType = 
    | 'application'
    | 'website'
    | 'document'
    | 'meeting'
    | 'break'
    | 'idle'
    | 'system'
    | 'unknown';
  
  export interface ActivityMetadata {
    keystrokes?: number;
    clicks?: number;
    scrollDistance?: number;
    activeWindow?: boolean;
    fullscreen?: boolean;
    multiMonitor?: boolean;
    deviceType?: string;
    networkStatus?: 'online' | 'offline';
    batteryLevel?: number;
  }
  
  export interface ApplicationUsage {
    name: string;
    displayName?: string;
    category: string;
    icon?: string;
    totalDuration: number;
    sessions: number;
    averageSession: number;
    lastUsed: string;
    productivity: number;
    trend: TrendData;
    timeDistribution: HourlyDistribution[];
  }
  
  export interface WebsiteVisit {
    domain: string;
    url?: string;
    title?: string;
    favicon?: string;
    category: string;
    visits: number;
    totalDuration: number;
    averageDuration: number;
    lastVisit: string;
    productivity: number;
    pageViews?: number;
    uniquePages?: number;
  }
  
  export interface CategoryBreakdown {
    category: string;
    displayName: string;
    color: string;
    duration: number;
    percentage: number;
    applications: string[];
    productivity: number;
    trend: TrendData;
    subcategories?: CategoryBreakdown[];
  }
  
  export interface HourlyDistribution {
    hour: number;
    duration: number;
    productivity: number;
    activities: number;
  }
  
  // ============================================================================
  // Focus Analytics
  // ============================================================================
  
  export interface FocusSession {
    id: string;
    startTime: string;
    endTime: string;
    duration: number;
    quality: 'deep' | 'shallow' | 'interrupted';
    productivity: number;
    distractions: Distraction[];
    application?: string;
    task?: string;
    breaks: Break[];
  }
  
  export interface Distraction {
    timestamp: string;
    type: 'app_switch' | 'website' | 'notification' | 'break' | 'idle';
    source: string;
    duration: number;
    impact: 'low' | 'medium' | 'high';
  }
  
  export interface Break {
    startTime: string;
    endTime: string;
    duration: number;
    type: 'short' | 'long' | 'lunch' | 'meeting';
    planned: boolean;
  }
  
  export interface FocusMetrics {
    totalFocusTime: number;
    deepWorkTime: number;
    shallowWorkTime: number;
    averageSessionLength: number;
    longestSession: number;
    sessionsCount: number;
    distractionRate: number;
    flowStateTime: number;
    optimalTimeSlots: TimeSlot[];
  }
  
  export interface TimeSlot {
    start: string;
    end: string;
    productivity: number;
    frequency: number;
    type: 'peak' | 'good' | 'average' | 'low';
  }
  
  // ============================================================================
  // Goal Analytics
  // ============================================================================
  
  export interface Goal {
    id: string;
    title: string;
    type: 'daily' | 'weekly' | 'monthly' | 'custom';
    target: number;
    current: number;
    unit: string;
    category?: string;
    startDate: string;
    endDate: string;
    status: 'not_started' | 'in_progress' | 'completed' | 'failed';
    priority: 'low' | 'medium' | 'high';
  }
  
  export interface GoalProgress {
    goalId: string;
    progress: number;
    percentComplete: number;
    remaining: number;
    projectedCompletion?: string;
    isOnTrack: boolean;
    requiredDailyProgress?: number;
    history: DataPoint[];
    milestones?: Milestone[];
  }
  
  export interface Milestone {
    id: string;
    title: string;
    target: number;
    achieved: boolean;
    achievedAt?: string;
    reward?: string;
  }
  
  export interface GoalMetrics {
    totalGoals: number;
    completedGoals: number;
    activeGoals: number;
    completionRate: number;
    averageProgress: number;
    streak: StreakData;
    achievements: Achievement[];
  }
  
  export interface StreakData {
    current: number;
    longest: number;
    startDate?: string;
    dates: string[];
    isActive: boolean;
  }
  
  export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: string;
    earnedAt: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    points: number;
  }
  
  // ============================================================================
  // Task Analytics
  // ============================================================================
  
  export interface TaskMetrics {
    total: number;
    completed: number;
    inProgress: number;
    todo: number;
    overdue: number;
    completionRate: number;
    averageCompletionTime: number;
    velocity: number;
    throughput: TaskThroughput;
    distribution: TaskDistribution;
  }
  
  export interface TaskThroughput {
    daily: number;
    weekly: number;
    monthly: number;
    trend: TrendData;
  }
  
  export interface TaskDistribution {
    byPriority: Record<string, number>;
    byStatus: Record<string, number>;
    byCategory: Record<string, number>;
    byAssignee?: Record<string, number>;
    byProject?: Record<string, number>;
  }
  
  export interface TaskCompletion {
    taskId: string;
    completedAt: string;
    duration: number;
    estimatedDuration?: number;
    accuracy?: number;
    productivity?: number;
    blockers?: string[];
  }
  
  export interface TaskVelocity {
    period: string;
    planned: number;
    completed: number;
    velocity: number;
    efficiency: number;
    trend: TrendData;
  }
  
  // ============================================================================
  // Pattern Analytics
  // ============================================================================
  
  export interface BehaviorPattern {
    id: string;
    type: PatternType;
    name: string;
    description: string;
    frequency: number;
    impact: 'positive' | 'negative' | 'neutral';
    strength: number;
    confidence: number;
    examples: PatternExample[];
    recommendations?: string[];
  }
  
  export type PatternType = 
    | 'productivity'
    | 'distraction'
    | 'focus'
    | 'break'
    | 'workflow'
    | 'communication'
    | 'learning';
  
  export interface PatternExample {
    timestamp: string;
    context: string;
    value: number;
    metadata?: Record<string, any>;
  }
  
  export interface WorkPattern {
    startTime: string;
    endTime: string;
    peakHours: string[];
    lowHours: string[];
    breakPattern: BreakPattern;
    consistency: number;
    flexibility: number;
  }
  
  export interface BreakPattern {
    frequency: number;
    averageDuration: number;
    timing: 'regular' | 'irregular';
    effectiveness: number;
  }
  
  export interface HabitData {
    habit: string;
    frequency: number;
    streak: number;
    impact: number;
    trend: TrendData;
    triggers?: string[];
    correlations?: Correlation[];
  }
  
  export interface Correlation {
    factor: string;
    strength: number;
    type: 'positive' | 'negative';
    confidence: number;
  }
  
  // ============================================================================
  // Team Analytics
  // ============================================================================
  
  export interface TeamMetrics {
    teamId: string;
    members: number;
    averageProductivity: number;
    totalHours: number;
    activeSessions: number;
    collaboration: CollaborationMetrics;
    performance: TeamPerformance;
    distribution: MemberDistribution[];
  }
  
  export interface CollaborationMetrics {
    meetingTime: number;
    sharedTasks: number;
    communications: number;
    responseTime: number;
    collaborationScore: number;
  }
  
  export interface TeamPerformance {
    velocity: number;
    efficiency: number;
    quality: number;
    consistency: number;
    improvement: number;
  }
  
  export interface MemberDistribution {
    userId: string;
    name: string;
    role?: string;
    productivity: number;
    contribution: number;
    hours: number;
    tasks: number;
    rank?: number;
  }
  
  // ============================================================================
  // Wellness Analytics
  // ============================================================================
  
  export interface WellnessMetrics {
    stressLevel: number;
    burnoutRisk: BurnoutRisk;
    workLifeBalance: number;
    breakCompliance: number;
    overtimeHours: number;
    healthScore: number;
    recommendations: WellnessRecommendation[];
  }
  
  export interface BurnoutRisk {
    level: 'low' | 'medium' | 'high' | 'critical';
    score: number;
    factors: string[];
    trend: TrendData;
    predictedDate?: string;
  }
  
  export interface WellnessRecommendation {
    type: 'break' | 'exercise' | 'rest' | 'vacation' | 'workload';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    title: string;
    description: string;
    impact: string;
    action?: string;
  }
  
  // ============================================================================
  // Insights & Recommendations
  // ============================================================================
  
  export interface Insight {
    id: string;
    type: InsightType;
    category: string;
    title: string;
    description: string;
    impact: InsightImpact;
    confidence: number;
    data?: any;
    actions?: InsightAction[];
    createdAt: string;
    expiresAt?: string;
  }
  
  export type InsightType = 
    | 'trend'
    | 'anomaly'
    | 'opportunity'
    | 'warning'
    | 'achievement'
    | 'recommendation'
    | 'prediction';
  
  export interface InsightImpact {
    level: 'low' | 'medium' | 'high' | 'critical';
    value?: number;
    metric?: string;
    timeframe?: string;
  }
  
  export interface InsightAction {
    label: string;
    type: 'primary' | 'secondary' | 'dismiss';
    action: string;
    metadata?: Record<string, any>;
  }
  
  // ============================================================================
  // Reports & Exports
  // ============================================================================
  
  export interface ReportConfig {
    title: string;
    type: 'productivity' | 'activity' | 'focus' | 'goals' | 'comprehensive';
    period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
    dateRange: TimeRange;
    sections: ReportSection[];
    format?: 'pdf' | 'html' | 'csv' | 'json';
    schedule?: ReportSchedule;
  }
  
  export interface ReportSection {
    id: string;
    title: string;
    type: 'summary' | 'chart' | 'table' | 'metrics' | 'insights';
    visible: boolean;
    order: number;
    config?: any;
  }
  
  export interface ReportSchedule {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    dayOfWeek?: number;
    dayOfMonth?: number;
    recipients: string[];
    format: string;
  }
  
  // ============================================================================
  // Dashboard Configuration
  // ============================================================================
  
  export interface DashboardConfig {
    layout: 'grid' | 'list' | 'custom';
    widgets: Widget[];
    theme?: 'light' | 'dark' | 'auto';
    refreshInterval?: number;
    filters?: DashboardFilters;
  }
  
  export interface Widget {
    id: string;
    type: WidgetType;
    title: string;
    position: WidgetPosition;
    size: WidgetSize;
    config: any;
    refreshInterval?: number;
    visible: boolean;
  }
  
  export type WidgetType = 
    | 'productivity-score'
    | 'activity-timeline'
    | 'focus-meter'
    | 'task-progress'
    | 'goal-tracker'
    | 'time-distribution'
    | 'app-usage'
    | 'insights'
    | 'calendar'
    | 'custom';
  
  export interface WidgetPosition {
    x: number;
    y: number;
  }
  
  export interface WidgetSize {
    width: number;
    height: number;
    minWidth?: number;
    minHeight?: number;
    maxWidth?: number;
    maxHeight?: number;
  }
  
  export interface DashboardFilters {
    dateRange?: TimeRange;
    categories?: string[];
    applications?: string[];
    projects?: string[];
    tags?: string[];
  }
  
  // ============================================================================
  // Real-time Analytics
  // ============================================================================
  
  export interface RealtimeData {
    timestamp: string;
    currentActivity?: ActivityData;
    productivity: number;
    focusLevel: number;
    heartRate?: number;
    activeUsers?: number;
    systemStatus: SystemStatus;
  }
  
  export interface SystemStatus {
    cpu: number;
    memory: number;
    battery?: number;
    network: 'online' | 'offline' | 'slow';
    tracking: boolean;
    errors: number;
  }
  
  export interface LiveMetric {
    name: string;
    value: number;
    unit?: string;
    sparkline?: number[];
    threshold?: {
      min?: number;
      max?: number;
      warning?: number;
      critical?: number;
    };
  }
  
  // ============================================================================
  // Analytics Events
  // ============================================================================
  
  export interface AnalyticsEvent {
    id: string;
    type: string;
    category: string;
    action: string;
    label?: string;
    value?: number;
    userId: string;
    sessionId: string;
    timestamp: string;
    properties?: Record<string, any>;
    context?: EventContext;
  }
  
  export interface EventContext {
    page?: string;
    component?: string;
    userAgent?: string;
    ip?: string;
    location?: {
      country?: string;
      region?: string;
      city?: string;
    };
    device?: {
      type?: string;
      os?: string;
      browser?: string;
    };
  }
  
  // ============================================================================
  // Aggregations
  // ============================================================================
  
  export interface AggregationConfig {
    metric: string;
    function: AggregationFunction;
    groupBy?: string[];
    filters?: Record<string, any>;
    having?: Record<string, any>;
    orderBy?: OrderBy[];
    limit?: number;
  }
  
  export type AggregationFunction = 
    | 'sum'
    | 'avg'
    | 'min'
    | 'max'
    | 'count'
    | 'distinct'
    | 'percentile'
    | 'stddev'
    | 'variance';
  
  export interface OrderBy {
    field: string;
    direction: 'asc' | 'desc';
  }
  
  export interface AggregationResult {
    dimensions: Record<string, any>;
    metrics: Record<string, number>;
    metadata?: Record<string, any>;
  }