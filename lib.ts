import chalk from 'chalk';
import { LRUCache } from 'lru-cache';

// Helper interfaces for validation and analysis
export interface Contradiction {
  thought1: number;
  thought2: number;
  description: string;
}

export interface MissingConnection {
  connection: string;
  reason: string;
  suggestedInvestigation: string;
}

export interface InvestigationSuggestion {
  topic: string;
  reason: string;
  suggestedQuestions: string[];
}

export interface ValidationCheckpoint {
  summary: string;
  requiredChecks: string[];
  completenessScore: number;
  suggestedFinalThought?: string;
}

export interface AnalysisSummary {
  totalThoughts: number;
  revisions: number;
  branches: number;
  assumptionsIdentified: number;
  problemsFound: number;
  connectionsMade: number;
}

export interface ThoughtQuality {
  qualityScore: number;
  coherenceScore: number;
  depthScore: number;
  feedback: string;
  semanticCoherenceScore?: number; // Optional semantic coherence score (0-100)
}

export interface VerificationPlan {
  needsVerification: boolean;
  verificationSteps: string[];
  confidenceScore: number;
}

/**
 * Goal tracking for measuring progress toward the original objective
 */
export interface GoalTracking {
  originalGoal: string;           // Extracted from first thought
  currentProgress: number;        // 0-1 scale (0% to 100%)
  missingSteps: string[];         // What's still needed to reach the goal
  goalAlignment: number;          // How aligned is current thought with goal (0-1)
  estimatedThoughtsRemaining: number; // Estimated thoughts to completion
}

/**
 * Thought flow analysis for logical progression
 */
export interface ThoughtFlow {
  isLogicalProgression: boolean;  // Are thoughts following a logical order?
  flowScore: number;              // 0-100 score for thought flow quality
  jumpedTopics: boolean;          // Did the thought jump to unrelated topic?
  suggestedNextFocus: string;     // What should the next thought focus on
  thinkingPhase: 'understanding' | 'analysis' | 'solution' | 'verification' | 'conclusion';
}

/**
 * Enforcement level for thought quality control
 * - soft: Only provides warnings and suggestions (default, backward compatible)
 * - medium: Rejects thoughts with qualityScore < 50, suggests retry
 * - strict: Rejects thoughts with qualityScore < 60, requires retry
 */
export type EnforcementLevel = 'soft' | 'medium' | 'strict';

/**
 * Result of enforcement check on a thought
 */
export interface EnforcementResult {
  accepted: boolean;              // Whether the thought passed quality check
  qualityThreshold: number;       // The threshold used (0, 50, or 60)
  reason?: string;                // Why it was rejected (if rejected)
  requiredActions?: string[];     // What needs to be done to improve
  retryCount: number;             // Current retry count for this thought
  maxRetries: number;             // Maximum allowed retries (2)
}

/**
 * Depth enforcement for shallow thoughts
 * Forces deeper analysis when depthScore is low
 */
export interface DepthEnforcement {
  isDeepEnough: boolean;          // Whether thought meets depth requirements
  depthThreshold: number;         // Threshold used (60)
  currentDepth: number;           // Current depth score
  forcedQuestions: string[];      // Questions to force deeper thinking
}

/**
 * Critical challenge for solution/conclusion phases
 * Forces counter-argument thinking
 */
export interface CriticalChallenge {
  challengeRequired: boolean;     // Whether challenge is needed (based on phase)
  currentPhase: string;           // Current thinking phase
  counterArguments: string[];     // Counter-arguments to consider
  alternativeViews: string[];     // Alternative perspectives to explore
}

export interface ThoughtData {
  thought: string;
  thoughtNumber: number;
  totalThoughts: number;
  isRevision?: boolean;
  revisesThought?: number;
  branchFromThought?: number;
  branchId?: string;
  needsMoreThoughts?: boolean;
  nextThoughtNeeded: boolean;
  // Optional but encouraged fields for deeper thinking
  assumptions?: string[];        // "I'm assuming X"
  connections?: string[];        // "This connects to Y because Z"
  potentialProblems?: string[];  // "X could break if Y changes"
  verificationSteps?: string[];  // "To verify this, I should check A, B, C"
}

/**
 * Options to configure ProblemDetector behavior
 */
export interface ProblemDetectorOptions {
  minUserProblemLength?: number;
  genericUserProblemWords?: string[];
  duplicateProblemSimilarity?: number;
}

/**
 * Response interface for processThought method
 * All fields except the base ones are optional
 */
export interface ProcessThoughtResponse {
  thoughtNumber: number;
  totalThoughts: number;
  nextThoughtNeeded: boolean;
  branches: string[];
  thoughtHistoryLength: number;
  contextualQuestions?: string[];
  missingConnections?: MissingConnection[];
  investigationSuggestions?: InvestigationSuggestion[];
  potentialContradictions?: Contradiction[];
  thoughtQuality?: ThoughtQuality;
  semanticConnections?: Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    relationship: string;
  }>;
  semanticContradictions?: Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    confidence: number;
    reason: string;
  }>;
  strategicAdvice?: string[];
  userProvidedProblems?: string[];
  suggestedProblems?: string[];
  verificationPlan?: VerificationPlan;
  validationCheckpoint?: ValidationCheckpoint;
  analysisSummary?: AnalysisSummary;
  warnings?: string[]; // Warnings for limit exceeded, silent failures, etc.
  goalTracking?: GoalTracking;     // Progress toward original goal
  thoughtFlow?: ThoughtFlow;       // Logical flow analysis
  // Enforcement features for deeper thinking
  enforcement?: EnforcementResult; // Result of quality enforcement check
  depthEnforcement?: DepthEnforcement; // Depth requirements and forced questions
  criticalChallenge?: CriticalChallenge; // Counter-arguments for solution/conclusion phases
}

/**
 * @internal
 * Result of input validation for processThought
 */
interface ValidationResult {
  isValid: boolean;
  errorResponse?: {
    content: Array<{ type: "text"; text: string }>;
    isError: true;
  };
}

/**
 * @internal
 * Result of analysis generation for processThought
 * Contains all analysis data needed to build the response
 */
interface AnalysisResult {
  keywords: string[];
  topics: string[];
  contextualQuestions: string[];
  missingConnections: MissingConnection[];
  investigationSuggestions: InvestigationSuggestion[];
  potentialContradictions: Contradiction[];
  semanticConnections: Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    relationship: string;
  }>;
  semanticContradictions: Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    confidence: number;
    reason: string;
  }>;
  thoughtQuality: ThoughtQuality;
  strategicAdvice: string[];
  verificationPlan: VerificationPlan;
  suggestedProblems: string[];
  goalTracking: GoalTracking;
  thoughtFlow: ThoughtFlow;
  // Enforcement features
  enforcement: EnforcementResult;
  depthEnforcement: DepthEnforcement;
  criticalChallenge: CriticalChallenge;
}

/**
 * @internal
 * Similarity thresholds for semantic analysis
 * Used throughout the codebase to determine relationship strength between thoughts
 */
const SIMILARITY_THRESHOLDS = {
  VERY_LOW: 0.3,      // similarity < 0.3 - Very different topics
  ASPECT_DETECTION: 0.5, // similarity >= 0.5 - For aspect detection (multilingual support)
  LOW: 0.6,           // similarity >= 0.6 - Somewhat related
  MEDIUM: 0.7,        // similarity >= 0.7 - Related
  HIGH: 0.8,          // similarity >= 0.8 - Similar
  VERY_HIGH: 0.85,    // similarity >= 0.85 - Very similar
  EXTREME: 0.9,       // similarity >= 0.9 - Extremely similar
} as const;

/**
 * @internal
 * Utility class for consistent error handling throughout the codebase
 */
class ErrorHandler {
  /**
   * Safely extracts error message from unknown error
   */
  static getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  /**
   * Logs warning with error message
   */
  static logWarning(message: string, error: unknown): void {
    console.warn(message, ErrorHandler.getErrorMessage(error));
  }

  /**
   * Creates error response for processThought
   */
  static createErrorResponse(error: unknown): {
    content: Array<{ type: "text"; text: string }>;
    isError: true;
  } {
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: ErrorHandler.getErrorMessage(error),
          status: 'failed'
        }, null, 2)
      }],
      isError: true
    };
  }
}

/**
 * @internal
 * Utility class for keyword detection throughout the codebase
 */
class KeywordDetector {
  private static readonly FUNCTION_KEYWORDS = ['function', 'method', 'func', 'fn'] as const;
  private static readonly BUG_KEYWORDS = ['bug', 'error', 'issue', 'problem', 'fault'] as const;
  private static readonly VALIDATION_KEYWORDS = ['validate', 'validation', 'check', 'verify'] as const;
  private static readonly DEPENDENCY_KEYWORDS = ['dependency', 'depend', 'import', 'require'] as const;
  private static readonly ASSUMPTION_KEYWORDS = ['assume', 'assuming', 'suppose', 'presume', 'hypothesize'] as const;

  /**
   * Checks if text contains function-related keywords
   */
  static hasFunctionKeywords(text: string): boolean {
    const lower = text.toLowerCase();
    return this.FUNCTION_KEYWORDS.some(keyword => lower.includes(keyword));
  }

  /**
   * Checks if text contains bug-related keywords
   */
  static hasBugKeywords(text: string): boolean {
    const lower = text.toLowerCase();
    return this.BUG_KEYWORDS.some(keyword => lower.includes(keyword));
  }

  /**
   * Checks if text contains validation keywords
   */
  static hasValidationKeywords(text: string): boolean {
    const lower = text.toLowerCase();
    return this.VALIDATION_KEYWORDS.some(keyword => lower.includes(keyword));
  }

  /**
   * Checks if text contains dependency keywords
   */
  static hasDependencyKeywords(text: string): boolean {
    const lower = text.toLowerCase();
    return this.DEPENDENCY_KEYWORDS.some(keyword => lower.includes(keyword));
  }

  /**
   * Checks if text contains assumption keywords
   */
  static hasAssumptionKeywords(text: string): boolean {
    const lower = text.toLowerCase();
    return this.ASSUMPTION_KEYWORDS.some(keyword => lower.includes(keyword));
  }

  /**
   * Checks if a thought has assumptions (either structured field or text-based)
   * Consistent method for assumption detection across the codebase
   */
  static hasAssumptions(thought: ThoughtData): boolean {
    // Check structured field first
    if (thought.assumptions && thought.assumptions.length > 0) {
      return true;
    }
    // Then check text content
    return this.hasAssumptionKeywords(thought.thought);
  }

  /**
   * Gets all matching keywords from text
   */
  static extractKeywords(text: string, keywordLists: readonly string[][]): string[] {
    const lower = text.toLowerCase();
    const found: string[] = [];
    
    for (const keywordList of keywordLists) {
      for (const keyword of keywordList) {
        if (lower.includes(keyword) && !found.includes(keyword)) {
          found.push(keyword);
        }
      }
    }
    
    return found;
  }
}

/**
 * @internal
 * Analyzes thought content to extract keywords and topics
 */
export class ThoughtAnalyzer {
  /**
   * Extracts keywords from thought text
   */
  extractKeywords(thought: string): string[] {
    const keywords: string[] = [];
    const lowerThought = thought.toLowerCase();

    // Programming-related keywords
    const programmingKeywords = [
      'function', 'method', 'class', 'variable', 'constant', 'array', 'object',
      'bug', 'error', 'exception', 'crash', 'fix', 'debug', 'test',
      'input', 'output', 'parameter', 'argument', 'return', 'dependency',
      'validation', 'edge case', 'null', 'undefined', 'empty', 'negative',
      'performance', 'memory', 'algorithm', 'data structure', 'api', 'endpoint'
    ];

    for (const keyword of programmingKeywords) {
      if (lowerThought.includes(keyword)) {
        keywords.push(keyword);
      }
    }

    return keywords;
  }

  /**
   * Detects topics from thought content
   */
  detectTopics(thought: string): string[] {
    const topics: string[] = [];
    const lowerThought = thought.toLowerCase();

    if (KeywordDetector.hasFunctionKeywords(thought)) {
      topics.push('function_analysis');
    }
    if (lowerThought.includes('bug') || lowerThought.includes('error') || lowerThought.includes('problem')) {
      topics.push('bug_analysis');
    }
    if (lowerThought.includes('dependency') || lowerThought.includes('import') || lowerThought.includes('require')) {
      topics.push('dependency_analysis');
    }
    if (lowerThought.includes('validation') || lowerThought.includes('check') || lowerThought.includes('verify')) {
      topics.push('validation_analysis');
    }
    if (lowerThought.includes('edge case') || lowerThought.includes('corner case')) {
      topics.push('edge_case_analysis');
    }

    return topics;
  }
}

/**
 * @internal
 * Generates context-aware questions based on thought content
 */
export class QuestionGenerator {
  private semanticAnalyzer?: SemanticAnalyzer;
  
  // Performance optimization: Limit questions to prevent response bloat
  private static readonly MAX_QUESTIONS = 5;
  
