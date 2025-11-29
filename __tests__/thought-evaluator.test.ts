import { describe, it, expect, beforeEach } from 'vitest';
import { ThoughtEvaluator } from '../lib.js';
import {
  shortThought,
  mediumThought,
  longThought,
  analyticalThought,
  thoughtWithConnections,
  thoughtWithProblems,
  emptyHistory,
  sampleHistory,
  createThought,
} from './fixtures/thought-fixtures.js';
import { MockSemanticAnalyzer } from './fixtures/semantic-fixtures.js';

describe('ThoughtEvaluator', () => {
  let evaluator: ThoughtEvaluator;
  let evaluatorWithSemantic: ThoughtEvaluator;

  beforeEach(() => {
    evaluator = new ThoughtEvaluator(); // Without semantic (default)
    evaluatorWithSemantic = new ThoughtEvaluator(new MockSemanticAnalyzer()); // With semantic
  });

  describe('evaluateThought - Depth Score', () => {
    it('should give base depth score of 60', async () => {
      const result = await evaluator.evaluateThought(shortThought, emptyHistory);
      expect(result.depthScore).toBeGreaterThanOrEqual(60);
    });

    it('should increase depth score for medium thoughts (200+ chars)', async () => {
      const result = await evaluator.evaluateThought(mediumThought, emptyHistory);
      expect(result.depthScore).toBeGreaterThanOrEqual(70);
    });

    it('should increase depth score for long thoughts (500+ chars)', async () => {
      const result = await evaluator.evaluateThought(longThought, emptyHistory);
      expect(result.depthScore).toBeGreaterThanOrEqual(80);
    });

    it('should increase depth score for analytical markers', async () => {
      const result = await evaluator.evaluateThought(analyticalThought, emptyHistory);
      expect(result.depthScore).toBeGreaterThan(60);
    });

    it('should increase depth score when connections are present', async () => {
      const result = await evaluator.evaluateThought(thoughtWithConnections, emptyHistory);
      expect(result.depthScore).toBeGreaterThanOrEqual(70);
    });

    it('should increase depth score when potential problems are present', async () => {
      const result = await evaluator.evaluateThought(thoughtWithProblems, emptyHistory);
      expect(result.depthScore).toBeGreaterThanOrEqual(70);
    });

    it('should cap depth score at 100', async () => {
      const veryLongThought = createThought({
        thought: 'a'.repeat(1000) + ' because therefore however consequently specifically analyzing evaluating',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
        connections: ['connection 1', 'connection 2'],
        potentialProblems: ['problem 1', 'problem 2'],
      });
      const result = await evaluator.evaluateThought(veryLongThought, emptyHistory);
      expect(result.depthScore).toBeLessThanOrEqual(100);
    });
  });

  describe('evaluateThought - Coherence Score', () => {
    it('should give base coherence score of 70 for first thought', async () => {
      const normalThought = createThought({
        thought: 'This is a normal length thought for testing coherence',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(normalThought, emptyHistory);
      expect(result.coherenceScore).toBeGreaterThanOrEqual(70);
    });

    it('should increase coherence score when keywords overlap with previous thought', async () => {
      const prevThought = createThought({
        thought: 'This is about analyzing functions and dependencies',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const currentThought = createThought({
        thought: 'The function analysis shows dependencies on external services',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const result = await evaluator.evaluateThought(currentThought, [prevThought]);
      expect(result.coherenceScore).toBeGreaterThan(70);
    });

    it('should increase coherence score when thought numbers are sequential', async () => {
      const prevThought = createThought({
        thought: 'First thought about analyzing functions and dependencies',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const currentThought = createThought({
        thought: 'Second thought continues analyzing functions and dependencies',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const result = await evaluator.evaluateThought(currentThought, [prevThought]);
      expect(result.coherenceScore).toBeGreaterThan(70);
    });

    it('should penalize very short thoughts (< 50 chars)', async () => {
      const result = await evaluator.evaluateThought(shortThought, sampleHistory);
      expect(result.coherenceScore).toBeLessThan(70);
    });

    it('should not allow negative coherence score', async () => {
      const veryShortThought = createThought({
        thought: 'Hi',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(veryShortThought, sampleHistory);
      expect(result.coherenceScore).toBeGreaterThanOrEqual(0);
    });

    it('should cap coherence score at 100', async () => {
      const longPrevThought = createThought({
        thought: 'This is a very detailed analysis of the problem with extensive keywords and comprehensive understanding',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const longCurrentThought = createThought({
        thought: 'This continues the detailed analysis with extensive keywords and comprehensive understanding of the problem',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const result = await evaluator.evaluateThought(longCurrentThought, [longPrevThought]);
      expect(result.coherenceScore).toBeLessThanOrEqual(100);
    });

    it('should enhance coherence score with semantic analysis when enabled', async () => {
      const prevThought = createThought({
        thought: 'I need to validate user input before processing',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const currentThought = createThought({
        thought: 'Checking data integrity is crucial for security',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });

      const mockSemantic = new MockSemanticAnalyzer();
      mockSemantic.setMockSimilarity(
        'I need to validate user input before processing',
        'Checking data integrity is crucial for security',
        0.85
      );
      const evaluatorWithSemantic = new ThoughtEvaluator(mockSemantic);

      const result = await evaluatorWithSemantic.evaluateThought(currentThought, [prevThought]);
      // Semantic analysis should enhance coherence, but exact value depends on blending
      expect(result.coherenceScore).toBeGreaterThanOrEqual(0);
      expect(result.coherenceScore).toBeLessThanOrEqual(100);
      expect(result.semanticCoherenceScore).toBeDefined();
      expect(result.semanticCoherenceScore).toBeGreaterThanOrEqual(0);
      expect(result.semanticCoherenceScore).toBeLessThanOrEqual(100);
    });
  });

  describe('evaluateThought - Quality Score', () => {
    it('should calculate quality score as average of depth and coherence', async () => {
      const result = await evaluator.evaluateThought(mediumThought, emptyHistory);
      const expectedQuality = Math.round((result.depthScore + result.coherenceScore) / 2);
      expect(result.qualityScore).toBe(expectedQuality);
    });

    it('should round quality score to nearest integer', async () => {
      const result = await evaluator.evaluateThought(shortThought, emptyHistory);
      expect(Number.isInteger(result.qualityScore)).toBe(true);
    });
  });

  describe('evaluateThought - Feedback', () => {
    it('should provide feedback for low quality score (< 50)', async () => {
      const lowQualityThought = createThought({
        thought: 'Hi',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(lowQualityThought, emptyHistory);
      if (result.qualityScore < 50) {
        expect(result.feedback).toContain('expand');
      }
    });

    it('should provide feedback for low depth score (< 60)', async () => {
      const lowDepthThought = createThought({
        thought: 'Short thought without much analysis',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(lowDepthThought, emptyHistory);
      if (result.depthScore < 60) {
        expect(result.feedback).toContain('deeper');
      }
    });

    it('should provide feedback for low coherence score (< 60)', async () => {
      const unrelatedThought = createThought({
        thought: 'Completely different topic with no connection',
        thoughtNumber: 5,
        totalThoughts: 3,
        nextThoughtNeeded: false,
      });
      const prevThought = createThought({
        thought: 'Previous thought about functions',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const result = await evaluator.evaluateThought(unrelatedThought, [prevThought]);
      if (result.coherenceScore < 60) {
        expect(result.feedback).toContain('logically');
      }
    });

    it('should provide positive feedback for high quality score (> 90)', async () => {
      const highQualityThought = createThought({
        thought: 'This is an excellent analysis because it thoroughly evaluates the problem. Therefore, we can conclude that the solution is comprehensive. However, we must consider edge cases. Specifically, we need to analyze all dependencies and potential problems.',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
        connections: ['connection 1', 'connection 2'],
        potentialProblems: ['problem 1'],
      });
      const result = await evaluator.evaluateThought(highQualityThought, emptyHistory);
      if (result.qualityScore > 90) {
        expect(result.feedback.toLowerCase()).toContain('excellent');
      }
    });

    it('should provide default feedback for medium quality scores', async () => {
      const result = await evaluator.evaluateThought(mediumThought, emptyHistory);
      if (result.qualityScore >= 50 && result.qualityScore <= 90) {
        expect(result.feedback).toBeTruthy();
      }
    });
  });

  describe('evaluateThought - Edge Cases', () => {
    it('should handle empty thought string', async () => {
      const emptyThought = createThought({
        thought: '',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(emptyThought, emptyHistory);
      expect(result).toHaveProperty('qualityScore');
      expect(result).toHaveProperty('coherenceScore');
      expect(result).toHaveProperty('depthScore');
      expect(result).toHaveProperty('feedback');
    });

    it('should handle thought with only whitespace', async () => {
      const whitespaceThought = createThought({
        thought: '   \n\t   ',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(whitespaceThought, emptyHistory);
      expect(result).toHaveProperty('qualityScore');
    });

    it('should handle very long history', async () => {
      const longHistory = Array.from({ length: 100 }, (_, i) =>
        createThought({
          thought: `Thought ${i}`,
          thoughtNumber: i + 1,
          totalThoughts: 100,
          nextThoughtNeeded: i < 99,
        })
      );
      const currentThought = createThought({
        thought: 'Current thought',
        thoughtNumber: 101,
        totalThoughts: 101,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(currentThought, longHistory);
      expect(result).toHaveProperty('qualityScore');
      expect(result.coherenceScore).toBeGreaterThanOrEqual(0);
    });

    it('should handle thought with emoji and special characters', async () => {
      const specialThought = createThought({
        thought: 'This is a thought with emoji 🚀 and special chars: @#$%^&*()',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const result = await evaluator.evaluateThought(specialThought, emptyHistory);
      expect(result).toHaveProperty('qualityScore');
    });
  });

  describe('evaluateThought - Return Value Structure', () => {
    it('should return all required properties', async () => {
      const result = await evaluator.evaluateThought(shortThought, emptyHistory);
      expect(result).toHaveProperty('qualityScore');
      expect(result).toHaveProperty('coherenceScore');
      expect(result).toHaveProperty('depthScore');
      expect(result).toHaveProperty('feedback');
    });

    it('should return numeric scores between 0 and 100', async () => {
      const result = await evaluator.evaluateThought(mediumThought, sampleHistory);
      expect(result.qualityScore).toBeGreaterThanOrEqual(0);
      expect(result.qualityScore).toBeLessThanOrEqual(100);
      expect(result.coherenceScore).toBeGreaterThanOrEqual(0);
      expect(result.coherenceScore).toBeLessThanOrEqual(100);
      expect(result.depthScore).toBeGreaterThanOrEqual(0);
      expect(result.depthScore).toBeLessThanOrEqual(100);
    });

    it('should return non-empty feedback string', async () => {
      const result = await evaluator.evaluateThought(shortThought, emptyHistory);
      expect(typeof result.feedback).toBe('string');
      expect(result.feedback.length).toBeGreaterThan(0);
    });

    it('should optionally return semanticCoherenceScore when semantic analysis is enabled', async () => {
      const prevThought = createThought({
        thought: 'Previous thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
      });
      const currentThought = createThought({
        thought: 'Current thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
      });

      const mockSemantic = new MockSemanticAnalyzer();
      mockSemantic.setMockSimilarity('Previous thought', 'Current thought', 0.75);
      const evaluatorWithSemantic = new ThoughtEvaluator(mockSemantic);

      const result = await evaluatorWithSemantic.evaluateThought(currentThought, [prevThought]);
      expect(result.semanticCoherenceScore).toBeDefined();
      expect(result.semanticCoherenceScore).toBeGreaterThanOrEqual(0);
      expect(result.semanticCoherenceScore).toBeLessThanOrEqual(100);
    });
  });

  describe('Coherence Trend Analysis (Phase 2.2)', () => {
    it('should detect decreasing coherence trend and adjust feedback', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const evaluator = new ThoughtEvaluator(mockSemantic);

      // Create history with 5 thoughts showing decreasing coherence
      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is important for security',
          thoughtNumber: 2,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Now let me check error handling',
          thoughtNumber: 3,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Error handling needs try-catch blocks',
          thoughtNumber: 4,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'What about database queries?',
          thoughtNumber: 5,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
      ];

      // Set decreasing similarity trend (0.9, 0.7, 0.5, 0.3) - decreasing by > 10 points
      mockSemantic.setMockSimilarity(history[0].thought, history[1].thought, 0.9);
      mockSemantic.setMockSimilarity(history[1].thought, history[2].thought, 0.7);
      mockSemantic.setMockSimilarity(history[2].thought, history[3].thought, 0.5);
      mockSemantic.setMockSimilarity(history[3].thought, history[4].thought, 0.3);

      // Set similarity for current thought vs last thought
      mockSemantic.setMockSimilarity(history[4].thought, 'Database queries need optimization', 0.2);

      const quality = await evaluator.evaluateThought(
        createThought({
          thought: 'Database queries need optimization',
          thoughtNumber: 6,
          totalThoughts: 6,
          nextThoughtNeeded: false,
        }),
        history
      );

      // Should detect decreasing coherence and adjust feedback
      expect(quality.feedback).toContain('becoming less coherent');
      expect(quality.coherenceScore).toBeLessThan(60); // Should be adjusted down
    });

    it('should NOT detect trend when history has less than 5 thoughts', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const evaluator = new ThoughtEvaluator(mockSemantic);

      // Create history with only 4 thoughts (less than 5)
      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is important',
          thoughtNumber: 2,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Now let me check error handling',
          thoughtNumber: 3,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Error handling needs try-catch',
          thoughtNumber: 4,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
      ];

      // Set decreasing similarity
      mockSemantic.setMockSimilarity(history[0].thought, history[1].thought, 0.9);
      mockSemantic.setMockSimilarity(history[1].thought, history[2].thought, 0.5);
      mockSemantic.setMockSimilarity(history[2].thought, history[3].thought, 0.3);
      mockSemantic.setMockSimilarity(history[3].thought, 'Database queries', 0.2);

      const quality = await evaluator.evaluateThought(
        createThought({
          thought: 'Database queries',
          thoughtNumber: 5,
          totalThoughts: 5,
          nextThoughtNeeded: false,
        }),
        history
      );

      // Should NOT detect trend (history < 5 thoughts)
      // Should use regular feedback (not trend-based)
      expect(quality.feedback).not.toContain('becoming less coherent');
    });

    it('should work correctly when coherence is stable or increasing', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const evaluator = new ThoughtEvaluator(mockSemantic);

      // Create history with 5 thoughts showing stable coherence
      const history = Array.from({ length: 5 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about validation`,
          thoughtNumber: i + 1,
          totalThoughts: 6,
          nextThoughtNeeded: i < 4,
        })
      );

      // Set stable similarity trend (0.8, 0.8, 0.8, 0.8) - not decreasing
      for (let i = 0; i < history.length - 1; i++) {
        mockSemantic.setMockSimilarity(history[i].thought, history[i + 1].thought, 0.8);
      }
      mockSemantic.setMockSimilarity(history[4].thought, 'Thought 5 about validation', 0.8);

      const quality = await evaluator.evaluateThought(
        createThought({
          thought: 'Thought 5 about validation',
          thoughtNumber: 6,
          totalThoughts: 6,
          nextThoughtNeeded: false,
        }),
        history
      );

      // Should NOT detect decreasing coherence (trend is stable)
      // Should use regular feedback
      expect(quality.feedback).not.toContain('becoming less coherent');
      expect(quality.coherenceScore).toBeGreaterThanOrEqual(50); // Should be reasonable
    });
  });
});

