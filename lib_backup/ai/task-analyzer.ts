// lib/ai/task-analyzer.ts

import { GoogleGenerativeAI } from '@google/generative-ai';
import { 
  buildPrompt, 
  parseResponse,
  TASK_ELABORATION_PROMPT,
  SMART_TASK_GENERATOR,
  PromptTemplate
} from './prompt-templates';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);

// ============================================================================
// Types
// ============================================================================

export interface TaskAnalysisResult {
  originalInput: string;
  interpretation: TaskInterpretation;
  elaboratedTask: ElaboratedTask;
  subtasks: SubTask[];
  suggestions: TaskSuggestion[];
  metadata: TaskMetadata;
}

export interface TaskInterpretation {
  intent: string;
  domain: string;
  complexity: 'simple' | 'moderate' | 'complex';
  urgency: 'low' | 'medium' | 'high' | 'urgent';
  confidence: number;
}

export interface ElaboratedTask {
  title: string;
  description: string;
  acceptanceCriteria: string[];
  estimatedDuration: number; // minutes
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  tags: string[];
  dependencies: string[];
  deliverables: string[];
}

export interface SubTask {
  id: string;
  title: string;
  description: string;
  estimatedDuration: number;
  order: number;
  optional: boolean;
  dependencies: string[];
}

export interface TaskSuggestion {
  type: 'improvement' | 'warning' | 'tip' | 'alternative';
  message: string;
  priority: 'low' | 'medium' | 'high';
  actionable: boolean;
  action?: string;
}

export interface TaskMetadata {
  analyzedAt: string;
  processingTime: number;
  aiModel: string;
  confidence: number;
  language: string;
  context?: Record<string, any>;
}

export interface TaskContext {
  userRole?: string;
  project?: string;
  previousTasks?: string[];
  skills?: string[];
  availableTime?: number;
  preferredTools?: string[];
  constraints?: string[];
  deadline?: string;
}

export interface TaskPattern {
  pattern: string;
  frequency: number;
  averageDuration: number;
  successRate: number;
  commonIssues: string[];
}

export interface TaskEstimate {
  optimistic: number;
  realistic: number;
  pessimistic: number;
  confidence: number;
  factors: EstimationFactor[];
}

export interface EstimationFactor {
  factor: string;
  impact: 'positive' | 'negative' | 'neutral';
  weight: number;
  description: string;
}

// ============================================================================
// Task Analyzer Class
// ============================================================================

export class TaskAnalyzer {
  private model: any;
  private context: TaskContext;
  private patterns: Map<string, TaskPattern>;
  private cache: Map<string, TaskAnalysisResult>;

  constructor(context: TaskContext = {}) {
    this.model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    this.context = context;
    this.patterns = new Map();
    this.cache = new Map();
  }

  /**
   * Analyze and elaborate a task from natural language input
   */
  async analyzeTask(
    input: string,
    options: {
      useCache?: boolean;
      includeSubtasks?: boolean;
      generateSuggestions?: boolean;
      context?: TaskContext;
    } = {}
  ): Promise<TaskAnalysisResult> {
    const startTime = Date.now();

    // Check cache
    if (options.useCache && this.cache.has(input)) {
      return this.cache.get(input)!;
    }

    try {
      // Interpret the task
      const interpretation = await this.interpretTask(input);

      // Elaborate the task
      const elaboratedTask = await this.elaborateTask(
        input,
        interpretation,
        options.context || this.context
      );

      // Generate subtasks if requested
      const subtasks = options.includeSubtasks
        ? await this.generateSubtasks(elaboratedTask)
        : [];

      // Generate suggestions if requested
      const suggestions = options.generateSuggestions
        ? await this.generateSuggestions(elaboratedTask, interpretation)
        : [];

      const result: TaskAnalysisResult = {
        originalInput: input,
        interpretation,
        elaboratedTask,
        subtasks,
        suggestions,
        metadata: {
          analyzedAt: new Date().toISOString(),
          processingTime: Date.now() - startTime,
          aiModel: 'gemini-pro',
          confidence: interpretation.confidence,
          language: 'en',
          context: options.context,
        },
      };

      // Cache the result
      if (options.useCache) {
        this.cache.set(input, result);
      }

      // Learn from the pattern
      this.learnPattern(elaboratedTask);

      return result;
    } catch (error) {
      console.error('Task analysis error:', error);
      throw new Error('Failed to analyze task');
    }
  }

