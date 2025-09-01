// lib/analytics/tracker.ts

import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// Types
// ============================================================================

export interface TrackerConfig {
  enabled: boolean;
  debug: boolean;
  endpoint?: string;
  flushInterval: number;
  batchSize: number;
  sessionTimeout: number;
  trackPageViews: boolean;
  trackClicks: boolean;
  trackScrolls: boolean;
  trackErrors: boolean;
  trackPerformance: boolean;
  anonymizeIp: boolean;
  respectDoNotTrack: boolean;
  customDimensions?: Record<string, any>;
}

export interface TrackEvent {
  id: string;
  type: string;
  category?: string;
  action?: string;
  label?: string;
  value?: number;
  timestamp: string;
  sessionId: string;
  userId?: string;
  properties?: Record<string, any>;
  context?: EventContext;
}

export interface EventContext {
  page?: PageContext;
  device?: DeviceContext;
  user?: UserContext;
  session?: SessionContext;
  performance?: PerformanceContext;
  custom?: Record<string, any>;
}

export interface PageContext {
  url: string;
  path: string;
  title: string;
  referrer?: string;
  search?: string;
  hash?: string;
}

export interface DeviceContext {
  type: 'desktop' | 'mobile' | 'tablet';
  os: string;
  browser: string;
  viewport: {
    width: number;
    height: number;
  };
  screen: {
    width: number;
    height: number;
  };
  language: string;
  timezone: string;
  online: boolean;
}

export interface UserContext {
  id?: string;
  traits?: Record<string, any>;
  anonymousId: string;
}

export interface SessionContext {
  id: string;
  startTime: string;
  duration: number;
  pageViews: number;
  events: number;
  isNew: boolean;
}

export interface PerformanceContext {
  pageLoadTime?: number;
  domContentLoadedTime?: number;
  firstPaintTime?: number;
  firstContentfulPaintTime?: number;
  largestContentfulPaintTime?: number;
  firstInputDelay?: number;
  cumulativeLayoutShift?: number;
  timeToInteractive?: number;
}

export interface ScrollData {
  depth: number;
  percentage: number;
  direction: 'up' | 'down';
  velocity: number;
  timestamp: string;
}

export interface ClickData {
  element: string;
  text?: string;
  href?: string;
  position: {
    x: number;
    y: number;
  };
  timestamp: string;
}

export interface ErrorData {
  message: string;
  stack?: string;
  source?: string;
  lineno?: number;
  colno?: number;
  timestamp: string;
}

// ============================================================================
// Analytics Tracker Class
// ============================================================================

export class AnalyticsTracker {
  private config: TrackerConfig;
  private queue: TrackEvent[] = [];
  private sessionId: string;
  private anonymousId: string;
  private userId?: string;
  private sessionStartTime: number;
  private lastActivityTime: number;
  private pageViewCount: number = 0;
  private eventCount: number = 0;
  private flushTimer?: NodeJS.Timeout;
  private observers: Map<string, any> = new Map();
  private listeners: Map<string, any> = new Map();
  private isInitialized: boolean = false;

  constructor(config: Partial<TrackerConfig> = {}) {
    this.config = {
      enabled: true,
      debug: false,
      endpoint: '/api/analytics/track',
      flushInterval: 5000,
      batchSize: 20,
      sessionTimeout: 30 * 60 * 1000, // 30 minutes
      trackPageViews: true,
      trackClicks: true,
      trackScrolls: true,
      trackErrors: true,
      trackPerformance: true,
      anonymizeIp: true,
      respectDoNotTrack: true,
      ...config,
    };

    this.sessionId = this.getOrCreateSession();
    this.anonymousId = this.getOrCreateAnonymousId();
    this.sessionStartTime = Date.now();
    this.lastActivityTime = Date.now();
  }

  /**
   * Initialize the tracker
   */
  initialize(): void {
    if (this.isInitialized) return;

    // Check Do Not Track
    if (this.config.respectDoNotTrack && this.isDoNotTrackEnabled()) {
      this.config.enabled = false;
      console.log('Analytics disabled: Do Not Track is enabled');
      return;
    }

    if (!this.config.enabled) return;

    // Set up automatic tracking
    if (this.config.trackPageViews) {
      this.setupPageViewTracking();
    }

    if (this.config.trackClicks) {
      this.setupClickTracking();
    }

    if (this.config.trackScrolls) {
      this.setupScrollTracking();
    }

    if (this.config.trackErrors) {
      this.setupErrorTracking();
    }

    if (this.config.trackPerformance) {
      this.setupPerformanceTracking();
    }

    // Set up session management
    this.setupSessionManagement();

    // Set up flush interval
    this.startFlushInterval();

    // Track initial page view
    if (this.config.trackPageViews) {
      this.trackPageView();
    }

    this.isInitialized = true;

    if (this.config.debug) {
      console.log('Analytics tracker initialized', this.config);
    }
  }

