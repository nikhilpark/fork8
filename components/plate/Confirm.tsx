"use client";
import { useState } from "react";
import { ChevronDown, Loader2, Minus, Plus, Sparkles, Trash2, X } from "lucide-react";
import { type Candidate, applyCandidate, convertQty, sameFood, scaleItem } from "@/lib/nutrition";
import { estimateFood } from "@/lib/api/foods";
import { FoodPicker } from "./FoodPicker";
import { fmt, type DItem, type Draft } from "./types";

export function Confirm({ draft, setDraft, save, saving, notify }: any) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const items: DItem[] = draft.items;

  const patch = (key: string, p: Partial<DItem>) =>
    setDraft((d: Draft | null) => d && { ...d, items: d.items.map((i) => (i.key === key ? { ...i, ...p } : i)) });

  const remove = (key: string) => {
    if (items.length <= 1) return setDraft(null);
    setDraft((d: Draft | null) => d && { ...d, items: d.items.filter((i) => i.key !== key) });
  };

  const stepOf = (it: DItem) => (it.unit === "g" || it.unit === "ml" ? 10 : 0.5);
  const setQty = (it: DItem, qty: number) => {
    if (!(qty > 0)) return;
    patch(it.key, it.food ? applyCandidate(it, it.food, { qty }) : scaleItem(it, qty));
  };
  const setUnit = (it: DItem, unit: string) => {
    if (!it.food) return;
    patch(it.key, applyCandidate(it, it.food, { qty: convertQty(it.grams, it.food.portions, unit), unit }));
  };
  const pick = (it: DItem, c: Candidate) => {
    patch(it.key, {
      ...applyCandidate(it, c),
      food: c, name: c.name, foodId: c.foodId, confidence: 0.9, estimated: c.source === "ai", err: undefined,
      candidates: it.candidates?.some((x) => sameFood(x, c)) ? it.candidates : [c, ...(it.candidates ?? [])],
    });
    setOpenKey(null);
  };
  const deeper = async (it: DItem) => {
    patch(it.key, { busy: true, err: undefined });
    try {
      const c = await estimateFood(it.query ?? it.name, it.qty, it.unit);
      patch(it.key, {
        ...applyCandidate(it, c),
        busy: false, food: c, name: c.name, foodId: null, confidence: 0.5, estimated: true,
        candidates: [c, ...(it.candidates ?? [])],
      });
    } catch (e: any) {
      patch(it.key, { busy: false, err: e.message ?? "Search failed" });
    }
  };

  const total = items.reduce(
    (a, i) => ({ kcal: a.kcal + i.kcal, protein: a.protein + i.protein, carbs: a.carbs + i.carbs, fat: a.fat + i.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const unresolved = items.filter((i) => !i.food && i.foodId == null && i.kcal === 0).length;
  const anyBusy = items.some((i) => i.busy);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 backdrop-blur-[3px]">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[32px] bg-surface p-5 pb-8 text-ink shadow-2xl  ">
        <div className="mx-auto h-1 w-10 rounded-full bg-surface3" />
        <div className="mt-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brandstrong">Ready to log</p>
            <h2 className="mt-1 text-xl font-semibold">Check your meal</h2>
          </div>
          <button onClick={() => setDraft(null)} aria-label="Close"><X size={20} /></button>
        </div>

        <div className="mt-5 flex gap-2">
          {["Breakfast", "Lunch", "Dinner", "Snack"].map((t) => (
            <button
              key={t}
              onClick={() => setDraft({ ...draft, mealType: t })}
              className={`rounded-full px-3 py-2 text-xs ${draft.mealType === t ? "bg-brand text-white" : "bg-brandsoft text-muted"}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-4 divide-y divide-line">
          {items.map((i) => {
            const notFound = !i.food && i.foodId == null && i.kcal === 0;
            const ai = i.food?.source === "ai";
            const units = i.food ? [...new Set([i.unit, "g", ...Object.keys(i.food.portions)])] : null;
            return (
              <div key={i.key} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => setOpenKey(openKey === i.key ? null : i.key)}
                    aria-label={`Change food for ${i.name}`}
                    className="flex min-w-0 items-center gap-1.5 text-left font-medium"
                  >
                    <span className="truncate">{i.name}</span>
                    <ChevronDown size={14} className={`shrink-0 text-muted transition ${openKey === i.key ? "rotate-180" : ""}`} />
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="text-sm tabular-nums">{i.kcal} kcal</span>
                    <button onClick={() => remove(i.key)} aria-label={`Remove ${i.name}`} className="grid size-9 place-items-center text-muted">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {(ai || notFound) && (
                  <span className="mt-1 inline-block rounded bg-warningsoft px-1.5 py-0.5 text-[10px] text-warning">
                    {notFound ? "not found" : "unverified · AI estimate"}
                  </span>
                )}

                {!notFound && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center rounded-xl bg-surface2 dark:bg-surface2">
                      <button
                        onClick={() => setQty(i, Math.max(stepOf(i), +(i.qty - stepOf(i)).toFixed(2)))}
                        disabled={i.qty <= stepOf(i)} aria-label="Decrease quantity"
                        className="grid size-9 place-items-center text-brandstrong disabled:opacity-40"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="min-w-12 text-center text-sm font-semibold tabular-nums">{Number(i.qty.toFixed(2))}</span>
                      <button
                        onClick={() => setQty(i, +(i.qty + stepOf(i)).toFixed(2))} aria-label="Increase quantity"
                        className="grid size-9 place-items-center text-brandstrong"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    {units ? (
                      <select
                        value={i.unit} onChange={(e) => setUnit(i, e.target.value)} aria-label="Unit"
                        className="h-9 rounded-xl border border-line bg-surface px-2 text-sm text-ink"
                      >
                        {units.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    ) : (
                      <span className="text-sm text-muted">{i.unit}</span>
                    )}
                    <span className="text-xs tabular-nums text-muted">{Math.round(i.grams)} g</span>
                  </div>
                )}

                {notFound && (
                  <div className="mt-2 rounded-xl bg-warningsoft p-3 text-sm text-muted">
                    <p>We couldn&apos;t find this in our food database.</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        onClick={() => deeper(i)} disabled={i.busy}
                        className="flex min-h-10 items-center gap-1.5 rounded-xl bg-brand px-3 font-medium text-white disabled:opacity-60"
                      >
                        {i.busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                        {i.busy ? "Searching…" : "Search deeper"}
                      </button>
                      <button onClick={() => setOpenKey(i.key)} className="min-h-10 rounded-xl px-3 font-medium text-brandstrong">
                        Pick a food
                      </button>
                    </div>
                  </div>
                )}

                {i.food?.isNew && (
                  <p className="mt-1 text-[11px] leading-4 text-warning">
                    {i.food.note} {i.food.sources?.length ? `Sources: ${i.food.sources.join(", ")}. ` : ""}
                    Saved to your foods when you log this meal.
                  </p>
                )}
                {i.err && <p className="mt-2 text-xs text-danger">{i.err}</p>}
                {openKey === i.key && <FoodPicker item={i} onPick={(c) => pick(i, c)} notify={notify} />}
              </div>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-brandsoft p-4 dark:bg-surface2">
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{total.kcal} kcal</span>
          </div>
          <div className="mt-2 text-xs text-muted">
            P {fmt(total.protein)}g · C {fmt(total.carbs)}g · F {fmt(total.fat)}g
          </div>
        </div>

        {unresolved > 0 && (
          <p className="mt-3 text-xs text-warning">
            {unresolved} item{unresolved > 1 ? "s" : ""} not found. Search deeper, pick a food, or remove {unresolved > 1 ? "them" : "it"} to save.
          </p>
        )}
        <button
          onClick={save} disabled={saving || unresolved > 0 || anyBusy}
          className="mt-4 min-h-12 w-full rounded-2xl bg-brand font-semibold text-white shadow-lg shadow-brand/20 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save meal"}
        </button>
        <button onClick={() => setDraft(null)} className="mt-2 min-h-11 w-full text-sm font-medium text-muted">
          Discard
        </button>
      </div>
    </div>
  );
}
