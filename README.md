# Codebase Onboarding & Architecture Q&A MCP (`codebase-onboarding-qa-mcp`)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-qordjr2037-ctrl-codebase-onboarding-qa-mcp-d572603b/badge.svg)](https://www.tensorblock.co/mcp/servers/github-qordjr2037-ctrl-codebase-onboarding-qa-mcp-d572603b)

Offline, zero-dependency Model Context Protocol (MCP) server for engineering onboarding, architecture Q&A cards, `CODEOWNERS` routing, and PR documentation-drift audits.

- **Free Interactive Web Tool**: https://qordjr2037-ctrl.github.io/codebase-onboarding-qa-mcp/
- **Hosted Slack + GitHub + Notion Codebase Q&A (CodeBrain)**: https://4eok.185.8.106.224.sslip.io/h/L120?utm_source=github

## Tools

| Tool | Purpose |
|---|---|
| `generate_onboarding_plan` | Creates a role-tailored 30-60-90 day onboarding plan & critical entry-point checklist from a repo tree |
| `build_codebase_qa_cards` | Generates Slack-ready codebase Q&A cards, ownership routing map, and `CODEOWNERS` draft |
| `audit_doc_drift` | Detects undocumented env vars, new API routes, and config/schema changes from a PR diff and outputs a Markdown PR doc patch |

## Quick Install

### Claude Code (1 line)
```bash
claude mcp add codebase-onboarding-qa -- npx -y github:qordjr2037-ctrl/codebase-onboarding-qa-mcp
```

### Cursor / Windsurf / Claude Desktop
```json
{
  "mcpServers": {
    "codebase-onboarding-qa": {
      "command": "npx",
      "args": ["-y", "github:qordjr2037-ctrl/codebase-onboarding-qa-mcp"]
    }
  }
}
```

## License
MIT
