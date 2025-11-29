import { describe, it, expect } from 'vitest';
import { SequentialThinkingServer } from '../lib.js';

// Minimal copy of normalizeArguments used by the handler (integration sim)
function normalizeArguments(args: any): any {
  const normalized: any = { ...args };
  if (normalized.thoughtNumber !== undefined) {
    if (typeof normalized.thoughtNumber === 'string') {
      const parsed = parseInt(normalized.thoughtNumber, 10);
      if (!isNaN(parsed)) normalized.thoughtNumber = parsed;
    } else if (typeof normalized.thoughtNumber === 'number' && !Number.isInteger(normalized.thoughtNumber)) {
      normalized.thoughtNumber = Math.floor(normalized.thoughtNumber);
    }
  }
  if (normalized.totalThoughts !== undefined) {
    if (typeof normalized.totalThoughts === 'string') {
      const parsed = parseInt(normalized.totalThoughts, 10);
      if (!isNaN(parsed)) normalized.totalThoughts = parsed;
    } else if (typeof normalized.totalThoughts === 'number' && !Number.isInteger(normalized.totalThoughts)) {
      normalized.totalThoughts = Math.floor(normalized.totalThoughts);
    }
  }
  if (normalized.nextThoughtNeeded !== undefined && typeof normalized.nextThoughtNeeded === 'string') {
    const lower = normalized.nextThoughtNeeded.toLowerCase();
    if (lower === 'true' || lower === '1') normalized.nextThoughtNeeded = true;
    else if (lower === 'false' || lower === '0') normalized.nextThoughtNeeded = false;
  }
  return normalized;
}

describe('Integration: handler -> processThought -> formatResponse', () => {
  it('returns parseable JSON with required fields', async () => {
    const server = new SequentialThinkingServer();

    const rawArgs = {
      thought: 'Integration test thought',
      thoughtNumber: '1',
      totalThoughts: '3',
      nextThoughtNeeded: 'true'
    };

    const normalized = normalizeArguments(rawArgs);
    const result = await server.processThought(normalized as any);

    expect(result).toHaveProperty('content');
    expect(Array.isArray(result.content)).toBe(true);
    expect(result.content.length).toBeGreaterThanOrEqual(1);
    expect(result.content[0]).toHaveProperty('type', 'text');
    expect(result.content[0]).toHaveProperty('text');

    // JSON should parse and contain mandatory fields
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('thoughtNumber', normalized.thoughtNumber);
    expect(parsed).toHaveProperty('totalThoughts', normalized.totalThoughts);
    expect(parsed).toHaveProperty('nextThoughtNeeded', normalized.nextThoughtNeeded);
    expect(parsed).toHaveProperty('branches');
    expect(parsed).toHaveProperty('thoughtHistoryLength');
  });

  it('final thought (nextThoughtNeeded=false) includes validationCheckpoint and analysisSummary', async () => {
    const server = new SequentialThinkingServer();

    // First add a prior thought so history length > 1
    await server.processThought({
      thought: 'prior',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true
    } as any);

    const finalArgs = normalizeArguments({
      thought: 'final',
      thoughtNumber: '2',
      totalThoughts: '2',
      nextThoughtNeeded: 'false'
    });

    const result = await server.processThought(finalArgs as any);
    const parsed = JSON.parse(result.content[0].text);

    expect(parsed.nextThoughtNeeded).toBe(false);
    expect(parsed).toHaveProperty('validationCheckpoint');
    expect(parsed).toHaveProperty('analysisSummary');
  });
});


