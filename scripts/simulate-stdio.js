#!/usr/bin/env node
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverPath = path.resolve(__dirname, '..', 'dist', 'index.js');

async function waitForServerStart(child, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const onData = (chunk) => {
      const txt = chunk.toString();
      if (txt.includes('Sequential Thinking MCP Server running on stdio')) {
        child.stderr.off('data', onData);
        resolve();
      }
    };
    child.stderr.on('data', onData);
    setTimeout(() => {
      child.stderr.off('data', onData);
      reject(new Error('Server did not start in time'));
    }, timeout);
  });
}

async function sendRequest(child, reqObj, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(reqObj) + '\n';
    child.stdin.write(payload);

    let buffer = '';
    const onOut = (chunk) => {
      buffer += chunk.toString();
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
    setTimeout(() => {
      child.stdout.off('data', onOut);
      reject(new Error('No response within timeout'));
    }, timeout);
  });
}

async function run() {
  const child = spawn(process.execPath, [serverPath], {
    cwd: path.resolve(__dirname, '..'),
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'test' }
  });

  // Collect stderr logs
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[server stderr] ${chunk.toString()}`);
  });

  try {
    await waitForServerStart(child, 8000);

    const requests = [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'sequentialthinking',
          arguments: {
            thought: 'Primer thought for history',
            thoughtNumber: 1,
            totalThoughts: 3,
            nextThoughtNeeded: true
          }
        }
      },
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'sequentialthinking',
          arguments: {
            thought: 'Second thought to enable semantic analysis',
            thoughtNumber: 2,
            totalThoughts: 3,
            nextThoughtNeeded: true,
            potentialProblems: ['user-supplied-problem']
          }
        }
      },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'sequentialthinking',
          arguments: {
            thought: 'Final thought to trigger validation checkpoint',
            thoughtNumber: 3,
            totalThoughts: 3,
            nextThoughtNeeded: false
          }
        }
      }
    ];

    for (const req of requests) {
      console.log(`\n--- Sending request id=${req.id} thoughtNumber=${req.params.arguments.thoughtNumber} ---`);
      const resp = await sendRequest(child, req, 10000);
      console.log('Raw JSON-RPC response:', JSON.stringify(resp, null, 2));
      if (resp && resp.result && Array.isArray(resp.result.content) && resp.result.content[0]) {
        try {
          const inner = JSON.parse(resp.result.content[0].text);
          console.log('Parsed structured response (inner):', JSON.stringify(inner, null, 2));
        } catch (err) {
          console.error('Failed to parse inner content:', err);
        }
      }
      // small delay between requests
      await new Promise((r) => setTimeout(r, 200));
    }
  } catch (err) {
    console.error('Simulation error:', err);
  } finally {
    child.kill();
  }
}

run().catch((err) => {
  console.error('Runner failed:', err);
  process.exit(1);
});


