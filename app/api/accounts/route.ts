import { accounts } from "../../../lib/access";
import { database, token, trusted } from "../../../lib/server";
async function handle(input?: Record<string, unknown>) {
  try {
    return Response.json(await accounts(database(), await token(), input), {
      headers: { "Cache-Control": "private,no-store" },
    });
  } catch (e) {
    return new Response(null, {
      status: e instanceof Error && e.message === "Unauthorized" ? 403 : 409,
    });
  }
}
export async function GET() {
  return handle();
}
export async function POST(req: Request) {
  if (!trusted(req)) return new Response(null, { status: 403 });
  const data = await req.json().catch(() => null);
  return data && typeof data === "object"
    ? handle(data)
    : new Response(null, { status: 400 });
}
