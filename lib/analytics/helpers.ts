// lib/analytics/helpers.ts
import { createClient } from '@/lib/supabase/client';
import { 
  ProductivityData, 
  ActivityData, 
  TimeRange, 
  ProductivityMetrics,
  FocusSession,
  ApplicationUsage,
  WebsiteVisit,
  TaskCompletion
} from '@/types/analytics';

// Time calculation helpers
export function calculateProductivityScore(data: {
  focusTime: number;
  totalTime: number;
  tasksCompleted: number;
  targetTasks: number;
  distractions: number;
}): number {
  const { focusTime, totalTime, tasksCompleted, targetTasks, distractions } = data;
  
  // Base score from focus time (0-50 points)
  const focusScore = totalTime > 0 ? (focusTime / totalTime) * 50 : 0;
  
  // Task completion score (0-30 points)
  const taskScore = targetTasks > 0 ? (tasksCompleted / targetTasks) * 30 : 30;
  
  // Distraction penalty (0-20 points)
  const distractionPenalty = Math.min(distractions * 2, 20);
  const distractionScore = 20 - distractionPenalty;
  
  return Math.round(focusScore + taskScore + distractionScore);
}

export function calculateFocusLevel(data: {
  appSwitches: number;
  tabSwitches: number;
  idleTime: number;
  activeTime: number;
}): 'deep' | 'moderate' | 'shallow' | 'distracted' {
  const { appSwitches, tabSwitches, idleTime, activeTime } = data;
  
  if (activeTime === 0) return 'distracted';
  
  const switchesPerHour = ((appSwitches + tabSwitches) / activeTime) * 3600;
  const idlePercentage = (idleTime / (activeTime + idleTime)) * 100;
  
  if (switchesPerHour < 5 && idlePercentage < 10) return 'deep';
  if (switchesPerHour < 15 && idlePercentage < 20) return 'moderate';
  if (switchesPerHour < 30 && idlePercentage < 30) return 'shallow';
  return 'distracted';
}

// Time aggregation helpers
export function aggregateTimeByHour(
  sessions: FocusSession[]
): Record<number, number> {
  const hourlyData: Record<number, number> = {};
  
  sessions.forEach(session => {
    const startHour = new Date(session.startTime).getHours();
    const duration = session.duration / 60; // Convert to minutes
    
    if (!hourlyData[startHour]) {
      hourlyData[startHour] = 0;
    }
    hourlyData[startHour] += duration;
  });
  
  return hourlyData;
}

export function aggregateTimeByDay(
  sessions: FocusSession[]
): Record<string, number> {
  const dailyData: Record<string, number> = {};
  
  sessions.forEach(session => {
    const date = new Date(session.startTime).toISOString().split('T')[0];
    const duration = session.duration / 60; // Convert to minutes
    
    if (!dailyData[date]) {
      dailyData[date] = 0;
    }
    dailyData[date] += duration;
  });
  
  return dailyData;
}

export function aggregateTimeByWeek(
  sessions: FocusSession[]
): Record<string, number> {
  const weeklyData: Record<string, number> = {};
  
  sessions.forEach(session => {
    const date = new Date(session.startTime);
    const weekStart = getWeekStart(date);
    const weekKey = weekStart.toISOString().split('T')[0];
    const duration = session.duration / 60; // Convert to minutes
    
    if (!weeklyData[weekKey]) {
      weeklyData[weekKey] = 0;
    }
    weeklyData[weekKey] += duration;
  });
  
  return weeklyData;
}

// Application and website analytics
export function analyzeApplicationUsage(
  usage: ApplicationUsage[]
): {
  topApps: { name: string; time: number; percentage: number }[];
  productiveTime: number;
  unproductiveTime: number;
  categories: Record<string, number>;
} {
  const totalTime = usage.reduce((sum, app) => sum + app.duration, 0);
  const productiveApps = ['Code', 'Terminal', 'Figma', 'Notion', 'Slack'];
  
  let productiveTime = 0;
  let unproductiveTime = 0;
  const categories: Record<string, number> = {};
  
  usage.forEach(app => {
    if (productiveApps.some(name => app.name.includes(name))) {
      productiveTime += app.duration;
    } else {
      unproductiveTime += app.duration;
    }
    
    const category = categorizeApplication(app.name);
    if (!categories[category]) {
      categories[category] = 0;
    }
    categories[category] += app.duration;
  });
  
  const topApps = usage
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 5)
    .map(app => ({
      name: app.name,
      time: app.duration,
      percentage: totalTime > 0 ? (app.duration / totalTime) * 100 : 0
    }));
  
  return {
    topApps,
    productiveTime,
    unproductiveTime,
    categories
  };
}