  // Phase 3.1: Standardized recent thoughts limits
  private static readonly PATTERN_DETECTION_LIMIT = 15; // For 3+ thought pattern detection
  private static readonly STAGNATION_CHECK_LIMIT = 5; // For stagnation detection

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  /**
   * Generates contextual questions based on keywords and topics
   * Now enhanced with semantic analysis
   */
  async generateContextualQuestions(
    keywords: string[], 
    topics: string[], 
    thought: string, 
    history: ThoughtData[],
    potentialProblems?: string[],
    assumptions?: string[],
    historyAssumptions?: Array<{ assumption: string; thoughtNumber: number }>,
    historyProblems?: Array<{ problem: string; thoughtNumber: number }>
  ): Promise<string[]> {
    const questions: string[] = [];
    const lowerThought = thought.toLowerCase();

    // Semantic concept detection (similar to ConnectionAnalyzer)
    // This enhances keyword-based detection with semantic similarity
    // NEW: NLP validation when keyword found, NLP fallback when keyword not found
    let detectedConcepts = new Set<string>();
    const keywordDetectedFlags = new Map<string, boolean>();
    
    // First, check keyword-based detection (fast path)
    if (keywords.some(k => KeywordDetector.hasFunctionKeywords(k))) {
      detectedConcepts.add('function');
      keywordDetectedFlags.set('function', true);
    }
    if (keywords.includes('bug') || keywords.includes('error')) {
      detectedConcepts.add('bug');
      keywordDetectedFlags.set('bug', true);
    }
    if (keywords.includes('validation') || lowerThought.includes('validate')) {
      detectedConcepts.add('validation');
      keywordDetectedFlags.set('validation', true);
    }
    if (keywords.includes('dependency')) {
      detectedConcepts.add('dependency');
      keywordDetectedFlags.set('dependency', true);
    }
    // Assumption detection: check both text keywords and structured field
    if (lowerThought.includes('assume') || lowerThought.includes('assuming') || 
        lowerThought.includes('suppose') || lowerThought.includes('presume') || 
        (assumptions && assumptions.length > 0)) {
      detectedConcepts.add('assumption');
      keywordDetectedFlags.set('assumption', true);
    }
    // Problem detection: check both text keywords and structured field
    if (keywords.includes('problem') || lowerThought.includes('could break') || 
        lowerThought.includes('might break') || lowerThought.includes('issue') ||
        (potentialProblems && potentialProblems.length > 0)) {
      detectedConcepts.add('problem');
      keywordDetectedFlags.set('problem', true);
    }

    // Semantic enhancement: NLP validation (if keyword found) or NLP fallback (if keyword not found)
    // Only run if semantic analyzer is enabled
    if (this.semanticAnalyzer?.isEnabled()) {
      try {
        // Phase 2.3: Batch processing optimization - collect all validation checks
        const validationPromises: Array<Promise<{concept: string, similarity: number | null}>> = [];
        const validationConcepts: string[] = [];
        
        // Function concept: validation or fallback
        if (keywordDetectedFlags.get('function')) {
          validationPromises.push(
            this.semanticAnalyzer.calculateSimilarity(
              thought,
              'I need to analyze function'
            ).then(sim => ({ concept: 'function', similarity: sim }))
            .catch(() => ({ concept: 'function', similarity: null }))
          );
          validationConcepts.push('function');
        }
        
        // NLP Fallback: Detect function concept if keyword not found or validation failed
        if (!detectedConcepts.has('function')) {
          const functionConcepts = [
            'function', 'method', 'procedure', 'routine', 'handler', 
            'processor', 'validator', 'authenticator', 'controller'
          ];
          
          // Batch process all concept similarity checks in parallel
          const conceptSimilarityPromises = functionConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `I need to analyze ${concept}`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const conceptResults = await Promise.allSettled(conceptSimilarityPromises);
          
          for (const result of conceptResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('function');
                break; // Found one, no need to check others
              }
            }
          }
        }

        // Bug concept: validation or fallback
        if (keywordDetectedFlags.get('bug')) {
          // NLP Validation: Check if keyword detection is correct
          try {
            const validationSimilarity = await this.semanticAnalyzer.calculateSimilarity(
              thought,
              'I found a bug'
            );
            
            if (validationSimilarity !== null && validationSimilarity < SIMILARITY_THRESHOLDS.LOW) {
              // Keyword false positive: similarity too low, remove and re-check with NLP
              detectedConcepts.delete('bug');
              keywordDetectedFlags.set('bug', false);
            }
          } catch (validationError) {
            // Validation failed, trust keyword (fallback to keyword-based)
            ErrorHandler.logWarning('NLP validation for bug concept failed:', validationError);
          }
        }
        
        // NLP Fallback: Detect bug concept if keyword not found or validation failed
        if (!detectedConcepts.has('bug')) {
          const bugConcepts = ['bug', 'error', 'exception', 'failure', 'issue', 'problem'];
          const bugSimilarityPromises = bugConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `I found a ${concept}`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const bugResults = await Promise.allSettled(bugSimilarityPromises);
          for (const result of bugResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('bug');
                break;
              }
            }
          }
        }

        // Validation concept: validation or fallback
        if (keywordDetectedFlags.get('validation')) {
          // NLP Validation: Check if keyword detection is correct
          try {
            const validationSimilarity = await this.semanticAnalyzer.calculateSimilarity(
              thought,
              'I need to validate inputs'
            );
            
            if (validationSimilarity !== null && validationSimilarity < SIMILARITY_THRESHOLDS.LOW) {
              // Keyword false positive: similarity too low, remove and re-check with NLP
              detectedConcepts.delete('validation');
              keywordDetectedFlags.set('validation', false);
            }
          } catch (validationError) {
            // Validation failed, trust keyword (fallback to keyword-based)
            ErrorHandler.logWarning('NLP validation for validation concept failed:', validationError);
          }
        }
        
        // NLP Fallback: Detect validation concept if keyword not found or validation failed
        if (!detectedConcepts.has('validation')) {
          const validationConcepts = ['validation', 'check', 'verify', 'validate', 'sanitize'];
          const validationSimilarityPromises = validationConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `I need to ${concept} inputs`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const validationResults = await Promise.allSettled(validationSimilarityPromises);
          for (const result of validationResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('validation');
                break;
              }
            }
          }
        }

        // Dependency concept: validation or fallback
        if (keywordDetectedFlags.get('dependency')) {
          // NLP Validation: Check if keyword detection is correct
          try {
            const validationSimilarity = await this.semanticAnalyzer.calculateSimilarity(
              thought,
              'This depends on other modules'
            );
            
            if (validationSimilarity !== null && validationSimilarity < SIMILARITY_THRESHOLDS.LOW) {
              // Keyword false positive: similarity too low, remove and re-check with NLP
              detectedConcepts.delete('dependency');
              keywordDetectedFlags.set('dependency', false);
            }
          } catch (validationError) {
            // Validation failed, trust keyword (fallback to keyword-based)
            ErrorHandler.logWarning('NLP validation for dependency concept failed:', validationError);
          }
        }
        
        // NLP Fallback: Detect dependency concept if keyword not found or validation failed
        if (!detectedConcepts.has('dependency')) {
          const dependencyConcepts = ['dependency', 'import', 'require', 'depends on', 'uses'];
          const dependencySimilarityPromises = dependencyConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `This ${concept} other modules`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const dependencyResults = await Promise.allSettled(dependencySimilarityPromises);
          for (const result of dependencyResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('dependency');
                break;
              }
            }
          }
        }

        // Assumption concept: validation or fallback
        if (keywordDetectedFlags.get('assumption')) {
          // NLP Validation: Check if keyword detection is correct
          try {
            const validationSimilarity = await this.semanticAnalyzer.calculateSimilarity(
              thought,
              'I assume this will work'
            );
            
            if (validationSimilarity !== null && validationSimilarity < SIMILARITY_THRESHOLDS.LOW) {
              // Keyword false positive: similarity too low, remove and re-check with NLP
              detectedConcepts.delete('assumption');
              keywordDetectedFlags.set('assumption', false);
            }
          } catch (validationError) {
            // Validation failed, trust keyword (fallback to keyword-based)
            ErrorHandler.logWarning('NLP validation for assumption concept failed:', validationError);
          }
        }
        
        // NLP Fallback: Detect assumption concept if keyword not found or validation failed
        if (!detectedConcepts.has('assumption')) {
          const assumptionConcepts = ['assume', 'presume', 'hypothesize', 'postulate', 'suppose', 'take for granted'];
          const assumptionSimilarityPromises = assumptionConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `I ${concept} this will work`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const assumptionResults = await Promise.allSettled(assumptionSimilarityPromises);
          for (const result of assumptionResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('assumption');
                break;
              }
            }
          }
        }

        // Problem concept: validation or fallback
        if (keywordDetectedFlags.get('problem')) {
          // NLP Validation: Check if keyword detection is correct
          try {
            const validationSimilarity = await this.semanticAnalyzer.calculateSimilarity(
              thought,
              'There could be a problem with this approach'
            );
            
            if (validationSimilarity !== null && validationSimilarity < SIMILARITY_THRESHOLDS.LOW) {
              // Keyword false positive: similarity too low, remove and re-check with NLP
              detectedConcepts.delete('problem');
              keywordDetectedFlags.set('problem', false);
            }
          } catch (validationError) {
            // Validation failed, trust keyword (fallback to keyword-based)
            ErrorHandler.logWarning('NLP validation for problem concept failed:', validationError);
          }
        }
        
        // NLP Fallback: Detect problem concept if keyword not found or validation failed
        if (!detectedConcepts.has('problem')) {
          const problemConcepts = ['problem', 'issue', 'risk', 'concern', 'could break', 'might break', 'vulnerability'];
          const problemSimilarityPromises = problemConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought,
              `There could be a ${concept} with this approach`
            ).then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
          );
          
          const problemResults = await Promise.allSettled(problemSimilarityPromises);
          for (const result of problemResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                detectedConcepts.add('problem');
                break;
              }
            }
          }
        }
      } catch (error) {
        // Silent fail, continue with keyword-based questions only
        ErrorHandler.logWarning('Semantic concept detection failed:', error);
      }
    }

    // Generate questions based on detected concepts
    // Early exit optimization: Stop adding questions when limit reached
    // Function-related questions
    if (detectedConcepts.has('function') && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("What are the inputs and outputs of this function?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What edge cases should be considered?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What dependencies does this function have?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What error handling mechanisms exist?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What could break if this function receives unexpected input?");
    }

    // Bug-related questions
    if (detectedConcepts.has('bug') && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("What could cause this bug?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("Where else might this bug occur?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What's the root cause?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What are the symptoms of this bug?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("How can this bug be reproduced?");
    }

    // Validation-related questions
    if (detectedConcepts.has('validation') && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("What inputs need validation?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What validation rules are missing?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What happens with invalid inputs?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("Are there edge cases not covered by validation?");
    }

    // Dependency-related questions
    if (detectedConcepts.has('dependency') && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("What other functions/modules depend on this?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What does this function depend on?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What happens if a dependency changes?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("Are there circular dependencies?");
    }

    // Assumption-related questions (using detected concept or fallback to keyword/field check)
    if ((detectedConcepts.has('assumption') || 
        lowerThought.includes('assume') || lowerThought.includes('assuming') || 
        (assumptions && assumptions.length > 0)) && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("Have you verified all assumptions?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What if your assumptions are wrong?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What evidence supports these assumptions?");
    }

    // Problem-related questions (using detected concept or fallback to keyword/field check)
    if ((detectedConcepts.has('problem') || 
        keywords.includes('problem') || lowerThought.includes('could break') || 
        (potentialProblems && potentialProblems.length > 0)) && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      questions.push("You mentioned potential problems - have you verified these actually cause issues?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("What are the consequences of these problems?");
      if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
      questions.push("How can these problems be prevented?");
    }

    // History assumptions tracking: Check if previous assumptions were verified
    if (historyAssumptions && historyAssumptions.length > 0 && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      // Limit to first 2 most relevant assumptions to avoid too many questions
      const relevantAssumptions = historyAssumptions.slice(0, 2);
      for (const item of relevantAssumptions) {
        if (questions.length >= QuestionGenerator.MAX_QUESTIONS) break;
        questions.push(`Have you verified the assumption from thought ${item.thoughtNumber}: "${item.assumption}"?`);
        if (questions.length >= QuestionGenerator.MAX_QUESTIONS) break;
      }
    }

    // History problems tracking: Check if previous problems were addressed
    if (historyProblems && historyProblems.length > 0 && questions.length < QuestionGenerator.MAX_QUESTIONS) {
      // Limit to first 2 most relevant problems to avoid too many questions
      const relevantProblems = historyProblems.slice(0, 2);
      for (const item of relevantProblems) {
        if (questions.length >= QuestionGenerator.MAX_QUESTIONS) break;
        questions.push(`Did you address the problem from thought ${item.thoughtNumber}: "${item.problem}"?`);
        if (questions.length >= QuestionGenerator.MAX_QUESTIONS) break;
      }
    }

    // Semantic enhancement: Analyze thought coherence and contradictions
    if (this.semanticAnalyzer?.isEnabled() && history.length > 0) {
      try {
        const lastThought = history[history.length - 1];
        
        // Check semantic similarity with previous thought
        const similarity = await this.semanticAnalyzer.calculateSimilarity(
          lastThought.thought,
          thought
        );
        
        if (similarity !== null) {
          // Low similarity → topic might have changed
          if (similarity < SIMILARITY_THRESHOLDS.VERY_LOW && questions.length < QuestionGenerator.MAX_QUESTIONS) {
            questions.push("This seems like a different topic. How does this relate to your previous thoughts?");
            if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
          } 
          // Very high similarity → might be repetitive
          else if (similarity > SIMILARITY_THRESHOLDS.HIGH && questions.length < QuestionGenerator.MAX_QUESTIONS) {
            questions.push("This seems very similar to your previous thought. Are you adding new information or exploring a different angle?");
            if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
          }
        }
        
        // Phase 1.3: 3+ thought pattern detection (limited scope)
        // Detect if current thought is similar to 2+ previous thoughts (repetitive pattern)
        if (history.length >= 3 && questions.length < QuestionGenerator.MAX_QUESTIONS) {
          try {
            // Phase 3.1: Use standardized limit
            const recentThoughts = history.length > QuestionGenerator.PATTERN_DETECTION_LIMIT
              ? history.slice(-QuestionGenerator.PATTERN_DETECTION_LIMIT)
              : history;
            
            // Skip last thought (already compared above)
            const thoughtsToCompare = recentThoughts.slice(0, -1);
            
            // Check if current thought is similar to 2+ previous thoughts
            const similarityPromises = thoughtsToCompare.map(prevThought =>
              this.semanticAnalyzer!.calculateSimilarity(
                prevThought.thought,
                thought
              ).then(sim => ({ thoughtNumber: prevThought.thoughtNumber, similarity: sim }))
              .catch(() => ({ thoughtNumber: prevThought.thoughtNumber, similarity: null }))
            );
            
            const results = await Promise.allSettled(similarityPromises);
            const similarThoughts = results
              .filter(r => r.status === 'fulfilled')
              .map(r => (r as PromiseFulfilledResult<{thoughtNumber: number, similarity: number | null}>).value)
              .filter(r => r.similarity !== null && r.similarity > SIMILARITY_THRESHOLDS.HIGH);
            
            // If 2+ previous thoughts are similar → repetitive pattern detected
            if (similarThoughts.length >= 2) {
              const thoughtNumbers = similarThoughts.map(st => st.thoughtNumber).sort((a, b) => a - b);
              questions.push(`You've mentioned similar concepts in thoughts ${thoughtNumbers.join(', ')} and now. Consider exploring a different angle or consolidating these ideas.`);
              if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
            }
          } catch (patternError) {
            // Silent fail, continue without pattern detection
            ErrorHandler.logWarning('Pattern detection failed:', patternError);
          }
        }
        
        // Phase 2.1: Stagnation detection (simple version)
        // Detect if last N thoughts show no progress (increasing similarity trend)
        if (history.length >= 5 && questions.length < QuestionGenerator.MAX_QUESTIONS) {
          try {
            // Phase 3.1: Use standardized limit
            const lastNThoughts = history.slice(-QuestionGenerator.STAGNATION_CHECK_LIMIT);
            
            // Calculate similarity trend between consecutive thoughts
            const similarityTrend: number[] = [];
            const similarityPromises: Array<Promise<number | null>> = [];
            
            for (let i = 0; i < lastNThoughts.length - 1; i++) {
              similarityPromises.push(
                this.semanticAnalyzer!.calculateSimilarity(
                  lastNThoughts[i].thought,
                  lastNThoughts[i + 1].thought
                )
              );
            }
            
            const trendResults = await Promise.allSettled(similarityPromises);
            for (const result of trendResults) {
              if (result.status === 'fulfilled' && result.value !== null) {
                similarityTrend.push(result.value);
              }
            }
            
            // If all similarities > 0.85 and increasing → stagnation detected
            if (similarityTrend.length >= 4 && 
                similarityTrend.every(s => s > SIMILARITY_THRESHOLDS.HIGH) &&
                similarityTrend[similarityTrend.length - 1] > similarityTrend[0]) {
              questions.push("Your recent thoughts are very similar and showing increasing similarity. Consider exploring a different approach or consolidating your ideas.");
              if (questions.length >= QuestionGenerator.MAX_QUESTIONS) return questions;
            }
          } catch (stagnationError) {
            // Silent fail, continue without stagnation detection
            ErrorHandler.logWarning('Stagnation detection failed:', stagnationError);
          }
        }
        
        // Check for semantic contradictions
        if (questions.length < QuestionGenerator.MAX_QUESTIONS) {
          const contradiction = await this.semanticAnalyzer.detectContradiction(
            lastThought.thought,
            thought
          );
          
          if (contradiction?.isContradiction && contradiction.confidence > 0.7) {
            questions.push(`You might have a contradiction with your previous thought. ${contradiction.reason} Have you considered reconciling these points?`);
          }
        }
      } catch (error) {
        // Silent fail, continue with keyword-based questions only
        ErrorHandler.logWarning('Semantic question generation failed:', error);
      }
    }

    // Return questions (already limited by early exit)
    return questions.slice(0, QuestionGenerator.MAX_QUESTIONS);
  }

  /**
   * Generates investigation questions for a specific topic
   */
  generateInvestigationQuestions(topic: string): string[] {
    const topicQuestions: Record<string, string[]> = {
      'input_validation': [
        "What inputs does this accept?",
        "What validation is needed?",
        "What happens with invalid inputs?",
        "Are there edge cases not covered?"
      ],
      'dependency_analysis': [
        "What other functions does this call?",
        "What data structures does it use?",
        "What external services does it depend on?",
        "What happens if a dependency fails?"
      ],
      'edge_case_analysis': [
        "What happens with empty/null inputs?",
        "What happens with extreme values?",
        "What happens with invalid data types?",
        "What happens in error conditions?"
      ],
      'error_handling': [
        "What errors can occur?",
        "How are errors handled?",
        "Are all error cases covered?",
        "What happens if error handling fails?"
      ]
    };

    return topicQuestions[topic] || [];
  }
}

/**
 * @internal
 * Analyzes thought history to find missing connections
 */
export class ConnectionAnalyzer {
  private semanticAnalyzer?: SemanticAnalyzer;
  
  // Performance optimization: Limit to recent thoughts for semantic analysis
  // This prevents O(n²) complexity for large histories
  private static readonly RECENT_THOUGHTS_LIMIT = 20;

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  /**
   * Checks if two thoughts have an explicit connection
   * Enhanced to check more of the thought content and include shorter keywords
   */
  private hasExplicitConnection(thought1: ThoughtData, thought2: ThoughtData): boolean {
    // Check if thought1's connections field references thought2
    // Use first 100 characters instead of 30 to catch more context
    const thought2Preview = thought2.thought.substring(0, 100).toLowerCase();
    // Include keywords with length > 2 to catch important short words like "bug", "api", "fix"
    const thought2Keywords = thought2.thought.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    
    // Check connections field
    if (thought1.connections && thought1.connections.length > 0) {
      for (const connection of thought1.connections) {
        const lowerConnection = connection.toLowerCase();
        // Check if connection text contains preview or keywords from thought2
        if (lowerConnection.includes(thought2Preview) ||
            thought2Keywords.some(keyword => lowerConnection.includes(keyword))) {
          return true;
        }
      }
    }
    
    // Check if thought1 mentions thought2's content
    const thought1Text = thought1.thought.toLowerCase();
    // Use length > 2 to match the keyword extraction above
    if (thought2Keywords.some(keyword => thought1Text.includes(keyword) && keyword.length > 2)) {
      return true;
    }
    
    return false;
  }

  /**
   * Finds missing connections in thought history
   * Now enhanced with semantic analysis
   */
  async findMissingConnections(history: ThoughtData[]): Promise<MissingConnection[]> {
    const missing: MissingConnection[] = [];
    const mentionedFunctions = new Set<string>();
    const analyzedAspects = new Map<string, Set<string>>();

    // Extract mentioned functions and what was analyzed about them
    // Enhanced with semantic aspect detection and concept-based function detection
    const functionNameClusters = new Map<string, Set<string>>(); // canonical name -> all variants
    
    for (const thought of history) {
      const lowerThought = thought.thought.toLowerCase();
      const detectedFunctions = new Set<string>();

      // Phase 2: Extract function names (regex-based + semantic concept-based)
      // Blacklist: Common words that are NOT function names
      const functionNameBlacklist = new Set([
        // Common English verbs/words
        'the', 'this', 'that', 'these', 'those', 'what', 'which', 'where', 'when', 'how', 'why',
        'validates', 'validate', 'checks', 'check', 'depends', 'depend', 'calls', 'call',
        'returns', 'return', 'takes', 'take', 'gets', 'get', 'sets', 'set', 'has', 'have',
        'uses', 'use', 'needs', 'need', 'should', 'would', 'could', 'will', 'can', 'may',
        'login', 'logout', 'user', 'data', 'input', 'output', 'error', 'result', 'value',
        'function', 'method', 'class', 'object', 'array', 'string', 'number', 'boolean',
        'true', 'false', 'null', 'undefined', 'and', 'but', 'for', 'with', 'from', 'into',
        // Common Turkish words (nouns, verbs, pronouns, conjunctions)
        'bir', 'bu', 'şu', 'var', 'yok', 'için', 'ile', 'gibi', 'kadar', 'daha',
        'olan', 'eden', 'yapan', 'veren', 'alan', 'gelen', 'giden',
        'tüm', 'her', 'bazı', 'hiç', 'çok', 'az', 'en', 'de', 'da', 've', 'veya',
        'analiz', 'sonuç', 'işlem', 'değer', 'veri', 'bilgi', 'durum', 'sistem',
        'kullanıcı', 'dosya', 'klasör', 'sayfa', 'ekran', 'form', 'liste', 'tablo',
        'ürün', 'fiyat', 'miktar', 'toplam', 'indirim', 'hesap', 'ödeme', 'sipariş',
        'ediyorum', 'yapıyorum', 'kullanıyorum', 'çağırıyorum', 'döndürüyor',
        'ediyor', 'yapıyor', 'kullanıyor', 'çağırıyor', 'topluyor', 'uygulıyor',
        // Turkish participles and suffixed forms (often mistaken for function names)
        'edilen', 'yapılan', 'kullanılan', 'çağrılan', 'döndürülen', 'oluşturulan',
        'bağlı', 'bağlantılı', 'ilgili', 'gerekli', 'önemli', 'doğru', 'yanlış',
        'mantıklı', 'mantıksal', 'önce', 'sonra', 'nasıl', 'neden', 'nerede',
        'tespit', 'tetikliyor', 'belirliyor', 'çalışıyor', 'etkiliyor',
      ]);
      
      // 1. Regex-based extraction - Multi-language support (English + Turkish)
      const basicPatterns = [
        // English: "function X", "method X"
        /(?:function|method)\s+(\w+)/gi,
        // Turkish: "X fonksiyonu", "X fonksiyonunu", "X metodu"
        /([a-zA-ZğüşöçıİĞÜŞÖÇ][a-zA-Z0-9ğüşöçıİĞÜŞÖÇ]*)\s+(?:fonksiyon|metod|metot)\w*/gi,
        // Reverse: "fonksiyon X", "metod X"
        /(?:fonksiyon|metod|metot)\w*\s+([a-zA-ZğüşöçıİĞÜŞÖÇ][a-zA-Z0-9ğüşöçıİĞÜŞÖÇ]*)/gi,
      ];
      
      for (const pattern of basicPatterns) {
        const matches = thought.thought.matchAll(pattern);
        for (const match of matches) {
          const funcName = match[1]?.toLowerCase();
          // Filter: minimum length 3, not in blacklist
          if (funcName && funcName.length > 2 && !functionNameBlacklist.has(funcName)) {
            detectedFunctions.add(funcName);
          }
        }
      }

      // 2. Semantic concept-based extraction (Phase 2 enhancement)
      // Optimized with batch processing
      if (this.semanticAnalyzer?.isEnabled()) {
        try {
          // Function concept synonyms
          const functionConcepts = [
            'function', 'method', 'procedure', 'routine', 'handler', 
            'processor', 'validator', 'authenticator', 'controller'
          ];
          
          // Collect all similarity calculation promises (batch processing)
          const conceptSimilarityPromises = functionConcepts.map(concept =>
            this.semanticAnalyzer!.calculateSimilarity(
              thought.thought,
              `I need to analyze ${concept}`
            ).then(similarity => ({ concept, similarity }))
          );
          
          // Wait for all concept similarity calculations in parallel
          const conceptResults = await Promise.allSettled(conceptSimilarityPromises);
          
          // Process results
          for (const result of conceptResults) {
            if (result.status === 'fulfilled') {
              const { similarity } = result.value;
              
              // If high similarity, try to extract function name from context
              if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
                // Try to find function-like names in the thought
                // Look for camelCase, PascalCase, or snake_case patterns
                // Multi-language support: English + Turkish function keywords
                // Using \w* suffix to match word variations (e.g., "fonksiyonunu", "fonksiyonu")
                const namePatterns = [
                  // English patterns
                  /\b([a-z][a-zA-Z0-9]*)\s+(?:function|method|handler|processor|validator)\w*/gi,
                  /\b([A-Z][a-zA-Z0-9]*)\s+(?:function|method|handler|processor|validator)\w*/g,
                  /(?:function|method|handler|processor|validator)\w*\s+([a-z][a-zA-Z0-9]*)/gi,
                  // Turkish patterns with Turkish characters (supports suffixes like -u, -unu, -ı, -ını)
                  /\b([a-zA-ZğüşöçıİĞÜŞÖÇ][a-zA-Z0-9ğüşöçıİĞÜŞÖÇ]*)\s+(?:fonksiyon|metod|metot|işleyici|işlemci|doğrulayıcı)\w*/gi,
                  /(?:fonksiyon|metod|metot|işleyici|işlemci|doğrulayıcı)\w*\s+([a-zA-ZğüşöçıİĞÜŞÖÇ][a-zA-Z0-9ğüşöçıİĞÜŞÖÇ]*)/gi,
                  // Generic patterns
                  /\b([a-z][a-zA-Z0-9]*)\s*\(/g, // functionName(
                  /\b([A-Z][a-zA-Z0-9]*)\s*\(/g, // FunctionName(
                ];
                
                for (const pattern of namePatterns) {
                  const matches = thought.thought.matchAll(pattern);
                  for (const match of matches) {
                    const funcName = match[1]?.toLowerCase();
                    // Filter: minimum length 3, not in blacklist
                    if (funcName && funcName.length > 2 && !functionNameBlacklist.has(funcName)) {
                      detectedFunctions.add(funcName);
                    }
                  }
                }
              }
            }
            // Ignore rejected promises
          }
        } catch (error) {
          // Silent fail, continue with regex-based extraction only
          ErrorHandler.logWarning('Semantic function detection failed:', error);
        }
      }

      // 3. Function name clustering (Phase 2: synonym detection)
      // Group similar function names together (e.g., "authentication" ≈ "login")
      // Optimized with batch processing
      for (const funcName of detectedFunctions) {
        let canonicalName = funcName;
        
        // Check if this function name is a synonym of an existing one
        if (this.semanticAnalyzer?.isEnabled()) {
          try {
            // Collect all similarity calculation promises (batch processing)
            const clusteringPromises: Array<Promise<{
              existingCanonical: string;
              similarity: number | null;
            }>> = [];
            
            for (const [existingCanonical] of functionNameClusters.entries()) {
              clusteringPromises.push(
                this.semanticAnalyzer.calculateSimilarity(
                  `function ${funcName}`,
                  `function ${existingCanonical}`
                ).then(similarity => ({ existingCanonical, similarity }))
              );
            }
            
            // Wait for all similarity calculations in parallel
            const clusteringResults = await Promise.allSettled(clusteringPromises);
            
            // Process results
            for (const result of clusteringResults) {
              if (result.status === 'fulfilled') {
                const { existingCanonical, similarity } = result.value;
                
                // If very similar (>0.85), they're likely the same function
                if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.VERY_HIGH) {
                  canonicalName = existingCanonical;
                  const variants = functionNameClusters.get(existingCanonical)!;
                  variants.add(funcName);
                  break;
                }
              }
              // Ignore rejected promises
            }
          } catch (error) {
            // Silent fail, use original name
          }
        }
        
        // Add to clusters
        if (!functionNameClusters.has(canonicalName)) {
          functionNameClusters.set(canonicalName, new Set([canonicalName]));
        }
        if (canonicalName !== funcName) {
          functionNameClusters.get(canonicalName)!.add(funcName);
        }
        
        // Add to mentioned functions (use canonical name)
        mentionedFunctions.add(canonicalName);

        if (!analyzedAspects.has(canonicalName)) {
          analyzedAspects.set(canonicalName, new Set());
        }

        // Keyword-based aspect detection (existing logic) - use canonicalName
        // Multi-language support: English + Turkish keywords
        if (lowerThought.includes('input') || lowerThought.includes('parameter') ||
            lowerThought.includes('girdi') || lowerThought.includes('parametre') ||
            lowerThought.includes('argüman') || lowerThought.includes('argument')) {
          analyzedAspects.get(canonicalName)!.add('inputs');
        }
        if (lowerThought.includes('dependency') || lowerThought.includes('call') ||
            /bağımlılı[kğ]/.test(lowerThought) || lowerThought.includes('çağır') ||
            lowerThought.includes('çağrı') || lowerThought.includes('kullan') ||
            lowerThought.includes('import') || lowerThought.includes('require')) {
          analyzedAspects.get(canonicalName)!.add('dependencies');
        }
        if (lowerThought.includes('validation') || lowerThought.includes('check') ||
            lowerThought.includes('doğrulama') || lowerThought.includes('kontrol') ||
            lowerThought.includes('validate') || lowerThought.includes('verify') ||
            lowerThought.includes('doğrula') || lowerThought.includes('denetle')) {
          analyzedAspects.get(canonicalName)!.add('validation');
        }
        if (lowerThought.includes('edge case') || lowerThought.includes('error') ||
            lowerThought.includes('hata') || lowerThought.includes('sınır') ||
            lowerThought.includes('exception') || lowerThought.includes('istisna') ||
            lowerThought.includes('uç durum') || lowerThought.includes('edge')) {
          analyzedAspects.get(canonicalName)!.add('edge_cases');
        }

        // Semantic aspect detection (Phase 3 enhancement) - use canonicalName
        // Optimized with batch processing
        if (this.semanticAnalyzer?.isEnabled()) {
          try {
            // Aspect concept definitions with synonyms (English + Turkish)
            const aspectConcepts = {
              'inputs': [
                'input parameters', 'function arguments', 'data input', 'parameter validation', 'accepting input',
                'girdi parametreleri', 'fonksiyon argümanları', 'veri girişi', 'parametre doğrulama'
              ],
              'dependencies': [
                'function calls', 'module dependencies', 'external dependencies', 'calling other functions', 'depends on',
                'fonksiyon çağrıları', 'modül bağımlılıkları', 'dış bağımlılıklar', 'başka fonksiyonları çağırıyor', 'bağımlı'
              ],
              'validation': [
                'input validation', 'data validation', 'checking input', 'verifying data', 'validating parameters',
                'girdi doğrulama', 'veri doğrulama', 'girdi kontrolü', 'veri kontrol', 'parametre doğrulama'
              ],
              'edge_cases': [
                'edge cases', 'error handling', 'exception handling', 'corner cases', 'boundary conditions', 'error scenarios',
                'uç durumlar', 'hata yönetimi', 'istisna yönetimi', 'sınır koşulları', 'hata senaryoları'
              ]
            };

            // Collect all aspect similarity calculation promises (batch processing)
            const aspectPromises: Array<Promise<{
              aspect: string;
              synonym: string;
              similarity: number | null;
            }>> = [];

            for (const [aspect, synonyms] of Object.entries(aspectConcepts)) {
              // Skip if already detected by keywords
              if (analyzedAspects.get(canonicalName)!.has(aspect)) {
                continue;
              }

              // Add all synonym similarity calculations to batch
              // Use just synonym (without function name) for better multilingual support
              for (const synonym of synonyms) {
                aspectPromises.push(
                  this.semanticAnalyzer.calculateSimilarity(
                    thought.thought,
                    synonym
                  ).then(similarity => ({ aspect, synonym, similarity }))
                );
              }
            }

            // Wait for all aspect similarity calculations in parallel
            const aspectResults = await Promise.allSettled(aspectPromises);

            // Process results - find max similarity for each aspect
            const aspectMaxSimilarity = new Map<string, number>();
            for (const result of aspectResults) {
              if (result.status === 'fulfilled') {
                const { aspect, similarity } = result.value;
                if (similarity !== null) {
                  const currentMax = aspectMaxSimilarity.get(aspect) || 0;
                  if (similarity > currentMax) {
                    aspectMaxSimilarity.set(aspect, similarity);
                  }
                }
              }
              // Ignore rejected promises
            }

            // Mark aspects as detected if similarity is high enough
            // Use lower threshold for multilingual support
            for (const [aspect, maxSimilarity] of aspectMaxSimilarity.entries()) {
              if (maxSimilarity > SIMILARITY_THRESHOLDS.ASPECT_DETECTION) {
                analyzedAspects.get(canonicalName)!.add(aspect);
              }
            }
          } catch (error) {
            // Silent fail, continue with keyword-based detection only
            ErrorHandler.logWarning('Semantic aspect detection failed:', error);
          }
        }
      }
    }

    // Check for missing aspects (existing keyword-based logic)
    for (const [funcName, aspects] of analyzedAspects.entries()) {
      if (!aspects.has('dependencies')) {
        missing.push({
          connection: 'dependencies',
          reason: `You mentioned '${funcName}' but haven't analyzed its dependencies`,
          suggestedInvestigation: `Analyze what other functions/modules ${funcName} depends on`
        });
      }
      if (!aspects.has('validation') && !aspects.has('edge_cases')) {
        missing.push({
          connection: 'input validation',
          reason: `You mentioned '${funcName}' but haven't analyzed input validation`,
          suggestedInvestigation: `Analyze what input validation ${funcName} needs`
        });
      }
    }

    // Semantic enhancement: Find missing semantic relationships between thoughts
    // Optimized with batch processing for better performance
    if (this.semanticAnalyzer?.isEnabled() && history.length > 1) {
      try {
        // Check thought pairs for semantic similarity
        // Limit to recent thoughts for performance (explicit limit)
        const recentThoughts = history.length > ConnectionAnalyzer.RECENT_THOUGHTS_LIMIT
          ? history.slice(-ConnectionAnalyzer.RECENT_THOUGHTS_LIMIT)
          : history;
        const checkedPairs = new Set<string>(); // Avoid duplicate checks
        
        // Collect all similarity calculation promises (batch processing)
        const similarityPromises: Array<Promise<{
          i: number;
          j: number;
          similarity: number | null;
        }>> = [];
        
        for (let i = 0; i < recentThoughts.length; i++) {
          for (let j = i + 1; j < recentThoughts.length; j++) {
            const thought1 = recentThoughts[i];
            const thought2 = recentThoughts[j];
            
            // Skip if already checked (avoid duplicates)
            const pairKey = `${Math.min(thought1.thoughtNumber, thought2.thoughtNumber)}-${Math.max(thought1.thoughtNumber, thought2.thoughtNumber)}`;
            if (checkedPairs.has(pairKey)) continue;
            checkedPairs.add(pairKey);
            
            // Add to batch
            similarityPromises.push(
              this.semanticAnalyzer.calculateSimilarity(
                thought1.thought,
                thought2.thought
              ).then(similarity => ({ i, j, similarity }))
            );
          }
        }
        
        // Wait for all similarity calculations in parallel
        const results = await Promise.allSettled(similarityPromises);
        
        // Process results
        for (const result of results) {
          if (result.status === 'fulfilled') {
            const { i, j, similarity } = result.value;
            
            // Early exit check
            if (missing.length >= 3) {
              break;
            }
            
            // High similarity but no explicit connection → missing connection
            if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.MEDIUM) {
              const thought1 = recentThoughts[i];
              const thought2 = recentThoughts[j];
              
              const hasConnection = this.hasExplicitConnection(thought1, thought2) ||
                                   this.hasExplicitConnection(thought2, thought1);

              if (!hasConnection) {
                // Determine relationship type
                let relationshipType = 'related';
                if (similarity > SIMILARITY_THRESHOLDS.EXTREME) {
                  relationshipType = 'very_similar';
                } else if (similarity > SIMILARITY_THRESHOLDS.HIGH) {
                  relationshipType = 'similar';
                }
                
                missing.push({
                  connection: 'semantic_relationship',
                  reason: `Thought ${thought1.thoughtNumber} and ${thought2.thoughtNumber} are semantically ${relationshipType} (${(similarity * 100).toFixed(0)}% similarity) but no explicit connection was made`,
                  suggestedInvestigation: `Consider connecting: "${thought1.thought.substring(0, 50)}${thought1.thought.length > 50 ? '...' : ''}" and "${thought2.thought.substring(0, 50)}${thought2.thought.length > 50 ? '...' : ''}"`
                });
              }
            }
          }
          // Ignore rejected promises (errors are handled in calculateSimilarity)
        }
      } catch (error) {
        // Silent fail, continue with keyword-based connections only
        ErrorHandler.logWarning('Semantic connection analysis failed:', error);
      }
    }

    // Phase 4: Cross-Concept Connections - Concept clustering
    // Optimized with batch processing (reuses similarity cache from semantic relationships)
    if (this.semanticAnalyzer?.isEnabled() && history.length > 1) {
      try {
        // Concept clustering: Group thoughts by similar concepts
        const conceptClusters = new Map<string, number[]>(); // concept -> thought indices
        const recentThoughts = history.length > ConnectionAnalyzer.RECENT_THOUGHTS_LIMIT
          ? history.slice(-ConnectionAnalyzer.RECENT_THOUGHTS_LIMIT)
          : history;
        const processedConcepts = new Set<string>();
        
        // Collect all similarity calculation promises (batch processing)
        // Note: These will use cache from semantic relationships section above
        const similarityPromises: Array<Promise<{
          i: number;
          j: number;
          similarity: number | null;
        }>> = [];
        
        for (let i = 0; i < recentThoughts.length; i++) {
          for (let j = i + 1; j < recentThoughts.length; j++) {
            similarityPromises.push(
              this.semanticAnalyzer.calculateSimilarity(
                recentThoughts[i].thought,
                recentThoughts[j].thought
              ).then(similarity => ({ i, j, similarity }))
            );
          }
        }
        
        // Wait for all similarity calculations in parallel
        const results = await Promise.allSettled(similarityPromises);
        
        // Process results
        for (const result of results) {
          if (result.status === 'fulfilled') {
            const { i, j, similarity } = result.value;
            
            // Early exit check
            if (missing.length >= 3) {
              break;
            }
            
            // High similarity (>0.8) indicates same concept cluster
            if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.HIGH) {
              const thought1 = recentThoughts[i];
              const thought2 = recentThoughts[j];
              
              // Extract a representative concept name from the thoughts
              const conceptKey = this.extractConceptKey(thought1.thought, thought2.thought);
              
              if (!conceptClusters.has(conceptKey)) {
                conceptClusters.set(conceptKey, []);
              }
              
              const cluster = conceptClusters.get(conceptKey)!;
              if (!cluster.includes(thought1.thoughtNumber)) {
                cluster.push(thought1.thoughtNumber);
              }
              if (!cluster.includes(thought2.thoughtNumber)) {
                cluster.push(thought2.thoughtNumber);
              }
            }
          }
          // Ignore rejected promises
        }
        
        // Check for missing concept connections
        for (const [concept, thoughtIndices] of conceptClusters.entries()) {
          if (thoughtIndices.length > 1) {
            // Check if thoughts in the same cluster have explicit connections
            let hasExplicitConnection = false;
            
            for (let i = 0; i < thoughtIndices.length; i++) {
              for (let j = i + 1; j < thoughtIndices.length; j++) {
                const thought1 = history.find(t => t.thoughtNumber === thoughtIndices[i]);
                const thought2 = history.find(t => t.thoughtNumber === thoughtIndices[j]);
                
                if (thought1 && thought2) {
                  if (this.hasExplicitConnection(thought1, thought2) || 
                      this.hasExplicitConnection(thought2, thought1)) {
                    hasExplicitConnection = true;
                    break;
                  }
                }
              }
              if (hasExplicitConnection) break;
            }
            
            // If same concept but no explicit connection → missing concept connection
            if (!hasExplicitConnection) {
              const thoughtNumbers = thoughtIndices.sort((a, b) => a - b);
              missing.push({
                connection: 'concept_cluster',
                reason: `Multiple thoughts discuss "${concept}" (thoughts ${thoughtNumbers.join(', ')}) but no explicit connection was made between them`,
                suggestedInvestigation: `Consider connecting thoughts about ${concept}: "${history.find(t => t.thoughtNumber === thoughtNumbers[0])?.thought.substring(0, 50)}..." and "${history.find(t => t.thoughtNumber === thoughtNumbers[1])?.thought.substring(0, 50)}..."`
              });
            }
          }
        }
      } catch (error) {
        // Silent fail, continue without concept clustering
        ErrorHandler.logWarning('Concept clustering failed:', error);
      }
    }

    // Sort by priority: concept clusters first, then semantic relationships, then function-based
    missing.sort((a, b) => {
      if (a.connection === 'concept_cluster' && b.connection !== 'concept_cluster') return -1;
      if (a.connection !== 'concept_cluster' && b.connection === 'concept_cluster') return 1;
      if (a.connection === 'semantic_relationship' && b.connection !== 'semantic_relationship') return -1;
      if (a.connection !== 'semantic_relationship' && b.connection === 'semantic_relationship') return 1;
      return 0;
    });

    return missing.slice(0, 3); // Limit to 3 missing connections
  }

  /**
   * Extracts a concept key from two similar thoughts
   * Used for concept clustering
   */
  private extractConceptKey(thought1: string, thought2: string): string {
    // Extract common keywords (length > 4) as concept identifier
    const words1 = new Set(thought1.toLowerCase().split(/\W+/).filter(w => w.length > 4));
    const words2 = new Set(thought2.toLowerCase().split(/\W+/).filter(w => w.length > 4));
    
    const commonWords = [...words1].filter(w => words2.has(w));
    
    if (commonWords.length > 0) {
      // Use the longest common word as concept key
      return commonWords.sort((a, b) => b.length - a.length)[0];
    }
    
    // Fallback: use first significant word from thought1
    const significantWords = thought1.toLowerCase().split(/\W+/).filter(w => w.length > 4);
    return significantWords[0] || 'concept';
  }
}

