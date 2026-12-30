import { connect } from "./access";
import { cookies } from "next/headers";
const state = globalThis as typeof globalThis & {
  scpool?: ReturnType<typeof connect>;
};
export function database() {
  return (state.scpool ??= connect());
}
export async function token() {
  return (await cookies()).get("sc_session")?.value ?? "";
}
export function trusted(req: Request) {
  return (
    req.headers.get("origin") ===
      (process.env.WMS_ORIGIN || "http://127.0.0.1:3000") &&
    req.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
