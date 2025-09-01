// lib/hooks/use-task.ts
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRealtime } from '@/lib/hooks/use-realtime';
import { toast } from '@/components/ui/use-toast';
import { Task, TaskStatus, TaskPriority, TaskShare } from '@/types/database';

interface TaskFilters {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  assignedTo?: string;
  tags?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  search?: string;
  sessionId?: string;
  projectId?: string;
}

interface TaskStats {
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  overdue: number;
  completionRate: number;
  averageCompletionTime: number;
}

interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string;
  tags?: string[];
  estimated_duration?: number;
  project_id?: string;
  session_id?: string;
  parent_task_id?: string;
  metadata?: Record<string, any>;
}

interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
}

interface TaskShareInput {
  task_id: string;
  shared_with_email: string;
  permission: 'view' | 'edit' | 'admin';
  message?: string;
}

interface BulkOperation {
  taskIds: string[];
  updates: Partial<Task>;
}

export function useTask(taskId?: string) {
  const supabase = createClient();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch single task
  const fetchTask = useCallback(async () => {
    if (!taskId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          user_profiles!tasks_user_id_fkey(
            full_name,
            avatar_url
          ),
          task_shares(
            id,
            shared_with_user_id,
            permission,
            shared_by_user_id,
            created_at,
            user_profiles!task_shares_shared_with_user_id_fkey(
              full_name,
              email,
              avatar_url
            )
          ),
          subtasks:tasks!parent_task_id(
            id,
            title,
            status,
            completed_at
          )
        `)
        .eq('id', taskId)
        .single();

      if (error) throw error;
      setTask(data);
    } catch (err) {
      console.error('Error fetching task:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [taskId, supabase]);

  // Update single task
  const updateTask = useCallback(async (updates: UpdateTaskInput) => {
    try {
      const { id, ...updateData } = updates;
      
      const { data, error } = await supabase
        .from('tasks')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setTask(data);
      
      toast({
        title: 'Task updated',
        description: 'Your task has been updated successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error updating task:', err);
      toast({
        title: 'Error',
        description: 'Failed to update task. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Delete task
  const deleteTask = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Task deleted',
        description: 'Your task has been deleted successfully.',
      });

      return true;
    } catch (err) {
      console.error('Error deleting task:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete task. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Complete task
  const completeTask = useCallback(async (id: string) => {
    return updateTask({
      id,
      status: 'completed',
      completed_at: new Date().toISOString()
    });
  }, [updateTask]);

  // Realtime subscription
  useEffect(() => {
    if (!taskId) return;

    const channel = supabase
      .channel(`task-${taskId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `id=eq.${taskId}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setTask(payload.new as Task);
          } else if (payload.eventType === 'DELETE') {
            setTask(null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [taskId, supabase]);

  useEffect(() => {
    fetchTask();
  }, [fetchTask]);

  return {
    task,
    loading,
    error,
    updateTask,
    deleteTask,
    completeTask,
    refetch: fetchTask
  };
}

// Hook for managing multiple tasks
export function useTasks(filters?: TaskFilters) {
  const supabase = createClient();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [stats, setStats] = useState<TaskStats | null>(null);

  // Fetch tasks with filters
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('tasks')
        .select(`
          *,
          user_profiles!tasks_user_id_fkey(
            full_name,
            avatar_url
          ),
          task_shares(
            id,
            permission,
            user_profiles!task_shares_shared_with_user_id_fkey(
              full_name,
              email
            )
          )
        `)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters?.status && filters.status.length > 0) {
        query = query.in('status', filters.status);
      }

      if (filters?.priority && filters.priority.length > 0) {
        query = query.in('priority', filters.priority);
      }

      if (filters?.tags && filters.tags.length > 0) {
        query = query.contains('tags', filters.tags);
      }

      if (filters?.assignedTo) {
        query = query.eq('assigned_to', filters.assignedTo);
      }

      if (filters?.sessionId) {
        query = query.eq('session_id', filters.sessionId);
      }

      if (filters?.projectId) {
        query = query.eq('project_id', filters.projectId);
      }

      if (filters?.dateRange) {
        query = query
          .gte('created_at', filters.dateRange.start.toISOString())
          .lte('created_at', filters.dateRange.end.toISOString());
      }

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;

      setTasks(data || []);

      // Calculate stats
      if (data) {
        const now = new Date();
        const stats: TaskStats = {
          total: data.length,
          completed: data.filter(t => t.status === 'completed').length,
          inProgress: data.filter(t => t.status === 'in_progress').length,
          todo: data.filter(t => t.status === 'todo').length,
          overdue: data.filter(t => 
            t.due_date && 
            new Date(t.due_date) < now && 
            t.status !== 'completed'
          ).length,
          completionRate: 0,
          averageCompletionTime: 0
        };

        stats.completionRate = stats.total > 0 
          ? (stats.completed / stats.total) * 100 
          : 0;

        // Calculate average completion time
        const completedTasks = data.filter(t => 
          t.status === 'completed' && 
          t.completed_at && 
          t.created_at
        );

        if (completedTasks.length > 0) {
          const totalTime = completedTasks.reduce((acc, task) => {
            const created = new Date(task.created_at).getTime();
            const completed = new Date(task.completed_at!).getTime();
            return acc + (completed - created);
          }, 0);
          
          stats.averageCompletionTime = totalTime / completedTasks.length;
        }

        setStats(stats);
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [filters, supabase]);

  // Create new task
  const createTask = useCallback(async (input: CreateTaskInput) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          ...input,
          user_id: userData.user.id,
          status: input.status || 'todo',
          priority: input.priority || 'medium',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      setTasks(prev => [data, ...prev]);
      
      toast({
        title: 'Task created',
        description: 'Your task has been created successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error creating task:', err);
      toast({
        title: 'Error',
        description: 'Failed to create task. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Bulk update tasks
  const bulkUpdateTasks = useCallback(async ({ taskIds, updates }: BulkOperation) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .in('id', taskIds)
        .select();

      if (error) throw error;

      // Update local state
      setTasks(prev => prev.map(task => {
        const updated = data.find(t => t.id === task.id);
        return updated || task;
      }));

      toast({
        title: 'Tasks updated',
        description: `${data.length} tasks have been updated successfully.`,
      });

      return data;
    } catch (err) {
      console.error('Error bulk updating tasks:', err);
      toast({
        title: 'Error',
        description: 'Failed to update tasks. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Bulk delete tasks
  const bulkDeleteTasks = useCallback(async (taskIds: string[]) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .in('id', taskIds);

      if (error) throw error;

      // Update local state
      setTasks(prev => prev.filter(task => !taskIds.includes(task.id)));

      toast({
        title: 'Tasks deleted',
        description: `${taskIds.length} tasks have been deleted successfully.`,
      });

      return true;
    } catch (err) {
      console.error('Error bulk deleting tasks:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete tasks. Please try again.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Share task
  const shareTask = useCallback(async (input: TaskShareInput) => {
    try {
      // Find user by email
      const { data: userData, error: userError } = await supabase
        .from('user_profiles')
        .select('user_id')
        .eq('email', input.shared_with_email)
        .single();

      if (userError || !userData) {
        throw new Error('User not found');
      }

      const { data: currentUser } = await supabase.auth.getUser();
      if (!currentUser.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('task_shares')
        .insert({
          task_id: input.task_id,
          shared_with_user_id: userData.user_id,
          shared_by_user_id: currentUser.user.id,
          permission: input.permission,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Send notification
      if (input.message) {
        await supabase.from('notifications').insert({
          user_id: userData.user_id,
          type: 'task_shared',
          title: 'Task shared with you',
          message: input.message,
          data: {
            task_id: input.task_id,
            shared_by: currentUser.user.id
          },
          created_at: new Date().toISOString()
        });
      }

      toast({
        title: 'Task shared',
        description: `Task has been shared with ${input.shared_with_email}`,
      });

      return data;
    } catch (err) {
      console.error('Error sharing task:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to share task',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  // Get suggested tasks (AI-powered)
  const getSuggestedTasks = useCallback(async (context: string) => {
    try {
      const response = await fetch('/api/tasks/elaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: context })
      });

      if (!response.ok) throw new Error('Failed to get suggestions');

      const data = await response.json();
      return data.tasks;
    } catch (err) {
      console.error('Error getting suggested tasks:', err);
      return [];
    }
  }, []);

  // Realtime subscriptions
  useRealtime('tasks', {
    onInsert: (payload) => {
      setTasks(prev => [payload.new as Task, ...prev]);
    },
    onUpdate: (payload) => {
      setTasks(prev => prev.map(task => 
        task.id === payload.new.id ? payload.new as Task : task
      ));
    },
    onDelete: (payload) => {
      setTasks(prev => prev.filter(task => task.id !== payload.old.id));
    }
  });

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    stats,
    createTask,
    bulkUpdateTasks,
    bulkDeleteTasks,
    shareTask,
    getSuggestedTasks,
    refetch: fetchTasks
  };
}

// Hook for task templates
export function useTaskTemplates() {
  const supabase = createClient();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('task_templates')
        .select('*')
        .order('usage_count', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (err) {
      console.error('Error fetching templates:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const createFromTemplate = useCallback(async (templateId: string) => {
    try {
      const template = templates.find(t => t.id === templateId);
      if (!template) throw new Error('Template not found');

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title: template.title,
          description: template.description,
          priority: template.priority,
          estimated_duration: template.estimated_duration,
          tags: template.tags,
          user_id: userData.user.id,
          status: 'todo',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Update template usage count
      await supabase
        .from('task_templates')
        .update({ usage_count: template.usage_count + 1 })
        .eq('id', templateId);

      toast({
        title: 'Task created from template',
        description: 'Your task has been created successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error creating from template:', err);
      toast({
        title: 'Error',
        description: 'Failed to create task from template.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [templates, supabase]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    loading,
    createFromTemplate,
    refetch: fetchTemplates
  };
}

// Hook for recurring tasks
export function useRecurringTasks() {
  const supabase = createClient();
  const [recurringTasks, setRecurringTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecurringTasks = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('recurring_tasks')
        .select(`
          *,
          tasks(
            id,
            title,
            status,
            completed_at
          )
        `)
        .eq('is_active', true);

      if (error) throw error;
      setRecurringTasks(data || []);
    } catch (err) {
      console.error('Error fetching recurring tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const createRecurringTask = useCallback(async (task: CreateTaskInput & {
    recurrence_pattern: 'daily' | 'weekly' | 'monthly';
    recurrence_interval?: number;
    recurrence_days?: string[];
    recurrence_end_date?: string;
  }) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { recurrence_pattern, recurrence_interval, recurrence_days, recurrence_end_date, ...taskData } = task;

      const { data, error } = await supabase
        .from('recurring_tasks')
        .insert({
          user_id: userData.user.id,
          task_template: taskData,
          recurrence_pattern,
          recurrence_interval: recurrence_interval || 1,
          recurrence_days,
          recurrence_end_date,
          is_active: true,
          last_created_at: new Date().toISOString(),
          next_create_at: calculateNextOccurrence(recurrence_pattern, recurrence_interval, recurrence_days),
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Recurring task created',
        description: 'Your recurring task has been set up successfully.',
      });

      return data;
    } catch (err) {
      console.error('Error creating recurring task:', err);
      toast({
        title: 'Error',
        description: 'Failed to create recurring task.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  const pauseRecurringTask = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('recurring_tasks')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;

      setRecurringTasks(prev => prev.map(task => 
        task.id === id ? { ...task, is_active: false } : task
      ));

      toast({
        title: 'Recurring task paused',
        description: 'The recurring task has been paused.',
      });
    } catch (err) {
      console.error('Error pausing recurring task:', err);
      toast({
        title: 'Error',
        description: 'Failed to pause recurring task.',
        variant: 'destructive',
      });
      throw err;
    }
  }, [supabase]);

  useEffect(() => {
    fetchRecurringTasks();
  }, [fetchRecurringTasks]);

  return {
    recurringTasks,
    loading,
    createRecurringTask,
    pauseRecurringTask,
    refetch: fetchRecurringTasks
  };
}

// Helper function to calculate next occurrence
function calculateNextOccurrence(
  pattern: 'daily' | 'weekly' | 'monthly',
  interval: number = 1,
  days?: string[]
): string {
  const now = new Date();
  let next = new Date(now);

  switch (pattern) {
    case 'daily':
      next.setDate(next.getDate() + interval);
      break;
    case 'weekly':
      next.setDate(next.getDate() + (7 * interval));
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + interval);
      break;
  }

  return next.toISOString();
}