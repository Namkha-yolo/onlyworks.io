// lib/hooks/use-report.ts
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRealtime } from '@/lib/hooks/use-realtime';
import { toast } from '@/components/ui/use-toast';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays } from 'date-fns';

interface Report {
  id: string;
  user_id: string;
  title: string;
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  date_range: {
    start: string;
    end: string;
  };
  data: ReportData;
  insights: Insight[];
  is_public: boolean;
  share_token?: string;
  created_at: string;
  updated_at: string;
}

interface ReportData {
  productivity: {
    average: number;
    trend: number;
    breakdown: {
      productive: number;
      neutral: number;
      unproductive: number;
    };
    hourlyDistribution: Array<{
      hour: number;
      score: number;
    }>;
  };
  activities: {
    totalTime: number;
    applications: Array<{
      name: string;
      category: string;
      duration: number;
      productivity: number;
    }>;
    websites: Array<{
      domain: string;
      title: string;
      duration: number;
      visits: number;
    }>;
    categories: Array<{
      name: string;
      duration: number;
      percentage: number;
    }>;
  };
  tasks: {
    completed: number;
    created: number;
    completionRate: number;
    averageCompletionTime: number;
    byPriority: {
      high: number;
      medium: number;
      low: number;
    };
    byStatus: {
      completed: number;
      in_progress: number;
      todo: number;
    };
  };
  focus: {
    totalSessions: number;
    averageDuration: number;
    longestSession: number;
    deepWorkHours: number;
    distractions: number;
    flowStates: Array<{
      start: string;
      end: string;
      duration: number;
      productivity: number;
    }>;
  };
  goals: {
    achieved: number;
    total: number;
    achievementRate: number;
    streak: number;
    progress: Array<{
      goal: string;
      target: number;
      actual: number;
      achieved: boolean;
    }>;
  };
}

interface Insight {
  type: 'positive' | 'negative' | 'neutral' | 'suggestion';
  category: 'productivity' | 'focus' | 'tasks' | 'habits' | 'goals';
  title: string;
  description: string;
  metric?: {
    value: number;
    unit: string;
    change?: number;
  };
  action?: {
    label: string;
    handler: () => void;
  };
}

interface ReportFilters {
  type?: Report['type'];
  dateRange?: {
    start: Date;
    end: Date;
  };
  includePublic?: boolean;
  search?: string;
}

interface GenerateReportOptions {
  type: Report['type'];
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeScreenshots?: boolean;
  includeInsights?: boolean;
  compareWithPrevious?: boolean;
  format?: 'json' | 'pdf' | 'csv' | 'html';
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: Report['type'];
  schedule?: {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    emailTo?: string[];
  };
  filters: any;
  format: string;
}

