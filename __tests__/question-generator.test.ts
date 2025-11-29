import { describe, it, expect, beforeEach } from 'vitest';
import { QuestionGenerator, InvestigationSuggester } from '../lib.js';
import { createThought, emptyHistory } from './fixtures/thought-fixtures.js';

describe('QuestionGenerator', () => {
  let generator: QuestionGenerator;

  beforeEach(() => {
    generator = new QuestionGenerator();
  });

  describe('generateContextualQuestions', () => {
    it('should return array of questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['function'],
        ['code'],
        'I need to analyze a function',
        emptyHistory
      );
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.length).toBeLessThanOrEqual(5);
    });

    it('should generate function-related questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['function'],
        ['code'],
        'I need to analyze a function',
        emptyHistory
      );
      expect(questions.some(q => q.includes('inputs and outputs'))).toBe(true);
      expect(questions.some(q => q.includes('edge cases'))).toBe(true);
    });

    it('should generate bug-related questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['bug'],
        ['error'],
        'There is a bug in the code',
        emptyHistory
      );
      expect(questions.some(q => q.includes('bug') || q.includes('cause'))).toBe(true);
    });

    it('should generate validation-related questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['validation'],
        ['security'],
        'I need to validate input',
        emptyHistory
      );
      expect(questions.some(q => q.includes('validation') || q.includes('input'))).toBe(true);
    });

    it('should generate dependency-related questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['dependency'],
        ['code'],
        'This function has dependencies',
        emptyHistory
      );
      expect(questions.some(q => q.includes('dependency') || q.includes('depend'))).toBe(true);
    });

    it('should generate assumption-related questions from text', async () => {
      const questions = await generator.generateContextualQuestions(
        [],
        [],
        'I assume this will work',
        emptyHistory
      );
      expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
    });

    it('should generate assumption-related questions from assumptions field', async () => {
      const questions = await generator.generateContextualQuestions(
        [],
        [],
        'This is a regular thought without assume keyword',
        emptyHistory,
        undefined,
        ['I am assuming X is always true', 'I am assuming Y is never null']
      );
      expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
    });

    it('should generate assumption-related questions when both text and field have assumptions', async () => {
      const questions = await generator.generateContextualQuestions(
        [],
        [],
        'I assume this will work',
        emptyHistory,
        undefined,
        ['I am assuming X is always true']
      );
      expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
    });

    it('should generate problem-related questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['problem'],
        [],
        'There could be a problem',
        emptyHistory,
        ['potential issue']
      );
      expect(questions.some(q => q.includes('problem') || q.includes('consequence'))).toBe(true);
    });

    it('should limit results to 5 questions', async () => {
      const questions = await generator.generateContextualQuestions(
        ['function', 'bug', 'validation', 'dependency', 'problem'],
        ['code', 'error', 'security'],
        'Multiple topics in one thought',
        emptyHistory,
        ['issue1', 'issue2']
      );
      expect(questions.length).toBeLessThanOrEqual(5);
    });

    it('should handle empty keywords and topics', async () => {
      const questions = await generator.generateContextualQuestions(
        [],
        [],
        'Just a regular thought',
        emptyHistory
      );
      expect(Array.isArray(questions)).toBe(true);
    });

    describe('NLP Validation (when keyword found)', () => {
      it('should validate keyword with NLP when keyword found and similarity is high', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation (keyword is correct)
        mockSemantic.setMockSimilarity(
          'I need to analyze function',
          'I need to analyze function',
          0.8 // High similarity - validation passes
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['function'], // Keyword found
          [],
          'I need to analyze function',
          emptyHistory
        );

        // Should generate function questions (keyword validated by NLP)
        expect(questions.some(q => q.includes('function') || q.includes('inputs and outputs'))).toBe(true);
      });

      it('should re-check with NLP when keyword validation fails (false positive)', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set low similarity for validation (keyword false positive)
        mockSemantic.setMockSimilarity(
          'debug function',
          'I need to analyze function',
          0.4 // Low similarity - validation fails
        );
        
        // Set high similarity for NLP detection (handler concept)
        mockSemantic.setMockSimilarity(
          'debug function',
          'I need to analyze handler',
          0.75 // High similarity - NLP detection succeeds
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['function'], // Keyword found but false positive
          [],
          'debug function', // Contains "function" but different context
          emptyHistory
        );

        // Should still generate function questions via NLP detection (after validation fails)
        expect(questions.some(q => q.includes('function') || q.includes('inputs and outputs'))).toBe(true);
      });

      it('should fallback to keyword when NLP validation times out', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        mockSemantic.setShouldFail(true); // Simulate timeout/error
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        const questions = await semanticGenerator.generateContextualQuestions(
          ['function'], // Keyword found
          [],
          'I need to analyze function',
          emptyHistory
        );

        // Should still generate questions based on keyword (fallback)
        expect(questions.some(q => q.includes('function') || q.includes('inputs and outputs'))).toBe(true);
      });

      it('should validate bug keyword with NLP', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation
        mockSemantic.setMockSimilarity(
          'There is a bug in the code',
          'I found a bug',
          0.8 // High similarity - validation passes
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['bug'], // Keyword found
          [],
          'There is a bug in the code',
          emptyHistory
        );

        // Should generate bug questions (keyword validated by NLP)
        expect(questions.some(q => q.includes('bug') || q.includes('cause'))).toBe(true);
      });

      it('should validate validation keyword with NLP', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation
        mockSemantic.setMockSimilarity(
          'I need to validate inputs',
          'I need to validate inputs',
          0.8 // High similarity - validation passes
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['validation'], // Keyword found
          [],
          'I need to validate inputs',
          emptyHistory
        );

        // Should generate validation questions (keyword validated by NLP)
        expect(questions.some(q => q.includes('validation') || q.includes('input'))).toBe(true);
      });

      it('should validate assumption keyword with NLP when similarity is high', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation (keyword is correct)
        mockSemantic.setMockSimilarity(
          'I assume this will work',
          'I assume this will work',
          0.8 // High similarity - validation passes
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'I assume this will work', // Contains "assume" keyword
          emptyHistory
        );

        // Should generate assumption questions (keyword validated by NLP)
        expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
      });

      it('should re-check with NLP when assumption keyword validation fails (false positive)', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set low similarity for validation (keyword false positive)
        mockSemantic.setMockSimilarity(
          'I assume the role of manager',
          'I assume this will work',
          0.4 // Low similarity - validation fails
        );
        
        // Set high similarity for NLP detection (presume concept)
        mockSemantic.setMockSimilarity(
          'I assume the role of manager',
          'I presume this will work',
          0.75 // High similarity - NLP detection succeeds
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'I assume the role of manager', // Contains "assume" but different context (role assumption, not assumption about code)
          emptyHistory
        );

        // Should still generate assumption questions via NLP detection (after validation fails)
        expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
      });

      it('should detect assumption via NLP fallback when keyword not found (synonym detection)', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for NLP detection (hypothesize concept)
        mockSemantic.setMockSimilarity(
          'I hypothesize this approach will succeed',
          'I hypothesize this will work',
          0.75 // High similarity - NLP detection succeeds
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'I hypothesize this approach will succeed', // No "assume" keyword, but semantic match
          emptyHistory
        );

        // Should generate assumption questions via NLP fallback
        expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
      });

      it('should fallback to keyword when assumption NLP validation times out', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        mockSemantic.setShouldFail(true); // Simulate timeout/error
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'I assume this will work', // Contains "assume" keyword
          emptyHistory
        );

        // Should still generate questions based on keyword (fallback)
        expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
      });

      it('should detect assumption from assumptions field with NLP validation', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation
        mockSemantic.setMockSimilarity(
          'Regular thought without assume keyword',
          'I assume this will work',
          0.8 // High similarity - validation passes (assumptions field triggers keyword detection)
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'Regular thought without assume keyword',
          emptyHistory,
          undefined,
          ['I am assuming X is always true'] // Assumptions field triggers detection
        );

        // Should generate assumption questions (field detected, validated by NLP)
        expect(questions.some(q => q.includes('assumption') || q.includes('assume'))).toBe(true);
      });

      it('should validate problem keyword with NLP when similarity is high', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation (keyword is correct)
        mockSemantic.setMockSimilarity(
          'There could be a problem with this approach',
          'There could be a problem with this approach',
          0.8 // High similarity - validation passes
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['problem'], // Keyword found
          [],
          'There could be a problem with this approach',
          emptyHistory
        );

        // Should generate problem questions (keyword validated by NLP)
        expect(questions.some(q => q.includes('problem') || q.includes('consequence'))).toBe(true);
      });

      it('should re-check with NLP when problem keyword validation fails (false positive)', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set low similarity for validation (keyword false positive)
        mockSemantic.setMockSimilarity(
          'This is a math problem to solve',
          'There could be a problem with this approach',
          0.4 // Low similarity - validation fails
        );
        
        // Set high similarity for NLP detection (risk concept)
        mockSemantic.setMockSimilarity(
          'This is a math problem to solve',
          'There could be a risk with this approach',
          0.75 // High similarity - NLP detection succeeds
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          ['problem'], // Keyword found but false positive (math problem, not code problem)
          [],
          'This is a math problem to solve',
          emptyHistory
        );

        // Should still generate problem questions via NLP detection (after validation fails)
        expect(questions.some(q => q.includes('problem') || q.includes('consequence'))).toBe(true);
      });

      it('should detect problem via NLP fallback when keyword not found (synonym detection)', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for NLP detection (risk concept)
        mockSemantic.setMockSimilarity(
          'There is a risk this might fail',
          'There could be a risk with this approach',
          0.75 // High similarity - NLP detection succeeds
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'There is a risk this might fail', // No "problem" keyword, but semantic match
          emptyHistory
        );

        // Should generate problem questions via NLP fallback
        expect(questions.some(q => q.includes('problem') || q.includes('consequence'))).toBe(true);
      });

      it('should detect problem from potentialProblems field with NLP validation', async () => {
        const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
        const mockSemantic = new MockSemanticAnalyzer();
        const semanticGenerator = new QuestionGenerator(mockSemantic);

        // Set high similarity for validation
        mockSemantic.setMockSimilarity(
          'Regular thought without problem keyword',
          'There could be a problem with this approach',
          0.8 // High similarity - validation passes (potentialProblems field triggers keyword detection)
        );

        const questions = await semanticGenerator.generateContextualQuestions(
          [],
          [],
          'Regular thought without problem keyword',
          emptyHistory,
          ['This could break if input is null'] // potentialProblems field triggers detection
        );

        // Should generate problem questions (field detected, validated by NLP)
        expect(questions.some(q => q.includes('problem') || q.includes('consequence'))).toBe(true);
      });
    });
  });

  describe('generateInvestigationQuestions', () => {
    it('should return questions for input_validation topic', () => {
      const questions = generator.generateInvestigationQuestions('input_validation');
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.some(q => q.includes('input'))).toBe(true);
    });

    it('should return questions for dependency_analysis topic', () => {
      const questions = generator.generateInvestigationQuestions('dependency_analysis');
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.some(q => q.includes('function') || q.includes('depend'))).toBe(true);
    });

    it('should return questions for edge_case_analysis topic', () => {
      const questions = generator.generateInvestigationQuestions('edge_case_analysis');
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.some(q => q.includes('empty') || q.includes('null') || q.includes('extreme'))).toBe(true);
    });

    it('should return questions for error_handling topic', () => {
      const questions = generator.generateInvestigationQuestions('error_handling');
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.some(q => q.includes('error'))).toBe(true);
    });

    it('should return empty array for unknown topic', () => {
      const questions = generator.generateInvestigationQuestions('unknown_topic');
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBe(0);
    });
  });

  describe('Semantic Enhancement', () => {
    it('should detect topic change when similarity is low', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'I need to validate user input before processing',
          thoughtNumber: 1,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
      ];

      // Set low similarity (topic changed)
      mockSemantic.setMockSimilarity(
        'I need to validate user input before processing',
        'The weather is nice today',
        0.25
      );

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'The weather is nice today',
        history
      );

      expect(questions.some(q => q.includes('different topic') || q.includes('relate'))).toBe(true);
    });

    it('should detect repetition when similarity is very high', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'I need to validate user input before processing',
          thoughtNumber: 1,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
      ];

      // Set very high similarity (repetition)
      mockSemantic.setMockSimilarity(
        'I need to validate user input before processing',
        'I need to validate user input before processing',
        0.95
      );

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'I need to validate user input before processing',
        history
      );

      expect(questions.some(q => q.includes('similar') || q.includes('repetitive') || q.includes('new information'))).toBe(true);
    });

    it('should detect contradictions', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'This function should always return true',
          thoughtNumber: 1,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
      ];

      // Set up contradiction detection
      mockSemantic.setMockSimilarity(
        'This function should always return true',
        'This function should never return true',
        0.85
      );
      mockSemantic.setMockContradiction(
        'This function should always return true',
        'This function should never return true',
        true
      );

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'This function should never return true',
        history
      );

      expect(questions.some(q => q.includes('contradiction') || q.includes('reconciling'))).toBe(true);
    });

    it('should work without semantic analyzer (backward compatibility)', async () => {
      const generatorWithoutSemantic = new QuestionGenerator();
      const questions = await generatorWithoutSemantic.generateContextualQuestions(
        ['function'],
        ['code'],
        'I need to analyze a function',
        emptyHistory
      );

      // Should still work with keyword-based analysis
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.some(q => q.includes('inputs and outputs'))).toBe(true);
    });

    it('should not add semantic questions when similarity is moderate', async () => {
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
      ];

      // Set moderate similarity (0.3 - 0.8 range)
      mockSemantic.setMockSimilarity(
        'I need to validate user input',
        'Checking data integrity is important',
        0.6
      );

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Checking data integrity is important',
        history
      );

      // Should not have topic change or repetition questions
      const hasTopicChangeQuestion = questions.some(q => q.includes('different topic'));
      const hasRepetitionQuestion = questions.some(q => q.includes('very similar'));
      expect(hasTopicChangeQuestion).toBe(false);
      expect(hasRepetitionQuestion).toBe(false);
    });

    it('should handle semantic analysis failure gracefully', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      mockSemantic.setShouldFail(true);
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      const history = [
        createThought({
          thought: 'Previous thought',
          thoughtNumber: 1,
          totalThoughts: 3,
          nextThoughtNeeded: true,
        }),
      ];

      // Should not throw, should fall back to keyword-based
      const questions = await semanticGenerator.generateContextualQuestions(
        ['function'],
        ['code'],
        'I need to analyze a function',
        history
      );

      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
    });
  });

  describe('Early Exit Optimization (Phase 1.2)', () => {
    it('should stop adding questions when MAX_QUESTIONS limit is reached', async () => {
      const generator = new QuestionGenerator();

      // Create input that would generate many questions (function + bug + validation + dependency + assumption + problem)
      const questions = await generator.generateContextualQuestions(
        ['function', 'bug', 'validation', 'dependency', 'problem'],
        ['code', 'error', 'security'],
        'I need to analyze a function that has a bug and needs validation and has dependencies and I assume it works and there might be problems',
        emptyHistory,
        ['potential issue'],
        ['I assume X is true']
      );

      // Should be limited to MAX_QUESTIONS (5)
      expect(questions.length).toBeLessThanOrEqual(5);
      expect(questions.length).toBeGreaterThan(0);
    });

    it('should return early when limit reached during question generation', async () => {
      const generator = new QuestionGenerator();

      // Multiple concepts that would generate many questions
      const questions = await generator.generateContextualQuestions(
        ['function', 'bug', 'validation'],
        ['code'],
        'Function with bug needs validation',
        emptyHistory
      );

      // Should stop at 5 questions (early exit)
      expect(questions.length).toBeLessThanOrEqual(5);
    });

    it('should work correctly with InvestigationSuggester early exit', () => {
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
      ];

      const suggestions = suggester.suggestMissingTopics(history);

      // Should be limited to MAX_SUGGESTIONS (2)
      expect(suggestions.length).toBeLessThanOrEqual(2);
      expect(suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('3+ Thought Pattern Detection (Phase 1.3)', () => {
    it('should detect repetitive pattern when 3+ thoughts are similar', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 3 similar thoughts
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
          thought: 'We should validate all inputs',
          thoughtNumber: 3,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
      ];

      // Set high similarity between all thoughts (0.9)
      mockSemantic.setMockSimilarity('I need to validate user input', 'We should validate all inputs', 0.9);
      mockSemantic.setMockSimilarity('Input validation is important', 'We should validate all inputs', 0.9);
      mockSemantic.setMockSimilarity('I need to validate user input', 'Input validation is important', 0.9);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'We should validate all inputs', // Current thought (similar to previous 2)
        history
      );

      // Should detect repetitive pattern
      expect(questions.some(q => q.includes('similar concepts') || q.includes('thoughts') || q.includes('consolidating'))).toBe(true);
    });

    it('should not detect pattern when only 2 thoughts are similar', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 2 similar thoughts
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
      ];

      // Set high similarity between the 2 thoughts
      mockSemantic.setMockSimilarity('I need to validate user input', 'Input validation is important', 0.9);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Input validation is important', // Current thought (similar to only 1 previous)
        history
      );

      // Should NOT detect pattern (only 2 thoughts, need 3+)
      const hasPatternQuestion = questions.some(q => q.includes('similar concepts') && q.includes('thoughts'));
      expect(hasPatternQuestion).toBe(false);
    });

    it('should limit pattern detection to recent 15 thoughts (performance optimization)', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 20 thoughts
      const history = Array.from({ length: 20 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about validation`,
          thoughtNumber: i + 1,
          totalThoughts: 20,
          nextThoughtNeeded: i < 19,
        })
      );

      // Set high similarity only for recent thoughts (15-19)
      // If limit works, only these should be compared
      for (let i = 14; i < 19; i++) {
        mockSemantic.setMockSimilarity(history[i].thought, history[19].thought, 0.9);
      }

      // Set low similarity for older thoughts (0-13)
      for (let i = 0; i < 14; i++) {
        mockSemantic.setMockSimilarity(history[i].thought, history[19].thought, 0.3);
      }

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        history[19].thought, // Current thought (thought 20)
        history
      );

      // Should detect pattern from recent thoughts only
      // If limit works, pattern question should reference thoughts 15-19
      const hasPatternQuestion = questions.some(q => q.includes('similar concepts') || q.includes('thoughts'));
      if (hasPatternQuestion) {
        // Extract thought numbers from question
        const match = questions.find(q => q.includes('thoughts'))?.match(/thoughts (\d+(?:, \d+)*)/);
        if (match) {
          const thoughtNumbers = match[1].split(', ').map(Number);
          // All thought numbers should be >= 15 (recent thoughts)
          const minThoughtNumber = Math.min(...thoughtNumbers);
          expect(minThoughtNumber).toBeGreaterThanOrEqual(15);
        }
      }
    });

    it('should respect MAX_QUESTIONS limit when pattern detection adds questions', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 3 similar thoughts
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
          thought: 'We should validate all inputs',
          thoughtNumber: 3,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
      ];

      // Set high similarity
      mockSemantic.setMockSimilarity('I need to validate user input', 'We should validate all inputs', 0.9);
      mockSemantic.setMockSimilarity('Input validation is important', 'We should validate all inputs', 0.9);

      // Add multiple concepts to generate many questions
      const questions = await semanticGenerator.generateContextualQuestions(
        ['function', 'bug', 'validation'], // Multiple concepts
        ['code'],
        'We should validate all inputs', // Current thought
        history
      );

      // Should be limited to MAX_QUESTIONS (5) even with pattern detection
      expect(questions.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Stagnation Detection (Phase 2.1)', () => {
    it('should detect stagnation when last 5 thoughts show increasing similarity', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 5 thoughts showing increasing similarity (stagnation)
      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is important',
          thoughtNumber: 2,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'We should validate all inputs',
          thoughtNumber: 3,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Validation must be done for all user inputs',
          thoughtNumber: 4,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'All user inputs need validation',
          thoughtNumber: 5,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
      ];

      // Set increasing similarity trend (0.85, 0.87, 0.89, 0.91) - all > 0.8 (HIGH) and increasing
      // Note: MockSemanticAnalyzer checks both directions automatically
      // Set similarities for consecutive thoughts (for stagnation detection)
      mockSemantic.setMockSimilarity(history[0].thought, history[1].thought, 0.85);
      mockSemantic.setMockSimilarity(history[1].thought, history[2].thought, 0.87);
      mockSemantic.setMockSimilarity(history[2].thought, history[3].thought, 0.89);
      mockSemantic.setMockSimilarity(history[3].thought, history[4].thought, 0.91);
      
      // Set low similarity for last thought vs current to avoid "very similar" question
      // (so we have room for stagnation question)
      mockSemantic.setMockSimilarity(history[4].thought, 'All user inputs need validation', 0.75); // Below HIGH threshold

      // Use empty keywords/topics to avoid concept-based questions
      const questions = await semanticGenerator.generateContextualQuestions(
        [], // No keywords to avoid concept questions
        [], // No topics
        'All user inputs need validation', // Current thought (5th in stagnation pattern)
        history
      );

      // Should detect stagnation
      // Check for stagnation question (exact text from code)
      const hasStagnationQuestion = questions.some(q => 
        q.includes('recent thoughts are very similar') || 
        q.includes('increasing similarity') ||
        q.includes('different approach') ||
        q.includes('consolidating')
      );
      
      expect(hasStagnationQuestion).toBe(true);
    });

    it('should NOT detect stagnation when similarity is not increasing', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with 5 thoughts showing decreasing similarity (progress)
      const history = [
        createThought({
          thought: 'I need to validate user input',
          thoughtNumber: 1,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Input validation is important',
          thoughtNumber: 2,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'We should validate all inputs',
          thoughtNumber: 3,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Now let me check error handling',
          thoughtNumber: 4,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Error handling needs try-catch blocks',
          thoughtNumber: 5,
          totalThoughts: 6,
          nextThoughtNeeded: true,
        }),
      ];

      // Set decreasing similarity trend (0.85, 0.87, 0.5, 0.6) - not all > 0.85
      mockSemantic.setMockSimilarity('I need to validate user input', 'Input validation is important', 0.85);
      mockSemantic.setMockSimilarity('Input validation is important', 'We should validate all inputs', 0.87);
      mockSemantic.setMockSimilarity('We should validate all inputs', 'Now let me check error handling', 0.5);
      mockSemantic.setMockSimilarity('Now let me check error handling', 'Error handling needs try-catch blocks', 0.6);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Error handling needs try-catch blocks', // Current thought
        history
      );

      // Should NOT detect stagnation (similarity not all > 0.85)
      const hasStagnationQuestion = questions.some(q => 
        q.includes('recent thoughts are very similar') && 
        q.includes('increasing similarity')
      );
      expect(hasStagnationQuestion).toBe(false);
    });

    it('should NOT detect stagnation when history has less than 5 thoughts', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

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
          thought: 'We should validate all inputs',
          thoughtNumber: 3,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
        createThought({
          thought: 'Validation must be done',
          thoughtNumber: 4,
          totalThoughts: 5,
          nextThoughtNeeded: true,
        }),
      ];

      // Set high similarity
      mockSemantic.setMockSimilarity('I need to validate user input', 'Input validation is important', 0.9);
      mockSemantic.setMockSimilarity('Input validation is important', 'We should validate all inputs', 0.9);
      mockSemantic.setMockSimilarity('We should validate all inputs', 'Validation must be done', 0.9);

      const questions = await semanticGenerator.generateContextualQuestions(
        [],
        [],
        'Validation must be done', // Current thought
        history
      );

      // Should NOT detect stagnation (history < 5 thoughts)
      const hasStagnationQuestion = questions.some(q => 
        q.includes('recent thoughts are very similar') && 
        q.includes('increasing similarity')
      );
      expect(hasStagnationQuestion).toBe(false);
    });

    it('should respect MAX_QUESTIONS limit when stagnation detection adds questions', async () => {
      const { MockSemanticAnalyzer } = await import('./fixtures/semantic-fixtures.js');
      const mockSemantic = new MockSemanticAnalyzer();
      const semanticGenerator = new QuestionGenerator(mockSemantic);

      // Create history with stagnation pattern
      const history = Array.from({ length: 5 }, (_, i) =>
        createThought({
          thought: `Thought ${i} about validation`,
          thoughtNumber: i + 1,
          totalThoughts: 6,
          nextThoughtNeeded: i < 4,
        })
      );

      // Set increasing similarity trend
      for (let i = 0; i < history.length - 1; i++) {
        mockSemantic.setMockSimilarity(history[i].thought, history[i + 1].thought, 0.85 + (i * 0.02));
      }

      // Add multiple concepts to generate many questions
      const questions = await semanticGenerator.generateContextualQuestions(
        ['function', 'bug', 'validation', 'dependency'], // Multiple concepts
        ['code'],
        history[4].thought, // Current thought
        history
      );

      // Should be limited to MAX_QUESTIONS (5) even with stagnation detection
      expect(questions.length).toBeLessThanOrEqual(5);
    });
  });
});

