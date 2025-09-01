// app/api/analytics/track/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { headers } from 'next/headers';

// Validation schemas
const trackEventSchema = z.object({
  type: z.string().min(1).max(50),
  data: z.record(z.any()).optional(),
  timestamp: z.string().datetime().optional(),
  sessionId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  metadata: z.record(z.any()).optional(),
});

const batchTrackSchema = z.object({
  events: z.array(trackEventSchema).min(1).max(100),
  sessionId: z.string().uuid().optional(),
});

// Event type definitions
const EVENT_TYPES = {
  // User actions
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_SIGNUP: 'user.signup',
  USER_PROFILE_UPDATE: 'user.profile.update',
  
  // Session events
  SESSION_START: 'session.start',
  SESSION_END: 'session.end',
  SESSION_PAUSE: 'session.pause',
  SESSION_RESUME: 'session.resume',
  
  // Activity tracking
  ACTIVITY_START: 'activity.start',
  ACTIVITY_END: 'activity.end',
  APP_SWITCH: 'app.switch',
  WEBSITE_VISIT: 'website.visit',
  
  // Task events
  TASK_CREATE: 'task.create',
  TASK_UPDATE: 'task.update',
  TASK_COMPLETE: 'task.complete',
  TASK_DELETE: 'task.delete',
  
  // Screenshot events
  SCREENSHOT_CAPTURE: 'screenshot.capture',
  SCREENSHOT_UPLOAD: 'screenshot.upload',
  SCREENSHOT_ANALYZE: 'screenshot.analyze',
  
  // Report events
  REPORT_GENERATE: 'report.generate',
  REPORT_EXPORT: 'report.export',
  REPORT_SHARE: 'report.share',
  
  // Goal events
  GOAL_CREATE: 'goal.create',
  GOAL_ACHIEVE: 'goal.achieve',
  GOAL_UPDATE: 'goal.update',
  
  // UI interactions
  BUTTON_CLICK: 'ui.button.click',
  LINK_CLICK: 'ui.link.click',
  FORM_SUBMIT: 'ui.form.submit',
  PAGE_VIEW: 'ui.page.view',
  MODAL_OPEN: 'ui.modal.open',
  
  // Performance metrics
  PERF_PAGE_LOAD: 'performance.page.load',
  PERF_API_CALL: 'performance.api.call',
  PERF_RENDER: 'performance.render',
  
  // Error events
  ERROR_CLIENT: 'error.client',
  ERROR_SERVER: 'error.server',
  ERROR_NETWORK: 'error.network',
  
  // Custom events
  CUSTOM: 'custom',
} as const;

// Rate limiting configuration
const RATE_LIMITS = {
  events_per_minute: 100,
  events_per_hour: 2000,
  events_per_day: 20000,
};

// Track single event
export async function POST(request: NextRequest) {
  try {
    // Get authenticated user (optional for some events)
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    // Parse request body
    const body = await request.json();
    
    // Handle batch tracking
    if (Array.isArray(body.events)) {
      return handleBatchTrack(body, user?.id);
    }
    
    // Validate single event
    const validationResult = trackEventSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid event data',
            details: validationResult.error.errors,
          },
        },
        { status: 400 }
      );
    }
    
    const eventData = validationResult.data;
    
    // Check rate limiting
    const rateLimitCheck = await checkRateLimit(
      user?.id || getClientId(request),
      'track_event'
    );
    
    if (!rateLimitCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many events',
            retryAfter: rateLimitCheck.retryAfter,
          },
        },
        { status: 429 }
      );
    }
    
    // Enrich event data
    const enrichedEvent = await enrichEvent(eventData, request, user?.id);
    
    // Store event
    const { data: storedEvent, error: storeError } = await supabase
      .from('analytics_events')
      .insert({
        ...enrichedEvent,
        user_id: enrichedEvent.userId || user?.id,
        created_at: enrichedEvent.timestamp,
      })
      .select()
      .single();
    
    if (storeError) {
      throw storeError;
    }
    
    // Process event asynchronously
    await processEvent(storedEvent);
    
    // Update real-time metrics
    await updateRealtimeMetrics(storedEvent);
    
    return NextResponse.json(
      {
        success: true,
        data: {
          eventId: storedEvent.id,
          processed: true,
          timestamp: storedEvent.created_at,
        },
      },
      { status: 200 }
    );
    
  } catch (error) {
    console.error('Error tracking event:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to track event',
        },
      },
      { status: 500 }
    );
  }
}

