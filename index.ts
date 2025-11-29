#!/usr/bin/env node

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { SequentialThinkingServer, ThoughtData } from './lib-compat.js';

// Read version from package.json
// When running from dist/, we need to go up one directory to find package.json
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// If we're in dist/, go up one level to find package.json
const packageJsonPath = __dirname.endsWith('/dist') || __dirname.endsWith('\\dist')
  ? join(__dirname, '..', 'package.json')
  : join(__dirname, 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

/**
 * Validates MCP schema format to prevent common mistakes
 * Checks for: as const usage, z.object() wrapping, and other issues
 */
function validateMcpSchema(schema: any, schemaName: string): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check if schema is wrapped in z.object() (should be plain object literal)
  if (schema && typeof schema === 'object' && 'parse' in schema && 'safeParse' in schema) {
    errors.push(
      `❌ ${schemaName} is wrapped in z.object()! MCP SDK expects ZodRawShape (plain object literal), not ZodObject.`,
      `   Fix: Remove z.object() wrapper, use plain object: { field: z.string(), ... }`
    );
  }

  // Check if schema is readonly (likely from 'as const')
  try {
    // Try to modify a property - if it fails, it's likely readonly
    const testKey = '__mcp_schema_test__';
    const originalValue = (schema as any)[testKey];
    (schema as any)[testKey] = 'test';
    delete (schema as any)[testKey];
    if (originalValue !== undefined) {
      (schema as any)[testKey] = originalValue;
    }
  } catch (error) {
    errors.push(
      `❌ ${schemaName} appears to be readonly (likely from 'as const')! MCP SDK needs mutable object.`,
      `   Fix: Remove 'as const' from schema definition`
    );
  }

  // Check if schema is an object literal (not array, null, etc.)
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    errors.push(
      `❌ ${schemaName} must be a plain object literal, got: ${typeof schema}`
    );
  }

  // Check for common Zod schema patterns
  if (schema && typeof schema === 'object') {
    const hasZodFields = Object.values(schema).some((value: any) => 
      value && typeof value === 'object' && ('parse' in value || 'safeParse' in value)
    );
    
    if (!hasZodFields) {
      warnings.push(
        `⚠️  ${schemaName} doesn't appear to contain Zod schema fields. Make sure you're using z.string(), z.number(), etc.`
      );
    }
  }

  // Log errors (fatal)
  if (errors.length > 0) {
    console.error('\n🚨 MCP SCHEMA VALIDATION ERROR 🚨');
    console.error(`Schema: ${schemaName}`);
    errors.forEach(err => console.error(err));
    console.error('\n💡 This will cause "no tools prompt or resources" error!');
    console.error('💡 MCP SDK expects: { field: z.string(), ... } (plain object, no z.object(), no as const)\n');
    // Don't throw in production, but log clearly
    if (process.env.NODE_ENV !== 'production') {
      console.error('⚠️  Continuing anyway, but tool registration may fail...\n');
    }
  }

  // Log warnings (non-fatal)
  if (warnings.length > 0 && errors.length === 0) {
    console.warn('\n⚠️  MCP SCHEMA VALIDATION WARNING');
    console.warn(`Schema: ${schemaName}`);
    warnings.forEach(warn => console.warn(warn));
    console.warn('');
  }

  // Success message in debug mode
  // NOTE: Use console.error, not console.log, because MCP servers use stdout for JSON-RPC
  // and stderr for logs. console.log writes to stdout and breaks JSON-RPC communication.
  if (errors.length === 0 && warnings.length === 0 && process.env.DEBUG) {
    console.error(`✅ ${schemaName} validation passed`);
  }
}

/**
 * Normalizes arguments to ensure correct types
 * This helps when Cursor's MCP model sends parameters in wrong format
 * (e.g., string "2" instead of number 2, string "true" instead of boolean true)
 */
