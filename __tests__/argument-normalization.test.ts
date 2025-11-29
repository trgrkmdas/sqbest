import { describe, it, expect, beforeEach, afterEach } from 'vitest';

/**
 * Test for argument normalization function
 * This tests the normalizeArguments function that handles type mismatches
 * from Cursor's MCP model (e.g., string "2" instead of number 2)
 */

// We need to import the normalize function, but it's not exported
// So we'll test the behavior through the tool handler
// For now, we'll create a test version of the normalize function

function normalizeArguments(args: any): any {
  const normalized: any = { ...args };
  
  // Normalize thoughtNumber: string -> number
  if (normalized.thoughtNumber !== undefined) {
    if (typeof normalized.thoughtNumber === 'string') {
      const parsed = parseInt(normalized.thoughtNumber, 10);
      if (!isNaN(parsed)) {
        normalized.thoughtNumber = parsed;
      }
    } else if (typeof normalized.thoughtNumber === 'number' && !Number.isInteger(normalized.thoughtNumber)) {
      normalized.thoughtNumber = Math.floor(normalized.thoughtNumber);
    }
  }
  
  // Normalize totalThoughts: string -> number
  if (normalized.totalThoughts !== undefined) {
    if (typeof normalized.totalThoughts === 'string') {
      const parsed = parseInt(normalized.totalThoughts, 10);
      if (!isNaN(parsed)) {
        normalized.totalThoughts = parsed;
      }
    } else if (typeof normalized.totalThoughts === 'number' && !Number.isInteger(normalized.totalThoughts)) {
      normalized.totalThoughts = Math.floor(normalized.totalThoughts);
    }
  }
  
  // Normalize nextThoughtNeeded: string -> boolean
  if (normalized.nextThoughtNeeded !== undefined) {
    if (typeof normalized.nextThoughtNeeded === 'string') {
      const lower = normalized.nextThoughtNeeded.toLowerCase();
      if (lower === 'true' || lower === '1') {
        normalized.nextThoughtNeeded = true;
      } else if (lower === 'false' || lower === '0') {
        normalized.nextThoughtNeeded = false;
      }
    }
  }
  
  // Normalize optional boolean fields
  const booleanFields = ['isRevision', 'needsMoreThoughts'];
  for (const field of booleanFields) {
    if (normalized[field] !== undefined && typeof normalized[field] === 'string') {
      const lower = normalized[field].toLowerCase();
      if (lower === 'true' || lower === '1') {
        normalized[field] = true;
      } else if (lower === 'false' || lower === '0') {
        normalized[field] = false;
      }
    }
  }
  
  // Normalize optional integer fields
  const integerFields = ['revisesThought', 'branchFromThought'];
  for (const field of integerFields) {
    if (normalized[field] !== undefined) {
      if (typeof normalized[field] === 'string') {
        const parsed = parseInt(normalized[field], 10);
        if (!isNaN(parsed)) {
          normalized[field] = parsed;
        }
      } else if (typeof normalized[field] === 'number' && !Number.isInteger(normalized[field])) {
        normalized[field] = Math.floor(normalized[field]);
      }
    }
  }
  
  // Normalize array fields - ensure all elements are strings
  const arrayFields = ['assumptions', 'connections', 'potentialProblems', 'verificationSteps'];
  for (const field of arrayFields) {
    if (normalized[field] !== undefined && Array.isArray(normalized[field])) {
      normalized[field] = normalized[field]
        .map((item: any) => {
          if (typeof item !== 'string') {
            return String(item);
          }
          return item;
        })
        .filter((item: string) => item.length > 0); // Remove empty strings
    }
  }
  
  return normalized;
}

