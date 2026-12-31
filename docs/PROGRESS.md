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

## Private training preview verification
- Verified the foundation branch on Node 24 and a fresh local PostgreSQL 19 cluster using a private Unix socket. Used only synthetic fixtures and a storekeeper account.
- npm ci, five movement tests, three PostgreSQL integration tests, production build and typecheck passed.
- Checked the app on port 3000 with the preview origin via HTTP API. Anonymous access and invalid credentials failed. Login and logout succeeded. One Falcons return to Jeddah inspection reduced custody from 50 to 49 without increasing availability. A duplicate returned 409. One Riyadh issue reduced available radios from 100 to 99. All 350 assets and 142 movements remained after PostgreSQL restart.
- The external preview gateway was not tested in a signed-in browser. Training storage is local to the temporary environment. Accounts have no automatic expiry.

## V2 preview update from bb4c687
- Applied upgrade-v2 on the existing training database. Before and after checks found 350 assets, 142 movements, 2 dispatches and 1 operator. No training reset or new stock submissions.
- Implemented the seven supplied inline visual references with responsive components, scoped dashboard, product/device tabs, movement chart, selected serial export, search cards, tab-local packing drafts and QR fallback. No reference screen is used as a background.
- npm ci, npm run build, npm run typecheck, five movement tests and four PostgreSQL integration tests passed. Chromium exercised sign-in/out, light/dark, lookup, packing review and return selection, English mobile layout and simulated QR video. Browser traffic routed locally with the configured preview origin. Physical camera and external gateway remain unverified.
- Counts and chart reflect actual training history. Stock count view is read-only. Product creation and Excel import have no write API and remain pending. Drafts are local to the browser tab and accessory counts remain batch metadata.
- Pre-push verification on feat/wms-foundation repeated type checking, all five inventory tests and all four integration tests in isolated schemas. The existing preview continued serving HTTP 200 on port 3000.

## V3 training operations
- Added authenticated model entry, XLSX preview and atomic import, observed serial counts with missing and unexpected serials, versioned accessory adjustments and transactional packing deductions. Printing uses posted batches without submitting new movements. See README for migration and opening balances.
- Verified Node 24 build and typecheck, 5 PGlite tests and 7 PostgreSQL tests. Reapplied upgrade-v3 on a private synthetic database. Chromium checked Arabic XLSX import, English counts, 390px mobile adjustments and manual entry. Extracted text from issue and return PDFs.
- Existing training DB untouched. Physical camera remains untested. Proxy refused the earlier preview URL (CONNECT 403). No production release. Counts record discrepancies only. Accessory returns use manual references. Signed document archive, verification QR, scoped access, inspection disposition and production backup/restore remain open.

## V3 inspection and repair
- Added revision-checked service decisions and device history. An inspection can pass or lead to repair. Repair can only return to inspection. The additive upgrade-v3 adds service_revision. No production deployment or changes to the previous training database.
- Verified build, typecheck, 5 PGlite and 8 PostgreSQL tests including competing decisions, stale replay after a full repair cycle, blocked issue and rollback on duplicate event ID. Chromium recorded Arabic desktop repair, English mobile receipt and release with three persisted events on synthetic data.
- Service history currently loads in the stock snapshot. Pagination, scoped accounts and signed handover documents remain open.

## Codex pre-launch handoff
- Added docs/CODEX.md, locked Linux x64 PostgreSQL tooling, disposable development and verification commands. Disabled automatic Next.js edits to the hand-maintained AGENTS.md.
- Clean dependency installs and two integrated verification runs passed on Node 24 and PostgreSQL 17.12. Five unit and eight integration tests, typecheck, build, login, origin rejection, return, duplicate rejection, logout and cold restore passed. Verified development home 200, anonymous stock 401 and server cleanup.
- No live credentials, live database, deployment or lasting backup involved. See docs/CODEX.md for unresolved release gates.

## V3 account controls
- Settings now provides owner/manager creation, password reset, disable/enable, session revocation and storekeeper zone, task and expiry controls. Changes are revision checked and logged without credentials. Run upgrade-v3 before restart. Admin creation still requires private TOTP provisioning.
- Initial disposable verification passed including cold restore. Scoped regression checks in progress. No live data or deployment.
- Second codex:verify passed with 5 unit and 9 integration cases, direct HTTP account denial, build, typecheck and attributed cold restore.
