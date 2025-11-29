// Compatibility re-export to avoid breaking `index.ts` during incremental refactor.
// Index imports `SequentialThinkingServer` from './lib.js' today; we'll
// update build to keep compatibility while moving implementation to `src/server`.
export { SequentialThinkingServer, ThoughtData } from './src/server/SequentialThinkingServer';



