import { ThoughtData } from '../../lib.js';

/**
 * Creates a ThoughtData object with sensible defaults
 */
export function createThought(overrides?: Partial<ThoughtData>): ThoughtData {
  return {
    thought: 'Test thought',
    thoughtNumber: 1,
    totalThoughts: 3,
    nextThoughtNeeded: true,
    ...overrides,
  };
}

/**
 * Short thought (less than 50 characters)
 */
export const shortThought = createThought({
  thought: 'Short',
  thoughtNumber: 1,
  totalThoughts: 1,
  nextThoughtNeeded: false,
});

/**
 * Medium thought (200-500 characters)
 */
export const mediumThought = createThought({
  thought: 'This is a medium length thought that contains enough content to test the depth scoring mechanism. '.repeat(3),
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Long thought (more than 500 characters)
 */
export const longThought = createThought({
  thought: 'This is a very long thought that contains extensive analysis and detailed reasoning. '.repeat(10),
  thoughtNumber: 3,
  totalThoughts: 3,
  nextThoughtNeeded: false,
});

/**
 * Thought with analytical markers
 */
export const analyticalThought = createThought({
  thought: 'I am analyzing this problem because it is complex. However, I need to evaluate all options. Therefore, I will consider multiple approaches. Specifically, I will focus on the core issues.',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with connections
 */
export const thoughtWithConnections = createThought({
  thought: 'This thought connects to previous analysis',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
  connections: [
    'This connects to thought 1 because we discussed the initial problem',
    'This relates to the overall analysis framework',
  ],
});

/**
 * Thought with potential problems
 */
export const thoughtWithProblems = createThought({
  thought: 'This solution might have some issues',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
  potentialProblems: [
    'This could break if input is null',
    'Performance might be an issue with large datasets',
  ],
});

/**
 * Thought with assumptions
 */
export const thoughtWithAssumptions = createThought({
  thought: 'I assume this will work correctly',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
  assumptions: [
    'I am assuming X is always true',
    'I am assuming Y is never null',
  ],
});

/**
 * Revision thought
 */
export const revisionThought = createThought({
  thought: 'I need to revise my previous approach',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
  isRevision: true,
  revisesThought: 1,
});

/**
 * Branch thought
 */
export const branchThought = createThought({
  thought: 'This is an alternative approach',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
  branchFromThought: 1,
  branchId: 'branch-a',
});

/**
 * Thought with function keywords
 */
export const functionThought = createThought({
  thought: 'I need to analyze this function and check its parameters and dependencies',
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with bug keywords
 */
export const bugThought = createThought({
  thought: 'There is a bug in this code that causes an error when handling edge cases',
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with validation keywords
 */
export const validationThought = createThought({
  thought: 'I need to validate the input and check for edge cases. Validation is important.',
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with dependency keywords
 */
export const dependencyThought = createThought({
  thought: 'This function depends on external API and database calls. The dependency chain is complex.',
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with uncertainty markers
 */
export const uncertainThought = createThought({
  thought: 'Maybe this approach will work, but I am unsure about the performance implications',
  thoughtNumber: 2,
  totalThoughts: 3,
  nextThoughtNeeded: true,
});

/**
 * Thought with solution keywords
 */
export const solutionThought = createThought({
  thought: 'I found a solution to fix this bug and will implement it',
  thoughtNumber: 3,
  totalThoughts: 3,
  nextThoughtNeeded: false,
});

/**
 * Empty history (for testing with no previous thoughts)
 */
export const emptyHistory: ThoughtData[] = [];

/**
 * Sample history with multiple thoughts
 */
export const sampleHistory: ThoughtData[] = [
  createThought({
    thought: 'First thought about the problem',
    thoughtNumber: 1,
    totalThoughts: 3,
    nextThoughtNeeded: true,
  }),
  createThought({
    thought: 'Second thought analyzing the approach',
    thoughtNumber: 2,
    totalThoughts: 3,
    nextThoughtNeeded: true,
  }),
];

/**
 * History with revisions
 */
export const historyWithRevisions: ThoughtData[] = [
  createThought({
    thought: 'Initial thought',
    thoughtNumber: 1,
    totalThoughts: 3,
    nextThoughtNeeded: true,
  }),
  createThought({
    thought: 'Revised thought',
    thoughtNumber: 2,
    totalThoughts: 3,
    nextThoughtNeeded: true,
    isRevision: true,
    revisesThought: 1,
  }),
];

/**
 * History with branches
 */
export const historyWithBranches: ThoughtData[] = [
  createThought({
    thought: 'Main thought',
    thoughtNumber: 1,
    totalThoughts: 3,
    nextThoughtNeeded: true,
  }),
  createThought({
    thought: 'Branch A',
    thoughtNumber: 2,
    totalThoughts: 3,
    nextThoughtNeeded: true,
    branchFromThought: 1,
    branchId: 'branch-a',
  }),
  createThought({
    thought: 'Branch B',
    thoughtNumber: 2,
    totalThoughts: 3,
    nextThoughtNeeded: true,
    branchFromThought: 1,
    branchId: 'branch-b',
  }),
];

