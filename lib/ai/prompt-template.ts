// lib/ai/prompt-templates.ts

// ============================================================================
// Prompt Template Types
// ============================================================================

export interface PromptTemplate {
    id: string;
    name: string;
    description: string;
    category: PromptCategory;
    model?: 'gemini-pro' | 'gemini-pro-vision';
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    userPromptTemplate: string;
    variables: PromptVariable[];
    examples?: PromptExample[];
    outputFormat?: OutputFormat;
    postProcessing?: (output: string) => any;
  }
  
  export interface PromptVariable {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'array' | 'object';
    required: boolean;
    description: string;
    default?: any;
    validation?: (value: any) => boolean;
  }
  
  export interface PromptExample {
    input: Record<string, any>;
    output: string;
  }
  
  export interface OutputFormat {
    type: 'text' | 'json' | 'markdown' | 'html' | 'csv';
    schema?: any;
  }
  
  export type PromptCategory = 
    | 'screenshot_analysis'
    | 'task_generation'
    | 'productivity_insights'
    | 'report_generation'
    | 'goal_suggestions'
    | 'habit_analysis'
    | 'code_review'
    | 'content_moderation';
  
  // ============================================================================
  // Screenshot Analysis Prompts
  // ============================================================================
  
  export const SCREENSHOT_ANALYSIS_PROMPT: PromptTemplate = {
    id: 'screenshot_analysis',
    name: 'Screenshot Analysis',
    description: 'Analyze screenshot content for productivity tracking',
    category: 'screenshot_analysis',
    model: 'gemini-pro-vision',
    temperature: 0.3,
    maxTokens: 500,
    systemPrompt: `You are an AI assistant specialized in analyzing screenshots for productivity tracking. 
  Your role is to identify applications, websites, and work activities while respecting user privacy.
  Never extract or mention personal information, sensitive data, or private content.`,
    userPromptTemplate: `Analyze this screenshot and provide:
  1. Active application or website
  2. Category of activity (work, communication, learning, entertainment, etc.)
  3. Productivity score (0-100)
  4. Key observations about the work being done
  5. Any potential distractions visible
  
  Context:
  - Time of day: {{timeOfDay}}
  - Previous activity: {{previousActivity}}
  - User's work focus: {{workFocus}}
  
  Respond in JSON format with the following structure:
  {
    "application": "string",
    "website": "string or null",
    "category": "string",
    "productivity_score": number,
    "observations": ["string"],
    "distractions": ["string"],
    "confidence": number
  }`,
    variables: [
      {
        name: 'timeOfDay',
        type: 'string',
        required: true,
        description: 'Current time of day',
      },
      {
        name: 'previousActivity',
        type: 'string',
        required: false,
        description: 'Previous activity for context',
        default: 'unknown',
      },
      {
        name: 'workFocus',
        type: 'string',
        required: false,
        description: 'User\'s stated work focus',
        default: 'general productivity',
      },
    ],
    outputFormat: {
      type: 'json',
      schema: {
        application: 'string',
        website: 'string | null',
        category: 'string',
        productivity_score: 'number',
        observations: 'string[]',
        distractions: 'string[]',
        confidence: 'number',
      },
    },
  };
  
  // ============================================================================
  // Task Generation Prompts
  // ============================================================================
  
  export const TASK_ELABORATION_PROMPT: PromptTemplate = {
    id: 'task_elaboration',
    name: 'Task Elaboration',
    description: 'Generate detailed tasks from brief descriptions',
    category: 'task_generation',
    model: 'gemini-pro',
    temperature: 0.7,
    maxTokens: 1000,
    userPromptTemplate: `Based on this brief task description, generate a comprehensive task breakdown:
  
  Input: "{{taskDescription}}"
  
  Context:
  - Project: {{projectContext}}
  - User role: {{userRole}}
  - Available time: {{availableTime}} hours
  - Skill level: {{skillLevel}}
  
  Please provide:
  1. Detailed task description
  2. Clear acceptance criteria
  3. Estimated time (in minutes)
  4. Priority level (low/medium/high/urgent)
  5. Suggested subtasks
  6. Required resources or tools
  7. Potential blockers
  8. Success metrics
  
  Respond in JSON format:
  {
    "title": "string",
    "description": "string",
    "acceptance_criteria": ["string"],
    "estimated_duration": number,
    "priority": "string",
    "subtasks": [
      {
        "title": "string",
        "description": "string",
        "estimated_duration": number
      }
    ],
    "resources": ["string"],
    "potential_blockers": ["string"],
    "success_metrics": ["string"],
    "tags": ["string"]
  }`,
    variables: [
      {
        name: 'taskDescription',
        type: 'string',
        required: true,
        description: 'Brief task description',
      },
      {
        name: 'projectContext',
        type: 'string',
        required: false,
        description: 'Project context',
        default: '',
      },
      {
        name: 'userRole',
        type: 'string',
        required: false,
        description: 'User\'s role',
        default: 'general',
      },
      {
        name: 'availableTime',
        type: 'number',
        required: false,
        description: 'Available time in hours',
        default: 8,
      },
      {
        name: 'skillLevel',
        type: 'string',
        required: false,
        description: 'Skill level',
        default: 'intermediate',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  export const SMART_TASK_GENERATOR: PromptTemplate = {
    id: 'smart_task_generator',
    name: 'SMART Task Generator',
    description: 'Convert vague goals into SMART tasks',
    category: 'task_generation',
    model: 'gemini-pro',
    temperature: 0.6,
    maxTokens: 800,
    userPromptTemplate: `Convert this goal into SMART tasks (Specific, Measurable, Achievable, Relevant, Time-bound):
  
  Goal: "{{goal}}"
  
  Additional context:
  - Timeline: {{timeline}}
  - Resources: {{resources}}
  - Constraints: {{constraints}}
  
  Generate 3-5 SMART tasks that will help achieve this goal. Each task should be:
  - Specific: Clear and unambiguous
  - Measurable: With quantifiable outcomes
  - Achievable: Realistic given the constraints
  - Relevant: Directly contributing to the goal
  - Time-bound: With clear deadlines
  
  Format as JSON:
  {
    "goal_analysis": "string",
    "tasks": [
      {
        "title": "string",
        "specific_outcome": "string",
        "measurement_criteria": "string",
        "deadline": "string",
        "estimated_effort": "string",
        "dependencies": ["string"],
        "milestones": ["string"]
      }
    ],
    "success_criteria": ["string"],
    "risk_factors": ["string"]
  }`,
    variables: [
      {
        name: 'goal',
        type: 'string',
        required: true,
        description: 'Goal to convert to SMART tasks',
      },
      {
        name: 'timeline',
        type: 'string',
        required: false,
        description: 'Available timeline',
        default: '1 month',
      },
      {
        name: 'resources',
        type: 'string',
        required: false,
        description: 'Available resources',
        default: 'standard',
      },
      {
        name: 'constraints',
        type: 'string',
        required: false,
        description: 'Constraints or limitations',
        default: 'none',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  // ============================================================================
  // Productivity Insights Prompts
  // ============================================================================
  
  export const PRODUCTIVITY_INSIGHTS_PROMPT: PromptTemplate = {
    id: 'productivity_insights',
    name: 'Productivity Insights',
    description: 'Generate insights from productivity data',
    category: 'productivity_insights',
    model: 'gemini-pro',
    temperature: 0.5,
    maxTokens: 1000,
    userPromptTemplate: `Analyze this productivity data and generate actionable insights:
  
  Data:
  - Average productivity score: {{averageScore}}/100
  - Peak productivity hours: {{peakHours}}
  - Most productive apps: {{productiveApps}}
  - Most distracting apps: {{distractingApps}}
  - Work pattern: {{workPattern}}
  - Break frequency: {{breakFrequency}}
  - Task completion rate: {{taskCompletionRate}}%
  - Focus session average: {{focusSessionAverage}} minutes
  
  Time period: {{timePeriod}}
  Previous period comparison: {{comparison}}
  
  Generate:
  1. Key observations (3-5 points)
  2. Positive patterns to reinforce
  3. Areas for improvement
  4. Specific recommendations
  5. Predicted impact of recommendations
  
  Format as JSON:
  {
    "summary": "string",
    "observations": [
      {
        "insight": "string",
        "category": "positive|negative|neutral",
        "impact": "high|medium|low"
      }
    ],
    "positive_patterns": ["string"],
    "improvement_areas": [
      {
        "area": "string",
        "current_state": "string",
        "target_state": "string",
        "priority": "high|medium|low"
      }
    ],
    "recommendations": [
      {
        "action": "string",
        "expected_impact": "string",
        "implementation": "string",
        "timeframe": "string"
      }
    ],
    "predicted_productivity_gain": number
  }`,
    variables: [
      {
        name: 'averageScore',
        type: 'number',
        required: true,
        description: 'Average productivity score',
      },
      {
        name: 'peakHours',
        type: 'array',
        required: true,
        description: 'Peak productivity hours',
      },
      {
        name: 'productiveApps',
        type: 'array',
        required: true,
        description: 'Most productive applications',
      },
      {
        name: 'distractingApps',
        type: 'array',
        required: true,
        description: 'Most distracting applications',
      },
      {
        name: 'workPattern',
        type: 'string',
        required: true,
        description: 'Work pattern description',
      },
      {
        name: 'breakFrequency',
        type: 'string',
        required: true,
        description: 'Break frequency',
      },
      {
        name: 'taskCompletionRate',
        type: 'number',
        required: true,
        description: 'Task completion rate',
      },
      {
        name: 'focusSessionAverage',
        type: 'number',
        required: true,
        description: 'Average focus session duration',
      },
      {
        name: 'timePeriod',
        type: 'string',
        required: true,
        description: 'Time period analyzed',
      },
      {
        name: 'comparison',
        type: 'string',
        required: false,
        description: 'Comparison with previous period',
        default: 'No previous data',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  // ============================================================================
  // Report Generation Prompts
  // ============================================================================
  
  export const REPORT_SUMMARY_PROMPT: PromptTemplate = {
    id: 'report_summary',
    name: 'Report Summary',
    description: 'Generate executive summary for reports',
    category: 'report_generation',
    model: 'gemini-pro',
    temperature: 0.4,
    maxTokens: 800,
    userPromptTemplate: `Create an executive summary for this productivity report:
  
  Report Data:
  {{reportData}}
  
  Report Type: {{reportType}}
  Period: {{period}}
  Audience: {{audience}}
  
  Generate a compelling summary that includes:
  1. Opening statement with key achievement
  2. Top 3 metrics with context
  3. Major wins and challenges
  4. Trend analysis
  5. Action items for next period
  6. Closing motivational statement
  
  Style: {{style}}
  Length: {{length}} words
  
  Format the summary in markdown with clear sections and emphasis on key points.`,
    variables: [
      {
        name: 'reportData',
        type: 'object',
        required: true,
        description: 'Report data object',
      },
      {
        name: 'reportType',
        type: 'string',
        required: true,
        description: 'Type of report',
      },
      {
        name: 'period',
        type: 'string',
        required: true,
        description: 'Report period',
      },
      {
        name: 'audience',
        type: 'string',
        required: false,
        description: 'Target audience',
        default: 'self',
      },
      {
        name: 'style',
        type: 'string',
        required: false,
        description: 'Writing style',
        default: 'professional',
      },
      {
        name: 'length',
        type: 'number',
        required: false,
        description: 'Target word count',
        default: 200,
      },
    ],
    outputFormat: {
      type: 'markdown',
    },
  };
  
  // ============================================================================
  // Goal Suggestion Prompts
  // ============================================================================
  
  export const GOAL_SUGGESTION_PROMPT: PromptTemplate = {
    id: 'goal_suggestion',
    name: 'Goal Suggestion',
    description: 'Suggest personalized productivity goals',
    category: 'goal_suggestions',
    model: 'gemini-pro',
    temperature: 0.7,
    maxTokens: 600,
    userPromptTemplate: `Based on this user's productivity profile, suggest personalized goals:
  
  Current Performance:
  - Productivity average: {{productivityAverage}}%
  - Strengths: {{strengths}}
  - Weaknesses: {{weaknesses}}
  - Work style: {{workStyle}}
  - Previous goals achieved: {{previousGoals}}
  
  Preferences:
  - Focus areas: {{focusAreas}}
  - Available time: {{availableTime}}
  - Motivation style: {{motivationStyle}}
  
  Generate 5 personalized goals that are:
  1. Challenging but achievable
  2. Aligned with their work style
  3. Building on strengths or addressing weaknesses
  4. Measurable and time-bound
  5. Motivating based on their style
  
  Format as JSON:
  {
    "goals": [
      {
        "title": "string",
        "description": "string",
        "category": "string",
        "target_metric": "string",
        "target_value": number,
        "timeframe": "string",
        "difficulty": "easy|medium|hard",
        "rationale": "string",
        "success_tips": ["string"],
        "potential_obstacles": ["string"]
      }
    ],
    "prioritization": "string",
    "overall_strategy": "string"
  }`,
    variables: [
      {
        name: 'productivityAverage',
        type: 'number',
        required: true,
        description: 'Average productivity score',
      },
      {
        name: 'strengths',
        type: 'array',
        required: true,
        description: 'User strengths',
      },
      {
        name: 'weaknesses',
        type: 'array',
        required: true,
        description: 'Areas for improvement',
      },
      {
        name: 'workStyle',
        type: 'string',
        required: true,
        description: 'Work style description',
      },
      {
        name: 'previousGoals',
        type: 'array',
        required: false,
        description: 'Previously achieved goals',
        default: [],
      },
      {
        name: 'focusAreas',
        type: 'array',
        required: false,
        description: 'Areas to focus on',
        default: ['general productivity'],
      },
      {
        name: 'availableTime',
        type: 'string',
        required: false,
        description: 'Available time commitment',
        default: 'moderate',
      },
      {
        name: 'motivationStyle',
        type: 'string',
        required: false,
        description: 'Motivation style',
        default: 'achievement-oriented',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  // ============================================================================
  // Habit Analysis Prompts
  // ============================================================================
  
  export const HABIT_ANALYSIS_PROMPT: PromptTemplate = {
    id: 'habit_analysis',
    name: 'Habit Analysis',
    description: 'Analyze work habits and patterns',
    category: 'habit_analysis',
    model: 'gemini-pro',
    temperature: 0.5,
    maxTokens: 700,
    userPromptTemplate: `Analyze these work habits and provide insights:
  
  Habit Data:
  {{habitData}}
  
  Patterns Observed:
  - Most consistent habits: {{consistentHabits}}
  - Inconsistent habits: {{inconsistentHabits}}
  - Time-based patterns: {{timePatterns}}
  - Correlation with productivity: {{productivityCorrelation}}
  
  Analyze:
  1. Which habits are most beneficial
  2. Which habits are detrimental
  3. Hidden patterns or correlations
  4. Habit stacking opportunities
  5. Recommendations for habit improvement
  
  Format as JSON:
  {
    "beneficial_habits": [
      {
        "habit": "string",
        "impact": "string",
        "frequency": "string",
        "recommendation": "maintain|increase"
      }
    ],
    "detrimental_habits": [
      {
        "habit": "string",
        "impact": "string",
        "frequency": "string",
        "recommendation": "reduce|eliminate|replace",
        "alternative": "string"
      }
    ],
    "hidden_patterns": ["string"],
    "habit_stacking_opportunities": [
      {
        "anchor_habit": "string",
        "new_habit": "string",
        "rationale": "string"
      }
    ],
    "30_day_challenge": {
      "focus": "string",
      "daily_action": "string",
      "expected_outcome": "string"
    }
  }`,
    variables: [
      {
        name: 'habitData',
        type: 'object',
        required: true,
        description: 'Habit tracking data',
      },
      {
        name: 'consistentHabits',
        type: 'array',
        required: true,
        description: 'Most consistent habits',
      },
      {
        name: 'inconsistentHabits',
        type: 'array',
        required: true,
        description: 'Inconsistent habits',
      },
      {
        name: 'timePatterns',
        type: 'object',
        required: true,
        description: 'Time-based patterns',
      },
      {
        name: 'productivityCorrelation',
        type: 'object',
        required: true,
        description: 'Correlation with productivity',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  // ============================================================================
  // Content Moderation Prompts
  // ============================================================================
  
  export const CONTENT_MODERATION_PROMPT: PromptTemplate = {
    id: 'content_moderation',
    name: 'Content Moderation',
    description: 'Check content for sensitive information',
    category: 'content_moderation',
    model: 'gemini-pro',
    temperature: 0.1,
    maxTokens: 200,
    userPromptTemplate: `Analyze this content for sensitive information that should be protected:
  
  Content: "{{content}}"
  
  Check for:
  1. Personal Identifiable Information (PII)
  2. Financial information
  3. Health information
  4. Passwords or credentials
  5. Proprietary business information
  
  Return JSON:
  {
    "contains_sensitive": boolean,
    "sensitivity_level": "none|low|medium|high|critical",
    "categories": ["string"],
    "should_redact": boolean,
    "redaction_suggestions": ["string"]
  }`,
    variables: [
      {
        name: 'content',
        type: 'string',
        required: true,
        description: 'Content to moderate',
      },
    ],
    outputFormat: {
      type: 'json',
    },
  };
  
  // ============================================================================
  // Helper Functions
  // ============================================================================
  
  /**
   * Build a prompt from a template and variables
   */
  export function buildPrompt(
    template: PromptTemplate,
    variables: Record<string, any>
  ): string {
    let prompt = template.userPromptTemplate;
  
    // Validate required variables
    for (const variable of template.variables) {
      if (variable.required && !(variable.name in variables)) {
        throw new Error(`Required variable '${variable.name}' is missing`);
      }
  
      // Apply validation if provided
      if (variable.validation && variable.name in variables) {
        if (!variable.validation(variables[variable.name])) {
          throw new Error(`Variable '${variable.name}' failed validation`);
        }
      }
    }
  
    // Replace variables in template
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      const replacement = typeof value === 'object' 
        ? JSON.stringify(value, null, 2)
        : String(value);
      
      prompt = prompt.replace(new RegExp(placeholder, 'g'), replacement);
    }
  
    // Replace missing optional variables with defaults
    for (const variable of template.variables) {
      if (!variable.required && !(variable.name in variables)) {
        const placeholder = `{{${variable.name}}}`;
        const replacement = variable.default !== undefined
          ? String(variable.default)
          : '';
        
        prompt = prompt.replace(new RegExp(placeholder, 'g'), replacement);
      }
    }
  
    return prompt;
  }
  
  /**
   * Parse AI response based on expected format
   */
  export function parseResponse(
    response: string,
    format: OutputFormat
  ): any {
    switch (format.type) {
      case 'json':
        try {
          // Extract JSON from markdown code blocks if present
          const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
          const jsonString = jsonMatch ? jsonMatch[1] : response;
          return JSON.parse(jsonString.trim());
        } catch (error) {
          console.error('Failed to parse JSON response:', error);
          throw new Error('Invalid JSON response from AI');
        }
  
      case 'markdown':
        return response.trim();
  
      case 'html':
        // Basic markdown to HTML conversion
        return response
          .replace(/^### (.*$)/gim, '<h3>$1</h3>')
          .replace(/^## (.*$)/gim, '<h2>$1</h2>')
          .replace(/^# (.*$)/gim, '<h1>$1</h1>')
          .replace(/\*\*(.*)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.*)\*/g, '<em>$1</em>')
          .replace(/\n/g, '<br>');
  
      case 'csv':
        return response.trim();
  
      case 'text':
      default:
        return response.trim();
    }
  }
  
  /**
   * Get prompt template by ID
   */
  export function getPromptTemplate(id: string): PromptTemplate | null {
    const templates = [
      SCREENSHOT_ANALYSIS_PROMPT,
      TASK_ELABORATION_PROMPT,
      SMART_TASK_GENERATOR,
      PRODUCTIVITY_INSIGHTS_PROMPT,
      REPORT_SUMMARY_PROMPT,
      GOAL_SUGGESTION_PROMPT,
      HABIT_ANALYSIS_PROMPT,
      CONTENT_MODERATION_PROMPT,
    ];
  
    return templates.find(t => t.id === id) || null;
  }
  
  /**
   * Get all prompt templates for a category
   */
  export function getPromptsByCategory(category: PromptCategory): PromptTemplate[] {
    const templates = [
      SCREENSHOT_ANALYSIS_PROMPT,
      TASK_ELABORATION_PROMPT,
      SMART_TASK_GENERATOR,
      PRODUCTIVITY_INSIGHTS_PROMPT,
      REPORT_SUMMARY_PROMPT,
      GOAL_SUGGESTION_PROMPT,
      HABIT_ANALYSIS_PROMPT,
      CONTENT_MODERATION_PROMPT,
    ];
  
    return templates.filter(t => t.category === category);
  }
  
  /**
   * Validate prompt variables
   */
  export function validatePromptVariables(
    template: PromptTemplate,
    variables: Record<string, any>
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
  
    for (const variable of template.variables) {
      const value = variables[variable.name];
  
      // Check required
      if (variable.required && value === undefined) {
        errors.push(`Missing required variable: ${variable.name}`);
        continue;
      }
  
      // Check type
      if (value !== undefined) {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== variable.type) {
          errors.push(`Variable '${variable.name}' should be ${variable.type} but got ${actualType}`);
        }
      }
  
      // Custom validation
      if (variable.validation && value !== undefined) {
        if (!variable.validation(value)) {
          errors.push(`Variable '${variable.name}' failed custom validation`);
        }
      }
    }
  
    return {
      valid: errors.length === 0,
      errors,
    };
  }