// components/history/activity-calendar.tsx
'use client';

import * as React from 'react';
import { 
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Activity,
  Clock,
  Target,
  TrendingUp,
  TrendingDown,
  Flame,
  Award,
  AlertCircle,
  Info,
  BarChart3,
  Zap,
  Star,
  Coffee,
  Moon,
  Sun,
  Cloud,
  CloudRain,
  Filter
} from 'lucide-react';
import { cn, formatDate, formatDuration, formatMinutes } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

// Types
interface DayActivity {
  date: string;
  totalMinutes: number;
  productivityScore: number;
  sessions: number;
  tasksCompleted: number;
  focusScore: number;
  breaks: number;
  streak?: number;
  goals?: {
    target: number;
    achieved: number;
  };
  topApps?: string[];
  mood?: 'great' | 'good' | 'okay' | 'bad';
  weather?: 'sunny' | 'cloudy' | 'rainy';
}

interface ActivityCalendarProps {
  activities?: DayActivity[];
  loading?: boolean;
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  onActivityClick?: (activity: DayActivity) => void;
  className?: string;
}

export function ActivityCalendar({
  activities = [],
  loading = false,
  selectedDate = new Date(),
  onDateSelect,
  onActivityClick,
  className
}: ActivityCalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());
  const [viewMode, setViewMode] = React.useState<'month' | 'week' | 'year'>('month');
  const [selectedActivity, setSelectedActivity] = React.useState<DayActivity | null>(null);
  const [hoverDate, setHoverDate] = React.useState<string | null>(null);

  // Create activity map for quick lookup
  const activityMap = React.useMemo(() => {
    const map = new Map<string, DayActivity>();
    activities.forEach(activity => {
      map.set(activity.date, activity);
    });
    return map;
  }, [activities]);

  // Calculate statistics
  const stats = React.useMemo(() => {
    if (activities.length === 0) return null;

    const totalMinutes = activities.reduce((sum, a) => sum + a.totalMinutes, 0);
    const avgProductivity = activities.reduce((sum, a) => sum + a.productivityScore, 0) / activities.length;
    const totalTasks = activities.reduce((sum, a) => sum + a.tasksCompleted, 0);
    const totalSessions = activities.reduce((sum, a) => sum + a.sessions, 0);
    const currentStreak = calculateStreak(activities);
    const longestStreak = calculateLongestStreak(activities);

    return {
      totalMinutes,
      avgProductivity: Math.round(avgProductivity),
      totalTasks,
      totalSessions,
      currentStreak,
      longestStreak,
      avgDailyMinutes: Math.round(totalMinutes / activities.length)
    };
  }, [activities]);

  // Get calendar days for current month
  const calendarDays = React.useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days: Date[] = [];
    const current = new Date(startDate);

    while (current <= lastDay || current.getDay() !== 0) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  }, [currentMonth]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      newMonth.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newMonth;
    });
  };

  const getActivityIntensity = (minutes: number): string => {
    if (minutes === 0) return '';
    if (minutes < 60) return 'bg-green-200 dark:bg-green-900';
    if (minutes < 180) return 'bg-green-300 dark:bg-green-800';
    if (minutes < 300) return 'bg-green-400 dark:bg-green-700';
    if (minutes < 420) return 'bg-green-500 dark:bg-green-600';
    return 'bg-green-600 dark:bg-green-500';
  };

  const getProductivityColor = (score: number): string => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  if (loading) {
    return <CalendarSkeleton />;
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Activity Calendar</CardTitle>
              <CardDescription>
                Track your daily productivity and work patterns
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="month">Month</SelectItem>
                  <SelectItem value="week">Week</SelectItem>
                  <SelectItem value="year">Year</SelectItem>
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon">
                    <CalendarIcon className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && onDateSelect?.(date)}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <StatsCard
            icon={Clock}
            label="Total Time"
            value={formatMinutes(stats.totalMinutes)}
            trend={stats.avgDailyMinutes > 240 ? 'up' : 'down'}
          />
          <StatsCard
            icon={Activity}
            label="Avg Productivity"
            value={`${stats.avgProductivity}%`}
            trend={stats.avgProductivity > 70 ? 'up' : 'down'}
          />
          <StatsCard
            icon={Target}
            label="Tasks Completed"
            value={stats.totalTasks.toString()}
          />
          <StatsCard
            icon={Flame}
            label="Current Streak"
            value={`${stats.currentStreak} days`}
            badge={stats.currentStreak > 7 ? '🔥' : undefined}
          />
          <StatsCard
            icon={Award}
            label="Longest Streak"
            value={`${stats.longestStreak} days`}
          />
          <StatsCard
            icon={BarChart3}
            label="Sessions"
            value={stats.totalSessions.toString()}
          />
        </div>
      )}

      {/* Calendar Views */}
      <Card>
        <CardContent className="p-6">
          {viewMode === 'month' && (
            <div>
              {/* Month Navigation */}
              <div className="flex items-center justify-between mb-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigateMonth('prev')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h3 className="text-lg font-semibold">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigateMonth('next')}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-xs font-medium text-muted-foreground p-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((date, index) => {
                  const dateStr = date.toISOString().split('T')[0];
                  const activity = activityMap.get(dateStr);
                  const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                  const isToday = date.toDateString() === new Date().toDateString();
                  const isSelected = selectedDate?.toDateString() === date.toDateString();

                  return (
                    <DayCell
                      key={index}
                      date={date}
                      activity={activity}
                      isCurrentMonth={isCurrentMonth}
                      isToday={isToday}
                      isSelected={isSelected}
                      onHover={setHoverDate}
                      onClick={() => {
                        onDateSelect?.(date);
                        if (activity) {
                          setSelectedActivity(activity);
                          onActivityClick?.(activity);
                        }
                      }}
                    />
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex items-center justify-between mt-6">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-muted-foreground">Less</span>
                  <div className="flex gap-1">
                    {[0, 60, 180, 300, 420].map((minutes, index) => (
                      <TooltipProvider key={index}>
                        <Tooltip>
                          <TooltipTrigger>
                            <div
                              className={cn(
                                'h-3 w-3 rounded-sm border',
                                minutes === 0 ? 'bg-muted' : getActivityIntensity(minutes)
                              )}
                            />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{minutes === 0 ? 'No activity' : `${minutes}+ minutes`}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">More</span>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'week' && (
            <WeekView
              activities={activities}
              selectedDate={selectedDate}
              onDateSelect={onDateSelect}
            />
          )}

          {viewMode === 'year' && (
            <YearView
              activities={activities}
              onMonthClick={(month) => {
                setCurrentMonth(month);
                setViewMode('month');
              }}
            />
          )}
        </CardContent>
      </Card>

      {/* Selected Day Details */}
      {selectedActivity && (
        <DayDetailsCard
          activity={selectedActivity}
          onClose={() => setSelectedActivity(null)}
        />
      )}
    </div>
  );
}

// Day Cell Component
interface DayCellProps {
  date: Date;
  activity?: DayActivity;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  onHover: (date: string | null) => void;
  onClick: () => void;
}

function DayCell({
  date,
  activity,
  isCurrentMonth,
  isToday,
  isSelected,
  onHover,
  onClick
}: DayCellProps) {
  const dateStr = date.toISOString().split('T')[0];

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className={cn(
              'relative p-2 h-20 rounded-lg border transition-all',
              !isCurrentMonth && 'opacity-30',
              isToday && 'ring-2 ring-primary',
              isSelected && 'bg-accent',
              activity && 'hover:shadow-md',
              'hover:bg-accent/50'
            )}
            onMouseEnter={() => onHover(dateStr)}
            onMouseLeave={() => onHover(null)}
            onClick={onClick}
          >
            <div className="text-xs font-medium mb-1">
              {date.getDate()}
            </div>
            
            {activity && (
              <div className="space-y-1">
                <div className={cn(
                  'h-1 rounded-full',
                  getActivityIntensity(activity.totalMinutes)
                )} />
                <div className="flex items-center justify-center">
                  <span className={cn(
                    'text-xs font-medium',
                    activity.productivityScore >= 80 ? 'text-green-500' :
                    activity.productivityScore >= 60 ? 'text-yellow-500' :
                    'text-red-500'
                  )}>
                    {activity.productivityScore}%
                  </span>
                </div>
                {activity.streak && activity.streak > 0 && (
                  <div className="absolute top-1 right-1">
                    <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                      {activity.streak}
                    </Badge>
                  </div>
                )}
              </div>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>
          {activity ? (
            <div className="space-y-1">
              <p className="font-medium">{formatDate(date)}</p>
              <p>{formatMinutes(activity.totalMinutes)} tracked</p>
              <p>Productivity: {activity.productivityScore}%</p>
              <p>{activity.sessions} sessions</p>
              <p>{activity.tasksCompleted} tasks completed</p>
            </div>
          ) : (
            <p>No activity on {formatDate(date)}</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Week View Component
interface WeekViewProps {
  activities: DayActivity[];
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
}

function WeekView({ activities, selectedDate, onDateSelect }: WeekViewProps) {
  const weekStart = new Date(selectedDate || new Date());
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    return date;
  });

  return (
    <div className="space-y-4">
      {weekDays.map((date) => {
        const dateStr = date.toISOString().split('T')[0];
        const activity = activities.find(a => a.date === dateStr);

        return (
          <div
            key={dateStr}
            className="flex items-center gap-4 p-4 rounded-lg border hover:bg-accent/50 cursor-pointer"
            onClick={() => onDateSelect?.(date)}
          >
            <div className="w-24">
              <p className="font-medium">
                {date.toLocaleDateString('en-US', { weekday: 'short' })}
              </p>
              <p className="text-sm text-muted-foreground">
                {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
            
            {activity ? (
              <>
                <div className="flex-1">
                  <Progress value={activity.productivityScore} className="h-2" />
                </div>
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Time:</span>
                    <p className="font-medium">{formatMinutes(activity.totalMinutes)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Productivity:</span>
                    <p className="font-medium">{activity.productivityScore}%</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Tasks:</span>
                    <p className="font-medium">{activity.tasksCompleted}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sessions:</span>
                    <p className="font-medium">{activity.sessions}</p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No activity</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Year View Component
interface YearViewProps {
  activities: DayActivity[];
  onMonthClick: (month: Date) => void;
}

function YearView({ activities, onMonthClick }: YearViewProps) {
  const currentYear = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => new Date(currentYear, i, 1));

  return (
    <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
      {months.map((month) => {
        const monthActivities = activities.filter(a => {
          const activityDate = new Date(a.date);
          return activityDate.getMonth() === month.getMonth() &&
                 activityDate.getFullYear() === month.getFullYear();
        });

        const avgProductivity = monthActivities.length > 0
          ? monthActivities.reduce((sum, a) => sum + a.productivityScore, 0) / monthActivities.length
          : 0;

        return (
          <Card
            key={month.getMonth()}
            className="cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => onMonthClick(month)}
          >
            <CardContent className="p-4">
              <h4 className="font-medium mb-2">
                {month.toLocaleDateString('en-US', { month: 'long' })}
              </h4>
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  {monthActivities.length} active days
                </div>
                {monthActivities.length > 0 && (
                  <>
                    <Progress value={avgProductivity} className="h-1" />
                    <div className="text-xs">
                      Avg: {Math.round(avgProductivity)}%
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// Day Details Card
interface DayDetailsCardProps {
  activity: DayActivity;
  onClose: () => void;
}

function DayDetailsCard({ activity, onClose }: DayDetailsCardProps) {
  const MoodIcon = activity.mood === 'great' ? Star :
                   activity.mood === 'good' ? Sun :
                   activity.mood === 'okay' ? Cloud :
                   Moon;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{formatDate(activity.date, { relative: false })}</CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Total Time</p>
            <p className="text-lg font-semibold">{formatMinutes(activity.totalMinutes)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Productivity</p>
            <p className={cn('text-lg font-semibold', getProductivityColor(activity.productivityScore))}>
              {activity.productivityScore}%
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Sessions</p>
            <p className="text-lg font-semibold">{activity.sessions}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Tasks</p>
            <p className="text-lg font-semibold">{activity.tasksCompleted}</p>
          </div>
        </div>

        {activity.goals && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground mb-2">Daily Goal</p>
            <Progress value={(activity.goals.achieved / activity.goals.target) * 100} />
            <p className="text-xs text-muted-foreground mt-1">
              {activity.goals.achieved} / {activity.goals.target} minutes
            </p>
          </div>
        )}

        {activity.topApps && activity.topApps.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground mb-2">Top Applications</p>
            <div className="flex flex-wrap gap-2">
              {activity.topApps.map((app, index) => (
                <Badge key={index} variant="secondary">
                  {app}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {activity.mood && (
          <div className="flex items-center gap-2">
            <MoodIcon className="h-4 w-4" />
            <span className="text-sm capitalize">{activity.mood} mood</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Stats Card Component
interface StatsCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  trend?: 'up' | 'down';
  badge?: string;
}

function StatsCard({ icon: Icon, label, value, trend, badge }: StatsCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          {badge && <span className="text-lg">{badge}</span>}
          {trend && (
            trend === 'up' ? 
              <TrendingUp className="h-4 w-4 text-green-500" /> :
              <TrendingDown className="h-4 w-4 text-red-500" />
          )}
        </div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

// Helper functions
function calculateStreak(activities: DayActivity[]): number {
  if (activities.length === 0) return 0;
  
  const sortedActivities = [...activities].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  for (const activity of sortedActivities) {
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((today.getTime() - activityDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === streak) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}

function calculateLongestStreak(activities: DayActivity[]): number {
  if (activities.length === 0) return 0;
  
  const sortedActivities = [...activities].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  
  let maxStreak = 1;
  let currentStreak = 1;
  
  for (let i = 1; i < sortedActivities.length; i++) {
    const prevDate = new Date(sortedActivities[i - 1].date);
    const currDate = new Date(sortedActivities[i].date);
    
    const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }
  
  return maxStreak;
}

// Loading Skeleton
function CalendarSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}