  /**
   * Track a custom event
   */
  track(
    type: string,
    properties?: Record<string, any>,
    options?: {
      category?: string;
      action?: string;
      label?: string;
      value?: number;
      immediate?: boolean;
    }
  ): void {
    if (!this.config.enabled) return;

    const event: TrackEvent = {
      id: uuidv4(),
      type,
      category: options?.category,
      action: options?.action,
      label: options?.label,
      value: options?.value,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      userId: this.userId,
      properties,
      context: this.getContext(),
    };

    this.addToQueue(event);
    this.eventCount++;
    this.updateLastActivity();

    if (options?.immediate) {
      this.flush();
    }

    if (this.config.debug) {
      console.log('Event tracked:', event);
    }
  }

  /**
   * Track a page view
   */
  trackPageView(properties?: Record<string, any>): void {
    if (!this.config.enabled || !this.config.trackPageViews) return;

    this.track('page_view', {
      ...properties,
      url: window.location.href,
      title: document.title,
      path: window.location.pathname,
      referrer: document.referrer,
    });

    this.pageViewCount++;
  }

  /**
   * Track a click event
   */
  trackClick(data: ClickData, properties?: Record<string, any>): void {
    if (!this.config.enabled || !this.config.trackClicks) return;

    this.track('click', {
      ...properties,
      element: data.element,
      text: data.text,
      href: data.href,
      position: data.position,
    });
  }

  /**
   * Track scroll depth
   */
  trackScroll(data: ScrollData, properties?: Record<string, any>): void {
    if (!this.config.enabled || !this.config.trackScrolls) return;

    this.track('scroll', {
      ...properties,
      depth: data.depth,
      percentage: data.percentage,
      direction: data.direction,
      velocity: data.velocity,
    });
  }

  /**
   * Track an error
   */
  trackError(error: Error | ErrorData, properties?: Record<string, any>): void {
    if (!this.config.enabled || !this.config.trackErrors) return;

    const errorData = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    } : error;

