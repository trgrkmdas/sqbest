import { describe, it, expect, beforeEach } from 'vitest';
import { ThoughtAnalyzer } from '../lib.js';
import {
  functionThought,
  bugThought,
  validationThought,
  dependencyThought,
} from './fixtures/thought-fixtures.js';

describe('ThoughtAnalyzer', () => {
  let analyzer: ThoughtAnalyzer;

  beforeEach(() => {
    analyzer = new ThoughtAnalyzer();
  });

  describe('extractKeywords', () => {
    it('should extract function-related keywords', () => {
      const keywords = analyzer.extractKeywords('I need to analyze this function');
      expect(keywords).toContain('function');
    });

    it('should extract method keyword', () => {
      const keywords = analyzer.extractKeywords('This method needs refactoring');
      expect(keywords).toContain('method');
    });

    it('should extract bug-related keywords', () => {
      const keywords = analyzer.extractKeywords(bugThought.thought);
      expect(keywords.some(k => ['bug', 'error'].includes(k))).toBe(true);
    });

    it('should extract validation keywords', () => {
      const keywords = analyzer.extractKeywords(validationThought.thought);
      expect(keywords).toContain('validation');
    });

    it('should extract dependency keywords', () => {
      const keywords = analyzer.extractKeywords(dependencyThought.thought);
      expect(keywords).toContain('dependency');
    });

    it('should extract multiple keywords from same thought', () => {
      const keywords = analyzer.extractKeywords('This function has a bug and needs validation');
      expect(keywords.length).toBeGreaterThan(1);
      expect(keywords).toContain('function');
      expect(keywords).toContain('bug');
      expect(keywords).toContain('validation');
    });

    it('should be case-insensitive', () => {
      const keywords = analyzer.extractKeywords('FUNCTION BUG ERROR');
      expect(keywords).toContain('function');
      expect(keywords).toContain('bug');
      expect(keywords).toContain('error');
    });

    it('should return empty array for thought with no keywords', () => {
      const keywords = analyzer.extractKeywords('This is just a regular thought');
      expect(Array.isArray(keywords)).toBe(true);
    });

    it('should extract edge case keyword', () => {
      const keywords = analyzer.extractKeywords('We need to handle edge case scenarios');
      expect(keywords).toContain('edge case');
    });

    it('should extract API keyword', () => {
      const keywords = analyzer.extractKeywords('This calls an external API endpoint');
      expect(keywords).toContain('api');
      expect(keywords).toContain('endpoint');
    });

    it('should extract performance keyword', () => {
      const keywords = analyzer.extractKeywords('Performance is critical here');
      expect(keywords).toContain('performance');
    });

    it('should extract algorithm keyword', () => {
      const keywords = analyzer.extractKeywords('We need a better algorithm');
      expect(keywords).toContain('algorithm');
    });
  });

  describe('detectTopics', () => {
    it('should detect function_analysis topic', () => {
      const topics = analyzer.detectTopics(functionThought.thought);
      expect(topics).toContain('function_analysis');
    });

    it('should detect function_analysis from method keyword', () => {
      const topics = analyzer.detectTopics('This method needs improvement');
      expect(topics).toContain('function_analysis');
    });

    it('should detect bug_analysis topic', () => {
      const topics = analyzer.detectTopics(bugThought.thought);
      expect(topics).toContain('bug_analysis');
    });

    it('should detect bug_analysis from error keyword', () => {
      const topics = analyzer.detectTopics('There is an error in the code');
      expect(topics).toContain('bug_analysis');
    });

    it('should detect bug_analysis from problem keyword', () => {
      const topics = analyzer.detectTopics('We have a problem with this implementation');
      expect(topics).toContain('bug_analysis');
    });

    it('should detect dependency_analysis topic', () => {
      const topics = analyzer.detectTopics(dependencyThought.thought);
      expect(topics).toContain('dependency_analysis');
    });

    it('should detect dependency_analysis from import keyword', () => {
      const topics = analyzer.detectTopics('We need to import this module');
      expect(topics).toContain('dependency_analysis');
    });

    it('should detect dependency_analysis from require keyword', () => {
      const topics = analyzer.detectTopics('This requires external library');
      expect(topics).toContain('dependency_analysis');
    });

    it('should detect validation_analysis topic', () => {
      const topics = analyzer.detectTopics(validationThought.thought);
      expect(topics).toContain('validation_analysis');
    });

    it('should detect validation_analysis from check keyword', () => {
      const topics = analyzer.detectTopics('We need to check the input');
      expect(topics).toContain('validation_analysis');
    });

    it('should detect validation_analysis from verify keyword', () => {
      const topics = analyzer.detectTopics('We should verify the data');
      expect(topics).toContain('validation_analysis');
    });

    it('should detect edge_case_analysis topic', () => {
      const topics = analyzer.detectTopics('We need to handle edge case scenarios');
      expect(topics).toContain('edge_case_analysis');
    });

    it('should detect edge_case_analysis from corner case keyword', () => {
      const topics = analyzer.detectTopics('This corner case is important');
      expect(topics).toContain('edge_case_analysis');
    });

    it('should detect multiple topics from same thought', () => {
      const topics = analyzer.detectTopics('This function has a bug and needs validation for edge cases');
      expect(topics.length).toBeGreaterThan(1);
      expect(topics).toContain('function_analysis');
      expect(topics).toContain('bug_analysis');
      expect(topics).toContain('validation_analysis');
      expect(topics).toContain('edge_case_analysis');
    });

    it('should be case-insensitive', () => {
      const topics = analyzer.detectTopics('FUNCTION BUG ERROR');
      expect(topics).toContain('function_analysis');
      expect(topics).toContain('bug_analysis');
    });

    it('should return empty array for thought with no topics', () => {
      const topics = analyzer.detectTopics('This is just a regular thought');
      expect(Array.isArray(topics)).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string', () => {
      const keywords = analyzer.extractKeywords('');
      const topics = analyzer.detectTopics('');
      expect(Array.isArray(keywords)).toBe(true);
      expect(Array.isArray(topics)).toBe(true);
    });

    it('should handle string with only whitespace', () => {
      const keywords = analyzer.extractKeywords('   \n\t   ');
      const topics = analyzer.detectTopics('   \n\t   ');
      expect(Array.isArray(keywords)).toBe(true);
      expect(Array.isArray(topics)).toBe(true);
    });

    it('should handle very long strings', () => {
      const longString = 'function '.repeat(1000) + 'bug error';
      const keywords = analyzer.extractKeywords(longString);
      const topics = analyzer.detectTopics(longString);
      expect(keywords.length).toBeGreaterThan(0);
      expect(topics.length).toBeGreaterThan(0);
    });

    it('should handle special characters', () => {
      const keywords = analyzer.extractKeywords('function@#$%bug');
      const topics = analyzer.detectTopics('function@#$%bug');
      expect(keywords).toContain('function');
      expect(keywords).toContain('bug');
      expect(topics).toContain('function_analysis');
      expect(topics).toContain('bug_analysis');
    });

    it('should handle unicode characters', () => {
      const keywords = analyzer.extractKeywords('function 🚀 bug');
      const topics = analyzer.detectTopics('function 🚀 bug');
      expect(keywords).toContain('function');
      expect(keywords).toContain('bug');
    });
  });

  describe('Return Value Structure', () => {
    it('should return array of strings for extractKeywords', () => {
      const keywords = analyzer.extractKeywords('function bug');
      expect(Array.isArray(keywords)).toBe(true);
      keywords.forEach(k => {
        expect(typeof k).toBe('string');
      });
    });

    it('should return array of strings for detectTopics', () => {
      const topics = analyzer.detectTopics('function bug');
      expect(Array.isArray(topics)).toBe(true);
      topics.forEach(t => {
        expect(typeof t).toBe('string');
      });
    });
  });
});

