export function Trend({
  moves,
  en,
}: {
  moves: { happened_at: string; action: string }[];
  en: boolean;
}) {
  const day = (date: Date) =>
    date.toLocaleDateString("sv-SE", { timeZone: "Asia/Riyadh" });
  const dates = Array.from(
    { length: 7 },
    (_, i) => new Date(Date.now() - (6 - i) * 86400000),
  );
  const index = new Map(dates.map((d, i) => [day(d), i]));
  const series = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  for (const m of moves) {
    const i = index.get(day(new Date(m.happened_at)));
    if (i !== undefined) series[m.action === "issue" ? 0 : 1][i]++;
  }
  const max = Math.max(4, Math.ceil(Math.max(...series.flat()) / 4) * 4);
  return (
    <div dir="ltr">
      <svg
        className="chart"
        viewBox="0 0 480 202"
        role="img"
        aria-label={en ? "Movements in the last 7 days" : "حركة آخر سبعة أيام"}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <path
              d={"M38 " + (164 - n * 36) + "h430"}
              stroke="var(--edge)"
              strokeDasharray="4 3"
            />
            <text x="0" y={168 - n * 36}>
              {(max * n) / 4}
            </text>
          </g>
        ))}
        {series.map((s, i) => {
          const y = (v: number) => 164 - (144 * v) / max;
          const color = i ? "#a257df" : "#df087d";
          const curve = s.reduce(
            (path, v, j) =>
              j
                ? path +
                  " C" +
                  (5 + j * 70) +
                  " " +
                  y(s[j - 1]) +
                  " " +
                  (5 + j * 70) +
                  " " +
                  y(v) +
                  " " +
                  (40 + j * 70) +
                  " " +
                  y(v)
                : "M40 " + y(v),
            "",
          );
          const gradient = "movement" + i;
          return (
            <g key={i}>
              <defs>
                <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor={color} stopOpacity=".4" />
                  <stop offset="1" stopColor={color} stopOpacity=".03" />
                </linearGradient>
              </defs>
              <path
                d={curve + " L460 164 H40Z"}
                fill={"url(#" + gradient + ")"}
              />
              <path d={curve} fill="none" stroke={color} strokeWidth="3" />
              {s.map((v, j) => (
                <circle
                  key={j}
                  cx={40 + j * 70}
                  cy={y(v)}
                  r={i ? 3 : 5}
                  fill="var(--paper)"
                  stroke={color}
                  strokeWidth="2"
                >
                  <title>
                    {dates[j].toLocaleDateString()} · {v}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}
        {dates.map((d, i) => (
          <text key={i} textAnchor="middle" x={40 + i * 70} y="193">
            {d.toLocaleDateString(en ? "en-GB" : "ar-SA", {
              weekday: "short",
              timeZone: "Asia/Riyadh",
            })}
          </text>
        ))}
      </svg>
      <div className="legend">
        <span>● {en ? "Issued" : "صرف"}</span>
        <span>● {en ? "Returned" : "استرجاع"}</span>
      </div>
    </div>
  );
}
