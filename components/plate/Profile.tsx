"use client";
import { Settings2 } from "lucide-react";
import { DIET_LABEL, GOAL_LABEL } from "./constants";

export function Profile({ dark, setDark, setOnboard, me }: any) {
  const p = me?.profile;
  const g = me?.goal;
  const name: string = p?.name ?? "";
  const email: string = me?.email ?? "";
  return (
    <>
      <div className="pt-8">
        <p className="text-sm text-[#7b887f]">Your space</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Profile</h1>
      </div>
      <div className="mt-6 flex items-center gap-4 rounded-2xl bg-white p-4">
        <div className="grid size-14 place-items-center rounded-full bg-[#dff5e5] text-xl font-semibold uppercase text-[#208850]">
          {(name || email).charAt(0) || "?"}
        </div>
        <div className="min-w-0">
          <div className="truncate font-semibold">{name || email}</div>
          <div className="truncate text-sm text-[#89968e]">
            {name
              ? email
              : `${DIET_LABEL[p?.dietType] ?? "—"} · ${GOAL_LABEL[g?.type] ?? "—"}`}
          </div>
          {name && (
            <div className="text-xs text-[#89968e]">
              {DIET_LABEL[p?.dietType] ?? "—"} · {GOAL_LABEL[g?.type] ?? "—"}
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ["Height", p?.heightCm ? `${p.heightCm} cm` : "—"],
          ["Weight", p?.weightKg ? `${p.weightKg} kg` : "—"],
          ["Age", p?.age ? `${p.age} yrs` : "—"],
        ].map((x) => (
          <div className="rounded-2xl bg-white p-4" key={x[0]}>
            <div className="text-xs text-[#89968e]">{x[0]}</div>
            <div className="mt-2 font-semibold tabular-nums">{x[1]}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Daily targets</h2>
          <Settings2 size={17} className="text-[#89968e]" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {[
            ["Calories", g ? `${g.kcal} kcal` : "—"],
            ["Protein", g ? `${g.proteinG}g` : "—"],
            ["Carbs", g ? `${g.carbsG}g` : "—"],
            ["Fat", g ? `${g.fatG}g` : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-[#f4f8f4] p-3">
              <span className="text-[#89968e]">{l}</span>
              <strong className="ml-2">{v}</strong>
            </div>
          ))}
        </div>
      </div>
      {/* <div className="mt-4 rounded-2xl bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="font-medium">Dark mode</span>
          <button
            onClick={() => setDark(!dark)}
            className={`h-7 w-12 rounded-full p-1 ${dark ? "bg-[#1e9b59]" : "bg-[#dfe8e0]"}`}
            aria-label="Toggle dark mode"
          >
            <span
              className={`block size-5 rounded-full bg-white transition ${dark ? "translate-x-5" : ""}`}
            />
          </button>
        </div>
      </div> */}
      <button
        onClick={() => setOnboard(true)}
        className="mt-4 min-h-12 w-full rounded-2xl border border-[#dce7de] bg-white font-medium text-[#218950]"
      >
        Edit profile & goals
      </button>
      <button
        onClick={async () => {
          await fetch("/auth/signout", { method: "POST" });
          window.location.href = "/";
        }}
        className="mt-3 min-h-12 w-full rounded-2xl text-sm font-medium text-[#718078]"
      >
        Sign out
      </button>
    </>
  );
}
