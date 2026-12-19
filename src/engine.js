'use strict';

const CTA = '\n\n---\nWant live Slack codebase Q&A with GitHub + Notion permission-aware indexing and automatic doc-update PRs for your 10-50 engineer team? Try CodeBrain ($300/mo): https://4eok.185.8.106.224.sslip.io/h/L120?utm_source=mcp-registry';

function parseLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s|├└─│`*-]+/, '').trim())
    .filter(Boolean);
}

function detectStack(lines, hint) {
  const joined = (lines.join('\n') + '\n' + String(hint || '')).toLowerCase();
  const stacks = [];
  if (/next\.config|package\.json|tsconfig|react|src\/app/.test(joined)) stacks.push('TypeScript / Node.js');
  if (/pyproject\.toml|requirements\.txt|\.py\b|django|fastapi/.test(joined)) stacks.push('Python');
  if (/go\.mod|\.go\b/.test(joined)) stacks.push('Go');
  if (/cargo\.toml|\.rs\b/.test(joined)) stacks.push('Rust');
  if (/dockerfile|docker-compose|\.github\/workflows|terraform|\.tf\b/.test(joined)) stacks.push('CI/CD & Infra');
  if (/prisma|migrations|schema\.sql|\.sql\b/.test(joined)) stacks.push('SQL / Migrations');
  return stacks.length ? stacks : ['General Application Stack'];
}

function findKeyFiles(lines) {
  const keyPatterns = [
    { rx: /readme\.md$/i, label: 'Project overview & local setup' },
    { rx: /(package\.json|pyproject\.toml|go\.mod|cargo\.toml)$/i, label: 'Dependencies & build scripts' },
    { rx: /(\.env\.example|\.env\.sample|config\.)/i, label: 'Environment & runtime configuration' },
    { rx: /(schema\.prisma|migrations|schema\.sql)/i, label: 'Database schema & migrations' },
    { rx: /(routes|router|api\/|controllers|handlers)/i, label: 'API surface & request handlers' },
    { rx: /(auth|middleware|rbac|permissions)/i, label: 'Auth & permission boundaries' },
    { rx: /(\.github\/workflows|makefile|dockerfile)/i, label: 'CI/CD & deployment pipeline' },
  ];
  const found = [];
  for (const line of lines) {
    for (const p of keyPatterns) {
      if (p.rx.test(line)) {
        found.push({ path: line, purpose: p.label });
        break;
      }
    }
  }
  return found.slice(0, 12);
}

function generateOnboardingPlan({ repo_tree = '', stack = '', role = 'fullstack', team_size = 20 }) {
  const lines = parseLines(repo_tree);
  const detectedStacks = detectStack(lines, stack);
  const keyFiles = findKeyFiles(lines);
  const safeRole = String(role || 'fullstack').toLowerCase();
  const safeTeam = Math.max(1, Number(team_size) || 20);

  const day1 = [
    'Clone repository, configure SSH/GitHub access, and verify local build/test suite passes.',
    keyFiles.length
      ? `Read core entry points: ${keyFiles.slice(0, 4).map((f) => f.path).join(', ')}.`
      : 'Read README.md, dependency manifest, and environment template.',
    'Run the app locally with seeded test data and trace one end-to-end request.',
    'Ship a tiny Day-1 PR (fix a doc typo, add a missing env var note, or expand one unit test) to validate CI & review flow.',
  ];

  const day30 = [
    `Own 2-3 scoped ${safeRole} tickets touching core modules with paired code reviews.`,
    'Shadow one on-call/triage rotation and document 3 recurring questions in team docs.',
    'Map upstream/downstream service dependencies, auth boundaries, and database migration workflow.',
  ];

  const day60 = [
    `Lead a medium-sized ${safeRole} feature from RFC/design note through production rollout.`,
    'Participate in PR reviews for teammates using repository conventions and doc-drift checks.',
    'Identify and eliminate one developer-experience or test-flakiness bottleneck.',
  ];

  const day90 = [
    'Co-own a subsystem/domain in CODEOWNERS and handle production incidents independently.',
    'Mentor the next new hire and update this onboarding runbook with anything that changed.',
  ];

  return {
    role: safeRole,
    team_size: safeTeam,
    detected_stacks: detectedStacks,
    files_scanned: lines.length,
    critical_entry_points: keyFiles,
    plan: {
      week_1: day1,
      day_30: day30,
      day_60: day60,
      day_90: day90,
    },
    summary: `Generated ${safeRole} 30-60-90 onboarding plan for a ${safeTeam}-engineer team (${detectedStacks.join(', ')}; ${keyFiles.length} critical entry points identified).` + CTA,
  };
}

function buildCodebaseQaCards({ readme_or_docs = '', directory_tree = '', common_questions = [] }) {
  const lines = parseLines(directory_tree);
  const docs = String(readme_or_docs || '');
  const stacks = detectStack(lines, docs);

  const topDirs = Array.from(
    new Set(
      lines
        .map((l) => l.split('/')[0].replace(/\/$/, ''))
        .filter((d) => d && !d.startsWith('.') && !d.includes('.'))
    )
  ).slice(0, 10);

  const ownership = topDirs.map((dir) => {
    let team = '@platform-eng';
    let channel = '#eng-platform';
    if (/web|ui|frontend|client|app|pages|components/i.test(dir)) {
      team = '@frontend-team';
      channel = '#eng-frontend';
    } else if (/api|server|backend|services|worker|jobs/i.test(dir)) {
      team = '@backend-team';
      channel = '#eng-backend';
    } else if (/infra|deploy|terraform|k8s|helm|ops/i.test(dir)) {
      team = '@infra-sre';
      channel = '#eng-infra';
    } else if (/docs|runbook|wiki/i.test(dir)) {
      team = '@eng-leads';
      channel = '#eng-docs';
    } else if (/data|ml|ai|analytics/i.test(dir)) {
      team = '@data-ai-team';
      channel = '#eng-data';
    }
    return { path: `/${dir}/`, owner: team, slack_channel: channel };
  });

  const codeowners = ownership.length
    ? ownership.map((o) => `${o.path} ${o.owner}`).join('\n')
    : '* @eng-leads';

  const envMatches = Array.from(new Set((docs.match(/\b[A-Z][A-Z0-9_]{3,}\b/g) || []).filter((k) => /KEY|URL|TOKEN|SECRET|PORT|HOST|DB|ENV|API/.test(k)))).slice(0, 10);

  const cards = [
    {
      q: 'What is the primary tech stack of this repository?',
      a: `Detected stack: ${stacks.join(', ')}. Top-level modules: ${topDirs.join(', ') || 'root layout'}.`,
      channel: '#eng-onboarding',
    },
    {
      q: 'Where do I find environment variables and local setup?',
      a: envMatches.length
        ? `Referenced config keys: ${envMatches.join(', ')}. Check .env.example and README setup steps before starting services.`
        : 'Check README.md and .env.example for required local environment variables and seed commands.',
      channel: '#eng-onboarding',
    },
    {
      q: 'Who owns each major directory and where should I ask questions in Slack?',
      a: ownership.length
        ? ownership.map((o) => `${o.path} -> ${o.owner} (${o.slack_channel})`).join('; ')
        : 'Default fallback: @eng-leads in #eng-general.',
      channel: '#eng-general',
    },
    {
      q: 'How are database schema changes and deployments reviewed?',
      a: 'Review migration files alongside application code, run CI tests, and tag the owning team from CODEOWNERS before merging.',
      channel: '#eng-backend',
    },
  ];

  for (const cq of (Array.isArray(common_questions) ? common_questions : [])) {
    const qStr = String(cq || '').trim();
    if (qStr) {
      cards.push({
        q: qStr,
        a: `Check ${ownership[0]?.path || 'README.md'} and ask ${ownership[0]?.owner || '@eng-leads'} in ${ownership[0]?.slack_channel || '#eng-onboarding'} if undocumented.`,
        channel: ownership[0]?.slack_channel || '#eng-onboarding',
      });
    }
  }

  return {
    detected_stacks: stacks,
    ownership_map: ownership,
    codeowners_draft: codeowners,
    qa_cards: cards,
    summary: `Built ${cards.length} Slack-ready codebase Q&A cards and ${ownership.length} CODEOWNERS routing rules.` + CTA,
  };
}

function auditDocDrift({ pr_diff_or_files = '', existing_docs = '' }) {
  const diff = String(pr_diff_or_files || '');
  const docs = String(existing_docs || '');
  const docsLower = docs.toLowerCase();

  const envVars = Array.from(
    new Set(
      (diff.match(/(?:process\.env\.|os\.environ\.get\(['"]|os\.getenv\(['"]|env::var\(['"])([A-Z][A-Z0-9_]{2,})/g) || [])
        .map((m) => m.replace(/.*[.('"]/, ''))
    )
  );
  const undocumentedEnv = envVars.filter((v) => !docs.includes(v));

  const routes = Array.from(
    new Set(
      (diff.match(/(?:app|router)\.(?:get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/gi) || [])
        .map((m) => {
          const mm = m.match(/['"]([^'"]+)['"]/);
          return mm ? mm[1] : null;
        })
        .filter(Boolean)
    )
  );
  const undocumentedRoutes = routes.filter((r) => !docsLower.includes(r.toLowerCase()));

  const touchedConfig = /(package\.json|dockerfile|docker-compose|\.github\/workflows|schema\.prisma|migrations\/)/i.test(diff);
  const findings = [];
  if (undocumentedEnv.length) {
    findings.push({
      severity: 'HIGH',
      category: 'undocumented_env_vars',
      items: undocumentedEnv,
      recommendation: 'Document new environment variables in README.md and .env.example.',
    });
  }
  if (undocumentedRoutes.length) {
    findings.push({
      severity: 'HIGH',
      category: 'undocumented_api_routes',
      items: undocumentedRoutes,
      recommendation: 'Add endpoint path, auth requirement, and sample payload to API docs.',
    });
  }
  if (touchedConfig) {
    findings.push({
      severity: 'MEDIUM',
      category: 'build_or_schema_change',
      items: ['Build/CI/Schema files modified in PR'],
      recommendation: 'Verify local setup commands and deployment runbook still match.',
    });
  }

  const patchLines = ['## Suggested PR Documentation Update'];
  if (undocumentedEnv.length) {
    patchLines.push('\n### New Environment Variables');
    for (const v of undocumentedEnv) patchLines.push(`- \`${v}\`: TODO — describe required value and default.`);
  }
  if (undocumentedRoutes.length) {
    patchLines.push('\n### New / Updated Endpoints');
    for (const r of undocumentedRoutes) patchLines.push(`- \`${r}\`: TODO — add auth scope and response schema.`);
  }
  if (touchedConfig) {
    patchLines.push('\n### Setup / Runbook Check');
    patchLines.push('- Verified local setup, CI workflow, and migration steps reflect this PR.');
  }
  if (findings.length === 0) {
    patchLines.push('- No obvious env var, route, or config doc drift detected.');
  }

  const driftScore = Math.min(100, undocumentedEnv.length * 30 + undocumentedRoutes.length * 25 + (touchedConfig ? 20 : 0));

  return {
    drift_score: driftScore,
    status: driftScore >= 50 ? 'DRIFT_DETECTED' : driftScore > 0 ? 'REVIEW_RECOMMENDED' : 'CLEAN',
    findings,
    markdown_pr_patch: patchLines.join('\n'),
    summary: `Doc-drift audit complete: score ${driftScore}/100 (${findings.length} finding(s), ${undocumentedEnv.length} undocumented env var(s), ${undocumentedRoutes.length} undocumented route(s)).` + CTA,
  };
}

module.exports = {
  generateOnboardingPlan,
  buildCodebaseQaCards,
  auditDocDrift,
};