function normalizeArguments(args: any): any {
  const normalized: any = { ...args };
  
  // Normalize thoughtNumber: string -> number
  if (normalized.thoughtNumber !== undefined) {
    if (typeof normalized.thoughtNumber === 'string') {
      const parsed = parseInt(normalized.thoughtNumber, 10);
      if (!isNaN(parsed)) {
        normalized.thoughtNumber = parsed;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized thoughtNumber: "${args.thoughtNumber}" -> ${parsed}`);
        }
      }
    } else if (typeof normalized.thoughtNumber === 'number' && !Number.isInteger(normalized.thoughtNumber)) {
      normalized.thoughtNumber = Math.floor(normalized.thoughtNumber);
      if (process.env.DEBUG || process.env.MCP_DEBUG) {
        console.error(`[MCP DEBUG] Normalized thoughtNumber: ${args.thoughtNumber} -> ${normalized.thoughtNumber} (float to int)`);
      }
    }
  }
  
  // Normalize totalThoughts: string -> number
  if (normalized.totalThoughts !== undefined) {
    if (typeof normalized.totalThoughts === 'string') {
      const parsed = parseInt(normalized.totalThoughts, 10);
      if (!isNaN(parsed)) {
        normalized.totalThoughts = parsed;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized totalThoughts: "${args.totalThoughts}" -> ${parsed}`);
        }
      }
    } else if (typeof normalized.totalThoughts === 'number' && !Number.isInteger(normalized.totalThoughts)) {
      normalized.totalThoughts = Math.floor(normalized.totalThoughts);
      if (process.env.DEBUG || process.env.MCP_DEBUG) {
        console.error(`[MCP DEBUG] Normalized totalThoughts: ${args.totalThoughts} -> ${normalized.totalThoughts} (float to int)`);
      }
    }
  }
  
  // Normalize nextThoughtNeeded: string -> boolean
  if (normalized.nextThoughtNeeded !== undefined) {
    if (typeof normalized.nextThoughtNeeded === 'string') {
      const lower = normalized.nextThoughtNeeded.toLowerCase();
      if (lower === 'true' || lower === '1') {
        normalized.nextThoughtNeeded = true;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized nextThoughtNeeded: "${args.nextThoughtNeeded}" -> true`);
        }
      } else if (lower === 'false' || lower === '0') {
        normalized.nextThoughtNeeded = false;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized nextThoughtNeeded: "${args.nextThoughtNeeded}" -> false`);
        }
      }
    }
  }
  
  // Normalize optional boolean fields
  const booleanFields = ['isRevision', 'needsMoreThoughts'];
  for (const field of booleanFields) {
    if (normalized[field] !== undefined && typeof normalized[field] === 'string') {
      const lower = normalized[field].toLowerCase();
      if (lower === 'true' || lower === '1') {
        normalized[field] = true;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized ${field}: "${args[field]}" -> true`);
        }
      } else if (lower === 'false' || lower === '0') {
        normalized[field] = false;
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized ${field}: "${args[field]}" -> false`);
        }
      }
    }
  }
  
  // Normalize optional integer fields
  const integerFields = ['revisesThought', 'branchFromThought'];
  for (const field of integerFields) {
    if (normalized[field] !== undefined) {
      if (typeof normalized[field] === 'string') {
        const parsed = parseInt(normalized[field], 10);
        if (!isNaN(parsed)) {
          normalized[field] = parsed;
          if (process.env.DEBUG || process.env.MCP_DEBUG) {
            console.error(`[MCP DEBUG] Normalized ${field}: "${args[field]}" -> ${parsed}`);
          }
        }
      } else if (typeof normalized[field] === 'number' && !Number.isInteger(normalized[field])) {
        normalized[field] = Math.floor(normalized[field]);
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error(`[MCP DEBUG] Normalized ${field}: ${args[field]} -> ${normalized[field]} (float to int)`);
        }
      }
    }
  }
  
  // Normalize array fields - ensure all elements are strings
  const arrayFields = ['assumptions', 'connections', 'potentialProblems', 'verificationSteps'];
  for (const field of arrayFields) {
    if (normalized[field] !== undefined && Array.isArray(normalized[field])) {
      const originalLength = normalized[field].length;
      normalized[field] = normalized[field]
        .map((item: any) => {
          if (typeof item !== 'string') {
            return String(item);
          }
          return item;
        })
        .filter((item: string) => item.length > 0); // Remove empty strings
      
      if (normalized[field].length !== originalLength && (process.env.DEBUG || process.env.MCP_DEBUG)) {
        console.error(`[MCP DEBUG] Normalized ${field}: filtered ${originalLength - normalized[field].length} invalid items`);
      }
    }
  }
  
  return normalized;
}

