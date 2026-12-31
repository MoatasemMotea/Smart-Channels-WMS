import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import next from "next";
import { connect, provision } from "../../lib/access.ts";

assert.match(
  process.env.WMS_DATABASE_URL ?? "",
  /^postgresql:\/\/[\w-]+@localhost\/postgres\?host=\/tmp\/wms-check\.[a-zA-Z0-9]{8}$/,
);
const db = connect();
try {
  if (process.argv[2] === "restored") {
    const { rows } = await db.query(`select
      (select count(*)::int from asset) as assets,
      (select count(*)::int from movement) as movements,
      (select count(*)::int from login_session) as sessions,
      a.condition, a.zone, u.username from movement m
      join dispatch d on m.dispatch_id=d.id
      join operator_account u on d.operator_id=u.id
      join asset a on a.serial=m.serial
      where m.serial='SC-000001' and m.action='return'`);
    assert.deepEqual(rows, [
      {
        assets: 350,
        movements: 141,
        sessions: 0,
        condition: "inspection",
        zone: "RUH",
        username: "tester",
      },
    ]);
    console.log("Cold restore verified with attributed return");
  } else {
    await smoke();
  }
} finally {
  await db.end();
}

async function smoke() {
  const password = randomUUID();
  await provision(db, "tester", "tester@example.org", password, "storekeeper");
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  process.env.WMS_ORIGIN = origin;
  const app = next({
    dev: false,
    hostname: "127.0.0.1",
    port: server.address().port,
  });
  try {
    await app.prepare();
    server.on("request", app.getRequestHandler());
    let cookie = "";
    const request = async (
      path,
      status,
      method = "GET",
      body,
      source = origin,
    ) => {
      const res = await fetch(origin + path, {
        method,
        headers: { cookie, origin: source, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      assert.equal(res.status, status, path);
      return res;
    };
    await request("/", 200);
    await request("/api/stock", 401);
    const login = await request("/api/session", 204, "POST", {
      identifier: "tester",
      password,
      otp: "",
    });
    cookie = login.headers.get("set-cookie").split(";")[0];
    await request("/api/accounts", 403);
    await request("/api/accounts", 403, "POST", {
      action: "disable",
      username: "tester",
    });
    const batch = {
      items: ["SC-000001"],
      zone: "RUH",
      project: "F",
      action: "return",
    };
    await request("/api/stock", 403, "POST", batch, "https://example.invalid");
    const result = await (
      await request("/api/stock", 200, "POST", batch)
    ).json();
    assert.equal(
      result.assets.find((a) => a.serial === batch.items[0]).condition,
      "inspection",
    );
    await request("/api/stock", 409, "POST", batch);
    await request("/api/session", 204, "DELETE");
    await request("/api/stock", 401);
    await provision(
      db,
      "limited",
      "limited@example.org",
      password,
      "storekeeper",
    );
    await db.query(
      "update operator_account set scope_zone='JED',tasks=array['count'] where username='limited'",
    );
    const limited = await request("/api/session", 204, "POST", {
      identifier: "limited",
      password,
      otp: "",
    });
    cookie = limited.headers.get("set-cookie").split(";")[0];
    const scope = await (await request("/api/stock", 200)).json();
    assert.ok(
      scope.assets.length && scope.assets.every((a) => a.zone === "JED"),
    );
    assert.ok(scope.moves.every((m) => m.zone === "JED"));
    assert.equal(scope.balances.length, 4);
    await request("/api/stock", 403, "POST", batch);
    await request("/api/session", 204, "DELETE");
    console.log("HTTP login, origin check, return, replay and logout verified");
  } finally {
    server.close();
    await app.close();
  }
}
