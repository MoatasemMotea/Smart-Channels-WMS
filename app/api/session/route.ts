import { cookies } from "next/headers";
import { login, logout } from "../../../lib/access";
import { database, token, trusted } from "../../../lib/server";
export async function POST(req: Request) {
  if (!trusted(req)) return new Response(null, { status: 403 });
  const data = await req.json().catch(() => null);
  if (
    ![data?.identifier, data?.password, data?.otp].every(
      (x) => typeof x === "string" && x.length <= 256,
    )
  )
    return new Response(null, { status: 400 });
  const key = await login(database(), data.identifier, data.password, data.otp);
  if (!key) return new Response(null, { status: 401 });
  const jar = await cookies();
  jar.set("sc_session", key, {
    path: "/",
    httpOnly: true,
    secure: process.env.WMS_ORIGIN?.startsWith("https://") ?? false,
    sameSite: "strict",
    maxAge: 28800,
  });
  return new Response(null, { status: 204 });
}
export async function DELETE(req: Request) {
  if (!trusted(req)) return new Response(null, { status: 403 });
  await logout(database(), await token());
  (await cookies()).delete("sc_session");
  return new Response(null, { status: 204 });
}
