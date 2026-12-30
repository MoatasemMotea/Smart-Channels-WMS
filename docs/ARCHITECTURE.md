# Foundation
Next.js App Router and TypeScript render a bilingual dashboard. The server-only API loads synthetic fixtures into in-memory PostgreSQL via PGlite. SQL tables separate model, device, project, zone and movement. A device resides in one zone or one project. Movement counts represent historical throughput. Current quantities derive from device state. Returns enter inspection.

One SQL function locks serials in stable order and requires exact affected count before recording the entire batch. The demo uses one database per server process and sends a small consistent snapshot after writes. It has no independent warehouse workers, persistent storage, users, or external connections.

## Production transition
Use versioned PostgreSQL migrations, a persistent pool, tenant and role scoping, warehouse permissions, login/MFA, actor IDs, custody document links and idempotency keys before accepting real movements. Restrict direct table changes. Replace demo snapshots with indexed paginated search and SQL aggregates. Exercise locking with separate connections, test backup recovery and benchmark at scale. Keep temporary seed SQL out of production migrations.
