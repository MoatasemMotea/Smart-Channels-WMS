import { operator, record, operate } from "../../../lib/access";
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
 select (select json_agg(b) from accessory b) balances,
 (select json_agg(e order by recorded_at desc) from (select o.id,o.recorded_at,u.username,o.payload from operation o join operator_account u on u.id=o.actor where payload->>'action' in ('adjust','count') order by recorded_at desc limit 100) e) events,
 (select coalesce(json_agg(e order by recorded_at desc),'[]') from
 (select o.id,o.recorded_at,u.username,o.payload from operation o join operator_account u on u.id=o.actor where payload->>'action'='service') e) services,
 (select json_agg(a order by serial) from asset a) assets,
 (select json_agg(m order by id) from (select h.*,to_jsonb(d)->>'recipient' as recipient,to_jsonb(d)->'packing' as packing from movement h left join dispatch d on h.dispatch_id=d.id) m) moves,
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
  if (["catalog", "adjust", "count", "service"].includes(data?.action)) {
    try {
      await operate(database(), session, data.id, data);
    } catch (e) {
      console.error("Operation rejected", (e as { code?: string }).code);
      return new Response(null, { status: 409 });
    }
    return GET();
  }
  if (
    !Array.isArray(data?.items) ||
    (data.action === "issue" &&
      (typeof data.details?.recipient !== "string" ||
        !data.details.recipient.trim() ||
        data.details.recipient.length > 120 ||
        !Array.isArray(data.details.packing) ||
        data.details.packing.length !== 4 ||
        data.details.packing.some(
          (n: number) => !Number.isSafeInteger(n) || n < 0 || n > 10000,
        ))) ||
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
      data.action === "issue" ? data.details : undefined,
    );
  } catch (e) {
    return new Response(null, {
      status: (e as { code?: string }).code === "P0001" ? 409 : 500,
    });
  }
  return GET();
}