  /**
   * Interpret the intent and context of a task
   */
  private async interpretTask(input: string): Promise<TaskInterpretation> {
    const prompt = `Analyze this task input and determine:
1. The user's intent
2. The domain/category (development, design, management, research, etc.)
3. Complexity level (simple, moderate, complex)
4. Urgency level (low, medium, high, urgent)
5. Confidence score (0-100)

Input: "${input}"

Respond in JSON format:
{
  "intent": "string describing what the user wants to accomplish",
  "domain": "string",
  "complexity": "simple|moderate|complex",
  "urgency": "low|medium|high|urgent",
  "confidence": number
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    
    return parseResponse(text, { type: 'json' });
  }

  /**
   * Elaborate a task with full details
   */
  private async elaborateTask(
    input: string,
    interpretation: TaskInterpretation,
    context: TaskContext
  ): Promise<ElaboratedTask> {
    const variables = {
      taskDescription: input,
      projectContext: context.project || '',
      userRole: context.userRole || 'general',
      availableTime: context.availableTime || 8,
      skillLevel: this.determineSkillLevel(context.skills),
    };

    const prompt = buildPrompt(TASK_ELABORATION_PROMPT, variables);
    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    const parsed = parseResponse(text, { type: 'json' });

    return {
      title: parsed.title,
      description: parsed.description,
      acceptanceCriteria: parsed.acceptance_criteria,
      estimatedDuration: parsed.estimated_duration,
      priority: parsed.priority,
      category: interpretation.domain,
      tags: parsed.tags,
      dependencies: parsed.resources,
      deliverables: parsed.success_metrics,
    };
  }

  /**
   * Generate subtasks for a task
   */
  private async generateSubtasks(task: ElaboratedTask): Promise<SubTask[]> {
    const prompt = `Break down this task into subtasks:

Task: ${task.title}
Description: ${task.description}
Estimated Duration: ${task.estimatedDuration} minutes

Generate 3-7 subtasks that:
1. Are sequential and logical
2. Have clear dependencies
3. Sum up to approximately the total duration
4. Include both required and optional steps

Format as JSON:
{
  "subtasks": [
    {
      "id": "string",
      "title": "string",
      "description": "string",
      "estimatedDuration": number,
      "order": number,
      "optional": boolean,
      "dependencies": ["id"]
    }
  ]
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    const parsed = parseResponse(text, { type: 'json' });

    return parsed.subtasks.map((st: any, index: number) => ({
      id: st.id || `subtask-${index + 1}`,
      title: st.title,
      description: st.description,
      estimatedDuration: st.estimatedDuration,
      order: st.order || index + 1,
      optional: st.optional || false,
      dependencies: st.dependencies || [],
    }));
  }

  /**
   * Generate suggestions for task improvement
   */
  private async generateSuggestions(
    task: ElaboratedTask,
    interpretation: TaskInterpretation
  ): Promise<TaskSuggestion[]> {
    const prompt = `Analyze this task and provide suggestions:

Task: ${task.title}
Priority: ${task.priority}
Duration: ${task.estimatedDuration} minutes
Complexity: ${interpretation.complexity}

Generate suggestions for:
1. Potential improvements
2. Common pitfalls to avoid
3. Tips for efficiency
4. Alternative approaches

Format as JSON:
{
  "suggestions": [
    {
      "type": "improvement|warning|tip|alternative",
      "message": "string",
      "priority": "low|medium|high",
      "actionable": boolean,
      "action": "optional specific action"
    }
  ]
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    const parsed = parseResponse(text, { type: 'json' });

    return parsed.suggestions;
  }

  /**
   * Generate SMART tasks from a vague goal
   */
  async generateSmartTasks(
    goal: string,
    context: {
      timeline?: string;
      resources?: string;
      constraints?: string;
    } = {}
  ): Promise<any> {
    const variables = {
      goal,
      timeline: context.timeline || '1 month',
      resources: context.resources || 'standard',
      constraints: context.constraints || 'none',
    };

    const prompt = buildPrompt(SMART_TASK_GENERATOR, variables);
    const response = await this.model.generateContent(prompt);
    const text = response.response.text();

    return parseResponse(text, { type: 'json' });
  }

  /**
   * Estimate task duration using multiple methods
   */
  async estimateTaskDuration(
    task: string,
    context: TaskContext = {}
  ): Promise<TaskEstimate> {
    const historicalData = this.getHistoricalEstimates(task);
    
    const prompt = `Estimate the duration for this task using three-point estimation:

Task: ${task}
Context: ${JSON.stringify(context)}
Historical data: ${JSON.stringify(historicalData)}

Consider:
1. Task complexity
2. Required skills
3. Dependencies
4. Potential blockers
5. Review/testing time

Provide optimistic, realistic, and pessimistic estimates in minutes.

Format as JSON:
{
  "optimistic": number,
  "realistic": number,
  "pessimistic": number,
  "confidence": number (0-100),
  "factors": [
    {
      "factor": "string",
      "impact": "positive|negative|neutral",
      "weight": number (0-1),
      "description": "string"
    }
  ]
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();

    return parseResponse(text, { type: 'json' });
  }

  /**
   * Find similar tasks from history
   */
  findSimilarTasks(
    task: string,
    threshold: number = 0.7
  ): Array<{ task: string; similarity: number; duration: number }> {
    const similar: Array<{ task: string; similarity: number; duration: number }> = [];

    for (const [pattern, data] of this.patterns) {
      const similarity = this.calculateSimilarity(task, pattern);
      if (similarity >= threshold) {
        similar.push({
          task: pattern,
          similarity,
          duration: data.averageDuration,
        });
      }
    }

    return similar.sort((a, b) => b.similarity - a.similarity);
  }

  /**
   * Bulk analyze multiple tasks
   */
  async analyzeBatch(
    tasks: string[],
    options: {
      parallel?: boolean;
      maxConcurrent?: number;
    } = {}
  ): Promise<TaskAnalysisResult[]> {
    if (options.parallel) {
      const maxConcurrent = options.maxConcurrent || 3;
      const results: TaskAnalysisResult[] = [];

      for (let i = 0; i < tasks.length; i += maxConcurrent) {
        const batch = tasks.slice(i, i + maxConcurrent);
        const batchResults = await Promise.all(
          batch.map(task => this.analyzeTask(task))
        );
        results.push(...batchResults);
      }

      return results;
    } else {
      const results: TaskAnalysisResult[] = [];
      for (const task of tasks) {
        results.push(await this.analyzeTask(task));
      }
      return results;
    }
  }

  /**
   * Generate task dependencies graph
   */
  async generateDependencyGraph(
    tasks: ElaboratedTask[]
  ): Promise<{
    nodes: Array<{ id: string; label: string; duration: number }>;
    edges: Array<{ from: string; to: string; type: string }>;
    criticalPath: string[];
  }> {
    const prompt = `Analyze these tasks and identify dependencies:

Tasks: ${JSON.stringify(tasks.map(t => ({
  title: t.title,
  description: t.description,
  tags: t.tags,
})))}

Identify:
1. Which tasks depend on others
2. Which can be done in parallel
3. The critical path

Format as JSON:
{
  "dependencies": [
    {
      "from": "task_index",
      "to": "task_index",
      "type": "blocks|requires|relates"
    }
  ],
  "parallelGroups": [[indices]],
  "criticalPath": [indices]
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    const parsed = parseResponse(text, { type: 'json' });

    const nodes = tasks.map((task, index) => ({
      id: `task-${index}`,
      label: task.title,
      duration: task.estimatedDuration,
    }));

    const edges = parsed.dependencies.map((dep: any) => ({
      from: `task-${dep.from}`,
      to: `task-${dep.to}`,
      type: dep.type,
    }));

    const criticalPath = parsed.criticalPath.map((i: number) => `task-${i}`);

    return { nodes, edges, criticalPath };
  }

  /**
   * Optimize task order for maximum efficiency
   */
  async optimizeTaskOrder(
    tasks: ElaboratedTask[],
    constraints: {
      maxParallel?: number;
      workingHours?: number;
      deadline?: string;
    } = {}
  ): Promise<Array<{ task: ElaboratedTask; startTime: number; endTime: number }>> {
    const prompt = `Optimize the order of these tasks for maximum efficiency:

Tasks: ${JSON.stringify(tasks.map(t => ({
  title: t.title,
  duration: t.estimatedDuration,
  priority: t.priority,
  dependencies: t.dependencies,
})))}

Constraints:
- Max parallel tasks: ${constraints.maxParallel || 1}
- Working hours per day: ${constraints.workingHours || 8}
- Deadline: ${constraints.deadline || 'none'}

Optimize for:
1. Shortest total completion time
2. Priority-based scheduling
3. Dependency satisfaction
4. Resource utilization

Format as JSON:
{
  "schedule": [
    {
      "taskIndex": number,
      "startTime": number (minutes from start),
      "endTime": number,
      "day": number
    }
  ],
  "totalDuration": number,
  "efficiency": number (0-100)
}`;

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();
    const parsed = parseResponse(text, { type: 'json' });

    return parsed.schedule.map((item: any) => ({
      task: tasks[item.taskIndex],
      startTime: item.startTime,
      endTime: item.endTime,
    }));
  }

  /**
   * Learn from task patterns
   */
  private learnPattern(task: ElaboratedTask): void {
    const key = `${task.category}:${task.priority}`;
    
    if (this.patterns.has(key)) {
      const pattern = this.patterns.get(key)!;
      pattern.frequency++;
      pattern.averageDuration = 
        (pattern.averageDuration * (pattern.frequency - 1) + task.estimatedDuration) / 
        pattern.frequency;
    } else {
      this.patterns.set(key, {
        pattern: key,
        frequency: 1,
        averageDuration: task.estimatedDuration,
        successRate: 100,
        commonIssues: [],
      });
    }
  }

  /**
   * Get historical estimates for similar tasks
   */
  private getHistoricalEstimates(task: string): any {
    const similar = this.findSimilarTasks(task, 0.6);
    
    if (similar.length === 0) {
      return null;
    }

    const durations = similar.map(s => s.duration);
    return {
      average: durations.reduce((a, b) => a + b, 0) / durations.length,
      min: Math.min(...durations),
      max: Math.max(...durations),
      samples: similar.length,
    };
  }

  /**
   * Calculate similarity between two task descriptions
   */
  private calculateSimilarity(task1: string, task2: string): number {
    // Simple word-based similarity (could be improved with embeddings)
    const words1 = new Set(task1.toLowerCase().split(/\s+/));
    const words2 = new Set(task2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(w => words2.has(w)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  /**
   * Determine skill level from skills array
   */
  private determineSkillLevel(skills?: string[]): string {
    if (!skills || skills.length === 0) {
      return 'beginner';
    }

    const advancedKeywords = ['expert', 'senior', 'advanced', 'lead'];
    const intermediateKeywords = ['intermediate', 'mid', 'proficient'];

    const hasAdvanced = skills.some(skill => 
      advancedKeywords.some(keyword => skill.toLowerCase().includes(keyword))
    );

    if (hasAdvanced) return 'advanced';

    const hasIntermediate = skills.some(skill =>
      intermediateKeywords.some(keyword => skill.toLowerCase().includes(keyword))
    );

    if (hasIntermediate) return 'intermediate';

    return 'beginner';
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Update context
   */
  updateContext(context: Partial<TaskContext>): void {
    this.context = { ...this.context, ...context };
  }

  /**
   * Get learned patterns
   */
  getPatterns(): TaskPattern[] {
    return Array.from(this.patterns.values());
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let analyzerInstance: TaskAnalyzer | null = null;

export function getTaskAnalyzer(context?: TaskContext): TaskAnalyzer {
  if (!analyzerInstance) {
    analyzerInstance = new TaskAnalyzer(context);
  } else if (context) {
    analyzerInstance.updateContext(context);
  }
  return analyzerInstance;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Quick task analysis without full elaboration
 */
export async function quickAnalyze(task: string): Promise<{
  title: string;
  priority: string;
  duration: number;
  complexity: string;
}> {
  const analyzer = getTaskAnalyzer();
  const result = await analyzer.analyzeTask(task, {
    includeSubtasks: false,
    generateSuggestions: false,
  });

  return {
    title: result.elaboratedTask.title,
    priority: result.elaboratedTask.priority,
    duration: result.elaboratedTask.estimatedDuration,
    complexity: result.interpretation.complexity,
  };
}

/**
 * Generate a task template from description
 */
export async function generateTaskTemplate(
  description: string,
  category: string
): Promise<{
  template: ElaboratedTask;
  variables: string[];
  example: string;
}> {
  const analyzer = getTaskAnalyzer();
  const result = await analyzer.analyzeTask(description);

  // Extract variables from the task
  const variables = result.elaboratedTask.description
    .match(/\{\{(\w+)\}\}/g)
    ?.map(v => v.replace(/[{}]/g, '')) || [];

  return {
    template: result.elaboratedTask,
    variables,
    example: result.elaboratedTask.description,
  };
}