/**
 * @internal
 * Suggests missing topics for investigation
 */
export class InvestigationSuggester {
  // Performance optimization: Limit suggestions to prevent response bloat
  private static readonly MAX_SUGGESTIONS = 2;
  
  /**
   * Suggests missing topics based on thought history
   */
  suggestMissingTopics(history: ThoughtData[]): InvestigationSuggestion[] {
    const suggestions: InvestigationSuggestion[] = [];
    const mentionedTopics = new Set<string>();

    // Collect mentioned topics
    for (const thought of history) {
      const lowerThought = thought.thought.toLowerCase();
      if (KeywordDetector.hasFunctionKeywords(thought.thought)) mentionedTopics.add('function');
      if (KeywordDetector.hasBugKeywords(thought.thought)) mentionedTopics.add('bug');
      if (KeywordDetector.hasValidationKeywords(thought.thought)) mentionedTopics.add('validation');
      if (lowerThought.includes('dependency')) mentionedTopics.add('dependency');
    }

    // Suggest missing investigations
    // Early exit optimization: Stop adding suggestions when limit reached
    if (mentionedTopics.has('function') && !mentionedTopics.has('validation') && 
        suggestions.length < InvestigationSuggester.MAX_SUGGESTIONS) {
      suggestions.push({
        topic: 'input validation',
        reason: "You mentioned functions but haven't analyzed input validation",
        suggestedQuestions: [
          'What inputs do these functions accept?',
          'What validation is needed?',
          'What happens with invalid inputs?'
        ]
      });
      if (suggestions.length >= InvestigationSuggester.MAX_SUGGESTIONS) {
        return suggestions;
      }
    }

    if (mentionedTopics.has('function') && !mentionedTopics.has('dependency') && 
        suggestions.length < InvestigationSuggester.MAX_SUGGESTIONS) {
      suggestions.push({
        topic: 'dependency analysis',
        reason: "You mentioned functions but haven't analyzed dependencies",
        suggestedQuestions: [
          'What other functions do these call?',
          'What data structures do they use?',
          'What external services do they depend on?'
        ]
      });
      if (suggestions.length >= InvestigationSuggester.MAX_SUGGESTIONS) {
        return suggestions;
      }
    }

    if (mentionedTopics.has('bug') && !mentionedTopics.has('edge case') && 
        suggestions.length < InvestigationSuggester.MAX_SUGGESTIONS) {
      suggestions.push({
        topic: 'edge case testing',
        reason: "You identified bugs but haven't verified their actual impact",
        suggestedQuestions: [
          'What happens with empty/null inputs?',
          'What happens with extreme values?',
          'What happens with invalid data types?'
        ]
      });
    }

    // Return suggestions (already limited by early exit)
    return suggestions.slice(0, InvestigationSuggester.MAX_SUGGESTIONS);
  }
}

/**
 * @internal
 * Evaluates the quality of thoughts
 */
export class ThoughtEvaluator {
  private semanticAnalyzer?: SemanticAnalyzer;
  
  // Phase 3.1: Standardized recent thoughts limits
  private static readonly COHERENCE_TREND_LIMIT = 5; // For coherence trend analysis

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  async evaluateThought(thought: ThoughtData, history: ThoughtData[]): Promise<ThoughtQuality> {
    const text = thought.thought;
    const lowerText = text.toLowerCase();

    // Calculate Depth Score
    let depthScore = 60; // Base score
    if (text.length > 200) depthScore += 10;
    if (text.length > 500) depthScore += 10;

    const analyticalMarkers = ['because', 'therefore', 'however', 'consequently', 'specifically', 'analyzing', 'evaluating'];
    const markerCount = analyticalMarkers.filter(m => lowerText.includes(m)).length;
    depthScore += Math.min(markerCount * 5, 20);

    if (thought.connections && thought.connections.length > 0) depthScore += 10;
    if (thought.potentialProblems && thought.potentialProblems.length > 0) depthScore += 10;

    depthScore = Math.min(depthScore, 100);

    // Calculate Coherence Score (keyword-based, fallback)
    let coherenceScore = 70; // Base score
    let semanticCoherenceScore: number | null = null;

    if (history.length > 0) {
      const prevThought = history[history.length - 1];
      // Simple keyword overlap check (fallback)
      const getKeywords = (t: string) => t.toLowerCase().split(/\W+/).filter(w => w.length > 4);
      const prevKeywords = getKeywords(prevThought.thought);
      const currentKeywords = getKeywords(text);
      const overlap = currentKeywords.filter(k => prevKeywords.includes(k)).length;

      if (overlap > 0) coherenceScore += 10;
      if (overlap > 2) coherenceScore += 10;

      if (thought.thoughtNumber === prevThought.thoughtNumber + 1) coherenceScore += 5;

      // Semantic coherence enhancement (if available)
      if (this.semanticAnalyzer?.isEnabled()) {
        try {
          const similarity = await this.semanticAnalyzer.calculateSimilarity(
            prevThought.thought,
            text
          );
          if (similarity !== null) {
            // Convert similarity (0-1) to score (0-100)
            semanticCoherenceScore = Math.round(similarity * 100);
            // Blend semantic and keyword-based scores (70% semantic, 30% keyword)
            coherenceScore = Math.round(semanticCoherenceScore * 0.7 + coherenceScore * 0.3);
          }
        } catch (error) {
          // Silent fail, use keyword-based score
        }
      }
    }

    // Penalize for very short thoughts
    if (text.length < 50) coherenceScore -= 20;

    coherenceScore = Math.min(Math.max(coherenceScore, 0), 100);

    // Phase 2.2: Coherence trend analysis (optional, only if history is long)
    // Analyze coherence trend of last N thoughts to detect decreasing coherence
    if (history.length >= 5 && this.semanticAnalyzer?.isEnabled()) {
      try {
        // Phase 3.1: Use standardized limit
        const lastNThoughts = history.slice(-ThoughtEvaluator.COHERENCE_TREND_LIMIT);
        const coherenceTrend: number[] = [];
        
        // Calculate similarity trend between consecutive thoughts
        const similarityPromises: Array<Promise<number | null>> = [];
        for (let i = 0; i < lastNThoughts.length - 1; i++) {
          similarityPromises.push(
            this.semanticAnalyzer.calculateSimilarity(
              lastNThoughts[i].thought,
              lastNThoughts[i + 1].thought
            )
          );
        }
        
        const trendResults = await Promise.allSettled(similarityPromises);
        for (const result of trendResults) {
          if (result.status === 'fulfilled' && result.value !== null) {
            coherenceTrend.push(result.value * 100); // Convert to 0-100 scale
          }
        }
        
        // If coherence is decreasing significantly → adjust feedback
        if (coherenceTrend.length >= 4 && 
            coherenceTrend[coherenceTrend.length - 1] < coherenceTrend[0] - 10) {
          // Coherence decreased by more than 10 points
          // This will be considered in feedback generation below
          coherenceScore = Math.min(coherenceScore, coherenceTrend[coherenceTrend.length - 1]);
        }
      } catch (trendError) {
        // Silent fail, continue without trend analysis
        ErrorHandler.logWarning('Coherence trend analysis failed:', trendError);
      }
    }

    // Calculate Overall Quality
    const qualityScore = Math.round((depthScore + coherenceScore) / 2);

    // Generate Feedback
    // Phase 2.2: Check coherence trend first (if applicable)
    let feedback = "Good thinking process.";
    if (coherenceScore < 60 && history.length >= 5 && this.semanticAnalyzer?.isEnabled()) {
      // Phase 2.2: Enhanced feedback with trend analysis (priority over other feedback)
      feedback = "Your thoughts are becoming less coherent. Consider revisiting your previous analysis.";
    } else if (qualityScore < 50) {
      feedback = "Try to expand your analysis. Explain 'why' and connect to previous points.";
    } else if (depthScore < 60) {
      feedback = "Go deeper. Use specific examples and analyze consequences.";
    } else if (coherenceScore < 60) {
      feedback = "Ensure this thought follows logically from the previous one.";
    } else if (qualityScore > 90) {
      feedback = "Excellent analysis. Keep this level of depth.";
    }

    return {
      qualityScore,
      coherenceScore,
      depthScore,
      feedback,
      semanticCoherenceScore: semanticCoherenceScore ?? undefined,
    };
  }
}

/**
 * @internal
 * Provides high-level strategic advice
 */
export class StrategicAdvisor {
  generateAdvice(history: ThoughtData[], current: ThoughtData): string[] {
    const advice: string[] = [];
    const progress = current.thoughtNumber / current.totalThoughts;

    if (progress < 0.3) {
      advice.push("Focus on fully understanding the problem scope and requirements.");
      advice.push("Identify all key terms and constraints before solving.");
    } else if (progress < 0.7) {
      advice.push("Break down complex components into smaller, manageable parts.");
      advice.push("Look for edge cases and potential failure points now.");
    } else {
      advice.push("Start synthesizing your findings into a coherent solution.");
      advice.push("Verify your solution against the original requirements.");
    }

    if (current.isRevision) {
      advice.push("Since you are revising, explicitly state what was wrong with the previous approach.");
    }

    const revisions = history.filter(t => t.isRevision).length;
    if (revisions > 3) {
      advice.push("High revision count detected. Consider stepping back and re-evaluating your core assumptions.");
    }

    // Branch-aware advice: Detect branches and provide decision-specific guidance
    const branches = history.filter(t => t.branchFromThought !== undefined);
    if (branches.length > 0) {
      // Check if current thought is a branch
      if (current.branchFromThought !== undefined) {
        const branchSource = history.find(t => t.thoughtNumber === current.branchFromThought);
        if (branchSource) {
          advice.push(`You're exploring an alternative approach (branch from thought ${current.branchFromThought}). Consider comparing this with other branches or the main path.`);
        }
      }
      
      // Check if there are multiple branches from the same point
      const branchPoints = new Map<number, number>(); // thoughtNumber -> branch count
      for (const branch of branches) {
        if (branch.branchFromThought !== undefined) {
          const count = branchPoints.get(branch.branchFromThought) || 0;
          branchPoints.set(branch.branchFromThought, count + 1);
        }
      }
      
      // Find decision points with multiple branches
      for (const [thoughtNumber, branchCount] of branchPoints.entries()) {
        if (branchCount >= 2) {
          advice.push(`You have ${branchCount} alternative approaches from thought ${thoughtNumber}. Consider evaluating which approach works best before proceeding.`);
          break; // Only mention one decision point to avoid clutter
        }
      }
    }

    return advice;
  }
}

/**
 * @internal
 * Tracks progress toward the original goal
 */
export class GoalTracker {
  private semanticAnalyzer?: SemanticAnalyzer;

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  /**
   * Extracts the goal from the first thought
   */
  private extractGoal(firstThought: ThoughtData): string {
    const text = firstThought.thought;
    
    // Try to find explicit goal markers
    const goalPatterns = [
      /(?:goal|objective|aim|purpose|task|problem)(?:\s+is)?[:\s]+([^.!?]+)/i,
      /(?:need to|want to|trying to|should|must)[:\s]+([^.!?]+)/i,
      /(?:fix|solve|implement|create|build|analyze)[:\s]+([^.!?]+)/i,
    ];

    for (const pattern of goalPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        return match[1].trim().substring(0, 100); // Limit to 100 chars
      }
    }

    // Fallback: use first sentence or first 100 chars
    const firstSentence = text.split(/[.!?]/)[0];
    return firstSentence.substring(0, 100).trim();
  }

  /**
   * Determines what steps are still missing to reach the goal
   */
  private identifyMissingSteps(
    goal: string,
    history: ThoughtData[],
    currentThought: ThoughtData
  ): string[] {
    const missing: string[] = [];
    const allText = history.map(t => t.thought.toLowerCase()).join(' ');
    const goalLower = goal.toLowerCase();

    // Check for common missing analysis steps based on goal type
    if (goalLower.includes('bug') || goalLower.includes('fix') || goalLower.includes('error')) {
      if (!allText.includes('root cause') && !allText.includes('reason')) {
        missing.push('Root cause analysis');
      }
      if (!allText.includes('test') && !allText.includes('verify')) {
        missing.push('Test/verification plan');
      }
      if (!allText.includes('solution') && !allText.includes('fix')) {
        missing.push('Solution proposal');
      }
    }

    if (goalLower.includes('implement') || goalLower.includes('create') || goalLower.includes('build')) {
      if (!allText.includes('design') && !allText.includes('architecture')) {
        missing.push('Design/architecture planning');
      }
      if (!allText.includes('edge case') && !allText.includes('error handling')) {
        missing.push('Edge case consideration');
      }
    }

    if (goalLower.includes('analyze') || goalLower.includes('understand')) {
      if (!allText.includes('conclusion') && !allText.includes('summary')) {
        missing.push('Conclusion/summary');
      }
    }

    // Generic missing steps
    if (history.length < 3 && !allText.includes('assumption')) {
      missing.push('Assumption identification');
    }

    return missing.slice(0, 3); // Limit to 3 missing steps
  }

  /**
   * Calculates progress based on thought history
   */
  async trackGoal(
    currentThought: ThoughtData,
    history: ThoughtData[]
  ): Promise<GoalTracking> {
    // If this is the first thought, extract goal
    const firstThought = history.length > 0 ? history[0] : currentThought;
    const originalGoal = this.extractGoal(firstThought);

    // Calculate progress based on thought position and content
    const progressByPosition = currentThought.thoughtNumber / currentThought.totalThoughts;
    
    // Calculate goal alignment using semantic similarity
    let goalAlignment = 0.5; // Default
    if (this.semanticAnalyzer?.isEnabled()) {
      try {
        const similarity = await this.semanticAnalyzer.calculateSimilarity(
          originalGoal,
          currentThought.thought
        );
        if (similarity !== null) {
          goalAlignment = similarity;
        }
      } catch {
        // Silent fail, use default
      }
    }

    // Identify missing steps
    const missingSteps = this.identifyMissingSteps(originalGoal, history, currentThought);

    // Adjust progress based on missing steps
    const missingPenalty = missingSteps.length * 0.1;
    const currentProgress = Math.max(0, Math.min(1, 
      (progressByPosition * 0.6 + goalAlignment * 0.4) - missingPenalty
    ));

    // Estimate remaining thoughts
    const estimatedThoughtsRemaining = Math.max(0, 
      Math.ceil((1 - currentProgress) * currentThought.totalThoughts)
    );

    return {
      originalGoal,
      currentProgress: Math.round(currentProgress * 100) / 100,
      missingSteps,
      goalAlignment: Math.round(goalAlignment * 100) / 100,
      estimatedThoughtsRemaining
    };
  }
}

