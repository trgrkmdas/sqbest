import { describe, it, expect } from 'vitest';
import { SequentialThinkingServer } from '../lib.js';

describe('Concurrency: parallel processThought calls', () => {
  it('handles concurrent calls without errors and preserves history', async () => {
    const server = new SequentialThinkingServer();

    // Baseline thought to be pinned/targeted by others
    const base = {
      thought: 'base',
      thoughtNumber: 1,
      totalThoughts: 100,
      nextThoughtNeeded: true
    } as any;

    const baseResult = await server.processThought(base);
    const baseParsed = JSON.parse(baseResult.content[0].text);
    expect(baseParsed.thoughtNumber).toBe(1);

    // Create N concurrent thoughts referencing the base thought
    const N = 300;
    const inputs = [];
    for (let i = 2; i <= N + 1; i++) {
      inputs.push({
        thought: `concurrent-${i}`,
        thoughtNumber: i,
        totalThoughts: N + 1,
        nextThoughtNeeded: true,
        revisesThought: 1
      } as any);
    }

    // Fire them concurrently
    const promises = inputs.map((inp) => server.processThought(inp));
    const results = await Promise.all(promises);

    // All responses should be parseable and not error objects
    for (let idx = 0; idx < results.length; idx++) {
      const r = results[idx];
      expect(r).toHaveProperty('content');
      const parsed = JSON.parse(r.content[0].text);
      expect(parsed).toHaveProperty('thoughtNumber', inputs[idx].thoughtNumber);
    }

    // Final check: history length should be at least N+1
    // (base + N concurrent)
    const finalCheck = await server.processThought({
      thought: 'final-check',
      thoughtNumber: N + 2,
      totalThoughts: N + 2,
      nextThoughtNeeded: false
    } as any);
    const parsedFinal = JSON.parse(finalCheck.content[0].text);
    expect(parsedFinal.thoughtHistoryLength).toBeGreaterThanOrEqual(N + 1);
    // And final thought should include validation checkpoint
    expect(parsedFinal).toHaveProperty('validationCheckpoint');
  }, 20000);
});


