"use client";
import { useEffect, useState } from "react";
import { getInsights, logWeight } from "@/lib/api/insights";
import { WeightChart } from "./WeightChart";
import { MacroCard } from "./MacroCard";

type Preset = 7 | 30 | 90 | "custom";

export function Insights({ refreshMe, notify }: any) {
  const today = new Date().toLocaleDateString("en-CA");
  const [preset, setPreset] = useState<Preset>(7);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today);
  const [data, setData] = useState<any>(null);
  const [kg, setKg] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const fmt = (d: string) =>
    new Date(d + "T00:00:00").toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  const daysAgo = (d: string) => (Date.parse(today) - Date.parse(d)) / 864e5;
  const customOk =
    from !== "" &&
    to !== "" &&
    from <= to &&
    to <= today &&
    daysAgo(from) <= 364;
  const key =
    preset === "custom" ? (customOk ? `${from}|${to}` : null) : String(preset);

  const load = async () => {
    try {
      setData(
        await getInsights(
          preset === "custom" ? { from, to } : { range: preset },
        ),
      );
    } catch (e: any) {
      notify(e.message ?? "Couldn't load insights");
    }
  };
  useEffect(() => {
    if (!key) return;
    setData(null);
    load();
  }, [key]);

  const addWeight = async () => {
    const v = Number(kg);
    if (!(v >= 30 && v <= 300) || busy) return;
    setBusy(true);
    try {
      await logWeight(v);
      setKg("");
      setEditing(false);
      notify("Weight logged");
      await Promise.all([load(), refreshMe()]);
    } catch (e: any) {
      notify(e.message ?? "Couldn't save weight");
    } finally {
      setBusy(false);
    }
  };

  const days: any[] = data?.days ?? [];
  const target = data?.targets?.kcal ?? 2000;
  const maxK = Math.max(target * 1.3, ...days.map((d) => d.kcal), 1);
  const label = data
    ? preset === "custom"
      ? `${fmt(data.from)} – ${fmt(data.to)}`
      : `last ${preset} days`
    : "";

  const allW: any[] = data?.weight?.points ?? [];
  const wp = data
    ? allW.filter((p) => p.date >= data.from && p.date <= data.to)
    : [];
  const latestW = allW[allW.length - 1];
  const prevW = allW[allW.length - 2];
  const sinceLast =
    latestW && prevW ? Math.round((latestW.kg - prevW.kg) * 10) / 10 : null;
  const todayEntry = allW.find((p) => p.date === today);
  const showForm = !todayEntry || editing;
  const latestLabel = latestW
    ? latestW.date === today
      ? "today"
      : fmt(latestW.date)
    : "";

  const gaps: any[] = data && data.loggedDays >= 3 ? data.microGaps : [];
  const hasFocus = data && (gaps.length > 0 || data.notes.length > 0);

  return (
    <>
      <div className="pt-8">
        <p className="text-sm text-[#7b887f]">Your patterns</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Insights</h1>
      </div>

      <div className="mt-6 flex rounded-xl bg-white p-1 text-sm shadow-sm">
        {([7, 30, 90, "custom"] as const).map((p) => (
          <button
            key={p}
            onClick={() => {
              if (p === "custom" && !from)
                setFrom(
                  new Date(Date.now() - 29 * 864e5).toLocaleDateString("en-CA"),
                );
              setPreset(p);
            }}
            className={`flex-1 rounded-lg py-2 font-medium ${preset === p ? "bg-[#e2f5e7] text-[#208850]" : "text-[#89968e]"}`}
          >
            {p === "custom" ? "Custom" : `${p}d`}
          </button>
        ))}
      </div>
      {preset === "custom" && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="date"
            value={from}
            max={to || today}
            onChange={(e) => setFrom(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-xl border border-[#dce7de] bg-white px-3 text-sm outline-none focus:border-[#28a866]"
          />
          <span className="text-xs text-[#89968e]">to</span>
          <input
            type="date"
            value={to}
            min={from}
            max={today}
            onChange={(e) => setTo(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-xl border border-[#dce7de] bg-white px-3 text-sm outline-none focus:border-[#28a866]"
          />
        </div>
      )}
      {preset === "custom" && !customOk && (
        <p className="mt-2 text-xs text-[#89968e]">
          Pick a start and end date within the last year.
        </p>
      )}

      {!data ? (
        <p className="mt-10 text-center text-sm text-[#89968e]">
          {key ? "Loading…" : ""}
        </p>
      ) : (
        <>
          {data.loggedDays === 0 ? (
            <div className="mt-5 rounded-2xl bg-white p-6 text-sm text-[#718078]">
              No meals logged in this period. Log a few on Today and your
              insights will show up here.
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  [
                    "Protein",
                    `${Math.round(data.avg.protein)}g`,
                    `of ${data.targets.protein}g · avg/day`,
                  ],
                  ["Calories", data.avg.kcal.toLocaleString(), "avg/day"],
                  ["Streak", String(data.streak), "days"],
                ].map((x) => (
                  <div className="rounded-2xl bg-white p-3" key={x[0]}>
                    <div className="text-xs text-[#89968e]">{x[0]}</div>
                    <div className="mt-2 text-lg font-semibold tabular-nums">
                      {x[1]}
                    </div>
                    <div className="text-[10px] text-[#89968e]">{x[2]}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl bg-white p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-semibold">Calories</h2>
                  <span className="text-xs text-[#89968e]">
                    goal {target} · {label}
                  </span>
                </div>
                <div className="relative mt-5 flex h-32 items-end">
                  <div
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#9bb3a3]"
                    style={{ bottom: `${(target / maxK) * 100}%` }}
                  />
                  {days.map((d) => (
                    <div
                      key={d.date}
                      className="flex h-full flex-1 items-end"
                      style={{
                        padding: days.length > 60 ? "0 0.5px" : "0 1.5px",
                      }}
                      title={`${fmt(d.date)}: ${d.kcal} kcal`}
                    >
                      <div
                        className={`w-full rounded-t-sm ${!d.logged ? "bg-[#e6ece8]" : d.kcal > target * 1.05 ? "bg-[#e8b86e]" : "bg-[#72d69b]"}`}
                        style={{
                          height: d.logged
                            ? `${Math.max(4, (d.kcal / maxK) * 100)}%`
                            : "4%",
                        }}
                      />
                    </div>
                  ))}
                </div>
                {days.length <= 7 ? (
                  <div className="mt-2 flex">
                    {days.map((d) => (
                      <span
                        key={d.date}
                        className="flex-1 text-center text-[11px] text-[#718078]"
                      >
                        {new Date(d.date + "T00:00:00").toLocaleDateString(
                          undefined,
                          { weekday: "narrow" },
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 flex justify-between text-[11px] text-[#718078]">
                    <span>{fmt(days[0].date)}</span>
                    <span>{fmt(days[days.length - 1].date)}</span>
                  </div>
                )}
              </div>

              <MacroCard data={data} label={label} />
            </>
          )}

          <div className="mt-4 rounded-2xl bg-white p-5">
            <h2 className="text-sm font-medium text-[#718078]">
              Current weight
            </h2>
            {latestW ? (
              <>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tabular-nums tracking-tight">
                    {latestW.kg}
                  </span>
                  <span className="text-base text-[#718078]">kg</span>
                </div>
                <div className="mt-1 text-xs text-[#89968e]">
                  {latestLabel}
                  {sinceLast !== null && (
                    <span
                      className={
                        sinceLast <= 0 ? "text-[#208850]" : "text-[#b7791f]"
                      }
                    >
                      {" · "}
                      {sinceLast > 0 ? "+" : ""}
                      {sinceLast} kg since last weigh-in
                    </span>
                  )}
                </div>
                {data.targetCheck && (
                  <p className="mt-3 rounded-lg bg-[#eff8f0] px-3 py-2 text-xs text-[#3f5a49]">
                    {data.targetCheck}{" "}
                    <span className="text-[#89968e]">
                      (based on the last 3 weeks)
                    </span>
                  </p>
                )}
              </>
            ) : (
              <div className="mt-1 text-sm text-[#89968e]">
                No weigh-ins yet
              </div>
            )}

            {wp.length >= 1 ? (
              <WeightChart points={wp} start={data.from} end={data.to} />
            ) : latestW ? (
              <p className="mt-4 text-sm text-[#89968e]">
                No weigh-ins in this period.
              </p>
            ) : null}

            {showForm ? (
              <div className="mt-4 flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={kg}
                  onChange={(e) => setKg(e.target.value)}
                  placeholder={
                    editing
                      ? "Update today's weight (kg)"
                      : "Today's weight (kg)"
                  }
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[#dce7de] px-3 text-sm outline-none focus:border-[#28a866]"
                />
                <button
                  onClick={addWeight}
                  disabled={busy}
                  className="min-h-11 rounded-xl bg-[#1e9b59] px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Saving…" : editing ? "Update" : "Log"}
                </button>
                {editing && (
                  <button
                    onClick={() => {
                      setEditing(false);
                      setKg("");
                    }}
                    className="min-h-11 rounded-xl px-3 text-sm font-medium text-[#718078]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#eff8f0] px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-[#208850]">
                    ✓ Today&apos;s weigh-in logged
                  </div>
                  <div className="text-xs text-[#718078]">
                    {todayEntry.kg} kg · come back tomorrow
                  </div>
                </div>
                <button
                  onClick={() => {
                    setKg(String(todayEntry.kg));
                    setEditing(true);
                  }}
                  className="min-h-11 px-2 text-sm font-medium text-[#208850]"
                >
                  Edit
                </button>
              </div>
            )}
          </div>

          {hasFocus && (
            <div className="mt-4 rounded-2xl bg-[#fff8e8] p-5">
              <h2 className="font-semibold text-[#6e603e]">Worth a look</h2>
              {data.notes.length > 0 && (
                <ul className="mt-3 space-y-2 text-sm leading-6 text-[#6e603e]">
                  {data.notes.map((n: string) => (
                    <li key={n}>• {n}</li>
                  ))}
                </ul>
              )}
              {gaps.length > 0 && (
                <div className="mt-4 border-t border-[#efe3c4] pt-3">
                  <div className="text-xs font-medium text-[#98762b]">
                    Low nutrients (estimated)
                  </div>
                  <div className="mt-2 space-y-2">
                    {gaps.map((m: any) => (
                      <div key={m.key} className="text-sm text-[#6e603e]">
                        <strong>{m.label}</strong>
                        <span className="text-[#98762b]">
                          {" "}
                          · {m.pct}% of daily need
                        </span>
                        <div className="text-xs text-[#98762b]">{m.tip}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