/**
 * @internal
 * Analyzes the logical flow of thoughts
 */
export class ThoughtFlowAnalyzer {
  private semanticAnalyzer?: SemanticAnalyzer;

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  /**
   * Determines the current thinking phase based on content and position
   */
  private determinePhase(
    thought: ThoughtData,
    history: ThoughtData[]
  ): 'understanding' | 'analysis' | 'solution' | 'verification' | 'conclusion' {
    const progress = thought.thoughtNumber / thought.totalThoughts;
    const text = thought.thought.toLowerCase();

    // Content-based phase detection
    if (text.includes('conclusion') || text.includes('summary') || text.includes('final')) {
      return 'conclusion';
    }
    if (text.includes('verify') || text.includes('test') || text.includes('check') || text.includes('validate')) {
      return 'verification';
    }
    if (text.includes('solution') || text.includes('fix') || text.includes('implement') || text.includes('approach')) {
      return 'solution';
    }
    if (text.includes('because') || text.includes('therefore') || text.includes('analyze') || text.includes('root cause')) {
      return 'analysis';
    }

    // Position-based fallback
    if (progress < 0.25) return 'understanding';
    if (progress < 0.5) return 'analysis';
    if (progress < 0.75) return 'solution';
    if (progress < 0.9) return 'verification';
    return 'conclusion';
  }

  /**
   * Suggests what the next thought should focus on
   */
  private suggestNextFocus(
    phase: 'understanding' | 'analysis' | 'solution' | 'verification' | 'conclusion',
    thought: ThoughtData,
    history: ThoughtData[]
  ): string {
    const phaseAdvice: Record<string, string> = {
      'understanding': 'Clarify the problem scope and identify key constraints.',
      'analysis': 'Analyze root causes and identify dependencies.',
      'solution': 'Propose concrete solutions and evaluate alternatives.',
      'verification': 'Verify your solution against requirements and edge cases.',
      'conclusion': 'Summarize findings and provide actionable recommendations.'
    };

    // Check for specific missing elements
    const allText = history.map(t => t.thought.toLowerCase()).join(' ');
    
    if (phase === 'analysis' && !allText.includes('assumption')) {
      return 'Identify and document your assumptions.';
    }
    if (phase === 'solution' && !allText.includes('alternative')) {
      return 'Consider alternative approaches before finalizing.';
    }
    if (phase === 'verification' && !allText.includes('edge case')) {
      return 'Check edge cases and error scenarios.';
    }

    return phaseAdvice[phase];
  }

  /**
   * Analyzes the flow of thoughts
   */
  async analyzeFlow(
    currentThought: ThoughtData,
    history: ThoughtData[]
  ): Promise<ThoughtFlow> {
    const phase = this.determinePhase(currentThought, history);
    let flowScore = 70; // Base score
    let isLogicalProgression = true;
    let jumpedTopics = false;

    // Check for topic jumping using semantic similarity
    if (this.semanticAnalyzer?.isEnabled() && history.length > 0) {
      try {
        const previousThought = history[history.length - 1];
        const similarity = await this.semanticAnalyzer.calculateSimilarity(
          previousThought.thought,
          currentThought.thought
        );

        if (similarity !== null) {
          if (similarity < 0.3) {
            // Very low similarity - topic jumped
            jumpedTopics = true;
            isLogicalProgression = false;
            flowScore -= 30;
          } else if (similarity < 0.5) {
            // Low similarity - weak connection
            flowScore -= 15;
          } else if (similarity > 0.9) {
            // Very high similarity - possibly repetitive
            flowScore -= 10;
          } else {
            // Good flow
            flowScore += 10;
          }
        }
      } catch {
        // Silent fail
      }
    }

    // Check phase progression logic
    if (history.length >= 2) {
      const previousPhase = this.determinePhase(history[history.length - 1], history.slice(0, -1));
      const phaseOrder = ['understanding', 'analysis', 'solution', 'verification', 'conclusion'];
      const prevIndex = phaseOrder.indexOf(previousPhase);
      const currentIndex = phaseOrder.indexOf(phase);

      // Penalize going backwards (except for revisions)
      if (currentIndex < prevIndex && !currentThought.isRevision) {
        flowScore -= 10;
        isLogicalProgression = false;
      }
    }

    // Bonus for using structured fields
    if (currentThought.assumptions?.length) flowScore += 5;
    if (currentThought.connections?.length) flowScore += 5;
    if (currentThought.potentialProblems?.length) flowScore += 5;

    flowScore = Math.max(0, Math.min(100, flowScore));

    return {
      isLogicalProgression,
      flowScore,
      jumpedTopics,
      suggestedNextFocus: this.suggestNextFocus(phase, currentThought, history),
      thinkingPhase: phase
    };
  }
}

/**
 * @internal
 * Plans verification steps
 */
export class VerificationPlanner {
  private semanticAnalyzer?: SemanticAnalyzer;

  constructor(semanticAnalyzer?: SemanticAnalyzer) {
    this.semanticAnalyzer = semanticAnalyzer;
  }

  createPlan(thought: ThoughtData, history?: ThoughtData[], historyVerificationSteps?: Array<{ step: string; thoughtNumber: number }>): VerificationPlan {
    const lowerText = thought.thought.toLowerCase();
    const steps: string[] = [];
    let needsVerification = false;
    let confidenceScore = 80; // Default confidence

    // Check for assumptions
    if (lowerText.includes('assume') || lowerText.includes('suppose') || (thought.assumptions && thought.assumptions.length > 0)) {
      needsVerification = true;
      steps.push("Verify all listed assumptions against known facts.");
      confidenceScore -= 10;
    }

    // Check for potential problems (structured field)
    if (thought.potentialProblems && thought.potentialProblems.length > 0) {
      needsVerification = true;
      steps.push("Verify the identified potential problems - do they actually cause issues?");
      steps.push("Consider mitigation strategies for each identified problem.");
      confidenceScore -= 15;
    }

    // Check for uncertainty
    if (lowerText.includes('maybe') || lowerText.includes('might') || lowerText.includes('unsure')) {
      needsVerification = true;
      steps.push("Investigate areas of uncertainty to build confidence.");
      confidenceScore -= 20;
    }

    // Check for concrete claims that need testing
    if (lowerText.includes('bug') || lowerText.includes('fix') || lowerText.includes('solution')) {
      needsVerification = true;
      steps.push("Create a test case to validate the proposed fix or solution.");
      steps.push("Consider edge cases that might break the solution.");
      confidenceScore -= 15; // Bug/fix claims need verification, reduce confidence
    }

    // Check for external dependencies
    if (lowerText.includes('api') || lowerText.includes('database') || lowerText.includes('external')) {
      steps.push("Verify external dependency availability and behavior.");
    }

    // Check history verification steps - see if previous steps were completed
    if (historyVerificationSteps && historyVerificationSteps.length > 0) {
      // Check if any previous verification steps are mentioned as completed in current thought
      const lowerCurrentThought = thought.thought.toLowerCase();
      const incompleteSteps: string[] = [];

      for (const item of historyVerificationSteps) {
        const stepLower = item.step.toLowerCase();
        // Check if step is mentioned as completed (simple keyword check)
        const completedKeywords = ['done', 'completed', 'finished', 'verified', 'checked', 'tested', 'implemented'];
        const isCompleted = completedKeywords.some(keyword => 
          lowerCurrentThought.includes(keyword) && 
          (lowerCurrentThought.includes(stepLower.substring(0, 20)) || // Check if step content is mentioned
           lowerCurrentThought.includes(item.step.split(' ').slice(0, 3).join(' ').toLowerCase()))
        );

        if (!isCompleted) {
          incompleteSteps.push(`Complete verification step from thought ${item.thoughtNumber}: "${item.step}"`);
        }
      }

      // Add incomplete steps to verification plan (limit to 3 to avoid bloat)
      if (incompleteSteps.length > 0) {
        needsVerification = true;
        steps.push(...incompleteSteps.slice(0, 3));
        confidenceScore -= incompleteSteps.length * 5; // Reduce confidence for each incomplete step
      }
    }

    if (!needsVerification && steps.length === 0) {
      steps.push("Review logic for internal consistency.");
    }

    return {
      needsVerification,
      verificationSteps: steps,
      confidenceScore: Math.max(confidenceScore, 0)
    };
  }
}

/**
 * @internal
 * Detects potential problems from thought text
 * Enhanced with semantic analysis for context-aware problem detection
 */
export class ProblemDetector {
  private semanticAnalyzer?: SemanticAnalyzer;
  private options: ProblemDetectorOptions;

  /**
   * Default options for ProblemDetector
   */
  private static readonly DEFAULT_OPTIONS: ProblemDetectorOptions = {
    minUserProblemLength: 15,
    genericUserProblemWords: [
      'problem', 'problems', 'hata', 'hatalar', 'issue', 'issues',
      'sorun', 'sorunlar', 'risk', 'risks', 'concern', 'concerns',
      'problem var', 'hata var', 'issue var'
    ]
  };
  // Default duplicate similarity threshold
  private static readonly DEFAULT_DUPLICATE_SIMILARITY = SIMILARITY_THRESHOLDS.MEDIUM;

  /**
   * Creates a new ProblemDetector instance
   * @param semanticAnalyzer - Optional SemanticAnalyzer instance for semantic enhancement
   */
  constructor(semanticAnalyzer?: SemanticAnalyzer, options?: ProblemDetectorOptions) {
    this.semanticAnalyzer = semanticAnalyzer;
    // merge provided options with defaults
    this.options = { ...ProblemDetector.DEFAULT_OPTIONS, ...(options || {}) };
  }

  /**
   * Checks if user-provided problems are sufficient/meaningful
   * Problems are considered insufficient if they are too short, empty, or only contain generic words
   * 
   * @param userProvidedProblems - Array of user-provided problem strings
   * @returns true if problems are sufficient, false if they need auto-detection
   */
  private areUserProblemsSufficient(userProvidedProblems: string[]): boolean {
    if (!userProvidedProblems || userProvidedProblems.length === 0) {
      return false;
    }

    // Use configured generic words and minimum length from options
    const genericWords = new Set(this.options.genericUserProblemWords || []);
    const MIN_LENGTH = this.options.minUserProblemLength || 15;

    for (const problem of userProvidedProblems) {
      const trimmed = problem.trim();
      
      // Check if empty or too short
      if (trimmed.length === 0 || trimmed.length < MIN_LENGTH) {
        return false;
      }

      // Check if only contains generic words (case-insensitive)
      const lowerProblem = trimmed.toLowerCase();
      const words = lowerProblem.split(/\s+/);
      
      // If problem is just generic words, it's insufficient
      const isOnlyGeneric = words.every(word => genericWords.has(word));
      if (isOnlyGeneric && words.length <= 3) {
        return false;
      }
    }

    // All problems passed quality checks
    return true;
  }

  /**
   * Detects potential problems from thought content, keywords, and topics
   * Uses hybrid approach: keyword-based detection with optional semantic enhancement
   * 
   * @param thought - The thought text to analyze
   * @param keywords - Extracted keywords from the thought
   * @param topics - Detected topics from the thought
   * @param userProvidedProblems - Optional user-provided problems (if provided and sufficient, auto-detection is skipped)
   * @param thoughtHistory - Optional thought history to check if problems were already handled in previous thoughts
   * @returns Promise resolving to array of detected problem messages (max 5)
   * 
   * @remarks
   * - Uses keyword-based detection as fallback
   * - If semantic analysis is enabled, uses concept-based similarity to detect problems
   * - Prevents duplicates between keyword and semantic detection
   * - Respects user-provided problems only if they are sufficient (not too short/generic)
   * - If user-provided problems are insufficient, auto-detection is still performed
   * - If thoughtHistory is provided, checks previous thoughts to avoid duplicate problem detection
   */
  async detectPotentialProblems(
    thought: string,
    keywords: string[],
    topics: string[],
    userProvidedProblems?: string[],
    thoughtHistory?: ThoughtData[],
    historyProblems?: Array<{ problem: string; thoughtNumber: number }>
  ): Promise<string[]> {
    // Only skip auto-detection if user provided sufficient problems
    // If problems are too short/generic, we still run auto-detection to help
    if (userProvidedProblems && this.areUserProblemsSufficient(userProvidedProblems)) {
      return [];
    }

    const problems: string[] = [];
    const lowerThought = thought.toLowerCase();

    // Null/undefined handling detection
    if (keywords.includes('null') || keywords.includes('undefined')) {
      if (!lowerThought.includes('check') && 
          !lowerThought.includes('validate') && 
          !lowerThought.includes('guard') &&
          !lowerThought.includes('if')) {
        problems.push("Null/undefined input handling might be missing");
      }
    }

    // Error handling detection
    if (keywords.includes('error') || keywords.includes('exception') || keywords.includes('crash')) {
      if (!lowerThought.includes('try') && 
          !lowerThought.includes('catch') && 
          !lowerThought.includes('handle') &&
          !lowerThought.includes('recover')) {
        problems.push("Error handling might be incomplete");
      }
    }

    // Edge case detection
    if (keywords.includes('edge case') || keywords.includes('corner case')) {
      if (!lowerThought.includes('cover') && !lowerThought.includes('handle')) {
        problems.push("Edge cases might not be fully covered");
      }
    } else if (topics.includes('edge_case_analysis')) {
      // Already analyzing edge cases, but check if comprehensive
      if (!lowerThought.includes('cover') && 
          !lowerThought.includes('handle') && 
          !lowerThought.includes('comprehensive') &&
          !lowerThought.includes('all') &&
          !lowerThought.includes('complete')) {
        problems.push("Verify all edge cases are handled");
      }
    }

    // Input validation detection
    if (keywords.includes('input') || keywords.includes('parameter') || keywords.includes('argument')) {
      if (!keywords.includes('validation') && 
          !keywords.includes('check') && 
          !lowerThought.includes('validate') &&
          !lowerThought.includes('verify')) {
        problems.push("Input validation might be missing");
      }
    }

    // Performance concerns
    if (keywords.includes('performance') || keywords.includes('memory') || keywords.includes('algorithm')) {
      if (!lowerThought.includes('optimize') && 
          !lowerThought.includes('efficient') &&
          !lowerThought.includes('consider')) {
        problems.push("Performance or memory issues might occur");
      }
    }

    // Dependency issues
    if (keywords.includes('dependency') || topics.includes('dependency_analysis')) {
      if (!lowerThought.includes('check') && !lowerThought.includes('verify')) {
        problems.push("Dependency changes might break this code");
      }
    }

    // Array/object access without bounds checking
    if (keywords.includes('array') || keywords.includes('object')) {
      if (lowerThought.includes('access') || lowerThought.includes('get') || lowerThought.includes('[')) {
        if (!lowerThought.includes('length') && 
            !lowerThought.includes('check') && 
            !lowerThought.includes('exists')) {
          problems.push("Array/object access might fail with empty or undefined values");
        }
      }
    }

    // Return type/undefined return
    if (keywords.includes('return') || keywords.some(k => KeywordDetector.hasFunctionKeywords(k))) {
      if ((!lowerThought.includes('always') && 
           !lowerThought.includes('guarantee')) &&
          (lowerThought.includes('might') || lowerThought.includes('could'))) {
        problems.push("Function might return undefined in some cases");
      }
    }

    // Semantic Enhancement (if enabled)
    if (this.semanticAnalyzer?.isEnabled()) {
      try {
        const semanticProblems = await this.detectSemanticProblems(thought);
        // Merge semantic problems with keyword-based using semantic similarity to detect duplicates
        const DUPLICATE_SIMILARITY = this.options.duplicateProblemSimilarity ?? ProblemDetector.DEFAULT_DUPLICATE_SIMILARITY;
        for (const semanticProblem of semanticProblems) {
          let isDuplicate = false;
          if (problems.length > 0) {
            // Compute similarity between this semanticProblem and each existing problem
            const simPromises = problems.map(p =>
              this.semanticAnalyzer!.calculateSimilarity(semanticProblem, p)
                .then(sim => sim)
                .catch(() => null)
            );
            const simResults = await Promise.allSettled(simPromises);
            for (const r of simResults) {
              if (r.status === 'fulfilled') {
                const sim = r.value as number | null;
                if (sim !== null && sim >= DUPLICATE_SIMILARITY) {
                  isDuplicate = true;
                  break;
                }
              }
            }
          }

          // Fallback to substring heuristic if semanticAnalyzer failed to compute similarities or no problems yet
          if (!isDuplicate && problems.length > 0) {
            const sLower = semanticProblem.toLowerCase();
            const substringDuplicate = problems.some(p => {
              const pLower = p.toLowerCase();
              return pLower.includes(sLower.substring(0, 20)) || sLower.includes(pLower.substring(0, 20));
            });
            if (substringDuplicate) isDuplicate = true;
          }

          if (!isDuplicate) {
            problems.push(semanticProblem);
          }
        }
      } catch (error) {
        // Silent fail, continue with keyword-based only
        ErrorHandler.logWarning('Semantic problem detection failed:', error);
      }
    }

    // Thought History Enhancement: Filter out problems already handled in previous thoughts
    if (thoughtHistory && thoughtHistory.length > 0) {
      const filteredResults = await Promise.all(problems.map(async (problem) => {
        const handled = await this.wasProblemHandledInHistory(problem, thoughtHistory);
        return handled ? null : problem;
      }));
      const filteredProblems = filteredResults.filter((p): p is string => !!p);
      return filteredProblems.slice(0, 5);
    }

    // Limit to avoid too many suggestions
    return problems.slice(0, 5);
  }

  /**
   * Detects potential problems using semantic analysis
   * Uses concept-based similarity to identify problems mentioned but not handled
   * 
   * @param thought - The thought text to analyze
   * @returns Promise resolving to array of detected problem messages
   * 
   * @remarks
   * - Checks 6 problem concepts: null_handling, error_handling, input_validation, edge_cases, array_bounds, return_guarantee
   * - Uses batch processing for parallel similarity calculations
   * - Only detects problems if concept is mentioned (>0.7 similarity) but not handled (<0.5 similarity)
   */
  private async detectSemanticProblems(thought: string): Promise<string[]> {
    const problems: string[] = [];
    
    // Problem concept definitions with synonyms
    const problemConcepts = {
      'null_handling': [
        'I need to check for null values',
        'I should handle null inputs',
        'Null checking is required',
        'I must validate for null',
        'Null values need to be handled'
      ],
      'error_handling': [
        'I need to handle errors',
        'Error handling is required',
        'I should catch exceptions',
        'Try-catch blocks are needed',
        'Exception handling is necessary'
      ],
      'input_validation': [
        'I need to validate inputs',
        'Input validation is required',
        'I should check input parameters',
        'Parameter validation is needed',
        'Input parameters must be validated'
      ],
      'edge_cases': [
        'I need to handle edge cases',
        'Edge case handling is required',
        'I should consider corner cases',
        'Boundary conditions need checking',
        'Edge cases must be covered'
      ],
      'array_bounds': [
        'I need to check array bounds',
        'Array bounds checking is required',
        'I should validate array indices',
        'Bounds checking is needed',
        'Array indices must be validated'
      ],
      'return_guarantee': [
        'I need to guarantee return value',
        'Return value guarantee is required',
        'I should ensure function always returns',
        'Return type guarantee is needed',
        'Function must always return a value'
      ]
    };

    // Batch process all concept checks
    const conceptPromises: Array<Promise<{
      concept: string;
      similarity: number | null;
    }>> = [];

    for (const [concept, synonyms] of Object.entries(problemConcepts)) {
      for (const synonym of synonyms) {
        conceptPromises.push(
          this.semanticAnalyzer!.calculateSimilarity(thought, synonym)
            .then(similarity => ({ concept, similarity }))
            .catch(() => ({ concept, similarity: null }))
        );
      }
    }

    const conceptResults = await Promise.allSettled(conceptPromises);
    
    // Process results - find max similarity for each concept
    const conceptMaxSimilarity = new Map<string, number>();
    for (const result of conceptResults) {
      if (result.status === 'fulfilled') {
        const { concept, similarity } = result.value;
        if (similarity !== null) {
          const currentMax = conceptMaxSimilarity.get(concept) || 0;
          if (similarity > currentMax) {
            conceptMaxSimilarity.set(concept, similarity);
          }
        }
      }
    }

    // Check if concept mentioned but not handled
    for (const [concept, maxSimilarity] of conceptMaxSimilarity.entries()) {
      if (maxSimilarity > SIMILARITY_THRESHOLDS.MEDIUM) {
        // Concept mentioned, check if handled
        const handledSimilarity = await this.checkIfHandled(thought, concept);
        // Use half of MEDIUM threshold for "handled" check
        if (handledSimilarity < SIMILARITY_THRESHOLDS.MEDIUM / 2) {
          // Concept mentioned but not handled → problem
          problems.push(this.getProblemMessage(concept));
        }
      }
    }

    // Check history problems - see if previous problems were addressed
    if (historyProblems && historyProblems.length > 0 && thoughtHistory) {
      const lowerCurrentThought = thought.toLowerCase();
      
      for (const item of historyProblems) {
        // Check if this history problem was already handled
        const wasHandled = await this.wasProblemHandledInHistory(item.problem, thoughtHistory);
        
        if (!wasHandled) {
          // Check if current thought mentions addressing this problem
          const problemLower = item.problem.toLowerCase();
          const problemKeywords = problemLower.split(' ').filter(w => w.length > 3);
          const isMentioned = problemKeywords.some(kw => lowerCurrentThought.includes(kw));
          
          // If not mentioned and not handled, add as a reminder
          if (!isMentioned && problems.length < 5) {
            problems.push(`Address the problem from thought ${item.thoughtNumber}: "${item.problem}"`);
          }
        }
      }
    }

    return problems;
  }

