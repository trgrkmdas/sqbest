import { describe, it, expect, beforeEach } from 'vitest';
import { ProblemDetector } from '../lib.js';
import { MockSemanticAnalyzer } from './fixtures/semantic-fixtures.js';

describe('ProblemDetector', () => {
  let detector: ProblemDetector;
  let mockSemantic: MockSemanticAnalyzer;

  beforeEach(() => {
    mockSemantic = new MockSemanticAnalyzer();
    detector = new ProblemDetector(mockSemantic);
  });

  describe('Keyword-based detection (backward compatibility)', () => {
    it('should detect null handling problems', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null values',
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(problems.length).toBeGreaterThan(0);
      expect(problems.some(p => p.toLowerCase().includes('null'))).toBe(true);
    });

    it('should detect error handling problems', async () => {
      const problems = await detector.detectPotentialProblems(
        'This function might throw an error',
        ['error'],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(problems.length).toBeGreaterThan(0);
      expect(problems.some(p => p.toLowerCase().includes('error'))).toBe(true);
    });

    it('should detect input validation problems', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to process input parameters',
        ['input', 'parameter'],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(problems.length).toBeGreaterThan(0);
      expect(problems.some(p => p.toLowerCase().includes('validation'))).toBe(true);
    });

    it('should not detect problems when already handled', async () => {
      const problems = await detector.detectPotentialProblems(
        'I check for null values and handle them',
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );
      // Should not detect problem if null is already checked
      expect(problems.some(p => p.toLowerCase().includes('null'))).toBe(false);
    });

    it('should respect user-provided problems when sufficient', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null',
        ['null'],
        [],
        ['Null/undefined input handling might be missing in edge cases'],
        undefined,
        undefined
      );
      // Should not auto-generate if user provided sufficient problems
      expect(problems.length).toBe(0);
    });

    it('should auto-detect when user-provided problems are too short', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null',
        ['null'],
        [],
        ['problem'], // Too short, less than 15 characters
        undefined,
        undefined
      );
      // Should auto-generate because user problem is insufficient
      expect(problems.length).toBeGreaterThan(0);
      expect(problems.some(p => p.toLowerCase().includes('null'))).toBe(true);
    });

    it('should auto-detect when user-provided problems are only generic words', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null',
        ['null'],
        [],
        ['problem', 'hata'], // Only generic words
        undefined,
        undefined
      );
      // Should auto-generate because user problems are too generic
      expect(problems.length).toBeGreaterThan(0);
    });

    it('should auto-detect when user-provided problems are empty strings', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null',
        ['null'],
        [],
        ['', '   '], // Empty or whitespace-only
        undefined,
        undefined
      );
      // Should auto-generate because user problems are empty
      expect(problems.length).toBeGreaterThan(0);
    });

    it('should limit to 5 problems', async () => {
      const problems = await detector.detectPotentialProblems(
        'I need to handle null, errors, validate inputs, check edge cases, and optimize performance',
        ['null', 'error', 'input', 'edge case', 'performance', 'memory'],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(problems.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Semantic enhancement', () => {
    it('should detect problems using semantic analysis', async () => {
      // Set up mock: concept mentioned but not handled
      // Mock all null_handling concept synonyms with high similarity (concept mentioned)
      const thought = 'I need to handle null values';
      mockSemantic.setMockSimilarity(thought, 'I need to check for null values', 0.85);
      mockSemantic.setMockSimilarity(thought, 'I should handle null inputs', 0.82);
      mockSemantic.setMockSimilarity(thought, 'Null checking is required', 0.80);
      mockSemantic.setMockSimilarity(thought, 'I must validate for null', 0.78);
      mockSemantic.setMockSimilarity(thought, 'Null values need to be handled', 0.75);
      
      // Mock handled patterns with low similarity (not handled)
      mockSemantic.setMockSimilarity(thought, 'I check for null', 0.3);
      mockSemantic.setMockSimilarity(thought, 'I handle null values', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Null checking is done', 0.3);
      mockSemantic.setMockSimilarity(thought, 'I validate null inputs', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Null values are checked', 0.3);
      mockSemantic.setMockSimilarity(thought, 'I guard against null', 0.3);

      const problems = await detector.detectPotentialProblems(
        thought,
        [],
        [],
        undefined,
        undefined,
        undefined
      );

      expect(problems.length).toBeGreaterThan(0);
      expect(problems.some(p => p.toLowerCase().includes('semantic'))).toBe(true);
    });

    it('should not detect problems when semantically handled', async () => {
      // Set up mock: concept mentioned and handled
      mockSemantic.setMockSimilarity(
        'I need to handle null values',
        'I need to check for null values',
        0.85
      );
      mockSemantic.setMockSimilarity(
        'I need to handle null values',
        'I check for null',
        0.75 // High similarity = handled
      );

      const problems = await detector.detectPotentialProblems(
        'I need to handle null values and I check for null',
        [],
        [],
        undefined,
        undefined,
        undefined
      );

      // Should not detect problem if semantically handled
      const nullProblems = problems.filter(p => p.toLowerCase().includes('null'));
      expect(nullProblems.length).toBe(0);
    });

    it('should detect error handling using semantic analysis', async () => {
      const thought = 'I need to handle errors in this function';
      // Mock error_handling concept synonyms with high similarity
      mockSemantic.setMockSimilarity(thought, 'I need to handle errors', 0.9);
      mockSemantic.setMockSimilarity(thought, 'Error handling is required', 0.85);
      mockSemantic.setMockSimilarity(thought, 'I should catch exceptions', 0.82);
      mockSemantic.setMockSimilarity(thought, 'Try-catch blocks are needed', 0.80);
      mockSemantic.setMockSimilarity(thought, 'Exception handling is necessary', 0.78);
      
      // Mock handled patterns with low similarity (not handled)
      mockSemantic.setMockSimilarity(thought, 'I handle errors', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Try-catch is implemented', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Error handling is done', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Exceptions are caught', 0.3);
      mockSemantic.setMockSimilarity(thought, 'I catch exceptions', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Error handling is implemented', 0.3);

      const problems = await detector.detectPotentialProblems(
        thought,
        [],
        [],
        undefined,
        undefined,
        undefined
      );

      expect(problems.some(p => p.toLowerCase().includes('error'))).toBe(true);
    });

    it('should work without semantic analyzer (backward compatibility)', async () => {
      const detectorWithoutSemantic = new ProblemDetector();
      const problems = await detectorWithoutSemantic.detectPotentialProblems(
        'I need to handle null values',
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );

      // Should still work with keyword-based detection
      expect(problems.length).toBeGreaterThan(0);
    });

    it('should gracefully degrade when semantic analysis fails', async () => {
      mockSemantic.setShouldFail(true);

      const problems = await detector.detectPotentialProblems(
        'I need to handle null values',
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );

      // Should fall back to keyword-based detection
      expect(problems.length).toBeGreaterThan(0);
    });
  });

  describe('Hybrid approach (keyword + semantic)', () => {
    it('should merge keyword and semantic problems', async () => {
      const thought = 'I need to handle null values and errors';
      // Keyword-based will detect null problem (has 'null' keyword)
      // Semantic will detect error handling problem
      
      // Mock error_handling concept
      mockSemantic.setMockSimilarity(thought, 'I need to handle errors', 0.9);
      mockSemantic.setMockSimilarity(thought, 'Error handling is required', 0.85);
      mockSemantic.setMockSimilarity(thought, 'I should catch exceptions', 0.82);
      mockSemantic.setMockSimilarity(thought, 'Try-catch blocks are needed', 0.80);
      mockSemantic.setMockSimilarity(thought, 'Exception handling is necessary', 0.78);
      
      // Mock handled patterns with low similarity
      mockSemantic.setMockSimilarity(thought, 'I handle errors', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Try-catch is implemented', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Error handling is done', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Exceptions are caught', 0.3);
      mockSemantic.setMockSimilarity(thought, 'I catch exceptions', 0.3);
      mockSemantic.setMockSimilarity(thought, 'Error handling is implemented', 0.3);

      const problems = await detector.detectPotentialProblems(
        thought,
        ['null', 'error'],
        [],
        undefined,
        undefined,
        undefined
      );

      // Should have both keyword-based (null) and semantic (error) problems
      expect(problems.length).toBeGreaterThan(1);
      expect(problems.some(p => p.toLowerCase().includes('null'))).toBe(true);
      expect(problems.some(p => p.toLowerCase().includes('error'))).toBe(true);
    });

    it('should prevent duplicates between keyword and semantic', async () => {
      // Both keyword and semantic detect null problem
      mockSemantic.setMockSimilarity(
        'I need to handle null',
        'I need to check for null values',
        0.85
      );
      mockSemantic.setMockSimilarity(
        'I need to handle null',
        'I check for null',
        0.3
      );

      const problems = await detector.detectPotentialProblems(
        'I need to handle null values',
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );

      // Should not have duplicate null problems
      const nullProblems = problems.filter(p => p.toLowerCase().includes('null'));
      expect(nullProblems.length).toBeLessThanOrEqual(1);
    });

    it('should suppress semantic problem when it is semantically similar to a keyword problem', async () => {
      const thought = 'This function might throw an error';
      // Keyword-based will detect error problem (has 'error' keyword)
      // Force detectSemanticProblems to return a semantic-formatted problem
      detector.detectSemanticProblems = async () => ['Error handling might be incomplete (semantic analysis)'];
      // Mock similarity between semantic-formatted problem and keyword problem to be high
      mockSemantic.setMockSimilarity(
        'Error handling might be incomplete (semantic analysis)',
        'Error handling might be incomplete',
        0.82
      );

      const problems = await detector.detectPotentialProblems(
        thought,
        ['error'],
        []
      );

      const errorProblems = problems.filter(p => p.toLowerCase().includes('error'));
      // Should only have one error-related problem (no duplicate)
      expect(errorProblems.length).toBe(1);
    });

    it('should include semantic problem when similarity to keyword problem is low', async () => {
      const thought = 'This function might throw an error';
      detector.detectSemanticProblems = async () => ['Runtime exception scenarios need attention (semantic analysis)'];
      // Mock low similarity between semantic phrasing and keyword problem string
      mockSemantic.setMockSimilarity(
        'Runtime exception scenarios need attention (semantic analysis)',
        'Error handling might be incomplete',
        0.3
      );

      const problems = await detector.detectPotentialProblems(
        thought,
        ['error'],
        []
      );

      const errorProblems = problems.filter(p => p.toLowerCase().includes('error'));
      // Should have both keyword and semantic problems (or at least more than 0)
      expect(errorProblems.length).toBeGreaterThanOrEqual(1);
      // Semantic message should be present when not considered duplicate
      expect(problems.some(p => p.toLowerCase().includes('semantic'))).toBe(true);
    });
  });

  describe('Edge cases', () => {
    it('should handle empty thought', async () => {
      const problems = await detector.detectPotentialProblems('', [], [], undefined, undefined, undefined);
      expect(Array.isArray(problems)).toBe(true);
      expect(problems.length).toBe(0);
    });

    it('should handle thought with no keywords', async () => {
      const problems = await detector.detectPotentialProblems(
        'This is a simple thought',
        [],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(Array.isArray(problems)).toBe(true);
    });

    it('should handle very long thought', async () => {
      const longThought = 'I need to handle null values '.repeat(100);
      const problems = await detector.detectPotentialProblems(
        longThought,
        ['null'],
        [],
        undefined,
        undefined,
        undefined
      );
      expect(Array.isArray(problems)).toBe(true);
    });
  });
});