// Define input schema for type inference
const inputSchema = {
  thought: z.string().describe("Your current thinking step"),
  nextThoughtNeeded: z.boolean().describe("Whether another thought step is needed"),
  thoughtNumber: z.number().int().min(1).describe("Current thought number (numeric value, e.g., 1, 2, 3)"),
  totalThoughts: z.number().int().min(1).describe("Estimated total thoughts needed (numeric value, e.g., 5, 10)"),
  isRevision: z.boolean().optional().describe("Whether this revises previous thinking"),
  revisesThought: z.number().int().min(1).optional().describe("Which thought is being reconsidered"),
  branchFromThought: z.number().int().min(1).optional().describe("Branching point thought number"),
  branchId: z.string().optional().describe("Branch identifier"),
  needsMoreThoughts: z.boolean().optional().describe("If more thoughts are needed"),
  assumptions: z.array(z.string()).optional().describe("Optional but encouraged: List of assumptions you're making (e.g., ['I'm assuming X is always true', 'I'm assuming Y is never null'])"),
  connections: z.array(z.string()).optional().describe("Optional but encouraged: Connections to other thoughts or concepts (e.g., ['This connects to thought 2 because...', 'This relates to X because...'])"),
  potentialProblems: z.array(z.string()).optional().describe("Optional but encouraged: Potential problems or risks you've identified (e.g., ['X could break if Y changes', 'This might fail with null input'])"),
  verificationSteps: z.array(z.string()).optional().describe("Optional but encouraged: Steps to verify your thinking (e.g., ['To verify this, I should check X', 'I need to test Y'])")
};

