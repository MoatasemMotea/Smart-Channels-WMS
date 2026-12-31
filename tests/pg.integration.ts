import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import { Pool } from "pg";
import { TOTP, Secret } from "otpauth";
import {
  accounts,
  connect,
  initializeTraining,
  provision,
  login,
  logout,
  operator,
  record,
  operate,
} from "../lib/access.ts";
const schema = "test_" + randomBytes(10).toString("hex");
const admin = connect();
await admin.query("create schema " + schema);
const pool = new Pool({
  connectionString: process.env.WMS_DATABASE_URL,
  options: "-c search_path=" + schema,
});
try {
  await initializeTraining(pool);
  const password = randomBytes(32).toString("hex");
  const secret = new Secret({ size: 20 });
  process.env.WMS_TOTP_boss = secret.base32;
  await provision(pool, "boss", "boss@example.org", password, "owner");
  await provision(pool, "clerk", "clerk@example.org", password, "storekeeper");
  await test("privileged login requires OTP and rejects replay", async () => {
    assert.equal(await login(pool, "boss", password, ""), null);
    const otp = new TOTP({ secret }).generate();
    const token = await login(pool, "boss@example.org", password, otp);
    assert.ok(token);
    assert.equal(await login(pool, "boss", password, otp), null);
    await logout(pool, token);
    assert.equal(await operator(pool, token), undefined);
  });
  await test("denied movements do not change stock or create receipts", async () => {
    await assert.rejects(
      record(pool, "", ["SC-000001"], "F", "RUH", "return"),
      /Unauthorized/,
    );
    assert.equal((await pool.query("select * from dispatch")).rowCount, 0);
  });
  await test("two connections race on the same serial, preserve one attribution and balance", async () => {
    const key = await login(pool, "clerk", password, "");
    assert.ok(key);
    const submit = () => record(pool, key, ["SC-000001"], "F", "RUH", "return");
    const attempts = await Promise.allSettled([submit(), submit()]);
    assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
    assert.equal((await pool.query("select * from dispatch")).rowCount, 1);
    const result = await pool.query(
      "select username,condition from dispatch d join operator_account o on d.operator_id=o.id join movement m on m.dispatch_id=d.id join asset using(serial)",
    );
    assert.deepEqual(result.rows, [
      { username: "clerk", condition: "inspection" },
    ]);
    await pool.query(
      "update operator_account set enabled=false where username='clerk'",
    );
    assert.equal(await operator(pool, key), undefined);
    await assert.rejects(
      record(pool, key, ["SC-000002"], "F", "RUH", "return"),
      /Unauthorized/,
    );
  });
  await test("issue stores one packing list and recipient even on replay", async () => {
    await provision(
      pool,
      "packer",
      "pack@example.org",
      password,
      "storekeeper",
    );
    const key = await login(pool, "packer", password, "");
    assert.ok(key);
    for (let kind = 0; kind < 3; kind++)
      await operate(pool, key, crypto.randomUUID(), {
        action: "adjust",
        kind,
        zone: "RUH",
        version: 0,
        delta: 5,
        reason: "Opening",
      });
    const details = { recipient: "Training", packing: [2, 2, 2, 0] };
    const send = () =>
      record(
        pool,
        key,
        ["SC-000141", "SC-000142"],
        "F",
        "RUH",
        "issue",
        details,
      );
    await send();
    await assert.rejects(send());
    assert.deepEqual(
      (
        await pool.query(
          "select recipient,packing from dispatch where recipient='Training'",
        )
      ).rows,
      [details],
    );
  });
  await test("catalog import rolls back duplicate serials and rejects revoked sessions", async () => {
    const key = (await login(pool, "packer", password, ""))!;
    const row = {
      sku: "TEST",
      en: "Test",
      ar: "تجربة",
      serial: "SC-999999",
      zone: "JED",
    };
    const add = (rows: (typeof row)[]) =>
      operate(pool, key, crypto.randomUUID(), { action: "catalog", rows });
    await assert.rejects(add([row, row]));
    assert.equal(
      (await pool.query("select * from product where sku='TEST'")).rowCount,
      0,
    );
    await add([row]);
    await logout(pool, key);
    await assert.rejects(
      add([{ ...row, serial: "SC-999998" }]),
      /Unauthorized/,
    );
  });
  await test("count logs both discrepancies without moving devices", async () => {
    const key = (await login(pool, "packer", password, ""))!;
    const op = {
      action: "count" as const,
      zone: "JED",
      sku: "SW",
      seen: ["SC-000351"],
    };
    await assert.rejects(
      operate(pool, key, crypto.randomUUID(), {
        ...op,
        seen: [...op.seen, ...op.seen],
      }),
    );
    const result = await operate(pool, key, crypto.randomUUID(), op);
    const expected = await pool.query(
      "select serial from asset where zone='JED' and sku='SW' order by serial",
    );
    assert.ok(expected.rowCount);
    assert.deepEqual(result, {
      ...op,
      missing: expected.rows.map((x) => x.serial),
      extra: op.seen,
    });
  });
  await test("short pack, stale adjustment and replay preserve accessory balances", async () => {
    const key = (await login(pool, "packer", password, ""))!;
    const stock = async () =>
      (
        await pool.query(
          "select qty from accessory where zone='RUH' order by kind",
        )
      ).rows.map((x) => x.qty);
    assert.deepEqual(await stock(), [3, 3, 3, 0]);
    await assert.rejects(
      record(pool, key, ["SC-000143"], "F", "RUH", "issue", {
        recipient: "Tester",
        packing: [1, 1, 1, 1],
      }),
      /Insufficient/,
    );
    await assert.rejects(
      operate(pool, key, crypto.randomUUID(), {
        action: "adjust",
        kind: 0,
        zone: "RUH",
        version: 0,
        delta: 2,
        reason: "Stale",
      }),
    );
    assert.deepEqual(await stock(), [3, 3, 3, 0]);
  });
  await test("repair requires reinspection and preserves a single decision per revision", async () => {
    const key = await login(pool, "packer", password, "");
    assert.ok(key);
    const serial = "SC-000001";
    const first = {
      action: "service" as const,
      serial,
      zone: "RUH",
      revision: 0,
      from: "inspection" as const,
      to: "repair" as const,
      handler: "Technician",
      note: "Power fault",
    };
    const send = () => operate(pool, key, crypto.randomUUID(), first);
    await assert.rejects(
      operate(pool, key, crypto.randomUUID(), { ...first, handler: "" }),
    );
    const race = await Promise.allSettled([send(), send()]);
    assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
    await assert.rejects(record(pool, key, [serial], "F", "RUH", "issue"));
    const receive = {
      ...first,
      revision: 1,
      from: "repair" as const,
      to: "inspection" as const,
      note: "Fixed",
    };
    await assert.rejects(
      operate(pool, key, crypto.randomUUID(), { ...receive, to: "ready" }),
    );
    const id = crypto.randomUUID();
    await operate(pool, key, id, receive);
    await assert.rejects(send(), /Stale/);
    const pass = {
      ...first,
      revision: 2,
      to: "ready" as const,
      note: "Passed",
      handler: "",
    };
    await assert.rejects(operate(pool, key, id, pass), { code: "23505" });
    await operate(pool, key, crypto.randomUUID(), pass);
    assert.deepEqual(
      (
        await pool.query(
          "select condition,zone,service_revision from asset where serial=$1",
          [serial],
        )
      ).rows,
      [{ condition: "ready", zone: "RUH", service_revision: 3 }],
    );
    assert.equal(
      (
        await pool.query(
          "select * from operation where payload->>'action'='service'",
        )
      ).rowCount,
      3,
    );
  });
  await test("manager scopes, revokes and expires accounts", async () => {
    const m = new Secret({ size: 20 });
    process.env.WMS_TOTP_lead = m.base32;
    await provision(pool, "lead", "lead@example.org", password, "manager");
    const k = await login(
      pool,
      "lead",
      password,
      new TOTP({ secret: m }).generate(),
    );
    assert.ok(k);
    const rows = await accounts(pool, k, {
      action: "create",
      username: "local",
      email: "local@example.org",
      role: "storekeeper",
      password,
      zone: "JED",
      tasks: ["count", "return"],
      until: null,
    });
    assert.ok(rows.every((r) => !("password_hash" in r)));
    const t = await login(pool, "local", password, "");
    assert.ok(t);
    await assert.rejects(accounts(pool, t), /Unauthorized/);
    await assert.rejects(
      record(pool, t, ["SC-000002"], "F", "RUH", "return"),
      /Unauthorized/,
    );
    await assert.rejects(
      record(pool, t, ["SC-000002"], "F", "JED", "return"),
      /Unauthorized/,
    );
    await assert.rejects(
      operate(pool, t, crypto.randomUUID(), {
        action: "adjust",
        zone: "JED",
        kind: 0,
        version: 0,
        delta: 1,
        reason: "test",
      }),
      /Unauthorized/,
    );
    await operate(pool, t, crypto.randomUUID(), {
      action: "count",
      zone: "JED",
      sku: "RAD",
      seen: [],
    });
    const revoke = { action: "revoke", username: "local", revision: 1 };
    await accounts(pool, k, revoke);
    assert.equal(await operator(pool, t), undefined);
    await assert.rejects(accounts(pool, k, revoke), /Conflict/);
    const fresh = await login(pool, "local", password, "");
    assert.ok(fresh);
    await pool.query(
      "update operator_account set valid_until=now() where username='local'",
    );
    assert.equal(await operator(pool, fresh), undefined);
    assert.equal(await login(pool, "local", password, ""), null);
  });
  await test("location, reservation contention, transfer and conserved stock", async () => {
    await provision(
      pool,
      "runner",
      "runner@example.org",
      password,
      "storekeeper",
    );
    const k = await login(pool, "runner", password, "");
    assert.ok(k);
    const serial = "SC-000297";
    const base = { zone: "RUH", serial, revision: 0, value: "A/03" };
    const run = (input: Parameters<typeof operate>[3]) =>
      operate(pool, k, crypto.randomUUID(), input);
    await run({ ...base, action: "locate" });
    const hold = () =>
      run({
        ...base,
        action: "reserve",
        value: "F",
        revision: 1,
        until: new Date(Date.now() + 600000).toISOString(),
      });
    assert.equal(
      (await Promise.allSettled([hold(), hold()])).filter(
        (x) => x.status === "fulfilled",
      ).length,
      1,
    );
    await assert.rejects(
      record(pool, k, [serial], "A", "RUH", "issue"),
      /Reserved/,
    );
    await assert.rejects(
      run({ ...base, action: "transfer", value: "JED", revision: 2 }),
    );
    await run({ ...base, action: "release", value: "F", revision: 2 });
    await run({ ...base, action: "transfer", value: "JED", revision: 3 });
    await assert.rejects(
      run({ ...base, action: "transfer", value: "JED", revision: 3 }),
    );
    assert.deepEqual(
      (
        await pool.query(
          "select zone,held_for,bin_path from asset where serial=$1",
          [serial],
        )
      ).rows,
      [{ zone: "JED", held_for: null, bin_path: null }],
    );
  });
  await test("receipts cap concurrent accessory returns and require an independent count reviewer", async () => {
    const k = await login(pool, "runner", password, "");
    assert.ok(k);
    const reference = (
      await pool.query(
        "select dispatch_id from movement where serial='SC-000141' and action='issue' and dispatch_id is not null order by id limit 1",
      )
    ).rows[0].dispatch_id;
    const receive = (qty: number, previous: number) =>
      operate(pool, k, crypto.randomUUID(), {
        action: "receive",
        reference,
        zone: "RUH",
        kind: 0,
        qty,
        previous,
      });
    await assert.rejects(receive(3, 0));
    assert.equal(
      (await Promise.allSettled([receive(1, 0), receive(1, 0)])).filter(
        (r) => r.status === "fulfilled",
      ).length,
      1,
    );
    await receive(1, 1);
    await assert.rejects(receive(1, 2));
    const id = crypto.randomUUID();
    await operate(pool, k, id, {
      action: "count",
      zone: "RUH",
      sku: "RAD",
      seen: [],
    });
    const review = (token: string) =>
      operate(pool, token, crypto.randomUUID(), {
        action: "review",
        reference: id,
        zone: "RUH",
        approved: false,
        reason: "Recount",
      });
    await assert.rejects(review(k));
    const m = new Secret({ size: 20 });
    process.env.WMS_TOTP_review = m.base32;
    await provision(pool, "review", "review@example.org", password, "owner");
    const r = await login(
      pool,
      "review",
      password,
      new TOTP({ secret: m }).generate(),
    );
    assert.ok(r);
    await review(r);
    await assert.rejects(review(r));
  });
  await test("privileged recovery requires password and burns a code once", async () => {
    const code = randomBytes(16).toString("hex");
    process.env.WMS_RECOVERY_SHA256_boss = createHash("sha256")
      .update(code)
      .digest("hex");
    assert.equal(await login(pool, "boss", password + "x", code), null);
    const tokens = await Promise.all([
      login(pool, "boss", password, code),
      login(pool, "boss", password, code),
    ]);
    assert.equal(tokens.filter(Boolean).length, 1);
    assert.equal(await login(pool, "boss", password, code), null);
    delete process.env.WMS_RECOVERY_SHA256_boss;
  });
} finally {
  await pool.end();
  await admin.query("drop schema " + schema + " cascade");
  await admin.end();
}
