// lib/hooks/use-analytics.ts
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRealtime } from '@/lib/hooks/use-realtime';
import { toast } from '@/components/ui/use-toast';
import { 
  startOfDay, 
  endOfDay, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth,
  subDays,
  subWeeks,
  subMonths,
  eachDayOfInterval,
  eachHourOfInterval,
  format,
  differenceInMinutes,
  differenceInHours,
  parseISO
} from 'date-fns';

interface AnalyticsData {
  productivity: ProductivityAnalytics;
  activities: ActivityAnalytics;
  patterns: PatternAnalytics;
  predictions: PredictionAnalytics;
  comparisons: ComparisonAnalytics;
  realtime: RealtimeAnalytics;
}

interface ProductivityAnalytics {
  current: number;
  average: number;
  trend: number;
  distribution: {
    productive: number;
    neutral: number;
    unproductive: number;
  };
  timeline: Array<{
    timestamp: string;
    score: number;
    duration: number;
  }>;
  byHour: Array<{
    hour: number;
    score: number;
    samples: number;
  }>;
  byDay: Array<{
    day: string;
    score: number;
    duration: number;
  }>;
  byCategory: Array<{
    category: string;
    score: number;
    duration: number;
    percentage: number;
  }>;
  streaks: {
    current: number;
    longest: number;
    dates: string[];
  };
}

interface ActivityAnalytics {
  totalTime: number;
  activeTime: number;
  idleTime: number;
  breaks: number;
  averageSessionLength: number;
  applications: Array<{
    name: string;
    category: string;
    duration: number;
    launches: number;
    productivity: number;
    icon?: string;
  }>;
  websites: Array<{
    domain: string;
    title: string;
    duration: number;
    visits: number;
    productivity: number;
    favicon?: string;
  }>;
  categories: Array<{
    name: string;
    duration: number;
    percentage: number;
    trend: number;
  }>;
  keystrokes: number;
  clicks: number;
  scrollDistance: number;
}

interface PatternAnalytics {
  workingHours: {
    start: string;
    end: string;
    consistency: number;
  };
  peakHours: Array<{
    hour: number;
    productivity: number;
    frequency: number;
  }>;
  focusPatterns: Array<{
    timeOfDay: string;
    duration: number;
    frequency: number;
    productivity: number;
  }>;
  breakPatterns: Array<{
    time: string;
    duration: number;
    frequency: number;
  }>;
  distractionTriggers: Array<{
    trigger: string;
    frequency: number;
    impact: number;
    suggestions: string[];
  }>;
  weeklyPattern: Array<{
    dayOfWeek: number;
    productivity: number;
    workHours: number;
  }>;
}

interface PredictionAnalytics {
  nextDayProductivity: {
    predicted: number;
    confidence: number;
    factors: string[];
  };
  burnoutRisk: {
    level: 'low' | 'medium' | 'high';
    score: number;
    indicators: string[];
    recommendations: string[];
  };
  goalCompletion: {
    onTrack: boolean;
    predictedCompletion: string;
    requiredDailyProgress: number;
  };
  suggestions: Array<{
    type: 'productivity' | 'health' | 'focus' | 'break';
    title: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
    action?: () => void;
  }>;
}

interface ComparisonAnalytics {
  previousPeriod: {
    productivity: number;
    change: number;
    improved: string[];
    declined: string[];
  };
  teamAverage?: {
    productivity: number;
    percentile: number;
    ranking: number;
    totalMembers: number;
  };
  industryBenchmark?: {
    productivity: number;
    percentile: number;
    category: string;
  };
  personalBest: {
    productivity: number;
    date: string;
    daysSince: number;
  };
}

interface RealtimeAnalytics {
  currentActivity: {
    application: string;
    website?: string;
    duration: number;
    productivity: number;
    category: string;
  };
  currentSession: {
    startTime: string;
    duration: number;
    productivity: number;
    focusLevel: number;
    breaks: number;
  };
  notifications: Array<{
    type: 'achievement' | 'warning' | 'tip';
    message: string;
    timestamp: string;
  }>;
  liveProductivity: number;
  activePeers?: number;
}

