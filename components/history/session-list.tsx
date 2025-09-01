// components/history/session-list.tsx
'use client';

import * as React from 'react';
import { 
  Calendar,
  Clock,
  Activity,
  Target,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  Filter,
  Download,
  Eye,
  Trash2,
  MoreHorizontal,
  Play,
  Pause,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Search,
  CalendarDays,
  SortAsc,
  SortDesc,
  BarChart3,
  Zap
} from 'lucide-react';
import { cn, formatDuration, formatDate, formatTimeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from '@/components/ui/toast';

// Types
interface Session {
  id: string;
  user_id: string;
  started_at: string;
  ended_at?: string;
  duration: number; // in seconds
  productivity_score: number;
  focus_score: number;
  tasks_completed: number;
  screenshots_taken: number;
  applications_used: string[];
  websites_visited: string[];
  status: 'active' | 'completed' | 'paused' | 'archived';
  breaks_taken: number;
  focus_periods: Array<{
    start: string;
    end: string;
    score: number;
  }>;
  metadata?: {
    device?: string;
    location?: string;
    notes?: string;
  };
}

interface SessionListProps {
  sessions?: Session[];
  loading?: boolean;
  onSessionClick?: (session: Session) => void;
  onSessionDelete?: (sessionId: string) => void;
  onSessionExport?: (sessionId: string) => void;
  className?: string;
}

export function SessionList({
  sessions = [],
  loading = false,
  onSessionClick,
  onSessionDelete,
  onSessionExport,
  className
}: SessionListProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortBy, setSortBy] = React.useState<'date' | 'duration' | 'productivity'>('date');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [filterStatus, setFilterStatus] = React.useState<string>('all');

  // Filter and sort sessions
  const filteredSessions = React.useMemo(() => {
    let filtered = sessions;

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(session =>
        session.metadata?.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        session.applications_used.some(app => 
          app.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(session => session.status === filterStatus);
    }

    // Apply sorting
    filtered = [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.started_at).getTime() - new Date(b.started_at).getTime();
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
        case 'productivity':
          comparison = a.productivity_score - b.productivity_score;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [sessions, searchQuery, sortBy, sortOrder, filterStatus]);

  // Group sessions by date
  const groupedSessions = React.useMemo(() => {
    const groups: Record<string, Session[]> = {};
    
    filteredSessions.forEach(session => {
      const date = new Date(session.started_at).toLocaleDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(session);
    });

    return groups;
  }, [filteredSessions]);

  const handleSessionAction = (action: string, session: Session) => {
    switch (action) {
      case 'view':
        onSessionClick?.(session);
        break;
      case 'export':
        onSessionExport?.(session.id);
        toast.success('Session exported successfully');
        break;
      case 'delete':
        onSessionDelete?.(session.id);
        toast.success('Session deleted');
        break;
    }
  };

  if (loading) {
    return <SessionListSkeleton />;
  }

  if (sessions.length === 0) {
    return <EmptySessionList />;
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Filters and Search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sessions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="duration">Duration</SelectItem>
              <SelectItem value="productivity">Productivity</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? (
              <SortAsc className="h-4 w-4" />
            ) : (
              <SortDesc className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Sessions List */}
      <ScrollArea className="h-[600px]">
        <div className="space-y-6">
          {Object.entries(groupedSessions).map(([date, sessions]) => (
            <div key={date} className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-medium text-muted-foreground">
                  {formatDate(date, { relative: true })}
                </h3>
                <Separator className="flex-1" />
              </div>
              <div className="space-y-2">
                {sessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onClick={() => onSessionClick?.(session)}
                    onAction={(action) => handleSessionAction(action, session)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

// Session Card Component
interface SessionCardProps {
  session: Session;
  onClick?: () => void;
  onAction?: (action: string) => void;
}

function SessionCard({ session, onClick, onAction }: SessionCardProps) {
  const productivityColor = 
    session.productivity_score >= 80 ? 'text-green-500' :
    session.productivity_score >= 60 ? 'text-yellow-500' :
    'text-red-500';

  const statusConfig = {
    active: { icon: Play, color: 'bg-green-500', label: 'Active' },
    completed: { icon: CheckCircle2, color: 'bg-blue-500', label: 'Completed' },
    paused: { icon: Pause, color: 'bg-yellow-500', label: 'Paused' },
    archived: { icon: Clock, color: 'bg-gray-500', label: 'Archived' },
  };

  const status = statusConfig[session.status];
  const StatusIcon = status.icon;

  return (
    <Card 
      className="cursor-pointer transition-colors hover:bg-accent/50"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={cn('h-2 w-2 rounded-full', status.color)} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {formatDate(session.started_at, { time: true })}
                    </span>
                    {session.ended_at && (
                      <>
                        <span className="text-muted-foreground">-</span>
                        <span className="text-sm text-muted-foreground">
                          {formatDate(session.ended_at, { time: true })}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatTimeAgo(session.started_at)}
                  </p>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onAction?.('view')}>
                    <Eye className="mr-2 h-4 w-4" />
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAction?.('export')}>
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => onAction?.('delete')}
                    className="text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Duration</span>
                </div>
                <p className="text-sm font-medium">{formatDuration(session.duration)}</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Productivity</span>
                </div>
                <p className={cn('text-sm font-medium', productivityColor)}>
                  {session.productivity_score}%
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Tasks</span>
                </div>
                <p className="text-sm font-medium">{session.tasks_completed}</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Activity className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Focus</span>
                </div>
                <p className="text-sm font-medium">{session.focus_score}%</p>
              </div>
            </div>

            {/* Applications */}
            {session.applications_used.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Apps:</span>
                <div className="flex flex-wrap gap-1">
                  {session.applications_used.slice(0, 3).map((app, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {app}
                    </Badge>
                  ))}
                  {session.applications_used.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{session.applications_used.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-1">
              <Progress value={session.productivity_score} className="h-1" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Empty State
function EmptySessionList() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-6 mb-4">
        <Clock className="h-12 w-12 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No Sessions Found</h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        Start tracking your work to see your session history here.
      </p>
      <Button className="mt-4">
        <Play className="mr-2 h-4 w-4" />
        Start Tracking
      </Button>
    </div>
  );
}

// Loading Skeleton
function SessionListSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="h-10 flex-1 max-w-sm" />
        <Skeleton className="h-10 w-[140px]" />
        <Skeleton className="h-10 w-[140px]" />
        <Skeleton className="h-10 w-10" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    </div>
  );
}

// Session Summary Card
interface SessionSummaryProps {
  sessions: Session[];
  className?: string;
}

export function SessionSummary({ sessions, className }: SessionSummaryProps) {
  const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0);
  const avgProductivity = sessions.length > 0
    ? sessions.reduce((sum, s) => sum + s.productivity_score, 0) / sessions.length
    : 0;
  const totalTasks = sessions.reduce((sum, s) => sum + s.tasks_completed, 0);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Session Summary</CardTitle>
        <CardDescription>Overview of your work sessions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Total Sessions</p>
            <p className="text-2xl font-bold">{sessions.length}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Total Time</p>
            <p className="text-2xl font-bold">{formatDuration(totalDuration)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Avg Productivity</p>
            <p className="text-2xl font-bold">{Math.round(avgProductivity)}%</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Tasks Completed</p>
            <p className="text-2xl font-bold">{totalTasks}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}