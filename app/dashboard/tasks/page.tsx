'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Brain,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit2,
  Flag,
  Loader2,
  MoreVertical,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatMinutes, formatPriority } from '@/lib/utils'
import type { Task, TaskElaboration, TaskPriority, TaskStatus } from '@/types'

interface TaskFormData {
  title: string
  description: string
  estimated_hours: number
  priority: TaskPriority
  date: string
}

export default function TasksPage() {
  const supabase = createClient()

  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isElaborating, setIsElaborating] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingTask, setEditingTask] = useState<string | null>(null)
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set())
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all')
  const [userId, setUserId] = useState<string | null>(null)

  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    estimated_hours: 1,
    priority: 'medium',
    date: new Date().toISOString().split('T')[0],
  })

  useEffect(() => {
    loadTasks()
  }, [selectedDate, filterStatus])

  const loadTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      let query = supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', selectedDate)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: true })

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus)
      }

      const { data, error } = await query

      if (error) throw error
      setTasks(data || [])
    } catch (error) {
      console.error('Error loading tasks:', error)
      toast.error('Failed to load tasks')
    } finally {
      setIsLoading(false)
    }
  }

  const createTask = async () => {
    if (!formData.title.trim()) {
      toast.error('Please enter a task title')
      return
    }

    if (!userId) {
      toast.error('User not authenticated')
      return
    }

    setIsCreating(true)

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          user_id: userId,
          title: formData.title,
          description: formData.description || null,
          estimated_hours: formData.estimated_hours,
          priority: formData.priority,
          date: formData.date,
          status: 'pending',
        })
        .select()
        .single()

      if (error) throw error

      setTasks([...tasks, data])
      setShowCreateForm(false)
      resetForm()
      toast.success('Task created successfully!')

      // Optionally elaborate the task with AI
      if (data && formData.description) {
        elaborateTask(data.id)
      }
    } catch (error) {
      console.error('Error creating task:', error)
      toast.error('Failed to create task')
    } finally {
      setIsCreating(false)
    }
  }

  const elaborateTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return

    setIsElaborating(true)

    try {
      // This would call your Supabase Edge Function for AI elaboration
      // For now, we'll simulate it
      const mockElaboration: TaskElaboration = {
        subtasks: [
          'Research and gather requirements',
          'Create initial draft or prototype',
          'Review and refine',
          'Finalize and deliver'
        ],
        estimatedHours: task.estimated_hours || 2,
        keyActivities: [
          'Deep focus work',
          'Collaboration',
          'Review and feedback'
        ],
        successMetrics: [
          'Completed on time',
          'Meets all requirements',
          'High quality output'
        ],
        potentialChallenges: [
          'Time constraints',
          'Resource availability'
        ]
      }

      const { error } = await supabase
        .from('tasks')
        .update({ ai_elaborated_description: mockElaboration })
        .eq('id', taskId)

      if (error) throw error

      setTasks(tasks.map(t => 
        t.id === taskId 
          ? { ...t, ai_elaborated_description: mockElaboration }
          : t
      ))

      toast.success('Task elaborated with AI insights!')
    } catch (error) {
      console.error('Error elaborating task:', error)
      toast.error('Failed to elaborate task')
    } finally {
      setIsElaborating(false)
    }
  }

  const updateTaskStatus = async (taskId: string, status: TaskStatus) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', taskId)

      if (error) throw error

      setTasks(tasks.map(t => 
        t.id === taskId ? { ...t, status } : t
      ))

      toast.success(`Task marked as ${status}`)
    } catch (error) {
      console.error('Error updating task:', error)
      toast.error('Failed to update task status')
    }
  }

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return

    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)

      if (error) throw error

      setTasks(tasks.filter(t => t.id !== taskId))
      toast.success('Task deleted')
    } catch (error) {
      console.error('Error deleting task:', error)
      toast.error('Failed to delete task')
    }
  }

  const toggleTaskExpanded = (taskId: string) => {
    const newExpanded = new Set(expandedTasks)
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId)
    } else {
      newExpanded.add(taskId)
    }
    setExpandedTasks(newExpanded)
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      estimated_hours: 1,
      priority: 'medium',
      date: new Date().toISOString().split('T')[0],
    })
  }

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400'
      case 'high':
        return 'text-orange-600 bg-orange-100 dark:bg-orange-900/20 dark:text-orange-400'
      case 'medium':
        return 'text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400'
      case 'low':
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400'
      case 'active':
        return 'text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400'
      case 'pending':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'archived':
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  const getTaskStats = () => {
    const completed = tasks.filter(t => t.status === 'completed').length
    const active = tasks.filter(t => t.status === 'active').length
    const pending = tasks.filter(t => t.status === 'pending').length
    const totalHours = tasks.reduce((acc, t) => acc + (t.estimated_hours || 0), 0)

    return { completed, active, pending, totalHours }
  }

  const stats = getTaskStats()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <Target className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading tasks...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">Tasks</h1>
          <p className="text-muted-foreground">
            Manage your daily tasks and track progress
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-lg border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Total Tasks</span>
          </div>
          <p className="text-2xl font-bold">{tasks.length}</p>
        </div>
        <div className="bg-card rounded-lg border p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm text-muted-foreground">Completed</span>
          </div>
          <p className="text-2xl font-bold">{stats.completed}</p>
        </div>
        <div className="bg-card rounded-lg border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-blue-600" />
            <span className="text-sm text-muted-foreground">Active</span>
          </div>
          <p className="text-2xl font-bold">{stats.active}</p>
        </div>
        <div className="bg-card rounded-lg border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Est. Hours</span>
          </div>
          <p className="text-2xl font-bold">{stats.totalHours}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="form-input"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'pending', 'active', 'completed'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === status
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-accent'
              }`}
            >
              {status === 'all' ? 'All' : formatPriority(status)}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks List */}
      {tasks.length > 0 ? (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-card rounded-lg border overflow-hidden"
            >
              {/* Task Header */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleTaskExpanded(task.id)}
                    className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {expandedTasks.has(task.id) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-medium">{task.title}</h3>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {task.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 mt-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${getPriorityColor(task.priority)}`}>
                            <Flag className="inline h-3 w-3 mr-1" />
                            {formatPriority(task.priority)}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(task.status)}`}>
                            {formatPriority(task.status)}
                          </span>
                          {task.estimated_hours && (
                            <span className="text-xs text-muted-foreground">
                              <Clock className="inline h-3 w-3 mr-1" />
                              {task.estimated_hours}h estimated
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {task.status !== 'completed' && (
                          <button
                            onClick={() => updateTaskStatus(task.id, 'completed')}
                            className="p-1 text-muted-foreground hover:text-green-600 transition-colors"
                            title="Mark as completed"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {!task.ai_elaborated_description && (
                          <button
                            onClick={() => elaborateTask(task.id)}
                            disabled={isElaborating}
                            className="p-1 text-muted-foreground hover:text-primary transition-colors"
                            title="Elaborate with AI"
                          >
                            <Brain className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="p-1 text-muted-foreground hover:text-red-600 transition-colors"
                          title="Delete task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Content */}
                {expandedTasks.has(task.id) && task.ai_elaborated_description && (
                  <div className="mt-4 pl-7 space-y-4">
                    <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">AI Insights</span>
                      </div>
                      
                      <div className="space-y-3 text-sm">
                        {/* Subtasks */}
                        {(task.ai_elaborated_description as TaskElaboration).subtasks && (
                          <div>
                            <p className="font-medium mb-1">Subtasks:</p>
                            <ul className="space-y-1">
                              {(task.ai_elaborated_description as TaskElaboration).subtasks.map((subtask, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-primary mt-0.5">•</span>
                                  <span className="text-muted-foreground">{subtask}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Key Activities */}
                        {(task.ai_elaborated_description as TaskElaboration).keyActivities && (
                          <div>
                            <p className="font-medium mb-1">Key Activities:</p>
                            <div className="flex flex-wrap gap-2">
                              {(task.ai_elaborated_description as TaskElaboration).keyActivities.map((activity, i) => (
                                <span key={i} className="px-2 py-1 bg-background rounded-md text-xs">
                                  {activity}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Success Metrics */}
                        {(task.ai_elaborated_description as TaskElaboration).successMetrics && (
                          <div>
                            <p className="font-medium mb-1">Success Metrics:</p>
                            <div className="flex flex-wrap gap-2">
                              {(task.ai_elaborated_description as TaskElaboration).successMetrics.map((metric, i) => (
                                <span key={i} className="px-2 py-1 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-md text-xs">
                                  {metric}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex gap-2">
                      {task.status === 'pending' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'active')}
                          className="px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-md text-sm font-medium hover:bg-blue-200 dark:hover:bg-blue-900/30 transition-colors"
                        >
                          Start Task
                        </button>
                      )}
                      {task.status === 'active' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'completed')}
                          className="px-3 py-1 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-md text-sm font-medium hover:bg-green-200 dark:hover:bg-green-900/30 transition-colors"
                        >
                          Complete Task
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border">
          <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">No tasks for {formatDate(selectedDate)}</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create your first task
          </button>
        </div>
      )}

      {/* Create Task Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card rounded-lg border p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Create New Task</h2>
              <button
                onClick={() => {
                  setShowCreateForm(false)
                  resetForm()
                }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Complete project proposal"
                  className="form-input"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Add more details about this task..."
                  className="form-input min-h-[100px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                    className="form-input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    value={formData.estimated_hours}
                    onChange={(e) => setFormData({ ...formData, estimated_hours: parseFloat(e.target.value) })}
                    min="0.5"
                    max="24"
                    step="0.5"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="form-input"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateForm(false)
                  resetForm()
                }}
                className="flex-1 px-4 py-2 border border-input bg-background rounded-lg font-medium hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createTask}
                disabled={isCreating || !formData.title.trim()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Create Task
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}