interface AnalyticsFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  period?: 'today' | 'yesterday' | 'week' | 'month' | 'quarter' | 'year' | 'custom';
  categories?: string[];
  applications?: string[];
  minProductivity?: number;
  sessionId?: string;
  userId?: string;
  teamId?: string;
}

export function useAnalytics(filters?: AnalyticsFilters) {
  const supabase = createClient();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Calculate date range based on period
  const dateRange = useMemo(() => {
    if (filters?.dateRange) {
      return filters.dateRange;
    }

    const now = new Date();
    let start: Date;
    let end: Date = now;

    switch (filters?.period || 'today') {
      case 'today':
        start = startOfDay(now);
        end = endOfDay(now);
        break;
      case 'yesterday':
        start = startOfDay(subDays(now, 1));
        end = endOfDay(subDays(now, 1));
        break;
      case 'week':
        start = startOfWeek(now);
        end = endOfWeek(now);
        break;
      case 'month':
        start = startOfMonth(now);
        end = endOfMonth(now);
        break;
      case 'quarter':
        start = startOfMonth(subMonths(now, 2));
        end = endOfMonth(now);
        break;
      case 'year':
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31);
        break;
      default:
        start = subDays(now, 7);
    }

    return { start, end };
  }, [filters?.dateRange, filters?.period]);

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const userId = filters?.userId || userData.user.id;

      // Fetch productivity data
      const productivity = await fetchProductivityAnalytics(
        supabase, 
        userId, 
        dateRange,
        filters
      );

      // Fetch activity data
      const activities = await fetchActivityAnalytics(
        supabase,
        userId,
        dateRange,
        filters
      );

      // Analyze patterns
      const patterns = await analyzePatterns(
        supabase,
        userId,
        dateRange
      );

      // Generate predictions
      const predictions = await generatePredictions(
        productivity,
        activities,
        patterns
      );

      // Fetch comparisons
      const comparisons = await fetchComparisons(
        supabase,
        userId,
        dateRange,
        productivity.current
      );

      // Get realtime data
      const realtime = await fetchRealtimeAnalytics(
        supabase,
        userId
      );

      setData({
        productivity,
        activities,
        patterns,
        predictions,
        comparisons,
        realtime
      });
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [dateRange, filters, supabase]);

  // Track event
  const trackEvent = useCallback(async (
    eventType: string,
    eventData: Record<string, any>
  ) => {
    try {
      const response = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: eventType,
          data: eventData,
          timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) throw new Error('Failed to track event');
    } catch (err) {
      console.error('Error tracking event:', err);
    }
  }, []);

  // Export analytics
  const exportAnalytics = useCallback(async (
    format: 'csv' | 'json' | 'pdf' = 'csv'
  ) => {
    try {
      const response = await fetch('/api/analytics/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data,
          format,
          dateRange
        })
      });

      if (!response.ok) throw new Error('Failed to export analytics');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${format(dateRange.start, 'yyyy-MM-dd')}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Analytics exported',
        description: `Your analytics have been exported as ${format.toUpperCase()}.`,
      });
    } catch (err) {
      console.error('Error exporting analytics:', err);
      toast({
        title: 'Error',
        description: 'Failed to export analytics.',
        variant: 'destructive',
      });
    }
  }, [data, dateRange]);

  // Subscribe to realtime updates
  useRealtime('activities', {
    onInsert: (payload) => {
      if (payload.new.user_id === filters?.userId) {
        // Update realtime analytics
        fetchAnalytics();
      }
    }
  });

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    data,
    loading,
    error,
    dateRange,
    trackEvent,
    exportAnalytics,
    refetch: fetchAnalytics
  };
}

