"use client";

export function MacroCard({ data, label }: { data: any; label: string }) {
  const t = data.targets;
  const av = data.avg;
  const rows = [
    {
      label: "Protein",
      avg: av.protein,
      target: t.protein,
      color: "#65d99a",
      lowIsBad: true,
    },
    {
      label: "Carbs",
      avg: av.carbs,
      target: t.carbs,
      color: "#e8c86e",
      lowIsBad: false,
    },
    {
      label: "Fat",
      avg: av.fat,
      target: t.fat,
      color: "#df9a72",
      lowIsBad: false,
    },
  ].map((r) => {
    const pct = Math.round((r.avg / r.target) * 100);
    const state = pct < 90 ? "under" : pct > 110 ? "over" : "on";
    const warn =
      (state === "under" && r.lowIsBad) || (state === "over" && !r.lowIsBad);
    return { ...r, pct, state, warn };
  });
  const worst = [...rows].sort(
    (a, b) => Math.abs(b.pct - 100) - Math.abs(a.pct - 100),
  )[0];
  const takeaway =
    Math.abs(worst.pct - 100) <= 10
      ? "Your macros are right on target."
      : `${worst.label} is averaging ${Math.abs(worst.pct - 100)}% ${worst.pct < 100 ? "under" : "over"} target.`;

  return (
    <div className="mt-4 rounded-2xl bg-white p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Macros vs target</h2>
        <span className="text-xs text-[#89968e]">daily avg · {label}</span>
      </div>
      <p className="mt-2 text-sm text-[#4f5f56]">{takeaway}</p>
      <div className="mt-4 space-y-4">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">{r.label}</span>
              <span className="tabular-nums text-[#718078]">
                <strong className="text-[#17231e]">{Math.round(r.avg)}g</strong>{" "}
                / {r.target}g
                <span
                  className={`ml-2 text-xs font-medium ${r.warn ? "text-[#b7791f]" : "text-[#208850]"}`}
                >
                  {r.state === "on"
                    ? "on target"
                    : r.state === "under"
                      ? `${100 - r.pct}% under`
                      : `${r.pct - 100}% over`}
                </span>
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-[#eef3ef]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, r.pct)}%`,
                  background: r.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
