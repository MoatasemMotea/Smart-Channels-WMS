import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
export async function createDemo() {
  const db = new PGlite();
  for (const file of ["schema", "demo"])
    await db.exec(await readFile("db/" + file + ".sql", "utf8"));
  return db;
}
export async function snapshot(db: PGlite) {
  return db.transaction(async (tx) => ({
    assets: (
      await tx.query<{
        serial: string;
        sku: string;
        imei: string | null;
        zone: string | null;
        project: string | null;
        condition: string;
        held_for?: string;
        held_until?: string;
        stock_revision?: number;
        bin_path?: string;
      }>("select * from asset order by serial")
    ).rows,
    moves: (
      await tx.query<{
        serial: string;
        project: string;
        zone: string;
        action: string;
      }>("select serial,project,zone,action from movement order by id")
    ).rows,
    products: (
      await tx.query<{ sku: string; ar: string; en: string }>(
        "select * from product",
      )
    ).rows,
    projects: (
      await tx.query<{ id: string; ar: string; en: string }>(
        "select * from project",
      )
    ).rows,
  }));
}
export type Snapshot = Awaited<ReturnType<typeof snapshot>>;
