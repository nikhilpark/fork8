"use client";
import { LogOut, Settings2 } from "lucide-react";
import { DIET_LABEL, GOAL_LABEL } from "./constants";

type Theme = "light" | "dark" | "system";

export function Profile({
  me,
  theme,
  setTheme,
  setOnboard,
}: {
  me: any;
  theme: Theme;
  setTheme: (t: Theme) => void;
  setOnboard: (on: boolean) => void;
}) {
  const p = me?.profile;
  const g = me?.goal;
  const name: string = p?.name ?? "";
  const email: string = me?.email ?? "";

  return (
    <>
      <div className="pt-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
          Your space
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Profile</h1>
      </div>

      <div className="mt-6 rounded-[28px] border border-line bg-surface p-4 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brandsoft text-xl font-bold text-brandstrong">
            {(name || email).charAt(0) || "?"}
          </div>
          <div className="min-w-0">
            <div className="truncate font-bold">{name || email}</div>
            <div className="truncate text-sm text-muted">
              {name ? email : `${DIET_LABEL[p?.dietType] ?? "—"} · ${GOAL_LABEL[g?.type] ?? "—"}`}
            </div>
            {name && (
              <div className="text-xs text-muted">
                {DIET_LABEL[p?.dietType] ?? "—"} · {GOAL_LABEL[g?.type] ?? "—"}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ["Height", p?.heightCm ? `${p.heightCm} cm` : "—"],
            ["Weight", p?.weightKg ? `${p.weightKg} kg` : "—"],
            ["Age", p?.age ? `${p.age} yrs` : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-surface2 px-2 py-3">
              <div className="text-[10px] font-semibold text-muted">{l}</div>
              <div className="mt-1 font-bold tabular-nums">{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-[28px] border border-line bg-surface p-5 shadow-lg">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">Daily targets</h2>
          {g?.source === "adaptive" && (
            <span className="rounded-full bg-brandsoft px-2 py-0.5 text-[10px] font-bold text-brandstrong">
              Adaptive
            </span>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[
            ["Calories", g ? `${g.kcal} kcal` : "—"],
            ["Protein", g ? `${g.proteinG}g` : "—"],
            ["Carbs", g ? `${g.carbsG}g` : "—"],
            ["Fat", g ? `${g.fatG}g` : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-surface2 p-3">
              <span className="text-[11px] font-semibold text-muted">{l}</span>
              <strong className="mt-1 block text-lg font-bold tabular-nums">{v}</strong>
            </div>
          ))}
        </div>
        {g?.targetWeightKg != null && (
          <p className="mt-3 text-xs text-muted">
            Goal weight {g.targetWeightKg} kg
          </p>
        )}
      </div>

      <div className="mt-4 rounded-[28px] border border-line bg-surface p-5 shadow-lg">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">Appearance</h2>
          <Settings2 size={16} className="ml-auto text-muted" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`min-h-11 rounded-2xl border px-1 text-xs font-semibold ${
                theme === t
                  ? "border-brand bg-brandsoft text-brandstrong"
                  : "border-line bg-surface text-muted"
              }`}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => setOnboard(true)}
        className="mt-4 min-h-14 w-full rounded-2xl bg-brand font-bold text-white shadow-lg shadow-brand/20 transition active:scale-[0.98]"
      >
        Edit profile & goals
      </button>
      <button
        onClick={async () => {
          await fetch("/auth/signout", { method: "POST" });
          window.location.href = "/";
        }}
        className="mt-3 min-h-14 w-full rounded-2xl font-semibold text-muted"
      >
        Sign out
      </button>
    </>
  );
}