  /**
   * Checks if a problem concept is already handled in the thought
   * 
   * @param thought - The thought text to check
   * @param concept - The problem concept to check (e.g., 'null_handling', 'error_handling')
   * @returns Promise resolving to similarity score (0-1) indicating how well the concept is handled
   * 
   * @remarks
   * - Returns max similarity across all handled patterns for the concept
   * - Higher similarity (>0.5) indicates the problem is already handled
   */
  private async checkIfHandled(thought: string, concept: string): Promise<number> {
    const handledPatterns: Record<string, string[]> = {
      'null_handling': [
        'I check for null',
        'I handle null values',
        'Null checking is done',
        'I validate null inputs',
        'Null values are checked',
        'I guard against null'
      ],
      'error_handling': [
        'I handle errors',
        'Try-catch is implemented',
        'Error handling is done',
        'Exceptions are caught',
        'I catch exceptions',
        'Error handling is implemented'
      ],
      'input_validation': [
        'I validate inputs',
        'Input validation is done',
        'I check input parameters',
        'Parameters are validated',
        'Input validation is implemented',
        'I verify inputs'
      ],
      'edge_cases': [
        'I handle edge cases',
        'Edge cases are covered',
        'I consider corner cases',
        'Boundary conditions are checked',
        'Edge cases are handled',
        'Corner cases are covered'
      ],
      'array_bounds': [
        'I check array bounds',
        'Bounds checking is done',
        'I validate array indices',
        'Array bounds are checked',
        'I verify array indices',
        'Bounds validation is done'
      ],
      'return_guarantee': [
        'I guarantee return value',
        'Function always returns',
        'Return is guaranteed',
        'Return value is ensured',
        'I ensure function returns',
        'Return is always provided'
      ]
    };

    const patterns = handledPatterns[concept] || [];
    if (patterns.length === 0) return 0;

    const similarityPromises = patterns.map(pattern =>
      this.semanticAnalyzer!.calculateSimilarity(thought, pattern)
        .catch(() => null)
    );

    const similarities = await Promise.allSettled(similarityPromises);
    const validSimilarities = similarities
      .filter(r => r.status === 'fulfilled')
      .map(r => (r.status === 'fulfilled' ? (r.value || 0) : 0))
      .filter(s => s !== null) as number[];

    if (validSimilarities.length === 0) return 0;

    return Math.max(...validSimilarities);
  }

  /**
   * Checks if a problem was already handled in previous thoughts
   * 
   * @param problem - The problem message to check
   * @param thoughtHistory - Array of previous thoughts
   * @returns true if problem was handled in history, false otherwise
   */
  private async wasProblemHandledInHistory(problem: string, thoughtHistory: ThoughtData[]): Promise<boolean> {
    const problemLower = problem.toLowerCase();

    // Problem type mappings - what keywords indicate a problem was handled
    const problemHandlingPatterns: Record<string, string[]> = {
      'null': ['check for null', 'null validation', 'null checking', 'handle null', 'validate null', 'guard against null', 'null values are checked'],
      'error': ['try-catch', 'error handling', 'handle errors', 'catch exceptions', 'exception handling', 'error recovery'],
      'input validation': ['input validation', 'validate inputs', 'check input', 'verify input', 'parameter validation'],
      'edge case': ['edge cases', 'corner cases', 'boundary conditions', 'handle edge', 'cover edge'],
      'array': ['array bounds', 'check array', 'validate array', 'array length', 'bounds checking'],
      'dependency': ['check dependency', 'verify dependency', 'dependency analysis'],
      'performance': ['optimize', 'performance', 'efficient', 'memory optimization'],
      'return': ['always return', 'guarantee return', 'return value', 'ensure return']
    };

    // Map simple problemType to semantic concept keys used by checkIfHandled
    const conceptMap: Record<string, string> = {
      'null': 'null_handling',
      'error': 'error_handling',
      'input validation': 'input_validation',
      'edge case': 'edge_cases',
      'array': 'array_bounds',
      'return': 'return_guarantee'
    };

    // Find which problem type this is
    let problemType: string | null = null;
    for (const [type, keywords] of Object.entries(problemHandlingPatterns)) {
      if (problemLower.includes(type)) {
        problemType = type;
        break;
      }
    }

    // If semantic analyzer available, use it to improve detection
    const semanticEnabled = !!(this.semanticAnalyzer && this.semanticAnalyzer.isEnabled && this.semanticAnalyzer.isEnabled());

    if (semanticEnabled) {
      try {
        // If we have a mapped semantic concept, use checkIfHandled on previous thoughts
        if (problemType && conceptMap[problemType]) {
          const conceptKey = conceptMap[problemType];
          for (const prevThought of thoughtHistory) {
            // First, check semantic similarity between previous thought and current problem
            const sim = await this.semanticAnalyzer!.calculateSimilarity(prevThought.thought, problem);
            if (sim !== null && sim > SIMILARITY_THRESHOLDS.MEDIUM) {
              // If similar, check if the previous thought semantically indicates handling of that concept
              const handledSim = await this.checkIfHandled(prevThought.thought, conceptKey);
              if (handledSim >= SIMILARITY_THRESHOLDS.MEDIUM / 2) {
                return true;
              }
            }
          }
        } else {
          // No mapped concept — fall back to similarity + handling keyword heuristic
          for (const prevThought of thoughtHistory) {
            const prevLower = prevThought.thought.toLowerCase();
            const sim = await this.semanticAnalyzer!.calculateSimilarity(prevThought.thought, problem);
            if (sim !== null && sim > SIMILARITY_THRESHOLDS.HIGH) {
              if (prevLower.includes('handle') || prevLower.includes('check') || prevLower.includes('validate')) {
                return true;
              }
            }
          }
        }
      } catch (err) {
        // Semantic path failed — fall back to keyword heuristics below
        ErrorHandler.logWarning('Semantic history check failed:', err);
      }
    }

    // Non-semantic fallback (original behavior)
    if (!problemType) {
      // Unknown problem type, check if problem text appears in history
      for (const prevThought of thoughtHistory) {
        const prevLower = prevThought.thought.toLowerCase();
        // Check if problem was mentioned as handled in previous thought
        if (prevLower.includes('handle') || prevLower.includes('check') || prevLower.includes('validate')) {
          // Check if the problem concept appears in previous thought
          const problemKeywords = problemLower.split(' ').filter(w => w.length > 4);
          const hasProblemKeywords = problemKeywords.some(kw => prevLower.includes(kw));
          if (hasProblemKeywords) {
            return true;
          }
        }
      }
      return false;
    }

    // Check if this problem type was handled in previous thoughts (string heuristics)
    const handlingKeywords = problemHandlingPatterns[problemType];
    for (const prevThought of thoughtHistory) {
      const prevLower = prevThought.thought.toLowerCase();

      // Check if any handling keyword appears in previous thought
      for (const keyword of handlingKeywords) {
        if (prevLower.includes(keyword)) {
          // Also check if the problem type is mentioned (to ensure it's the same problem)
          if (prevLower.includes(problemType)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  /**
   * Returns problem message for a given concept
   * 
   * @param concept - The problem concept identifier
   * @returns Human-readable problem message with semantic analysis indicator
   */
  private getProblemMessage(concept: string): string {
    const messages: Record<string, string> = {
      'null_handling': 'Null/undefined input handling might be missing (semantic analysis)',
      'error_handling': 'Error handling might be incomplete (semantic analysis)',
      'input_validation': 'Input validation might be missing (semantic analysis)',
      'edge_cases': 'Edge cases might not be fully covered (semantic analysis)',
      'array_bounds': 'Array/object bounds checking might be missing (semantic analysis)',
      'return_guarantee': 'Function return value guarantee might be missing (semantic analysis)'
    };
    return messages[concept] || 'Potential problem detected (semantic analysis)';
  }
}

/**
 * @internal
 * LRU Cache for embeddings to avoid recalculating same text
 */
class EmbeddingCache {
  private cache: LRUCache<string, number[]>;
  private maxSize: number;
  // Phase 3.2: Cache hit rate monitoring
  private hits: number = 0;
  private misses: number = 0;

  constructor(maxSize: number = 1000) {
    this.maxSize = maxSize;
    this.cache = new LRUCache<string, number[]>({
      max: maxSize,
      updateAgeOnGet: true,
    });
  }

  /**
   * Hash function for text (simple hash for cache key)
   */
  private hash(text: string): string {
    // Simple hash function - in production might want to use crypto
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(36);
  }

  /**
   * Get embedding from cache or return null
   */
  get(text: string): number[] | undefined {
    const key = this.hash(text);
    const value = this.cache.get(key);
    // Phase 3.2: Track cache hits/misses
    if (value !== undefined) {
      this.hits++;
    } else {
      this.misses++;
    }
    return value;
  }

  /**
   * Store embedding in cache
   */
  set(text: string, embedding: number[]): void {
    const key = this.hash(text);
    this.cache.set(key, embedding);
  }

  /**
   * Check if embedding exists in cache
   */
  has(text: string): boolean {
    const key = this.hash(text);
    return this.cache.has(key);
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Clear cache
   */
  clear(): void {
    this.cache.clear();
    // Phase 3.2: Reset hit rate stats
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Phase 3.2: Get cache hit rate statistics
   */
  getHitRate(): { hits: number; misses: number; hitRate: number } {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? this.hits / total : 0;
    return { hits: this.hits, misses: this.misses, hitRate };
  }
}

/**
 * @internal
 * LRU Cache for similarity calculations to avoid recalculating same text pairs
 * Order-independent: similarity(text1, text2) === similarity(text2, text1)
 */
class SimilarityCache {
  private cache: LRUCache<string, number>;
  private maxSize: number;
  // Phase 3.2: Cache hit rate monitoring
  private hits: number = 0;
  private misses: number = 0;

  constructor(maxSize: number = 1000) {
    this.maxSize = maxSize;
    this.cache = new LRUCache<string, number>({
      max: maxSize,
      updateAgeOnGet: true,
    });
  }

  /**
   * Hash function for text (simple hash for cache key)
   * Used to avoid delimiter collision in cache keys
   */
  private hashText(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(36);
  }

  /**
   * Get cache key for two texts (order-independent)
   * Uses hash to prevent delimiter collision when text contains special characters
   */
  private getCacheKey(text1: string, text2: string): string {
    // Hash texts first to prevent delimiter collision
    const hash1 = this.hashText(text1);
    const hash2 = this.hashText(text2);
    // Normalize order to ensure text1,text2 === text2,text1
    const [h1, h2] = [hash1, hash2].sort();
    return `${h1}:${h2}`;
  }

  /**
   * Get similarity from cache or return undefined
   */
  get(text1: string, text2: string): number | undefined {
    const key = this.getCacheKey(text1, text2);
    const value = this.cache.get(key);
    // Phase 3.2: Track cache hits/misses
    if (value !== undefined) {
      this.hits++;
    } else {
      this.misses++;
    }
    return value;
  }

  /**
   * Store similarity in cache
   */
  set(text1: string, text2: string, similarity: number): void {
    const key = this.getCacheKey(text1, text2);
    this.cache.set(key, similarity);
  }

  /**
   * Check if similarity exists in cache
   */
  has(text1: string, text2: string): boolean {
    const key = this.getCacheKey(text1, text2);
    return this.cache.has(key);
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Clear cache
   */
  clear(): void {
    this.cache.clear();
    // Phase 3.2: Reset hit rate stats
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Phase 3.2: Get cache hit rate statistics
   */
  getHitRate(): { hits: number; misses: number; hitRate: number } {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? this.hits / total : 0;
    return { hits: this.hits, misses: this.misses, hitRate };
  }
}

/**
 * @internal
 * Semantic analysis using embeddings (optional feature)
 * Uses @xenova/transformers for local embedding calculation
 */
// Import types for @xenova/transformers (type-only, package may not be installed)
import type { FeatureExtractionPipeline } from '@xenova/transformers';

export class SemanticAnalyzer {
  private enabled: boolean;
  private model: FeatureExtractionPipeline | null = null;
  private modelLoading: Promise<FeatureExtractionPipeline> | null = null;
  private cache: EmbeddingCache;
  private similarityCache: SimilarityCache;
  private modelName: string;
  private timeoutMs: number;

  constructor() {
    // Check if explicitly enabled via environment variable
    const explicitEnabled = (process.env.ENABLE_SEMANTIC_ANALYSIS || '').toLowerCase();
    
    // Auto-enable if package is available (unless explicitly disabled)
    // If ENABLE_SEMANTIC_ANALYSIS is not set, try to auto-detect
    if (explicitEnabled === 'true') {
      this.enabled = true;
    } else if (explicitEnabled === 'false') {
      this.enabled = false;
    } else {
      // Auto-detect: try to check if @xenova/transformers is available
      // We'll attempt to load it lazily, so for now we enable it
      // If loading fails later, it will be disabled gracefully
      this.enabled = true; // Auto-enable, will be disabled if package not available
    }
    
    this.modelName = process.env.SEMANTIC_MODEL_NAME || 'Xenova/all-MiniLM-L6-v2';
    const cacheSize = parseInt(process.env.SEMANTIC_CACHE_SIZE || '1000', 10);
    this.timeoutMs = parseInt(process.env.SEMANTIC_TIMEOUT_MS || '5000', 10);
    this.cache = new EmbeddingCache(cacheSize);
    this.similarityCache = new SimilarityCache(cacheSize);
  }

  /**
   * Check if semantic analysis is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Lazy load the model (only when needed)
   */
  private async ensureModelLoaded(): Promise<boolean> {
    if (this.model) {
      return true;
    }

    if (!this.enabled) {
      return false;
    }

    // If model is already loading, wait for it
    if (this.modelLoading) {
      try {
        await this.modelLoading;
        return this.model !== null;
      } catch {
        return false;
      }
    }

    // Start loading model
    try {
      this.modelLoading = this.loadModel();
      this.model = await this.modelLoading;
      return this.model !== null;
    } catch (error) {
      // If package is not available, silently disable (auto-detection failed)
      // Only warn if explicitly enabled
      const explicitEnabled = (process.env.ENABLE_SEMANTIC_ANALYSIS || '').toLowerCase();
      if (explicitEnabled === 'true') {
        ErrorHandler.logWarning('Failed to load semantic analysis model:', error);
      }
      this.enabled = false; // Disable on failure
      return false;
    }
  }

  /**
   * Load the transformers model
   */
  private async loadModel(): Promise<FeatureExtractionPipeline> {
    try {
      // Dynamic import to make it optional
      // @ts-ignore - Optional dependency, may not be installed
      const { pipeline } = await import('@xenova/transformers');
      return await pipeline('feature-extraction', this.modelName);
    } catch (error) {
      // Module not available or loading failed
      throw new Error(`Semantic analysis model not available: ${ErrorHandler.getErrorMessage(error)}`);
    }
  }

  /**
   * Calculate embedding for text (with caching)
   */
  private async getEmbedding(text: string): Promise<number[] | null> {
    if (!this.enabled) {
      return null;
    }

    // Check cache first
    if (this.cache.has(text)) {
      return this.cache.get(text)!;
    }

    // Ensure model is loaded
    if (!(await this.ensureModelLoaded())) {
      return null;
    }

    try {
      // Ensure model is not null (should be guaranteed by ensureModelLoaded, but TypeScript needs explicit check)
      if (!this.model) {
        return null;
      }

      // Calculate embedding with timeout
      const embeddingPromise = this.model(text, {
        pooling: 'mean',
        normalize: true,
      });

      const timeoutPromise = new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), this.timeoutMs);
      });

      const result = await Promise.race([embeddingPromise, timeoutPromise]);

      if (!result || !result.data) {
        return null;
      }

      // Convert to array if needed
      const embedding = Array.isArray(result.data) ? result.data : Array.from(result.data);
      
      // Cache the embedding
      this.cache.set(text, embedding);
      
      return embedding;
    } catch (error) {
      ErrorHandler.logWarning('Failed to calculate embedding:', error);
      return null;
    }
  }

  /**
   * Calculate cosine similarity between two texts
   * Returns null if semantic analysis is disabled or fails
   * Uses similarity cache to avoid recalculating same pairs
   */
  async calculateSimilarity(text1: string, text2: string): Promise<number | null> {
    if (!this.enabled) {
      return null;
    }

    // Check cache first
    if (this.similarityCache.has(text1, text2)) {
      return this.similarityCache.get(text1, text2)!;
    }

    const emb1 = await this.getEmbedding(text1);
    const emb2 = await this.getEmbedding(text2);

    if (!emb1 || !emb2) {
      return null;
    }

    // Calculate cosine similarity
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < emb1.length; i++) {
      dotProduct += emb1[i] * emb2[i];
      norm1 += emb1[i] * emb1[i];
      norm2 += emb2[i] * emb2[i];
    }

    // Defensive check: prevent division by zero and handle invalid values
    const denominator = Math.sqrt(norm1) * Math.sqrt(norm2);
    if (denominator === 0 || !isFinite(denominator)) {
      // If either embedding has zero norm, return 0 similarity
      return 0;
    }

    const similarity = dotProduct / denominator;
    
    // Defensive check: handle NaN and Infinity
    if (!isFinite(similarity) || isNaN(similarity)) {
      return 0;
    }
    
    const clampedSimilarity = Math.max(0, Math.min(1, similarity)); // Clamp between 0 and 1
    
    // Cache the result
    this.similarityCache.set(text1, text2, clampedSimilarity);
    
    return clampedSimilarity;
  }

  /**
   * Detect semantic contradiction between two texts
   * Returns null if semantic analysis is disabled or fails
   */
  async detectContradiction(text1: string, text2: string): Promise<{
    isContradiction: boolean;
    confidence: number;
    reason: string;
  } | null> {
    if (!this.enabled) {
      return null;
    }

    const similarity = await this.calculateSimilarity(text1, text2);
    if (similarity === null) {
      return null;
    }

    // High similarity but opposite meaning indicators
    const lowerText1 = text1.toLowerCase();
    const lowerText2 = text2.toLowerCase();

    // Check for explicit contradiction patterns
    const contradictionPatterns = [
      { pattern1: /\b(should|must|always|never)\s+/, pattern2: /\b(should|must)\s+not\b/ },
      { pattern1: /\b(is|are)\s+(true|correct|right|good)\b/, pattern2: /\b(is|are)\s+(false|wrong|incorrect|bad)\b/ },
      { pattern1: /\b(always|never)\b/, pattern2: /\b(sometimes|occasionally|rarely)\b/ },
    ];

    let hasContradictionPattern = false;
    for (const { pattern1, pattern2 } of contradictionPatterns) {
      if (pattern1.test(lowerText1) && pattern2.test(lowerText2)) {
        hasContradictionPattern = true;
        break;
      }
      if (pattern1.test(lowerText2) && pattern2.test(lowerText1)) {
        hasContradictionPattern = true;
        break;
      }
    }

    // If high similarity but contradiction patterns exist, likely contradiction
    if (similarity > SIMILARITY_THRESHOLDS.MEDIUM && hasContradictionPattern) {
      return {
        isContradiction: true,
        confidence: similarity * 0.9, // High confidence
        reason: 'High semantic similarity with explicit contradiction patterns',
      };
    }

    // If very low similarity, might be different topics (not contradiction)
    if (similarity < SIMILARITY_THRESHOLDS.VERY_LOW) {
      return {
        isContradiction: false,
        confidence: 1 - similarity,
        reason: 'Low semantic similarity suggests different topics',
      };
    }

    // Medium similarity, no clear contradiction
    return {
      isContradiction: false,
      confidence: 0.5,
      reason: 'Moderate similarity, no clear contradiction detected',
    };
  }

  /**
   * Find semantic connections between thoughts
   * Returns array of connections with similarity scores
   * Optimized with batch processing for better performance
   */
  async findSemanticConnections(thoughts: ThoughtData[]): Promise<Array<{
    thought1: number;
    thought2: number;
    similarity: number;
    relationship: string;
  }>> {
    if (!this.enabled || thoughts.length < 2) {
      return [];
    }

    const connections: Array<{
      thought1: number;
      thought2: number;
      similarity: number;
      relationship: string;
    }> = [];

    // Collect all similarity calculation promises (batch processing)
    const similarityPromises: Array<Promise<{
      i: number;
      j: number;
      similarity: number | null;
    }>> = [];

    for (let i = 0; i < thoughts.length; i++) {
      for (let j = i + 1; j < thoughts.length; j++) {
        similarityPromises.push(
          this.calculateSimilarity(
            thoughts[i].thought,
            thoughts[j].thought
          ).then(similarity => ({ i, j, similarity }))
        );
      }
    }

    // Wait for all similarity calculations in parallel
    const results = await Promise.allSettled(similarityPromises);

    // Process results
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { i, j, similarity } = result.value;
        
        if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.LOW) {
          // Determine relationship type
          let relationship = 'related';
          if (similarity > SIMILARITY_THRESHOLDS.EXTREME) {
            relationship = 'very_similar';
          } else if (similarity > SIMILARITY_THRESHOLDS.HIGH) {
            relationship = 'similar';
          } else if (similarity > SIMILARITY_THRESHOLDS.MEDIUM) {
            relationship = 'related';
          }

          connections.push({
            thought1: thoughts[i].thoughtNumber,
            thought2: thoughts[j].thoughtNumber,
            similarity,
            relationship,
          });
        }
      }
      // Ignore rejected promises (errors are handled in calculateSimilarity)
    }

    // Sort by similarity (highest first)
    connections.sort((a, b) => b.similarity - a.similarity);

    // Limit to top 5 connections
    return connections.slice(0, 5);
  }

  /**
   * Unload model to free memory
   */
  unloadModel(): void {
    this.model = null;
    this.modelLoading = null;
    this.cache.clear();
    this.similarityCache.clear();
  }
}

export class SequentialThinkingServer {
  // LRU Cache for thought history with max 1000 thoughts
  private thoughtHistoryCache: LRUCache<number, ThoughtData>;
  // Pinned thoughts that should never be evicted (revised/branched thoughts)
  // Stored separately to prevent eviction
  private pinnedThoughts: Map<number, ThoughtData> = new Map();
  private branches: Record<string, ThoughtData[]> = {};
  private disableThoughtLogging: boolean;
  // Warnings accumulated during processing (cleared on each processThought call)
  private processingWarnings: string[] = [];
  private thoughtAnalyzer: ThoughtAnalyzer;
  private questionGenerator: QuestionGenerator;
  private connectionAnalyzer: ConnectionAnalyzer;

  private investigationSuggester: InvestigationSuggester;
  private thoughtEvaluator: ThoughtEvaluator;
  private strategicAdvisor: StrategicAdvisor;
  private verificationPlanner: VerificationPlanner;
  private problemDetector: ProblemDetector;
  private semanticAnalyzer: SemanticAnalyzer;
  private goalTracker: GoalTracker;
  private thoughtFlowAnalyzer: ThoughtFlowAnalyzer;

  // Enforcement features for deeper thinking
  private enforcementLevel: EnforcementLevel;
  // Retry tracker: thoughtNumber -> retry count
  private retryTracker: Map<number, number> = new Map();
  // Maximum retries allowed per thought
  private static readonly MAX_RETRIES = 2;
  // Depth threshold for enforcement
  private static readonly DEPTH_THRESHOLD = 60;
  // Quality thresholds for enforcement levels
  private static readonly QUALITY_THRESHOLD_MEDIUM = 50;
  private static readonly QUALITY_THRESHOLD_STRICT = 60;

  // Maximum safe thought number to prevent cache overflow and memory issues
  // Set to 10x cache size to allow for growth but prevent extreme values
  private static readonly MAX_SAFE_THOUGHT_NUMBER = 10000;
  
  // Maximum pinned thoughts to prevent memory leak
  // Set to 2x cache size to allow for revisions and branches
  private static readonly MAX_PINNED_THOUGHTS = 2000;
  
  // Maximum branches to prevent memory leak
  private static readonly MAX_BRANCHES = 100;
  
  // Maximum total branch thoughts across all branches
  private static readonly MAX_BRANCH_THOUGHTS = 1000;
  
  // Limit for tracking history fields (assumptions, verificationSteps, potentialProblems)
  // Only check recent thoughts to maintain performance
  private static readonly HISTORY_TRACKING_LIMIT = 10;