export function useReport(reportId?: string) {
  const supabase = createClient();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch single report
  const fetchReport = useCallback(async () => {
    if (!reportId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (error) throw error;
      setReport(data);
    } catch (err) {
      console.error('Error fetching report:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [reportId, supabase]);

  // Update report
  const updateReport = useCallback(async (updates: Partial<Report>) => {
    if (!reportId) return;

    try {
      const { data, error } = await supabase
        .from('reports')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', reportId)
        .select()
        .single();

      if (error) throw error;

      setReport(data);
      
      toast({
        title: 'Report updated',
        description: 'Your report has been updated successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error updating report:', err);
      toast({
        title: 'Error',
        description: 'Failed to update report. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [reportId, supabase]);

  // Delete report
  const deleteReport = useCallback(async () => {
    if (!reportId) return;

    try {
      const { error } = await supabase
        .from('reports')
        .delete()
        .eq('id', reportId);

      if (error) throw error;

      toast({
        title: 'Report deleted',
        description: 'Your report has been deleted successfully.',
      });

      return true;
    } catch (err) {
      console.error('Error deleting report:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete report. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [reportId, supabase]);

  // Share report
  const shareReport = useCallback(async (isPublic: boolean = true) => {
    if (!reportId) return;

    try {
      const shareToken = isPublic ? generateShareToken() : null;
      
      const { data, error } = await supabase
        .from('reports')
        .update({
          is_public: isPublic,
          share_token: shareToken,
          updated_at: new Date().toISOString()
        })
        .eq('id', reportId)
        .select()
        .single();

      if (error) throw error;

      setReport(data);
      
      if (isPublic && shareToken) {
        const shareUrl = `${window.location.origin}/reports/shared/${shareToken}`;
        await navigator.clipboard.writeText(shareUrl);
        
        toast({
          title: 'Report shared',
          description: 'Share link copied to clipboard!',
        });
      } else {
        toast({
          title: 'Report unshared',
          description: 'Report is now private.',
        });
      }

      return data;
    } catch (err) {
      console.error('Error sharing report:', err);
      toast({
        title: 'Error',
        description: 'Failed to share report. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [reportId, supabase]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return {
    report,
    loading,
    error,
    updateReport,
    deleteReport,
    shareReport,
    refetch: fetchReport
  };
}

// Hook for managing multiple reports
export function useReports(filters?: ReportFilters) {
  const supabase = createClient();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch reports with filters
  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.type) {
        query = query.eq('type', filters.type);
      }

      if (filters?.dateRange) {
        query = query
          .gte('created_at', filters.dateRange.start.toISOString())
          .lte('created_at', filters.dateRange.end.toISOString());
      }

      if (!filters?.includePublic) {
        query = query.eq('is_public', false);
      }

      if (filters?.search) {
        query = query.ilike('title', `%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setReports(data || []);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [filters, supabase]);

  // Generate new report
  const generateReport = useCallback(async (options: GenerateReportOptions) => {
    try {
      setLoading(true);

      // Determine date range
      let dateRange = options.dateRange;
      if (!dateRange) {
        const now = new Date();
        switch (options.type) {
          case 'daily':
            dateRange = {
              start: startOfDay(now),
              end: endOfDay(now)
            };
            break;
          case 'weekly':
            dateRange = {
              start: startOfWeek(now),
              end: endOfWeek(now)
            };
            break;
          case 'monthly':
            dateRange = {
              start: startOfMonth(now),
              end: endOfMonth(now)
            };
            break;
          default:
            dateRange = {
              start: subDays(now, 7),
              end: now
            };
        }
      }

      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...options,
          dateRange: {
            start: dateRange.start.toISOString(),
            end: dateRange.end.toISOString()
          }
        })
      });

      if (!response.ok) throw new Error('Failed to generate report');

      const data = await response.json();
      
      // Save report to database
      const { data: savedReport, error } = await supabase
        .from('reports')
        .insert({
          ...data,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      setReports(prev => [savedReport, ...prev]);
      
      toast({
        title: 'Report generated',
        description: 'Your report has been generated successfully.',
      });

      return savedReport;
    } catch (err) {
      console.error('Error generating report:', err);
      toast({
        title: 'Error',
        description: 'Failed to generate report. Please try again.',
        variant: 'destructive',
      });
      throw err;
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  // Export report
  const exportReport = useCallback(async (
    reportId: string, 
    format: 'pdf' | 'csv' | 'json' | 'html' = 'pdf'
  ) => {
    try {
      const response = await fetch('/api/reports/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, format })
      });

      if (!response.ok) throw new Error('Failed to export report');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${reportId}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Report exported',
        description: `Your report has been exported as ${format.toUpperCase()}.`,
      });
    } catch (err) {
      console.error('Error exporting report:', err);
      toast({
        title: 'Error',
        description: 'Failed to export report. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, []);

  // Bulk delete reports
  const bulkDeleteReports = useCallback(async (reportIds: string[]) => {
    try {
      const { error } = await supabase
        .from('reports')
        .delete()
        .in('id', reportIds);

      if (error) throw error;

      setReports(prev => prev.filter(report => !reportIds.includes(report.id)));

      toast({
        title: 'Reports deleted',
        description: `${reportIds.length} reports have been deleted successfully.`,
      });

      return true;
    } catch (err) {
      console.error('Error bulk deleting reports:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete reports. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Compare reports
  const compareReports = useCallback(async (reportIds: string[]) => {
    if (reportIds.length < 2) {
      toast({
        title: 'Error',
        description: 'Please select at least 2 reports to compare.',
        variant: 'destructive',
      });
      return null;
    }

    try {
      const selectedReports = reports.filter(r => reportIds.includes(r.id));
      
      // Calculate comparison metrics
      const comparison = {
        reports: selectedReports,
        productivity: {
          trend: calculateTrend(selectedReports.map(r => r.data.productivity.average)),
          best: Math.max(...selectedReports.map(r => r.data.productivity.average)),
          worst: Math.min(...selectedReports.map(r => r.data.productivity.average))
        },
        tasks: {
          totalCompleted: selectedReports.reduce((sum, r) => sum + r.data.tasks.completed, 0),
          averageCompletionRate: selectedReports.reduce((sum, r) => sum + r.data.tasks.completionRate, 0) / selectedReports.length
        },
        focus: {
          totalDeepWork: selectedReports.reduce((sum, r) => sum + r.data.focus.deepWorkHours, 0),
          averageSessionLength: selectedReports.reduce((sum, r) => sum + r.data.focus.averageDuration, 0) / selectedReports.length
        }
      };

      return comparison;
    } catch (err) {
      console.error('Error comparing reports:', err);
      toast({
        title: 'Error',
        description: 'Failed to compare reports.',
        variant: 'destructive',
      });
      return null;
    }
  }, [reports]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return {
    reports,
    loading,
    error,
    generateReport,
    exportReport,
    bulkDeleteReports,
    compareReports,
    refetch: fetchReports
  };
}

// Hook for report templates
export function useReportTemplates() {
  const supabase = createClient();
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('report_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (err) {
      console.error('Error fetching templates:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const createTemplate = useCallback(async (template: Omit<ReportTemplate, 'id'>) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('report_templates')
        .insert({
          ...template,
          user_id: userData.user.id,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      setTemplates(prev => [data, ...prev]);
      
      toast({
        title: 'Template created',
        description: 'Report template has been created successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error creating template:', err);
      toast({
        title: 'Error',
        description: 'Failed to create template.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  const scheduleTemplate = useCallback(async (
    templateId: string, 
    schedule: ReportTemplate['schedule']
  ) => {
    try {
      const { data, error } = await supabase
        .from('report_templates')
        .update({ schedule })
        .eq('id', templateId)
        .select()
        .single();

      if (error) throw error;

      setTemplates(prev => prev.map(t => 
        t.id === templateId ? data : t
      ));
      
      toast({
        title: schedule?.enabled ? 'Schedule enabled' : 'Schedule disabled',
        description: schedule?.enabled 
          ? `Reports will be generated ${schedule.frequency}.`
          : 'Scheduled reports have been disabled.',
      });

      return data;
    } catch (err) {
      console.error('Error scheduling template:', err);
      toast({
        title: 'Error',
        description: 'Failed to update schedule.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    loading,
    createTemplate,
    scheduleTemplate,
    refetch: fetchTemplates
  };
}

// Hook for report insights
export function useReportInsights(reportId: string) {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  const generateInsights = useCallback(async (reportData: ReportData) => {
    const newInsights: Insight[] = [];

    // Productivity insights
    if (reportData.productivity.trend > 10) {
      newInsights.push({
        type: 'positive',
        category: 'productivity',
        title: 'Productivity Improvement',
        description: `Your productivity increased by ${reportData.productivity.trend.toFixed(1)}% compared to the previous period.`,
        metric: {
          value: reportData.productivity.trend,
          unit: '%',
          change: reportData.productivity.trend
        }
      });
    } else if (reportData.productivity.trend < -10) {
      newInsights.push({
        type: 'negative',
        category: 'productivity',
        title: 'Productivity Decline',
        description: 'Your productivity has decreased. Consider reviewing your work habits and environment.',
        metric: {
          value: Math.abs(reportData.productivity.trend),
          unit: '%',
          change: reportData.productivity.trend
        },
        action: {
          label: 'View recommendations',
          handler: () => console.log('Show recommendations')
        }
      });
    }

    // Focus insights
    if (reportData.focus.deepWorkHours > 4) {
      newInsights.push({
        type: 'positive',
        category: 'focus',
        title: 'Excellent Deep Work',
        description: `You achieved ${reportData.focus.deepWorkHours.toFixed(1)} hours of deep work. Keep it up!`,
        metric: {
          value: reportData.focus.deepWorkHours,
          unit: 'hours'
        }
      });
    }

    // Task insights
    if (reportData.tasks.completionRate > 80) {
      newInsights.push({
        type: 'positive',
        category: 'tasks',
        title: 'High Task Completion',
        description: `You completed ${reportData.tasks.completionRate.toFixed(0)}% of your tasks. Great job!`,
        metric: {
          value: reportData.tasks.completionRate,
          unit: '%'
        }
      });
    }

    // Habit insights
    const mostUsedApp = reportData.activities.applications[0];
    if (mostUsedApp && mostUsedApp.productivity < 50) {
      newInsights.push({
        type: 'suggestion',
        category: 'habits',
        title: 'App Usage Pattern',
        description: `Consider limiting time on ${mostUsedApp.name} to improve productivity.`,
        action: {
          label: 'Set app limits',
          handler: () => console.log('Open app limits')
        }
      });
    }

    // Goal insights
    if (reportData.goals.achievementRate > 75) {
      newInsights.push({
        type: 'positive',
        category: 'goals',
        title: 'Goal Achievement',
        description: `You're achieving ${reportData.goals.achievementRate.toFixed(0)}% of your goals!`,
        metric: {
          value: reportData.goals.achievementRate,
          unit: '%'
        }
      });
    }

    setInsights(newInsights);
    setLoading(false);
  }, []);

  return {
    insights,
    loading,
    generateInsights
  };
}

// Helper functions
function generateShareToken(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

function calculateTrend(values: number[]): number {
  if (values.length < 2) return 0;
  
  const lastValue = values[values.length - 1];
  const previousValue = values[values.length - 2];
  
  if (previousValue === 0) return 0;
  
  return ((lastValue - previousValue) / previousValue) * 100;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}