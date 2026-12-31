import { useState } from "react";
import type { Operation } from "../lib/access";
import type { Snapshot } from "../lib/demo";
type Translate = (ar: string, en: string) => string;
type Entry = Extract<Operation, { action: "catalog" }>["rows"][number];
export type Ledger = {
  balances: { zone: string; kind: number; qty: number; version: number }[];
  events:
    | {
        id: string;
        username: string;
        decision?: boolean | null;
        recorded_at: string;
        payload: Extract<Operation, { action: "count" | "adjust" }> & {
          missing: string[];
          extra: string[];
          balance: number;
        };
      }[]
    | null;
};
export function Operations({
  page,
  t,
  labels,
  data,
  sku,
  busy,
  load,
}: {
  page: string;
  t: Translate;
  labels: string[];
  data: Ledger & Pick<Snapshot, "assets" | "products">;
  sku: string;
  busy: boolean;
  load: (body: object) => Promise<boolean | undefined>;
}) {
  const [zone, locate] = useState(data.balances[0]?.zone || "RUH"),
    [kind, select] = useState(0),
    [rows, preview] = useState<Entry[]>([]),
    [error, warn] = useState(false),
    [saved, done] = useState(false);
  const balance = data.balances.find(
    (b) => b.kind === kind && b.zone === zone,
  )!;
  const warehouse = (
    <label>
      {t("المستودع", "Warehouse")}
      <select value={zone} onChange={(e) => locate(e.target.value)}>
        {data.balances.some((b) => b.zone === "RUH") && (
          <option value="RUH">{t("الرياض", "Riyadh")}</option>
        )}
        {data.balances.some((b) => b.zone === "JED") && (
          <option value="JED">{t("جدة", "Jeddah")}</option>
        )}
      </select>
    </label>
  );
  async function save(op: Operation, form?: HTMLFormElement) {
    done(false);
    if (await load({ ...op, id: crypto.randomUUID() })) {
      done(true);
      preview([]);
      form?.reset();
    }
  }
  async function excel(file: File) {
    warn(false);
    preview([]);
    try {
      if (file.size > 1000000) throw Error();
      const { readSheet } = await import("read-excel-file/browser");
      const [header, ...lines] = await readSheet(file);
      if (
        header.join(",") !== "sku,ar,en,serial,zone" ||
        !lines.length ||
        lines.length > 500
      )
        throw Error();
      const known = new Map(data.products.map((p) => [p.sku, p]));
      const used = new Set(data.assets.map((a) => a.serial));
      preview(
        lines.map((line) => {
          const [sku, ar, en, serial = "", zone = ""] = line.map((v) =>
            String(v ?? "").trim(),
          );
          const p = known.get(sku);
          if (
            !/^[A-Z0-9_-]{1,32}$/.test(sku) ||
            !ar ||
            !en ||
            ar.length > 120 ||
            en.length > 120 ||
            (p && (!serial || p.ar !== ar || p.en !== en)) ||
            (!serial && zone) ||
            (serial &&
              (!/^SC-\d{6}$/.test(serial) ||
                used.has(serial) ||
                !["RUH", "JED"].includes(zone)))
          )
            throw Error();
          known.set(sku, { sku, ar, en });
          used.add(serial);
          return { sku, ar, en, serial, zone };
        }),
      );
    } catch {
      warn(true);
    }
  }
  return (
    <section className="ops">
      <fieldset disabled={busy} onChange={() => done(false)}>
        {page === "inventory" ? (
          <details>
            <summary>
              {t("إضافة صنف أو استيراد Excel", "Add product or import Excel")}
            </summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.currentTarget;
                const d = new FormData(f);
                save(
                  {
                    action: "catalog",
                    rows: [
                      {
                        sku: String(d.get("sku")).trim().toUpperCase(),
                        ar: String(d.get("ar")).trim(),
                        en: String(d.get("en")).trim(),
                        serial: "",
                        zone: "",
                      },
                    ],
                  },
                  f,
                );
              }}
            >
              <label>
                SKU
                <input
                  name="sku"
                  dir="ltr"
                  required
                  pattern="[a-zA-Z0-9_\-]{1,32}"
                />
              </label>
              <label>
                الاسم العربي
                <input name="ar" dir="rtl" required maxLength={120} />
              </label>
              <label>
                English name
                <input name="en" required dir="ltr" maxLength={120} />
              </label>
              <button className="primary">
                {t("إضافة صنف", "Add product")}
              </button>
            </form>
            <p>
              {t(
                "أعمدة أول ورقة بالترتيب، حتى 500 صف. اترك المسلسل والمستودع فارغين للصنف فقط.",
                "First sheet headers in order, up to 500 rows. Leave serial and zone blank for products only.",
              )}
            </p>
            <p dir="ltr">sku,ar,en,serial,zone · SC-000351 · RUH / JED</p>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) excel(f);
                e.target.value = "";
              }}
            />
            {error && (
              <p role="alert">
                {t(
                  "راجع الأعمدة والأسماء والأرقام المكررة وحجم الملف (1 MB)",
                  "Check headers, names, duplicates and file size (1 MB)",
                )}
              </p>
            )}
            {!!rows.length && (
              <>
                <ol>
                  {rows.map((r, i) => (
                    <li key={i} dir="ltr">
                      {Object.values(r).join(" · ")}
                    </li>
                  ))}
                </ol>
                <button
                  className="primary"
                  onClick={() => save({ action: "catalog", rows })}
                >
                  {t("تأكيد الاستيراد", "Confirm import")} ({rows.length})
                </button>
              </>
            )}
          </details>
        ) : (
          <>
            {warehouse}
            {page === "audit" ? (
              <form
                key={sku + zone}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const seen = String(new FormData(f).get("seen"))
                    .toUpperCase()
                    .split(/[\s,،]+/)
                    .filter(Boolean);
                  if (
                    seen.length ||
                    window.confirm(t("حفظ جرد فارغ؟", "Record zero items?"))
                  )
                    save({ action: "count", zone, sku, seen }, f);
                }}
              >
                <label>
                  {t(
                    "الأرقام الموجودة فعليًا، رقم لكل سطر",
                    "Observed serials, one per line",
                  )}{" "}
                  · {sku}
                  <textarea name="seen" dir="ltr" placeholder="SC-000141" />
                </label>
                <button className="primary">
                  {t(
                    "تسجيل الفروق دون تعديل المخزون",
                    "Log differences without changing stock",
                  )}
                </button>
              </form>
            ) : (
              <form
                key={zone + kind + balance.version}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget,
                    d = new FormData(f);
                  save({
                    action: "adjust",
                    zone,
                    kind,
                    version: balance.version,
                    delta: Number(d.get("delta")),
                    reason: String(d.get("reason")),
                  });
                }}
              >
                <label>
                  {t("رصيد الملحقات", "Accessory stock")}
                  <select
                    value={kind}
                    onChange={(e) => select(Number(e.target.value))}
                  >
                    {labels.map((l, i) => (
                      <option key={i} value={i}>
                        {l} ·{" "}
                        {
                          data.balances.find(
                            (b) => b.zone === zone && b.kind === i,
                          )?.qty
                        }
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("إضافة (+) أو خصم (−)", "Receive (+) or deduct (−)")}
                  <input
                    type="number"
                    required
                    name="delta"
                    min={-balance.qty}
                    max={1000000}
                  />
                </label>
                <label>
                  {t("السبب أو مرجع الإرجاع", "Reason or return reference")}
                  <input name="reason" required maxLength={120} />
                </label>
                <button className="primary">
                  {t("حفظ الحركة", "Post adjustment")}
                </button>
              </form>
            )}
            <ol>
              {data.events?.map(
                ({ id, payload: p, username, recorded_at }) =>
                  p.zone === zone &&
                  (page === "audit"
                    ? p.action === "count" && p.sku === sku
                    : p.action === "adjust") && (
                    <li key={id}>
                      {username} · {new Date(recorded_at).toLocaleString()} ·{" "}
                      {p.action === "count" ? (
                        <>
                          {t("المعدود", "Counted")} {p.seen.length} ·{" "}
                          {t("ناقص", "Missing")} ({p.missing.length}){" "}
                          <bdi dir="ltr">{p.missing.join(", ")}</bdi> ·{" "}
                          {t("زائد", "Extra")} ({p.extra.length}){" "}
                          <bdi dir="ltr">{p.extra.join(", ")}</bdi>
                        </>
                      ) : (
                        <>
                          {labels[p.kind]} · {p.delta} → {p.balance} ·{" "}
                          {p.reason}
                        </>
                      )}
                    </li>
                  ),
              )}
            </ol>
          </>
        )}
      </fieldset>
      {saved && <p role="status">{t("تم الحفظ", "Saved")}</p>}
    </section>
  );
}
