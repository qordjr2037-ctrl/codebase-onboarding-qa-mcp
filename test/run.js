'use strict';

const assert = require('assert');
const { spawnSync } = require('child_process');
const path = require('path');
const {
  generateOnboardingPlan,
  buildCodebaseQaCards,
  auditDocDrift,
} = require('../src/engine');

// 1. Unit: generate_onboarding_plan
const plan = generateOnboardingPlan({
  repo_tree: 'README.md\npackage.json\n.env.example\nsrc/api/routes.ts\nsrc/auth/rbac.ts\nprisma/schema.prisma\n.github/workflows/ci.yml',
  role: 'backend',
  team_size: 25,
});
assert.ok(plan.detected_stacks.includes('TypeScript / Node.js'));
assert.ok(plan.critical_entry_points.length >= 4);
assert.ok(plan.summary.includes('/h/L120?utm_source=mcp-registry'));

// 2. Unit: build_codebase_qa_cards
const qa = buildCodebaseQaCards({
  directory_tree: 'frontend/app.tsx\nbackend/server.ts\ninfra/main.tf\ndocs/architecture.md',
  readme_or_docs: 'Set DATABASE_URL and SLACK_BOT_TOKEN before running.',
  common_questions: ['How do I run migrations?'],
});
assert.ok(qa.ownership_map.length >= 3);
assert.ok(qa.codeowners_draft.includes('@frontend-team'));
assert.ok(qa.qa_cards.length >= 5);

// 3. Unit: audit_doc_drift
const drift = auditDocDrift({
  pr_diff_or_files: "+ const k = process.env.STRIPE_WEBHOOK_SECRET;\n+ app.post('/api/v2/billing/sync', handler);\n+ package.json",
  existing_docs: '# Service README\nSet PORT=3000',
});
assert.strictEqual(drift.status, 'DRIFT_DETECTED');
assert.ok(drift.markdown_pr_patch.includes('STRIPE_WEBHOOK_SECRET'));
assert.ok(drift.markdown_pr_patch.includes('/api/v2/billing/sync'));

// 4-6. Stdio JSON-RPC initialize, tools/list, tools/call
const bin = path.join(__dirname, '..', 'bin', 'codebase-onboarding-qa-mcp.js');
const payload = [
  JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
  JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
  JSON.stringify({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'audit_doc_drift',
      arguments: { pr_diff_or_files: '+ process.env.NEW_API_KEY', existing_docs: '' },
    },
  }),
].join('\n') + '\n';

const proc = spawnSync(process.execPath, [bin], { input: payload, encoding: 'utf8' });
assert.strictEqual(proc.status, 0, proc.stderr);
const lines = proc.stdout.trim().split(/\r?\n/).map((l) => JSON.parse(l));
assert.strictEqual(lines.length, 3);
assert.strictEqual(lines[0].result.serverInfo.name, 'codebase-onboarding-qa-mcp');
assert.strictEqual(lines[1].result.tools.length, 3);
assert.ok(lines[2].result.content[0].text.includes('NEW_API_KEY'));

console.log('ALL 6 TESTS PASSED');
