// App Information
export const APP_NAME = 'OnlyWorks'
export const APP_DESCRIPTION = 'AI-powered productivity tracking platform'
export const APP_VERSION = '1.0.0'
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

// API Endpoints
export const API_BASE_URL = '/api'
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Authentication
export const AUTH_COOKIE_NAME = 'onlyworks-auth-token'
export const AUTH_REFRESH_INTERVAL = 30 * 60 * 1000 // 30 minutes
export const SESSION_TIMEOUT = 24 * 60 * 60 * 1000 // 24 hours
export const REMEMBER_ME_DURATION = 30 * 24 * 60 * 60 * 1000 // 30 days

// Subscription Tiers
export const SUBSCRIPTION_TIERS = {
  FREE: {
    name: 'Free',
    id: 'free',
    price: 0,
    limits: {
      maxSessions: 10,
      maxScreenshots: 100,
      maxTasks: 20,
      maxStorageGB: 1,
      maxTeamMembers: 1,
      screenshotInterval: 300, // 5 minutes in seconds
      dataRetentionDays: 7,
    },
    features: [
      'Basic productivity tracking',
      'Manual screenshots',
      'Daily reports',
      'Basic analytics',
    ],
  },
  PRO: {
    name: 'Pro',
    id: 'pro',
    price: 19.99,
    limits: {
      maxSessions: 100,
      maxScreenshots: 5000,
      maxTasks: 200,
      maxStorageGB: 50,
      maxTeamMembers: 1,
      screenshotInterval: 60, // 1 minute
      dataRetentionDays: 90,
    },
    features: [
      'Everything in Free',
      'AI-powered insights',
      'Automatic screenshots',
      'Advanced analytics',
      'Export reports',
      'API access',
      'Priority support',
    ],
  },
  TEAM: {
    name: 'Team',
    id: 'team',
    price: 49.99,
    limits: {
      maxSessions: -1, // unlimited
      maxScreenshots: -1, // unlimited
      maxTasks: -1, // unlimited
      maxStorageGB: 500,
      maxTeamMembers: 10,
      screenshotInterval: 30, // 30 seconds
      dataRetentionDays: 365,
    },
    features: [
      'Everything in Pro',
      'Team collaboration',
      'Admin dashboard',
      'Custom integrations',
      'Advanced security',
      'Custom reports',
      'Dedicated support',
    ],
  },
} as const

// Recording Settings
export const DEFAULT_SCREENSHOT_INTERVAL = 300 // 5 minutes in seconds
export const MIN_SCREENSHOT_INTERVAL = 30 // 30 seconds
export const MAX_SCREENSHOT_INTERVAL = 1800 // 30 minutes
export const DEFAULT_VIDEO_QUALITY = 'high'
export const DEFAULT_IMAGE_QUALITY = 0.8
export const MAX_RECORDING_DURATION = 8 * 60 * 60 * 1000 // 8 hours in milliseconds
export const SCREENSHOT_FORMATS = ['webp', 'jpeg', 'png'] as const
export const VIDEO_FORMATS = ['webm', 'mp4'] as const

// Storage
export const STORAGE_BUCKETS = {
  SCREENSHOTS: 'screenshots',
  AVATARS: 'avatars',
  EXPORTS: 'exports',
  RECORDINGS: 'recordings',
} as const

export const MAX_FILE_SIZES = {
  SCREENSHOT: 10 * 1024 * 1024, // 10MB
  AVATAR: 5 * 1024 * 1024, // 5MB
  EXPORT: 50 * 1024 * 1024, // 50MB
  RECORDING: 500 * 1024 * 1024, // 500MB
} as const

// Productivity Metrics
export const PRODUCTIVITY_THRESHOLDS = {
  EXCELLENT: 90,
  GOOD: 70,
  MODERATE: 50,
  LOW: 30,
} as const

export const FOCUS_LEVELS = {
  DEEP: 'deep',
  MODERATE: 'moderate',
  SHALLOW: 'shallow',
  DISTRACTED: 'distracted',
} as const

export const ACTIVITY_TYPES = {
  ACTIVE: 'active',
  PASSIVE: 'passive',
  IDLE: 'idle',
  BREAK: 'break',
} as const

export const IDLE_TIMEOUT = 5 * 60 * 1000 // 5 minutes of inactivity
export const BREAK_REMINDER_INTERVAL = 60 * 60 * 1000 // 1 hour

// Task Management
export const TASK_PRIORITIES = {
  LOW: { value: 'low', label: 'Low', color: 'gray' },
  MEDIUM: { value: 'medium', label: 'Medium', color: 'blue' },
  HIGH: { value: 'high', label: 'High', color: 'amber' },
  URGENT: { value: 'urgent', label: 'Urgent', color: 'red' },
} as const