// Handle batch event tracking
async function handleBatchTrack(body: any, userId?: string) {
  const validationResult = batchTrackSchema.safeParse(body);
  
  if (!validationResult.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid batch data',
          details: validationResult.error.errors,
        },
      },
      { status: 400 }
    );
  }
  
  const { events, sessionId } = validationResult.data;
  const supabase = createClient();
  
  // Process events in batch
  const processedEvents = await Promise.allSettled(
    events.map(async (event) => {
      const enrichedEvent = await enrichEvent(
        { ...event, sessionId: sessionId || event.sessionId },
        null,
        userId
      );
      
      return supabase
        .from('analytics_events')
        .insert({
          ...enrichedEvent,
          user_id: userId,
          created_at: enrichedEvent.timestamp,
        })
        .select()
        .single();
    })
  );
  
  // Count successful and failed events
  const results = processedEvents.reduce(
    (acc, result) => {
      if (result.status === 'fulfilled' && !result.value.error) {
        acc.successful.push(result.value.data);
      } else {
        acc.failed.push(result);
      }
      return acc;
    },
    { successful: [] as any[], failed: [] as any[] }
  );
  
  // Process successful events asynchronously
  results.successful.forEach((event) => {
    processEvent(event).catch(console.error);
  });
  
  return NextResponse.json(
    {
      success: true,
      data: {
        total: events.length,
        successful: results.successful.length,
        failed: results.failed.length,
        events: results.successful.map((e) => ({
          eventId: e.id,
          type: e.type,
          timestamp: e.created_at,
        })),
      },
    },
    { status: 200 }
  );
}

// Get analytics data
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      );
    }
    
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate') || 
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = searchParams.get('endDate') || new Date().toISOString();
    const eventType = searchParams.get('type');
    const groupBy = searchParams.get('groupBy') || 'day';
    const metrics = searchParams.get('metrics')?.split(',') || ['count'];
    
    // Fetch events
    let query = supabase
      .from('analytics_events')
      .select('*')
      .eq('user_id', user.id)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: false });
    
    if (eventType) {
      query = query.eq('type', eventType);
    }
    
    const { data: events, error: fetchError } = await query;
    
    if (fetchError) {
      throw fetchError;
    }
    
    // Aggregate data
    const aggregated = aggregateEvents(events || [], groupBy, metrics);
    
    // Calculate summary statistics
    const summary = calculateSummary(events || []);
    
    return NextResponse.json(
      {
        success: true,
        data: {
          events: aggregated,
          summary,
          metadata: {
            startDate,
            endDate,
            totalEvents: events?.length || 0,
            groupBy,
            metrics,
          },
        },
      },
      { status: 200 }
    );
    
  } catch (error) {
    console.error('Error fetching analytics:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch analytics',
        },
      },
      { status: 500 }
    );
  }
}

// Delete analytics data (GDPR compliance)
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      );
    }
    
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const before = searchParams.get('before');
    const eventType = searchParams.get('type');
    
    // Build delete query
    let query = supabase
      .from('analytics_events')
      .delete()
      .eq('user_id', user.id);
    
    if (before) {
      query = query.lt('created_at', before);
    }
    
    if (eventType) {
      query = query.eq('type', eventType);
    }
    
    const { error: deleteError } = await query;
    
    if (deleteError) {
      throw deleteError;
    }
    
    // Log data deletion
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'analytics_data_deleted',
      resource_type: 'analytics',
      metadata: {
        before,
        eventType,
      },
      created_at: new Date().toISOString(),
    });
    
    return NextResponse.json(
      {
        success: true,
        data: {
          message: 'Analytics data deleted successfully',
        },
      },
      { status: 200 }
    );
    
  } catch (error) {
    console.error('Error deleting analytics:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to delete analytics',
        },
      },
      { status: 500 }
    );
  }
}

// Helper functions

async function enrichEvent(
  event: z.infer<typeof trackEventSchema>,
  request: NextRequest | null,
  userId?: string
) {
  const enriched: any = {
    ...event,
    timestamp: event.timestamp || new Date().toISOString(),
    userId: event.userId || userId,
  };
  
  // Add request context if available
  if (request) {
    const headersList = headers();
    enriched.context = {
      ip: headersList.get('x-forwarded-for') || 
          headersList.get('x-real-ip'),
      userAgent: headersList.get('user-agent'),
      referer: headersList.get('referer'),
      origin: headersList.get('origin'),
    };
  }
  
  // Add device information
  enriched.device = getDeviceInfo(enriched.context?.userAgent);
  
  // Add session information
  if (enriched.sessionId) {
    const supabase = createClient();
    const { data: session } = await supabase
      .from('sessions')
      .select('id, start_time, productivity_score')
      .eq('id', enriched.sessionId)
      .single();
    
    if (session) {
      enriched.sessionData = session;
    }
  }
  
  return enriched;
}

