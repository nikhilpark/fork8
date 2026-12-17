"use client";
import { useEffect, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { type Candidate, sameFood } from "@/lib/nutrition";
import { estimateFood, searchFoods } from "@/lib/api/foods";
import type { DItem } from "./types";

export function FoodPicker({ item, onPick, notify }: { item: DItem; onPick: (c: Candidate) => void; notify: (m: string) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [deepBusy, setDeepBusy] = useState(false);
  const [err, setErr] = useState("");
  const searching = q.trim().length >= 2;

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setResults([]); return; }
    setLoading(true);
    const id = setTimeout(() => {
      searchFoods(t).then(setResults).catch(() => notify("Search failed")).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  const list = searching ? results : item.candidates ?? [];
  // What to ask the AI: whatever the user typed, else the original phrase.
  const query = searching ? q.trim() : (item.query ?? item.name).trim();
  const noMatches = searching && !loading && results.length === 0;

  const searchDeeper = async () => {
    if (!query || deepBusy) return;
    setDeepBusy(true);
    setErr("");
    try {
      const c = await estimateFood(query, item.qty, item.unit);
      onPick(c);
    } catch (e: any) {
      setErr(e.message ?? "Search failed");
    } finally {
      setDeepBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-2xl bg-[#f6f8f6] p-2 dark:bg-[#111715]">
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setErr(""); }}
        placeholder="Search foods…"
        autoFocus
        className="h-10 w-full rounded-xl border border-[#dce7de] bg-white px-3 text-base outline-none focus:border-[#28a866] dark:bg-[#1b2520]"
      />
      <div className="mt-2 max-h-52 overflow-y-auto">
        {loading && <p className="px-3 py-2 text-xs text-[#89968e]">Searching…</p>}
        {!loading && list.length === 0 && (
          <p className="px-3 py-2 text-xs text-[#89968e]">{searching ? "No matches. Try another word or search deeper." : "No suggestions. Type to search."}</p>
        )}
        {list.map((c) => (
          <button
            key={c.foodId ?? "new"} onClick={() => onPick(c)}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-white dark:hover:bg-[#1b2520]"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {item.food && sameFood(item.food, c) && <Check size={14} className="shrink-0 text-[#208850]" />}
              <span className="truncate">{c.name}</span>
              {c.source === "ai" && <span className="shrink-0 rounded bg-[#fff3d6] px-1 py-0.5 text-[10px] text-[#9b7526]">unverified</span>}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-[#89968e]">{Math.round(c.kcal100)} kcal/100g</span>
          </button>
        ))}
      </div>

      {query && (
        <button
          onClick={searchDeeper}
          disabled={deepBusy}
          className={
            noMatches
              ? "mt-1 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#e2f5e7] px-3 text-sm font-medium text-[#198a4e] disabled:opacity-60"
              : "mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#208850] disabled:opacity-60"
          }
        >
          {deepBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {deepBusy
            ? "Searching deeper…"
            : noMatches
              ? `Search deeper for “${query}”`
              : `Don't see it? Search deeper for “${query}”`}
        </button>
      )}
      {err && <p className="mt-1 px-2 text-xs text-[#b42318]">{err}</p>}
    </div>
  );
}
