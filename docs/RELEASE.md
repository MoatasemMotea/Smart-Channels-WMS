# SC WMS V3 release gates

Current target is an isolated training installation only. Never run init-training, the disposable runner or the demo SQL against a live database.

## Open acceptance work
- Approve commercial tenancy and hosting, record privacy and retention rules, backup frequency, recovery time and data loss targets. Separate training, staging and live keys, storage and databases.
- Replace fixed warehouse and project codes, support multiple grants, and test expiry, account recovery rotation and distributed login limits. Complete bulk, kits, units, suppliers, reorder levels, label aliases, SIM and expiry handling.
- Complete party directory, courier legs and split custody, sales/rental, replacement, future reservation windows and project transfers. Validate returns and historical balances with operators. Review decisions currently leave count variances open for manual reconciliation. Implement auditable correction and reversal entries.
- Verify physical scanner, mobile permissions and print alignment. Provide private immutable PDF originals, signed counterpart uploads with rejection tests, malware screening, access logs and reference validation. QR lookup currently finds a posted batch only.
- Complete calendar, notifications, reporting filters, offline reconciliation, and durable drafts. Replace whole-scope snapshots with paginated indexed reads. Test 100k and 500k through staging under concurrent traffic.
- Require isolated production migrations without fixtures, least-privilege database grants, TLS and exact WMS_ORIGIN, private secret injection, monitored health and audit retention. Test encrypted off-host recovery with real recovery targets, isolated restore, login invalidation and rotation of recovery factors. Reconcile totals by device, warehouse, custody, accessory, event and receipt before reopening.
- Rehearse rollback to the prior immutable application build on staging with compatible additive schema. Stop writes if balances drift. Preserve both snapshots and all new postings. Never overwrite a live database with the rehearsal archive. Require documented owner acceptance before publication.
