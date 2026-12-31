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
  } = await db.query(
    `
 select (select coalesce(json_agg(x order by recorded_at desc),'[]') from
 (select o.id,o.recorded_at,u.username,o.payload from operation o join operator_account u on o.actor=u.id
 where ($1::text is null or o.payload->>'zone'=$1) and payload->>'action' in ('receive','review','transfer','reserve','release','locate') order by o.recorded_at desc limit 100) x) activity,
 (select coalesce(json_agg(r),'[]') from (select payload->>'reference' ref,(payload->>'kind')::int kind,sum((payload->>'qty')::int)::int qty from operation where payload->>'action'='receive' and ($1::text is null or payload->>'zone'=$1) group by 1,2) r) received,
 (select json_agg(b) from accessory b where $1::text is null or b.zone=$1) balances,
 (select json_agg(e order by recorded_at desc) from (select o.id,o.recorded_at,u.username,o.payload,(select d.payload->'approved' from operation d where d.payload->>'action'='review' and d.payload->>'reference'=o.id::text) decision from operation o join operator_account u on u.id=o.actor where ($1::text is null or payload->>'zone'=$1) and payload->>'action' in ('adjust','count') order by recorded_at desc limit 100) e) events,
 (select coalesce(json_agg(e order by recorded_at desc),'[]') from
 (select o.id,o.recorded_at,u.username,o.payload from operation o join operator_account u on u.id=o.actor where ($1::text is null or payload->>'zone'=$1) and payload->>'action'='service') e) services,
 (select coalesce(json_agg(a order by serial),'[]') from asset a where $1::text is null or a.zone=$1 or (a.project is not null and (select zone from movement where serial=a.serial order by id desc limit 1)=$1)) assets,
 (select coalesce(json_agg(m order by id),'[]') from (select h.*,to_jsonb(d)->>'recipient' as recipient,to_jsonb(d)->'packing' as packing from movement h left join dispatch d on h.dispatch_id=d.id where $1::text is null or h.zone=$1) m) moves,
 (select json_agg(p order by sku) from product p) products,
 (select json_agg(p order by id) from project p) projects`,
    [user.scope_zone],
  );
  if (!(await operator(db, session)))
    return new Response(null, { status: 401 });
  return Response.json(
    { ...data, user },
    { headers: { "Cache-Control": "private,no-store" } },
  );
}
export async function POST(request: Request) {
  if (!trusted(request)) return new Response(null, { status: 403 });
  const session = await token();
  const user = session && (await operator(database(), session));
  if (!user) return new Response(null, { status: 401 });
  const data = await request.json().catch(() => null);
  if (
    (user.tasks && !user.tasks.includes(data?.action)) ||
    (user.scope_zone &&
      (data?.zone !== user.scope_zone || data?.action === "catalog"))
  )
    return new Response(null, { status: 403 });
  if (
    [
      "catalog",
      "receive",
      "review",
      "adjust",
      "count",
      "service",
      "reserve",
      "release",
      "transfer",
      "locate",
    ].includes(data?.action)
  ) {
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
      status:
        e instanceof Error && e.message === "Unauthorized"
          ? 403
          : (e as { code?: string }).code === "P0001"
            ? 409
            : 500,
    });
  }
  return GET();
}