export const TASK_STATUSES = {
  TODO: { value: 'todo', label: 'To Do', color: 'gray' },
  IN_PROGRESS: { value: 'in_progress', label: 'In Progress', color: 'blue' },
  REVIEW: { value: 'review', label: 'Review', color: 'purple' },
  DONE: { value: 'done', label: 'Done', color: 'green' },
  ARCHIVED: { value: 'archived', label: 'Archived', color: 'gray' },
} as const

// AI Settings
export const AI_MODELS = {
  SCREENSHOT_ANALYSIS: 'gemini-1.5-flash',
  TASK_ELABORATION: 'gemini-1.5-flash',
  REPORT_GENERATION: 'gemini-1.5-flash',
  INSIGHTS: 'gemini-1.5-flash-8b',
} as const

export const AI_ANALYSIS_INTERVAL = 5 * 60 * 1000 // 5 minutes
export const AI_MAX_RETRIES = 3
export const AI_TIMEOUT = 30 * 1000 // 30 seconds

// Report Settings
export const REPORT_TYPES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  CUSTOM: 'custom',
} as const

export const EXPORT_FORMATS = {
  PDF: 'pdf',
  CSV: 'csv',
  JSON: 'json',
  EXCEL: 'excel',
  PNG: 'png',
} as const

// UI Settings
export const THEME_OPTIONS = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const

export const DATE_FORMAT = 'MMM d, yyyy'
export const TIME_FORMAT = 'h:mm a'
export const DATETIME_FORMAT = 'MMM d, yyyy h:mm a'

export const ANIMATION_DURATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
} as const

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536,
} as const

// Pagination
export const DEFAULT_PAGE_SIZE = 20
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const
export const MAX_PAGE_SIZE = 100

// Rate Limiting
export const RATE_LIMITS = {
  API_REQUESTS_PER_MINUTE: 60,
  SCREENSHOT_UPLOADS_PER_HOUR: 120,
  REPORT_GENERATIONS_PER_DAY: 10,
  AI_ANALYSIS_PER_HOUR: 60,
} as const

// Error Messages
export const ERROR_MESSAGES = {
  GENERIC: 'Something went wrong. Please try again.',
  NETWORK: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION: 'Please check your input and try again.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  SUBSCRIPTION_REQUIRED: 'This feature requires a subscription.',
  LIMIT_EXCEEDED: 'You have exceeded your usage limit.',
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed.',
  INVALID_FILE_TYPE: 'Invalid file type.',
} as const

// Success Messages
export const SUCCESS_MESSAGES = {
  SAVED: 'Changes saved successfully.',
  DELETED: 'Item deleted successfully.',
  UPLOADED: 'File uploaded successfully.',
  EXPORTED: 'Export completed successfully.',
  SENT: 'Message sent successfully.',
  COPIED: 'Copied to clipboard.',
  SUBSCRIBED: 'Subscription activated successfully.',
  TASK_COMPLETED: 'Task marked as complete.',
} as const

// Regex Patterns
export const REGEX_PATTERNS = {
  EMAIL: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/,
  URL: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
  PHONE: /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
} as const

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
  START_RECORDING: 'ctrl+shift+r',
  STOP_RECORDING: 'ctrl+shift+s',
  TAKE_SCREENSHOT: 'ctrl+shift+c',
  TOGGLE_FOCUS_MODE: 'ctrl+shift+f',
  QUICK_TASK: 'ctrl+shift+t',
  SEARCH: 'ctrl+k',
  HELP: 'ctrl+h',
} as const

// Feature Flags
export const FEATURE_FLAGS = {
  AI_INSIGHTS: true,
  TEAM_COLLABORATION: false,
  ADVANCED_ANALYTICS: true,
  CUSTOM_INTEGRATIONS: false,
  MOBILE_APP: false,
  DESKTOP_APP: false,
  BETA_FEATURES: process.env.NODE_ENV === 'development',
} as const

// External Links
export const EXTERNAL_LINKS = {
  DOCUMENTATION: 'https://docs.onlyworks.app',
  SUPPORT: 'https://support.onlyworks.app',
  BLOG: 'https://blog.onlyworks.app',
  GITHUB: 'https://github.com/onlyworks',
  TWITTER: 'https://twitter.com/onlyworks',
  DISCORD: 'https://discord.gg/onlyworks',
  PRIVACY_POLICY: '/privacy',
  TERMS_OF_SERVICE: '/terms',
} as const

// Colors (matching Tailwind theme)
export const COLORS = {
  PRIMARY: '#8b5cf6', // purple-600
  SECONDARY: '#3b82f6', // blue-600
  SUCCESS: '#10b981', // green-500
  WARNING: '#f59e0b', // amber-500
  ERROR: '#ef4444', // red-500
  INFO: '#3b82f6', // blue-500
  DARK: '#111827', // gray-900
  LIGHT: '#ffffff', // white
} as const