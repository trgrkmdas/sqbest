import { describe, it, expect, beforeEach } from 'vitest';
import { VerificationPlanner } from '../lib.js';
import {
  createThought,
  thoughtWithAssumptions,
  uncertainThought,
  solutionThought,
  dependencyThought,
} from './fixtures/thought-fixtures.js';

describe('VerificationPlanner', () => {
  let planner: VerificationPlanner;

  beforeEach(() => {
    planner = new VerificationPlanner(undefined);
  });

  describe('createPlan - Assumptions Detection', () => {
    it('should detect assumptions in thought text', () => {
      const thought = createThought({
        thought: 'I assume this will work correctly',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('assumption'))).toBe(true);
    });

    it('should detect assumptions in assumptions field', () => {
      const plan = planner.createPlan(thoughtWithAssumptions, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('assumption'))).toBe(true);
    });

    it('should reduce confidence score when assumptions are detected', () => {
      const plan = planner.createPlan(thoughtWithAssumptions, undefined, undefined);
      expect(plan.confidenceScore).toBeLessThan(80);
    });

    it('should detect "suppose" keyword', () => {
      const thought = createThought({
        thought: 'I suppose this approach is correct',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });
  });

  describe('createPlan - Uncertainty Detection', () => {
    it('should detect uncertainty markers in thought', () => {
      const plan = planner.createPlan(uncertainThought);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('uncertainty'))).toBe(true);
    });

    it('should detect "maybe" keyword', () => {
      const thought = createThought({
        thought: 'Maybe this will work',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });

    it('should detect "might" keyword', () => {
      const thought = createThought({
        thought: 'This might be the solution',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });

    it('should detect "unsure" keyword', () => {
      const thought = createThought({
        thought: 'I am unsure about this approach',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });

    it('should reduce confidence score more for uncertainty than assumptions', () => {
      const uncertainPlan = planner.createPlan(uncertainThought);
      const assumptionPlan = planner.createPlan(thoughtWithAssumptions);
      // Uncertainty should reduce confidence more (20 vs 10)
      expect(uncertainPlan.confidenceScore).toBeLessThan(assumptionPlan.confidenceScore);
    });
  });

  describe('createPlan - Solution/Bug Detection', () => {
    it('should detect "bug" keyword', () => {
      const thought = createThought({
        thought: 'I found a bug in the code',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('test case'))).toBe(true);
    });

    it('should detect "fix" keyword', () => {
      const thought = createThought({
        thought: 'I will fix this issue',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });

    it('should detect "solution" keyword', () => {
      const plan = planner.createPlan(solutionThought);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('test case'))).toBe(true);
    });

    it('should add edge case verification for solutions', () => {
      const plan = planner.createPlan(solutionThought);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('edge case'))).toBe(true);
    });
  });

  describe('createPlan - External Dependencies', () => {
    it('should detect "api" keyword', () => {
      const thought = createThought({
        thought: 'This function calls an external API',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('external'))).toBe(true);
    });

    it('should detect "database" keyword', () => {
      const thought = createThought({
        thought: 'This connects to the database',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('external'))).toBe(true);
    });

    it('should detect "external" keyword', () => {
      const plan = planner.createPlan(dependencyThought);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('external'))).toBe(true);
    });
  });

  describe('createPlan - Default Behavior', () => {
    it('should provide default verification step when no specific issues detected', () => {
      const thought = createThought({
        thought: 'This is a normal thought without any special markers',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.verificationSteps.length).toBeGreaterThan(0);
      expect(plan.verificationSteps.some(step => step.toLowerCase().includes('consistency'))).toBe(true);
    });

    it('should have default confidence score of 80', () => {
      const thought = createThought({
        thought: 'Normal thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.confidenceScore).toBe(80);
    });
  });

  describe('createPlan - Confidence Score', () => {
    it('should not allow negative confidence score', () => {
      const thought = createThought({
        thought: 'I assume maybe this might work but I am unsure',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['assumption 1', 'assumption 2'],
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.confidenceScore).toBeGreaterThanOrEqual(0);
    });

    it('should cap confidence score appropriately', () => {
      const thought = createThought({
        thought: 'Normal confident thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.confidenceScore).toBeLessThanOrEqual(100);
    });
  });

  describe('createPlan - Multiple Detection', () => {
    it('should handle multiple verification needs', () => {
      const thought = createThought({
        thought: 'I assume maybe this bug fix will work with the external API',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
        assumptions: ['assumption 1'],
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
      expect(plan.verificationSteps.length).toBeGreaterThan(1);
    });
  });

  describe('createPlan - Edge Cases', () => {
    it('should handle empty thought string', () => {
      const thought = createThought({
        thought: '',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan).toHaveProperty('needsVerification');
      expect(plan).toHaveProperty('verificationSteps');
      expect(plan).toHaveProperty('confidenceScore');
    });

    it('should handle thought with only whitespace', () => {
      const thought = createThought({
        thought: '   \n\t   ',
        thoughtNumber: 1,
        totalThoughts: 1,
        nextThoughtNeeded: false,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan).toHaveProperty('confidenceScore');
    });

    it('should be case-insensitive for keyword detection', () => {
      const thought = createThought({
        thought: 'I ASSUME this MIGHT work',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan.needsVerification).toBe(true);
    });
  });

  describe('createPlan - Return Value Structure', () => {
    it('should return all required properties', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(plan).toHaveProperty('needsVerification');
      expect(plan).toHaveProperty('verificationSteps');
      expect(plan).toHaveProperty('confidenceScore');
    });

    it('should return boolean for needsVerification', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(typeof plan.needsVerification).toBe('boolean');
    });

    it('should return array of strings for verificationSteps', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(Array.isArray(plan.verificationSteps)).toBe(true);
      plan.verificationSteps.forEach(step => {
        expect(typeof step).toBe('string');
        expect(step.length).toBeGreaterThan(0);
      });
    });

    it('should return numeric confidence score between 0 and 100', () => {
      const thought = createThought({
        thought: 'Test thought',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const plan = planner.createPlan(thought, undefined, undefined);
      expect(typeof plan.confidenceScore).toBe('number');
      expect(plan.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(plan.confidenceScore).toBeLessThanOrEqual(100);
    });
  });
});