export function analyzeWebsiteVisits(
  visits: WebsiteVisit[]
): {
  topSites: { domain: string; visits: number; time: number }[];
  productiveSites: number;
  distractingSites: number;
  categories: Record<string, number>;
} {
  const siteMap = new Map<string, { visits: number; time: number }>();
  const distractingDomains = ['facebook', 'twitter', 'instagram', 'youtube', 'reddit', 'tiktok'];
  
  let productiveSites = 0;
  let distractingSites = 0;
  const categories: Record<string, number> = {};
  
  visits.forEach(visit => {
    const domain = extractDomain(visit.url);
    
    if (!siteMap.has(domain)) {
      siteMap.set(domain, { visits: 0, time: 0 });
    }
    
    const site = siteMap.get(domain)!;
    site.visits++;
    site.time += visit.duration;
    
    if (distractingDomains.some(d => domain.includes(d))) {
      distractingSites++;
    } else {
      productiveSites++;
    }
    
    const category = categorizeWebsite(domain);
    if (!categories[category]) {
      categories[category] = 0;
    }
    categories[category]++;
  });
  
  const topSites = Array.from(siteMap.entries())
    .map(([domain, data]) => ({ domain, ...data }))
    .sort((a, b) => b.time - a.time)
    .slice(0, 5);
  
  return {
    topSites,
    productiveSites,
    distractingSites,
    categories
  };
}

// Pattern detection
export function detectProductivityPatterns(
  sessions: FocusSession[]
): {
  peakHours: number[];
  peakDays: string[];
  averageSessionLength: number;
  longestStreak: number;
  patterns: string[];
} {
  const hourlyProductivity = aggregateTimeByHour(sessions);
  const dailyProductivity = aggregateTimeByDay(sessions);
  
  // Find peak hours (top 3)
  const peakHours = Object.entries(hourlyProductivity)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([hour]) => parseInt(hour));
  
  // Find peak days
  const dayMap: Record<string, number> = {};
  Object.keys(dailyProductivity).forEach(date => {
    const day = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    if (!dayMap[day]) dayMap[day] = 0;
    dayMap[day] += dailyProductivity[date];
  });
  
  const peakDays = Object.entries(dayMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 2)
    .map(([day]) => day);
  
  // Calculate average session length
  const averageSessionLength = sessions.length > 0
    ? sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length / 60
    : 0;
  
  // Find longest streak
  const longestStreak = calculateLongestStreak(sessions);
  
  // Detect patterns
  const patterns = detectBehaviorPatterns(sessions);
  
  return {
    peakHours,
    peakDays,
    averageSessionLength,
    longestStreak,
    patterns
  };
}

// Task analytics
export function analyzeTaskCompletion(
  tasks: TaskCompletion[]
): {
  completionRate: number;
  averageCompletionTime: number;
  overdueRate: number;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
  velocity: number;
} {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const overdue = tasks.filter(t => 
    t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'completed'
  ).length;
  
  const completionRate = total > 0 ? (completed / total) * 100 : 0;
  const overdueRate = total > 0 ? (overdue / total) * 100 : 0;
  
  // Average completion time
  const completedTasks = tasks.filter(t => t.status === 'completed' && t.completedAt);
  const averageCompletionTime = completedTasks.length > 0
    ? completedTasks.reduce((sum, t) => {
        const start = new Date(t.createdAt).getTime();
        const end = new Date(t.completedAt!).getTime();
        return sum + (end - start) / (1000 * 60 * 60); // Hours
      }, 0) / completedTasks.length
    : 0;
  
  // Group by priority and status
  const byPriority: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  
  tasks.forEach(task => {
    if (!byPriority[task.priority]) byPriority[task.priority] = 0;
    if (!byStatus[task.status]) byStatus[task.status] = 0;
    byPriority[task.priority]++;
    byStatus[task.status]++;
  });
  
  // Calculate velocity (tasks completed per day in last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentCompleted = tasks.filter(t => 
    t.status === 'completed' && 
    t.completedAt && 
    new Date(t.completedAt) > sevenDaysAgo
  ).length;
  const velocity = recentCompleted / 7;
  
  return {
    completionRate,
    averageCompletionTime,
    overdueRate,
    byPriority,
    byStatus,
    velocity
  };
}