    this.track('error', {
      ...properties,
      ...errorData,
    }, {
      immediate: true, // Send errors immediately
    });
  }

  /**
   * Track performance metrics
   */
  trackPerformance(metrics: Partial<PerformanceContext>): void {
    if (!this.config.enabled || !this.config.trackPerformance) return;

    this.track('performance', metrics);
  }

  /**
   * Track timing
   */
  trackTiming(
    category: string,
    variable: string,
    time: number,
    label?: string
  ): void {
    if (!this.config.enabled) return;

    this.track('timing', {
      timingCategory: category,
      timingVariable: variable,
      timingTime: time,
      timingLabel: label,
    });
  }

  /**
   * Identify a user
   */
  identify(userId: string, traits?: Record<string, any>): void {
    this.userId = userId;

    this.track('identify', {
      userId,
      traits,
      previousId: this.anonymousId,
    });

    // Store user ID in local storage
    if (typeof window !== 'undefined') {
      localStorage.setItem('analytics_user_id', userId);
    }
  }

  /**
   * Track a goal achievement
   */
  trackGoal(
    goalName: string,
    value?: number,
    properties?: Record<string, any>
  ): void {
    if (!this.config.enabled) return;

    this.track('goal', {
      ...properties,
      goalName,
      goalValue: value,
    });
  }

  /**
   * Track engagement time
   */
  trackEngagement(duration: number, properties?: Record<string, any>): void {
    if (!this.config.enabled) return;

    this.track('engagement', {
      ...properties,
      engagementTime: duration,
      totalTime: Date.now() - this.sessionStartTime,
    });
  }

  /**
   * Set up page view tracking
   */
  private setupPageViewTracking(): void {
    if (typeof window === 'undefined') return;

    // Track on history change
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      this.trackPageView();
    };

    history.replaceState = (...args) => {
      originalReplaceState.apply(history, args);
      this.trackPageView();
    };

    window.addEventListener('popstate', () => {
      this.trackPageView();
    });
  }

  /**
   * Set up click tracking
   */
  private setupClickTracking(): void {
    if (typeof document === 'undefined') return;

    const clickHandler = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      const data: ClickData = {
        element: target.tagName.toLowerCase(),
        text: target.textContent?.substring(0, 100),
        href: (target as HTMLAnchorElement).href,
        position: {
          x: event.clientX,
          y: event.clientY,
        },
        timestamp: new Date().toISOString(),
      };

      // Track specific elements
      if (target.dataset.track) {
        this.trackClick(data, {
          trackId: target.dataset.track,
          trackCategory: target.dataset.trackCategory,
          trackLabel: target.dataset.trackLabel,
        });
      } else if (target.tagName === 'BUTTON' || target.tagName === 'A') {
        this.trackClick(data);
      }
    };

    document.addEventListener('click', clickHandler, true);
    this.listeners.set('click', clickHandler);
  }

  /**
   * Set up scroll tracking
   */
  private setupScrollTracking(): void {
    if (typeof window === 'undefined') return;

    let maxScroll = 0;
    let lastScrollY = 0;
    let scrollTimer: NodeJS.Timeout;

    const scrollHandler = () => {
      clearTimeout(scrollTimer);

      scrollTimer = setTimeout(() => {
        const scrollY = window.scrollY;
        const windowHeight = window.innerHeight;
        const documentHeight = document.documentElement.scrollHeight;
        const scrollPercentage = Math.round(
          ((scrollY + windowHeight) / documentHeight) * 100
        );

        if (scrollPercentage > maxScroll) {
          maxScroll = scrollPercentage;

          const data: ScrollData = {
            depth: scrollY,
            percentage: scrollPercentage,
            direction: scrollY > lastScrollY ? 'down' : 'up',
            velocity: Math.abs(scrollY - lastScrollY),
            timestamp: new Date().toISOString(),
          };

          // Track milestones
          if (
            scrollPercentage >= 25 && maxScroll < 25 ||
            scrollPercentage >= 50 && maxScroll < 50 ||
            scrollPercentage >= 75 && maxScroll < 75 ||
            scrollPercentage >= 90
          ) {
            this.trackScroll(data);
          }
        }

        lastScrollY = scrollY;
      }, 150);
    };

    window.addEventListener('scroll', scrollHandler, { passive: true });
    this.listeners.set('scroll', scrollHandler);
  }

  /**
   * Set up error tracking
   */
  private setupErrorTracking(): void {
    if (typeof window === 'undefined') return;

    const errorHandler = (event: ErrorEvent) => {
      this.trackError({
        message: event.message,
        source: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack,
        timestamp: new Date().toISOString(),
      });
    };

    const unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
      this.trackError({
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        timestamp: new Date().toISOString(),
      });
    };

    window.addEventListener('error', errorHandler);
    window.addEventListener('unhandledrejection', unhandledRejectionHandler);
    
    this.listeners.set('error', errorHandler);
    this.listeners.set('unhandledrejection', unhandledRejectionHandler);
  }

  /**
   * Set up performance tracking
   */
  private setupPerformanceTracking(): void {
    if (typeof window === 'undefined' || !window.performance) return;

    // Track page load performance
    window.addEventListener('load', () => {
      setTimeout(() => {
        const perfData = this.getPerformanceMetrics();
        if (perfData) {
          this.trackPerformance(perfData);
        }
      }, 0);
    });

    // Track Web Vitals
    this.observeWebVitals();
  }

  /**
   * Observe Web Vitals
   */
  private observeWebVitals(): void {
    if (typeof window === 'undefined' || !window.PerformanceObserver) return;

    // Largest Contentful Paint
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as any;
        
        this.trackPerformance({
          largestContentfulPaintTime: lastEntry.renderTime || lastEntry.loadTime,
        });
      });
      
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      this.observers.set('lcp', lcpObserver);
    } catch (e) {
      // LCP not supported
    }

    // First Input Delay
    try {
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const firstEntry = entries[0] as any;
        
        this.trackPerformance({
          firstInputDelay: firstEntry.processingStart - firstEntry.startTime,
        });
      });
      
      fidObserver.observe({ type: 'first-input', buffered: true });
      this.observers.set('fid', fidObserver);
    } catch (e) {
      // FID not supported
    }

    // Cumulative Layout Shift
    try {
      let cls = 0;
      const clsObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        
        entries.forEach((entry: any) => {
          if (!entry.hadRecentInput) {
            cls += entry.value;
          }
        });
        
        this.trackPerformance({
          cumulativeLayoutShift: cls,
        });
      });
      
      clsObserver.observe({ type: 'layout-shift', buffered: true });
      this.observers.set('cls', clsObserver);
    } catch (e) {
      // CLS not supported
    }
  }

  /**
   * Get performance metrics
   */
  private getPerformanceMetrics(): PerformanceContext | null {
    if (typeof window === 'undefined' || !window.performance) return null;

    const navigation = performance.getEntriesByType('navigation')[0] as any;
    const paint = performance.getEntriesByType('paint');

    if (!navigation) return null;

    const metrics: PerformanceContext = {
      pageLoadTime: navigation.loadEventEnd - navigation.fetchStart,
      domContentLoadedTime: navigation.domContentLoadedEventEnd - navigation.fetchStart,
    };

    // First Paint
    const firstPaint = paint.find(entry => entry.name === 'first-paint');
    if (firstPaint) {
      metrics.firstPaintTime = firstPaint.startTime;
    }

    // First Contentful Paint
    const firstContentfulPaint = paint.find(entry => entry.name === 'first-contentful-paint');
    if (firstContentfulPaint) {
      metrics.firstContentfulPaintTime = firstContentfulPaint.startTime;
    }

    return metrics;
  }

  /**
   * Set up session management
   */
  private setupSessionManagement(): void {
    if (typeof window === 'undefined') return;

    // Check for session timeout on visibility change
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.checkSessionTimeout();
      }
    });

    // Update activity on user interaction
    ['mousedown', 'keydown', 'touchstart'].forEach(event => {
      document.addEventListener(event, () => {
        this.updateLastActivity();
      }, { passive: true });
    });
  }

  /**
   * Check if session has timed out
   */
  private checkSessionTimeout(): void {
    const now = Date.now();
    
    if (now - this.lastActivityTime > this.config.sessionTimeout) {
      // Session has timed out, create new session
      this.endSession();
      this.startNewSession();
    }
  }

  /**
   * Start a new session
   */
  private startNewSession(): void {
    this.sessionId = uuidv4();
    this.sessionStartTime = Date.now();
    this.pageViewCount = 0;
    this.eventCount = 0;

    // Store session ID
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('analytics_session_id', this.sessionId);
      sessionStorage.setItem('analytics_session_start', String(this.sessionStartTime));
    }

    this.track('session_start', {
      isNewUser: !this.userId && !localStorage.getItem('analytics_user_id'),
    });
  }

  /**
   * End the current session
   */
  private endSession(): void {
    const sessionDuration = Date.now() - this.sessionStartTime;

    this.track('session_end', {
      duration: sessionDuration,
      pageViews: this.pageViewCount,
      events: this.eventCount,
    }, {
      immediate: true,
    });

    this.flush();
  }

  /**
   * Update last activity time
   */
  private updateLastActivity(): void {
    this.lastActivityTime = Date.now();
  }

  /**
   * Get or create session ID
   */
  private getOrCreateSession(): string {
    if (typeof window === 'undefined') return uuidv4();

    const storedSessionId = sessionStorage.getItem('analytics_session_id');
    const storedSessionStart = sessionStorage.getItem('analytics_session_start');

    if (storedSessionId && storedSessionStart) {
      const sessionAge = Date.now() - parseInt(storedSessionStart);
      
      if (sessionAge < this.config.sessionTimeout) {
        return storedSessionId;
      }
    }

    const newSessionId = uuidv4();
    sessionStorage.setItem('analytics_session_id', newSessionId);
    sessionStorage.setItem('analytics_session_start', String(Date.now()));
    
    return newSessionId;
  }

  /**
   * Get or create anonymous ID
   */
  private getOrCreateAnonymousId(): string {
    if (typeof window === 'undefined') return uuidv4();

    const storedId = localStorage.getItem('analytics_anonymous_id');
    
    if (storedId) {
      return storedId;
    }

    const newId = uuidv4();
    localStorage.setItem('analytics_anonymous_id', newId);
    
    return newId;
  }

  /**
   * Check if Do Not Track is enabled
   */
  private isDoNotTrackEnabled(): boolean {
    if (typeof window === 'undefined') return false;

    return (
      window.doNotTrack === '1' ||
      (navigator as any).doNotTrack === '1' ||
      (navigator as any).doNotTrack === 'yes'
    );
  }

  /**
   * Get current context
   */
  private getContext(): EventContext {
    const context: EventContext = {
      page: this.getPageContext(),
      device: this.getDeviceContext(),
      user: this.getUserContext(),
      session: this.getSessionContext(),
    };

    if (this.config.customDimensions) {
      context.custom = this.config.customDimensions;
    }

    return context;
  }

  /**
   * Get page context
   */
  private getPageContext(): PageContext | undefined {
    if (typeof window === 'undefined') return undefined;

    return {
      url: window.location.href,
      path: window.location.pathname,
      title: document.title,
      referrer: document.referrer,
      search: window.location.search,
      hash: window.location.hash,
    };
  }

  /**
   * Get device context
   */
  private getDeviceContext(): DeviceContext | undefined {
    if (typeof window === 'undefined') return undefined;

    return {
      type: this.getDeviceType(),
      os: this.getOS(),
      browser: this.getBrowser(),
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      screen: {
        width: window.screen.width,
        height: window.screen.height,
      },
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      online: navigator.onLine,
    };
  }

  /**
   * Get user context
   */
  private getUserContext(): UserContext {
    return {
      id: this.userId,
      anonymousId: this.anonymousId,
      traits: {},
    };
  }

  /**
   * Get session context
   */
  private getSessionContext(): SessionContext {
    return {
      id: this.sessionId,
      startTime: new Date(this.sessionStartTime).toISOString(),
      duration: Date.now() - this.sessionStartTime,
      pageViews: this.pageViewCount,
      events: this.eventCount,
      isNew: this.eventCount === 0,
    };
  }

  /**
   * Get device type
   */
  private getDeviceType(): 'desktop' | 'mobile' | 'tablet' {
    if (typeof window === 'undefined') return 'desktop';

    const userAgent = navigator.userAgent;
    
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      return 'tablet';
    }
    
    if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
      return 'mobile';
    }
    
    return 'desktop';
  }

  /**
   * Get operating system
   */
  private getOS(): string {
    if (typeof window === 'undefined') return 'unknown';

    const userAgent = navigator.userAgent;
    
    if (userAgent.indexOf('Win') !== -1) return 'Windows';
    if (userAgent.indexOf('Mac') !== -1) return 'MacOS';
    if (userAgent.indexOf('Linux') !== -1) return 'Linux';
    if (userAgent.indexOf('Android') !== -1) return 'Android';
    if (userAgent.indexOf('iOS') !== -1) return 'iOS';
    
    return 'Unknown';
  }

  /**
   * Get browser name
   */
  private getBrowser(): string {
    if (typeof window === 'undefined') return 'unknown';

    const userAgent = navigator.userAgent;
    
    if (userAgent.indexOf('Chrome') !== -1) return 'Chrome';
    if (userAgent.indexOf('Safari') !== -1) return 'Safari';
    if (userAgent.indexOf('Firefox') !== -1) return 'Firefox';
    if (userAgent.indexOf('Edge') !== -1) return 'Edge';
    if (userAgent.indexOf('Opera') !== -1) return 'Opera';
    
    return 'Unknown';
  }

  /**
   * Add event to queue
   */
  private addToQueue(event: TrackEvent): void {
    this.queue.push(event);

    if (this.queue.length >= this.config.batchSize) {
      this.flush();
    }
  }

  /**
   * Start flush interval
   */
  private startFlushInterval(): void {
    this.flushTimer = setInterval(() => {
      if (this.queue.length > 0) {
        this.flush();
      }
    }, this.config.flushInterval);
  }

  /**
   * Flush events to server
   */
  async flush(): Promise<void> {
    if (this.queue.length === 0) return;

    const events = [...this.queue];
    this.queue = [];

    try {
      const response = await fetch(this.config.endpoint!, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          events,
          sessionId: this.sessionId,
        }),
      });

      if (!response.ok) {
        // Re-add events to queue on failure
        this.queue.unshift(...events);
        console.error('Failed to send analytics events:', response.statusText);
      }
    } catch (error) {
      // Re-add events to queue on error
      this.queue.unshift(...events);
      console.error('Error sending analytics events:', error);
    }
  }

  /**
   * Destroy the tracker
   */
  destroy(): void {
    // End session
    this.endSession();

    // Clear timers
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    // Remove event listeners
    this.listeners.forEach((handler, event) => {
      if (event === 'click') {
        document.removeEventListener('click', handler, true);
      } else {
        window.removeEventListener(event, handler);
      }
    });

    // Disconnect observers
    this.observers.forEach(observer => {
      observer.disconnect();
    });

    this.listeners.clear();
    this.observers.clear();
    this.queue = [];
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let trackerInstance: AnalyticsTracker | null = null;

export function getTracker(config?: Partial<TrackerConfig>): AnalyticsTracker {
  if (!trackerInstance) {
    trackerInstance = new AnalyticsTracker(config);
  }
  return trackerInstance;
}

// ============================================================================
// React Hook
// ============================================================================

export function useAnalyticsTracker() {
  const tracker = getTracker();

  return {
    track: tracker.track.bind(tracker),
    trackPageView: tracker.trackPageView.bind(tracker),
    trackGoal: tracker.trackGoal.bind(tracker),
    trackError: tracker.trackError.bind(tracker),
    identify: tracker.identify.bind(tracker),
    trackEngagement: tracker.trackEngagement.bind(tracker),
  };
}