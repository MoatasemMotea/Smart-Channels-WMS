import { Pool } from "pg";
import { hash, verify } from "@node-rs/argon2";
import { TOTP, Secret } from "otpauth";
import { randomBytes, createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
export function connect() {
  const url = process.env.WMS_DATABASE_URL;
  if (!url) throw Error("WMS_DATABASE_URL missing");
  return new Pool({
    connectionString: url,
    max: 6,
    connectionTimeoutMillis: 5000,
  });
}
export async function initializeTraining(pool: Pool) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    for (const script of ["schema", "demo", "accounts", "packing"])
      await c.query(await readFile("db/" + script + ".sql", "utf8"));
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
function authenticator(username: string) {
  const s = process.env["WMS_TOTP_" + username];
  if (!s || !/^[A-Z2-7]{32}$/.test(s)) return null;
  return new TOTP({
    secret: Secret.fromBase32(s),
    period: 30,
    digits: 6,
    algorithm: "SHA1",
  });
}
export async function provision(
  pool: Pool,
  username: string,
  email: string,
  password: string,
  role: string,
) {
  if (
    password.length < 15 ||
    password.length > 256 ||
    !/^\S+@\S+\.\S+$/.test(email)
  )
    throw Error("Invalid password length or email");
  if (role !== "storekeeper" && !authenticator(username))
    throw Error("Configure the private authenticator secret first");
  const encoded = await hash(password, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  await pool.query(
    "insert into operator_account(username,email,password_hash,role) values($1,lower($2),$3,$4)",
    [username, email, encoded, role],
  );
}
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function login(
  pool: Pool,
  identifier: string,
  password: string,
  otp: string,
) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const {
      rows: [user],
    } = await c.query(
      "select *,retry_after>now() as blocked from operator_account where enabled and (username=$1 or email=$1) for update",
      [identifier.trim().toLowerCase()],
    );
    if (!user || user.blocked) {
      await c.query("rollback");
      return null;
    }
    const admin = user.role !== "storekeeper";
    const now = Date.now();
    const offset =
      admin && /^\d{6}$/.test(otp)
        ? authenticator(user.username)?.validate({
            token: otp,
            timestamp: now,
            window: 1,
          })
        : null;
    const step = offset == null ? -1 : Math.floor(now / 30000) + offset;
    if (
      !(await verify(user.password_hash, password)) ||
      (admin && step <= Number(user.last_step))
    ) {
      await c.query(
        "update operator_account set failures=case when failures>=4 then 0 else failures+1 end,retry_after=case when failures>=4 then now()+interval '10 minutes' end where id=$1",
        [user.id],
      );
      await c.query("commit");
      return null;
    }
    await c.query(
      "update operator_account set failures=0,retry_after=null,last_step=$1 where id=$2",
      [step, user.id],
    );
    const token = randomBytes(32).toString("hex");
    await c.query("delete from login_session where expires<=now()");
    await c.query(
      "insert into login_session(digest,operator_id) values($1,$2)",
      [digest(token), user.id],
    );
    await c.query("commit");
    return token;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
export async function logout(pool: Pool, token: string) {
  await pool.query("delete from login_session where digest=$1", [
    digest(token),
  ]);
}
export async function operator(pool: Pool, token: string) {
  const result = await pool.query<{
    id: number;
    username: string;
    role: string;
  }>(
    "select id,username,role from operator_account join login_session on operator_id=id where digest=$1 and enabled and expires>now()",
    [digest(token)],
  );
  return result.rows[0];
}
export async function record(
  pool: Pool,
  token: string,
  items: string[],
  project: string,
  zone: string,
  action: string,
  details?: { recipient: string; packing: number[] },
) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const id = randomUUID();
    const result = await c.query(
      "insert into dispatch(id,operator_id) select $1,operator_id from login_session join operator_account on operator_id=id where digest=$2 and enabled and expires>now() for share",
      [id, digest(token)],
    );
    if (result.rowCount !== 1) throw Error("Unauthorized");
    if (details) {
      if (
        action !== "issue" ||
        !details.recipient.trim() ||
        details.recipient.length > 120 ||
        details.packing.length !== 4 ||
        details.packing.some(
          (n) => !Number.isSafeInteger(n) || n < 0 || n > 10000,
        )
      )
        throw Error("Invalid manifest");
      const skus = await c.query(
        "select distinct sku from asset where serial=any($1::text[])",
        [items],
      );
      if (
        skus.rowCount !== 1 ||
        (skus.rows[0].sku !== "RAD" && details.packing.some(Boolean))
      )
        throw Error("Invalid accessory type");
      await c.query("update dispatch set recipient=$2,packing=$3 where id=$1", [
        id,
        details.recipient.trim(),
        JSON.stringify(details.packing),
      ]);
    }
    await c.query("select set_config('wms.dispatch_id',$1,true)", [id]);
    await c.query("select move_batch($1::text[],$2,$3,$4)", [
      items,
      project,
      zone,
      action,
    ]);
    await c.query("commit");
    return id;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