// Helper function to fetch productivity analytics
async function fetchProductivityAnalytics(
  supabase: any,
  userId: string,
  dateRange: { start: Date; end: Date },
  filters?: AnalyticsFilters
): Promise<ProductivityAnalytics> {
  const { data, error } = await supabase
    .from('productivity_scores')
    .select('*')
    .eq('user_id', userId)
    .gte('timestamp', dateRange.start.toISOString())
    .lte('timestamp', dateRange.end.toISOString())
    .order('timestamp', { ascending: true });

  if (error) throw error;

  // Calculate metrics
  const scores = data.map((d: any) => d.score);
  const average = scores.reduce((a: number, b: number) => a + b, 0) / scores.length || 0;
  const current = scores[scores.length - 1] || 0;

  // Calculate trend
  const midpoint = Math.floor(scores.length / 2);
  const firstHalf = scores.slice(0, midpoint);
  const secondHalf = scores.slice(midpoint);
  const firstAvg = firstHalf.reduce((a: number, b: number) => a + b, 0) / firstHalf.length || 0;
  const secondAvg = secondHalf.reduce((a: number, b: number) => a + b, 0) / secondHalf.length || 0;
  const trend = secondAvg - firstAvg;

  // Calculate distribution
  const productive = data.filter((d: any) => d.score >= 70).length;
  const neutral = data.filter((d: any) => d.score >= 40 && d.score < 70).length;
  const unproductive = data.filter((d: any) => d.score < 40).length;
  const total = data.length || 1;

  // Calculate hourly distribution
  const byHour = Array.from({ length: 24 }, (_, hour) => {
    const hourData = data.filter((d: any) => 
      new Date(d.timestamp).getHours() === hour
    );
    return {
      hour,
      score: hourData.reduce((a: number, b: any) => a + b.score, 0) / hourData.length || 0,
      samples: hourData.length
    };
  });

  // Calculate daily scores
  const days = eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
  const byDay = days.map(day => {
    const dayData = data.filter((d: any) => 
      format(parseISO(d.timestamp), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
    );
    return {
      day: format(day, 'yyyy-MM-dd'),
      score: dayData.reduce((a: number, b: any) => a + b.score, 0) / dayData.length || 0,
      duration: dayData.reduce((a: number, b: any) => a + b.duration, 0)
    };
  });

  // Calculate streaks
  const productiveDays = byDay.filter(d => d.score >= 70).map(d => d.day);
  const streaks = calculateStreaks(productiveDays);

  return {
    current,
    average,
    trend,
    distribution: {
      productive: (productive / total) * 100,
      neutral: (neutral / total) * 100,
      unproductive: (unproductive / total) * 100
    },
    timeline: data.map((d: any) => ({
      timestamp: d.timestamp,
      score: d.score,
      duration: d.duration
    })),
    byHour,
    byDay,
    byCategory: [], // Populated by activity data
    streaks
  };
}

// Helper function to fetch activity analytics
async function fetchActivityAnalytics(
  supabase: any,
  userId: string,
  dateRange: { start: Date; end: Date },
  filters?: AnalyticsFilters
): Promise<ActivityAnalytics> {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', userId)
    .gte('start_time', dateRange.start.toISOString())
    .lte('end_time', dateRange.end.toISOString())
    .order('start_time', { ascending: true });

  if (error) throw error;

  // Calculate total times
  const totalTime = data.reduce((acc: number, activity: any) => {
    const duration = differenceInMinutes(
      parseISO(activity.end_time),
      parseISO(activity.start_time)
    );
    return acc + duration;
  }, 0);

  const idleActivities = data.filter((a: any) => a.type === 'idle');
  const idleTime = idleActivities.reduce((acc: number, activity: any) => {
    const duration = differenceInMinutes(
      parseISO(activity.end_time),
      parseISO(activity.start_time)
    );
    return acc + duration;
  }, 0);

  const activeTime = totalTime - idleTime;

  // Group by application
  const appMap = new Map();
  data.forEach((activity: any) => {
    if (activity.application) {
      const existing = appMap.get(activity.application) || {
        name: activity.application,
        category: activity.category || 'Other',
        duration: 0,
        launches: 0,
        productivity: 0
      };
      
      const duration = differenceInMinutes(
        parseISO(activity.end_time),
        parseISO(activity.start_time)
      );
      
      existing.duration += duration;
      existing.launches += 1;
      existing.productivity = activity.productivity_score || 50;
      
      appMap.set(activity.application, existing);
    }
  });

  const applications = Array.from(appMap.values())
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 20);

  // Group by website
  const siteMap = new Map();
  data.forEach((activity: any) => {
    if (activity.url) {
      const url = new URL(activity.url);
      const domain = url.hostname;
      
      const existing = siteMap.get(domain) || {
        domain,
        title: activity.title || domain,
        duration: 0,
        visits: 0,
        productivity: 0
      };
      
      const duration = differenceInMinutes(
        parseISO(activity.end_time),
        parseISO(activity.start_time)
      );
      
      existing.duration += duration;
      existing.visits += 1;
      existing.productivity = activity.productivity_score || 50;
      
      siteMap.set(domain, existing);
    }
  });

  const websites = Array.from(siteMap.values())
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 20);

  // Group by category
  const categoryMap = new Map();
  data.forEach((activity: any) => {
    const category = activity.category || 'Other';
    const existing = categoryMap.get(category) || {
      name: category,
      duration: 0,
      percentage: 0,
      trend: 0
    };
    
    const duration = differenceInMinutes(
      parseISO(activity.end_time),
      parseISO(activity.start_time)
    );
    
    existing.duration += duration;
    categoryMap.set(category, existing);
  });

  const categories = Array.from(categoryMap.values())
    .map(cat => ({
      ...cat,
      percentage: (cat.duration / totalTime) * 100
    }))
    .sort((a, b) => b.duration - a.duration);

  // Calculate break count
  const breaks = data.filter((a: any) => a.type === 'break').length;

  // Calculate average session length
  const sessions = data.filter((a: any) => a.type === 'session');
  const averageSessionLength = sessions.length > 0
    ? sessions.reduce((acc: number, s: any) => {
        const duration = differenceInMinutes(
          parseISO(s.end_time),
          parseISO(s.start_time)
        );
        return acc + duration;
      }, 0) / sessions.length
    : 0;

  return {
    totalTime,
    activeTime,
    idleTime,
    breaks,
    averageSessionLength,
    applications,
    websites,
    categories,
    keystrokes: data.reduce((acc: number, a: any) => acc + (a.keystrokes || 0), 0),
    clicks: data.reduce((acc: number, a: any) => acc + (a.clicks || 0), 0),
    scrollDistance: data.reduce((acc: number, a: any) => acc + (a.scroll_distance || 0), 0)
  };
}

