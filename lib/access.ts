import { Pool, type PoolClient } from "pg";
import { hash, verify } from "@node-rs/argon2";
import { TOTP, Secret } from "otpauth";
import {
  randomBytes,
  createHash,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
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
    for (const script of [
      "schema",
      "demo",
      "accounts",
      "packing",
      "operations",
    ])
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
  pool: Pool | PoolClient,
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
      "select *,retry_after>now() as blocked from operator_account where enabled and (valid_until is null or valid_until>clock_timestamp()) and (username=$1 or email=$1) for update",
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
    const passwordValid = await verify(user.password_hash, password);
    let recovered = false;
    if (admin && passwordValid && /^[a-f0-9]{32}$/.test(otp)) {
      const expected = process.env["WMS_RECOVERY_SHA256_" + user.username];
      const fingerprint = digest(otp);
      if (
        expected &&
        /^[a-f0-9]{64}$/.test(expected) &&
        timingSafeEqual(Buffer.from(expected), Buffer.from(fingerprint))
      ) {
        const consumed = await c.query(
          "insert into used_recovery(operator_id,digest) values($1,$2) on conflict do nothing",
          [user.id, fingerprint],
        );
        recovered = consumed.rowCount === 1;
      }
    }
    if (
      !passwordValid ||
      (admin && !recovered && step <= Number(user.last_step))
    ) {
      await c.query(
        "update operator_account set failures=case when failures>=4 then 0 else failures+1 end,retry_after=case when failures>=4 then now()+interval '10 minutes' end where id=$1",
        [user.id],
      );
      await c.query("commit");
      return null;
    }
    if (recovered) {
      await c.query("delete from login_session where operator_id=$1", [
        user.id,
      ]);
      await c.query(
        "insert into operation(id,actor,payload) values($1,$2,$3)",
        [randomUUID(), user.id, JSON.stringify({ action: "mfa-recovery" })],
      );
    }
    await c.query(
      "update operator_account set failures=0,retry_after=null,last_step=$1 where id=$2",
      [recovered ? user.last_step : step, user.id],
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
    scope_zone: string | null;
    tasks: string[] | null;
  }>(
    "select id,username,role,scope_zone,tasks from operator_account join login_session on operator_id=id where digest=$1 and enabled and expires>clock_timestamp() and (valid_until is null or valid_until>clock_timestamp())",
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
      "insert into dispatch(id,operator_id) select $1,operator_id from login_session join operator_account on operator_id=id where digest=$2 and enabled and expires>clock_timestamp() and (valid_until is null or valid_until>clock_timestamp()) and (scope_zone is null or scope_zone=$3) and (tasks is null or $4=any(tasks)) for share returning operator_id",
      [id, digest(token), zone, action],
    );
    if (result.rowCount !== 1) throw Error("Unauthorized");
    if (action === "return") {
      await c.query(
        "select serial from asset where serial=any($1) order by serial for update",
        [items],
      );
      const denied = await c.query(
        "select 1 from operator_account u cross join unnest($2::text[]) s where u.id=$1 and scope_zone is not null and scope_zone is distinct from (select zone from movement where serial=s order by id desc limit 1)",
        [result.rows[0].operator_id, items],
      );
      if (denied.rowCount) throw Error("Unauthorized");
    }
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
    if (details)
      for (const [kind, n] of details.packing.entries())
        if (n) {
          const r = await c.query(
            "update accessory set qty=qty-$1,version=version+1 where zone=$2 and kind=$3 and qty >= $1",
            [n, zone, kind],
          );
          if (!r.rowCount)
            throw Object.assign(Error("Insufficient accessories"), {
              code: "P0001",
            });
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

type Entry = {
  sku: string;
  ar: string;
  en: string;
  serial: string;
  zone: string;
};
export type Service = {
  action: "service";
  serial: string;
  zone: string;
  revision: number;
  from: "inspection" | "repair";
  to: "ready" | "repair" | "inspection";
  note: string;
  handler: string;
};
export type Operation =
  | {
      action: "receive";
      zone: string;
      reference: string;
      kind: number;
      qty: number;
      previous: number;
    }
  | {
      action: "review";
      zone: string;
      reference: string;
      reason: string;
      approved: boolean;
    }
  | {
      action: "reserve" | "release" | "transfer" | "locate";
      zone: string;
      serial: string;
      revision: number;
      value: string;
      until?: string;
    }
  | Service
  | { action: "catalog"; rows: Entry[] }
  | {
      action: "adjust";
      zone: string;
      kind: number;
      delta: number;
      reason: string;
      version: number;
    }
  | { action: "count"; zone: string; sku: string; seen: string[] };

export async function operate(
  pool: Pool,
  key: string,
  id: string,
  input: Operation,
) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const user = await c.query(
      "select operator_id,scope_zone,tasks from login_session join operator_account on operator_id=id where digest=$1 and enabled and expires>clock_timestamp() and (valid_until is null or valid_until>clock_timestamp()) for share",
      [digest(key)],
    );
    if (!user.rowCount) throw Error("Unauthorized");
    const { scope_zone, tasks } = user.rows[0];
    if (
      (tasks && !tasks.includes(input.action)) ||
      (scope_zone && (input.action === "catalog" || input.zone !== scope_zone))
    )
      throw Error("Unauthorized");
    let payload: object;
    const valid = (v: unknown, max = 120) =>
      typeof v === "string" && v.trim().length > 0 && v.length <= max;
    if (input.action === "receive") {
      const { zone, kind, qty, reference, previous } = input;
      if (
        typeof reference !== "string" ||
        typeof zone !== "string" ||
        !Number.isInteger(kind) ||
        kind < 0 ||
        kind > 3 ||
        !Number.isSafeInteger(qty) ||
        qty <= 0
      )
        throw Error("Invalid return");
      const issue = (
        await c.query(
          "select packing from dispatch d where id=$1 and exists(select 1 from movement m where m.dispatch_id=d.id and m.action='issue' and m.zone=$2) for update",
          [reference, zone],
        )
      ).rows[0];
      const total = (
        await c.query(
          "select coalesce(sum((payload->>'qty')::integer),0)::int n from operation where payload->>'action'='receive' and payload->>'reference'=$1 and payload->>'kind'=$2",
          [reference, String(kind)],
        )
      ).rows[0].n;
      if (
        !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(reference) ||
        !issue?.packing?.[kind] ||
        total !== previous ||
        total + qty > issue.packing[kind]
      )
        throw Error("Unexpected return");
      await c.query(
        "update accessory set qty=qty+$3,version=version+1 where zone=$1 and kind=$2",
        [zone, kind, qty],
      );
      payload = { action: input.action, zone, kind, qty, reference };
    } else if (input.action === "review") {
      const { zone, reference, reason, approved } = input;
      if (
        !valid(reason, 300) ||
        typeof approved !== "boolean" ||
        typeof reference !== "string"
      )
        throw Error("Invalid decision");
      const count = await c.query(
        "select id from operation where id=$1 and actor<>$2 and payload->>'action'='count' and payload->>'zone'=$3 and exists(select 1 from operator_account where id=$2 and role in ('owner','manager'))",
        [reference, user.rows[0].operator_id, zone],
      );
      if (!count.rowCount) throw Error("Unauthorized");
      payload = {
        action: input.action,
        zone,
        reference: count.rows[0].id,
        reason,
        approved,
      };
    } else if ("revision" in input && input.action !== "service") {
      const { action, serial, revision, zone, value } = input;
      if (
        !Number.isInteger(revision) ||
        !valid(serial, 32) ||
        !valid(zone, 16) ||
        !valid(value, 96)
      )
        throw Error("Invalid stock request");
      const a = (
        await c.query(
          "select *,held_until>clock_timestamp() active from asset where zone=$1 and serial=$2 and stock_revision=$3 for update",
          [zone, serial, revision],
        )
      ).rows[0];
      if (!a) throw Error("Stale device");
      if (action === "locate") {
        await c.query("update asset set bin_path=$2 where serial=$1", [
          serial,
          value.trim(),
        ]);
      } else if (
        action === "transfer" &&
        !scope_zone &&
        !a.active &&
        a.condition === "ready" &&
        zone !== value &&
        ["RUH", "JED"].includes(value)
      ) {
        await c.query("update asset set zone=$2 where serial=$1", [
          serial,
          value,
        ]);
      } else if (
        action === "reserve" &&
        !a.active &&
        a.condition === "ready" &&
        typeof input.until === "string" &&
        Date.parse(input.until) > Date.now()
      ) {
        await c.query(
          "update asset set held_for=$2,held_until=$3 where serial=$1",
          [serial, value, input.until],
        );
      } else if (action === "release" && a.active && a.held_for === value) {
        await c.query(
          "update asset set held_for=null,held_until=null where serial=$1",
          [serial],
        );
      } else throw Error("Ineligible");
      payload = {
        action,
        serial,
        zone,
        value,
        revision,
        until: action === "reserve" ? input.until : undefined,
      };
    } else if (input.action === "catalog") {
      const { rows } = input;
      if (!Array.isArray(rows) || !rows.length || rows.length > 500)
        throw Error("Invalid batch");
      for (const { sku, en, ar, serial, zone } of rows) {
        if (
          typeof zone !== "string" ||
          (!serial && zone !== "") ||
          !valid(sku, 32) ||
          !/^[A-Z0-9_-]+$/.test(sku) ||
          !valid(ar) ||
          !valid(en) ||
          typeof serial !== "string"
        )
          throw Error("Invalid product");
        const created = await c.query(
          "insert into product(sku,en,ar) values($1,$2,$3) on conflict do nothing",
          [sku, en, ar],
        );
        if (
          !created.rowCount &&
          (!serial ||
            !(
              await c.query(
                "select 1 from product where sku=$1 and en=$2 and ar=$3",
                [sku, en, ar],
              )
            ).rowCount)
        )
          throw Error("Conflicting product");
        if (serial) {
          if (!/^SC-\d{6}$/.test(serial) || !["RUH", "JED"].includes(zone))
            throw Error("Invalid device");
          await c.query(
            "insert into asset(serial,sku,zone,condition) values($1,$2,$3,'ready')",
            [serial, sku, zone],
          );
        }
      }
      payload = { action: input.action, rows };
    } else if (input.action === "adjust") {
      const { zone, kind, delta, reason, version } = input;
      if (
        !valid(reason) ||
        !Number.isInteger(kind) ||
        !Number.isInteger(version) ||
        !Number.isInteger(delta) ||
        !delta ||
        Math.abs(delta) > 1000000
      )
        throw Error("Invalid adjustment");
      const r = await c.query(
        "update accessory set qty=qty+$1,version=version+1 where zone=$2 and kind=$3 and version=$4 returning qty",
        [delta, zone, kind, version],
      );
      if (!r.rowCount) throw Error("Stale balance");
      payload = {
        action: input.action,
        zone,
        kind,
        delta,
        reason,
        balance: r.rows[0].qty,
      };
    } else if (input.action === "service") {
      const { serial, zone, revision, from, to, note, handler } = input;
      const allowed =
        from === "inspection"
          ? to === "ready" || to === "repair"
          : from === "repair" && to === "inspection";
      if (
        !allowed ||
        !valid(serial, 32) ||
        !valid(zone, 16) ||
        !Number.isSafeInteger(revision) ||
        !valid(note, 500) ||
        typeof handler !== "string" ||
        handler.length > 120 ||
        (to !== "ready" && !handler.trim())
      )
        throw Error("Invalid service decision");
      const result = await c.query(
        `update asset set condition=$1,service_revision=service_revision+1
 where serial=$2 and zone=$3 and project is null and condition=$4 and service_revision=$5`,
        [to, serial, zone, from, revision],
      );
      if (result.rowCount !== 1) throw Error("Stale service request");
      payload = {
        action: "service",
        serial,
        zone,
        revision,
        from,
        to,
        note: note.trim(),
        handler: handler.trim(),
      };
    } else if (input.action === "count") {
      const { zone, sku, seen } = input;
      if (
        !["RUH", "JED"].includes(zone) ||
        !Array.isArray(seen) ||
        seen.length > 10000 ||
        seen.some((s) => typeof s !== "string" || !/^SC-\d{6}$/.test(s)) ||
        new Set(seen).size !== seen.length ||
        !(await c.query("select 1 from product where sku=$1", [sku])).rowCount
      )
        throw Error("Invalid count");
      const expected = new Set<string>(
        (
          await c.query(
            "select serial from asset where sku=$1 and zone=$2 order by serial for share",
            [sku, zone],
          )
        ).rows.map((x) => x.serial),
      );
      const actual = new Set(seen);
      payload = {
        action: input.action,
        zone,
        sku,
        seen,
        missing: [...expected].filter((s) => !actual.has(s)),
        extra: seen.filter((s) => !expected.has(s)),
      };
    } else throw Error("Unknown operation");
    await c.query("insert into operation(id,actor,payload) values($1,$2,$3)", [
      id,
      user.rows[0].operator_id,
      JSON.stringify(payload),
    ]);
    await c.query("commit");
    return payload;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}

export async function accounts(
  pool: Pool,
  key: string,
  input?: Record<string, unknown>,
) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    if (input) await c.query("select pg_advisory_xact_lock(734829)");
    const actor = (
      await c.query(
        `select id from operator_account join login_session on operator_id=id
   where digest=$1 and enabled and role in ('owner','manager') and expires>clock_timestamp()
   and (valid_until is null or valid_until>clock_timestamp()) for share`,
        [digest(key)],
      )
    ).rows[0];
    if (!actor) throw Error("Unauthorized");
    if (input) {
      const {
        action,
        username,
        email,
        password,
        role,
        revision,
        zone,
        tasks,
        until,
      } = input;
      if (typeof username !== "string" || !/^[a-z0-9_.-]{3,64}$/.test(username))
        throw Error("Account");
      if (action === "create") {
        if (
          typeof email !== "string" ||
          typeof password !== "string" ||
          typeof role !== "string"
        )
          throw Error("Fields");
        await provision(c, username, email, password, role);
      }
      const u = (
        await c.query(
          "select id,role,revision from operator_account where username=$1 for update",
          [username],
        )
      ).rows[0];
      if (
        !u ||
        u.id === actor.id ||
        (action !== "create" && revision !== u.revision)
      )
        throw Error("Conflict");
      if (
        action === "scope" ||
        (action === "create" && u.role === "storekeeper")
      ) {
        if (
          u.role !== "storekeeper" ||
          (zone !== null && !["RUH", "JED"].includes(String(zone))) ||
          (tasks !== null &&
            (!Array.isArray(tasks) ||
              tasks.some(
                (x) =>
                  ![
                    "issue",
                    "return",
                    "adjust",
                    "count",
                    "service",
                    "catalog",
                    "receive",
                    "reserve",
                    "release",
                    "transfer",
                    "locate",
                  ].includes(x),
              ))) ||
          (until !== null &&
            (typeof until !== "string" || !(Date.parse(until) > Date.now())))
        )
          throw Error("Scope");
        await c.query(
          "update operator_account set scope_zone=$2,tasks=$3,valid_until=$4 where id=$1",
          [u.id, zone, tasks, until],
        );
      } else if (action === "reset") {
        if (
          typeof password !== "string" ||
          password.length < 15 ||
          password.length > 256
        )
          throw Error("Password");
        await c.query(
          "update operator_account set password_hash=$2 where id=$1",
          [u.id, await hash(password)],
        );
      } else if (action === "disable" || action === "enable") {
        await c.query("update operator_account set enabled=$2 where id=$1", [
          u.id,
          action === "enable",
        ]);
      } else if (action !== "revoke" && action !== "create")
        throw Error("Action");
      await c.query(
        "update operator_account set revision=revision+1 where id=$1",
        [u.id],
      );
      await c.query("delete from login_session where operator_id=$1", [u.id]);
      await c.query(
        "insert into operation(id,actor,payload) values($1,$2,$3)",
        [
          randomUUID(),
          actor.id,
          JSON.stringify({ action: "account", change: action, target: u.id }),
        ],
      );
    }
    const rows = (
      await c.query(
        "select id,username,email,role,enabled,scope_zone,tasks,valid_until,revision from operator_account order by username",
      )
    ).rows;
    await c.query("commit");
    return rows;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
