"use client";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { applyAdaptiveTargets, getInsights, logWeight } from "@/lib/api/insights";
import { DAY_TYPE_META, normalizeDayType } from "@/lib/dayTypes";
import { buildWeekly } from "@/lib/weekly";
import { WeightChart } from "./WeightChart";
import { MacroCard } from "./MacroCard";
import { DayTypeIcon } from "./DayTypeIcon";

type Preset = 7 | 30 | 90 | "custom";

const shiftDate = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
const fmtNum = (n: number) => Math.round(n).toLocaleString();

export function Insights({ refreshMe, notify }: any) {
  const today = new Date().toLocaleDateString("en-CA");
  const [preset, setPreset] = useState<Preset>(7);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today);
  const [data, setData] = useState<any>(null);
  const [kg, setKg] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [dismissed, setDismissed] = useState<{ until: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("fork8:adaptive-dismissed");
      if (raw) setDismissed(JSON.parse(raw));
    } catch {}
  }, []);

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
  const avgKcal = data?.avg?.kcal ?? 0;
  const avgProtein = data?.avg?.protein ?? 0;
  const avgCarbs = data?.avg?.carbs ?? 0;
  const avgFat = data?.avg?.fat ?? 0;
  // Weekly goal uses the same scope as the Today page's "This week" strip:
  // logged days plus today/future days in the current Mon–Sun week.
  // (buildWeekly from lib/weekly enforces the logged-day-only budget rule.)
  const loggedDayRows = days
    .filter((d: any) => d.logged)
    .map((d: any) => ({
      day: d.date ?? d.day,
      kcal: d.kcal ?? 0,
      protein: d.protein ?? 0,
      carbs: d.carbs ?? 0,
      fat: d.fat ?? 0,
    }));
  const dtMap: Record<string, string> = {};
  for (const d of days) dtMap[d.date ?? d.day] = d.dayType;
  const t = data?.targets ?? {};
  const week = buildWeekly({
    today,
    dayRows: loggedDayRows,
    targets: {
      kcal: t.kcal ?? 2000,
      proteinG: t.proteinG ?? t.protein ?? 0,
      carbsG: t.carbsG ?? t.carbs ?? 0,
      fatG: t.fatG ?? t.fat ?? 0,
    },
    dayTypes: dtMap,
  });
  const weeklyTarget = week.budget.kcal;
  const weeklyConsumed = week.consumed.kcal;
  const weeklyLeft = week.remaining.kcal;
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

  const adaptive = data?.adaptive;
  const suggestion = adaptive?.status === "suggest" ? adaptive : null;
  const showAdaptive = !!suggestion && !(dismissed && dismissed.until >= today);
  const applyAdaptive = async () => {
    if (!suggestion || applying) return;
    setApplying(true);
    try {
      await applyAdaptiveTargets(suggestion.suggested);
      notify("Targets updated");
      await Promise.all([load(), refreshMe()]);
    } catch (e: any) {
      notify(e.message ?? "Couldn't update targets");
    } finally {
      setApplying(false);
    }
  };
  const dismissAdaptive = () => {
    const v = { until: shiftDate(today, 13) };
    try {
      localStorage.setItem("fork8:adaptive-dismissed", JSON.stringify(v));
    } catch {}
    setDismissed(v);
  };

  const targetWeight: number | null = data?.targetWeightKg ?? null;
  const goalToGo =
    targetWeight != null && latestW ? Math.round((latestW.kg - targetWeight) * 10) / 10 : null;
  const wk = data?.weight?.weeklyChangeKg as number | null | undefined;
  let projection: string | null = null;
  if (goalToGo != null && Math.abs(goalToGo) >= 0.05 && typeof wk === "number" && Math.abs(wk) >= 0.05) {
    const need = goalToGo > 0 ? -1 : 1;
    if (Math.sign(wk) === need) {
      const weeks = Math.abs(goalToGo / wk);
      if (weeks <= 104) {
        const d = new Date();
        d.setDate(d.getDate() + Math.round(weeks * 7));
        const w = Math.max(1, Math.round(weeks));
        projection = `At your recent pace (~${Math.abs(wk).toFixed(1)} kg/week), you'd reach your goal in about ${w} week${w === 1 ? "" : "s"} — around ${d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`;
      } else {
        projection = "At your recent pace, your goal is more than 2 years away — small consistent changes will speed this up.";
      }
    } else if (goalToGo * wk > 0) {
      projection = `At your recent pace (~${Math.abs(wk).toFixed(1)} kg/week), weight is moving away from your goal.`;
    }
  }

  const dayBarColor = (d: any) => {
    if (!d.logged) return "var(--surface3)";
    const dayTarget = d.dayTargetKcal ?? target;
    const over = d.kcal > dayTarget * 1.05;
    const t = normalizeDayType(d.dayType);
    if (over) return t === "mega_cheat" ? "var(--danger)" : "var(--coral)";
    if (t === "mega_cheat") return "var(--coral)";
    if (t === "cheat") return "var(--warning)";
    if (t === "light") return "var(--sky)";
    return "var(--brand)";
  };
  const dayTypeSummary = data?.dayTypeSummary;
  const hasSpecialDays =
    !!dayTypeSummary &&
    (dayTypeSummary.light ?? 0) + (dayTypeSummary.cheat ?? 0) + (dayTypeSummary.mega_cheat ?? 0) > 0;

  return (
    <>
      <div className="pt-8">
        <p className="text-sm text-muted">Your patterns</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Insights</h1>
      </div>

      <div className="mt-6 flex rounded-xl bg-surface p-1 text-sm shadow-sm">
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
            className={`flex-1 rounded-lg py-2 font-medium ${preset === p ? "bg-brandsoft text-brandstrong" : "text-muted"}`}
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
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-brand"
          />
          <span className="text-xs text-muted">to</span>
          <input
            type="date"
            value={to}
            min={from}
            max={today}
            onChange={(e) => setTo(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-brand"
          />
        </div>
      )}
      {preset === "custom" && !customOk && (
        <p className="mt-2 text-xs text-muted">
          Pick a start and end date within the last year.
        </p>
      )}

      {!data ? (
        <p className="mt-10 text-center text-sm text-muted">
          {key ? "Loading…" : ""}
        </p>
      ) : (
        <>
          {data.loggedDays === 0 ? (
            <div className="mt-5 rounded-2xl bg-surface p-6 text-sm text-muted">
              No meals logged in this period. Log a few on Today and your
              insights will show up here.
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  [
                    "Protein",
                    `${Math.round(avgProtein)}g`,
                    `of ${data.targets.protein}g · avg/day`,
                  ],
                  ["Calories", avgKcal.toLocaleString(), "avg/day"],
                  ["Streak", String(data.streak), "days"],
                ].map((x) => (
                  <div className="rounded-2xl bg-surface p-3" key={x[0]}>
                    <div className="text-xs text-muted">{x[0]}</div>
                    <div className="mt-2 text-lg font-semibold tabular-nums">
                      {x[1]}
                    </div>
                    <div className="text-[10px] text-muted">{x[2]}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-[28px] border border-line bg-surface p-5 shadow-lg">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-bold">Weekly goal</h2>
                  <span className="text-xs text-muted">This week</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-surface2 p-3">
                    <div className="text-[10px] font-semibold text-muted">Target</div>
                    <div className="mt-1 text-lg font-bold tabular-nums">{fmtNum(weeklyTarget)} kcal</div>
                  </div>
                  <div className="rounded-2xl bg-surface2 p-3">
                    <div className="text-[10px] font-semibold text-muted">Consumed</div>
                    <div className="mt-1 text-lg font-bold tabular-nums">{fmtNum(weeklyConsumed)} kcal</div>
                  </div>
                  <div className="rounded-2xl bg-surface2 p-3">
                    <div className="text-[10px] font-semibold text-muted">Left</div>
                    <div className="mt-1 text-lg font-bold tabular-nums">{fmtNum(weeklyLeft)} kcal</div>
                  </div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface3">
                  <div
                    className="h-full bg-brand"
                    style={{ width: `${weeklyTarget > 0 ? Math.min(100, (weeklyConsumed / weeklyTarget) * 100) : 0}%` }}
                  />
                </div>
              </div>

              {showAdaptive && suggestion && (
                <div className="mt-4 rounded-2xl bg-surface p-5 shadow-lg">
                  <div className="flex items-center gap-2">
                    <Sparkles size={15} className="text-brandstrong" />
                    <h2 className="font-semibold">Suggested adjustment</h2>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted dark:text-muted">
                    Over the last {suggestion.windowDays} days you logged {suggestion.loggedDays} days
                    {suggestion.excludedTreatDays > 0 &&
                      ` (not counting ${suggestion.excludedTreatDays} treat day${suggestion.excludedTreatDays === 1 ? "" : "s"})`}{" "}
                    and weighed {suggestion.weeklyChangeKg >= 0 ? "up" : "down"} about{" "}
                    <strong>{Math.abs(suggestion.weeklyChangeKg).toFixed(2)} kg/week</strong>. That puts your
                    estimated maintenance around{" "}
                    <strong>{fmtNum(suggestion.estTdee)} kcal/day</strong>.
                  </p>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-surface2 px-3 py-2.5 text-sm dark:bg-surface2">
                    <span className="text-muted">
                      {fmtNum(suggestion.current.kcal)} →{" "}
                      <strong className="text-ink dark:text-ink">
                        {fmtNum(suggestion.suggested.kcal)} kcal
                      </strong>
                    </span>
                    <span className="text-xs text-muted">
                      {suggestion.suggested.proteinG}g P · {suggestion.suggested.carbsG}g C ·{" "}
                      {suggestion.suggested.fatG}g F
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={applyAdaptive}
                      disabled={applying}
                      className="min-h-10 flex-1 rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {applying ? "Updating…" : "Apply new targets"}
                    </button>
                    <button
                      onClick={dismissAdaptive}
                      disabled={applying}
                      className="min-h-10 rounded-xl px-3 text-sm font-medium text-muted disabled:opacity-60"
                    >
                      Not now
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-2xl bg-surface p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-semibold">Calories</h2>
                  <span className="text-xs text-muted">
                    goal {target} · {label}
                  </span>
                </div>
                <div className="relative mt-5 flex h-32 items-end">
                  <div
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line"
                    style={{ bottom: `${(target / maxK) * 100}%` }}
                  />
                  {days.map((d) => (
                    <div
                      key={d.date}
                      className="flex h-full flex-1 items-end"
                      style={{
                        padding: days.length > 60 ? "0 0.5px" : "0 1.5px",
                      }}
                      title={`${fmt(d.date)}: ${d.kcal} kcal${d.dayType && d.dayType !== "normal" ? ` · ${DAY_TYPE_META[normalizeDayType(d.dayType)].label} (${fmt(d.dayTargetKcal ?? target)} target)` : ""}`}
                    >
                      <div
                        className="w-full rounded-t-sm"
                        style={{
                          height: d.logged
                            ? `${Math.max(4, (d.kcal / maxK) * 100)}%`
                            : "4%",
                          backgroundColor: dayBarColor(d),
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
                        className="flex-1 text-center text-[11px] text-muted"
                      >
                        {new Date(d.date + "T00:00:00").toLocaleDateString(
                          undefined,
                          { weekday: "narrow" },
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 flex justify-between text-[11px] text-muted">
                    <span>{fmt(days[0].date)}</span>
                    <span>{fmt(days[days.length - 1].date)}</span>
                  </div>
                )}
                {days.length <= 31 && (
                  <div className="mt-1.5 flex">
                    {days.map((d) => {
                      const t = normalizeDayType(d.dayType);
                      return (
                        <span
                          key={d.date}
                          className="flex flex-1 justify-center"
                          title={DAY_TYPE_META[t].label}
                        >
                          <DayTypeIcon
                            type={t}
                            size={days.length <= 7 ? 15 : 10}
                            className={t === "normal" ? "opacity-35" : ""}
                          />
                        </span>
                      );
                    })}
                  </div>
                )}
                {hasSpecialDays && dayTypeSummary && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3 text-[11px]">
                    {(["light", "cheat", "mega_cheat"] as const).map((t) => {
                      const count = dayTypeSummary[t] ?? 0;
                      if (!count) return null;
                      const meta = DAY_TYPE_META[t];
                      return (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-1"
                          style={{ backgroundColor: meta.soft, color: meta.color }}
                        >
                          <DayTypeIcon type={t} size={11} />
                          {count} {meta.label.toLowerCase()}
                          {count > 1 ? "s" : ""}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <MacroCard data={data} label={label} />
            </>
          )}

          <div className="mt-4 rounded-2xl bg-surface p-5">
            <h2 className="text-sm font-medium text-muted">
              Current weight
            </h2>
            {latestW ? (
              <>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tabular-nums tracking-tight">
                    {latestW.kg}
                  </span>
                  <span className="text-base text-muted">kg</span>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {latestLabel}
                  {sinceLast !== null && (
                    <span
                      className={
                        sinceLast <= 0 ? "text-brandstrong" : "text-warning"
                      }
                    >
                      {" · "}
                      {sinceLast > 0 ? "+" : ""}
                      {sinceLast} kg since last weigh-in
                    </span>
                  )}
                </div>
                {goalToGo != null && (
                  <div className="mt-2 text-xs text-muted">
                    Goal weight {targetWeight} kg
                    {Math.abs(goalToGo) < 0.05
                      ? " · reached"
                      : ` · ${Math.abs(goalToGo)} kg ${goalToGo > 0 ? "to go" : "below goal"}`}
                  </div>
                )}
                {projection && (
                  <p className="mt-3 rounded-lg bg-brandsoft px-3 py-2 text-xs leading-5 text-ink">
                    {projection}
                  </p>
                )}
                {data.targetCheck && (
                  <p className="mt-3 rounded-lg bg-brandsoft px-3 py-2 text-xs text-ink">
                    {data.targetCheck}{" "}
                    <span className="text-muted">
                      (based on the last 3 weeks)
                    </span>
                  </p>
                )}
              </>
            ) : (
              <div className="mt-1 text-sm text-muted">
                No weigh-ins yet
              </div>
            )}

            {wp.length >= 1 ? (
              <WeightChart points={wp} start={data.from} end={data.to} />
            ) : latestW ? (
              <p className="mt-4 text-sm text-muted">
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
                  className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                />
                <button
                  onClick={addWeight}
                  disabled={busy}
                  className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Saving…" : editing ? "Update" : "Log"}
                </button>
                {editing && (
                  <button
                    onClick={() => {
                      setEditing(false);
                      setKg("");
                    }}
                    className="min-h-11 rounded-xl px-3 text-sm font-medium text-muted"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-between rounded-xl bg-brandsoft px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-brandstrong">
                    ✓ Today&apos;s weigh-in logged
                  </div>
                  <div className="text-xs text-muted">
                    {todayEntry.kg} kg · come back tomorrow
                  </div>
                </div>
                <button
                  onClick={() => {
                    setKg(String(todayEntry.kg));
                    setEditing(true);
                  }}
                  className="min-h-11 px-2 text-sm font-medium text-brandstrong"
                >
                  Edit
                </button>
              </div>
            )}
          </div>

          {hasFocus && (
            <div className="mt-4 rounded-2xl bg-warningsoft p-5">
              <h2 className="font-semibold text-muted">Worth a look</h2>
              {data.notes.length > 0 && (
                <ul className="mt-3 space-y-2 text-sm leading-6 text-muted">
                  {data.notes.map((n: string) => (
                    <li key={n}>• {n}</li>
                  ))}
                </ul>
              )}
              {gaps.length > 0 && (
                <div className="mt-4 border-t bg-warningsoft border-line pt-3">
                  <div className="text-xs font-medium text-warning">
                    Low nutrients (estimated)
                  </div>
                  <div className="mt-2 space-y-2">
                    {gaps.map((m: any) => (
                      <div key={m.key} className="text-sm text-muted">
                        <strong>{m.label}</strong>
                        <span className="text-warning">
                          {" "}
                          · {m.pct}% of daily need
                        </span>
                        <div className="text-xs text-warning">{m.tip}</div>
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
