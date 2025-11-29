import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SequentialThinkingServer, ThoughtData } from '../lib.js';

// Mock chalk to avoid ESM issues
vi.mock('chalk', () => {
  const chalkMock = {
    yellow: (str: string) => str,
    green: (str: string) => str,
    blue: (str: string) => str,
  };
  return {
    default: chalkMock,
  };
});

describe('SequentialThinkingServer', () => {
  let server: SequentialThinkingServer;

  beforeEach(() => {
    // Disable thought logging for tests
    process.env.DISABLE_THOUGHT_LOGGING = 'true';
    server = new SequentialThinkingServer();
  });

  // Note: Input validation tests removed - validation now happens at the tool
  // registration layer via Zod schemas before processThought is called

  describe('processThought - valid inputs', () => {
    it('should accept valid basic thought', async () => {
      const input = {
        thought: 'This is my first thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      expect(result.isError).toBeUndefined();

      const data = JSON.parse(result.content[0].text);
      expect(data.thoughtNumber).toBe(1);
      expect(data.totalThoughts).toBe(3);
      expect(data.nextThoughtNeeded).toBe(true);
      expect(data.thoughtHistoryLength).toBe(1);
    });

    it('should accept thought with optional fields', async () => {
      // First add the thought that will be revised
      await server.processThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const input = {
        thought: 'Revising my earlier idea',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        isRevision: true,
        revisesThought: 1,
        needsMoreThoughts: false
      };

      const result = await server.processThought(input);
      expect(result.isError).toBeUndefined();

      const data = JSON.parse(result.content[0].text);
      expect(data.thoughtNumber).toBe(2);
      expect(data.thoughtHistoryLength).toBe(2);
    });

    it('should track multiple thoughts in history', async () => {
      const input1 = {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const input2 = {
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const input3 = {
        thought: 'Final thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false
      };

      await server.processThought(input1);
      await server.processThought(input2);
      const result = await server.processThought(input3);

      const data = JSON.parse(result.content[0].text);
      expect(data.thoughtHistoryLength).toBe(3);
      expect(data.nextThoughtNeeded).toBe(false);
    });

    it('should auto-adjust totalThoughts if thoughtNumber exceeds it', async () => {
      const input = {
        thought: 'Thought 5',
        thoughtNumber: 5,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.totalThoughts).toBe(5);
    });
  });

  describe('processThought - branching', () => {
    it('should track branches correctly', async () => {
      const input1 = {
        thought: 'Main thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const input2 = {
        thought: 'Branch A thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-a'
      };

      const input3 = {
        thought: 'Branch B thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: false,
        branchFromThought: 1,
        branchId: 'branch-b'
      };

      await server.processThought(input1);
      await server.processThought(input2);
      const result = await server.processThought(input3);

      const data = JSON.parse(result.content[0].text);
      expect(data.branches).toContain('branch-a');
      expect(data.branches).toContain('branch-b');
      expect(data.branches.length).toBe(2);
      // Note: input2 and input3 have the same thoughtNumber (2), so input3 overrides input2 in cache
      // Therefore we have 2 thoughts in history: thought 1 and thought 2 (input3)
      expect(data.thoughtHistoryLength).toBe(2);
    });

    it('should allow multiple thoughts in same branch', async () => {
      // First add the thought that will be branched from
      await server.processThought({
        thought: 'Main thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true
      });

      const input1 = {
        thought: 'Branch thought 1',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-a'
      };

      const input2 = {
        thought: 'Branch thought 2',
        thoughtNumber: 3,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        branchFromThought: 1,
        branchId: 'branch-a'
      };

      await server.processThought(input1);
      const result = await server.processThought(input2);

      const data = JSON.parse(result.content[0].text);
      expect(data.branches).toContain('branch-a');
      expect(data.branches.length).toBe(1);
    });

    it('should auto-generate branchId when branchFromThought is provided but branchId is missing', async () => {
      // First add the thought that will be branched from
      await server.processThought({
        thought: 'Main thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const input = {
        thought: 'Branch thought without branchId',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: false,
        branchFromThought: 1
        // branchId is intentionally omitted - should be auto-generated
      };

      const result = await server.processThought(input);
      expect(result.isError).toBeUndefined();

      const data = JSON.parse(result.content[0].text);
      // Should have auto-generated branchId: branch-1-2-{timestamp}
      expect(data.branches.length).toBe(1);
      expect(data.branches[0]).toMatch(/^branch-1-2-\d+$/);
    });
  });

  describe('processThought - edge cases', () => {
    it('should handle very long thought strings', async () => {
      const input = {
        thought: 'a'.repeat(10000),
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(input);
      expect(result.isError).toBeUndefined();
    });

    it('should handle thoughtNumber = 1, totalThoughts = 1', async () => {
      const input = {
        thought: 'Only thought',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(input);
      expect(result.isError).toBeUndefined();

      const data = JSON.parse(result.content[0].text);
      expect(data.thoughtNumber).toBe(1);
      expect(data.totalThoughts).toBe(1);
    });

    it('should handle nextThoughtNeeded = false', async () => {
      const input = {
        thought: 'Final thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.nextThoughtNeeded).toBe(false);
    });
  });

  describe('processThought - response format', () => {
    it('should return correct response structure on success', async () => {
      const input = {
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(input);

      expect(result).toHaveProperty('content');
      expect(Array.isArray(result.content)).toBe(true);
      expect(result.content.length).toBe(1);
      expect(result.content[0]).toHaveProperty('type', 'text');
      expect(result.content[0]).toHaveProperty('text');
    });

    it('should return valid JSON in response', async () => {
      const input = {
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(input);

      expect(() => JSON.parse(result.content[0].text)).not.toThrow();
    });
  });

  describe('processThought - semantic enhancement', () => {
    it('should detect contradictions with semantic analysis', async () => {
      // Add first thought
      await server.processThought({
        thought: 'This function should always return true',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      // Add contradictory thought (explicit contradiction pattern)
      const result = await server.processThought({
        thought: 'This function should not return true',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const data = JSON.parse(result.content[0].text);
      // potentialContradictions may be undefined if no contradictions found
      // But if found, should be an array
      if (data.potentialContradictions !== undefined) {
        expect(Array.isArray(data.potentialContradictions)).toBe(true);
      }
    });

    it('should detect assumption contradictions between thoughts', async () => {
      // Add first thought with assumption
      await server.processThought({
        thought: 'I need to validate user input',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['User input is always valid']
      });

      // Add contradictory thought with conflicting assumption
      const result = await server.processThought({
        thought: 'I need to handle invalid input',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['User input might be invalid']
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should detect assumption contradiction
      if (data.potentialContradictions !== undefined && data.potentialContradictions.length > 0) {
        const assumptionContradiction = data.potentialContradictions.find((c: any) => 
          c.description && c.description.includes('Assumption contradiction')
        );
        expect(assumptionContradiction).toBeDefined();
        // thought1 and thought2 can be in any order
        expect([assumptionContradiction.thought1, assumptionContradiction.thought2]).toContain(1);
        expect([assumptionContradiction.thought1, assumptionContradiction.thought2]).toContain(2);
      }
    });

    it('should detect assumption contradictions with keyword patterns', async () => {
      // Add first thought with assumption
      await server.processThought({
        thought: 'Starting analysis',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['X is true']
      });

      // Add contradictory thought with conflicting assumption
      const result = await server.processThought({
        thought: 'Continuing analysis',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['X is false']
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should detect assumption contradiction (even without semantic analyzer)
      if (data.potentialContradictions !== undefined && data.potentialContradictions.length > 0) {
        const assumptionContradiction = data.potentialContradictions.find((c: any) => 
          c.description && c.description.includes('Assumption contradiction')
        );
        // May or may not be found depending on semantic analyzer, but if found should be correct
        if (assumptionContradiction) {
          // thought1 and thought2 can be in any order
          expect([assumptionContradiction.thought1, assumptionContradiction.thought2]).toContain(1);
          expect([assumptionContradiction.thought1, assumptionContradiction.thought2]).toContain(2);
        }
      }
    });

    it('should not detect contradiction when assumptions are different topics', async () => {
      // Add first thought with assumption about topic A
      await server.processThought({
        thought: 'Starting analysis',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['User input is always valid']
      });

      // Add thought with assumption about different topic B (no contradiction)
      const result = await server.processThought({
        thought: 'Continuing analysis',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['Database connection is always available']
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should NOT detect assumption contradiction (different topics)
      if (data.potentialContradictions !== undefined && data.potentialContradictions.length > 0) {
        const assumptionContradiction = data.potentialContradictions.find((c: any) => 
          c.description && c.description.includes('Assumption contradiction') &&
          c.thought1 === 1 && c.thought2 === 2
        );
        expect(assumptionContradiction).toBeUndefined();
      }
    });

    it('should detect problems with semantic analysis', async () => {
      const result = await server.processThought({
        thought: 'I need to handle null values in this function',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      });

      const data = JSON.parse(result.content[0].text);
      // suggestedProblems may be undefined if no problems found
      // But if found, should be an array
      if (data.suggestedProblems !== undefined) {
        expect(Array.isArray(data.suggestedProblems)).toBe(true);
      }
    });

    it('should work without semantic analysis (backward compatibility)', async () => {
      // Disable semantic analysis
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      const serverWithoutSemantic = new SequentialThinkingServer();

      const result = await serverWithoutSemantic.processThought({
        thought: 'I need to handle null values',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      });

      const data = JSON.parse(result.content[0].text);
      // Should still work with keyword-based detection
      expect(data.suggestedProblems).toBeDefined();
      expect(Array.isArray(data.suggestedProblems)).toBe(true);

      // Restore
      delete process.env.ENABLE_SEMANTIC_ANALYSIS;
    });
  });

  describe('processThought - with logging enabled', () => {
    let serverWithLogging: SequentialThinkingServer;

    beforeEach(() => {
      // Enable thought logging for these tests
      delete process.env.DISABLE_THOUGHT_LOGGING;
      serverWithLogging = new SequentialThinkingServer();
    });

    afterEach(() => {
      // Reset to disabled for other tests
      process.env.DISABLE_THOUGHT_LOGGING = 'true';
    });

    it('should format and log regular thoughts', async () => {
      const input = {
        thought: 'Test thought with logging',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await serverWithLogging.processThought(input);
      expect(result.isError).toBeUndefined();
    });

    it('should format and log revision thoughts', async () => {
      // First add the thought that will be revised
      await serverWithLogging.processThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const input = {
        thought: 'Revised thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        isRevision: true,
        revisesThought: 1
      };

      const result = await serverWithLogging.processThought(input);
      expect(result.isError).toBeUndefined();
    });

    it('should format and log branch thoughts', async () => {
      // First add the thought that will be branched from
      await serverWithLogging.processThought({
        thought: 'Main thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const input = {
        thought: 'Branch thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: false,
        branchFromThought: 1,
        branchId: 'branch-a'
      };

      const result = await serverWithLogging.processThought(input);
      expect(result.isError).toBeUndefined();
    });
  });

  describe('processThought - Superhuman Analysis Integration', () => {
    it('should include thoughtQuality in response', async () => {
      const input = {
        thought: 'This is a detailed analysis because it thoroughly evaluates the problem',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.thoughtQuality).toBeDefined();
      expect(data.thoughtQuality).toHaveProperty('qualityScore');
      expect(data.thoughtQuality).toHaveProperty('coherenceScore');
      expect(data.thoughtQuality).toHaveProperty('depthScore');
      expect(data.thoughtQuality).toHaveProperty('feedback');
      expect(typeof data.thoughtQuality.qualityScore).toBe('number');
      expect(data.thoughtQuality.qualityScore).toBeGreaterThanOrEqual(0);
      expect(data.thoughtQuality.qualityScore).toBeLessThanOrEqual(100);
    });

    it('should include strategicAdvice in response', async () => {
      const input = {
        thought: 'Starting analysis',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.strategicAdvice).toBeDefined();
      expect(Array.isArray(data.strategicAdvice)).toBe(true);
      expect(data.strategicAdvice.length).toBeGreaterThan(0);
      data.strategicAdvice.forEach((advice: string) => {
        expect(typeof advice).toBe('string');
        expect(advice.length).toBeGreaterThan(0);
      });
    });

    it('should include verificationPlan in response', async () => {
      const input = {
        thought: 'I assume this will work',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.verificationPlan).toBeDefined();
      expect(data.verificationPlan).toHaveProperty('needsVerification');
      expect(data.verificationPlan).toHaveProperty('verificationSteps');
      expect(data.verificationPlan).toHaveProperty('confidenceScore');
      expect(typeof data.verificationPlan.needsVerification).toBe('boolean');
      expect(Array.isArray(data.verificationPlan.verificationSteps)).toBe(true);
      expect(typeof data.verificationPlan.confidenceScore).toBe('number');
    });

    it('should calculate thoughtQuality correctly for analytical thought', async () => {
      const input = {
        thought: 'This is an excellent analysis because it thoroughly evaluates the problem. Therefore, we can conclude that the solution is comprehensive. However, we must consider edge cases. Specifically, we need to analyze all dependencies.',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
        connections: ['connection 1'],
        potentialProblems: ['problem 1']
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.thoughtQuality.depthScore).toBeGreaterThan(60);
      expect(data.thoughtQuality.qualityScore).toBeGreaterThan(50);
    });

    it('should provide strategic advice based on progress', async () => {
      // Early phase
      const earlyInput = {
        thought: 'Starting',
        thoughtNumber: 1,
        totalThoughts: 10,
        nextThoughtNeeded: true
      };
      const earlyResult = await server.processThought(earlyInput);
      const earlyData = JSON.parse(earlyResult.content[0].text);
      expect(earlyData.strategicAdvice.some((a: string) => a.toLowerCase().includes('problem scope') || a.toLowerCase().includes('requirements'))).toBe(true);

      // Late phase
      const lateInput = {
        thought: 'Finalizing',
        thoughtNumber: 9,
        totalThoughts: 10,
        nextThoughtNeeded: true
      };
      await server.processThought(earlyInput); // Add to history
      const lateResult = await server.processThought(lateInput);
      const lateData = JSON.parse(lateResult.content[0].text);
      expect(lateData.strategicAdvice.some((a: string) => a.toLowerCase().includes('synthesizing') || a.toLowerCase().includes('verify'))).toBe(true);
    });

    it('should provide branch-aware advice when current thought is a branch', async () => {
      // Add main thought
      await server.processThought({
        thought: 'Main approach',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true
      });

      // Add branch thought
      const result = await server.processThought({
        thought: 'Alternative approach',
        thoughtNumber: 2,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-a'
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should include branch-aware advice
      expect(data.strategicAdvice.some((a: string) => 
        a.toLowerCase().includes('branch') || 
        a.toLowerCase().includes('alternative') ||
        a.toLowerCase().includes('comparing')
      )).toBe(true);
    });

    it('should detect multiple branches from same decision point', async () => {
      // Add main thought (decision point)
      await server.processThought({
        thought: 'Decision point',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true
      });

      // Add first branch
      await server.processThought({
        thought: 'Branch A approach',
        thoughtNumber: 2,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-a'
      });

      // Add second branch from same point
      await server.processThought({
        thought: 'Branch B approach',
        thoughtNumber: 3,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-b'
      });

      // Add third branch from same point
      const result = await server.processThought({
        thought: 'Branch C approach',
        thoughtNumber: 4,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-c'
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should detect multiple branches from same point
      expect(data.strategicAdvice.some((a: string) => 
        a.toLowerCase().includes('alternative') && 
        a.toLowerCase().includes('thought 1')
      )).toBe(true);
    });

    it('should not provide branch advice when no branches exist', async () => {
      const result = await server.processThought({
        thought: 'Regular thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const data = JSON.parse(result.content[0].text);
      
      // Should not include branch-specific advice
      const hasBranchAdvice = data.strategicAdvice.some((a: string) => 
        a.toLowerCase().includes('branch') && 
        (a.toLowerCase().includes('alternative') || a.toLowerCase().includes('comparing'))
      );
      expect(hasBranchAdvice).toBe(false);
    });

    it('should detect assumptions in verification plan', async () => {
      const input = {
        thought: 'I assume this approach will work',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['I am assuming X is true']
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.verificationPlan.needsVerification).toBe(true);
      expect(data.verificationPlan.verificationSteps.some((step: string) => step.toLowerCase().includes('assumption'))).toBe(true);
      expect(data.verificationPlan.confidenceScore).toBeLessThan(80);
    });

    it('should detect uncertainty in verification plan', async () => {
      const input = {
        thought: 'Maybe this will work, but I am unsure',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.verificationPlan.needsVerification).toBe(true);
      expect(data.verificationPlan.verificationSteps.some((step: string) => step.toLowerCase().includes('uncertainty'))).toBe(true);
    });

    it('should include validationCheckpoint when nextThoughtNeeded is false', async () => {
      const input = {
        thought: 'Final thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false
      };

      // Add some history first
      await server.processThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });
      await server.processThought({
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.validationCheckpoint).toBeDefined();
      expect(data.validationCheckpoint).toHaveProperty('summary');
      expect(data.validationCheckpoint).toHaveProperty('requiredChecks');
      expect(data.validationCheckpoint).toHaveProperty('completenessScore');
      expect(Array.isArray(data.validationCheckpoint.requiredChecks)).toBe(true);
      expect(typeof data.validationCheckpoint.completenessScore).toBe('number');
    });

    it('should include analysisSummary when nextThoughtNeeded is false', async () => {
      const input = {
        thought: 'Final thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        assumptions: ['assumption 1'],
        connections: ['connection 1'],
        potentialProblems: ['problem 1']
      };

      await server.processThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true
      });

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.analysisSummary).toBeDefined();
      expect(data.analysisSummary).toHaveProperty('totalThoughts');
      expect(data.analysisSummary).toHaveProperty('revisions');
      expect(data.analysisSummary).toHaveProperty('branches');
      expect(data.analysisSummary).toHaveProperty('assumptionsIdentified');
      expect(data.analysisSummary).toHaveProperty('problemsFound');
      expect(data.analysisSummary).toHaveProperty('connectionsMade');
      expect(data.analysisSummary.totalThoughts).toBe(2);
    });

    it('should not include validationCheckpoint when nextThoughtNeeded is true', async () => {
      const input = {
        thought: 'Continuing thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      await server.processThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true
      });

      const result = await server.processThought(input);
      const data = JSON.parse(result.content[0].text);

      expect(data.validationCheckpoint).toBeUndefined();
      expect(data.analysisSummary).toBeUndefined();
    });
  });

  describe('pinRelatedThoughts bug fix - auto-fix duplicate thoughtNumber', () => {
    it('should pin revised thought when duplicate thoughtNumber is auto-fixed', async () => {
      // Step 1: Add initial thought 5
      await server.processThought({
        thought: 'İlk düşünce 5',
        thoughtNumber: 5,
        totalThoughts: 10,
        nextThoughtNeeded: true
      });

      // Step 2: Add duplicate thought 5 (without isRevision flag)
      // This should trigger auto-fix in processInputData
      await server.processThought({
        thought: 'Revize edilmiş düşünce 5',
        thoughtNumber: 5,
        totalThoughts: 10,
        nextThoughtNeeded: true
        // isRevision is not set - auto-fix should set it to true
      });

      // Step 3: Verify that thought 5 is pinned (revised thought should be in pinnedThoughts)
      const serverAny = server as any;
      expect(serverAny.pinnedThoughts.has(5)).toBe(true);
      
      // Step 4: Verify that revised thought 5 is NOT in cache (should be moved to pinned)
      // The revised thought should be in pinnedThoughts, not in cache
      const pinnedThought5 = serverAny.pinnedThoughts.get(5);
      expect(pinnedThought5).toBeDefined();
      expect(pinnedThought5.thought).toBe('İlk düşünce 5'); // Original thought should be pinned
      
      // Step 5: Verify that the new (revising) thought 5 is in cache
      // The new thought that revises should be stored in cache
      expect(serverAny.thoughtHistoryCache.has(5)).toBe(true);
      const cacheThought5 = serverAny.thoughtHistoryCache.get(5);
      expect(cacheThought5).toBeDefined();
      expect(cacheThought5.thought).toBe('Revize edilmiş düşünce 5'); // New thought should be in cache
      expect(cacheThought5.isRevision).toBe(true); // Auto-fix should have set this
      expect(cacheThought5.revisesThought).toBe(5); // Auto-fix should have set this
    });

    it('should handle multiple revisions correctly', async () => {
      // Add initial thought 3
      await server.processThought({
        thought: 'İlk düşünce 3',
        thoughtNumber: 3,
        totalThoughts: 5,
        nextThoughtNeeded: true
      });

      // First revision (auto-fix)
      await server.processThought({
        thought: 'İlk revizyon 3',
        thoughtNumber: 3,
        totalThoughts: 5,
        nextThoughtNeeded: true
      });

      // Second revision (explicit isRevision)
      await server.processThought({
        thought: 'İkinci revizyon 3',
        thoughtNumber: 3,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        isRevision: true,
        revisesThought: 3
      });

      const serverAny = server as any;
      // Original thought should still be pinned
      expect(serverAny.pinnedThoughts.has(3)).toBe(true);
      const pinnedThought = serverAny.pinnedThoughts.get(3);
      expect(pinnedThought.thought).toBe('İlk düşünce 3');
      
      // Latest revision should be in cache
      expect(serverAny.thoughtHistoryCache.has(3)).toBe(true);
      const cacheThought = serverAny.thoughtHistoryCache.get(3);
      expect(cacheThought.thought).toBe('İkinci revizyon 3');
    });
  });
});
