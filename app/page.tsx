"use client";
import { useEffect, useState } from "react";
import {
  Search,
  Moon,
  Sun,
  Warehouse,
  PackageOpen,
  ArrowUpRight,
  Undo2,
  ScanLine,
  Radio,
  Camera,
  Network,
  X,
  RefreshCw,
} from "lucide-react";
import type { Snapshot } from "../lib/demo";
export default function Page() {
  const [login, ask] = useState(false);
  const [data, set] = useState<Snapshot & { user: { username: string } }>(),
    [en, language] = useState(false),
    [dark, theme] = useState(false),
    [q, search] = useState(""),
    [sku, select] = useState("RAD"),
    [project, pick] = useState("F"),
    [zone, locate] = useState("RUH"),
    [action, open] = useState(""),
    [items, check] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(false),
    [done, success] = useState(0),
    [filter, narrow] = useState("");
  const t = (a: string, b: string) => (en ? b : a);
  const lang = en ? "en" : "ar";
  async function load(body?: object) {
    wait(true);
    fail(false);
    success(0);
    try {
      const res = await fetch(
        "/api/stock",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { cache: "no-store" },
      );
      if (res.status === 401) {
        set(undefined);
        ask(true);
        open("");
        check([]);
        return;
      }
      if (!res.ok) throw Error();
      set(await res.json());
      if (body) {
        success(items.length);
        open("");
      }
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = en ? "ltr" : "rtl";
  }, [en]);
  const warning = t(
    "تعذّر تنفيذ الطلب. حدّث الأرصدة وحاول مجددًا.",
    "Request failed. Refresh balances and retry.",
  );
  if (login)
    return (
      <div className="wms signin">
        <section>
          <div className="row">
            <strong dir="ltr">Smart Channels WMS</strong>
            <button onClick={() => language(!en)}>{t("EN", "عربي")}</button>
          </div>
          <h1>{t("تسجيل الدخول", "Sign in")}</h1>
          <p>
            {t(
              "بيئة تدريب • استخدم حساب التدريب فقط",
              "Training environment • Use a training account only",
            )}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              fail(false);
              try {
                const res = await fetch("/api/session", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(
                    Object.fromEntries(new FormData(e.currentTarget)),
                  ),
                });
                if (!res.ok) throw Error();
                ask(false);
                await load();
              } catch {
                fail(true);
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              {t("اسم المستخدم أو البريد الإلكتروني", "Username or email")}
              <input
                name="identifier"
                autoComplete="username"
                required
                dir="ltr"
              />
            </label>
            <label>
              {t("كلمة المرور", "Password")}
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                dir="ltr"
              />
            </label>
            <label>
              {t(
                "رمز التحقق للمالك والمدير",
                "Authenticator code for owner and manager",
              )}
              <input
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                dir="ltr"
              />
            </label>
            {error && (
              <p role="alert">
                {t(
                  "تعذّر الدخول. تحقّق من بياناتك أو حاول لاحقًا.",
                  "Sign-in failed. Check your details or try later.",
                )}
              </p>
            )}
            <button disabled={busy} className="primary">
              {t("دخول", "Sign in")}
            </button>
          </form>
        </section>
      </div>
    );
  if (!data)
    return (
      <main>
        {error ? (
          <button onClick={() => load()}>{warning}</button>
        ) : (
          "Smart Channels ···"
        )}
      </main>
    );
  const { assets, products, projects, moves } = data;
  const needle = q.trim().toLowerCase();
  const results = products.filter((p) =>
    [p.ar, p.en, p.sku].join(" ").toLowerCase().includes(needle),
  );
  const hits = assets.filter(
    (a) => a.serial.toLowerCase().includes(needle) || a.imei?.includes(needle),
  );
  const product = products.find((p) => p.sku === sku)!;
  const stock = assets.filter((a) => a.sku === sku);
  const ready = stock.filter((a) => a.zone && a.condition === "ready");
  const away = stock.filter((a) => a.project);
  const log = moves.filter((m) => stock.some((a) => a.serial === m.serial));
  const returning = action === "return";
  const eligible = returning
    ? away.filter((a) => a.project === project)
    : ready.filter((a) => a.zone === zone);
  const city = (z: string) =>
    z === "RUH" ? t("الرياض", "Riyadh") : t("جدة", "Jeddah");
  const name = (id: string) => projects.find((p) => p.id === id)![lang];
  function choose(id: string) {
    select(id);
    search("");
    success(0);
  }
  function start(mode: string, id: string) {
    open(mode);
    pick(id);
    check([]);
    narrow("");
    success(0);
  }
  const icons = [Camera, Radio, Network];
  return (
    <div className={dark ? "wms dark" : "wms"}>
      <header>
        <strong dir="ltr">
          <i>SC</i> Smart Channels <small>WMS</small>
        </strong>
        <div className="tools">
          <span>{data.user.username}</span>
          <button
            disabled={busy}
            onClick={async () => {
              try {
                const r = await fetch("/api/session", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                });
                if (!r.ok) throw Error();
                window.location.reload();
              } catch {
                fail(true);
              }
            }}
          >
            {t("خروج", "Exit")}
          </button>
          <button onClick={() => language(!en)}>{t("EN", "عربي")}</button>
          <button aria-label="Theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main>
        <div className="row">
          <h1>{t("توزيع المخزون", "Stock distribution")}</h1>
          <button disabled={busy} onClick={() => load()}>
            <RefreshCw />
            {t("تحديث", "Refresh")}
          </button>
        </div>
        <div className="search">
          <Search />
          <input
            type="search"
            value={q}
            placeholder={t(
              "ابحث باسم المنتج أو الرقم التسلسلي أو IMEI",
              "Search product, serial or IMEI",
            )}
            onChange={(e) => search(e.target.value)}
          />
          {needle && (
            <section className="results">
              {results.map((p) => (
                <button key={p.sku} onClick={() => choose(p.sku)}>
                  {p[lang]} · {p.sku}
                </button>
              ))}
              {hits.map((a) => (
                <button key={a.serial} onClick={() => choose(a.sku)}>
                  <bdi>{a.serial}</bdi> ·{" "}
                  {a.project ? name(a.project) : city(a.zone!)} ·{" "}
                  {a.project
                    ? ""
                    : a.condition === "ready"
                      ? t("متاح", "Available")
                      : t("فحص وصيانة", "Inspection & repair")}
                </button>
              ))}
              {!results.length &&
                !hits.length &&
                t("لا توجد نتائج", "No matches")}
            </section>
          )}
        </div>
        <nav>
          {products.map((p, i) => {
            const Icon = icons[i];
            return (
              <button
                key={p.sku}
                className={p.sku === sku ? "active" : ""}
                onClick={() => choose(p.sku)}
              >
                <Icon />
                {p[lang]}
              </button>
            );
          })}
        </nav>
        {error && <p role="alert">{warning}</p>}
        {done > 0 && (
          <p role="status">
            {t("تم تسجيل الحركة لـ", "Movement recorded for")} {done}{" "}
            {t("جهاز", done === 1 ? "unit" : "units")}
          </p>
        )}
        <div className="stats">
          {[
            stock.length,
            ready.length,
            away.length,
            stock.length - ready.length - away.length,
          ].map((n, i) => (
            <section key={i}>
              {
                [
                  t("إجمالي الأجهزة", "Total units"),
                  t("متاح للصرف", "Available"),
                  t("في المشاريع", "On site"),
                  t("فحص وصيانة", "Inspection & repair"),
                ][i]
              }
              <b>{n}</b>
            </section>
          ))}
        </div>
        <div className="grid">
          <section>
            <h2>
              <PackageOpen />
              {t("عهد المشاريع", "Project custody")}
            </h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      t("المشروع", "Project"),
                      t("المصروف", "Issued"),
                      t("المسترجع", "Returned"),
                      t("المتبقي", "Balance"),
                      "",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => {
                    const count = (action: string) =>
                      log.filter(
                        (m) => m.action === action && m.project === p.id,
                      ).length;
                    const balance = away.filter(
                      (a) => a.project === p.id,
                    ).length;
                    return (
                      <tr key={p.id}>
                        <td>{p[lang]}</td>
                        <td>{count("issue")}</td>
                        <td>{count("return")}</td>
                        <td>
                          <strong>{balance}</strong>
                        </td>
                        <td>
                          <button
                            disabled={!balance || busy}
                            onClick={() => start("return", p.id)}
                          >
                            <Undo2 />
                            {t("استرجاع", "Return")}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2>
              <Warehouse />
              {t("المتاح بالمستودعات", "Available by warehouse")}
            </h2>
            {["RUH", "JED"].map((z) => {
              const n = ready.filter((a) => a.zone === z).length;
              return (
                <div key={z}>
                  <div className="row">
                    {city(z)}
                    <strong>{n}</strong>
                  </div>
                  <progress value={n} max={ready.length || 1} />
                </div>
              );
            })}
            <button
              disabled={!ready.length || busy}
              className="primary"
              onClick={() => {
                locate(ready[0].zone!);
                start("issue", "F");
              }}
            >
              <ArrowUpRight />
              {t("صرف لمشروع", "Issue to project")}
            </button>
          </section>
        </div>
        <p>
          {t(
            "بيئة تدريب • المسترجعات بانتظار الفحص ولا تدخل الرصيد المتاح.",
            "Training • Returned items await inspection before becoming available.",
          )}
        </p>
        {action && (
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onCancel={(e) => {
              if (busy) e.preventDefault();
              else open("");
            }}
          >
            <div className="row">
              <h2>
                {returning ? t("استرجاع", "Return") : t("صرف", "Issue")} ·{" "}
                {product[lang]}
              </h2>
              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => open("")}
              >
                <X />
              </button>
            </div>
            <fieldset disabled={busy}>
              <select
                aria-label="Project"
                disabled={returning}
                value={project}
                onChange={(e) => pick(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p[lang]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Warehouse"
                value={zone}
                onChange={(e) => {
                  locate(e.target.value);
                  check([]);
                }}
              >
                <option value="RUH">{city("RUH")} · A</option>
                <option value="JED">{city("JED")} · B</option>
              </select>
              <div className="search">
                <ScanLine />
                <input
                  placeholder={t("تصفية بالرقم", "Filter serial")}
                  value={filter}
                  onChange={(e) => narrow(e.target.value)}
                />
              </div>
              <button
                onClick={() => {
                  check(
                    items.length === eligible.length
                      ? []
                      : eligible.map((a) => a.serial),
                  );
                  narrow("");
                }}
              >
                {items.length === eligible.length
                  ? t("إلغاء التحديد", "Clear")
                  : t("تحديد الكل", "Select all")}{" "}
                ({eligible.length})
              </button>
              <div className="list">
                {eligible
                  .filter((a) => a.serial.includes(filter.toUpperCase()))
                  .map((a) => (
                    <label key={a.serial}>
                      <input
                        type="checkbox"
                        checked={items.includes(a.serial)}
                        onChange={(e) =>
                          check(
                            e.target.checked
                              ? [...items, a.serial]
                              : items.filter((x) => x !== a.serial),
                          )
                        }
                      />
                      <bdi>{a.serial}</bdi>
                    </label>
                  ))}
              </div>
              {error && <p role="alert">{warning}</p>}
              <button
                disabled={!items.length}
                className="primary"
                onClick={() => load({ action, items, project, zone })}
              >
                {returning
                  ? t("تأكيد الاسترجاع للفحص", "Return for inspection")
                  : t("تأكيد الصرف", "Confirm issue")}{" "}
                ({items.length})
              </button>
            </fieldset>
          </dialog>
        )}
      </main>
    </div>
  );
}
