# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-01

### Added
- Capability kit 1.0.0: stateless MCP server over Streamable HTTP, fail-closed bearer auth, skills as `skill://` resources, health route.
- `scripts/capability.mjs`: embeds skills and validates `capability.json` and evals against the agent-hub schema.
- Example `analyze_text` tool, skill, eval case and contract tests.
