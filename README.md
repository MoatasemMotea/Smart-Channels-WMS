# Smart Channels Warehouse Management System

بيئة تدريب محلية لحركات المخزون بين الرياض وجدة والمشاريع. تحفظ PostgreSQL الحسابات والحركات. استخدم بيانات تدريب فقط.

## Local training setup

Use Node 24 and a dedicated blank PostgreSQL database. Set WMS_DATABASE_URL in the process environment (never Git). Run commands from the project root:

    npm ci
    node db/setup.ts init-training

This command initializes synthetic fixtures once. It fails rather than resetting an existing schema. Set WMS_NEW_PASSWORD privately for each provisioning command (15–256 characters), then unset it before starting Next.js.

    node db/setup.ts add-user storekeeper clerk clerk@example.org

Roles are owner, manager and storekeeper. For each owner or manager, provision a separate authenticator secret with a trusted secret manager. Set WMS_TOTP_<username> using the exact lowercase username suffix for both setup and runtime. Use a random 20-byte secret encoded as 32 uppercase base32 characters. Enroll it privately in an authenticator (TOTP, SHA1, 30 seconds, 6 digits). Never share credentials or place secrets in the repository.

    npm test
    node --test tests/pg.integration.ts
    npm run build
    npm run typecheck
    npm start

Use http://127.0.0.1:3000 exactly. If changing the local port, set WMS_ORIGIN to match without a trailing slash. For development use npm run dev. The integration test creates and drops a random isolated schema in the training database and requires schema creation privileges.

## Try it

Search SC-000001 or IMEI suffix 00001. Select radio, return one unit from Falcons, and choose a destination. The project balance drops from 50 to 49. Available stock stays at 100 until inspection. Issue another serial from available stock or return the remaining project balance. Use refresh to see changes made in another tab.

Read [scope](docs/REQUIREMENTS.md), [design](docs/ARCHITECTURE.md) and [delivery status](docs/PROGRESS.md) before adding features.

## Updating an existing training database to V3

Keep the existing training WMS_DATABASE_URL and WMS_ORIGIN. After updating the branch, run npm ci and then:

    node db/setup.ts upgrade-v2
    node db/setup.ts upgrade-v3
    npm run build

Restart the training service on its configured port. Both upgrades are additive and repeatable. Never run init-training on an existing database. Back up before upgrading. Historical batches remain unchanged.

## V3 training workflow

- Warehouses → Accessory stock. Record verified opening quantities for each warehouse and accessory before issuing radios. Balances start at zero. Issue deducts the packing list once. Receive accessories separately with a positive adjustment and return reference. Returning a device alone never implies its accessories came back.
- Inventory → Add product or import Excel. Use a single first sheet (.xlsx, ≤1 MB, ≤500 data rows) with the exact header below. SKU uses uppercase letters, digits, underscores and hyphens. Repeat the same bilingual names for existing models. Leave both serial and zone empty for a new model without devices. Devices enter ready stock. Review before confirming.

      sku | ar | en | serial | zone
      MIC | ميكروفون | Microphone | SC-000351 | RUH

  Use separate cells and either RUH or JED. A conflict cancels the entire import.
- Stock count → Select a model and warehouse. Enter all observed serials including inspection and repair stock. Recording discrepancies preserves locations. Recent activity displays up to 100 counts and adjustments combined.
- Reports → Select a posted batch. Print or save a bilingual A4 PDF via the browser. Legacy movements without a dispatch ID are excluded.
- Inspection and repair: rerun `node db/setup.ts upgrade-v3` on earlier V3 training databases before restarting. Open a device via Service or search. Record a finding to release a passed device or send it for repair. Record the handover person on both repair legs. After repair, receive the device for reinspection before release. The device card retains the operator, timestamp and findings.

For Codex setup, isolated checks and pre-launch work, see [docs/CODEX.md](docs/CODEX.md).

### V3 development branch controls

Reapply upgrade-v3 before starting this version. It adds scope and expiry fields, operation indexes, reservations and the stock revision trigger. First take a private backup and test the upgrade on an isolated copy. Never initialize an existing database.

Owners and managers can open Settings → Manage users. Configure the private TOTP secret before creating another privileged account. Scope settings apply only to storekeepers. Unchecking every task leaves read access. A single warehouse scope excludes global catalog changes and cross-store transfers. Account changes revoke target sessions. Use named accounts and separate identities for independent count decisions.

Open a device for bin location, transfer and project hold controls. Refresh after a reservation expires. Reports → select a posted issue to receive accessories against its original quantities. Clear the selection for movement exports. Dates use Riyadh day boundaries and exported timestamps use UTC. Scan a receipt code while signed in to look up a visible batch. This lookup is not proof of a signature.

Optional emergency second factor for each owner or manager requires a separately protected, cryptographically random 16-byte recovery code encoded as 32 lowercase hex characters. Provision only its lowercase SHA-256 hex digest of the 32 ASCII characters as WMS_RECOVERY_SHA256_<username> in the runtime secret manager. Keep the actual code in a separate offline vault. It replaces one OTP alongside the password, revokes prior sessions, and records consumption. Rotate the TOTP secret and recovery digest after use. Rotate recovery digests and invalidate restored sessions before admitting traffic after a restore. Never reuse a prior code.