// Helper function to analyze patterns
async function analyzePatterns(
  supabase: any,
  userId: string,
  dateRange: { start: Date; end: Date }
): Promise<PatternAnalytics> {
  // This would involve more complex analysis
  // For now, returning mock data structure
  return {
    workingHours: {
      start: '09:00',
      end: '18:00',
      consistency: 85
    },
    peakHours: [
      { hour: 10, productivity: 85, frequency: 0.8 },
      { hour: 11, productivity: 82, frequency: 0.75 },
      { hour: 14, productivity: 78, frequency: 0.7 }
    ],
    focusPatterns: [
      {
        timeOfDay: 'morning',
        duration: 90,
        frequency: 0.6,
        productivity: 80
      }
    ],
    breakPatterns: [
      {
        time: '12:00',
        duration: 45,
        frequency: 0.9
      }
    ],
    distractionTriggers: [
      {
        trigger: 'Social Media',
        frequency: 15,
        impact: -20,
        suggestions: ['Use website blocker', 'Set specific times for checking']
      }
    ],
    weeklyPattern: [
      { dayOfWeek: 1, productivity: 75, workHours: 8 },
      { dayOfWeek: 2, productivity: 80, workHours: 8.5 },
      { dayOfWeek: 3, productivity: 82, workHours: 9 },
      { dayOfWeek: 4, productivity: 78, workHours: 8 },
      { dayOfWeek: 5, productivity: 70, workHours: 7 }
    ]
  };
}