async function processEvent(event: any) {
  const supabase = createClient();
  
  // Update user activity
  if (event.user_id) {
    await supabase
      .from('user_profiles')
      .update({
        last_active_at: event.created_at,
      })
      .eq('user_id', event.user_id);
  }
  
  // Process specific event types
  switch (event.type) {
    case EVENT_TYPES.SESSION_START:
      await handleSessionStart(event);
      break;
    case EVENT_TYPES.SESSION_END:
      await handleSessionEnd(event);
      break;
    case EVENT_TYPES.TASK_COMPLETE:
      await handleTaskComplete(event);
      break;
    case EVENT_TYPES.GOAL_ACHIEVE:
      await handleGoalAchieve(event);
      break;
    case EVENT_TYPES.ERROR_CLIENT:
      await handleClientError(event);
      break;
    default:
      // Generic event processing
      break;
  }
  
  // Update aggregated metrics
  await updateAggregatedMetrics(event);
}

async function updateRealtimeMetrics(event: any) {
  if (!event.user_id) return;
  
  const supabase = createClient();
  
  // Update real-time dashboard metrics
  const metricsKey = `realtime:${event.user_id}:${new Date().toISOString().slice(0, 10)}`;
  
  const { data: existing } = await supabase
    .from('realtime_metrics')
    .select('*')
    .eq('key', metricsKey)
    .single();
  
  const metrics = existing?.metrics || {
    events: 0,
    sessions: 0,
    tasks: 0,
    productivity: 0,
  };
  
  metrics.events += 1;
  
  if (event.type === EVENT_TYPES.SESSION_START) {
    metrics.sessions += 1;
  }
  
  if (event.type === EVENT_TYPES.TASK_COMPLETE) {
    metrics.tasks += 1;
  }
  
  await supabase
    .from('realtime_metrics')
    .upsert({
      key: metricsKey,
      user_id: event.user_id,
      metrics,
      updated_at: new Date().toISOString(),
    });
}

async function updateAggregatedMetrics(event: any) {
  if (!event.user_id) return;
  
  const supabase = createClient();
  const date = new Date(event.created_at).toISOString().slice(0, 10);
  
  // Update daily aggregates
  const { data: existing } = await supabase
    .from('analytics_aggregates')
    .select('*')
    .eq('user_id', event.user_id)
    .eq('date', date)
    .eq('type', 'daily')
    .single();
  
  const aggregates = existing?.data || {
    total_events: 0,
    unique_sessions: new Set(),
    event_types: {},
  };
  
  aggregates.total_events += 1;
  
  if (event.sessionId) {
    aggregates.unique_sessions.add(event.sessionId);
  }
  
  aggregates.event_types[event.type] = 
    (aggregates.event_types[event.type] || 0) + 1;
  
  await supabase
    .from('analytics_aggregates')
    .upsert({
      user_id: event.user_id,
      date,
      type: 'daily',
      data: aggregates,
      updated_at: new Date().toISOString(),
    });
}

async function checkRateLimit(
  identifier: string,
  action: string
): Promise<{ allowed: boolean; retryAfter?: number }> {
  const supabase = createClient();
  const now = new Date();
  const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);
  
  const { count } = await supabase
    .from('rate_limits')
    .select('*', { count: 'exact' })
    .eq('identifier', identifier)
    .eq('action', action)
    .gte('created_at', oneMinuteAgo.toISOString());
  
  if ((count || 0) >= RATE_LIMITS.events_per_minute) {
    return {
      allowed: false,
      retryAfter: 60,
    };
  }
  
  // Log rate limit check
  await supabase.from('rate_limits').insert({
    identifier,
    action,
    created_at: now.toISOString(),
  });
  
  return { allowed: true };
}

function getClientId(request: NextRequest): string {
  const headersList = headers();
  const ip = headersList.get('x-forwarded-for') || 
             headersList.get('x-real-ip') || 
             'unknown';
  const userAgent = headersList.get('user-agent') || 'unknown';
  
  // Create a simple hash from IP and user agent
  return Buffer.from(`${ip}:${userAgent}`).toString('base64').slice(0, 16);
}

