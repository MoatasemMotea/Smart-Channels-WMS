import { useState } from "react";
import type { Snapshot } from "../lib/demo";
type Entry = Snapshot["moves"][number] & { happened_at: string };
export default function MovementReport({
  moves,
  en,
}: {
  moves: Entry[];
  en: boolean;
}) {
  const [start, from] = useState(""),
    [end, to] = useState(""),
    [error, warn] = useState(false);
  const t = (ar: string, eng: string) => (en ? eng : ar);
  const rows = moves.filter((m) => {
    const day = new Date(Date.parse(m.happened_at) + 10800000)
      .toISOString()
      .slice(0, 10);
    return (!start || day >= start) && (!end || day <= end);
  });
  const sheet = [
    en
      ? ["Time (UTC)", "Device", "Warehouse", "Project", "Action"]
      : ["الوقت العالمي", "الجهاز", "المستودع", "المشروع", "الحركة"],
    ...rows.map((m) => [
      m.happened_at,
      m.serial,
      m.zone,
      m.project,
      m.action === "issue" ? t("صرف", "Issue") : t("إرجاع", "Return"),
    ]),
  ];
  async function download(excel: boolean) {
    warn(false);
    try {
      const blob = excel
        ? await (
            await import("write-excel-file/universal")
          )
            .default(sheet)
            .toBlob()
        : new Blob(
            [
              "\uFEFF",
              sheet
                .map((row) =>
                  row
                    .map(
                      (x) =>
                        '"' +
                        (/^[=+@\-\t\r]/.test(x) ? "'" : "") +
                        x.replaceAll('"', '""') +
                        '"',
                    )
                    .join(","),
                )
                .join("\r\n"),
            ],
            { type: "text/csv;charset=utf-8" },
          );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "SC-WMS." + (excel ? "xlsx" : "csv");
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      warn(true);
    }
  }
  return (
    <section className="ops">
      <h3>
        {t("حركات العهد · توقيت الرياض", "Custody movements · Riyadh dates")} (
        {rows.length})
      </h3>
      <label>
        {t("من", "From")}
        <input
          type="date"
          value={start}
          max={end}
          onChange={(e) => from(e.target.value)}
        />
      </label>
      <label>
        {t("إلى", "To")}
        <input
          type="date"
          value={end}
          min={start}
          onChange={(e) => to(e.target.value)}
        />
      </label>
      <button disabled={!rows.length} onClick={() => download(true)}>
        Excel
      </button>
      <button disabled={!rows.length} onClick={() => download(false)}>
        CSV
      </button>
      <button disabled={!rows.length} onClick={() => window.print()}>
        {t("طباعة التقرير", "Print report")} / PDF
      </button>
      {error && <span role="alert">{t("تعذر التصدير", "Export failed")}</span>}
      <table className="movement-print">
        <caption>
          Smart Channels · {t("حركات العهد", "Custody movements")}
        </caption>
        <thead>
          <tr>
            {sheet[0].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.slice(1).map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td key={j}>
                  <bdi>{x}</bdi>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
