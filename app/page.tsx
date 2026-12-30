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
import { Scanner } from "./Scanner";
import { Trend } from "./Trend";
import {
  Bell,
  ChartColumn,
  Briefcase,
  Wrench,
  Monitor,
  History,
  House,
  Layers,
  LogOut,
  Plus,
  Menu,
  Tag,
  Trash2,
} from "lucide-react";
type Asset = Snapshot["assets"][number] & { mac?: string };
type Movement = Snapshot["moves"][number] & {
  id: string;
  happened_at: string;
  recipient?: string;
  packing?: number[];
};
type Stock = Omit<Snapshot, "moves"> & { moves: Movement[] };
export default function Page() {
  const [login, ask] = useState(false);
  const [data, set] = useState<Stock & { user: { username: string } }>(),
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
  const [page, go] = useState("home"),
    [popup, show] = useState(""),
    [term, find] = useState(""),
    [status, filterStatus] = useState(""),
    [wh, filterWh] = useState(""),
    [kind, filterKind] = useState(""),
    [pg, jump] = useState(0),
    [asset, inspect] = useState(""),
    [collapsed, fold] = useState(false),
    [drawer, toggle] = useState(false),
    [receiver, receive] = useState(""),
    [custom, edit] = useState<(number | null)[]>([]),
    [review, confirm] = useState(false),
    [tab, switchTab] = useState("all");
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog")
      ) {
        e.preventDefault();
        show("search");
        search("");
        switchTab("all");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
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
        show("");
        ask(true);
        open("");
        check([]);
        return;
      }
      if (!res.ok) throw Error();
      set(await res.json());
      jump(0);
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

  const product = products.find((p) => p.sku === sku)!;
  const stock = assets.filter((a) => a.sku === sku);
  const ready = stock.filter((a) => a.zone && a.condition === "ready");
  const away = stock.filter((a) => a.project);
  const serials = new Set(stock.map((a) => a.serial));
  const log = moves.filter((m) => serials.has(m.serial));
  const returning = action === "return";
  const eligible = returning
    ? away.filter((a) => a.project === project)
    : ready.filter((a) => a.zone === zone);
  const city = (z: string) =>
    z === "RUH" ? t("الرياض", "Riyadh") : t("جدة", "Jeddah");
  const name = (id: string) => projects.find((p) => p.id === id)![lang];
  function start(mode: string, id: string) {
    open(mode);
    confirm(false);
    edit([]);
    receive("");
    pick(id);
    check([]);
    narrow("");
    success(0);
  }
  const labels = [
    t("بطارية", "Battery"),
    t("هوائي", "Antenna"),
    t("شاحن", "Charger"),
    t("سماعة", "Headset"),
  ];
  const packing = labels.map((_, i) =>
    sku === "RAD" ? (custom[i] ?? items.length) : 0,
  );
  const current = assets.find((a) => a.serial === asset);
  const productName = (k: string) =>
    products.find((p) => p.sku === k)?.[lang] || k;
  const stateOf = (a: Asset) => (a.project ? "away" : a.condition);
  const states: Record<string, string> = {
    away: t("في مشروع", "On site"),
    ready: t("متاح", "Available"),
    inspection: t("بانتظار الفحص", "Inspection"),
    repair: t("صيانة", "Repair"),
    service: t("فحص وصيانة", "Inspection & repair"),
  };
  const where = (a: Asset) => (a.project ? name(a.project) : city(a.zone!));
  function navigate(dest: string) {
    go(dest);
    toggle(false);
    show("");
    success(0);
    jump(0);
    filterKind("");
    filterStatus("");
    filterWh("");
    find("");
    window.scrollTo(0, 0);
  }
  function inventory(st = "", w = "", k = "", text = "") {
    navigate("inventory");
    filterStatus(st);
    filterWh(w);
    filterKind(k);
    find(text);
  }
  function details(k: string) {
    select(k);
    navigate("detail");
  }
  function view(a: Asset) {
    inspect(a.serial);
    show("asset");
  }
  function lookup(scan = false) {
    search("");
    switchTab("all");
    show(scan ? "scan" : "search");
  }
  function issue(k = sku, a?: Asset) {
    select(k);
    show("");
    start("issue", "F");
    locate(
      a?.zone ||
        assets.find((x) => x.sku === k && stateOf(x) === "ready")?.zone ||
        "RUH",
    );
    if (a) check([a.serial]);
  }
  const matches = (a: Asset, s: string) =>
    [
      a.serial,
      a.imei,
      a.mac,
      a.sku,
      ...products.filter((p) => p.sku === a.sku).flatMap((p) => [p.ar, p.en]),
      where(a),
    ].some((v) => v?.toLowerCase().includes(s.trim().toLowerCase()));
  const subset = assets.filter(
    (a) =>
      (!wh || a.zone === wh) &&
      (!kind || a.sku === kind) &&
      (!status ||
        (status === "service"
          ? ["inspection", "repair"].includes(a.condition)
          : status === stateOf(a))) &&
      matches(a, term),
  );
  const sections = [
    ["home", t("الرئيسية", "Home"), House],
    ["inventory", t("المخزون", "Inventory"), Layers],
    ["projects", t("المشاريع", "Projects"), Briefcase],
    ["custody", t("العهد", "Custody"), Tag],
    ["stores", t("المستودعات", "Warehouses"), Warehouse],
    ["service", t("الصيانة", "Service"), Wrench],
    ["reports", t("سجل الحركات", "Movements"), ChartColumn],
  ] as const;
  const title =
    page === "home"
      ? t("نظرة عامة", "Overview")
      : page === "detail"
        ? productName(sku)
        : sections.find((s) => s[0] === page)?.[1];
  const category = (k: string) =>
    k === "RAD" ? <Radio /> : k === "CAM" ? <Camera /> : <Network />;
  const navigation = sections.map(([id, label, Icon]) => (
    <button
      key={id}
      title={label}
      aria-label={label}
      className={
        (page === "detail" ? "inventory" : page) === id ? "selected" : ""
      }
      onClick={() => (id === "service" ? inventory("service") : navigate(id))}
    >
      <Icon />
      <span>{label}</span>
    </button>
  ));
  function metrics(list: Asset[], k = "") {
    const groups = [
      ["", t("إجمالي الأجهزة", "Total devices"), Monitor],
      ["ready", t("متاح للصرف", "Available"), Layers],
      ["away", t("في المشاريع", "On site"), Briefcase],
      ["service", states.service, Wrench],
    ] as const;
    return (
      <div className="metrics">
        {groups.map(([key, label, I]) => (
          <button key={key} onClick={() => inventory(key, "", k)}>
            <I />
            <span>
              {label}
              <b>
                {
                  list.filter(
                    (a) =>
                      !key ||
                      (key === "service"
                        ? ["inspection", "repair"].includes(a.condition)
                        : stateOf(a) === key),
                  ).length
                }
              </b>
            </span>
          </button>
        ))}
      </div>
    );
  }
  function stores(list: Asset[], k = "") {
    return (
      <section className="stores">
        <h2>
          <Warehouse />
          {t("المتاح بالمستودعات", "Warehouse availability")}
        </h2>
        <img alt="" src={dark ? "/night.webp" : "/day.webp"} />
        <div className="duo">
          {["RUH", "JED"].map((z) => (
            <button key={z} onClick={() => inventory("ready", z, k)}>
              {city(z)}{" "}
              <b>
                {
                  list.filter((a) => a.zone === z && stateOf(a) === "ready")
                    .length
                }
              </b>
            </button>
          ))}
        </div>
      </section>
    );
  }
  function table(head: string[], rows: React.ReactNode) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {head.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    );
  }
  function history(list: Movement[]) {
    return table(
      [
        t("الحركة", "Move"),
        t("نوع الحركة", "Type"),
        t("المشروع", "Project"),
        t("رقم الأصل", "Asset ID"),
        t("التاريخ والوقت", "Date & time"),
      ],
      list
        .slice()
        .reverse()
        .map((m) => (
          <tr key={m.id}>
            <td>
              <bdi>MOV-{m.id}</bdi>
            </td>
            <td>
              <span className={"chip " + m.action}>
                {m.action === "issue"
                  ? t("صرف", "Issue")
                  : t("استرجاع", "Return")}
              </span>
            </td>
            <td>{name(m.project)}</td>
            <td>
              <button
                onClick={() => view(assets.find((a) => a.serial === m.serial)!)}
              >
                {m.serial}
              </button>
            </td>
            <td>
              <bdi>
                {new Date(m.happened_at).toLocaleString("en-GB", {
                  timeZone: "Asia/Riyadh",
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </bdi>
            </td>
          </tr>
        )),
    );
  }
  function allocation() {
    return (
      <section>
        <h2>
          <Briefcase />
          {t("توزيع المشاريع", "Project distribution")}
        </h2>
        {table(
          [
            t("المشروع", "Project"),
            t("المصروف", "Issued"),
            t("المسترجع", "Returned"),
            t("المتبقي", "Balance"),
            "",
          ],
          projects.map((p) => {
            const count = (action: string) =>
              log.filter((m) => m.action === action && m.project === p.id)
                .length;
            const balance = away.filter((a) => a.project === p.id).length;
            return (
              <tr key={p.id}>
                <td>{p[lang]}</td>
                <td data-label={t("المصروف", "Issued")}>{count("issue")}</td>
                <td data-label={t("المسترجع", "Returned")}>
                  {count("return")}
                </td>
                <td data-label={t("المتبقي", "Balance")}>
                  <button onClick={() => inventory("away", "", sku, p[lang])}>
                    {balance}
                  </button>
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
          }),
        )}
      </section>
    );
  }
  const picker = (
    <nav>
      {products.map((p) => (
        <button
          className={sku === p.sku ? "active" : ""}
          key={p.sku}
          onClick={() => select(p.sku)}
        >
          {category(p.sku)}
          {p[lang]}
        </button>
      ))}
    </nav>
  );
  const last = moves.findLast((m) => m.serial === asset);
  const searchHits = assets.filter((a) => matches(a, q));
  const logout = async () => {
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
  };
  return (
    <div
      className={
        "wms shell " +
        (dark ? "dark " : "") +
        (collapsed ? "mini " : "") +
        (drawer ? "opened" : "")
      }
    >
      {drawer && (
        <button
          className="shade"
          aria-label="Close"
          onClick={() => toggle(false)}
        />
      )}
      <aside>
        <div className="brand">
          <img src="/mark.webp" alt="SC" />
          <strong>Smart Channels</strong>
        </div>
        {navigation}
        <footer>
          <span>{data.user.username}</span>
          <button disabled={busy} onClick={logout} aria-label="Log out">
            <LogOut />
            {t("خروج", "Exit")}
          </button>
        </footer>
      </aside>
      <div className="content">
        <header>
          <button
            aria-label="Menu"
            onClick={() =>
              window.innerWidth <= 900 ? toggle(!drawer) : fold(!collapsed)
            }
          >
            <Menu />
          </button>
          <button className="global" onClick={() => lookup()}>
            <Search />
            <span>{t("بحث في المنصة", "Search workspace")}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button onClick={() => lookup(true)} aria-label="Scan">
            <ScanLine />
            <span>{t("مسح", "Scan")}</span>
          </button>
          <button
            aria-label="Inspection"
            onClick={() => inventory("inspection")}
          >
            <Bell />
            {assets.filter((a) => a.condition === "inspection").length}
          </button>
          <button aria-label="Theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button onClick={() => language(!en)}>{t("EN", "عربي")}</button>
        </header>
        <main>
          <div className="row">
            <h1>{title}</h1>
            <div className="tools">
              <button
                aria-label="Refresh"
                disabled={busy}
                onClick={() => load()}
              >
                <RefreshCw />
              </button>
              {page === "detail" ? (
                <button onClick={() => inventory()}>
                  {t("العودة للمخزون", "Inventory")}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => issue()}
                >
                  <Plus />
                  {t("إنشاء عهدة", "New custody")}
                </button>
              )}
            </div>
          </div>
          {error && <p role="alert">{warning}</p>}
          {done > 0 && (
            <p role="status">
              {t("عدد الأجهزة المسجلة", "Units recorded")} · {done}
            </p>
          )}
          {page === "home" && (
            <>
              {metrics(assets)}
              <div className="columns">
                <section>
                  <h2>
                    <ChartColumn />
                    {t("حركة المخزون", "Stock movements")}{" "}
                    <small>{t("آخر ٧ أيام", "Last 7 days")}</small>
                  </h2>
                  <Trend moves={moves} en={en} />
                </section>
                {stores(assets)}
              </div>
              <section>
                <div className="row">
                  <h2>
                    <History />
                    {t("آخر الحركات", "Recent movements")}
                  </h2>
                  <button onClick={() => navigate("reports")}>
                    {t("عرض الكل", "View all")}
                  </button>
                </div>
                {history(moves.slice(-5))}
              </section>
            </>
          )}
          {page === "stores" && (
            <>
              {stores(assets)}
              {picker}
              {stores(stock, sku)}
            </>
          )}
          {page === "reports" && <section>{history(moves)}</section>}
          {page === "inventory" && (
            <>
              <nav>
                <button
                  className={!kind ? "active" : ""}
                  onClick={() => {
                    filterKind("");
                    jump(0);
                  }}
                >
                  {t("الكل", "All")}
                </button>
                {products.map((p) => (
                  <button
                    key={p.sku}
                    className={p.sku === kind ? "active" : ""}
                    onClick={() => {
                      filterKind(p.sku);
                      jump(0);
                    }}
                  >
                    {category(p.sku)}
                    {p[lang]}
                  </button>
                ))}
              </nav>
              <section className="filters">
                <input
                  type="search"
                  value={term}
                  placeholder={t("بحث عن جهاز", "Find device")}
                  onChange={(e) => {
                    find(e.target.value);
                    jump(0);
                  }}
                />
                <select
                  value={wh}
                  onChange={(e) => {
                    filterWh(e.target.value);
                    jump(0);
                  }}
                >
                  <option value="">{t("كل المواقع", "All locations")}</option>
                  {["RUH", "JED"].map((z) => (
                    <option value={z} key={z}>
                      {city(z)}
                    </option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) => {
                    filterStatus(e.target.value);
                    jump(0);
                  }}
                >
                  <option value="">{t("كل الحالات", "All states")}</option>
                  {Object.entries(states).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </section>
              <section>
                {table(
                  [
                    t("الجهاز", "Device"),
                    t("رقم الأصل", "Asset ID"),
                    t("الموقع", "Location"),
                    t("الحالة", "Status"),
                    t("الإجراء", "Action"),
                  ],
                  subset.slice(pg * 10, pg * 10 + 10).map((a) => (
                    <tr key={a.serial}>
                      <td>
                        <button onClick={() => details(a.sku)}>
                          {category(a.sku)}
                          {productName(a.sku)}
                        </button>
                      </td>
                      <td>
                        <bdi>{a.serial}</bdi>
                      </td>
                      <td>{where(a)}</td>
                      <td>
                        <span className={"chip " + stateOf(a)}>
                          {states[stateOf(a)]}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => view(a)}>
                          {t("التفاصيل", "Details")}
                        </button>
                      </td>
                    </tr>
                  )),
                )}
                <div className="row">
                  <button disabled={!pg} onClick={() => jump(pg - 1)}>
                    {t("السابق", "Prev")}
                  </button>
                  {pg + 1} / {Math.max(1, Math.ceil(subset.length / 10))} ·{" "}
                  {subset.length} {t("نتيجة", "results")}
                  <button
                    disabled={subset.length <= (pg + 1) * 10}
                    onClick={() => jump(pg + 1)}
                  >
                    {t("التالي", "Next")}
                  </button>
                </div>
              </section>
            </>
          )}
          {["projects", "detail", "custody"].includes(page) && (
            <>
              {picker}
              <section className="product">
                {sku === "RAD" && <img src="/radio.webp" alt="" />}
                <div>
                  <div className="row">
                    <strong>
                      {productName(sku)} · {sku}
                    </strong>
                    <button
                      disabled={!ready.length || busy}
                      className="primary"
                      onClick={() => issue()}
                    >
                      <Plus />
                      {t("إضافة إلى عهدة", "Add to custody")}
                    </button>
                  </div>
                  {metrics(stock, sku)}
                  <div className="row">
                    <button onClick={() => inventory("inspection", "", sku)}>
                      {states.inspection} ·{" "}
                      {stock.filter((a) => a.condition === "inspection").length}
                    </button>
                    <button onClick={() => inventory("repair", "", sku)}>
                      {states.repair} ·{" "}
                      {stock.filter((a) => a.condition === "repair").length}
                    </button>
                  </div>
                </div>
              </section>
              <div className="columns">
                {allocation()}
                {stores(stock, sku)}
              </div>
              {page === "custody" && (
                <section>
                  <h2>{t("سجل التسليم", "Issue history")}</h2>
                  {history(log.filter((m) => m.action === "issue"))}
                </section>
              )}
            </>
          )}
          <p>
            {t(
              "بيئة تدريب • المسترجعات بانتظار الفحص",
              "Training • Returns await inspection",
            )}
          </p>
        </main>
        <nav className="mobile">
          {navigation.slice(0, 4)}
          <button onClick={() => toggle(true)}>
            <Menu />
            {t("المزيد", "More")}
          </button>
        </nav>
      </div>
      {popup && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show("")}
        >
          <div className="row">
            <h2>
              {popup === "asset"
                ? t("تفاصيل الجهاز", "Device details")
                : t("البحث الموحد", "Global search")}
            </h2>
            <button aria-label="Close" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {popup === "asset" && current ? (
            <>
              <h2>
                {category(current.sku)} {productName(current.sku)}{" "}
                <bdi>{current.serial}</bdi>
              </h2>
              <p>
                {where(current)} · {states[stateOf(current)]} ·{" "}
                <bdi>{current.imei}</bdi>
              </p>
              {last?.recipient && (
                <p>
                  {t("المستلم", "Recipient")} · {last.recipient}
                </p>
              )}
              {last?.packing && (
                <p>
                  {labels.map((l, i) => l + " " + last.packing![i]).join(" · ")}
                </p>
              )}
              <div className="tools">
                <button onClick={() => details(current.sku)}>
                  {t("توزيع الصنف", "Distribution")}
                </button>
                {current.project ? (
                  <button
                    className="primary"
                    onClick={() => {
                      show("");
                      select(current.sku);
                      start("return", current.project!);
                      check([asset]);
                    }}
                  >
                    {t("استرجاع", "Return")}
                  </button>
                ) : (
                  current.condition === "ready" && (
                    <button
                      className="primary"
                      onClick={() => issue(current.sku, current)}
                    >
                      {t("صرف", "Issue")}
                    </button>
                  )
                )}
              </div>
              {history(moves.filter((m) => m.serial === asset))}
            </>
          ) : (
            <>
              {popup === "scan" && (
                <Scanner
                  en={en}
                  accept={(s) => {
                    const a = assets.find(
                      (a) => a.serial === s || a.imei === s,
                    );
                    if (a) view(a);
                    else {
                      search(s);
                      show("search");
                    }
                  }}
                />
              )}
              <div className="search">
                <Search />
                <input
                  autoFocus
                  type="search"
                  placeholder={t(
                    "الرقم أو الاسم أو IMEI",
                    "Serial, name or IMEI",
                  )}
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <nav>
                {[
                  ["all", t("الكل", "All")],
                  ["devices", t("الأجهزة", "Devices")],
                  ["projects", t("المشاريع", "Projects")],
                ].map(([id, v]) => (
                  <button
                    key={id}
                    className={tab === id ? "active" : ""}
                    onClick={() => switchTab(id)}
                  >
                    {v}
                  </button>
                ))}
              </nav>
              <div className="list">
                {tab === "all" &&
                  results.map((p) => (
                    <button key={p.sku} onClick={() => details(p.sku)}>
                      {category(p.sku)}
                      {p[lang]}
                    </button>
                  ))}
                {tab !== "devices" &&
                  projects
                    .filter((p) => (p.ar + p.en).toLowerCase().includes(needle))
                    .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => inventory("away", "", "", p[lang])}
                      >
                        <Briefcase />
                        {p[lang]}
                      </button>
                    ))}
                {tab !== "projects" &&
                  searchHits.map((a) => (
                    <button key={a.serial} onClick={() => view(a)}>
                      <bdi>{a.serial}</bdi> · {where(a)}{" "}
                      <span className={"chip " + stateOf(a)}>
                        {states[stateOf(a)]}
                      </span>
                    </button>
                  ))}
              </div>
            </>
          )}
        </dialog>
      )}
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
            <button aria-label="Close" disabled={busy} onClick={() => open("")}>
              <X />
            </button>
          </div>
          <fieldset disabled={busy}>
            {!returning && (
              <>
                {!review && (
                  <select
                    aria-label="Product"
                    value={sku}
                    onChange={(e) => {
                      select(e.target.value);
                      check([]);
                      edit([]);
                      narrow("");
                    }}
                  >
                    {products.map((p) => (
                      <option key={p.sku} value={p.sku}>
                        {p[lang]}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  value={receiver}
                  disabled={review}
                  maxLength={120}
                  placeholder={t("اسم المستلم", "Recipient")}
                  onChange={(e) => receive(e.target.value)}
                />
                {review && (
                  <p>
                    {name(project)} · {city(zone)} · {items.length}{" "}
                    {productName(sku)}
                  </p>
                )}
                {sku === "RAD" && items.length > 0 && (
                  <>
                    <div className="row">
                      <strong>{t("ملحقات التجهيز", "Packing list")}</strong>
                      {!review && (
                        <button onClick={() => edit([])}>
                          {t("استعادة الافتراضي", "Reset")}
                        </button>
                      )}
                    </div>
                    {labels.map((l, i) => (
                      <div key={l} className="row accessory">
                        <span>{l}</span>
                        <input
                          disabled={review}
                          aria-label={l}
                          type="number"
                          min="0"
                          max="10000"
                          value={packing[i]}
                          onChange={(e) => {
                            const next = [...custom];
                            next[i] = Number(e.target.value);
                            edit(next);
                          }}
                        />
                        {!review && (
                          <button
                            aria-label={"Remove " + i}
                            onClick={() => {
                              const next = [...custom];
                              next[i] = 0;
                              edit(next);
                            }}
                          >
                            <Trash2 />
                          </button>
                        )}
                      </div>
                    ))}
                    <small>
                      {t(
                        "تسجّل الكميات للدفعة دون خصم رصيد الملحقات.",
                        "Packing quantities apply to the batch. Accessory stock is unchanged.",
                      )}
                    </small>
                  </>
                )}
              </>
            )}
            {!review && (
              <>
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
              </>
            )}
            {review && (
              <button onClick={() => confirm(false)}>
                {t("تعديل", "Edit")}
              </button>
            )}
            {error && <p role="alert">{warning}</p>}
            <button
              disabled={
                !items.length ||
                (!returning &&
                  (!receiver.trim() ||
                    packing.some(
                      (n) => !Number.isInteger(n) || n < 0 || n > 10000,
                    )))
              }
              className="primary"
              onClick={() =>
                !returning && !review
                  ? confirm(true)
                  : load({
                      action,
                      items,
                      project,
                      zone,
                      details: returning
                        ? undefined
                        : { recipient: receiver, packing },
                    })
              }
            >
              {returning
                ? t("تأكيد الاسترجاع للفحص", "Return for inspection")
                : review
                  ? t("تأكيد الصرف", "Confirm issue")
                  : t("مراجعة العهدة", "Review custody")}{" "}
              ({items.length})
            </button>
          </fieldset>
        </dialog>
      )}
    </div>
  );
}
