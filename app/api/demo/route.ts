import { createDemo, snapshot } from "../../../lib/demo";
export const dynamic = "force-dynamic";
const state = globalThis as typeof globalThis & {
  wms?: ReturnType<typeof createDemo>;
};
const database = () => (state.wms ??= createDemo());
export async function GET() {
  return Response.json(await snapshot(await database()), {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const data = await request.json().catch(() => null);
  if (
    !Array.isArray(data?.items) ||
    data.items.length > 350 ||
    !data.items.length ||
    !data.items.every(
      (i: unknown) => typeof i === "string" && /^SC-\d{6}$/.test(i),
    ) ||
    !["RUH", "JED"].includes(data.zone) ||
    !["F", "A", "S"].includes(data.project) ||
    !["issue", "return"].includes(data.action)
  )
    return new Response(null, { status: 400 });
  const db = await database();
  try {
    await db.query("select move_batch($1::text[],$2,$3,$4)", [
      data.items,
      data.project,
      data.zone,
      data.action,
    ]);
  } catch {
    return new Response(null, { status: 409 });
  }
  return GET();
}
