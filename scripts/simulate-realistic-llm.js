#!/usr/bin/env node
import path from 'path';
import { fileURLToPath } from 'url';
import { SequentialThinkingServer } from '../dist/lib.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function makeRealisticQuestions(thoughtText) {
  return [
    `Can you clarify the main goal of this thought in one sentence?`,
    `What assumptions are you making implicitly in: "${thoughtText.slice(0, 80)}${thoughtText.length>80?'...':''}"?`,
    `If this were wrong, what symptoms would you observe in the system?`,
  ];
}

async function run() {
  const server = new SequentialThinkingServer(500);

  // Inject realistic LLM-like analyzer mocks
  server.questionGenerator = {
    generateContextualQuestions: async (keywords, topics, thoughtText, allThoughts, potentialProblems) => {
      // produce context-aware, probing questions
      const base = makeRealisticQuestions(thoughtText);
      if (potentialProblems && potentialProblems.length) {
        base.unshift(`You listed potential problems: ${potentialProblems.join(', ')}. Which one is highest priority and why?`);
      }
      // add follow-ups based on history length
      if (allThoughts && allThoughts.length > 1) {
        base.push('How does this build upon or differ from your previous points?');
      }
      return base;
    }
  };

  server.connectionAnalyzer = {
    findMissingConnections: async (allThoughts) => {
      // synthesize connections between last two thoughts if similar keywords present
      if (!allThoughts || allThoughts.length < 2) return [];
      const a = allThoughts[allThoughts.length-2].thought;
      const b = allThoughts[allThoughts.length-1].thought;
      return [{
        connection: `Link between "${a.slice(0,40)}..." and "${b.slice(0,40)}..."`,
        reason: 'Shared assumptions about validation and dependencies',
        suggestedInvestigation: 'Compare input schemas and boundary cases between the two thoughts'
      }];
    }
  };

  server.detectContradictions = async (allThoughts) => {
    // very simple: if two thoughts contain opposite words, mark contradiction
    const contradictions = [];
    for (let i=0;i<allThoughts.length;i++) {
      for (let j=i+1;j<allThoughts.length;j++) {
        const ti = allThoughts[i].thought.toLowerCase();
        const tj = allThoughts[j].thought.toLowerCase();
        if ((ti.includes('should') && tj.includes('should not')) || (ti.includes('always') && tj.includes('never'))) {
          contradictions.push({ thought1: allThoughts[i].thoughtNumber, thought2: allThoughts[j].thoughtNumber, description: 'Direct phrasing contradiction detected' });
        }
      }
    }
    return contradictions;
  };

  server.thoughtEvaluator = {
    evaluateThought: async (thought, allThoughts) => {
      return {
        qualityScore: 75,
        coherenceScore: 70,
        depthScore: 60,
        feedback: 'Solid line of thinking; consider adding examples to illustrate edge cases.',
        semanticCoherenceScore: 85
      };
    }
  };

  server.semanticAnalyzer = {
    isEnabled: () => true,
    findSemanticConnections: async (allThoughts) => {
      if (!allThoughts || allThoughts.length < 2) return [];
      return [{
        thought1: allThoughts[allThoughts.length-2].thoughtNumber,
        thought2: allThoughts[allThoughts.length-1].thoughtNumber,
        similarity: 0.87,
        relationship: 'related'
      }];
    }
  };

  server.problemDetector = {
    detectPotentialProblems: async (thoughtText, keywords, topics, userProblems) => {
      const problems = [];
      if (thoughtText.toLowerCase().includes('validate')) problems.push('missing-validation-on-inputs');
      if (userProblems && userProblems.length) problems.push(...userProblems);
      return problems;
    }
  };

  server.strategicAdvisor = {
    generateAdvice: (allThoughts, thought) => {
      return [
        'Document assumptions explicitly.',
        'Create small reproducible tests for each identified potential problem.',
        'Prioritize highest-impact issues first.'
      ];
    }
  };

  server.verificationPlanner = {
    createPlan: (thought) => {
      return {
        needsVerification: true,
        verificationSteps: ['Write unit tests for input validation', 'Run integration test with malformed inputs'],
        confidenceScore: 60
      };
    }
  };

  // Simulate three sequential thoughts
  const inputs = [
    { thought: 'We should validate user input at the boundary and sanitize all strings.', thoughtNumber: 1, totalThoughts: 3, nextThoughtNeeded: true },
    { thought: 'I think validation can be delegated to middleware; user input should not be trusted.', thoughtNumber: 2, totalThoughts: 3, nextThoughtNeeded: true, potentialProblems: ['sanitization-missing'] },
    { thought: 'Finalizing: ensure validators cover edge cases and document assumptions.', thoughtNumber: 3, totalThoughts: 3, nextThoughtNeeded: false }
  ];

  for (const inp of inputs) {
    const resp = await server.processThought(inp);
    console.log('--- Structured response ---');
    console.log(JSON.stringify(JSON.parse(resp.content[0].text), null, 2));
  }
}

run().catch((err) => {
  console.error('Simulation failed:', err);
  process.exit(1);
});


