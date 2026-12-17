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
    <div className="mt-3 rounded-2xl bg-app p-2 dark:bg-surface">
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setErr(""); }}
        placeholder="Search foods…"
        autoFocus
        className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-base outline-none focus:border-brand dark:bg-surface"
      />
      <div className="mt-2 max-h-52 overflow-y-auto">
        {loading && <p className="px-3 py-2 text-xs text-muted">Searching…</p>}
        {!loading && list.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted">{searching ? "No matches. Try another word or search deeper." : "No suggestions. Type to search."}</p>
        )}
        {list.map((c) => (
          <button
            key={c.foodId ?? "new"} onClick={() => onPick(c)}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface dark:hover:bg-surface"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {item.food && sameFood(item.food, c) && <Check size={14} className="shrink-0 text-brandstrong" />}
              <span className="truncate">{c.name}</span>
              {c.source === "ai" && <span className="shrink-0 rounded bg-warningsoft px-1 py-0.5 text-[10px] text-warning">unverified</span>}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted">{Math.round(c.kcal100)} kcal/100g</span>
          </button>
        ))}
      </div>

      {query && (
        <button
          onClick={searchDeeper}
          disabled={deepBusy}
          className={
            noMatches
              ? "mt-1 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brandsoft px-3 text-sm font-medium text-brandstrong disabled:opacity-60"
              : "mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-brandstrong disabled:opacity-60"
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
      {err && <p className="mt-1 px-2 text-xs text-danger">{err}</p>}
    </div>
  );
}