function getDeviceInfo(userAgent?: string | null) {
  if (!userAgent) return null;
  
  const isMobile = /Mobile|Android|iPhone/i.test(userAgent);
  const isTablet = /iPad|Tablet/i.test(userAgent);
  const isDesktop = !isMobile && !isTablet;
  
  let os = 'unknown';
  if (/Windows/i.test(userAgent)) os = 'windows';
  else if (/Mac/i.test(userAgent)) os = 'macos';
  else if (/Linux/i.test(userAgent)) os = 'linux';
  else if (/Android/i.test(userAgent)) os = 'android';
  else if (/iOS|iPhone|iPad/i.test(userAgent)) os = 'ios';
  
  let browser = 'unknown';
  if (/Chrome/i.test(userAgent)) browser = 'chrome';
  else if (/Firefox/i.test(userAgent)) browser = 'firefox';
  else if (/Safari/i.test(userAgent)) browser = 'safari';
  else if (/Edge/i.test(userAgent)) browser = 'edge';
  
  return {
    type: isDesktop ? 'desktop' : isTablet ? 'tablet' : 'mobile',
    os,
    browser,
  };
}

function aggregateEvents(
  events: any[],
  groupBy: string,
  metrics: string[]
) {
  const groups = new Map();
  
  events.forEach((event) => {
    const key = getGroupKey(event, groupBy);
    
    if (!groups.has(key)) {
      groups.set(key, {
        group: key,
        count: 0,
        events: [],
      });
    }
    
    const group = groups.get(key);
    group.count += 1;
    group.events.push(event);
  });
  
  return Array.from(groups.values()).map((group) => {
    const result: any = {
      group: group.group,
      count: group.count,
    };
    
    // Calculate additional metrics
    if (metrics.includes('unique_users')) {
      result.unique_users = new Set(
        group.events.map((e: any) => e.user_id)
      ).size;
    }
    
    if (metrics.includes('unique_sessions')) {
      result.unique_sessions = new Set(
        group.events.map((e: any) => e.session_id).filter(Boolean)
      ).size;
    }
    
    if (metrics.includes('event_types')) {
      result.event_types = group.events.reduce((acc: any, e: any) => {
        acc[e.type] = (acc[e.type] || 0) + 1;
        return acc;
      }, {});
    }
    
    return result;
  });
}

function getGroupKey(event: any, groupBy: string): string {
  const date = new Date(event.created_at);
  
  switch (groupBy) {
    case 'hour':
      return date.toISOString().slice(0, 13);
    case 'day':
      return date.toISOString().slice(0, 10);
    case 'week':
      const week = Math.floor(date.getTime() / (7 * 24 * 60 * 60 * 1000));
      return `week-${week}`;
    case 'month':
      return date.toISOString().slice(0, 7);
    case 'type':
      return event.type;
    default:
      return 'all';
  }
}

function calculateSummary(events: any[]) {
  if (events.length === 0) {
    return {
      total: 0,
      uniqueUsers: 0,
      uniqueSessions: 0,
      topEvents: [],
    };
  }
  
  const eventCounts = new Map();
  const users = new Set();
  const sessions = new Set();
  
  events.forEach((event) => {
    eventCounts.set(event.type, (eventCounts.get(event.type) || 0) + 1);
    if (event.user_id) users.add(event.user_id);
    if (event.session_id) sessions.add(event.session_id);
  });
  
  const topEvents = Array.from(eventCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([type, count]) => ({ type, count }));
  
  return {
    total: events.length,
    uniqueUsers: users.size,
    uniqueSessions: sessions.size,
    topEvents,
  };
}

// Event-specific handlers
async function handleSessionStart(event: any) {
  // Update active sessions count
  console.log('Session started:', event.sessionId);
}

async function handleSessionEnd(event: any) {
  // Calculate session duration and productivity
  console.log('Session ended:', event.sessionId);
}

async function handleTaskComplete(event: any) {
  // Update task metrics
  console.log('Task completed:', event.data?.taskId);
}

async function handleGoalAchieve(event: any) {
  // Create achievement notification
  console.log('Goal achieved:', event.data?.goalId);
}

async function handleClientError(event: any) {
  // Log to error tracking service
  console.error('Client error:', event.data);
}