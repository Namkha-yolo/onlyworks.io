// lib/utils/validators.ts

import { z } from 'zod';

// ============================================================================
// User & Authentication Validators
// ============================================================================

export const emailSchema = z
  .string()
  .email('Invalid email address')
  .min(1, 'Email is required')
  .max(255, 'Email is too long')
  .toLowerCase()
  .trim();

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password is too long')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    'Password must contain uppercase, lowercase, number and special character'
  );

export const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be less than 30 characters')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Username can only contain letters, numbers, underscores and hyphens'
  );

export const phoneSchema = z
  .string()
  .regex(
    /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
    'Invalid phone number'
  )
  .optional();

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  fullName: z.string().min(1, 'Full name is required').max(100),
  acceptTerms: z.boolean().refine(val => val === true, {
    message: 'You must accept the terms and conditions'
  }),
  timezone: z.string().optional(),
  referralCode: z.string().optional()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional()
});

export const resetPasswordSchema = z.object({
  email: emailSchema
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
  confirmPassword: z.string()
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

export const profileSchema = z.object({
  fullName: z.string().min(1).max(100),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  phone: phoneSchema,
  timezone: z.string(),
  language: z.string(),
  dateFormat: z.enum(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']),
  timeFormat: z.enum(['12h', '24h']),
  publicProfile: z.boolean()
});

// ============================================================================
// Task Validators
// ============================================================================

export const taskPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);
export const taskStatusSchema = z.enum(['todo', 'in_progress', 'completed', 'cancelled']);

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional(),
  priority: taskPrioritySchema.default('medium'),
  status: taskStatusSchema.default('todo'),
  dueDate: z.string().datetime().optional(),
  estimatedDuration: z.number().min(0).max(480).optional(), // minutes
  tags: z.array(z.string()).max(10).optional(),
  assignedTo: z.array(z.string().uuid()).optional(),
  parentTaskId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional()
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  id: z.string().uuid()
});

export const bulkTaskOperationSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1).max(100),
  operation: z.enum(['update', 'delete', 'archive', 'assign']),
  updates: z.record(z.any()).optional()
});

export const taskFilterSchema = z.object({
  status: z.array(taskStatusSchema).optional(),
  priority: z.array(taskPrioritySchema).optional(),
  assignedTo: z.string().uuid().optional(),
  tags: z.array(z.string()).optional(),
  projectId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
  dateRange: z.object({
    start: z.string().datetime(),
    end: z.string().datetime()
  }).optional()
});

// ============================================================================
// Session & Activity Validators
// ============================================================================

export const sessionTypeSchema = z.enum(['work', 'break', 'meeting', 'personal']);

export const createSessionSchema = z.object({
  type: sessionTypeSchema.default('work'),
  title: z.string().max(200).optional(),
  projectId: z.string().uuid().optional(),
  plannedDuration: z.number().min(5).max(480).optional(),
  goals: z.array(z.string()).max(5).optional()
});

export const activitySchema = z.object({
  application: z.string().max(100),
  title: z.string().max(500).optional(),
  url: z.string().url().optional(),
  category: z.string().max(50),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  keystrokes: z.number().min(0).optional(),
  clicks: z.number().min(0).optional(),
  scrollDistance: z.number().min(0).optional(),
  idleTime: z.number().min(0).optional(),
  productivityScore: z.number().min(0).max(100).optional()
});

// ============================================================================
// Screenshot Validators
// ============================================================================

export const uploadScreenshotSchema = z.object({
  sessionId: z.string().uuid(),
  image: z.string().regex(/^data:image\/(png|jpeg|webp);base64,/, 'Invalid image format'),
  timestamp: z.string().datetime(),
  metadata: z.object({
    activeWindow: z.string().optional(),
    activeUrl: z.string().url().optional(),
    idleTime: z.number().min(0).optional(),
    keystrokes: z.number().min(0).optional(),
    clicks: z.number().min(0).optional(),
    applications: z.array(z.string()).optional()
  }).optional()
});

export const screenshotPrivacySchema = z.object({
  blurLevel: z.enum(['none', 'low', 'medium', 'high']),
  excludeApps: z.array(z.string()),
  excludeUrls: z.array(z.string()),
  excludeKeywords: z.array(z.string()),
  pauseInPrivateMode: z.boolean()
});

// ============================================================================
// Report Validators
// ============================================================================

export const reportTypeSchema = z.enum(['daily', 'weekly', 'monthly', 'custom']);
export const reportFormatSchema = z.enum(['pdf', 'csv', 'json', 'html', 'xlsx']);