  constructor(maxThoughts: number = 1000, enforcementLevel: EnforcementLevel = 'medium') {
    this.disableThoughtLogging = (process.env.DISABLE_THOUGHT_LOGGING || "").toLowerCase() === "true";
    this.thoughtHistoryCache = new LRUCache<number, ThoughtData>({
      max: maxThoughts,
      updateAgeOnGet: true, // Mark as recently used when accessed
    });
    this.thoughtAnalyzer = new ThoughtAnalyzer();
    this.semanticAnalyzer = new SemanticAnalyzer();
    this.questionGenerator = new QuestionGenerator(this.semanticAnalyzer);
    this.connectionAnalyzer = new ConnectionAnalyzer(this.semanticAnalyzer);
    this.investigationSuggester = new InvestigationSuggester();
    this.thoughtEvaluator = new ThoughtEvaluator(this.semanticAnalyzer);
    this.strategicAdvisor = new StrategicAdvisor();
    this.verificationPlanner = new VerificationPlanner(this.semanticAnalyzer);
    this.problemDetector = new ProblemDetector(this.semanticAnalyzer);
    this.goalTracker = new GoalTracker(this.semanticAnalyzer);
    this.thoughtFlowAnalyzer = new ThoughtFlowAnalyzer(this.semanticAnalyzer);
    // Enforcement level from constructor or environment variable
    const envLevel = (process.env.ENFORCEMENT_LEVEL || '').toLowerCase();
    if (envLevel === 'soft' || envLevel === 'medium' || envLevel === 'strict') {
      this.enforcementLevel = envLevel;
    } else {
      this.enforcementLevel = enforcementLevel;
    }
  }

  /**
   * Sets the enforcement level dynamically
   */
  setEnforcementLevel(level: EnforcementLevel): void {
    this.enforcementLevel = level;
  }

  /**
   * Gets the current enforcement level
   */
  getEnforcementLevel(): EnforcementLevel {
    return this.enforcementLevel;
  }

