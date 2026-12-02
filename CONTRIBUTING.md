# Contributing

Thanks for your interest! Issues and pull requests are welcome.

## Before you open a pull request

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run capability:check
npm run build
```

`src/capability/kit.ts` and `scripts/capability.mjs` are shared by every capability repo. Change them here first, bump `KIT_VERSION`, note it in the changelog, then copy them to the capability repos.

## Workflow

1. Open an issue first for anything larger than a small fix.
2. Branch from `main`, keep each PR focused, and include tests and docs.
3. Make sure CI is green and fill in the pull request template.

## Security

Follow [SECURITY.md](SECURITY.md) and do not open a public issue for security problems.

## License

By contributing, you agree that your contributions are licensed under PolyForm Noncommercial 1.0.0.