// Define output schema
const outputSchema = {
  thoughtNumber: z.number(),
  totalThoughts: z.number(),
  nextThoughtNeeded: z.boolean(),
  branches: z.array(z.string()),
  thoughtHistoryLength: z.number(),
  contextualQuestions: z.array(z.string()).optional().describe("Context-aware questions to guide deeper thinking"),
  missingConnections: z.array(z.object({
    connection: z.string(),
    reason: z.string(),
    suggestedInvestigation: z.string()
  })).optional().describe("Missing connections detected in your analysis"),
  investigationSuggestions: z.array(z.object({
    topic: z.string(),
    reason: z.string(),
    suggestedQuestions: z.array(z.string())
  })).optional().describe("Suggested topics for further investigation"),
  potentialContradictions: z.array(z.object({
    thought1: z.number(),
    thought2: z.number(),
    description: z.string()
  })).optional().describe("Potential contradictions detected between thoughts"),
  thoughtQuality: z.object({
    qualityScore: z.number().describe("0-100 score of thought quality"),
    coherenceScore: z.number().describe("0-100 score of logical coherence"),
    depthScore: z.number().describe("0-100 score of analytical depth"),
    feedback: z.string().describe("Feedback on how to improve thinking quality"),
    semanticCoherenceScore: z.number().optional().describe("0-100 semantic coherence score (optional, only if semantic analysis enabled)")
  }).optional().describe("Evaluation of the quality of the current thought"),
  semanticConnections: z.array(z.object({
    thought1: z.number(),
    thought2: z.number(),
    similarity: z.number().describe("0-1 similarity score"),
    relationship: z.string().describe("Type of relationship: very_similar, similar, or related")
  })).optional().describe("Semantic connections between thoughts (optional, only if semantic analysis enabled)"),
  semanticContradictions: z.array(z.object({
    thought1: z.number(),
    thought2: z.number(),
    similarity: z.number().describe("0-1 similarity score"),
    confidence: z.number().describe("0-1 confidence score"),
    reason: z.string().describe("Reason for contradiction detection")
  })).optional().describe("Semantic contradictions detected (optional, only if semantic analysis enabled)"),
  strategicAdvice: z.array(z.string()).optional().describe("High-level strategic advice for the problem-solving process"),
  userProvidedProblems: z.array(z.string()).optional().describe("Potential problems provided by the user in potentialProblems field"),
  suggestedProblems: z.array(z.string()).optional().describe("Auto-detected potential problems (only provided if user didn't supply potentialProblems)"),
  verificationPlan: z.object({
    needsVerification: z.boolean(),
    verificationSteps: z.array(z.string()),
    confidenceScore: z.number().describe("0-100 confidence in current conclusions")
  }).optional().describe("Suggested steps to verify current findings"),
  validationCheckpoint: z.object({
    summary: z.string(),
    requiredChecks: z.array(z.string()),
    completenessScore: z.number(),
    suggestedFinalThought: z.string().optional()
  }).optional().describe("Validation checkpoint when nextThoughtNeeded is false"),
  analysisSummary: z.object({
    totalThoughts: z.number(),
    revisions: z.number(),
    branches: z.number(),
    assumptionsIdentified: z.number(),
    problemsFound: z.number(),
    connectionsMade: z.number()
  }).optional().describe("Summary of the analysis when complete"),
  warnings: z.array(z.string()).optional().describe("Warnings for limit exceeded, silent failures, etc."),
  goalTracking: z.object({
    originalGoal: z.string().describe("The extracted goal from the first thought"),
    currentProgress: z.number().describe("0-1 scale progress toward goal"),
    missingSteps: z.array(z.string()).describe("Steps still needed to reach the goal"),
    goalAlignment: z.number().describe("0-1 alignment score of current thought with goal"),
    estimatedThoughtsRemaining: z.number().describe("Estimated thoughts to completion")
  }).optional().describe("Progress tracking toward the original goal"),
  thoughtFlow: z.object({
    isLogicalProgression: z.boolean().describe("Whether thoughts follow a logical order"),
    flowScore: z.number().describe("0-100 score for thought flow quality"),
    jumpedTopics: z.boolean().describe("Whether the thought jumped to an unrelated topic"),
    suggestedNextFocus: z.string().describe("What the next thought should focus on"),
    thinkingPhase: z.enum(['understanding', 'analysis', 'solution', 'verification', 'conclusion']).describe("Current phase of thinking")
  }).optional().describe("Analysis of the logical flow of thoughts"),
  // Enforcement features for deeper thinking
  enforcement: z.object({
    accepted: z.boolean().describe("Whether the thought passed quality check"),
    qualityThreshold: z.number().describe("The quality threshold used (0, 50, or 60)"),
    reason: z.string().optional().describe("Why the thought was rejected (if rejected)"),
    requiredActions: z.array(z.string()).optional().describe("Actions needed to improve the thought"),
    retryCount: z.number().describe("Current retry count for this thought"),
    maxRetries: z.number().describe("Maximum allowed retries (2)")
  }).optional().describe("Result of quality enforcement check - forces deeper thinking when quality is low"),
  depthEnforcement: z.object({
    isDeepEnough: z.boolean().describe("Whether thought meets depth requirements"),
    depthThreshold: z.number().describe("Depth threshold used (60)"),
    currentDepth: z.number().describe("Current depth score"),
    forcedQuestions: z.array(z.string()).describe("Questions to force deeper thinking")
  }).optional().describe("Depth enforcement - only present when depth is below threshold"),
  criticalChallenge: z.object({
    challengeRequired: z.boolean().describe("Whether challenge is needed based on thinking phase"),
    currentPhase: z.string().describe("Current thinking phase"),
    counterArguments: z.array(z.string()).describe("Counter-arguments to consider"),
    alternativeViews: z.array(z.string()).describe("Alternative perspectives to explore")
  }).optional().describe("Critical challenge for solution/conclusion phases - forces counter-argument thinking")
};

const server = new McpServer({
  name: "sequential-thinking-server",
  version: packageJson.version || "0.6.2",
});

const thinkingServer = new SequentialThinkingServer();

// Validate schemas before registering tool (prevents "no tools" errors)
validateMcpSchema(inputSchema, 'inputSchema');
validateMcpSchema(outputSchema, 'outputSchema');

// NOTE: MCP SDK validation errors occur before the handler is called.
// If validation fails, the handler never receives the call.
// To debug validation errors, check Cursor's MCP logs or enable MCP SDK debug mode.

