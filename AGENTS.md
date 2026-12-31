# Smart Channels WMS
- Work on a feature branch. Keep Smart-Channels-MOVMENTS independent. Use synthetic fixtures only. No credentials or signed forms in Git.
- Read docs/REQUIREMENTS.md and docs/PROGRESS.md. Record changes, limits and verification in the latter.
- Preserve Arabic RTL and English LTR, mobile and desktop, dark and light. Keep identifiers left-to-right.
- Use atomic SQL operations and test duplicates, stale submissions, rollback, partial returns and stock conservation. Server validates permissions for every production action.
- Node 24. Run npm test, npm run typecheck and npm run build. Check both languages after interface changes.
- Never expose the unauthenticated demo externally. Keep production and training data isolated.

## Codex handoff
- Use this isolated checkout directly. See docs/CODEX.md for the disposable Linux test workflow and release gates. Check the current branch and preserve local changes.
- Run npm run codex:verify after database, auth or stock changes. It starts its own PostgreSQL and never needs live secrets. Keep logs and dumps outside Git.
- Check the installed Next.js documentation before framework changes. Keep this file hand-maintained.
