# Third milestone — V2 training interface
- Bilingual dashboard, weekly movement chart, inventory filtering, device lookup, project balances and mobile layouts. Day and night warehouse illustrations are static.
- Issuing records the recipient and editable accessory counts in the same transaction. Existing training databases need node db/setup.ts upgrade-v2 before restart. Packing counts are not separate stock movements. Printed documents and independent accessory tracking remain pending.
- Node 24 build, typecheck, five inventory tests and four PostgreSQL tests passed. Chromium tested Arabic and English at desktop and phone widths, IMEI suffix lookup, return and two-device issue. Packing with no headsets persisted after PostgreSQL restart. Camera scanning depends on browser support and was not tested on physical equipment.

# Second milestone — authenticated, persistent training
- Replaced anonymous in-memory web access with dedicated PostgreSQL training data, operator sign-in/out, username or email, owner and manager TOTP, account cooldown, active session checks and actor-attributed batches.
- Local verification on Node 24: npm run build, npm run typecheck, five PGlite tests, three PostgreSQL integration tests. Chromium tested sign-in, Arabic desktop partial return, English mobile dark-mode issue, logout and denied anonymous access. Two movements survived a local PostgreSQL restart.
- Training accounts are provisioned from the CLI only. No production services, live data or secrets have been set up.
- Next: account administration, MFA onboarding and recovery, warehouse scoping, audit history UI, document identifiers and inspection. See REQUIREMENTS.md for remaining scope.

# First milestone
- Local bilingual distribution view, light/dark switch, demo search by name, serial or IMEI, stock by warehouse, project balances, multi-select issue and partial/full return to inspection.
