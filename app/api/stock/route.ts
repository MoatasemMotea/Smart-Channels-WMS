import { operator, record } from "../../../lib/access";
import { database, token, trusted } from "../../../lib/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const session = await token();
  if (!session) return new Response(null, { status: 401 });
  const db = database();
  const user = await operator(db, session);
  if (!user) return new Response(null, { status: 401 });
  const {
    rows: [data],
  } = await db.query(`
 select (select json_agg(a order by serial) from asset a) assets,
 (select json_agg(m order by id) from movement m) moves,
 (select json_agg(p order by sku) from product p) products,
 (select json_agg(p order by id) from project p) projects`);
  return Response.json(
    { ...data, user },
    { headers: { "Cache-Control": "private,no-store" } },
  );
}
export async function POST(request: Request) {
  if (!trusted(request)) return new Response(null, { status: 403 });
  const session = await token();
  if (!session || !(await operator(database(), session)))
    return new Response(null, { status: 401 });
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

  try {
    await record(
      database(),
      session,
      data.items,
      data.project,
      data.zone,
      data.action,
    );
  } catch (e) {
    return new Response(null, {
      status: (e as { code?: string }).code === "P0001" ? 409 : 500,
    });
  }
  return GET();
}
