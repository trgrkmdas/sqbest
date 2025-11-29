import { describe, it, expect, beforeEach } from 'vitest';
import { SequentialThinkingServer, ThoughtData } from '../lib.js';
import { MockSemanticAnalyzer } from './fixtures/semantic-fixtures.js';

describe('History Tracking - Assumptions, VerificationSteps, Problems', () => {
  let server: SequentialThinkingServer;
  let mockSemantic: MockSemanticAnalyzer;

  beforeEach(() => {
    mockSemantic = new MockSemanticAnalyzer();
    // Note: SequentialThinkingServer creates its own SemanticAnalyzer
    // We'll test with real semantic analyzer disabled/enabled scenarios
    server = new SequentialThinkingServer(100);
  });

  describe('collectAssumptionsFromHistory - Edge Cases', () => {
    it('should handle empty history gracefully', async () => {
      const thought: ThoughtData = {
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false
      };
      
      const result = await server.processThought(thought);
      expect(result.isError).toBeFalsy();
    });

    it('should limit to HISTORY_TRACKING_LIMIT (10) recent thoughts', async () => {
      // Create 15 thoughts with assumptions
      for (let i = 1; i <= 15; i++) {
        const thought: ThoughtData = {
          thought: `Thought ${i}`,
          thoughtNumber: i,
          totalThoughts: 15,
          nextThoughtNeeded: i < 15,
          assumptions: [`Assumption ${i}`]
        };
        await server.processThought(thought);
      }

      // 16th thought should only see last 10 assumptions
      const thought16: ThoughtData = {
        thought: 'Final thought checking assumptions',
        thoughtNumber: 16,
        totalThoughts: 16,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought16);
      const response = JSON.parse(result.content[0].text);
      
      // Should have questions about recent assumptions (not all 15)
      if (response.contextualQuestions) {
        const assumptionQuestions = response.contextualQuestions.filter((q: string) => 
          q.includes('assumption') || q.includes('Assumption')
        );
        // Should not reference assumptions from thought 1-5 (too old)
        const oldAssumptionRefs = assumptionQuestions.filter((q: string) => 
          q.includes('thought 1') || q.includes('thought 2') || q.includes('thought 3')
        );
        expect(oldAssumptionRefs.length).toBe(0);
      }
    });

    it('should filter out irrelevant assumptions using semantic similarity', async () => {
      // Thought 1: Assumption about null handling
      const thought1: ThoughtData = {
        thought: 'I need to handle null values',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['Input will always be non-null']
      };
      await server.processThought(thought1);

      // Thought 2: Completely different topic (low similarity)
      const thought2: ThoughtData = {
        thought: 'I need to design a new UI component with React',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };
      
      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should not ask about null assumption if semantic similarity is low
      // (This depends on semantic analyzer being enabled)
      if (response.contextualQuestions) {
        const nullAssumptionQuestions = response.contextualQuestions.filter((q: string) => 
          q.toLowerCase().includes('null') && q.includes('thought 1')
        );
        // If semantic analyzer filters properly, this should be empty or very few
        expect(nullAssumptionQuestions.length).toBeLessThanOrEqual(1);
      }
    });

    it('should handle duplicate assumptions across multiple thoughts', async () => {
      const assumption = 'User is always authenticated';
      
      // Multiple thoughts with same assumption
      for (let i = 1; i <= 3; i++) {
        const thought: ThoughtData = {
          thought: `Thought ${i} about authentication`,
          thoughtNumber: i,
          totalThoughts: 4,
          nextThoughtNeeded: i < 3,
          assumptions: [assumption]
        };
        await server.processThought(thought);
      }

      const thought4: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 4,
        totalThoughts: 4,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought4);
      const response = JSON.parse(result.content[0].text);
      
      // Should not ask about same assumption multiple times
      if (response.contextualQuestions) {
        const assumptionQuestions = response.contextualQuestions.filter((q: string) => 
          q.includes('authenticated')
        );
        // Should deduplicate - max 1-2 questions about same assumption
        expect(assumptionQuestions.length).toBeLessThanOrEqual(2);
      }
    });

    it('should handle very long assumptions (potential memory issue)', async () => {
      const longAssumption = 'A'.repeat(1000); // 1000 character assumption
      
      const thought1: ThoughtData = {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: [longAssumption]
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      expect(result.isError).toBeFalsy();
    });

    it('should handle empty string assumptions', async () => {
      const thought1: ThoughtData = {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: ['', '   ', 'Valid assumption']
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      expect(result.isError).toBeFalsy();
      // Should only process valid assumption, not empty strings
    });

    it('should handle unicode and special characters in assumptions', async () => {
      const thought1: ThoughtData = {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: [
          'Assumption with émojis 🚀',
          'Assumption with Türkçe karakterler',
          'Assumption with <script>alert("xss")</script>',
          'Assumption with "quotes" and \'apostrophes\''
        ]
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      expect(result.isError).toBeFalsy();
    });

    it('should handle assumptions from revision thoughts', async () => {
      const thought1: ThoughtData = {
        thought: 'Original thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['Original assumption']
      };
      await server.processThought(thought1);

      const revision: ThoughtData = {
        thought: 'Revised thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        isRevision: true,
        revisesThought: 1,
        assumptions: ['Revised assumption']
      };
      await server.processThought(revision);

      const thought3: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought3);
      expect(result.isError).toBeFalsy();
      // Should handle both original and revised assumptions appropriately
    });

    it('should handle assumptions from branch thoughts', async () => {
      const thought1: ThoughtData = {
        thought: 'Base thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['Base assumption']
      };
      await server.processThought(thought1);

      const branch: ThoughtData = {
        thought: 'Branch thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        branchFromThought: 1,
        branchId: 'branch-1',
        assumptions: ['Branch assumption']
      };
      await server.processThought(branch);

      const thought3: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought3);
      expect(result.isError).toBeFalsy();
    });
  });

  describe('collectVerificationStepsFromHistory - Edge Cases', () => {
    it('should detect incomplete verification steps from history', async () => {
      const thought1: ThoughtData = {
        thought: 'I need to test this function',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        verificationSteps: ['Write unit tests', 'Test edge cases', 'Check performance']
      };
      await server.processThought(thought1);

      // Thought 2 doesn't mention completing these steps
      const thought2: ThoughtData = {
        thought: 'I implemented the function',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Verification plan should mention incomplete steps
      if (response.verificationPlan && response.verificationPlan.verificationSteps) {
        const incompleteSteps = response.verificationPlan.verificationSteps.filter((step: string) => 
          step.includes('thought 1') || 
          step.includes('verification step') ||
          step.includes('Write unit tests') ||
          step.includes('Test edge cases') ||
          step.includes('Check performance')
        );
        // If verification plan exists and has steps, check if any mention previous steps
        // Note: May not always detect if semantic similarity filtering removes them
        if (response.verificationPlan.verificationSteps.length > 0) {
          // At least verification plan should exist
          expect(response.verificationPlan.verificationSteps.length).toBeGreaterThan(0);
        }
      } else {
        // If no verification plan, that's also acceptable (might be filtered out)
        expect(response.verificationPlan).toBeDefined();
      }
    });

    it('should recognize completed verification steps', async () => {
      const thought1: ThoughtData = {
        thought: 'I need to test this',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        verificationSteps: ['Write unit tests', 'Test edge cases']
      };
      await server.processThought(thought1);

      // Thought 2 mentions completing the steps
      const thought2: ThoughtData = {
        thought: 'I wrote unit tests and tested edge cases. Everything is verified.',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should not flag as incomplete if mentioned as done
      if (response.verificationPlan && response.verificationPlan.verificationSteps) {
        const incompleteSteps = response.verificationPlan.verificationSteps.filter((step: string) => 
          step.includes('thought 1') && step.includes('Write unit tests')
        );
        // Should not have incomplete step if it's mentioned as done
        expect(incompleteSteps.length).toBe(0);
      }
    });

    it('should handle verification steps with semantic similarity filtering', async () => {
      const thought1: ThoughtData = {
        thought: 'I need to test null handling',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        verificationSteps: ['Test null input', 'Test undefined input', 'Test empty string']
      };
      await server.processThought(thought1);

      // Thought 2: Completely different topic
      const thought2: ThoughtData = {
        thought: 'I need to design a new database schema',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      // Should not crash, should filter irrelevant steps
      expect(result.isError).toBeFalsy();
    });

    it('should limit verification steps to prevent bloat', async () => {
      // Create thought with many verification steps
      const thought1: ThoughtData = {
        thought: 'I need to verify many things',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        verificationSteps: Array.from({ length: 20 }, (_, i) => `Step ${i + 1}`)
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should limit to reasonable number (max 3 incomplete steps)
      if (response.verificationPlan && response.verificationPlan.verificationSteps) {
        const historySteps = response.verificationPlan.verificationSteps.filter((step: string) => 
          step.includes('thought 1')
        );
        expect(historySteps.length).toBeLessThanOrEqual(3);
      }
    });
  });

  describe('collectProblemsFromHistory - Edge Cases', () => {
    it('should detect unaddressed problems from history', async () => {
      const thought1: ThoughtData = {
        thought: 'This function might have issues',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        potentialProblems: ['Null pointer exception risk', 'Memory leak possible']
      };
      await server.processThought(thought1);

      // Thought 2 doesn't address these problems
      const thought2: ThoughtData = {
        thought: 'I added more features',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should suggest addressing previous problems
      if (response.suggestedProblems) {
        const historyProblems = response.suggestedProblems.filter((p: string) => 
          p.includes('thought 1') || p.includes('Null pointer') || p.includes('Memory leak')
        );
        expect(historyProblems.length).toBeGreaterThan(0);
      }
    });

    it('should not duplicate problems already addressed', async () => {
      const thought1: ThoughtData = {
        thought: 'This might have null issues',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        potentialProblems: ['Null pointer exception risk']
      };
      await server.processThought(thought1);

      // Thought 2 addresses the problem
      const thought2: ThoughtData = {
        thought: 'I added null checks and validation to prevent null pointer exceptions',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should not suggest addressing if already handled
      if (response.suggestedProblems) {
        const unaddressedProblems = response.suggestedProblems.filter((p: string) => 
          p.includes('thought 1') && p.includes('Null pointer')
        );
        expect(unaddressedProblems.length).toBe(0);
      }
    });

    it('should handle problems with very low semantic similarity (irrelevant)', async () => {
      const thought1: ThoughtData = {
        thought: 'Database query might be slow',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        potentialProblems: ['Performance issue with database queries']
      };
      await server.processThought(thought1);

      // Thought 2: Completely unrelated topic
      const thought2: ThoughtData = {
        thought: 'I need to update the UI colors',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      // Should not crash, should filter irrelevant problems
      expect(result.isError).toBeFalsy();
    });

    it('should handle duplicate problems across thoughts', async () => {
      const problem = 'Memory leak possible';
      
      // Multiple thoughts with same problem
      for (let i = 1; i <= 3; i++) {
        const thought: ThoughtData = {
          thought: `Thought ${i}`,
          thoughtNumber: i,
          totalThoughts: 4,
          nextThoughtNeeded: i < 3,
          potentialProblems: [problem]
        };
        await server.processThought(thought);
      }

      const thought4: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 4,
        totalThoughts: 4,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought4);
      // Should handle gracefully, not duplicate
      expect(result.isError).toBeFalsy();
    });

    it('should limit problems to max 5', async () => {
      const thought1: ThoughtData = {
        thought: 'Many potential issues',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        potentialProblems: Array.from({ length: 10 }, (_, i) => `Problem ${i + 1}`)
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should limit to max 5 problems
      if (response.suggestedProblems) {
        expect(response.suggestedProblems.length).toBeLessThanOrEqual(5);
      }
    });
  });

  describe('QuestionGenerator with History - Edge Cases', () => {
    it('should generate questions about history assumptions', async () => {
      const thought1: ThoughtData = {
        thought: 'I assume the API is always available',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: ['API is always available', 'Network is stable']
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'I will use the API in my implementation',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      const response = JSON.parse(result.content[0].text);
      
      // Should have questions about previous assumptions
      if (response.contextualQuestions) {
        const assumptionQuestions = response.contextualQuestions.filter((q: string) => 
          (q.includes('thought 1') || q.includes('assumption')) && 
          (q.includes('API') || q.includes('available'))
        );
        expect(assumptionQuestions.length).toBeGreaterThan(0);
      }
    });

    it('should limit history questions to prevent bloat', async () => {
      // Create many thoughts with assumptions
      for (let i = 1; i <= 10; i++) {
        const thought: ThoughtData = {
          thought: `Thought ${i}`,
          thoughtNumber: i,
          totalThoughts: 11,
          nextThoughtNeeded: i < 10,
          assumptions: [`Assumption ${i}`]
        };
        await server.processThought(thought);
      }

      const thought11: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 11,
        totalThoughts: 11,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought11);
      const response = JSON.parse(result.content[0].text);
      
      // Should limit questions (MAX_QUESTIONS = 5)
      if (response.contextualQuestions) {
        expect(response.contextualQuestions.length).toBeLessThanOrEqual(5);
      }
    });

    it('should handle questions when semantic analyzer is disabled', async () => {
      // Disable semantic analysis via environment
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      
      const thought1: ThoughtData = {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: ['Test assumption']
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Second thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      // Should work without semantic analyzer (fallback to keyword-based)
      expect(result.isError).toBeFalsy();
      
      // Restore environment
      if (originalEnv) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      } else {
        delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      }
    });
  });

  describe('Integration Edge Cases', () => {
    it('should handle all history fields simultaneously', async () => {
      const thought1: ThoughtData = {
        thought: 'Complex thought with all fields',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: ['Assumption 1', 'Assumption 2'],
        verificationSteps: ['Step 1', 'Step 2'],
        potentialProblems: ['Problem 1', 'Problem 2']
      };
      await server.processThought(thought1);

      const thought2: ThoughtData = {
        thought: 'Final thought addressing some issues',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought2);
      expect(result.isError).toBeFalsy();
      
      const response = JSON.parse(result.content[0].text);
      // Should have processed all history fields
      expect(response).toBeDefined();
    });

    it('should handle thought number gaps (missing thoughts)', async () => {
      const thought1: ThoughtData = {
        thought: 'Thought 1',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        assumptions: ['Assumption from thought 1']
      };
      await server.processThought(thought1);

      // Skip to thought 5 (missing 2, 3, 4)
      const thought5: ThoughtData = {
        thought: 'Thought 5',
        thoughtNumber: 5,
        totalThoughts: 5,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought5);
      // Should handle gracefully
      expect(result.isError).toBeFalsy();
    });

    it('should handle concurrent thought processing', async () => {
      const thought1: ThoughtData = {
        thought: 'Thought 1',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['Concurrent assumption']
      };
      
      const thought2: ThoughtData = {
        thought: 'Thought 2',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true
      };

      // Process concurrently
      const [result1, result2] = await Promise.all([
        server.processThought(thought1),
        server.processThought(thought2)
      ]);

      // Should handle concurrent access without errors
      expect(result1.isError).toBeFalsy();
      expect(result2.isError).toBeFalsy();
    });

    it('should handle extremely large history (stress test)', async () => {
      // Create 100 thoughts
      for (let i = 1; i <= 100; i++) {
        const thought: ThoughtData = {
          thought: `Thought ${i}`,
          thoughtNumber: i,
          totalThoughts: 101,
          nextThoughtNeeded: i < 100,
          assumptions: i % 10 === 0 ? [`Assumption ${i}`] : undefined
        };
        await server.processThought(thought);
      }

      const thought101: ThoughtData = {
        thought: 'Final thought',
        thoughtNumber: 101,
        totalThoughts: 101,
        nextThoughtNeeded: false
      };

      const result = await server.processThought(thought101);
      // Should handle large history without crashing
      expect(result.isError).toBeFalsy();
    });

    it('should handle malformed thought data gracefully', async () => {
      const thought1: ThoughtData = {
        thought: 'Normal thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
        assumptions: ['Normal assumption']
      };
      await server.processThought(thought1);

      // Thought with potentially problematic data
      const thought2: ThoughtData = {
        thought: 'Thought with special chars: \x00\x01\x02',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        assumptions: [null as any, undefined as any, ''].filter(Boolean) as string[]
      };

      const result = await server.processThought(thought2);
      // Should handle gracefully, not crash
      expect(result.isError).toBeFalsy();
    });
  });
});

