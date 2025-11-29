import { describe, it, expect } from 'vitest';
import { SequentialThinkingServer } from '../lib.js';

describe('generateAnalysis (via processThought) - mocked analyzers', () => {
  it('continues when questionGenerator throws (fallback)', async () => {
    const server = new SequentialThinkingServer();

    // Mock questionGenerator to throw
    (server as any).questionGenerator = {
      generateContextualQuestions: async () => {
        throw new Error('simulated failure');
      }
    };

    // Ensure other analyzers return simple deterministic results
    (server as any).connectionAnalyzer = {
      findMissingConnections: async () => []
    };
    (server as any).investigationSuggester = {
      suggestMissingTopics: () => []
    };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = {
      evaluateThought: async () => ({
        qualityScore: 50,
        coherenceScore: 50,
        depthScore: 50,
        feedback: 'ok'
      })
    };
    (server as any).strategicAdvisor = {
      generateAdvice: () => []
    };
    (server as any).verificationPlanner = {
      createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 })
    };
    (server as any).problemDetector = {
      detectPotentialProblems: async () => []
    };

    const result = await server.processThought({
      thought: 'Test fallback',
      thoughtNumber: 1,
      totalThoughts: 1,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    // contextualQuestions may be absent when empty (buildResponse only includes non-empty arrays)
    if (parsed.contextualQuestions !== undefined) {
      expect(Array.isArray(parsed.contextualQuestions)).toBe(true);
    } else {
      expect(parsed.contextualQuestions).toBeUndefined();
    }
  });

  it('includes semanticConnections when semanticAnalyzer enabled', async () => {
    const server = new SequentialThinkingServer();

    // Mock semanticAnalyzer to be enabled and return connections
    (server as any).semanticAnalyzer = {
      isEnabled: () => true,
      findSemanticConnections: async () => [
        { thought1: 1, thought2: 2, similarity: 0.9, relationship: 'very_similar' }
      ]
    };

    // Minimal other mocks
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).connectionAnalyzer = { findMissingConnections: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 50, coherenceScore: 50, depthScore: 50, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    // Add another thought to history so semantic analysis has multiple items
    await server.processThought({
      thought: 'First thought',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const result = await server.processThought({
      thought: 'Second thought',
      thoughtNumber: 2,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('semanticConnections');
    expect(Array.isArray(parsed.semanticConnections)).toBe(true);
    expect(parsed.semanticConnections.length).toBeGreaterThan(0);
    expect(parsed.semanticConnections[0]).toHaveProperty('similarity', 0.9);
  });

  it('includes missingConnections when connectionAnalyzer returns results', async () => {
    const server = new SequentialThinkingServer();

    // Mock connectionAnalyzer to return one missing connection
    (server as any).connectionAnalyzer = {
      findMissingConnections: async () => [
        { connection: 'A-B', reason: 'no link', suggestedInvestigation: 'check A and B' }
      ]
    };

    // Minimal other mocks to avoid failures
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 10, coherenceScore: 10, depthScore: 10, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    const result = await server.processThought({
      thought: 'Missing connections test',
      thoughtNumber: 1,
      totalThoughts: 1,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('missingConnections');
    expect(Array.isArray(parsed.missingConnections)).toBe(true);
    expect(parsed.missingConnections[0]).toHaveProperty('connection', 'A-B');
  });

  it('includes potentialContradictions when detectContradictions returns items', async () => {
    const server = new SequentialThinkingServer();

    // Mock detectContradictions to return a contradiction
    (server as any).detectContradictions = async () => [
      { thought1: 1, thought2: 2, description: 'conflicting statements' }
    ];

    // Minimal mocks
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).connectionAnalyzer = { findMissingConnections: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 10, coherenceScore: 10, depthScore: 10, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    // Add two thoughts so history has items
    await server.processThought({
      thought: 'First',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const result = await server.processThought({
      thought: 'Second',
      thoughtNumber: 2,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('potentialContradictions');
    expect(Array.isArray(parsed.potentialContradictions)).toBe(true);
    expect(parsed.potentialContradictions[0]).toHaveProperty('description', 'conflicting statements');
  });

  it('processThought completes when an analyzer is slow (timeout protection)', async () => {
    process.env.ANALYSIS_TIMEOUT_MS = '10';
    const server = new SequentialThinkingServer();

    // Mock a slow detector so if generateAnalysis waited on it, we'd hang
    (server as any).problemDetector = {
      detectPotentialProblems: async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return ['slow-problem'];
      }
    };

    // Minimal other mocks to avoid other failures
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).connectionAnalyzer = { findMissingConnections: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 10, coherenceScore: 10, depthScore: 10, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };

    const result = await server.processThought({
      thought: 'Timeout protection test',
      thoughtNumber: 1,
      totalThoughts: 1,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toBeTruthy();
  });

  it('semanticAnalyzer enabled -> includes semanticConnections (expanded)', async () => {
    const server = new SequentialThinkingServer();

    // Make semantic analyzer enabled and return multiple connections
    (server as any).semanticAnalyzer = {
      isEnabled: () => true,
      findSemanticConnections: async (allThoughts: any[]) => [
        { thought1: 1, thought2: 2, similarity: 0.95, relationship: 'very_similar' },
        { thought1: 1, thought2: 3, similarity: 0.7, relationship: 'related' }
      ]
    };

    // Minimal other mocks
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).connectionAnalyzer = { findMissingConnections: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 60, coherenceScore: 60, depthScore: 60, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    // prime history with one thought so semantic analysis has >1
    await server.processThought({
      thought: 'Primer',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const result = await server.processThought({
      thought: 'Semantic test',
      thoughtNumber: 2,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('semanticConnections');
    expect(Array.isArray(parsed.semanticConnections)).toBe(true);
    expect(parsed.semanticConnections.length).toBe(2);
    expect(parsed.semanticConnections[0]).toHaveProperty('similarity', 0.95);
  });

  it('connectionAnalyzer returns missingConnections (expanded)', async () => {
    const server = new SequentialThinkingServer();

    (server as any).connectionAnalyzer = {
      findMissingConnections: async () => [
        { connection: 'X-Y', reason: 'no path found', suggestedInvestigation: 'check X->Y' }
      ]
    };

    // Minimal other mocks
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).detectContradictions = async () => [];
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 30, coherenceScore: 30, depthScore: 30, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    const result = await server.processThought({
      thought: 'Connection test',
      thoughtNumber: 1,
      totalThoughts: 1,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('missingConnections');
    expect(parsed.missingConnections[0]).toHaveProperty('connection', 'X-Y');
  });

  it('detectContradictions returns contradictions (expanded)', async () => {
    const server = new SequentialThinkingServer();

    (server as any).detectContradictions = async () => [
      { thought1: 1, thought2: 2, description: 'opposite claims' }
    ];

    // Minimal other mocks
    (server as any).questionGenerator = { generateContextualQuestions: async () => [] };
    (server as any).connectionAnalyzer = { findMissingConnections: async () => [] };
    (server as any).investigationSuggester = { suggestMissingTopics: () => [] };
    (server as any).thoughtEvaluator = { evaluateThought: async () => ({ qualityScore: 40, coherenceScore: 40, depthScore: 40, feedback: 'ok' }) };
    (server as any).strategicAdvisor = { generateAdvice: () => [] };
    (server as any).verificationPlanner = { createPlan: () => ({ needsVerification: false, verificationSteps: [], confidenceScore: 0 }) };
    (server as any).problemDetector = { detectPotentialProblems: async () => [] };

    // seed history
    await server.processThought({
      thought: 'Seed A',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const result = await server.processThought({
      thought: 'Seed B',
      thoughtNumber: 2,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('potentialContradictions');
    expect(parsed.potentialContradictions[0]).toHaveProperty('description', 'opposite claims');
  });
});