// Comparison helpers
export function compareProductivity(
  current: ProductivityMetrics,
  previous: ProductivityMetrics
): {
  scoreChange: number;
  focusTimeChange: number;
  tasksChange: number;
  trend: 'up' | 'down' | 'stable';
  insights: string[];
} {
  const scoreChange = current.score - previous.score;
  const focusTimeChange = current.focusTime - previous.focusTime;
  const tasksChange = current.tasksCompleted - previous.tasksCompleted;
  
  let trend: 'up' | 'down' | 'stable';
  if (scoreChange > 5) trend = 'up';
  else if (scoreChange < -5) trend = 'down';
  else trend = 'stable';
  
  const insights: string[] = [];
  
  if (focusTimeChange > 60) {
    insights.push(`Focus time increased by ${Math.round(focusTimeChange / 60)} hours`);
  } else if (focusTimeChange < -60) {
    insights.push(`Focus time decreased by ${Math.round(Math.abs(focusTimeChange) / 60)} hours`);
  }
  
  if (tasksChange > 0) {
    insights.push(`Completed ${tasksChange} more tasks`);
  } else if (tasksChange < 0) {
    insights.push(`Completed ${Math.abs(tasksChange)} fewer tasks`);
  }
  
  if (current.distractions < previous.distractions) {
    insights.push('Reduced distractions');
  }
  
  return {
    scoreChange,
    focusTimeChange,
    tasksChange,
    trend,
    insights
  };
}

// Helper utilities
function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

function categorizeApplication(appName: string): string {
  const categories = {
    'Development': ['Code', 'Terminal', 'Git', 'Docker', 'Postman'],
    'Design': ['Figma', 'Sketch', 'Adobe', 'Canva'],
    'Communication': ['Slack', 'Teams', 'Discord', 'Zoom'],
    'Productivity': ['Notion', 'Obsidian', 'Todoist', 'Trello'],
    'Browser': ['Chrome', 'Safari', 'Firefox', 'Edge'],
    'Entertainment': ['Spotify', 'Netflix', 'YouTube'],
  };
  
  for (const [category, apps] of Object.entries(categories)) {
    if (apps.some(app => appName.includes(app))) {
      return category;
    }
  }
  
  return 'Other';
}

function categorizeWebsite(domain: string): string {
  const categories = {
    'Development': ['github', 'stackoverflow', 'dev.to', 'medium'],
    'Documentation': ['docs', 'wiki', 'mdn'],
    'Social': ['facebook', 'twitter', 'linkedin', 'instagram'],
    'Entertainment': ['youtube', 'netflix', 'twitch', 'spotify'],
    'News': ['news', 'cnn', 'bbc', 'reuters'],
    'Shopping': ['amazon', 'ebay', 'etsy'],
  };
  
  for (const [category, domains] of Object.entries(categories)) {
    if (domains.some(d => domain.includes(d))) {
      return category;
    }
  }
  
  return 'Other';
}

function calculateLongestStreak(sessions: FocusSession[]): number {
  if (sessions.length === 0) return 0;
  
  const dates = sessions
    .map(s => new Date(s.startTime).toDateString())
    .filter((date, index, self) => self.indexOf(date) === index)
    .sort();
  
  let maxStreak = 1;
  let currentStreak = 1;
  
  for (let i = 1; i < dates.length; i++) {
    const prevDate = new Date(dates[i - 1]);
    const currDate = new Date(dates[i]);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }
  
  return maxStreak;
}

