#!/usr/bin/env node
'use strict';

const readline = require('readline');
const {
  generateOnboardingPlan,
  buildCodebaseQaCards,
  auditDocDrift,
} = require('../src/engine');

const SERVER_INFO = {
  name: 'codebase-onboarding-qa-mcp',
  version: '0.1.0',
};

const TOOLS = [
  {
    name: 'generate_onboarding_plan',
    description: 'Generate a role-tailored 30-60-90 day engineering onboarding plan, critical entry points, and first-week starter tasks from a repository tree.',
    inputSchema: {
      type: 'object',
      properties: {
        repo_tree: { type: 'string', description: 'Repository directory tree or list of file paths.' },
        stack: { type: 'string', description: 'Optional stack hint (e.g., Next.js, Go, Python, Rust).' },
        role: { type: 'string', description: 'Target engineer role: backend, frontend, fullstack, or infra.' },
        team_size: { type: 'number', description: 'Engineering team size (default 20).' },
      },
      required: ['repo_tree'],
    },
  },
  {
    name: 'build_codebase_qa_cards',
    description: 'Generate Slack-ready codebase Q&A cards, architecture ownership map, and CODEOWNERS draft from directory trees and README docs.',
    inputSchema: {
      type: 'object',
      properties: {
        readme_or_docs: { type: 'string', description: 'README or architecture notes text.' },
        directory_tree: { type: 'string', description: 'Repository directory tree.' },
        common_questions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of recurring new-hire questions.',
        },
      },
      required: ['directory_tree'],
    },
  },
  {
    name: 'audit_doc_drift',
    description: 'Detect undocumented env vars, new API routes, config changes, and stale runbooks from a PR diff or file list, producing a Markdown PR doc patch.',
    inputSchema: {
      type: 'object',
      properties: {
        pr_diff_or_files: { type: 'string', description: 'Git PR diff or changed code/file paths.' },
        existing_docs: { type: 'string', description: 'Current README or runbook Markdown.' },
      },
      required: ['pr_diff_or_files'],
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function handleRequest(req) {
  if (!req || typeof req !== 'object') return;
  const { id, method, params } = req;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === 'notifications/initialized') {
    return;
  }

  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    try {
      let data;
      if (name === 'generate_onboarding_plan') {
        data = generateOnboardingPlan(args);
      } else if (name === 'build_codebase_qa_cards') {
        data = buildCodebaseQaCards(args);
      } else if (name === 'audit_doc_drift') {
        data = auditDocDrift(args);
      } else {
        send({
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${name}` },
        });
        return;
      }
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      });
    } catch (err) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: String(err && err.message ? err.message : err) },
      });
    }
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
});
