# Training environment
Next.js App Router, Node 24, TypeScript and PostgreSQL. The application requires WMS_DATABASE_URL. PGlite runs only the isolated movement tests. Initial setup atomically loads db/schema.sql, db/demo.sql and db/accounts.sql. Never apply this training bootstrap to production.

A serial resides in one zone or one project. Issued and returned counts measure historical throughput. Current balances come from asset state. Returns enter inspection. A transaction locks the session and active operator, inserts a dispatch UUID, and passes it via transaction-local configuration to move_batch. The function locks serials in stable order and checks the affected count before recording movements. Any error rolls back the whole operation. Only synthetic historical rows may lack attribution.

The training API requires login and same-origin JSON writes. Passwords use Argon2id. Owner and manager require fresh TOTP steps. Sessions use opaque random tokens, hashed server-side, eight-hour expiry, HttpOnly and SameSite Strict cookies. Use HTTPS outside loopback. Five failed attempts block an account for ten minutes. Owners and managers administer accounts. Storekeepers can be limited by task, warehouse and expiry. Emergency second factors are single-use with an externally provisioned fingerprint. There is no web restore endpoint.

## Before real use
Implement managed enrollment, recovery rotation, multi-warehouse grants, login throttling across accounts, audited lifecycle changes, production migrations, restricted database grants, backups and restore tests. Replace full training snapshots and hard-coded fixture codes with indexed scoped queries and pagination. Validate 100k+ scale. Keep company data and credentials out of training environments.