  /**
   * Validates thought input and returns validation result
   * Checks revision, branch, and duplicate thoughtNumber
   */
  private validateThoughtInput(input: ThoughtData): ValidationResult {
    // Validate revision: isRevision=true requires revisesThought to be specified
    if (input.isRevision === true && input.revisesThought === undefined) {
      return {
        isValid: false,
        errorResponse: {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: `isRevision is true but revisesThought is not specified`,
              status: 'failed',
              thoughtNumber: input.thoughtNumber
            }, null, 2)
          }],
          isError: true
        }
      };
    }

    // Validate revision: check if the thought being revised exists in history
    if (input.isRevision && input.revisesThought !== undefined) {
      if (!this.hasThoughtInHistory(input.revisesThought)) {
        return {
          isValid: false,
          errorResponse: {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                error: `Cannot revise thought ${input.revisesThought}: it does not exist in history`,
                status: 'failed',
                thoughtNumber: input.thoughtNumber,
                revisesThought: input.revisesThought
              }, null, 2)
            }],
            isError: true
          }
        };
      }
    }

    // Validate branch: check if the branch source thought exists in history
    // Note: branchId is optional - if missing, it will be auto-generated later
    if (input.branchFromThought !== undefined) {
      // Defensive check: branchFromThought must be >= 1 (Zod already validates this, but defensive)
      if (input.branchFromThought < 1) {
        return {
          isValid: false,
          errorResponse: {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                error: `branchFromThought must be >= 1, got ${input.branchFromThought}`,
                status: 'failed',
                thoughtNumber: input.thoughtNumber,
                branchFromThought: input.branchFromThought
              }, null, 2)
            }],
            isError: true
          }
        };
      }
      
      if (!this.hasThoughtInHistory(input.branchFromThought)) {
        return {
          isValid: false,
          errorResponse: {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                error: `Cannot create branch from thought ${input.branchFromThought}: it does not exist in history`,
                status: 'failed',
                thoughtNumber: input.thoughtNumber,
                branchFromThought: input.branchFromThought
              }, null, 2)
            }],
            isError: true
          }
        };
      }
    }

    // Check for duplicate thoughtNumber
    if (this.hasThoughtInHistory(input.thoughtNumber)) {
      // If not a revision, duplicate thoughtNumber is an error
      if (!input.isRevision) {
        return {
          isValid: false,
          errorResponse: {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                error: `Duplicate thoughtNumber ${input.thoughtNumber} without isRevision flag`,
                status: 'failed',
                thoughtNumber: input.thoughtNumber
              }, null, 2)
            }],
            isError: true
          }
        };
      }
      
      // If revision, check that revisesThought matches thoughtNumber (logical consistency)
      // Note: This is a strict validation - in practice, revisions might have different numbers
      // But if same number is used, revisesThought should match for consistency
      if (input.isRevision && input.revisesThought !== undefined && input.revisesThought !== input.thoughtNumber) {
        // This is allowed but might indicate a logical issue
        // We allow it but could log a warning in the future
      }
    }

    return { isValid: true };
  }

  /**
   * Processes input data: creates a copy, normalizes totalThoughts, auto-generates branchId,
   * and auto-fixes duplicate thoughtNumber by setting isRevision flag
   * Returns a processed copy without mutating the original input
   */
  private processInputData(input: ThoughtData): ThoughtData {
    // Defensive check: input should not be null or undefined
    if (!input) {
      throw new Error('Input cannot be null or undefined');
    }

    // Boundary check: prevent extremely large thoughtNumber values
    if (input.thoughtNumber > SequentialThinkingServer.MAX_SAFE_THOUGHT_NUMBER) {
      throw new Error(
        `thoughtNumber ${input.thoughtNumber} exceeds maximum safe value ${SequentialThinkingServer.MAX_SAFE_THOUGHT_NUMBER}`
      );
    }

    if (input.totalThoughts > SequentialThinkingServer.MAX_SAFE_THOUGHT_NUMBER) {
      throw new Error(
        `totalThoughts ${input.totalThoughts} exceeds maximum safe value ${SequentialThinkingServer.MAX_SAFE_THOUGHT_NUMBER}`
      );
    }

    // Create a copy of input to avoid mutating the original object
    // Adjust totalThoughts if thoughtNumber exceeds it
    const processedInput: ThoughtData = {
      ...input,
      totalThoughts: input.thoughtNumber > input.totalThoughts
        ? input.thoughtNumber
        : input.totalThoughts
    };

    // Auto-fix: If same thoughtNumber already exists in history and isRevision is not set,
    // automatically set isRevision=true and revisesThought=thoughtNumber
    // This prevents "Duplicate thoughtNumber without isRevision flag" errors
    if (this.hasThoughtInHistory(processedInput.thoughtNumber) && !processedInput.isRevision) {
      processedInput.isRevision = true;
      processedInput.revisesThought = processedInput.thoughtNumber;
    }

    // Auto-generate branchId if branchFromThought is provided but branchId is missing
    // This makes branch creation easier - users only need to specify branchFromThought
    // Uses timestamp to prevent collision when same branchFromThought and thoughtNumber are used
    if (processedInput.branchFromThought !== undefined && !processedInput.branchId) {
      processedInput.branchId = `branch-${processedInput.branchFromThought}-${processedInput.thoughtNumber}-${Date.now()}`;
    }

    return processedInput;
  }

  /**
   * Collects assumptions from recent thought history
   * Filters by semantic relevance to current thought
   * @param history - All thoughts from history
   * @param currentThought - Current thought text for relevance filtering
   * @returns Array of relevant assumptions with their thought numbers
   */
  private async collectAssumptionsFromHistory(
    history: ThoughtData[],
    currentThought: string
  ): Promise<Array<{ assumption: string; thoughtNumber: number }>> {
    if (!history || history.length === 0) {
      return [];
    }

    // Limit to recent thoughts for performance
    const recentThoughts = history.length > SequentialThinkingServer.HISTORY_TRACKING_LIMIT
      ? history.slice(-SequentialThinkingServer.HISTORY_TRACKING_LIMIT)
      : history;

    const collected: Array<{ assumption: string; thoughtNumber: number }> = [];

    // Collect all assumptions from recent thoughts
    for (const thought of recentThoughts) {
      if (thought.assumptions && thought.assumptions.length > 0) {
        for (const assumption of thought.assumptions) {
          collected.push({
            assumption,
            thoughtNumber: thought.thoughtNumber
          });
        }
      }
    }

    // If semantic analyzer is enabled, filter by relevance
    if (this.semanticAnalyzer?.isEnabled() && collected.length > 0) {
      try {
        const relevanceChecks = collected.map(async (item) => {
          const similarity = await this.semanticAnalyzer!.calculateSimilarity(
            item.assumption,
            currentThought
          );
          return { ...item, relevance: similarity };
        });

        const results = await Promise.allSettled(relevanceChecks);
        const relevant = results
          .filter((r): r is PromiseFulfilledResult<typeof collected[0] & { relevance: number | null }> => 
            r.status === 'fulfilled' && 
            r.value.relevance !== null && 
            r.value.relevance >= SIMILARITY_THRESHOLDS.LOW
          )
          .map(r => ({ assumption: r.value.assumption, thoughtNumber: r.value.thoughtNumber }));

        // Limit to max 5 most relevant assumptions
        return relevant.slice(0, 5);
      } catch {
        // If semantic filtering fails, return all (fallback)
        return collected.slice(0, 5);
      }
    }

    // Return all if semantic analyzer not enabled (limit to 5)
    return collected.slice(0, 5);
  }

  /**
   * Collects verification steps from recent thought history
   * Filters by semantic relevance to current thought
   * @param history - All thoughts from history
   * @param currentThought - Current thought text for relevance filtering
   * @returns Array of relevant verification steps with their thought numbers
   */
  private async collectVerificationStepsFromHistory(
    history: ThoughtData[],
    currentThought: string
  ): Promise<Array<{ step: string; thoughtNumber: number }>> {
    if (!history || history.length === 0) {
      return [];
    }

    // Limit to recent thoughts for performance
    const recentThoughts = history.length > SequentialThinkingServer.HISTORY_TRACKING_LIMIT
      ? history.slice(-SequentialThinkingServer.HISTORY_TRACKING_LIMIT)
      : history;

    const collected: Array<{ step: string; thoughtNumber: number }> = [];

    // Collect all verification steps from recent thoughts
    for (const thought of recentThoughts) {
      if (thought.verificationSteps && thought.verificationSteps.length > 0) {
        for (const step of thought.verificationSteps) {
          collected.push({
            step,
            thoughtNumber: thought.thoughtNumber
          });
        }
      }
    }

    // If semantic analyzer is enabled, filter by relevance
    if (this.semanticAnalyzer?.isEnabled() && collected.length > 0) {
      try {
        const relevanceChecks = collected.map(async (item) => {
          const similarity = await this.semanticAnalyzer!.calculateSimilarity(
            item.step,
            currentThought
          );
          return { ...item, relevance: similarity };
        });

        const results = await Promise.allSettled(relevanceChecks);
        const relevant = results
          .filter((r): r is PromiseFulfilledResult<typeof collected[0] & { relevance: number | null }> => 
            r.status === 'fulfilled' && 
            r.value.relevance !== null && 
            r.value.relevance >= SIMILARITY_THRESHOLDS.LOW
          )
          .map(r => ({ step: r.value.step, thoughtNumber: r.value.thoughtNumber }));

        // Limit to max 5 most relevant steps
        return relevant.slice(0, 5);
      } catch {
        // If semantic filtering fails, return all (fallback)
        return collected.slice(0, 5);
      }
    }

    // Return all if semantic analyzer not enabled (limit to 5)
    return collected.slice(0, 5);
  }

  /**
   * Collects potential problems from recent thought history
   * Filters by semantic relevance to current thought
   * @param history - All thoughts from history
   * @param currentThought - Current thought text for relevance filtering
   * @returns Array of relevant potential problems with their thought numbers
   */
  private async collectProblemsFromHistory(
    history: ThoughtData[],
    currentThought: string
  ): Promise<Array<{ problem: string; thoughtNumber: number }>> {
    if (!history || history.length === 0) {
      return [];
    }

    // Limit to recent thoughts for performance
    const recentThoughts = history.length > SequentialThinkingServer.HISTORY_TRACKING_LIMIT
      ? history.slice(-SequentialThinkingServer.HISTORY_TRACKING_LIMIT)
      : history;

    const collected: Array<{ problem: string; thoughtNumber: number }> = [];

    // Collect all potential problems from recent thoughts
    for (const thought of recentThoughts) {
      if (thought.potentialProblems && thought.potentialProblems.length > 0) {
        for (const problem of thought.potentialProblems) {
          collected.push({
            problem,
            thoughtNumber: thought.thoughtNumber
          });
        }
      }
    }

    // If semantic analyzer is enabled, filter by relevance
    if (this.semanticAnalyzer?.isEnabled() && collected.length > 0) {
      try {
        const relevanceChecks = collected.map(async (item) => {
          const similarity = await this.semanticAnalyzer!.calculateSimilarity(
            item.problem,
            currentThought
          );
          return { ...item, relevance: similarity };
        });

        const results = await Promise.allSettled(relevanceChecks);
        const relevant = results
          .filter((r): r is PromiseFulfilledResult<typeof collected[0] & { relevance: number | null }> => 
            r.status === 'fulfilled' && 
            r.value.relevance !== null && 
            r.value.relevance >= SIMILARITY_THRESHOLDS.LOW
          )
          .map(r => ({ problem: r.value.problem, thoughtNumber: r.value.thoughtNumber }));

        // Limit to max 5 most relevant problems
        return relevant.slice(0, 5);
      } catch {
        // If semantic filtering fails, return all (fallback)
        return collected.slice(0, 5);
      }
    }

    // Return all if semantic analyzer not enabled (limit to 5)
    return collected.slice(0, 5);
  }

  /**
   * Generates all analysis data for a thought
   * Extracts keywords, topics, and runs all analyzers
   */
  private async generateAnalysis(
    thought: ThoughtData,
    allThoughts: ThoughtData[]
  ): Promise<AnalysisResult> {
    // Defensive checks
    if (!thought) {
      throw new Error('Thought cannot be null or undefined');
    }
    
    if (!thought.thought || thought.thought.trim().length === 0) {
      // Return minimal analysis for empty thought
      return {
        keywords: [],
        topics: [],
        contextualQuestions: [],
        missingConnections: [],
        investigationSuggestions: [],
        potentialContradictions: [],
        semanticConnections: [],
        semanticContradictions: [],
        thoughtQuality: {
          qualityScore: 0,
          coherenceScore: 0,
          depthScore: 0,
          feedback: 'Empty thought provided'
        },
        strategicAdvice: [],
        verificationPlan: {
          needsVerification: false,
          verificationSteps: [],
          confidenceScore: 0
        },
        suggestedProblems: [],
        goalTracking: {
          originalGoal: 'No goal identified',
          currentProgress: 0,
          missingSteps: [],
          goalAlignment: 0,
          estimatedThoughtsRemaining: thought.totalThoughts
        },
        thoughtFlow: {
          isLogicalProgression: false,
          flowScore: 0,
          jumpedTopics: false,
          suggestedNextFocus: 'Provide a thought to begin analysis.',
          thinkingPhase: 'understanding'
        },
        enforcement: {
          accepted: false,
          qualityThreshold: 0,
          reason: 'Empty thought provided',
          requiredActions: ['Provide a meaningful thought to analyze'],
          retryCount: 0,
          maxRetries: SequentialThinkingServer.MAX_RETRIES
        },
        depthEnforcement: {
          isDeepEnough: false,
          depthThreshold: SequentialThinkingServer.DEPTH_THRESHOLD,
          currentDepth: 0,
          forcedQuestions: ['Please provide a thought with actual content to analyze.']
        },
        criticalChallenge: {
          challengeRequired: false,
          currentPhase: 'understanding',
          counterArguments: [],
          alternativeViews: []
        }
      };
    }
    
    if (!allThoughts) {
      allThoughts = [];
    }

    // ============================================================
    // PHASE 1: Synchronous preprocessing (must run first)
    // Keywords and topics are needed by Questions and Problems
    // ============================================================
    const keywords = this.thoughtAnalyzer.extractKeywords(thought.thought);
    const topics = this.thoughtAnalyzer.detectTopics(thought.thought);

    // ============================================================
    // PHASE 1.5: Collect history fields for enhanced analysis
    // Collect assumptions, verificationSteps, and problems from recent history
    // ============================================================
    const [historyAssumptions, historyVerificationSteps, historyProblems] = await Promise.all([
      this.collectAssumptionsFromHistory(allThoughts, thought.thought),
      this.collectVerificationStepsFromHistory(allThoughts, thought.thought),
      this.collectProblemsFromHistory(allThoughts, thought.thought)
    ]);

    // Merge current thought's assumptions with history assumptions
    const allAssumptions = [
      ...(thought.assumptions || []),
      ...historyAssumptions.map(item => item.assumption)
    ];

    // Merge current thought's problems with history problems
    const allProblems = [
      ...(thought.potentialProblems || []),
      ...historyProblems.map(item => item.problem)
    ];

    // ============================================================
    // PHASE 2: Parallel analysis execution
    // All independent analyzers run simultaneously for better performance
    // and temporal consistency (all see the same snapshot)
    // ============================================================
    
    // Default values for error fallback
    const defaultQuality: ThoughtQuality = {
      qualityScore: 0,
      coherenceScore: 0,
      depthScore: 0,
      feedback: 'Evaluation failed'
    };
    
    const defaultGoalTracking: GoalTracking = {
      originalGoal: 'Unable to extract goal',
      currentProgress: 0,
      missingSteps: [],
      goalAlignment: 0,
      estimatedThoughtsRemaining: thought.totalThoughts - thought.thoughtNumber
    };
    
    const defaultThoughtFlow: ThoughtFlow = {
      isLogicalProgression: true,
      flowScore: 50,
      jumpedTopics: false,
      suggestedNextFocus: 'Continue with your analysis.',
      thinkingPhase: 'analysis'
    };

    // Run all independent analyzers in parallel using Promise.allSettled
    // This ensures one failure doesn't block others and all use the same data snapshot
    const parallelResults = await Promise.allSettled([
      // 0: Questions Generator (depends on keywords, topics, now includes history assumptions/problems)
      this.questionGenerator.generateContextualQuestions(
        keywords,
        topics,
        thought.thought,
        allThoughts,
        allProblems.length > 0 ? allProblems : undefined,
        allAssumptions.length > 0 ? allAssumptions : undefined,
        historyAssumptions.length > 0 ? historyAssumptions : undefined,
        historyProblems.length > 0 ? historyProblems : undefined
      ),
      // 1: Connection Analyzer (independent)
      this.connectionAnalyzer.findMissingConnections(allThoughts),
      // 2: Investigation Suggester (independent, sync wrapped)
      Promise.resolve(this.investigationSuggester.suggestMissingTopics(allThoughts)),
      // 3: Contradiction Detector (independent)
      this.detectContradictions(allThoughts),
      // 4: Thought Evaluator (independent)
      this.thoughtEvaluator.evaluateThought(thought, allThoughts),
      // 5: Strategic Advisor (independent, sync wrapped)
      Promise.resolve(this.strategicAdvisor.generateAdvice(allThoughts, thought)),
      // 6: Semantic Connections (conditional, independent)
      this.semanticAnalyzer.isEnabled() && allThoughts.length > 1
        ? this.semanticAnalyzer.findSemanticConnections(allThoughts)
        : Promise.resolve([]),
      // 7: Problem Detector (depends on keywords, topics, now includes history problems)
      this.problemDetector.detectPotentialProblems(
        thought.thought,
        keywords,
        topics,
        thought.potentialProblems,
        allThoughts,
        historyProblems.length > 0 ? historyProblems : undefined
      ),
      // 8: Goal Tracker (independent)
      this.goalTracker.trackGoal(thought, allThoughts),
      // 9: Thought Flow Analyzer (independent)
      this.thoughtFlowAnalyzer.analyzeFlow(thought, allThoughts)
    ]);

    // ============================================================
    // PHASE 3: Extract results with error handling
    // Each result is either fulfilled or rejected
    // ============================================================
    
    // Helper function to extract result or log warning and return default
    const extractResult = <T>(
      result: PromiseSettledResult<T>,
      defaultValue: T,
      warningMessage: string
    ): T => {
      if (result.status === 'fulfilled') {
        return result.value;
      }
      ErrorHandler.logWarning(warningMessage, result.reason);
      return defaultValue;
    };

    // Extract all results with proper error handling
    const contextualQuestions = extractResult<string[]>(
      parallelResults[0] as PromiseSettledResult<string[]>,
      [],
      'Contextual questions generation failed:'
    );

    const missingConnections = extractResult<MissingConnection[]>(
      parallelResults[1] as PromiseSettledResult<MissingConnection[]>,
      [],
      'Missing connections detection failed:'
    );

    const investigationSuggestions = extractResult<InvestigationSuggestion[]>(
      parallelResults[2] as PromiseSettledResult<InvestigationSuggestion[]>,
      [],
      'Investigation suggestions failed:'
    );

    const potentialContradictions = extractResult<Contradiction[]>(
      parallelResults[3] as PromiseSettledResult<Contradiction[]>,
      [],
      'Contradiction detection failed:'
    );

    const thoughtQuality = extractResult<ThoughtQuality>(
      parallelResults[4] as PromiseSettledResult<ThoughtQuality>,
      defaultQuality,
      'Thought quality evaluation failed:'
    );

    const strategicAdvice = extractResult<string[]>(
      parallelResults[5] as PromiseSettledResult<string[]>,
      [],
      'Strategic advice generation failed:'
    );

    const semanticConnections = extractResult<Array<{
      thought1: number;
      thought2: number;
      similarity: number;
      relationship: string;
    }>>(
      parallelResults[6] as PromiseSettledResult<Array<{
        thought1: number;
        thought2: number;
        similarity: number;
        relationship: string;
      }>>,
      [],
      'Semantic analysis failed:'
    );

    const suggestedProblems = extractResult<string[]>(
      parallelResults[7] as PromiseSettledResult<string[]>,
      [],
      'Problem detection failed:'
    );

    const goalTracking = extractResult<GoalTracking>(
      parallelResults[8] as PromiseSettledResult<GoalTracking>,
      defaultGoalTracking,
      'Goal tracking failed:'
    );

    const thoughtFlow = extractResult<ThoughtFlow>(
      parallelResults[9] as PromiseSettledResult<ThoughtFlow>,
      defaultThoughtFlow,
      'Thought flow analysis failed:'
    );

    // Semantic contradictions kept empty for backward compatibility
    // (contradictions are merged into potentialContradictions in detectContradictions)
    const semanticContradictions: Array<{
      thought1: number;
      thought2: number;
      similarity: number;
      confidence: number;
      reason: string;
    }> = [];

    // ============================================================
    // PHASE 4: Dependent operations (must run after parallel phase)
    // Verification plan depends on contradictions and problems results
    // ============================================================
    
    let verificationPlan: VerificationPlan;
    try {
      verificationPlan = this.verificationPlanner.createPlan(thought, allThoughts, historyVerificationSteps);
      
      // Enhancement: Add contradiction verification if contradictions found
      if (potentialContradictions.length > 0 && !verificationPlan.verificationSteps.some(s => s.includes('contradiction'))) {
        verificationPlan.needsVerification = true;
        verificationPlan.verificationSteps.push(`Resolve ${potentialContradictions.length} potential contradiction(s) before proceeding.`);
        verificationPlan.confidenceScore = Math.max(0, verificationPlan.confidenceScore - 10);
      }
      
      // Enhancement: Add detected problems to verification plan
      if (suggestedProblems.length > 0 && !verificationPlan.verificationSteps.some(s => s.includes('detected problems'))) {
        verificationPlan.needsVerification = true;
        verificationPlan.verificationSteps.push(`Address ${suggestedProblems.length} auto-detected problem(s): ${suggestedProblems.slice(0, 2).join(', ')}${suggestedProblems.length > 2 ? '...' : ''}`);
        verificationPlan.confidenceScore = Math.max(0, verificationPlan.confidenceScore - 5);
      }
    } catch (error) {
      ErrorHandler.logWarning('Verification plan creation failed:', error);
      verificationPlan = {
        needsVerification: false,
        verificationSteps: [],
        confidenceScore: 0
      };
    }

    // ============================================================
    // PHASE 5: Enforcement features for deeper thinking
    // ============================================================
    
    // 5.1: Enforcement check based on quality
    const enforcement = this.createEnforcementResult(thought, thoughtQuality);
    
    // 5.2: Depth enforcement for shallow thoughts
    const depthEnforcement = this.createDepthEnforcement(thoughtQuality);
    
    // 5.3: Critical challenge for solution/conclusion phases
    const criticalChallenge = this.createCriticalChallenge(thoughtFlow, thought);

    // ============================================================
    // PHASE 6: Build and return result
    // ============================================================
    const result: AnalysisResult = {
      keywords,
      topics,
      contextualQuestions,
      missingConnections,
      investigationSuggestions,
      potentialContradictions,
      semanticConnections,
      semanticContradictions,
      thoughtQuality,
      strategicAdvice,
      verificationPlan,
      suggestedProblems,
      goalTracking,
      thoughtFlow,
      enforcement,
      depthEnforcement,
      criticalChallenge
    };

    return result;
  }

  /**
   * Creates enforcement result based on quality score and enforcement level
   */
  private createEnforcementResult(thought: ThoughtData, quality: ThoughtQuality): EnforcementResult {
    const retryCount = this.retryTracker.get(thought.thoughtNumber) || 0;
    
    // Minimum content requirements
    const MIN_WORD_COUNT = 5;
    const MIN_CHAR_COUNT = 20;
    const wordCount = thought.thought.trim().split(/\s+/).length;
    const charCount = thought.thought.trim().length;
    const isTooShort = wordCount < MIN_WORD_COUNT || charCount < MIN_CHAR_COUNT;
    
    // Determine quality threshold based on enforcement level
    let qualityThreshold = 0;
    if (this.enforcementLevel === 'medium') {
      qualityThreshold = SequentialThinkingServer.QUALITY_THRESHOLD_MEDIUM;
    } else if (this.enforcementLevel === 'strict') {
      qualityThreshold = SequentialThinkingServer.QUALITY_THRESHOLD_STRICT;
    }
    
    // Reject if too short (regardless of quality score) unless max retries reached
    const meetsQuality = quality.qualityScore >= qualityThreshold;
    const meetsLength = !isTooShort;
    const accepted = (meetsQuality && meetsLength) || retryCount >= SequentialThinkingServer.MAX_RETRIES;
    
    const result: EnforcementResult = {
      accepted,
      qualityThreshold,
      retryCount,
      maxRetries: SequentialThinkingServer.MAX_RETRIES
    };
    
    if (!accepted && retryCount < SequentialThinkingServer.MAX_RETRIES) {
      result.requiredActions = [];
      
      // Check for too short thoughts first
      if (isTooShort) {
        result.reason = `Thought is too short (${wordCount} words, ${charCount} chars). Minimum: ${MIN_WORD_COUNT} words, ${MIN_CHAR_COUNT} chars.`;
        result.requiredActions.push('Provide more detailed analysis');
        result.requiredActions.push('Explain your reasoning thoroughly');
        result.requiredActions.push('Include specific observations or findings');
      } else {
        result.reason = `Thought quality (${quality.qualityScore}) is below threshold (${qualityThreshold}). Please provide deeper analysis.`;
        
        if (quality.depthScore < 60) {
          result.requiredActions.push('Explain WHY this is your conclusion');
          result.requiredActions.push('Provide specific examples or evidence');
        }
        if (quality.coherenceScore < 60) {
          result.requiredActions.push('Connect this thought to previous analysis');
          result.requiredActions.push('Ensure logical flow from previous points');
        }
        if (quality.qualityScore < 50) {
          result.requiredActions.push('Consider alternative perspectives');
          result.requiredActions.push('Address potential counterarguments');
        }
      }
      
      // Increment retry counter
      this.retryTracker.set(thought.thoughtNumber, retryCount + 1);
    }
    
    return result;
  }

  /**
   * Creates depth enforcement for shallow thoughts
   */
  private createDepthEnforcement(quality: ThoughtQuality): DepthEnforcement {
    const isDeepEnough = quality.depthScore >= SequentialThinkingServer.DEPTH_THRESHOLD;
    
    const forcedQuestions: string[] = [];
    
    if (!isDeepEnough) {
      forcedQuestions.push('WHY do you believe this? What evidence supports it?');
      forcedQuestions.push('HOW would this work in practice? Walk through the steps.');
      forcedQuestions.push('WHAT IF this is wrong? What would be the consequences?');
      forcedQuestions.push('What are the EDGE CASES you haven\'t considered?');
    }
    
    return {
      isDeepEnough,
      depthThreshold: SequentialThinkingServer.DEPTH_THRESHOLD,
      currentDepth: quality.depthScore,
      forcedQuestions
    };
  }

  /**
   * Creates critical challenge for solution/conclusion phases
   */
  private createCriticalChallenge(flow: ThoughtFlow, thought: ThoughtData): CriticalChallenge {
    const criticalPhases = ['solution', 'conclusion'];
    const challengeRequired = criticalPhases.includes(flow.thinkingPhase);
    
    const counterArguments: string[] = [];
    const alternativeViews: string[] = [];
    
    if (challengeRequired) {
      counterArguments.push('What if your solution is completely wrong? What symptoms would you see?');
      counterArguments.push('What is the strongest argument AGAINST your conclusion?');
      counterArguments.push('What assumptions are you making that might be false?');
      
      alternativeViews.push('How would someone who disagrees with you approach this problem?');
      alternativeViews.push('Is there a simpler solution you might have overlooked?');
      alternativeViews.push('What would a domain expert say about your approach?');
    }
    
    return {
      challengeRequired,
      currentPhase: flow.thinkingPhase,
      counterArguments,
      alternativeViews
    };
  }

  /**
   * Builds response object from thought and analysis data
   * Handles base response and optional fields conditionally
   */
  private async buildResponse(
    thought: ThoughtData,
    analysis: AnalysisResult,
    allThoughts: ThoughtData[]
  ): Promise<ProcessThoughtResponse> {
    // Defensive checks
    if (!thought) {
      throw new Error('Thought cannot be null or undefined');
    }
    
    if (!analysis) {
      throw new Error('Analysis cannot be null or undefined');
    }
    
    if (!allThoughts) {
      allThoughts = [];
    }

    // Build base response
    // Use allThoughts.length instead of calling getAllThoughtsFromHistory() again
    // (allThoughts already comes from getAllThoughtsFromHistory() in processThought)
    const response: ProcessThoughtResponse = {
      thoughtNumber: thought.thoughtNumber,
      totalThoughts: thought.totalThoughts,
      nextThoughtNeeded: thought.nextThoughtNeeded,
      branches: Object.keys(this.branches || {}),
      thoughtHistoryLength: allThoughts.length
    };

    // Add optional fields conditionally (with defensive checks)
    if (analysis.contextualQuestions && analysis.contextualQuestions.length > 0) {
      response.contextualQuestions = analysis.contextualQuestions;
    }

    if (analysis.missingConnections && analysis.missingConnections.length > 0) {
      response.missingConnections = analysis.missingConnections;
    }

    if (analysis.investigationSuggestions && analysis.investigationSuggestions.length > 0) {
      response.investigationSuggestions = analysis.investigationSuggestions;
    }

    if (analysis.potentialContradictions && analysis.potentialContradictions.length > 0) {
      response.potentialContradictions = analysis.potentialContradictions;
    }

    if (analysis.semanticConnections && analysis.semanticConnections.length > 0) {
      response.semanticConnections = analysis.semanticConnections;
    }

    if (analysis.semanticContradictions && analysis.semanticContradictions.length > 0) {
      response.semanticContradictions = analysis.semanticContradictions;
    }

    // Add superhuman analysis fields (always present)
    response.thoughtQuality = analysis.thoughtQuality;
    response.strategicAdvice = analysis.strategicAdvice;
    response.verificationPlan = analysis.verificationPlan;

    // Add user-provided problems if any
    if (thought.potentialProblems && thought.potentialProblems.length > 0) {
      response.userProvidedProblems = thought.potentialProblems;
    }

    // Add suggested problems if any (hybrid approach: only if user didn't provide)
    if (analysis.suggestedProblems && analysis.suggestedProblems.length > 0) {
      response.suggestedProblems = analysis.suggestedProblems;
    }

    // Add validation checkpoint if this is the final thought
    if (!thought.nextThoughtNeeded) {
      try {
        // Pass analysis to avoid re-calling detectContradictions (optimization)
        const validationCheckpoint = await this.generateValidationCheckpoint(allThoughts, analysis);
        const analysisSummary = this.generateAnalysisSummary(allThoughts);
        response.validationCheckpoint = validationCheckpoint;
        response.analysisSummary = analysisSummary;
      } catch (error) {
        ErrorHandler.logWarning('Validation checkpoint generation failed:', error);
        // Continue without validation checkpoint
      }
    }

    // Add warnings if any were accumulated during processing
    if (this.processingWarnings.length > 0) {
      response.warnings = [...this.processingWarnings];
    }

    // Add goal tracking and thought flow
    response.goalTracking = analysis.goalTracking;
    response.thoughtFlow = analysis.thoughtFlow;

    // Add enforcement features (always present for transparency)
    response.enforcement = analysis.enforcement;
    
    // Add depth enforcement only if depth is below threshold
    if (!analysis.depthEnforcement.isDeepEnough) {
      response.depthEnforcement = analysis.depthEnforcement;
    }
    
    // Add critical challenge only if in solution/conclusion phase
    if (analysis.criticalChallenge.challengeRequired) {
      response.criticalChallenge = analysis.criticalChallenge;
    }

    return response;
  }

  /**
   * Formats response object into the expected return format
   * Converts ProcessThoughtResponse to the API response format
   */
  private formatResponse(response: ProcessThoughtResponse): {
    content: Array<{ type: "text"; text: string }>;
  } {
    if (!response) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: 'Response cannot be null or undefined',
            status: 'failed'
          }, null, 2)
        }]
      };
    }

    try {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify(response, null, 2)
        }]
      };
    } catch (error) {
      // Handle circular reference or other JSON.stringify errors
      ErrorHandler.logWarning('JSON stringify failed:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: 'Failed to format response',
            thoughtNumber: response.thoughtNumber,
            totalThoughts: response.totalThoughts,
            status: 'failed',
            message: error instanceof Error ? error.message : String(error)
          }, null, 2)
        }]
      };
    }
  }

  /**
   * Pins related thoughts (revision source, branch source) to prevent eviction
   * Moves thoughts from cache to pinned if they exist in cache
   * This is a state mutation operation
   */
  private pinRelatedThoughts(input: ThoughtData, processedInput: ThoughtData): void {
    // Pin the thought being revised to prevent it from being evicted
    if (processedInput.isRevision && processedInput.revisesThought !== undefined) {
      const revisedThought = this.getThoughtFromHistory(processedInput.revisesThought);
      if (revisedThought) {
        // Check pinned thoughts limit before adding
        if (this.pinnedThoughts.size >= SequentialThinkingServer.MAX_PINNED_THOUGHTS) {
          const warningMsg = `Pinned thoughts limit reached (${this.pinnedThoughts.size}/${SequentialThinkingServer.MAX_PINNED_THOUGHTS}). Evicting oldest pinned thought.`;
          ErrorHandler.logWarning(warningMsg, new Error(warningMsg));
          this.processingWarnings.push(warningMsg);
          // Evict oldest pinned thought (first in Map)
          const firstKey = this.pinnedThoughts.keys().next().value;
          if (firstKey !== undefined) {
            this.pinnedThoughts.delete(firstKey);
          }
        }
        
        // Move from cache to pinned if it's in cache
        if (this.thoughtHistoryCache.has(processedInput.revisesThought)) {
          this.thoughtHistoryCache.delete(processedInput.revisesThought);
        }
        this.pinnedThoughts.set(processedInput.revisesThought, revisedThought);
      }
    }

    // Pin the branch source thought if this is a branch
    if (processedInput.branchFromThought !== undefined) {
      const branchSource = this.getThoughtFromHistory(processedInput.branchFromThought);
      if (branchSource) {
        // Check pinned thoughts limit before adding
        if (this.pinnedThoughts.size >= SequentialThinkingServer.MAX_PINNED_THOUGHTS) {
          const warningMsg = `Pinned thoughts limit reached (${this.pinnedThoughts.size}/${SequentialThinkingServer.MAX_PINNED_THOUGHTS}). Evicting oldest pinned thought.`;
          ErrorHandler.logWarning(warningMsg, new Error(warningMsg));
          this.processingWarnings.push(warningMsg);
          // Evict oldest pinned thought (first in Map)
          const firstKey = this.pinnedThoughts.keys().next().value;
          if (firstKey !== undefined) {
            this.pinnedThoughts.delete(firstKey);
          }
        }
        
        // Move from cache to pinned if it's in cache
        if (this.thoughtHistoryCache.has(processedInput.branchFromThought)) {
          this.thoughtHistoryCache.delete(processedInput.branchFromThought);
        }
        this.pinnedThoughts.set(processedInput.branchFromThought, branchSource);
      }
    }
  }

  /**
   * Stores thought in cache/pinned and tracks branches
   * Also handles logging if enabled
   * This is a state mutation operation
   */
  private storeThought(thought: ThoughtData): void {
    // Store a copy in cache to avoid reference sharing issues
    // If this thought is a revision and the revised thought is already pinned,
    // keep the revised thought pinned and store the revising thought in cache
    if (thought.isRevision && thought.revisesThought !== undefined && this.pinnedThoughts.has(thought.revisesThought)) {
      // The revised thought is pinned, store the revising thought in cache
      this.thoughtHistoryCache.set(thought.thoughtNumber, { ...thought });
    } else if (this.pinnedThoughts.has(thought.thoughtNumber)) {
      // If this thought is already pinned, keep it pinned instead
      this.pinnedThoughts.set(thought.thoughtNumber, { ...thought });
    } else {
      this.thoughtHistoryCache.set(thought.thoughtNumber, { ...thought });
    }

    // Track branches if this is a branch
    if (thought.branchFromThought && thought.branchId) {
      // Check branches limit
      if (Object.keys(this.branches).length >= SequentialThinkingServer.MAX_BRANCHES) {
        const warningMsg = `Branches limit reached (${Object.keys(this.branches).length}/${SequentialThinkingServer.MAX_BRANCHES}). New branch was not tracked.`;
        ErrorHandler.logWarning(warningMsg, new Error(warningMsg));
        this.processingWarnings.push(warningMsg);
        // Skip branch tracking if limit reached
      } else {
        if (!this.branches[thought.branchId]) {
          this.branches[thought.branchId] = [];
        }
        
        // Check total branch thoughts limit
        const totalBranchThoughts = Object.values(this.branches).reduce((sum, branch) => sum + branch.length, 0);
        if (totalBranchThoughts >= SequentialThinkingServer.MAX_BRANCH_THOUGHTS) {
          const warningMsg = `Branch thoughts limit reached (${totalBranchThoughts}/${SequentialThinkingServer.MAX_BRANCH_THOUGHTS}). Thought was not added to branch.`;
          ErrorHandler.logWarning(warningMsg, new Error(warningMsg));
          this.processingWarnings.push(warningMsg);
          // Skip branch tracking if limit reached
        } else {
          // Store a separate copy in branches to avoid reference sharing
          this.branches[thought.branchId].push({ ...thought });
        }
      }
    }

    // Log thought if logging is enabled
    if (!this.disableThoughtLogging) {
      const formattedThought = this.formatThought(thought);
      console.error(formattedThought);
    }

    // Monitor memory usage periodically (every 100 thoughts)
    if (thought.thoughtNumber % 100 === 0) {
      this.logMemoryStatsIfNeeded();
    }
  }

  /**
   * Clears all thought history (cache, pinned thoughts, and branches)
   * Used when starting a new analysis session
   */
  private clearCache(): void {
    this.thoughtHistoryCache.clear();
    this.pinnedThoughts.clear();
    this.branches = {};
  }

  /**
   * Gets memory usage statistics for monitoring
   * Returns cache size, pinned thoughts size, branches count, and total branch thoughts
   */
  private getMemoryStats(): {
    cacheSize: number;
    pinnedThoughtsSize: number;
    branchesCount: number;
    totalBranchThoughts: number;
    totalThoughts: number;
    cacheLimit: number;
    pinnedLimit: number;
    branchesLimit: number;
    branchThoughtsLimit: number;
  } {
    const totalBranchThoughts = Object.values(this.branches).reduce((sum, branch) => sum + branch.length, 0);
    return {
      cacheSize: this.thoughtHistoryCache.size,
      pinnedThoughtsSize: this.pinnedThoughts.size,
      branchesCount: Object.keys(this.branches).length,
      totalBranchThoughts,
      totalThoughts: this.thoughtHistoryCache.size + this.pinnedThoughts.size,
      cacheLimit: this.thoughtHistoryCache.max,
      pinnedLimit: SequentialThinkingServer.MAX_PINNED_THOUGHTS,
      branchesLimit: SequentialThinkingServer.MAX_BRANCHES,
      branchThoughtsLimit: SequentialThinkingServer.MAX_BRANCH_THOUGHTS
    };
  }

  /**
   * Logs memory usage statistics if approaching limits
   * Called periodically to monitor memory usage
   */
  private logMemoryStatsIfNeeded(): void {
    const stats = this.getMemoryStats();
    const pinnedUsagePercent = (stats.pinnedThoughtsSize / stats.pinnedLimit) * 100;
    const branchesUsagePercent = (stats.branchesCount / stats.branchesLimit) * 100;
    const branchThoughtsUsagePercent = (stats.totalBranchThoughts / stats.branchThoughtsLimit) * 100;

    // Log warning if approaching limits (80% threshold)
    if (pinnedUsagePercent >= 80 || branchesUsagePercent >= 80 || branchThoughtsUsagePercent >= 80) {
      ErrorHandler.logWarning('Memory usage approaching limits:', {
        pinnedThoughts: `${stats.pinnedThoughtsSize}/${stats.pinnedLimit} (${pinnedUsagePercent.toFixed(1)}%)`,
        branches: `${stats.branchesCount}/${stats.branchesLimit} (${branchesUsagePercent.toFixed(1)}%)`,
        branchThoughts: `${stats.totalBranchThoughts}/${stats.branchThoughtsLimit} (${branchThoughtsUsagePercent.toFixed(1)}%)`
      });
    }
  }

  /**
   * Detects if this is the start of a new analysis session
   * Criteria:
   * - thoughtNumber = 1
   * - isRevision = false
   * - branchFromThought is not set (not branching from existing thought)
   * 
   * When thoughtNumber=1 and it's not a revision or branch, it's ALWAYS a new analysis.
   * The previous gap threshold logic was flawed - it caused history pollution between sessions.
   */
  private isNewAnalysisStart(input: ThoughtData): boolean {
    // Must be thought 1 and not a revision and not a branch
    if (input.thoughtNumber !== 1 || input.isRevision === true) {
      return false;
    }

    // If this is a branch from an existing thought, don't clear cache
    if (input.branchFromThought !== undefined) {
      return false;
    }

    // Get all current thoughts
    const allThoughts = this.getAllThoughtsFromHistory();
    
    // If cache is empty, this is definitely a new analysis
    if (allThoughts.length === 0) {
      return true;
    }

    // thoughtNumber=1, not revision, not branch, but cache has data
    // This means a NEW analysis is starting - clear the old one
    // The old gap threshold logic was WRONG - it caused history pollution
    return true;
  }

  /**
   * Checks if a thought with the given thoughtNumber exists in history
   */
  private hasThoughtInHistory(thoughtNumber: number): boolean {
    return this.thoughtHistoryCache.has(thoughtNumber) || this.pinnedThoughts.has(thoughtNumber);
  }

  /**
   * Gets a thought from history by thoughtNumber
   * This access will mark the thought as "recently used" in the LRU cache (if not pinned)
   */
  private getThoughtFromHistory(thoughtNumber: number): ThoughtData | undefined {
    // Check pinned thoughts first
    if (this.pinnedThoughts.has(thoughtNumber)) {
      return this.pinnedThoughts.get(thoughtNumber);
    }
    // Then check cache (this will mark as recently used)
    return this.thoughtHistoryCache.get(thoughtNumber);
  }

  /**
   * Gets all thoughts from history as an array (for analysis methods)
   * Note: entries() does NOT mark items as "recently used" in LRU cache
   * Only get() calls mark items as recently used (when updateAgeOnGet is true)
   * Optimized to O(n) complexity using Set for duplicate checking
   */
  private getAllThoughtsFromHistory(): ThoughtData[] {
    const thoughts: ThoughtData[] = [];
    const seenThoughtNumbers = new Set<number>();
    
    // Add all thoughts from cache (entries() does not mark as recently used)
    for (const [key, value] of this.thoughtHistoryCache.entries()) {
      thoughts.push(value);
      seenThoughtNumbers.add(key);
    }
    
    // Add all pinned thoughts (only if not already seen)
    // Using Set for O(1) lookup instead of O(n) array.some()
    for (const [key, value] of this.pinnedThoughts.entries()) {
      if (!seenThoughtNumbers.has(key)) {
        thoughts.push(value);
        seenThoughtNumbers.add(key);
      }
    }
    
    return thoughts;
  }

  /**
   * Detects potential contradictions in thought history
   * Uses hybrid approach: keyword-based pattern matching with optional semantic enhancement
   * Excludes revisions and branches (these are intentional changes, not contradictions)
   * 
   * @param history - Array of all thoughts in the history
   * @returns Promise resolving to array of detected contradictions (max 3)
   * 
   * @remarks
   * - Uses keyword-based pattern matching as fallback
   * - If semantic analysis is enabled, uses SemanticAnalyzer.detectContradiction() for context-aware detection
   * - Prevents duplicates between keyword and semantic detection
   * - Filters out revisions and branches (intentional changes, not contradictions)
   */
  private async detectContradictions(history: ThoughtData[]): Promise<Contradiction[]> {
    // Defensive check
    if (!history) {
      history = [];
    }

    const contradictions: Contradiction[] = [];

    // 1. Keyword-based detection (existing logic)
    const keywordContradictions = this.detectKeywordContradictions(history);
    contradictions.push(...keywordContradictions);

    // 2. Assumptions-specific contradiction detection
    if (contradictions.length < 3 && history.length > 1) {
      try {
        const assumptionContradictions = await this.detectAssumptionContradictions(history);
        for (const assumptionContradiction of assumptionContradictions) {
          // Avoid duplicates
          const isDuplicate = contradictions.some(c => 
            (c.thought1 === assumptionContradiction.thought1 && 
             c.thought2 === assumptionContradiction.thought2) ||
            (c.thought1 === assumptionContradiction.thought2 && 
             c.thought2 === assumptionContradiction.thought1)
          );
          
          if (!isDuplicate) {
            contradictions.push(assumptionContradiction);
            // Early exit if limit reached
            if (contradictions.length >= 3) {
              break;
            }
          }
        }
      } catch (error) {
        // Silent fail, continue with other detection methods
        ErrorHandler.logWarning('Assumption contradiction detection failed:', error);
      }
    }

    // 3. Semantic enhancement (if enabled)
    if (contradictions.length < 3 && this.semanticAnalyzer.isEnabled() && history.length > 1) {
      try {
        const semanticContradictions = await this.detectSemanticContradictions(history);
        
        // Merge semantic contradictions with existing
        for (const semanticContradiction of semanticContradictions) {
          // Avoid duplicates
          const isDuplicate = contradictions.some(c => 
            (c.thought1 === semanticContradiction.thought1 && 
             c.thought2 === semanticContradiction.thought2) ||
            (c.thought1 === semanticContradiction.thought2 && 
             c.thought2 === semanticContradiction.thought1)
          );
          
          if (!isDuplicate) {
            contradictions.push({
              thought1: semanticContradiction.thought1,
              thought2: semanticContradiction.thought2,
              description: `Semantic contradiction: ${semanticContradiction.reason}`
            });
            // Early exit if limit reached
            if (contradictions.length >= 3) {
              break;
            }
          }
        }
      } catch (error) {
        // Silent fail, continue with keyword-based only
        ErrorHandler.logWarning('Semantic contradiction detection failed:', error);
      }
    }

    return (contradictions || []).slice(0, 3); // Limit to 3 contradictions
  }

  /**
   * Detects contradictions using keyword-based pattern matching
   * Extracted from original detectContradictions logic for code organization
   * 
   * Performance: O(n²) complexity - for large histories (>1000 thoughts), 
   * consider limiting to recent N thoughts or implementing early exit
   * 
   * @param history - Array of all thoughts in the history
   * @returns Array of detected contradictions using pattern matching
   */
  private detectKeywordContradictions(history: ThoughtData[]): Contradiction[] {
    const contradictions: Contradiction[] = [];
    const MAX_CONTRADICTIONS = 3; // Early exit optimization

    // Simple pattern-based contradiction detection
    for (let i = 0; i < history.length; i++) {
      // Early exit if we already found enough contradictions
      if (contradictions.length >= MAX_CONTRADICTIONS) {
        break;
      }
      for (let j = i + 1; j < history.length; j++) {
        // Early exit if we already found enough contradictions
        if (contradictions.length >= MAX_CONTRADICTIONS) {
          break;
        }
        const t1 = history[i];
        const t2 = history[j];

        // Skip if should skip contradiction check
        if (this.shouldSkipContradictionCheck(t1, t2)) {
          continue;
        }

        const thought1 = t1.thought.toLowerCase();
        const thought2 = t2.thought.toLowerCase();

        // Check for explicit contradictions
        const contradictionPatterns = [
          { pattern1: /\b(is|are)\s+(true|correct|right)\b/, pattern2: /\b(is|are)\s+(false|wrong|incorrect)\b/ },
          { pattern1: /\b(should|must)\s+/, pattern2: /\b(should|must)\s+not\b/ },
          { pattern1: /\b(always|never)\s+/, pattern2: /\b(sometimes|occasionally)\s+/ }
        ];

        for (const { pattern1, pattern2 } of contradictionPatterns) {
          if (pattern1.test(thought1) && pattern2.test(thought2)) {
            // Check if they're talking about the same thing (simple check)
            const commonWords = thought1.split(/\s+/).filter(w =>
              w.length > 3 && thought2.includes(w)
            );
            if (commonWords.length > 0) {
              contradictions.push({
                thought1: t1.thoughtNumber,
                thought2: t2.thoughtNumber,
                description: `Potential contradiction between thought ${t1.thoughtNumber} and ${t2.thoughtNumber}`
              });
              break;
            }
          }
        }
      }
    }

    return contradictions;
  }

  /**
   * Detects contradictions in assumptions across thought history
   * Compares assumptions from different thoughts to find contradictions
   * 
   * @param history - Array of all thoughts in the history
   * @returns Promise resolving to array of assumption contradictions
   * 
   * @remarks
   * - Limits to recent 20 thoughts for performance
   * - Uses semantic similarity to detect contradictory assumptions
   * - Only checks thoughts that have assumptions field
   */
  private async detectAssumptionContradictions(history: ThoughtData[]): Promise<Contradiction[]> {
    const contradictions: Contradiction[] = [];
    const MAX_CONTRADICTIONS = 3; // Early exit optimization

    // Limit to recent thoughts for performance (last 20 thoughts)
    const recentThoughts = history.slice(-20).filter(t => t.assumptions && t.assumptions.length > 0);
    
    if (recentThoughts.length < 2) {
      return contradictions;
    }

    // If semantic analyzer is enabled, use semantic similarity
    if (this.semanticAnalyzer?.isEnabled()) {
      try {
        // Compare assumptions between all thought pairs
        const contradictionPromises: Array<Promise<{
          i: number;
          j: number;
          assumption1: string;
          assumption2: string;
          similarity: number | null;
        }>> = [];

        for (let i = 0; i < recentThoughts.length; i++) {
          if (contradictions.length >= MAX_CONTRADICTIONS) {
            break;
          }
          for (let j = i + 1; j < recentThoughts.length; j++) {
            if (contradictions.length >= MAX_CONTRADICTIONS) {
              break;
            }
            
            const t1 = recentThoughts[i];
            const t2 = recentThoughts[j];

            // Skip if revision or branch
            if (this.shouldSkipContradictionCheck(t1, t2)) {
              continue;
            }

            // Compare each assumption from t1 with each assumption from t2
            for (const assumption1 of t1.assumptions || []) {
              for (const assumption2 of t2.assumptions || []) {
                contradictionPromises.push(
                  this.semanticAnalyzer.calculateSimilarity(assumption1, assumption2)
                    .then(similarity => ({ i, j, assumption1, assumption2, similarity }))
                    .catch(() => ({ i, j, assumption1, assumption2, similarity: null }))
                );
              }
            }
          }
        }

        // Wait for all similarity checks in parallel
        const results = await Promise.allSettled(contradictionPromises);

        // Process results: high similarity + contradiction keywords = contradiction
        for (const result of results) {
          if (result.status === 'fulfilled' && contradictions.length < MAX_CONTRADICTIONS) {
            const { i, j, assumption1, assumption2, similarity } = result.value;
            
            if (similarity !== null && similarity > SIMILARITY_THRESHOLDS.MEDIUM) {
              // High similarity means they're about the same thing
              // Now check if they contradict each other
              const lower1 = assumption1.toLowerCase();
              const lower2 = assumption2.toLowerCase();
              
              // Check for contradiction patterns
              const contradictionPatterns = [
                { pattern1: /\b(is|are)\s+(true|correct|right|valid)\b/, pattern2: /\b(is|are)\s+(false|wrong|incorrect|invalid)\b/ },
                { pattern1: /\b(always|never)\s+/, pattern2: /\b(sometimes|might|may|could)\s+/ },
                { pattern1: /\b(should|must)\s+/, pattern2: /\b(should|must)\s+not\b/ }
              ];

              for (const { pattern1, pattern2 } of contradictionPatterns) {
                if ((pattern1.test(lower1) && pattern2.test(lower2)) ||
                    (pattern1.test(lower2) && pattern2.test(lower1))) {
                  // Found contradiction
                  const isDuplicate = contradictions.some(c => 
                    (c.thought1 === recentThoughts[i].thoughtNumber && 
                     c.thought2 === recentThoughts[j].thoughtNumber) ||
                    (c.thought1 === recentThoughts[j].thoughtNumber && 
                     c.thought2 === recentThoughts[i].thoughtNumber)
                  );
                  
                  if (!isDuplicate) {
                    contradictions.push({
                      thought1: recentThoughts[i].thoughtNumber,
                      thought2: recentThoughts[j].thoughtNumber,
                      description: `Assumption contradiction: "${assumption1.substring(0, 50)}..." (thought ${recentThoughts[i].thoughtNumber}) contradicts "${assumption2.substring(0, 50)}..." (thought ${recentThoughts[j].thoughtNumber})`
                    });
                    break; // Found one contradiction for this pair, move on
                  }
                }
              }
            }
          }
        }
      } catch (error) {
        // Silent fail, continue without assumption contradiction detection
        ErrorHandler.logWarning('Assumption contradiction detection failed:', error);
      }
    } else {
      // Fallback: keyword-based assumption contradiction detection
      for (let i = 0; i < recentThoughts.length && contradictions.length < MAX_CONTRADICTIONS; i++) {
        for (let j = i + 1; j < recentThoughts.length && contradictions.length < MAX_CONTRADICTIONS; j++) {
          const t1 = recentThoughts[i];
          const t2 = recentThoughts[j];

          if (this.shouldSkipContradictionCheck(t1, t2)) {
            continue;
          }

          // Compare assumptions using keyword patterns
          for (const assumption1 of t1.assumptions || []) {
            for (const assumption2 of t2.assumptions || []) {
              const lower1 = assumption1.toLowerCase();
              const lower2 = assumption2.toLowerCase();
              
              // Check for contradiction patterns
              const contradictionPatterns = [
                { pattern1: /\b(is|are)\s+(true|correct|right|valid)\b/, pattern2: /\b(is|are)\s+(false|wrong|incorrect|invalid)\b/ },
                { pattern1: /\b(always|never)\s+/, pattern2: /\b(sometimes|might|may|could)\s+/ },
                { pattern1: /\b(should|must)\s+/, pattern2: /\b(should|must)\s+not\b/ }
              ];

              for (const { pattern1, pattern2 } of contradictionPatterns) {
                if ((pattern1.test(lower1) && pattern2.test(lower2)) ||
                    (pattern1.test(lower2) && pattern2.test(lower1))) {
                  // Check if they're about the same thing (simple keyword overlap)
                  const words1 = lower1.split(/\W+/).filter(w => w.length > 3);
                  const words2 = lower2.split(/\W+/).filter(w => w.length > 3);
                  const overlap = words1.filter(w => words2.includes(w));
                  
                  if (overlap.length > 0) {
                    const isDuplicate = contradictions.some(c => 
                      (c.thought1 === t1.thoughtNumber && c.thought2 === t2.thoughtNumber) ||
                      (c.thought1 === t2.thoughtNumber && c.thought2 === t1.thoughtNumber)
                    );
                    
                    if (!isDuplicate) {
                      contradictions.push({
                        thought1: t1.thoughtNumber,
                        thought2: t2.thoughtNumber,
                        description: `Assumption contradiction: "${assumption1.substring(0, 50)}..." (thought ${t1.thoughtNumber}) contradicts "${assumption2.substring(0, 50)}..." (thought ${t2.thoughtNumber})`
                      });
                      break;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    return contradictions.slice(0, MAX_CONTRADICTIONS);
  }

  /**
   * Detects contradictions using semantic analysis
   * Uses SemanticAnalyzer.detectContradiction() for context-aware detection
   * 
   * @param history - Array of all thoughts in the history
   * @returns Promise resolving to array of semantic contradictions with reason
   * 
   * @remarks
   * - Limits to recent 20 thoughts for performance
   * - Uses batch processing for parallel contradiction checks
   * - Filters out revisions and branches using shouldSkipContradictionCheck()
   */
  private async detectSemanticContradictions(history: ThoughtData[]): Promise<Array<{
    thought1: number;
    thought2: number;
    reason: string;
  }>> {
    const contradictions: Array<{
      thought1: number;
      thought2: number;
      reason: string;
    }> = [];

    // Limit to recent thoughts for performance (last 20 thoughts)
    const recentThoughts = history.slice(-20);
    
    // Batch process all thought pairs
    const contradictionPromises: Array<Promise<{
      i: number;
      j: number;
      contradiction: {
        isContradiction: boolean;
        confidence: number;
        reason: string;
      } | null;
    }>> = [];

    for (let i = 0; i < recentThoughts.length; i++) {
      for (let j = i + 1; j < recentThoughts.length; j++) {
        const t1 = recentThoughts[i];
        const t2 = recentThoughts[j];

        // Skip if revision or branch (same logic as keyword-based)
        if (this.shouldSkipContradictionCheck(t1, t2)) {
          continue;
        }

        contradictionPromises.push(
          this.semanticAnalyzer.detectContradiction(
            t1.thought,
            t2.thought
          ).then(contradiction => ({ i, j, contradiction }))
            .catch(() => ({ i, j, contradiction: null }))
        );
      }
    }

    // Wait for all contradiction checks in parallel
    const results = await Promise.allSettled(contradictionPromises);

    // Process results
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { i, j, contradiction } = result.value;
        if (contradiction?.isContradiction && contradiction.confidence > SIMILARITY_THRESHOLDS.MEDIUM) {
          contradictions.push({
            thought1: recentThoughts[i].thoughtNumber,
            thought2: recentThoughts[j].thoughtNumber,
            reason: contradiction.reason
          });
        }
      }
      // Ignore rejected promises
    }

    return contradictions;
  }

  /**
   * Helper method to check if contradiction check should be skipped
   * Revisions and branches are intentional changes, not contradictions
   * 
   * @param t1 - First thought to check
   * @param t2 - Second thought to check
   * @returns True if contradiction check should be skipped (revision or branch)
   */
  private shouldSkipContradictionCheck(t1: ThoughtData, t2: ThoughtData): boolean {
    // Skip if thought1 is a revision of thought2 or vice versa
    // Revisions are intentional changes, not contradictions
    if (t1.isRevision && t1.revisesThought === t2.thoughtNumber) {
      return true;
    }
    if (t2.isRevision && t2.revisesThought === t1.thoughtNumber) {
      return true;
    }

    // Skip if both thoughts are from the same branch
    // Branch thoughts are intentional alternatives, not contradictions
    if (t1.branchFromThought !== undefined && t2.branchFromThought !== undefined) {
      // If they're from the same branch or from different branches of the same source,
      // they're intentional alternatives
      if (t1.branchFromThought === t2.branchFromThought ||
        (t1.branchId && t2.branchId && t1.branchId === t2.branchId)) {
        return true;
      }
    }

    // Skip if one thought is a branch from the other
    // Branching is an intentional alternative approach
    if (t1.branchFromThought === t2.thoughtNumber ||
      t2.branchFromThought === t1.thoughtNumber) {
      return true;
    }

    return false;
  }

  /**
   * Generates validation checkpoint when analysis is complete
   */
  private async generateValidationCheckpoint(history: ThoughtData[], analysis?: AnalysisResult): Promise<ValidationCheckpoint> {
    // Defensive check
    if (!history) {
      history = [];
    }

    const checks: string[] = [];
    let completedChecks = 0;

    // Check for assumptions (using consistent detection method)
    const hasAssumptions = history.some(t => KeywordDetector.hasAssumptions(t));
    if (hasAssumptions) {
      checks.push("✓ Have you verified all assumptions?");
      completedChecks++;
    } else {
      checks.push("Have you identified and verified all assumptions?");
    }

    // Check for edge cases (multi-language: English + Turkish)
    const hasEdgeCaseAnalysis = history.some(t => {
      const lower = t.thought.toLowerCase();
      return lower.includes('edge case') ||
             lower.includes('corner case') ||
             lower.includes('uç durum') ||
             lower.includes('sınır') ||
             lower.includes('hata') ||
             lower.includes('error');
    });
    if (hasEdgeCaseAnalysis) {
      checks.push("✓ Have you checked all edge cases?");
      completedChecks++;
    } else {
      checks.push("Have you checked all edge cases?");
    }

    // Check for dependencies (multi-language: English + Turkish)
    const hasDependencyAnalysis = history.some(t => {
      const lower = t.thought.toLowerCase();
      return lower.includes('dependency') ||
             lower.includes('depend') ||
             /bağımlılı[kğ]/.test(lower) ||
             lower.includes('çağır') ||
             lower.includes('kullan');
    });
    if (hasDependencyAnalysis) {
      checks.push("✓ Have you analyzed all dependencies?");
      completedChecks++;
    } else {
      checks.push("Have you analyzed all dependencies?");
    }

    // Check for potential problems (structured field - consistent with assumptions check)
    const hasPotentialProblems = history.some(t => t.potentialProblems && t.potentialProblems.length > 0);
    if (hasPotentialProblems) {
      checks.push("✓ Have you verified all identified potential problems?");
      completedChecks++;
    } else {
      checks.push("Have you identified and verified all potential problems?");
    }

    // Check for contradictions
    // Use analysis.potentialContradictions if available to avoid re-calling detectContradictions (optimization)
    let contradictions: Contradiction[] = [];
    if (analysis?.potentialContradictions && analysis.potentialContradictions.length > 0) {
      contradictions = analysis.potentialContradictions;
    } else {
      try {
        contradictions = await this.detectContradictions(history);
      } catch (error) {
        ErrorHandler.logWarning('Contradiction detection failed in validation checkpoint:', error);
        checks.push("⚠ Are there any contradictions? (Unable to check)");
      }
    }
    
    if (contradictions.length === 0) {
      checks.push("✓ Are there any contradictions? (None found)");
      completedChecks++;
    } else {
      checks.push(`⚠ Are there any contradictions? (${contradictions.length} potential contradictions found)`);
    }

    // Calculate completeness score (defensive: prevent division by zero)
    const completenessScore = checks.length > 0 
      ? completedChecks / checks.length 
      : 0;

    return {
      summary: "Analysis complete. Before finalizing, verify:",
      requiredChecks: checks,
      completenessScore: Math.round(completenessScore * 100) / 100,
      suggestedFinalThought: completenessScore < 0.8
        ? "Consider reviewing the unchecked items above before finalizing your analysis."
        : undefined
    };
  }

  /**
   * Generates analysis summary
   */
  private generateAnalysisSummary(history: ThoughtData[]): AnalysisSummary {
    // Defensive check
    if (!history) {
      history = [];
    }

    let assumptionsCount = 0;
    let problemsCount = 0;
    let connectionsCount = 0;
    let revisionsCount = 0;

    for (const thought of history) {
      if (thought.assumptions && thought.assumptions.length > 0) {
        assumptionsCount += thought.assumptions.length;
      }
      if (thought.potentialProblems && thought.potentialProblems.length > 0) {
        problemsCount += thought.potentialProblems.length;
      }
      if (thought.connections && thought.connections.length > 0) {
        connectionsCount += thought.connections.length;
      }
      if (thought.isRevision) {
        revisionsCount++;
      }
    }

    return {
      totalThoughts: history.length,
      revisions: revisionsCount,
      branches: Object.keys(this.branches).length,
      assumptionsIdentified: assumptionsCount,
      problemsFound: problemsCount,
      connectionsMade: connectionsCount
    };
  }

  /**
   * Strips ANSI escape codes from a string to get the visible length
   */
  private stripAnsi(str: string): string {
    // Remove ANSI escape codes (e.g., \u001b[33m, \u001b[39m)
    return str.replace(/\u001b\[[0-9;]*m/g, '');
  }

  /**
   * Gets the visible length of a string (without ANSI codes)
   * Handles emoji characters correctly (counts as 1 visible character)
   */
  private getVisibleLength(str: string): number {
    const stripped = this.stripAnsi(str);
    let length = 0;
    for (let i = 0; i < stripped.length; i++) {
      const code = stripped.charCodeAt(i);
      // Check for surrogate pair (emoji characters)
      // High surrogate: 0xD800-0xDBFF, Low surrogate: 0xDC00-0xDFFF
      if (code >= 0xD800 && code <= 0xDBFF && i + 1 < stripped.length) {
        const nextCode = stripped.charCodeAt(i + 1);
        if (nextCode >= 0xDC00 && nextCode <= 0xDFFF) {
          // This is a surrogate pair (emoji), count as 1 character
          length++;
          i++; // Skip the next character
          continue;
        }
      }
      length++;
    }
    return length;
  }

  private formatThought(thoughtData: ThoughtData): string {
    const { thoughtNumber, totalThoughts, thought, isRevision, revisesThought, branchFromThought, branchId } = thoughtData;

    let prefix = '';
    let context = '';

    if (isRevision) {
      prefix = chalk.yellow('🔄 Revision');
      context = ` (revising thought ${revisesThought})`;
    } else if (branchFromThought) {
      prefix = chalk.green('🌿 Branch');
      context = ` (from thought ${branchFromThought}, ID: ${branchId})`;
    } else {
      prefix = chalk.blue('💭 Thought');
      context = '';
    }

    const wrapWidth = 72;

    // simple word-wrapping for visible text (assumes no ANSI in thought)
    const wrap = (text: string, width: number): string[] => {
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const w of words) {
        if (current.length === 0) {
          current = w;
        } else if ((current.length + 1 + w.length) <= width) {
          current += ' ' + w;
        } else {
          lines.push(current);
          current = w;
        }
      }
      if (current.length > 0) lines.push(current);
      return lines;
    };

    const nextLabel = thoughtData.nextThoughtNeeded ? 'YES' : 'NO';
    const header = `${prefix} ${thoughtNumber}/${totalThoughts}   · Next: ${nextLabel}${context}`;

    // wrap thought to desired width
    const wrappedLines = wrap(thought, wrapWidth - 4); // leave some padding inside box

    // Calculate visible lengths (without ANSI codes and with correct emoji handling)
    const visibleHeaderLength = this.getVisibleLength(header);
    const visibleThoughtLength = Math.max(...wrappedLines.map(l => this.getVisibleLength(l)), 0);

    // Border length: max of header and longest wrapped line, plus 4 for padding (│ and spaces)
    const borderLength = Math.max(visibleHeaderLength, visibleThoughtLength) + 4;
    const border = '─'.repeat(borderLength);
    const thoughtPadding = borderLength - 4;

    const thoughtSection = wrappedLines.map(line => `│ ${line.padEnd(thoughtPadding)} │`).join('\n');

    return `
┌${border}┐
│ ${header.padEnd(thoughtPadding)} │
├${border}┤
${thoughtSection}
└${border}┘`;
  }

  public async processThought(input: ThoughtData): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
    try {
      // Clear warnings from previous processing
      this.processingWarnings = [];

      // Check if this is the start of a new analysis session
      // If so, clear the cache to prevent duplicate thoughtNumber errors
      if (this.isNewAnalysisStart(input)) {
        this.clearCache();
      }

      // Process input data first (copy, normalize, auto-generate branchId, auto-fix duplicates)
      // This allows processInputData to auto-fix duplicate thoughtNumber issues
      const processedInput = this.processInputData(input);

      // Validation happens at the tool registration layer via Zod
      // Validate processed input (after auto-fixes)
      const validationResult = this.validateThoughtInput(processedInput);
      if (!validationResult.isValid && validationResult.errorResponse) {
        return validationResult.errorResponse;
      }

      // Pin related thoughts (revision source, branch source) to prevent eviction
      this.pinRelatedThoughts(input, processedInput);

      // Store thought in cache/pinned and track branches
      this.storeThought(processedInput);

      // Get all thoughts from history for analysis (this will mark them as recently used)
      const allThoughts = this.getAllThoughtsFromHistory();

      // Generate all analysis data
      const analysis = await this.generateAnalysis(processedInput, allThoughts);

      // Build response from analysis
      const response = await this.buildResponse(processedInput, analysis, allThoughts);

      return this.formatResponse(response);
    } catch (error) {
      return ErrorHandler.createErrorResponse(error);
    }
  }
}
