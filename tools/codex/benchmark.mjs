// Run only in the private disposable runner. Never insert into application tables.
import { connect } from "../../lib/access.ts";
import assert from "node:assert/strict";
const db = connect();
const client = await db.connect();
try {
  await client.query("begin");
  await client.query(
    "create temporary table lookup_fixture (like asset including defaults including indexes) on commit drop",
  );
  for (const size of [100000, 500000]) {
    await client.query(
      "insert into lookup_fixture(serial,sku,zone,imei,condition) select 'SC-'||lpad(n::text,6,'0'),'RAD','RUH',(350000000000000+n)::text,'ready' from generate_series($1::int,$2::int)n",
      [size === 100000 ? 1 : 100001, size],
    );
    await client.query("analyze lookup_fixture");
    for (const suffix of [false, true]) {
      const times = [];
      for (let i = 0; i < 210; i++) {
        const n = 1 + ((i * 7919) % size);
        const start = performance.now();
        const result = await client.query(
          suffix
            ? "select serial from lookup_fixture where right(imei,5)=$1 order by serial limit 20"
            : "select serial from lookup_fixture where serial=$1",
          [
            suffix
              ? String(n).padStart(5, "0").slice(-5)
              : "SC-" + String(n).padStart(6, "0"),
          ],
        );
        if (i >= 10) times.push(performance.now() - start);
        assert.equal(result.rowCount, suffix ? size / 100000 : 1);
      }
      times.sort((a, b) => a - b);
      console.log(
        size,
        suffix ? "imei suffix" : "serial",
        "p95 ms",
        times[189].toFixed(3),
      );
    }
  }
} finally {
  await client.query("rollback");
  client.release();
  await db.end();
}
