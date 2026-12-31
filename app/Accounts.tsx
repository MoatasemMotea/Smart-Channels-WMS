import { useState } from "react";
type Row = {
  username: string;
  role: string;
  enabled: boolean;
  revision: number;
  scope_zone: string | null;
  tasks: string[] | null;
  valid_until: string | null;
};
export default function Accounts({ en, self }: { en: boolean; self: string }) {
  const [rows, set] = useState<Row[]>([]),
    [name, choose] = useState(""),
    [busy, wait] = useState(false),
    [message, msg] = useState("");
  const row = rows.find((x) => x.username === name);
  const t = (a: string, b: string) => (en ? b : a);
  async function run(body?: object) {
    wait(true);
    try {
      const r = await fetch(
        "/api/accounts",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      set(await r.json());
      msg(
        body ? t("تم الحفظ وإبطال الجلسات", "Saved and sessions revoked") : "",
      );
    } catch {
      msg(
        t(
          "تعذر التنفيذ، راجع القيم وحدّث القائمة",
          "Request rejected. Check values and refresh.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section style={{ width: "100%", display: "grid", gap: 10 }}>
      <button type="button" disabled={busy} onClick={() => run()}>
        {t("إدارة المستخدمين", "Manage users")}
      </button>
      {rows.length > 0 && (
        <>
          <select
            aria-label={t("الحساب", "Account")}
            value={name}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">{t("حساب جديد", "New account")}</option>
            {rows
              .filter((x) => x.username !== self)
              .map((u) => (
                <option key={u.username}>{u.username}</option>
              ))}
          </select>
          <form
            key={name + row?.revision + rows.length}
            style={{ display: "grid", gap: 10 }}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                action =
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) || "create";
              const until = String(f.get("until") || "");
              const tasks = f.getAll("task");
              const password = f.get("password");
              void run({
                action,
                username: row?.username || f.get("username"),
                revision: row?.revision,
                email: f.get("email"),
                role: f.get("role"),
                password:
                  action === "reset" || action === "create"
                    ? password
                    : undefined,
                zone: f.get("zone") || null,
                tasks: tasks.length === 11 ? null : tasks,
                until: until ? new Date(until).toISOString() : null,
              });
            }}
          >
            {!row ? (
              <>
                <input
                  required
                  name="username"
                  placeholder={t("اسم المستخدم", "Username")}
                />
                <input
                  required
                  name="email"
                  type="email"
                  placeholder={t("البريد", "Email")}
                />
                <select name="role" aria-label={t("الدور", "Role")}>
                  <option value="storekeeper">
                    {t("أمين مستودع", "Storekeeper")}
                  </option>
                  <option value="manager">{t("مدير", "Manager")} · MFA</option>
                  <option value="owner">{t("مالك", "Owner")} · MFA</option>
                </select>
              </>
            ) : (
              <b>
                {row.username} · {row.role}
              </b>
            )}
            {(!row || row.role === "storekeeper") && (
              <>
                <select
                  name="zone"
                  aria-label={t("المستودع", "Warehouse")}
                  defaultValue={row?.scope_zone || ""}
                >
                  <option value="">
                    {t("كل المستودعات", "All warehouses")}
                  </option>
                  <option>RUH</option>
                  <option>JED</option>
                </select>
                <label>
                  {t("انتهاء الصلاحية", "Expires")}
                  <input
                    name="until"
                    type="datetime-local"
                    defaultValue={
                      row?.valid_until
                        ? new Date(
                            Date.parse(row.valid_until) -
                              new Date(row.valid_until).getTimezoneOffset() *
                                60000,
                          )
                            .toISOString()
                            .slice(0, 16)
                        : ""
                    }
                  />
                </label>
                {[
                  "issue",
                  "return",
                  "adjust",
                  "count",
                  "service",
                  "catalog",
                  "receive",
                  "reserve",
                  "release",
                  "transfer",
                  "locate",
                ].map((v, i) => (
                  <label key={v}>
                    <input
                      name="task"
                      type="checkbox"
                      value={v}
                      defaultChecked={row?.tasks?.includes(v) ?? true}
                    />
                    {t(
                      [
                        "صرف",
                        "إرجاع",
                        "تسوية",
                        "جرد",
                        "صيانة",
                        "الكتالوج العام",
                        "استلام ملحقات",
                        "حجز",
                        "فك الحجز",
                        "تحويل",
                        "تحديد الموقع",
                      ][i],
                      v,
                    )}
                  </label>
                ))}
                {row && (
                  <button disabled={busy} value="scope">
                    {t("حفظ الصلاحيات", "Save permissions")}
                  </button>
                )}
              </>
            )}
            <input
              name="password"
              type="password"
              minLength={15}
              maxLength={256}
              autoComplete="new-password"
              required={!row}
              placeholder={t(
                "كلمة مرور جديدة (١٥ حرفًا)",
                "New password (15+ characters)",
              )}
            />
            <button disabled={busy} value={row ? "reset" : "create"}>
              {row
                ? t("تغيير كلمة المرور", "Reset password")
                : t("إنشاء", "Create")}
            </button>
            {row && (
              <>
                <button disabled={busy} value="revoke">
                  {t("إنهاء الجلسات", "Revoke sessions")}
                </button>
                <button
                  disabled={busy}
                  value={row.enabled ? "disable" : "enable"}
                >
                  {row.enabled ? t("تعطيل", "Disable") : t("تفعيل", "Enable")}
                </button>
              </>
            )}
          </form>
        </>
      )}
      <span role="status">{message}</span>
    </section>
  );
}