function detectBehaviorPatterns(sessions: FocusSession[]): string[] {
  const patterns: string[] = [];
  
  // Morning person vs night owl
  const hourlyData = aggregateTimeByHour(sessions);
  const morningTime = [5, 6, 7, 8, 9, 10, 11].reduce((sum, h) => sum + (hourlyData[h] || 0), 0);
  const eveningTime = [17, 18, 19, 20, 21, 22, 23].reduce((sum, h) => sum + (hourlyData[h] || 0), 0);
  
  if (morningTime > eveningTime * 1.5) {
    patterns.push('Morning person - most productive before noon');
  } else if (eveningTime > morningTime * 1.5) {
    patterns.push('Night owl - most productive in the evening');
  }
  
  // Consistency
  const dailyData = Object.values(aggregateTimeByDay(sessions));
  if (dailyData.length > 7) {
    const avg = dailyData.reduce((a, b) => a + b, 0) / dailyData.length;
    const variance = dailyData.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / dailyData.length;
    const stdDev = Math.sqrt(variance);
    
    if (stdDev < avg * 0.3) {
      patterns.push('Consistent daily routine');
    } else if (stdDev > avg * 0.7) {
      patterns.push('Highly variable daily schedule');
    }
  }
  
  // Session length preference
  const avgLength = sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length / 60;
  if (avgLength < 30) {
    patterns.push('Prefers short bursts of focus');
  } else if (avgLength > 90) {
    patterns.push('Prefers long deep work sessions');
  }
  
  return patterns;
}

// Real-time tracking helpers
export function startActivityTracking(userId: string) {
  let lastActivity = Date.now();
  let currentApp = '';
  let currentUrl = '';
  
  const trackActivity = () => {
    const now = Date.now();
    const timeSinceLastActivity = now - lastActivity;
    
    if (timeSinceLastActivity > 60000) { // 1 minute idle
      // Log idle time
      logIdleTime(userId, timeSinceLastActivity);
    }
    
    lastActivity = now;
  };
  
  // Set up listeners (browser-specific)
  if (typeof window !== 'undefined') {
    document.addEventListener('mousemove', trackActivity);
    document.addEventListener('keypress', trackActivity);
    document.addEventListener('click', trackActivity);
    
    // Track tab visibility
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        logAppSwitch(userId, currentApp, 'Browser Hidden');
      } else {
        logAppSwitch(userId, 'Browser Hidden', currentApp);
      }
    });
  }
  
  return () => {
    // Cleanup
    if (typeof window !== 'undefined') {
      document.removeEventListener('mousemove', trackActivity);
      document.removeEventListener('keypress', trackActivity);
      document.removeEventListener('click', trackActivity);
    }
  };
}

async function logIdleTime(userId: string, duration: number) {
  const supabase = createClient();
  await supabase.from('activity_logs').insert({
    user_id: userId,
    type: 'idle',
    duration: Math.round(duration / 1000),
    timestamp: new Date().toISOString()
  });
}

async function logAppSwitch(userId: string, fromApp: string, toApp: string) {
  const supabase = createClient();
  await supabase.from('activity_logs').insert({
    user_id: userId,
    type: 'app_switch',
    from_app: fromApp,
    to_app: toApp,
    timestamp: new Date().toISOString()
  });
}

// Export analytics data
export async function exportAnalyticsData(
  userId: string,
  timeRange: TimeRange,
  format: 'json' | 'csv'
): Promise<Blob> {
  const supabase = createClient();
  
  // Fetch all relevant data
  const [sessions, tasks, screenshots] = await Promise.all([
    supabase
      .from('sessions')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', timeRange.start)
      .lte('created_at', timeRange.end),
    supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', timeRange.start)
      .lte('created_at', timeRange.end),
    supabase
      .from('screenshots')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', timeRange.start)
      .lte('created_at', timeRange.end)
  ]);
  
  const data = {
    exportDate: new Date().toISOString(),
    timeRange,
    sessions: sessions.data,
    tasks: tasks.data,
    screenshots: screenshots.data,
    analytics: {
      productivity: calculateProductivityScore({
        focusTime: sessions.data?.reduce((sum, s) => sum + (s.focus_time || 0), 0) || 0,
        totalTime: sessions.data?.reduce((sum, s) => sum + (s.duration || 0), 0) || 0,
        tasksCompleted: tasks.data?.filter(t => t.status === 'completed').length || 0,
        targetTasks: tasks.data?.length || 0,
        distractions: sessions.data?.reduce((sum, s) => sum + (s.distractions || 0), 0) || 0
      })
    }
  };
  
  if (format === 'json') {
    return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  } else {
    // Convert to CSV (simplified)
    const csvData = convertToCSV(data);
    return new Blob([csvData], { type: 'text/csv' });
  }
}

function convertToCSV(data: any): string {
  // Simplified CSV conversion
  const sessions = data.sessions || [];
  const headers = Object.keys(sessions[0] || {}).join(',');
  const rows = sessions.map((s: any) => Object.values(s).join(','));
  return [headers, ...rows].join('\n');
}