export const generateReportSchema = z.object({
  type: reportTypeSchema,
  dateRange: z.object({
    start: z.string().datetime(),
    end: z.string().datetime()
  }),
  includeScreenshots: z.boolean().default(false),
  includeInsights: z.boolean().default(true),
  compareWithPrevious: z.boolean().default(false),
  groupBy: z.enum(['hour', 'day', 'week', 'category', 'application']).optional(),
  filters: z.object({
    applications: z.array(z.string()).optional(),
    categories: z.array(z.string()).optional(),
    minimumProductivity: z.number().min(0).max(100).optional(),
    tags: z.array(z.string()).optional()
  }).optional()
});

export const exportReportSchema = z.object({
  reportId: z.string().uuid(),
  format: reportFormatSchema,
  includeCharts: z.boolean().default(true),
  includeRawData: z.boolean().default(false),
  password: z.string().optional()
});

export const scheduleReportSchema = z.object({
  type: reportTypeSchema,
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:MM)'),
  dayOfWeek: z.number().min(0).max(6).optional(),
  dayOfMonth: z.number().min(1).max(31).optional(),
  emailTo: z.array(emailSchema).min(1).max(10),
  format: reportFormatSchema
});

// ============================================================================
// Goal Validators
// ============================================================================

export const goalTypeSchema = z.enum(['daily', 'weekly', 'monthly', 'custom']);
export const goalCategorySchema = z.enum([
  'productivity',
  'focus',
  'tasks',
  'health',
  'learning',
  'custom'
]);

export const createGoalSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  type: goalTypeSchema,
  category: goalCategorySchema,
  target: z.number().min(1),
  unit: z.string().max(20),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  reminder: z.boolean().default(false),
  public: z.boolean().default(false)
});

export const updateGoalProgressSchema = z.object({
  goalId: z.string().uuid(),
  progress: z.number().min(0),
  note: z.string().max(500).optional(),
  timestamp: z.string().datetime().optional()
});

// ============================================================================
// Settings Validators
// ============================================================================

export const generalSettingsSchema = z.object({
  language: z.string(),
  timezone: z.string(),
  dateFormat: z.string(),
  timeFormat: z.enum(['12h', '24h']),
  firstDayOfWeek: z.number().min(0).max(6),
  theme: z.enum(['light', 'dark', 'auto']),
  soundEnabled: z.boolean(),
  desktopNotifications: z.boolean()
});

export const privacySettingsSchema = z.object({
  trackingEnabled: z.boolean(),
  screenshotInterval: z.number().min(60).max(3600), // seconds
  blurScreenshots: z.boolean(),
  excludedApps: z.array(z.string()),
  excludedWebsites: z.array(z.string()),
  deleteDataAfterDays: z.number().min(7).max(365),
  shareAnonymousData: z.boolean()
});

export const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
  dailySummary: z.boolean(),
  weeklyReport: z.boolean(),
  goalReminders: z.boolean(),
  breakReminders: z.boolean(),
  lowProductivityAlerts: z.boolean(),
  achievementNotifications: z.boolean()
});

export const productivitySettingsSchema = z.object({
  workHours: z.object({
    start: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
    end: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/)
  }),
  breakDuration: z.number().min(5).max(60),
  breakInterval: z.number().min(30).max(180),
  focusSessionDuration: z.number().min(15).max(120),
  productivityThreshold: z.number().min(0).max(100),
  autoStartTracking: z.boolean(),
  pauseOnIdle: z.boolean(),
  idleTimeout: z.number().min(60).max(1800)
});

// ============================================================================
// Integration Validators
// ============================================================================

export const integrationTypeSchema = z.enum([
  'slack',
  'discord',
  'google',
  'microsoft',
  'notion',
  'jira',
  'github',
  'gitlab',
  'trello',
  'asana'
]);

export const integrationConfigSchema = z.object({
  type: integrationTypeSchema,
  enabled: z.boolean(),
  config: z.record(z.any()),
  webhookUrl: z.string().url().optional(),
  apiKey: z.string().optional(),
  syncEnabled: z.boolean().default(false),
  syncInterval: z.number().min(300).max(86400).optional() // seconds
});

export const webhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().min(16).optional(),
  headers: z.record(z.string()).optional(),
  retryOnFailure: z.boolean().default(true),
  maxRetries: z.number().min(0).max(10).default(3)
});

// ============================================================================
// API Request Validators
// ============================================================================

