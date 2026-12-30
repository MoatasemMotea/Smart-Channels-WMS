import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { TOTP, Secret } from "otpauth";
import {
  connect,
  initializeTraining,
  provision,
  login,
  logout,
  operator,
  record,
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
} finally {
  await pool.end();
  await admin.query("drop schema " + schema + " cascade");
  await admin.end();
}