// Helper function to generate predictions
async function generatePredictions(
  productivity: ProductivityAnalytics,
  activities: ActivityAnalytics,
  patterns: PatternAnalytics
): Promise<PredictionAnalytics> {
  // Simple prediction logic - would use ML in production
  const predictedProductivity = productivity.average + productivity.trend;
  
  const burnoutRisk = calculateBurnoutRisk(
    productivity,
    activities,
    patterns
  );

  return {
    nextDayProductivity: {
      predicted: Math.min(100, Math.max(0, predictedProductivity)),
      confidence: 0.75,
      factors: ['Current trend', 'Weekly pattern', 'Recent activities']
    },
    burnoutRisk,
    goalCompletion: {
      onTrack: productivity.average >= 70,
      predictedCompletion: format(new Date(), 'yyyy-MM-dd'),
      requiredDailyProgress: 75
    },
    suggestions: generateSuggestions(productivity, activities, patterns)
  };
}

// Helper function to fetch comparisons
async function fetchComparisons(
  supabase: any,
  userId: string,
  dateRange: { start: Date; end: Date },
  currentProductivity: number
): Promise<ComparisonAnalytics> {
  // Fetch previous period data
  const previousStart = subDays(dateRange.start, 
    differenceInHours(dateRange.end, dateRange.start) / 24
  );
  
  const { data: previousData } = await supabase
    .from('productivity_scores')
    .select('score')
    .eq('user_id', userId)
    .gte('timestamp', previousStart.toISOString())
    .lt('timestamp', dateRange.start.toISOString());

  const previousAverage = previousData?.length > 0
    ? previousData.reduce((a: number, b: any) => a + b.score, 0) / previousData.length
    : 0;

  const change = currentProductivity - previousAverage;

  // Fetch personal best
  const { data: bestData } = await supabase
    .from('productivity_scores')
    .select('score, timestamp')
    .eq('user_id', userId)
    .order('score', { ascending: false })
    .limit(1)
    .single();

  return {
    previousPeriod: {
      productivity: previousAverage,
      change,
      improved: change > 0 ? ['Focus time', 'Task completion'] : [],
      declined: change < 0 ? ['Break frequency', 'Distraction resistance'] : []
    },
    personalBest: {
      productivity: bestData?.score || 0,
      date: bestData?.timestamp || '',
      daysSince: bestData ? 
        Math.floor(differenceInHours(new Date(), parseISO(bestData.timestamp)) / 24) : 0
    }
  };
}

// Helper function to fetch realtime analytics
async function fetchRealtimeAnalytics(
  supabase: any,
  userId: string
): Promise<RealtimeAnalytics> {
  const { data: currentSession } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', userId)
    .is('end_time', null)
    .single();

  if (!currentSession) {
    return {
      currentActivity: {
        application: 'None',
        duration: 0,
        productivity: 0,
        category: 'Idle'
      },
      currentSession: {
        startTime: new Date().toISOString(),
        duration: 0,
        productivity: 0,
        focusLevel: 0,
        breaks: 0
      },
      notifications: [],
      liveProductivity: 0
    };
  }

  const duration = differenceInMinutes(new Date(), parseISO(currentSession.start_time));

  return {
    currentActivity: {
      application: currentSession.current_application || 'Unknown',
      website: currentSession.current_website,
      duration: currentSession.current_activity_duration || 0,
      productivity: currentSession.current_productivity || 0,
      category: currentSession.current_category || 'Other'
    },
    currentSession: {
      startTime: currentSession.start_time,
      duration,
      productivity: currentSession.productivity_score || 0,
      focusLevel: currentSession.focus_level || 0,
      breaks: currentSession.break_count || 0
    },
    notifications: [],
    liveProductivity: currentSession.productivity_score || 0
  };
}

