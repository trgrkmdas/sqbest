# Sequential Thinking MCP Server

An MCP server implementation that provides a tool for dynamic and reflective problem-solving through a structured thinking process.

## Features

- Break down complex problems into manageable steps
- Revise and refine thoughts as understanding deepens
- Branch into alternative paths of reasoning
- Adjust the total number of thoughts dynamically
- Generate and verify solution hypotheses
- **Semantic Analysis** (optional): Context-aware problem detection and contradiction analysis using @xenova/transformers

## Tool

### sequential_thinking

Facilitates a detailed, step-by-step thinking process for problem-solving and analysis.

**Inputs:**
- `thought` (string): The current thinking step
- `nextThoughtNeeded` (boolean): Whether another thought step is needed
- `thoughtNumber` (integer): Current thought number
- `totalThoughts` (integer): Estimated total thoughts needed
- `isRevision` (boolean, optional): Whether this revises previous thinking
- `revisesThought` (integer, optional): Which thought is being reconsidered
- `branchFromThought` (integer, optional): Branching point thought number
- `branchId` (string, optional): Branch identifier
- `needsMoreThoughts` (boolean, optional): If more thoughts are needed

## Usage

The Sequential Thinking tool is designed for:
- Breaking down complex problems into steps
- Planning and design with room for revision
- Analysis that might need course correction
- Problems where the full scope might not be clear initially
- Tasks that need to maintain context over multiple steps
- Situations where irrelevant information needs to be filtered out

## Understanding the Analysis Output

The tool provides two different types of analysis that serve different purposes:

### VerificationPlan vs InvestigationSuggestions

**VerificationPlan:**
- **Scope:** Current thought only
- **Purpose:** Determines if the current thought requires verification
- **Question it answers:** "Does this specific thought need verification?"
- **Analysis:** Examines only the current thought for:
  - Assumptions that need verification
  - Potential problems mentioned in the current thought
  - Uncertainty indicators (maybe, might, unsure)
  - Concrete claims (bug, fix, solution) that need testing
  - External dependencies mentioned

**Example:** If your current thought is "The weather is nice today" but a previous thought mentioned a bug, the VerificationPlan will be based only on the current thought (no verification needed), not the previous bug mention.

**InvestigationSuggestions:**
- **Scope:** Entire thought history
- **Purpose:** Identifies missing topics or gaps in the overall thinking process
- **Question it answers:** "What topics are missing from the entire thinking process?"
- **Analysis:** Examines all thoughts in history to find:
  - Topics mentioned but not fully explored
  - Missing validations or edge case testing
  - Dependency analysis gaps
  - Overall process improvements

**Example:** If you mentioned "bug" in an earlier thought but haven't discussed edge case testing anywhere, InvestigationSuggestions will suggest "edge case testing" as a missing topic, even if your current thought doesn't mention bugs.

**Why the difference?**
- VerificationPlan focuses on what needs to be done **for the current thought**
- InvestigationSuggestions focuses on what's missing **in the overall process**
- This design allows the tool to provide both immediate (current thought) and strategic (overall process) guidance

**Note:** These two outputs may sometimes appear contradictory (e.g., VerificationPlan says no verification needed, but InvestigationSuggestions suggests verification topics). This is intentional and reflects the different scopes of analysis.

## Configuration

### Usage with Claude Desktop

Add this to your `claude_desktop_config.json`:

#### npx

```json
{
  "mcpServers": {
    "sequential-thinking": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-sequential-thinking"
      ]
    }
  }
}
```

#### docker

```json
{
  "mcpServers": {
    "sequentialthinking": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "mcp/sequentialthinking"
      ]
    }
  }
}
```

### Environment Variables

- `DISABLE_THOUGHT_LOGGING`: Set to `true` to disable thought logging
- `ENABLE_SEMANTIC_ANALYSIS`: Set to `true` to explicitly enable semantic analysis, `false` to disable, or leave unset for auto-detection
- `SEMANTIC_MODEL_NAME`: Model name for semantic analysis (default: `Xenova/all-MiniLM-L6-v2`)
- `SEMANTIC_CACHE_SIZE`: Cache size for embeddings (default: `1000`)
- `SEMANTIC_TIMEOUT_MS`: Timeout for semantic operations in milliseconds (default: `5000`)

### Semantic Analysis (Optional)

The server includes optional semantic analysis capabilities powered by [@xenova/transformers](https://github.com/xenova/transformers.js) for enhanced problem detection and contradiction analysis.

**Features:**
- Context-aware problem detection (understands semantic meaning, not just keywords)
- Semantic contradiction detection (identifies contradictions based on meaning)
- Concept-based analysis (e.g., "null handling" concept vs just "null" keyword)
- Synonym understanding (e.g., "nil", "none", "empty" vs "null")

**Installation:**
```bash
npm install @xenova/transformers
```

**Usage:**
- Semantic analysis is **auto-enabled** if @xenova/transformers is installed
- If the package is not installed, the server gracefully falls back to keyword-based analysis
- No errors or warnings if the package is missing (optional dependency)

**Benefits:**
- ~30-40% reduction in false positives for problem detection
- ~50-60% improvement in contradiction detection accuracy
- Better context understanding and concept-based analysis

### Usage with VS Code

For quick installation, click one of the installation buttons below...

[![Install with NPX in VS Code](https://img.shields.io/badge/VS_Code-NPM-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=sequentialthinking&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40modelcontextprotocol%2Fserver-sequential-thinking%22%5D%7D) [![Install with NPX in VS Code Insiders](https://img.shields.io/badge/VS_Code_Insiders-NPM-24bfa5?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=sequentialthinking&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40modelcontextprotocol%2Fserver-sequential-thinking%22%5D%7D&quality=insiders)

[![Install with Docker in VS Code](https://img.shields.io/badge/VS_Code-Docker-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=sequentialthinking&config=%7B%22command%22%3A%22docker%22%2C%22args%22%3A%5B%22run%22%2C%22--rm%22%2C%22-i%22%2C%22mcp%2Fsequentialthinking%22%5D%7D) [![Install with Docker in VS Code Insiders](https://img.shields.io/badge/VS_Code_Insiders-Docker-24bfa5?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=sequentialthinking&config=%7B%22command%22%3A%22docker%22%2C%22args%22%3A%5B%22run%22%2C%22--rm%22%2C%22-i%22%2C%22mcp%2Fsequentialthinking%22%5D%7D&quality=insiders)

For manual installation, you can configure the MCP server using one of these methods:

**Method 1: User Configuration (Recommended)**
Add the configuration to your user-level MCP configuration file. Open the Command Palette (`Ctrl + Shift + P`) and run `MCP: Open User Configuration`. This will open your user `mcp.json` file where you can add the server configuration.

**Method 2: Workspace Configuration**
Alternatively, you can add the configuration to a file called `.vscode/mcp.json` in your workspace. This will allow you to share the configuration with others.

> For more details about MCP configuration in VS Code, see the [official VS Code MCP documentation](https://code.visualstudio.com/docs/copilot/mcp).

For NPX installation:

```json
{
  "servers": {
    "sequential-thinking": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-sequential-thinking"
      ]
    }
  }
}
```

For Docker installation:

```json
{
  "servers": {
    "sequential-thinking": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "mcp/sequentialthinking"
      ]
    }
  }
}
```

## Building

Docker:

```bash
docker build -t mcp/sequentialthinking -f src/sequentialthinking/Dockerfile .
```

## License

This MCP server is licensed under the MIT License. This means you are free to use, modify, and distribute the software, subject to the terms and conditions of the MIT License. For more details, please see the LICENSE file in the project repository.