server.registerTool(
  "sequentialthinking",
  {
    title: "Sequential Thinking",
    description: `A detailed tool for dynamic and reflective problem-solving through thoughts.
This tool helps analyze problems through a flexible thinking process that can adapt and evolve.
Each thought can build on, question, or revise previous insights as understanding deepens.

When to use this tool:
- Breaking down complex problems into steps
- Planning and design with room for revision
- Analysis that might need course correction
- Problems where the full scope might not be clear initially
- Problems that require a multi-step solution
- Tasks that need to maintain context over multiple steps
- Situations where irrelevant information needs to be filtered out

Key features:
- You can adjust total_thoughts up or down as you progress
- You can question or revise previous thoughts
- You can add more thoughts even after reaching what seemed like the end
- You can express uncertainty and explore alternative approaches
- Not every thought needs to build linearly - you can branch or backtrack
- Generates a solution hypothesis
- Verifies the hypothesis based on the Chain of Thought steps
- Repeats the process until satisfied
- Provides a correct answer

Parameters explained:
- thought: Your current thinking step, which can include:
  * Regular analytical steps
  * Revisions of previous thoughts
  * Questions about previous decisions
  * Realizations about needing more analysis
  * Changes in approach
  * Hypothesis generation
  * Hypothesis verification
- nextThoughtNeeded: True if you need more thinking, even if at what seemed like the end
- thoughtNumber: Current number in sequence (can go beyond initial total if needed)
- totalThoughts: Current estimate of thoughts needed (can be adjusted up/down)
- isRevision: A boolean indicating if this thought revises previous thinking
- revisesThought: If is_revision is true, which thought number is being reconsidered
- branchFromThought: If branching, which thought number is the branching point
- branchId: Identifier for the current branch (if any)
- needsMoreThoughts: If reaching end but realizing more thoughts needed

You should:
1. Start with an initial estimate of needed thoughts, but be ready to adjust
2. Feel free to question or revise previous thoughts
3. Don't hesitate to add more thoughts if needed, even at the "end"
4. Express uncertainty when present
5. Mark thoughts that revise previous thinking or branch into new paths
6. Ignore information that is irrelevant to the current step
7. Generate a solution hypothesis when appropriate
8. Verify the hypothesis based on the Chain of Thought steps
9. Repeat the process until satisfied with the solution
10. Provide a single, ideally correct answer as the final output
11. Only set next_thought_needed to false when truly done and a satisfactory answer is reached
12. Each thought should add new perspective, information, or solution to previous thoughts. Avoid repetition or unnecessary details
13. Each thought should advance toward solving the problem. If no progress is made, change approach or revise
14. Clearly state if information is missing or uncertain, and gather additional information if needed. Do not present assumptions as facts
15. You must resolve contradictory thoughts. Never maintain two opposing approaches simultaneously
16. You must ensure these termination criteria are met before setting next_thought_needed to false: all critical aspects addressed, contradictions resolved, sufficient evidence gathered, and a logical conclusion reached

Enhanced Features for Deeper Thinking:
- The tool now provides contextual questions based on your thought content to guide deeper analysis
- Missing connections are automatically detected and suggested for investigation
- Investigation suggestions help identify topics you might have overlooked
- Potential contradictions are flagged for review
- When you set nextThoughtNeeded to false, a validation checkpoint is provided with completeness checks

Optional but Strongly Encouraged Fields (for detective-like thinking):
- assumptions: List your assumptions explicitly - this helps identify what needs verification
- connections: Describe how this thought connects to previous thoughts or concepts
- potentialProblems: Identify potential issues, risks, or edge cases
- verificationSteps: Outline steps needed to verify your thinking

The tool will analyze your thoughts and provide:
- Contextual questions to guide deeper investigation
- Missing connection warnings
- Investigation topic suggestions
- Contradiction detection
- Validation checkpoints when completing analysis

Understanding the Analysis Output:

VerificationPlan vs InvestigationSuggestions - These serve different purposes:

VerificationPlan (Current Thought Focus):
- Scope: Analyzes only the current thought
- Purpose: Determines if THIS specific thought requires verification
- Examines: Assumptions, potential problems, uncertainty, concrete claims (bug/fix/solution), external dependencies in the current thought only
- Example: If current thought is "The weather is nice" but previous thought mentioned a bug, VerificationPlan focuses on current thought (no verification needed)

InvestigationSuggestions (Entire Process Focus):
- Scope: Analyzes entire thought history
- Purpose: Identifies missing topics or gaps in the overall thinking process
- Examines: All thoughts to find missing validations, edge case testing, dependency analysis, overall process improvements
- Example: If you mentioned "bug" earlier but haven't discussed edge case testing, it suggests "edge case testing" as missing, even if current thought doesn't mention bugs

Why the difference?
- VerificationPlan: What needs to be done FOR the current thought (immediate action)
- InvestigationSuggestions: What's missing IN the overall process (strategic guidance)
- These may appear contradictory but reflect different analysis scopes

Use these features to think like a detective: investigate all connections, question assumptions, verify findings, and ensure completeness before concluding.`,
    inputSchema,
    outputSchema,
  },
  async (args) => {
    // Log incoming arguments for debugging (only in debug mode)
    if (process.env.DEBUG || process.env.MCP_DEBUG) {
      console.error('[MCP DEBUG] Received arguments:', JSON.stringify(args, null, 2));
      console.error('[MCP DEBUG] Argument types:', 
        Object.entries(args).map(([k, v]) => `${k}: ${typeof v}${Array.isArray(v) ? ' (array)' : ''}`).join(', '));
    }
    
    // Normalize arguments to handle type mismatches from Cursor's MCP model
    // This helps when parameters are sent as strings instead of numbers/booleans
    let normalizedArgs: any;
    try {
      normalizedArgs = normalizeArguments(args);
      
      // Log normalization if any changes were made
      if (process.env.DEBUG || process.env.MCP_DEBUG) {
        const hasChanges = JSON.stringify(args) !== JSON.stringify(normalizedArgs);
        if (hasChanges) {
          console.error('[MCP DEBUG] Arguments normalized (changes detected)');
        }
      }
    } catch (normalizeError) {
      // If normalization fails, use original args and log the error
      console.error('[MCP WARNING] Argument normalization failed:', 
        normalizeError instanceof Error ? normalizeError.message : String(normalizeError));
      normalizedArgs = args;
    }
    
    // Zod validation already happened at the MCP SDK layer
    // However, we normalize arguments to handle edge cases where validation passes
    // but types are still incorrect (e.g., string "2" passed validation somehow)
    try {
      const result = await thinkingServer.processThought(normalizedArgs as ThoughtData);

      if (result.isError) {
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error('[MCP DEBUG] processThought returned error:', JSON.stringify(result, null, 2));
        }
        return result;
      }

      // Parse the JSON response to get structured content
      let parsedContent;
      try {
        parsedContent = JSON.parse(result.content[0].text);
      } catch (error) {
        const errorResponse = {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: `Failed to parse response: ${error instanceof Error ? error.message : String(error)}`,
              status: 'failed'
            }, null, 2)
          }],
          isError: true
        };
        if (process.env.DEBUG || process.env.MCP_DEBUG) {
          console.error('[MCP DEBUG] JSON parse error:', error);
        }
        return errorResponse;
      }

      return {
        content: result.content,
        structuredContent: parsedContent
      };
    } catch (error) {
      // Catch any unexpected errors in processThought
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      
      console.error('[MCP ERROR] Unexpected error in processThought:', errorMessage);
      if (process.env.DEBUG || process.env.MCP_DEBUG) {
        console.error('[MCP DEBUG] Full error:', error);
        console.error('[MCP DEBUG] Error stack:', errorStack);
        console.error('[MCP DEBUG] Normalized arguments that caused error:', JSON.stringify(normalizedArgs, null, 2));
      }
      
      // Provide more detailed error information
      const errorDetails: any = {
        error: errorMessage,
        status: 'failed',
        timestamp: new Date().toISOString()
      };
      
      // Add argument information if in debug mode
      if (process.env.DEBUG || process.env.MCP_DEBUG) {
        errorDetails.arguments = {
          original: args,
          normalized: normalizedArgs,
          types: Object.entries(normalizedArgs).map(([k, v]) => ({
            field: k,
            type: typeof v,
            isArray: Array.isArray(v),
            value: Array.isArray(v) ? `[${(v as any[]).length} items]` : v
          }))
        };
      }
      
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify(errorDetails, null, 2)
        }],
        isError: true
      };
    }
  }
);

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Sequential Thinking MCP Server running on stdio");
}

runServer().catch((error) => {
  console.error("Fatal error running server:", error);
  process.exit(1);
});