// Helper functions
function calculateStreaks(dates: string[]): {
  current: number;
  longest: number;
  dates: string[];
} {
  if (dates.length === 0) {
    return { current: 0, longest: 0, dates: [] };
  }

  const sortedDates = dates.sort();
  let currentStreak = 1;
  let longestStreak = 1;
  let currentStreakDates = [sortedDates[0]];
  let longestStreakDates = [sortedDates[0]];

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currDate = new Date(sortedDates[i]);
    const dayDiff = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

    if (dayDiff === 1) {
      currentStreak++;
      currentStreakDates.push(sortedDates[i]);
      
      if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
        longestStreakDates = [...currentStreakDates];
      }
    } else {
      currentStreak = 1;
      currentStreakDates = [sortedDates[i]];
    }
  }

  // Check if current streak includes today
  const today = format(new Date(), 'yyyy-MM-dd');
  const lastDate = sortedDates[sortedDates.length - 1];
  const daysSinceLastDate = Math.floor(
    (new Date().getTime() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysSinceLastDate > 1) {
    currentStreak = 0;
    currentStreakDates = [];
  }

  return {
    current: currentStreak,
    longest: longestStreak,
    dates: currentStreakDates
  };
}

function calculateBurnoutRisk(
  productivity: ProductivityAnalytics,
  activities: ActivityAnalytics,
  patterns: PatternAnalytics
): PredictionAnalytics['burnoutRisk'] {
  const indicators: string[] = [];
  let riskScore = 0;

  // Check for declining productivity
  if (productivity.trend < -10) {
    indicators.push('Declining productivity trend');
    riskScore += 20;
  }

  // Check for excessive work hours
  const avgWorkHours = patterns.weeklyPattern.reduce((a, b) => a + b.workHours, 0) / 
    patterns.weeklyPattern.length;
  if (avgWorkHours > 9) {
    indicators.push('Excessive work hours');
    riskScore += 25;
  }

  // Check for insufficient breaks
  if (activities.breaks < 3) {
    indicators.push('Insufficient breaks');
    riskScore += 15;
  }

  // Check for work-life balance
  if (patterns.workingHours.consistency < 50) {
    indicators.push('Irregular working hours');
    riskScore += 20;
  }

  const level = riskScore < 30 ? 'low' : riskScore < 60 ? 'medium' : 'high';

  const recommendations = [];
  if (level !== 'low') {
    recommendations.push('Take regular breaks every 90 minutes');
    recommendations.push('Maintain consistent working hours');
    recommendations.push('Practice stress-reduction techniques');
    if (level === 'high') {
      recommendations.push('Consider taking a day off');
      recommendations.push('Speak with your manager about workload');
    }
  }

  return {
    level,
    score: riskScore,
    indicators,
    recommendations
  };
}

function generateSuggestions(
  productivity: ProductivityAnalytics,
  activities: ActivityAnalytics,
  patterns: PatternAnalytics
): PredictionAnalytics['suggestions'] {
  const suggestions: PredictionAnalytics['suggestions'] = [];

  // Productivity suggestions
  if (productivity.average < 60) {
    suggestions.push({
      type: 'productivity',
      title: 'Schedule Deep Work Sessions',
      description: 'Block 2-hour periods for focused work without interruptions',
      impact: 'high'
    });
  }

  // Break suggestions
  if (activities.breaks < 3) {
    suggestions.push({
      type: 'break',
      title: 'Take More Frequent Breaks',
      description: 'Use the Pomodoro technique: 25 minutes work, 5 minutes break',
      impact: 'medium'
    });
  }

  // Focus suggestions
  if (patterns.focusPatterns[0]?.duration < 60) {
    suggestions.push({
      type: 'focus',
      title: 'Extend Focus Sessions',
      description: 'Gradually increase focus periods from 30 to 90 minutes',
      impact: 'high'
    });
  }

  // Health suggestions
  const peakHour = patterns.peakHours[0]?.hour;
  if (peakHour) {
    suggestions.push({
      type: 'health',
      title: 'Optimize Peak Hours',
      description: `Schedule important tasks during your peak hour (${peakHour}:00)`,
      impact: 'medium'
    });
  }

  return suggestions;
}