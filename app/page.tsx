"use client";
import MovementReport from "./MovementReport";
import { QRCodeSVG } from "qrcode.react";
import Accounts from "./Accounts";
import { Operations, type Ledger } from "./Operations";
import type { Service } from "../lib/access";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import {
  ClipboardCheck,
  Settings,
  MapPin,
  Ellipsis,
  Check,
  TrendingUp,
  Battery,
  Antenna,
  Headphones,
  Plug,
  Minus,
  Save,
  UserPlus,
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
  dispatch_id?: string;
  happened_at: string;
  recipient?: string;
  packing?: number[];
};
type Stock = {
  received: { ref: string; kind: number; qty: number }[];
  activity: {
    id: string;
    username: string;
    recorded_at: string;
    payload: {
      action: string;
      zone: string;
      serial?: string;
      reference?: string;
      value?: string;
      reason?: string;
      qty?: number;
    };
  }[];
  services: {
    id: string;
    recorded_at: string;
    username: string;
    payload: Service;
  }[];
} & Ledger &
  Omit<Snapshot, "moves"> & { moves: Movement[] };
export default function Page() {
  const [receipt, viewReceipt] = useState("");
  const [scope, scopeTo] = useState(""),
    [catalog, catalogTo] = useState(false),
    [mode, modeTo] = useState(0),
    [deviceTab, devicesTo] = useState(false),
    [pageSize, sizeTo] = useState(7),
    [marked, mark] = useState<string[]>([]),
    [saved, save] = useState(false);
  const [login, ask] = useState(false);
  const [data, set] = useState<
      Stock & {
        user: { username: string; role: string; scope_zone: string | null };
      }
    >(),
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
      const next = await res.json();
      set(next);
      if (next.user.scope_zone) locate(next.user.scope_zone);
      jump(0);
      if (body) {
        success("items" in body ? items.length : 0);
        open("");
      }
      return true;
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
                "رمز التحقق أو رمز الاسترداد للمالك والمدير",
                "Owner / manager authenticator or recovery code",
              )}
              <input
                name="otp"
                autoCapitalize="none"
                autoComplete="one-time-code"
                maxLength={32}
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
  const zones = data.user.scope_zone ? [data.user.scope_zone] : ["RUH", "JED"];
  const needle = q.trim().toLowerCase();
  const results = products.filter((p) =>
    [p.ar, p.en, p.sku].join(" ").toLowerCase().includes(needle),
  );

  const product = products.find((p) => p.sku === sku)!;
  const stock = assets.filter((a) => a.sku === sku);
  const held = (a: Asset) =>
    !!a.held_until && Date.parse(a.held_until) > Date.now();
  const ready = stock.filter(
    (a) =>
      a.zone && a.condition === "ready" && (!held(a) || a.held_for === project),
  );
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
    save(false);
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
  const current = assets.find((a) => a.serial === asset) as
    (Asset & { service_revision: number }) | undefined;
  const productName = (k: string) =>
    products.find((p) => p.sku === k)?.[lang] || k;
  const stateOf = (a: Asset) =>
    a.project ? "away" : held(a) ? "reserved" : a.condition;
  const states: Record<string, string> = {
    reserved: t("محجوز", "Reserved"),
    away: t("في مشروع", "On site"),
    ready: t("متاح", "Available"),
    inspection: t("بانتظار الفحص", "Inspection"),
    repair: t("صيانة", "Repair"),
    service: t("فحص وصيانة", "Inspection & repair"),
  };
  const where = (a: Asset) => (a.project ? name(a.project) : city(a.zone!));
  function navigate(dest: string) {
    catalogTo(false);
    devicesTo(false);
    mark([]);
    viewReceipt("");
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
    start("issue", a && held(a) ? a.held_for! : "F");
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
    ["audit", t("الجرد", "Stock count"), ClipboardCheck],
    ["reports", t("التقارير", "Reports"), ChartColumn],
    ["settings", t("الإعدادات", "Settings"), Settings],
  ] as const;
  const title =
    page === "home"
      ? t("نظرة عامة", "Overview")
      : page === "detail"
        ? productName(sku)
        : page === "inventory"
          ? t("إدارة المخزون", "Inventory management")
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
      onClick={() =>
        id === "service"
          ? inventory("service")
          : id === "settings"
            ? (toggle(false), show("settings"))
            : navigate(id)
      }
    >
      <Icon />
      <span>{label}</span>
    </button>
  ));
  function metrics(list: Asset[], k = "") {
    const groups = [
      ["", t("إجمالي الأجهزة", "Total devices"), Monitor],
      ["ready", t("متاح للصرف", "Available"), Layers],
      ["reserved", states.reserved, ClipboardCheck],
      ["away", t("في المشاريع", "On site"), Briefcase],
      ...(k
        ? ([
            ["inspection", t("فحص", "Inspection"), Wrench],
            ["repair", states.repair, Settings],
          ] as const)
        : ([["service", states.service, Wrench]] as const)),
    ] as const;
    return (
      <div className="metrics">
        {groups.map(([key, label, I]) => (
          <button key={key} onClick={() => inventory(key, k ? "" : scope, k)}>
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
  const scoped = assets.filter((a) => !scope || a.zone === scope);
  const recent = moves.filter((m) => !scope || m.zone === scope);
  function bars(list: Asset[], k = "") {
    const available = list.filter((a) => stateOf(a) === "ready");
    return (
      <section className="bars">
        <h2>
          <Layers />
          {k
            ? t("المتاح للصرف", "Available")
            : t("توزيع المخزون على المستودعات", "Available by warehouse")}
        </h2>
        {zones.map((z) => {
          const n = available.filter((a) => a.zone === z).length;
          return (
            <button key={z} onClick={() => inventory("ready", z, k)}>
              <Warehouse />
              {city(z)}
              <progress value={n} max={available.length || 1} />
              <b>{n}</b>
            </button>
          );
        })}
      </section>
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
          {zones.map((z) => (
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
        t("الوقت", "Time"),
        t("الحالة", "Status"),
      ],
      list
        .slice()
        .reverse()
        .map((m) => (
          <tr key={m.id}>
            <td>
              <bdi>MOV-{String(m.id).padStart(4, "0")}</bdi>
            </td>
            <td>
              <span className={"chip " + m.action}>
                {m.action === "issue"
                  ? t("صرف", "Issue")
                  : t("استرجاع", "Return")}
              </span>
            </td>
            <td>
              <Layers /> {name(m.project)}
            </td>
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
                  dateStyle: page === "home" ? undefined : "short",
                  timeStyle: "short",
                })}
              </bdi>
            </td>
            <td>
              <span className="chip ready">
                <Check />
                {t("تم التنفيذ", "Completed")}
              </span>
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
  const documents = new Map<string, Movement[]>();
  for (const m of moves)
    if (m.dispatch_id) {
      if (!documents.has(m.dispatch_id)) documents.set(m.dispatch_id, []);
      documents.get(m.dispatch_id)!.push(m);
    }
  const lines = documents.get(receipt);
  const first = lines?.[0];
  const shortage =
    sku === "RAD" &&
    packing.some(
      (n, i) =>
        n >
        (data.balances.find((b) => b.zone === zone && b.kind === i)?.qty ?? 0),
    );
  const last = moves.findLast((m) => m.serial === asset);
  const searchHits = assets.filter((a) => matches(a, q));
  const thumb = (k: string) =>
    k === "RAD" ? (
      <img className="thumb" src="/radio.webp" alt="" />
    ) : (
      category(k)
    );
  const draftKey = "packing-" + data.user.username;
  const logout = async () => {
    try {
      const r = await fetch("/api/session", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!r.ok) throw Error();
      sessionStorage.removeItem(draftKey);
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
          <div className="mobileLogo">
            <img src="/mark.webp" alt="SC" />
            Smart Channels
          </div>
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
        <main data-page={page}>
          <div className="row">
            <h1>{title}</h1>
            {page === "home" && (
              <select
                aria-label="Scope"
                value={scope}
                onChange={(e) => scopeTo(e.target.value)}
              >
                <option value="">{t("كل المستودعات", "All warehouses")}</option>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {city(z)}
                  </option>
                ))}
              </select>
            )}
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
              <nav className="mobileModes">
                {[
                  t("توزيع المخزون", "Distribution"),
                  t("حركة المخزون", "Activity"),
                  t("مستوى المخزون", "Levels"),
                ].map((v, i) => (
                  <button
                    key={v}
                    className={mode === i ? "active" : ""}
                    onClick={() => modeTo(i)}
                  >
                    {v}
                  </button>
                ))}
              </nav>
              <div className={"overview mode" + mode}>
                {metrics(scoped)}
                {bars(scoped)}
                <button
                  className="primary mobileScan"
                  onClick={() => lookup(true)}
                >
                  <ScanLine />
                  {t("مسح الباركود", "Scan barcode")}
                </button>
              </div>
              <div className="columns">
                <section>
                  <h2>
                    <TrendingUp />
                    {t("حركة المخزون", "Stock movements")}{" "}
                    <small>{t("آخر ٧ أيام", "Last 7 days")}</small>
                  </h2>
                  <Trend moves={recent} en={en} />
                </section>
                {stores(scoped)}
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
                {history(recent.slice(-3))}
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
          {["inventory", "stores", "audit"].includes(page) && (
            <Operations
              key={page}
              {...{ page, t, labels, data, sku, busy, load }}
            />
          )}
          {page === "reports" && (
            <>
              {!first && <MovementReport moves={moves} en={en} />}
              <section className="ops">
                <h3>{t("طباعة المستندات", "Print documents")}</h3>
                <select
                  value={receipt}
                  onChange={(e) => viewReceipt(e.target.value)}
                >
                  <option value="">
                    {t("اختر حركة مسجلة", "Select a posted batch")}
                  </option>
                  {[...documents].reverse().map(([id, [m]]) => (
                    <option value={id} key={id}>
                      {m.action === "issue"
                        ? t("صرف", "Issue")
                        : t("استرجاع", "Return")}{" "}
                      · {m.project} · {new Date(m.happened_at).toLocaleString()}{" "}
                      · {id.slice(0, 8)}
                    </option>
                  ))}
                </select>
                {first && lines && (
                  <>
                    <button onClick={() => window.print()}>
                      {t("طباعة / PDF", "Print / PDF")}
                    </button>
                    {createPortal(
                      <article className="slip" dir="ltr">
                        <QRCodeSVG value={"SCWMS:" + receipt} size={88} />
                        <h1>SC WMS · تدريب / Training</h1>
                        <h2>
                          {first.action === "issue"
                            ? "Issue · سند صرف"
                            : "Return · سند استلام"}
                        </h2>
                        <p>
                          {receipt} ·{" "}
                          {new Date(first.happened_at).toISOString()}
                        </p>
                        <p>
                          Warehouse / المستودع · {first.zone} — Project /
                          المشروع · {first.project}
                        </p>
                        {first.recipient && (
                          <p>
                            Recipient / المستلم · <bdi>{first.recipient}</bdi>
                          </p>
                        )}
                        <p>Devices / الأجهزة · {lines.length}</p>
                        <ol>
                          {lines.map((m) => (
                            <li key={m.id}>{m.serial}</li>
                          ))}
                        </ol>
                        {first.packing?.map((n, i) => (
                          <p key={i}>
                            {
                              [
                                "Battery بطارية",
                                "Antenna هوائي",
                                "Charger شاحن",
                                "Headset سماعة",
                              ][i]
                            }{" "}
                            · {n}
                          </p>
                        ))}
                        <br />
                        Released by / المسلم ____________ Received by / المستلم
                        ____________
                      </article>,
                      document.body,
                    )}
                  </>
                )}
              </section>
              {first?.action === "issue" && first.packing && (
                <section className="ops">
                  <h3>
                    {t("إرجاع ملحقات السند", "Return issued accessories")}
                  </h3>
                  {first.packing.map((n, kind) => {
                    const previous =
                      data.received.find(
                        (r) => r.ref === receipt && r.kind === kind,
                      )?.qty || 0;
                    return (
                      n > 0 && (
                        <form
                          key={receipt + kind + previous}
                          onSubmit={(e) => {
                            e.preventDefault();
                            void load({
                              id: crypto.randomUUID(),
                              action: "receive",
                              reference: receipt,
                              kind,
                              previous,
                              zone: first.zone,
                              qty: Number(
                                new FormData(e.currentTarget).get("qty"),
                              ),
                            });
                          }}
                        >
                          <label>
                            {labels[kind]} · {previous}/{n}{" "}
                            {previous < n && (
                              <input
                                type="number"
                                min={1}
                                max={n - previous}
                                name="qty"
                                required
                              />
                            )}
                          </label>
                          {previous < n && (
                            <button disabled={busy}>
                              {t("استلام", "Receive")}
                            </button>
                          )}
                        </form>
                      )
                    );
                  })}
                </section>
              )}
              <section className="ops">
                <h3>{t("مراجعة محاضر الجرد", "Count review")}</h3>
                {data.events?.map(
                  (e) =>
                    e.payload.action === "count" && (
                      <article key={e.id}>
                        <p>
                          {e.username} · {e.payload.zone} · {e.payload.sku} ·{" "}
                          {new Date(e.recorded_at).toLocaleString(lang)}
                        </p>
                        <p>
                          {t("ناقص", "Missing")}{" "}
                          {e.payload.missing.join(", ") || "—"} ·{" "}
                          {t("زائد", "Extra")}{" "}
                          {e.payload.extra.join(", ") || "—"}
                        </p>
                        {e.decision != null ? (
                          e.decision ? (
                            t("معتمد", "Approved")
                          ) : (
                            t("مرفوض", "Rejected")
                          )
                        ) : data.user.role !== "storekeeper" &&
                          e.username !== data.user.username ? (
                          <form
                            onSubmit={(ev) => {
                              ev.preventDefault();
                              void load({
                                id: crypto.randomUUID(),
                                action: "review",
                                zone: e.payload.zone,
                                reference: e.id,
                                approved:
                                  (
                                    ev.nativeEvent as SubmitEvent
                                  ).submitter?.getAttribute("value") === "yes",
                                reason: new FormData(ev.currentTarget).get(
                                  "reason",
                                ),
                              });
                            }}
                          >
                            <label>
                              {t(
                                "السبب · القرار لا يغيّر الرصيد",
                                "Reason · decision does not change stock",
                              )}
                              <input required maxLength={300} name="reason" />
                            </label>
                            <button disabled={busy} value="yes">
                              {t("اعتماد", "Approve")}
                            </button>
                            <button disabled={busy} value="no">
                              {t("رفض", "Reject")}
                            </button>
                          </form>
                        ) : (
                          t("قيد المراجعة", "Pending")
                        )}
                      </article>
                    ),
                )}
              </section>
              <section>
                <h3>{t("سجل العمليات", "Activity log")}</h3>
                {data.activity.map(
                  ({ id, username, recorded_at, payload: p }) => (
                    <p key={id}>
                      {new Date(recorded_at).toLocaleString(lang)} · {username}{" "}
                      · {p.zone} ·{" "}
                      {t(
                        (
                          {
                            receive: "استلام",
                            review: "مراجعة",
                            transfer: "تحويل",
                            reserve: "حجز",
                            release: "فك الحجز",
                            locate: "الموقع",
                          } as Record<string, string>
                        )[p.action],
                        p.action,
                      )}{" "}
                      · <bdi>{p.serial || p.reference}</bdi>{" "}
                      {p.value || p.reason || p.qty}
                    </p>
                  ),
                )}
              </section>
              <section>{history(moves)}</section>
            </>
          )}
          {page === "inventory" && (
            <>
              <nav>
                <button
                  className={catalog ? "active" : ""}
                  onClick={() => catalogTo(true)}
                >
                  <Layers />
                  {t("الأصناف", "Products")}
                </button>
                <button
                  className={!catalog ? "active" : ""}
                  onClick={() => catalogTo(false)}
                >
                  <Monitor />
                  {t("الأجهزة", "Devices")}
                </button>
              </nav>
              {catalog ? (
                <section>
                  {products.map((p) => (
                    <button
                      className="catalog"
                      key={p.sku}
                      onClick={() => details(p.sku)}
                    >
                      {thumb(p.sku)}
                      {p[lang]} · {assets.filter((a) => a.sku === p.sku).length}
                    </button>
                  ))}
                </section>
              ) : (
                <>
                  <section className="filters">
                    <label>
                      {t("التصنيف", "Category")}
                      <select
                        aria-label="Category"
                        value={kind}
                        onChange={(e) => {
                          filterKind(e.target.value);
                          jump(0);
                        }}
                      >
                        <option value="">
                          {t("كل التصنيفات", "All categories")}
                        </option>
                        {products.map((p) => (
                          <option key={p.sku} value={p.sku}>
                            {p[lang]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <input
                      type="search"
                      value={term}
                      placeholder={t("بحث عن جهاز", "Find device")}
                      onChange={(e) => {
                        find(e.target.value);
                        jump(0);
                      }}
                    />
                    <label>
                      {t("المستودع", "Warehouse")}
                      <select
                        value={wh}
                        onChange={(e) => {
                          filterWh(e.target.value);
                          jump(0);
                        }}
                      >
                        <option value="">
                          {t("كل المواقع", "All locations")}
                        </option>
                        {zones.map((z) => (
                          <option value={z} key={z}>
                            {city(z)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {t("الحالة", "Status")}
                      <select
                        value={status}
                        onChange={(e) => {
                          filterStatus(e.target.value);
                          jump(0);
                        }}
                      >
                        <option value="">
                          {t("كل الحالات", "All states")}
                        </option>
                        {Object.entries(states).map(([k, v]) => (
                          <option value={k} key={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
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
                      subset
                        .slice(pg * pageSize, (pg + 1) * pageSize)
                        .map((a) => (
                          <tr key={a.serial}>
                            <td>
                              <div className="tools">
                                <input
                                  type="checkbox"
                                  aria-label={a.serial}
                                  checked={marked.includes(a.serial)}
                                  onChange={(e) =>
                                    mark(
                                      e.target.checked
                                        ? [...marked, a.serial]
                                        : marked.filter((x) => x !== a.serial),
                                    )
                                  }
                                />
                                <button onClick={() => details(a.sku)}>
                                  {thumb(a.sku)}
                                  {productName(a.sku)}
                                </button>
                              </div>
                            </td>
                            <td>
                              <bdi>{a.serial}</bdi>
                            </td>
                            <td>
                              <MapPin /> {where(a)}
                            </td>
                            <td>
                              <span className={"chip " + stateOf(a)}>
                                {states[stateOf(a)]}
                              </span>
                            </td>
                            <td>
                              <button
                                aria-label={t("التفاصيل", "Details")}
                                onClick={() => view(a)}
                              >
                                <Ellipsis />
                              </button>
                            </td>
                          </tr>
                        )),
                    )}
                    <div className="row">
                      <button disabled={!pg} onClick={() => jump(pg - 1)}>
                        {t("السابق", "Prev")}
                      </button>
                      {Array.from(
                        {
                          length: Math.min(
                            5,
                            Math.ceil(subset.length / pageSize),
                          ),
                        },
                        (_, i) =>
                          i +
                          Math.max(
                            0,
                            Math.min(
                              pg - 2,
                              Math.ceil(subset.length / pageSize) - 5,
                            ),
                          ),
                      ).map((n) => (
                        <button
                          key={n}
                          className={pg === n ? "active" : ""}
                          onClick={() => jump(n)}
                        >
                          {n + 1}
                        </button>
                      ))}{" "}
                      {subset.length} {t("نتيجة", "results")}
                      <select
                        aria-label="Rows"
                        value={pageSize}
                        onChange={(e) => {
                          sizeTo(+e.target.value);
                          jump(0);
                        }}
                      >
                        {[7, 25, 50, 100, 350].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                      {marked.length > 0 && (
                        <button
                          onClick={() => {
                            const url = URL.createObjectURL(
                              new Blob([marked.join("\n")]),
                            );
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = "serials.txt";
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          {t("تنزيل", "Export")} ({marked.length})
                        </button>
                      )}
                      <button
                        disabled={subset.length <= (pg + 1) * pageSize}
                        onClick={() => jump(pg + 1)}
                      >
                        {t("التالي", "Next")}
                      </button>
                    </div>
                  </section>
                </>
              )}
            </>
          )}
          {page === "audit" && (
            <>
              {picker}
              {bars(stock, sku)}
              {allocation()}
            </>
          )}
          {["projects", "detail", "custody"].includes(page) && (
            <>
              {page !== "detail" && picker}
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
                      <UserPlus />
                      {t("إضافة إلى عهدة", "Add to custody")}
                    </button>
                  </div>
                  {metrics(stock, sku)}
                </div>
              </section>
              <nav>
                <button
                  className={!deviceTab ? "active" : ""}
                  onClick={() => devicesTo(false)}
                >
                  <History />
                  {t("سجل الحركات", "Movements")}
                </button>
                <button
                  className={deviceTab ? "active" : ""}
                  onClick={() => devicesTo(true)}
                >
                  <Radio />
                  {t("الأجهزة", "Devices")}
                </button>
              </nav>
              {deviceTab ? (
                <section className="list">
                  {stock.map((a) => (
                    <button key={a.serial} onClick={() => view(a)}>
                      {a.serial} · {where(a)} · {states[stateOf(a)]}
                    </button>
                  ))}
                </section>
              ) : (
                <>
                  <div className="columns">
                    {bars(stock, sku)}
                    {allocation()}
                  </div>
                  {page === "detail" && <section>{history(log)}</section>}
                </>
              )}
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
          {navigation.slice(0, 3)}
          {navigation[6]}
          <button onClick={() => toggle(true)}>
            <Menu />
            {t("المزيد", "More")}
          </button>
        </nav>
      </div>
      {popup && (
        <dialog
          className={
            "popup-" +
            popup +
            (popup === "scan" && q && searchHits.length === 1 ? " matched" : "")
          }
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              show("");
            }
          }}
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show("")}
        >
          <div className="row">
            <h2>
              {popup === "settings"
                ? t("الإعدادات", "Settings")
                : popup === "scan"
                  ? t("مسح الباركود", "Scan barcode")
                  : popup === "asset"
                    ? t("تفاصيل الجهاز", "Device details")
                    : t("البحث الموحد", "Global search")}
            </h2>
            <button aria-label="Close" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {popup === "settings" ? (
            <div className="tools">
              <button onClick={() => theme(!dark)}>
                <Moon />
                {t("المظهر", "Theme")}
              </button>
              <button onClick={() => language(!en)}>{t("EN", "عربي")}</button>
              {data.user.role !== "storekeeper" && (
                <Accounts en={en} self={data.user.username} />
              )}
              <button onClick={logout}>
                <LogOut />
                {t("خروج", "Exit")}
              </button>
            </div>
          ) : popup === "asset" && current ? (
            <>
              <h2>
                {category(current.sku)} {productName(current.sku)}{" "}
                <bdi>{current.serial}</bdi>{" "}
                <QRCodeSVG size={96} value={current.serial} marginSize={4} />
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
                  current.condition === "ready" &&
                  (!held(current) || current.held_for === project) && (
                    <button
                      className="primary"
                      onClick={() => issue(current.sku, current)}
                    >
                      {t("صرف", "Issue")}
                    </button>
                  )
                )}
              </div>
              {current.zone && (
                <section className="ops">
                  <form
                    key={asset + ":" + current.stock_revision}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget),
                        action = (
                          e.nativeEvent as SubmitEvent
                        ).submitter?.getAttribute("value");
                      const end = String(f.get("until") || "");
                      if (action === "reserve" && !end) return;
                      await load({
                        action,
                        id: crypto.randomUUID(),
                        serial: asset,
                        zone: current.zone,
                        revision: current.stock_revision,
                        value:
                          action === "locate"
                            ? f.get("bin")
                            : action === "transfer"
                              ? current.zone === "RUH"
                                ? "JED"
                                : "RUH"
                              : action === "release"
                                ? current.held_for
                                : f.get("target"),
                        until:
                          action === "reserve"
                            ? new Date(end).toISOString()
                            : undefined,
                      });
                    }}
                  >
                    <label>
                      {t("الممر / الرف / الخانة", "Aisle / shelf / bin")}
                      <input
                        name="bin"
                        maxLength={96}
                        defaultValue={current.bin_path || ""}
                      />
                    </label>
                    <button disabled={busy} value="locate">
                      {t("حفظ الموقع", "Save location")}
                    </button>
                    {held(current) ? (
                      <>
                        <p>
                          {name(current.held_for!)} ·{" "}
                          {new Date(current.held_until!).toLocaleString(lang)}
                        </p>
                        <button disabled={busy} value="release">
                          {t("فك الحجز", "Release reservation")}
                        </button>
                      </>
                    ) : (
                      current.condition === "ready" && (
                        <>
                          <label>
                            {t("المشروع", "Project")}
                            <select name="target">
                              {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p[lang]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            {t("الحجز حتى", "Reserve until")}
                            <input name="until" type="datetime-local" />
                          </label>
                          <button disabled={busy} value="reserve">
                            {t("حجز", "Reserve")}
                          </button>
                          {!data.user.scope_zone && (
                            <button disabled={busy} value="transfer">
                              {t("تحويل إلى", "Transfer to")}{" "}
                              {city(current.zone === "RUH" ? "JED" : "RUH")}
                            </button>
                          )}
                        </>
                      )
                    )}
                  </form>
                </section>
              )}
              {current.zone && current.condition !== "ready" && (
                <section className="ops">
                  <form
                    key={asset + current.service_revision}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      await load({
                        id: crypto.randomUUID(),
                        action: "service",
                        serial: asset,
                        zone: current.zone,
                        revision: current.service_revision,
                        from: current.condition,
                        to: form.get("decision"),
                        note: form.get("note"),
                        handler: form.get("handler") ?? "",
                      });
                    }}
                  >
                    <fieldset disabled={busy}>
                      <label>
                        {t("قرار الفحص والصيانة", "Service decision")}
                        <select name="decision" required defaultValue="">
                          <option value="" disabled>
                            {t("اختر القرار", "Choose decision")}
                          </option>
                          {current.condition === "repair" ? (
                            <option value="inspection">
                              {t(
                                "استلام من الصيانة لإعادة الفحص",
                                "Receive for reinspection",
                              )}
                            </option>
                          ) : (
                            <>
                              <option value="ready">
                                {t(
                                  "اجتاز الفحص وإتاحة للصرف",
                                  "Pass inspection and release",
                                )}
                              </option>
                              <option value="repair">
                                {t("إرسال للصيانة", "Send for repair")}
                              </option>
                            </>
                          )}
                        </select>
                      </label>
                      <label>
                        {t(
                          "العطل أو نتيجة الفحص والإصلاح",
                          "Fault or inspection and repair outcome",
                        )}
                        <textarea name="note" required maxLength={500} />
                      </label>
                      <label>
                        {t(
                          "اسم مسؤول التسليم (مطلوب للصيانة)",
                          "Handed over by (required for repairs)",
                        )}
                        <input
                          name="handler"
                          maxLength={120}
                          required={current.condition === "repair"}
                        />
                      </label>
                      <button className="primary">
                        {t("تسجيل القرار", "Record decision")}
                      </button>
                      {error && (
                        <p role="alert">
                          {t(
                            "راجع البيانات واسم مسؤول التسليم وحدّث الجهاز.",
                            "Check details and handover name, then refresh the device.",
                          )}
                        </p>
                      )}
                    </fieldset>
                  </form>
                </section>
              )}
              {data.services
                .filter((e) => e.payload.serial === asset)
                .map(({ id, username, recorded_at, payload: p }) => (
                  <article key={id} style={{ overflowWrap: "anywhere" }}>
                    <strong>
                      {states[p.from]} {en ? "→" : "←"} {states[p.to]}
                    </strong>
                    <p>
                      {city(p.zone)} · {username} ·{" "}
                      {new Date(recorded_at).toLocaleString(lang)}
                    </p>
                    <p>{p.note}</p>
                    {p.handler && (
                      <p>
                        {t("مسؤول التسليم", "Handover")} · {p.handler}
                      </p>
                    )}
                  </article>
                ))}
              {history(moves.filter((m) => m.serial === asset))}
            </>
          ) : (
            <>
              {popup === "scan" && (
                <Scanner
                  en={en}
                  accept={(s) => {
                    if (s.startsWith("SCWMS:") && documents.has(s.slice(6))) {
                      show("");
                      navigate("reports");
                      viewReceipt(s.slice(6));
                      return;
                    }
                    const a = assets.find(
                      (a) => a.serial === s || a.imei === s,
                    );
                    if (a) search(a.serial);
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
                  autoFocus={popup !== "scan"}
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
                  ["custody", t("العهد", "Custody")],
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
                  tab !== "custody" &&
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
                  searchHits
                    .filter((a) => tab !== "custody" || a.project)
                    .map((a) =>
                      q.trim() && searchHits.length <= 5 ? (
                        <article key={a.serial}>
                          <div className="tools">
                            {thumb(a.sku)}
                            <div>
                              <h2>
                                {productName(a.sku)}{" "}
                                <span className={"chip " + stateOf(a)}>
                                  {states[stateOf(a)]}
                                </span>
                              </h2>
                              {t("الرقم التسلسلي", "Serial")} ·{" "}
                              <bdi>{a.serial}</bdi>
                            </div>
                          </div>
                          <p>
                            <Layers /> {where(a)} · {t("آخر حركة", "Last move")}{" "}
                            ·{" "}
                            {(
                              {
                                issue: t("صرف", "Issue"),
                                return: t("استرجاع", "Return"),
                              } as Record<string, string>
                            )[
                              moves.findLast((m) => m.serial === a.serial)
                                ?.action || ""
                            ] || "—"}
                          </p>
                          <div className="tools">
                            <button className="primary" onClick={() => view(a)}>
                              <Monitor />
                              {t("عرض الجهاز", "View device")}
                            </button>
                            {a.project && (
                              <button
                                onClick={() => {
                                  show("");
                                  select(a.sku);
                                  start("return", a.project!);
                                  check([a.serial]);
                                }}
                              >
                                {t("فتح العهدة", "Open custody")}
                              </button>
                            )}
                          </div>
                        </article>
                      ) : (
                        <button key={a.serial} onClick={() => view(a)}>
                          <bdi>{a.serial}</bdi> · {where(a)}{" "}
                          <span className={"chip " + stateOf(a)}>
                            {states[stateOf(a)]}
                          </span>
                        </button>
                      ),
                    )}
              </div>
            </>
          )}
        </dialog>
      )}
      {action && (
        <dialog
          className={returning ? "returnForm" : "issueForm"}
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
              <Tag />
              {returning
                ? t("استرجاع عهدة", "Return custody")
                : t("إنشاء عهدة", "Create custody")}
            </h2>
            <button aria-label="Close" disabled={busy} onClick={() => open("")}>
              <X />
            </button>
          </div>
          <fieldset disabled={busy}>
            {!review && (
              <div className="fields">
                <label>
                  {t("المشروع", "Project")}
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
                </label>
                <label>
                  {returning
                    ? t("وجهة الاسترجاع", "Destination")
                    : t("المستودع", "Warehouse")}
                  <select
                    aria-label="Warehouse"
                    value={zone}
                    onChange={(e) => {
                      locate(e.target.value);
                      if (!returning) check([]);
                    }}
                  >
                    {zones.map((z) => (
                      <option key={z} value={z}>
                        {city(z)}
                      </option>
                    ))}
                  </select>
                </label>
                {!returning && (
                  <label>
                    {t("المستلم", "Recipient")}
                    <input
                      value={receiver}
                      maxLength={120}
                      placeholder={t("اسم المستلم", "Recipient")}
                      onChange={(e) => receive(e.target.value)}
                    />
                  </label>
                )}
              </div>
            )}
            {items.length > 0 && (
              <div className="row chosen">
                {thumb(sku)}
                <strong>
                  {product[lang]} · {items.length}
                </strong>
                <bdi>
                  {items[0]} {items.length > 1 ? " +" + (items.length - 1) : ""}
                </bdi>
                {!review && (
                  <button onClick={() => check([])} aria-label="Clear">
                    <Trash2 />
                  </button>
                )}
              </div>
            )}
            {!review && (
              <details
                key={action + sku}
                ref={(el) => {
                  if (el && !el.dataset.ready) {
                    el.open = !items.length;
                    el.dataset.ready = "1";
                  }
                }}
              >
                <summary>
                  {t("أضف منتجًا أو امسح الرمز", "Add product or scan code")} ·{" "}
                  {items.length}
                </summary>{" "}
                <div className="search">
                  <ScanLine />
                  <input
                    placeholder={t("تصفية بالرقم", "Filter serial")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const a = eligible.find(
                          (a) =>
                            a.serial === filter.trim().toUpperCase() ||
                            a.imei === filter.trim(),
                        );
                        if (a) {
                          check([...new Set([...items, a.serial])]);
                          narrow("");
                        }
                      }
                    }}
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
                    .filter(
                      (a) =>
                        a.serial.includes(filter.trim().toUpperCase()) ||
                        a.imei?.includes(filter.trim()),
                    )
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
              </details>
            )}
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
                {review && <strong>{receiver}</strong>}{" "}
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
                        <>
                          <button onClick={() => edit([0, 0, 0, 0])}>
                            {t("بدون ملحقات", "No accessories")}
                          </button>
                          <button onClick={() => edit([])}>
                            {t("استعادة الافتراضي", "Reset")}
                          </button>
                        </>
                      )}
                    </div>
                    {labels.map((l, i) => (
                      <div key={l} className="row accessory">
                        <span>
                          {
                            [
                              <Battery key="b" />,
                              <Antenna key="a" />,
                              <Plug key="p" />,
                              <Headphones key="h" />,
                            ][i]
                          }{" "}
                          {l} ·{" "}
                          {
                            data.balances.find(
                              (b) => b.zone === zone && b.kind === i,
                            )?.qty
                          }
                        </span>
                        <div className="tools">
                          <button
                            disabled={review || packing[i] <= 0}
                            aria-label={"Minus " + i}
                            onClick={() =>
                              edit(
                                labels.map((_, j) =>
                                  i === j
                                    ? packing[i] - 1
                                    : (custom[j] ?? null),
                                ),
                              )
                            }
                          >
                            <Minus />
                          </button>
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
                          <button
                            disabled={review || packing[i] >= 10000}
                            aria-label={"Plus " + i}
                            onClick={() =>
                              edit(
                                labels.map((_, j) =>
                                  i === j
                                    ? packing[i] + 1
                                    : (custom[j] ?? null),
                                ),
                              )
                            }
                          >
                            <Plus />
                          </button>
                        </div>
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
            {returning ? (
              <div className="row chosen">
                {t("حالة العهدة", "Return status")}
                <span className="chip inspection">{states.inspection}</span>
              </div>
            ) : (
              <div className="row chosen">
                <b>
                  <Layers /> {t("إجمالي القطع", "Total pieces")} ·{" "}
                  {items.length + packing.reduce((a, b) => a + b, 0)}
                </b>
                {!review && (
                  <>
                    <button
                      onClick={() => {
                        sessionStorage.setItem(
                          draftKey,
                          JSON.stringify({
                            sku,
                            project,
                            zone,
                            receiver,
                            items,
                            custom,
                          }),
                        );
                        save(true);
                      }}
                    >
                      <Save />
                      {saved
                        ? t("تم حفظ نسخة", "Snapshot saved")
                        : t("حفظ المسودة", "Save draft")}
                    </button>
                    {typeof window !== "undefined" &&
                      sessionStorage.getItem(draftKey) && (
                        <button
                          onClick={() => {
                            const d = JSON.parse(
                              sessionStorage.getItem(draftKey)!,
                            );
                            select(d.sku);
                            pick(d.project);
                            locate(data.user.scope_zone || d.zone);
                            receive(d.receiver);
                            edit(d.custom);
                            check(
                              d.items.filter((id: string) =>
                                assets.some(
                                  (a) =>
                                    a.serial === id &&
                                    a.zone === d.zone &&
                                    a.sku === d.sku &&
                                    stateOf(a) === "ready",
                                ),
                              ),
                            );
                          }}
                        >
                          {t("استعادة المسودة", "Restore draft")}
                        </button>
                      )}
                  </>
                )}
              </div>
            )}
            {review && (
              <button onClick={() => confirm(false)}>
                {t("تعديل", "Edit")}
              </button>
            )}
            {error && <p role="alert">{warning}</p>}
            {!returning && shortage && (
              <p role="alert">
                {t(
                  "رصيد الملحقات غير كافٍ. راجع المستودعات.",
                  "Insufficient accessories. Check Warehouses.",
                )}
              </p>
            )}
            <button
              disabled={
                (!returning && shortage) ||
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
