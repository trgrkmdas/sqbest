#!/usr/bin/env node
import { ThoughtAnalyzer, ProblemDetector, SemanticAnalyzer } from '../dist/lib.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  // Enable semantic analysis in tests via a lightweight mock to avoid heavy deps
  process.env.ENABLE_SEMANTIC_ANALYSIS = 'true';

  const analyzer = new ThoughtAnalyzer();

  // Lightweight mock semantic analyzer for deterministic test behavior
  const mockSemanticAnalyzer = {
    isEnabled: () => true,
    // Simple similarity: return high score if any non-trivial token overlaps, else low
    calculateSimilarity: async (a, b) => {
      try {
        const tokenize = (s) => (s || '').toLowerCase().split(/\\W+/).filter(Boolean);
        const as = new Set(tokenize(a));
        const bs = new Set(tokenize(b));
        let common = 0;
        for (const t of as) if (bs.has(t)) common++;
        const score = common > 0 ? Math.min(0.9, 0.2 + common * 0.15) : 0.1;
        return score;
      } catch {
        return 0.0;
      }
    },
    // For compatibility: getEmbedding stub (not used here)
    getEmbedding: async (t) => null
  };

  const detector = new ProblemDetector(mockSemanticAnalyzer);

  const cases = [
    {
      name: 'input validation missing',
      thought: 'This function takes user input and parses parameters. It might crash with bad input.',
    },
    {
      name: 'null handling missing',
      thought: 'We process values but do not check for null or undefined in several places.',
    },
    {
      name: 'error handling present',
      thought: 'We wrap the call in try/catch to handle exceptions and recover gracefully.',
    },
    {
      name: 'edge cases mention but not cover',
      thought: 'We should consider edge cases and corner case scenarios in the parsing logic.',
    },
    {
      name: 'array access without checks',
      thought: 'We access arr[0] and arr[1] without checking length; index may be out of range.',
    }
  ];

  for (const c of cases) {
    const keywords = analyzer.extractKeywords(c.thought);
    const topics = analyzer.detectTopics(c.thought);
    console.log(`\nCase: ${c.name}`);
    console.log('Thought:', c.thought);
    console.log('Keywords:', keywords);
    console.log('Topics:', topics);
    const problems = await detector.detectPotentialProblems(c.thought, keywords, topics);
    console.log('Detected problems:', problems);
  }
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});


