import { describe, it, expect, beforeEach } from 'vitest';
import { StrategicAdvisor } from '../lib.js';
import {
  createThought,
  emptyHistory,
  sampleHistory,
  historyWithRevisions,
} from './fixtures/thought-fixtures.js';

describe('StrategicAdvisor', () => {
  let advisor: StrategicAdvisor;

  beforeEach(() => {
    advisor = new StrategicAdvisor();
  });

  describe('generateAdvice - Early Phase (progress < 0.3)', () => {
    it('should provide early phase advice for first thought', () => {
      const thought = createThought({
        thought: 'Starting analysis',
        thoughtNumber: 1,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
      expect(advice.some(a => a.toLowerCase().includes('problem scope') || a.toLowerCase().includes('requirements'))).toBe(true);
    });

    it('should provide early phase advice for thought 2 of 10', () => {
      const thought = createThought({
        thought: 'Continuing analysis',
        thoughtNumber: 2,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
    });

    it('should not provide early phase advice for thought 4 of 10', () => {
      const thought = createThought({
        thought: 'Mid analysis',
        thoughtNumber: 4,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      // Should not contain early phase advice
      expect(advice.some(a => a.toLowerCase().includes('problem scope'))).toBe(false);
    });
  });

  describe('generateAdvice - Mid Phase (0.3 <= progress < 0.7)', () => {
    it('should provide mid phase advice for thought 5 of 10', () => {
      const thought = createThought({
        thought: 'Mid analysis',
        thoughtNumber: 5,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
      expect(advice.some(a => a.toLowerCase().includes('break down') || a.toLowerCase().includes('edge case'))).toBe(true);
    });

    it('should provide mid phase advice for thought 6 of 10', () => {
      const thought = createThought({
        thought: 'Continuing mid analysis',
        thoughtNumber: 6,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
    });
  });

  describe('generateAdvice - Late Phase (progress >= 0.7)', () => {
    it('should provide late phase advice for thought 8 of 10', () => {
      const thought = createThought({
        thought: 'Finalizing analysis',
        thoughtNumber: 8,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
      expect(advice.some(a => a.toLowerCase().includes('synthesizing') || a.toLowerCase().includes('verify'))).toBe(true);
    });

    it('should provide late phase advice for final thought', () => {
      const thought = createThought({
        thought: 'Final thought',
        thoughtNumber: 10,
        totalThoughts: 10,
        nextThoughtNeeded: false,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
    });
  });

  describe('generateAdvice - Revision Handling', () => {
    it('should add revision advice when thought is a revision', () => {
      const revisionThought = createThought({
        thought: 'Revising previous approach',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        isRevision: true,
        revisesThought: 1,
      });
      const advice = advisor.generateAdvice(sampleHistory, revisionThought);
      expect(advice.some(a => a.toLowerCase().includes('revising') || a.toLowerCase().includes('wrong'))).toBe(true);
    });

    it('should not add revision advice for non-revision thoughts', () => {
      const normalThought = createThought({
        thought: 'Normal thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, normalThought);
      expect(advice.some(a => a.toLowerCase().includes('revising') && a.toLowerCase().includes('wrong'))).toBe(false);
    });
  });

  describe('generateAdvice - High Revision Count', () => {
    it('should warn about high revision count when > 3 revisions', () => {
      const manyRevisions = [
        createThought({ thought: 'T1', thoughtNumber: 1, totalThoughts: 5, nextThoughtNeeded: true }),
        createThought({ thought: 'T2', thoughtNumber: 2, totalThoughts: 5, nextThoughtNeeded: true, isRevision: true, revisesThought: 1 }),
        createThought({ thought: 'T3', thoughtNumber: 3, totalThoughts: 5, nextThoughtNeeded: true, isRevision: true, revisesThought: 2 }),
        createThought({ thought: 'T4', thoughtNumber: 4, totalThoughts: 5, nextThoughtNeeded: true, isRevision: true, revisesThought: 3 }),
        createThought({ thought: 'T5', thoughtNumber: 5, totalThoughts: 5, nextThoughtNeeded: true, isRevision: true, revisesThought: 4 }),
      ];
      const currentThought = createThought({
        thought: 'Current thought',
        thoughtNumber: 6,
        totalThoughts: 6,
        nextThoughtNeeded: false,
      });
      const advice = advisor.generateAdvice(manyRevisions, currentThought);
      expect(advice.some(a => a.toLowerCase().includes('revision') && a.toLowerCase().includes('high'))).toBe(true);
    });

    it('should not warn about revision count when <= 3 revisions', () => {
      const fewRevisions = historyWithRevisions;
      const currentThought = createThought({
        thought: 'Current thought',
        thoughtNumber: 3,
        totalThoughts: 3,
        nextThoughtNeeded: false,
      });
      const advice = advisor.generateAdvice(fewRevisions, currentThought);
      expect(advice.some(a => a.toLowerCase().includes('high revision'))).toBe(false);
    });
  });

  describe('generateAdvice - Edge Cases', () => {
    it('should handle thoughtNumber = 1, totalThoughts = 1', () => {
      const thought = createThought({
        thought: 'Only thought',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
      expect(advice.length).toBeGreaterThan(0);
    });

    it('should handle very large thought numbers', () => {
      const thought = createThought({
        thought: 'Large number thought',
        thoughtNumber: 1000,
        totalThoughts: 1000,
        nextThoughtNeeded: false,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
    });

    it('should handle empty history', () => {
      const thought = createThought({
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
      expect(advice.length).toBeGreaterThan(0);
    });

    it('should handle progress exactly at 0.3 threshold', () => {
      const thought = createThought({
        thought: 'At threshold',
        thoughtNumber: 3,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
    });

    it('should handle progress exactly at 0.7 threshold', () => {
      const thought = createThought({
        thought: 'At threshold',
        thoughtNumber: 7,
        totalThoughts: 10,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(sampleHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
    });
  });

  describe('generateAdvice - Return Value Structure', () => {
    it('should return an array of strings', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(Array.isArray(advice)).toBe(true);
      advice.forEach(a => {
        expect(typeof a).toBe('string');
        expect(a.length).toBeGreaterThan(0);
      });
    });

    it('should return non-empty advice array', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const advice = advisor.generateAdvice(emptyHistory, thought);
      expect(advice.length).toBeGreaterThan(0);
    });
  });
});

