# Second milestone — authenticated, persistent training
- Replaced anonymous in-memory web access with dedicated PostgreSQL training data, operator sign-in/out, username or email, owner and manager TOTP, account cooldown, active session checks and actor-attributed batches.
- Local verification on Node 24: npm run build, npm run typecheck, five PGlite tests, three PostgreSQL integration tests. Chromium tested sign-in, Arabic desktop partial return, English mobile dark-mode issue, logout and denied anonymous access. Two movements survived a local PostgreSQL restart.
- Training accounts are provisioned from the CLI only. No production services, live data or secrets have been set up.
- Next: account administration, MFA onboarding and recovery, warehouse scoping, audit history UI, document identifiers and inspection. See REQUIREMENTS.md for remaining scope.

# First milestone
- Local bilingual distribution view, light/dark switch, demo search by name, serial or IMEI, stock by warehouse, project balances, multi-select issue and partial/full return to inspection.