export const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  perPage: z.number().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export const dateRangeSchema = z.object({
  start: z.string().datetime(),
  end: z.string().datetime()
}).refine(data => new Date(data.start) <= new Date(data.end), {
  message: 'Start date must be before or equal to end date'
});

export const searchSchema = z.object({
  query: z.string().min(1).max(200),
  types: z.array(z.string()).optional(),
  filters: z.record(z.any()).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0)
});

// ============================================================================
// Utility Validators
// ============================================================================

export const uuidSchema = z.string().uuid('Invalid UUID format');

export const colorSchema = z.string().regex(
  /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
  'Invalid hex color format'
);

export const urlSchema = z.string().url('Invalid URL format');

export const slugSchema = z.string().regex(
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  'Invalid slug format (lowercase letters, numbers, and hyphens only)'
);

export const cronSchema = z.string().regex(
  /^(\*|([0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9])|\*\/([0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-9]|5[0-9])) (\*|([0-9]|1[0-9]|2[0-3])|\*\/([0-9]|1[0-9]|2[0-3])) (\*|([1-9]|1[0-9]|2[0-9]|3[0-1])|\*\/([1-9]|1[0-9]|2[0-9]|3[0-1])) (\*|([1-9]|1[0-2])|\*\/([1-9]|1[0-2])) (\*|([0-6])|\*\/([0-6]))$/,
  'Invalid cron expression'
);

export const base64ImageSchema = z.string().regex(
  /^data:image\/(png|jpeg|jpg|gif|webp);base64,/,
  'Invalid base64 image format'
);

export const ipAddressSchema = z.string().regex(
  /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
  'Invalid IP address'
);

// ============================================================================
// Validation Helpers
// ============================================================================

export function validateEmail(email: string): boolean {
  try {
    emailSchema.parse(email);
    return true;
  } catch {
    return false;
  }
}

export function validatePassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '');
}

export function validateFileSize(size: number, maxSizeMB: number = 10): boolean {
  return size <= maxSizeMB * 1024 * 1024;
}

export function validateFileType(
  filename: string,
  allowedTypes: string[]
): boolean {
  const extension = filename.split('.').pop()?.toLowerCase();
  return extension ? allowedTypes.includes(extension) : false;
}

export function validateDateRange(start: Date, end: Date): boolean {
  return start <= end;
}

export function validateFutureDate(date: Date): boolean {
  return date > new Date();
}

export function validateAge(birthDate: Date, minAge: number = 18): boolean {
  const today = new Date();
  const age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    return age - 1 >= minAge;
  }
  
  return age >= minAge;
}

// ============================================================================
// Form Validation
// ============================================================================

export type ValidationError = {
  field: string;
  message: string;
};

export class FormValidator<T> {
  private errors: ValidationError[] = [];
  private data: Partial<T> = {};

  constructor(private schema: z.ZodSchema<T>) {}

  validate(data: unknown): boolean {
    this.errors = [];
    
    try {
      this.data = this.schema.parse(data);
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        this.errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
      }
      return false;
    }
  }

  getErrors(): ValidationError[] {
    return this.errors;
  }

  getErrorsForField(field: string): string[] {
    return this.errors
      .filter(err => err.field === field)
      .map(err => err.message);
  }

  getData(): T | null {
    return this.errors.length === 0 ? (this.data as T) : null;
  }

  hasErrors(): boolean {
    return this.errors.length > 0;
  }

  clearErrors(): void {
    this.errors = [];
  }
}

// ============================================================================
// Async Validators
// ============================================================================

export async function validateEmailUniqueness(
  email: string,
  checkFunction: (email: string) => Promise<boolean>
): Promise<boolean> {
  if (!validateEmail(email)) {
    return false;
  }
  return await checkFunction(email);
}

export async function validateUsernameAvailability(
  username: string,
  checkFunction: (username: string) => Promise<boolean>
): Promise<boolean> {
  try {
    usernameSchema.parse(username);
    return await checkFunction(username);
  } catch {
    return false;
  }
}

// ============================================================================
// Custom Error Messages
// ============================================================================

export const errorMessages = {
  required: (field: string) => `${field} is required`,
  invalid: (field: string) => `${field} is invalid`,
  tooShort: (field: string, min: number) => `${field} must be at least ${min} characters`,
  tooLong: (field: string, max: number) => `${field} must be less than ${max} characters`,
  mismatch: (field1: string, field2: string) => `${field1} and ${field2} must match`,
  unique: (field: string) => `${field} is already taken`,
  unauthorized: 'You are not authorized to perform this action',
  notFound: (resource: string) => `${resource} not found`,
  serverError: 'An unexpected error occurred. Please try again later.'
};