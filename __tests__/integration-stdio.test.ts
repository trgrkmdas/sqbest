import { describe, it, expect } from 'vitest';
import { spawn } from 'child_process';
import path from 'path';

describe('Integration: stdio JSON-RPC (spawn dist/index.js)', () => {
  it('accepts a tools/call request and returns a JSON-RPC result', async () => {
    const serverPath = path.resolve(__dirname, '..', 'dist', 'index.js');

    const child = spawn(process.execPath, [serverPath], {
      cwd: path.resolve(__dirname, '..'),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, NODE_ENV: 'test' }
    });

    try {
      // Wait for server ready on stderr
      await new Promise<void>((resolve, reject) => {
        const onData = (chunk: Buffer) => {
          const txt = chunk.toString();
          if (txt.includes('Sequential Thinking MCP Server running on stdio')) {
            child.stderr.off('data', onData);
            resolve();
          }
        };
        child.stderr.on('data', onData);
        // timeout
        setTimeout(() => reject(new Error('Server did not start in time')), 3000);
      });

      // Prepare JSON-RPC request
      const request = {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'sequentialthinking',
          arguments: {
            thought: 'stdio integration test',
            thoughtNumber: 1,
            totalThoughts: 1,
            nextThoughtNeeded: false
          }
        }
      };

      // Send request followed by newline
      child.stdin.write(JSON.stringify(request) + '\n');

      // Collect stdout and parse first valid JSON object
      const parsed = await new Promise<any>((resolve, reject) => {
        let buffer = '';
        const onOut = (chunk: Buffer) => {
          buffer += chunk.toString();
          // Try to find a JSON object in buffer (simple heuristic: first '{'..'}')
          const firstBrace = buffer.indexOf('{');
          const lastBrace = buffer.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            const candidate = buffer.slice(firstBrace, lastBrace + 1);
            try {
              const obj = JSON.parse(candidate);
              child.stdout.off('data', onOut);
              resolve(obj);
            } catch (err) {
              // wait for more data
            }
          }
        };
        child.stdout.on('data', onOut);
        // timeout
        setTimeout(() => reject(new Error('No response within timeout')), 3000);
      });

      // Validate JSON-RPC response shape
      expect(parsed).toHaveProperty('jsonrpc', '2.0');
      expect(parsed).toHaveProperty('id', 1);
      expect(parsed).toHaveProperty('result');
      expect(parsed.result).toHaveProperty('content');
      expect(Array.isArray(parsed.result.content)).toBe(true);
      expect(parsed.result.content[0]).toHaveProperty('type', 'text');
      expect(parsed.result.content[0]).toHaveProperty('text');
      const inner = JSON.parse(parsed.result.content[0].text);
      expect(inner).toHaveProperty('thoughtNumber', 1);
      expect(inner).toHaveProperty('nextThoughtNeeded', false);
    } finally {
      // Teardown
      child.kill();
    }
  }, 10000);
});