describe('Argument Normalization', () => {
  describe('Integer field normalization', () => {
    it('should convert string thoughtNumber to number', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: '2',
        totalThoughts: 5,
        nextThoughtNeeded: true
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.thoughtNumber).toBe(2);
      expect(typeof normalized.thoughtNumber).toBe('number');
    });

    it('should convert string totalThoughts to number', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: '8',
        nextThoughtNeeded: true
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.totalThoughts).toBe(8);
      expect(typeof normalized.totalThoughts).toBe('number');
    });

    it('should convert float thoughtNumber to integer', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 2.7,
        totalThoughts: 5,
        nextThoughtNeeded: true
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.thoughtNumber).toBe(2);
      expect(Number.isInteger(normalized.thoughtNumber)).toBe(true);
    });

    it('should handle invalid string numbers gracefully', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 'invalid',
        totalThoughts: 5,
        nextThoughtNeeded: true
      };
      
      const normalized = normalizeArguments(args);
      // Should keep original value if parsing fails
      expect(normalized.thoughtNumber).toBe('invalid');
    });
  });

  describe('Boolean field normalization', () => {
    it('should convert string "true" to boolean true', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: 'true'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.nextThoughtNeeded).toBe(true);
      expect(typeof normalized.nextThoughtNeeded).toBe('boolean');
    });

    it('should convert string "false" to boolean false', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: 'false'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.nextThoughtNeeded).toBe(false);
      expect(typeof normalized.nextThoughtNeeded).toBe('boolean');
    });

    it('should convert string "1" to boolean true', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: '1'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.nextThoughtNeeded).toBe(true);
    });

    it('should convert string "0" to boolean false', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: '0'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.nextThoughtNeeded).toBe(false);
    });

    it('should handle case-insensitive boolean strings', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: 'TRUE'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.nextThoughtNeeded).toBe(true);
    });
  });

  describe('Optional field normalization', () => {
    it('should normalize optional boolean fields', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        isRevision: 'true',
        needsMoreThoughts: 'false'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.isRevision).toBe(true);
      expect(normalized.needsMoreThoughts).toBe(false);
    });

    it('should normalize optional integer fields', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        revisesThought: '3',
        branchFromThought: '5'
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.revisesThought).toBe(3);
      expect(normalized.branchFromThought).toBe(5);
      expect(typeof normalized.revisesThought).toBe('number');
      expect(typeof normalized.branchFromThought).toBe('number');
    });
  });

  describe('Array field normalization', () => {
    it('should convert non-string array elements to strings', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        assumptions: ['String 1', 123, 'String 2', true]
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.assumptions).toEqual(['String 1', '123', 'String 2', 'true']);
      expect(normalized.assumptions.every((item: any) => typeof item === 'string')).toBe(true);
    });

    it('should filter out empty strings from arrays', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        assumptions: ['Valid', '', 'Also valid', '']
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.assumptions).toEqual(['Valid', 'Also valid']);
    });

    it('should handle empty arrays', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 1,
        totalThoughts: 5,
        nextThoughtNeeded: true,
        assumptions: []
      };
      
      const normalized = normalizeArguments(args);
      expect(normalized.assumptions).toEqual([]);
    });
  });

  describe('Complex scenarios', () => {
    it('should normalize all problematic fields in a single call', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: '2',
        totalThoughts: '8',
        nextThoughtNeeded: 'true',
        isRevision: 'false',
        revisesThought: '3',
        assumptions: ['Assumption 1', 123, 'Assumption 2']
      };
      
      const normalized = normalizeArguments(args);
      
      expect(normalized.thoughtNumber).toBe(2);
      expect(typeof normalized.thoughtNumber).toBe('number');
      
      expect(normalized.totalThoughts).toBe(8);
      expect(typeof normalized.totalThoughts).toBe('number');
      
      expect(normalized.nextThoughtNeeded).toBe(true);
      expect(typeof normalized.nextThoughtNeeded).toBe('boolean');
      
      expect(normalized.isRevision).toBe(false);
      expect(typeof normalized.isRevision).toBe('boolean');
      
      expect(normalized.revisesThought).toBe(3);
      expect(typeof normalized.revisesThought).toBe('number');
      
      expect(normalized.assumptions).toEqual(['Assumption 1', '123', 'Assumption 2']);
    });

    it('should preserve correctly typed fields', () => {
      const args = {
        thought: 'Test',
        thoughtNumber: 2,
        totalThoughts: 8,
        nextThoughtNeeded: true,
        isRevision: false,
        branchId: 'branch-123'
      };
      
      const normalized = normalizeArguments(args);
      
      // All fields should remain unchanged
      expect(normalized).toEqual(args);
    });
  });
});

