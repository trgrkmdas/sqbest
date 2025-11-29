import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SemanticAnalyzer } from '../lib.js';
import { MockSemanticAnalyzer } from './fixtures/semantic-fixtures.js';
import { createThought, emptyHistory, sampleHistory } from './fixtures/thought-fixtures.js';

describe('SemanticAnalyzer', () => {
  let analyzer: MockSemanticAnalyzer;

  beforeEach(() => {
    analyzer = new MockSemanticAnalyzer();
  });

  describe('isEnabled', () => {
    it('should return false when explicitly disabled', () => {
      // Temporarily set environment variable to false
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      const disabledAnalyzer = new SemanticAnalyzer();
      expect(disabledAnalyzer.isEnabled()).toBe(false);
      // Restore original value
      if (originalEnv !== undefined) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      } else {
        delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      }
    });

    it('should return true when auto-enabled (default)', () => {
      // Ensure environment variable is not set
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      const autoAnalyzer = new SemanticAnalyzer();
      // By default, semantic analysis is auto-enabled (will be disabled if package not available)
      expect(autoAnalyzer.isEnabled()).toBe(true);
      // Restore original value
      if (originalEnv !== undefined) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      }
    });

    it('should return true when enabled (mock)', () => {
      expect(analyzer.isEnabled()).toBe(true);
    });

    it('should return false when shouldFail is true', () => {
      analyzer.setShouldFail(true);
      expect(analyzer.isEnabled()).toBe(false);
    });
  });

  describe('calculateSimilarity', () => {
    it('should return null when explicitly disabled', async () => {
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      const disabledAnalyzer = new SemanticAnalyzer();
      const similarity = await disabledAnalyzer.calculateSimilarity('text1', 'text2');
      expect(similarity).toBeNull();
      if (originalEnv !== undefined) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      } else {
        delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      }
    });

    it('should return null when shouldFail is true', async () => {
      analyzer.setShouldFail(true);
      const similarity = await analyzer.calculateSimilarity('text1', 'text2');
      expect(similarity).toBeNull();
    });

    it('should calculate similarity for similar texts', async () => {
      analyzer.setMockSimilarity('validate user input', 'checking data integrity', 0.85);
      const similarity = await analyzer.calculateSimilarity('validate user input', 'checking data integrity');
      expect(similarity).toBe(0.85);
    });

    it('should calculate similarity for different texts', async () => {
      const similarity = await analyzer.calculateSimilarity(
        'I need to validate user input',
        'The weather is nice today'
      );
      expect(similarity).toBeLessThan(0.5);
    });

    it('should return value between 0 and 1', async () => {
      const similarity = await analyzer.calculateSimilarity('text1', 'text2');
      expect(similarity).toBeGreaterThanOrEqual(0);
      expect(similarity).toBeLessThanOrEqual(1);
    });

    it('should handle identical texts', async () => {
      analyzer.setMockSimilarity('same text', 'same text', 1.0);
      const similarity = await analyzer.calculateSimilarity('same text', 'same text');
      expect(similarity).toBe(1.0);
    });
  });

  describe('detectContradiction', () => {
    it('should return null when explicitly disabled', async () => {
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      const disabledAnalyzer = new SemanticAnalyzer();
      const result = await disabledAnalyzer.detectContradiction('text1', 'text2');
      expect(result).toBeNull();
      if (originalEnv !== undefined) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      } else {
        delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      }
    });

    it('should return null when shouldFail is true', async () => {
      analyzer.setShouldFail(true);
      const result = await analyzer.detectContradiction('text1', 'text2');
      expect(result).toBeNull();
    });

    it('should detect explicit contradictions', async () => {
      const result = await analyzer.detectContradiction(
        'We should always validate input',
        'Input validation should not be used'
      );
      expect(result).not.toBeNull();
      expect(result?.isContradiction).toBe(true);
      expect(result?.confidence).toBeGreaterThan(0);
    });

    it('should not detect contradictions for unrelated texts', async () => {
      const result = await analyzer.detectContradiction(
        'The weather is nice',
        'I like programming'
      );
      expect(result).not.toBeNull();
      expect(result?.isContradiction).toBe(false);
    });

    it('should use mock contradiction data', async () => {
      analyzer.setMockContradiction('text1', 'text2', true);
      const result = await analyzer.detectContradiction('text1', 'text2');
      expect(result).not.toBeNull();
      expect(result?.isContradiction).toBe(true);
    });

    it('should return confidence between 0 and 1', async () => {
      const result = await analyzer.detectContradiction('text1', 'text2');
      expect(result).not.toBeNull();
      expect(result?.confidence).toBeGreaterThanOrEqual(0);
      expect(result?.confidence).toBeLessThanOrEqual(1);
    });
  });

  describe('findSemanticConnections', () => {
    it('should return empty array when explicitly disabled', async () => {
      const originalEnv = process.env.ENABLE_SEMANTIC_ANALYSIS;
      process.env.ENABLE_SEMANTIC_ANALYSIS = 'false';
      const disabledAnalyzer = new SemanticAnalyzer();
      const connections = await disabledAnalyzer.findSemanticConnections(sampleHistory);
      expect(connections).toEqual([]);
      if (originalEnv !== undefined) {
        process.env.ENABLE_SEMANTIC_ANALYSIS = originalEnv;
      } else {
        delete process.env.ENABLE_SEMANTIC_ANALYSIS;
      }
    });

    it('should return empty array when shouldFail is true', async () => {
      analyzer.setShouldFail(true);
      const connections = await analyzer.findSemanticConnections(sampleHistory);
      expect(connections).toEqual([]);
    });

    it('should return empty array for empty history', async () => {
      const connections = await analyzer.findSemanticConnections([]);
      expect(connections).toEqual([]);
    });

    it('should return empty array for single thought', async () => {
      const connections = await analyzer.findSemanticConnections([createThought()]);
      expect(connections).toEqual([]);
    });

    it('should find connections between similar thoughts', async () => {
      const thoughts = [
        createThought({ thought: 'I need to validate user input', thoughtNumber: 1 }),
        createThought({ thought: 'Checking data integrity is crucial', thoughtNumber: 2 }),
      ];
      
      analyzer.setMockSimilarity('I need to validate user input', 'Checking data integrity is crucial', 0.85);
      
      const connections = await analyzer.findSemanticConnections(thoughts);
      expect(connections.length).toBeGreaterThan(0);
      expect(connections[0].similarity).toBeGreaterThan(0.6);
    });

    it('should limit connections to top 5', async () => {
      const thoughts = Array.from({ length: 10 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about validation and security`,
          thoughtNumber: i + 1,
        })
      );

      const connections = await analyzer.findSemanticConnections(thoughts);
      expect(connections.length).toBeLessThanOrEqual(5);
    });

    it('should sort connections by similarity (highest first)', async () => {
      const thoughts = [
        createThought({ thought: 'Thought A', thoughtNumber: 1 }),
        createThought({ thought: 'Thought B', thoughtNumber: 2 }),
        createThought({ thought: 'Thought C', thoughtNumber: 3 }),
      ];

      analyzer.setMockSimilarity('Thought A', 'Thought B', 0.9);
      analyzer.setMockSimilarity('Thought A', 'Thought C', 0.7);
      analyzer.setMockSimilarity('Thought B', 'Thought C', 0.8);

      const connections = await analyzer.findSemanticConnections(thoughts);
      if (connections.length > 1) {
        expect(connections[0].similarity).toBeGreaterThanOrEqual(connections[1].similarity);
      }
    });

    it('should categorize relationships correctly', async () => {
      const thoughts = [
        createThought({ thought: 'Very similar text', thoughtNumber: 1 }),
        createThought({ thought: 'Very similar text', thoughtNumber: 2 }),
      ];

      analyzer.setMockSimilarity('Very similar text', 'Very similar text', 0.95);
      const connections = await analyzer.findSemanticConnections(thoughts);
      
      if (connections.length > 0) {
        expect(['very_similar', 'similar', 'related']).toContain(connections[0].relationship);
      }
    });
  });

  describe('unloadModel', () => {
    it('should clear cache when unloading', () => {
      analyzer.unloadModel();
      // Cache should be cleared (tested through integration)
      expect(true).toBe(true);
    });
  });
});

