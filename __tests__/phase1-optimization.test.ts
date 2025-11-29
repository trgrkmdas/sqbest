import { describe, it, expect } from 'vitest';
import { QuestionGenerator, ConnectionAnalyzer, InvestigationSuggester } from '../lib.js';
import { createThought } from './fixtures/thought-fixtures.js';

/**
 * Phase 1 Optimization Integration Tests
 * Tests all Phase 1 optimizations together with real-world scenarios
 */
describe('Phase 1 Optimizations - Integration Tests', () => {
  describe('Scenario 1: Large History (50+ thoughts)', () => {
    it('should handle large history efficiently with recent thoughts limit', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const connectionAnalyzer = new ConnectionAnalyzer(mockSemantic);

      // Create history with 50 thoughts
      const history = Array.from({ length: 50 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about function processData and validation`,
          thoughtNumber: i + 1,
          totalThoughts: 50,
          nextThoughtNeeded: i < 49,
        })
      );

      // Set high similarity for all pairs
      for (let i = 0; i < history.length; i++) {
        for (let j = i + 1; j < history.length; j++) {
          mockSemantic.setMockSimilarity(history[i].thought, history[j].thought, 0.85);
        }
      }

      const startTime = Date.now();
      const missing = await connectionAnalyzer.findMissingConnections(history);
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete in reasonable time (< 5 seconds for 50 thoughts)
      expect(duration).toBeLessThan(5000);
      
      // Should only return max 3 results (early exit)
      expect(missing.length).toBeLessThanOrEqual(3);
      
      // Should work correctly (not crash)
      expect(Array.isArray(missing)).toBe(true);
    });
  });

  describe('Scenario 2: Multiple Concepts (Many Questions)', () => {
    it('should limit questions to MAX_QUESTIONS with early exit', async () => {
      const generator = new QuestionGenerator();

      // Create input that would generate many questions
      const questions = await generator.generateContextualQuestions(
        ['function', 'bug', 'validation', 'dependency', 'problem'],
        ['code', 'error', 'security', 'testing'],
        'I need to analyze a function that has a bug and needs validation and has dependencies and I assume it works and there might be problems',
        [],
        ['potential issue 1', 'potential issue 2'],
        ['assumption 1', 'assumption 2']
      );

      // Should be limited to MAX_QUESTIONS (5)
      expect(questions.length).toBeLessThanOrEqual(5);
      expect(questions.length).toBeGreaterThan(0);
      
      // Should have diverse questions (not all from one concept)
      const uniqueQuestions = new Set(questions);
      expect(uniqueQuestions.size).toBe(questions.length); // No duplicates
    });
  });

  describe('Scenario 3: Repetitive Pattern Detection', () => {
    it('should detect 3+ thought repetitive pattern', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with repetitive pattern
      const history = [
        createThought({
          thought: 'I need to validate user input before processing',
          thoughtNumber: 1,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is crucial for security',
          thoughtNumber: 2,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'We must validate all user inputs',
          thoughtNumber: 3,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Validation should be done early',
          thoughtNumber: 4,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
      ];

      // Set high similarity between validation-related thoughts
      const validationThoughts = [
        'I need to validate user input before processing',
        'Input validation is crucial for security',
        'We must validate all user inputs',
        'Validation should be done early',
      ];

      for (let i = 0; i < validationThoughts.length; i++) {
        for (let j = i + 1; j < validationThoughts.length; j++) {
          mockSemantic.setMockSimilarity(validationThoughts[i], validationThoughts[j], 0.9);
        }
      }

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Validation should be done early', // Current thought (4th similar thought)
        history
      );

      // Should detect repetitive pattern
      const hasPatternQuestion = questions.some(q => 
        q.includes('similar concepts') || 
        q.includes('thoughts') || 
        q.includes('consolidating')
      );
      expect(hasPatternQuestion).toBe(true);
    });

    it('should NOT detect pattern when thoughts are different', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with different topics
      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 4,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'There is a bug in the authentication function',
          thoughtNumber: 2,
          totalThoughts: 4,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'The function depends on external API',
          thoughtNumber: 3,
          totalThoughts: 4,
          nextThoughtNeeded: true,
        }),
      ];

      // Set low similarity (different topics)
      mockSemantic.setMockSimilarity('I need to validate user input', 'There is a bug in the authentication function', 0.3);
      mockSemantic.setMockSimilarity('I need to validate user input', 'The function depends on external API', 0.3);
      mockSemantic.setMockSimilarity('There is a bug in the authentication function', 'The function depends on external API', 0.3);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'I need to check error handling', // Current thought (different topic)
        history
      );

      // Should NOT detect pattern (thoughts are different)
      const hasPatternQuestion = questions.some(q => 
        q.includes('similar concepts') && 
        q.includes('thoughts') &&
        q.includes('consolidating')
      );
      expect(hasPatternQuestion).toBe(false);
    });
  });

  describe('Scenario 4: InvestigationSuggester Early Exit', () => {
    it('should limit suggestions to MAX_SUGGESTIONS with early exit', () => {
      const suggester = new InvestigationSuggester();

      // Create history that would generate multiple suggestions
      const history = [
        createThought({
          thought: 'I need to analyze function processData',
          thoughtNumber: 1,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'There is a bug in the code',
          thoughtNumber: 2,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Function needs validation',
          thoughtNumber: 3,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
      ];

      const suggestions = suggester.suggestMissingTopics(history);

      // Should be limited to MAX_SUGGESTIONS (2)
      expect(suggestions.length).toBeLessThanOrEqual(2);
      expect(suggestions.length).toBeGreaterThan(0);
      
      // Should have valid structure
      suggestions.forEach(suggestion => {
        expect(suggestion).toHaveProperty('topic');
        expect(suggestion).toHaveProperty('reason');
        expect(suggestion).toHaveProperty('suggestedQuestions');
        expect(Array.isArray(suggestion.suggestedQuestions)).toBe(true);
      });
    });
  });

  describe('Scenario 5: Performance with All Optimizations Combined', () => {
    it('should complete analysis quickly with all Phase 1 optimizations', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const questionGenerator = new QuestionGenerator(mockSemantic);
      const connectionAnalyzer = new ConnectionAnalyzer(mockSemantic);

      // Create large history (30 thoughts)
      const history = Array.from({ length: 30 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about function processData and validation and bug`,
          thoughtNumber: i + 1,
          totalThoughts: 30,
          nextThoughtNeeded: i < 29,
        })
      );

      // Set similarities
      for (let i = 0; i < history.length; i++) {
        for (let j = i + 1; j < history.length; j++) {
          mockSemantic.setMockSimilarity(history[i].thought, history[j].thought, 0.7);
        }
      }

      const startTime = Date.now();
      
      // Run all analyzers
      const [questions, missing] = await Promise.all([
        questionGenerator.generateContextualQuestions(
          ['function', 'bug', 'validation'],
          ['code'],
          'I need to analyze function processData',
          history
        ),
        connectionAnalyzer.findMissingConnections(history)
      ]);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete in reasonable time (< 10 seconds)
      expect(duration).toBeLessThan(10000);
      
      // Should respect limits
      expect(questions.length).toBeLessThanOrEqual(5);
      expect(missing.length).toBeLessThanOrEqual(3);
      
      // Should work correctly
      expect(Array.isArray(questions)).toBe(true);
      expect(Array.isArray(missing)).toBe(true);
    });
  });

  describe('Scenario 6: Edge Cases', () => {
    it('should handle empty history gracefully', async () => {
      const generator = new QuestionGenerator();
      const questions = await generator.generateContextualQuestions(
        ['function'],
        ['code'],
        'I need to analyze a function',
        []
      );

      // Should still generate questions (no history needed for concept detection)
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeLessThanOrEqual(5);
    });

    it('should handle history with only 1 thought', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 2,
          nextThoughtNeeded: true,
        }),
      ];

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Input validation is important',
        history
      );

      // Should work (2 thought comparison, not 3+ pattern detection)
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeLessThanOrEqual(5);
    });

    it('should handle history with exactly 2 thoughts', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is important',
          thoughtNumber: 2,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
      ];

      mockSemantic.setMockSimilarity('I need to validate user input', 'Input validation is important', 0.9);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'We should validate all inputs',
        history
      );

      // Should work (2 thought comparison, not 3+ pattern detection)
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeLessThanOrEqual(5);
      
      // Should NOT detect pattern (need 3+ thoughts)
      const hasPatternQuestion = questions.some(q => 
        q.includes('similar concepts') && 
        q.includes('thoughts') &&
        q.includes('consolidating')
      );
      expect(hasPatternQuestion).toBe(false);
    });
  });
});

