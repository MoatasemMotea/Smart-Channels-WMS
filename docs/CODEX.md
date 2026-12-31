# SC WMS V3 development handoff

Use the existing checkout in /workspace/Smart-Channels-WMS. The development branch is feat/wms-foundation. A checkout with only README.md is the old main baseline. Check git status -sb, git log -3 --oneline, AGENTS.md, docs/REQUIREMENTS.md and the latest sections of docs/PROGRESS.md before editing. Never reset local work to match an older remote.

## Reproduce verification
Use Linux x86-64 as a non-root user, Node 24, npm, Bash and tar. From the repository root:

    export npm_config_cache=/tmp/wcache NEXT_TELEMETRY_DISABLED=1
    npm ci --no-audit
    npm ci --prefix tools/codex --no-audit
    npm run codex:verify

This installs a separately locked PostgreSQL 17 binary for local checks. No existing database, GitHub token or application credentials are needed. The runner overrides the database URL, creates a private temporary Unix socket without TCP, loads synthetic fixtures and runs the additive upgrades. It runs unit and PostgreSQL tests, type checking, Next.js build, authenticated HTTP checks and a cold archive restore. Success includes “Cold restore verified with attributed return” and exit 0. Never point the synthetic fixture loader at an existing database. This exercise provides no backup of user data.

## Interactive training
Stop any dev server using this checkout before rebuilding. Run npm run codex:dev for a disposable login screen on 127.0.0.1 port 3100. For UI testing only, supply WMS_NEW_PASSWORD privately (15–256 characters) for the temporary trainer account. No account is created if unset. Stop with Ctrl+C and wait for PostgreSQL shutdown. Every run uses fresh data. For persistent training use README.md and a separate database. Do not expose training to public traffic.

## Next work in order
1. Implement owner and manager account controls, MFA recovery and per-warehouse/task expiry. Test revoked sessions, direct API denial, scoped reads and writes. The current stock endpoint serves a full snapshot to every active operator.
2. Store original PDFs and signed versions privately. Verify QR references, access logs, rejected uploads, and that reprinting never changes inventory. Exercise a physical phone camera and barcode reader.
3. Reconcile count variances with approvals and reversals. Validate accessory returns against original issues. Confirm reservations, transfers and split handovers with warehouse users.
4. Benchmark search and paginated history on 100k synthetic devices, then 500k. Check Arabic RTL and English LTR on mobile and desktop. Current snapshot loading is a scale risk.
5. Before any production release, agree hosting, tenancy, retention and recovery targets. Test a separate staging deployment with HTTPS, protected secrets, monitoring and encrypted off-host backups. Rehearse restore and rollback with audit reconciliation. Require business sign-off. Keep live data separate from training.
