import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemo, snapshot } from "../lib/demo.ts";
const db = await createDemo();
const move = (items: string[], action = "return", project = "F") =>
  db.query("select move_batch($1::text[],$2,'RUH',$3)", [
    items,
    project,
    action,
  ]);
const a = "SC-000001",
  b = "SC-000002";
await test("initial distribution balances", async () => {
  const { assets } = await snapshot(db);
  const r = assets.filter((x) => x.sku === "RAD");
  assert.deepEqual(
    [
      r.length,
      r.filter((x) => x.project).length,
      r.filter((x) => x.zone && x.condition === "ready").length,
    ],
    [250, 140, 100],
  );
});
await test("duplicate, wrong project and unknown serial roll back entire batch", async () => {
  for (const op of [
    () => move([a, a]),
    () => move([a, b], "return", "A"),
    () => move([a, "SC-888888"]),
  ])
    await assert.rejects(op);
  assert.equal((await snapshot(db)).moves.length, 140);
});
await test("partial return enters inspection and cannot be reissued", async () => {
  await move([a]);
  await assert.rejects(() => move([a], "issue"));
  assert.equal((await snapshot(db)).assets[0].condition, "inspection");
});
await test("overlapping submissions produce one movement", async () => {
  const results = await Promise.allSettled([move([b]), move([b])]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await snapshot(db)).moves.length, 142);
});
await test("full remaining return clears project balance", async () => {
  await move(
    (await snapshot(db)).assets
      .filter((x) => x.project === "F")
      .map((x) => x.serial),
  );
  assert.equal(
    (await snapshot(db)).assets.filter((x) => x.project === "F").length,
    0,
  );
});
await db.close();
