"use client";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Sheet, Button } from "./ui";
import { MEAL_TYPES } from "@/lib/types";
import type { DItem } from "./types";
import { applyCandidate, scaleItem } from "@/lib/nutrition";
import type { Candidate } from "@/lib/nutrition";

export function EditItemSheet({
  item,
  mealType,
  onClose,
  onSave,
  onDelete,
}: {
  item: any;
  mealType: string;
  onClose: () => void;
  onSave: (next: any, mealType: string) => void;
  onDelete: (item: any) => void;
}) {
  const [draft, setDraft] = useState<DItem>(() => ({
    ...item,
    key: item.id ?? Math.random().toString(36).slice(2, 9),
  }));
  const [mt, setMt] = useState(mealType);

  const setQty = (qty: number) => {
    if (!(qty > 0)) return;
    if (item.food) {
      const base = { qty: draft.qty, unit: draft.unit, grams: draft.grams };
      const next = applyCandidate(base, item.food, { qty });
      setDraft({ ...draft, ...next });
    } else {
      const next = scaleItem(draft, qty);
      setDraft({ ...draft, ...next, qty });
    }
  };

  const save = () => {
    // Recompute nutrition from the final draft, preserving the chosen meal.
    let next: any;
    if (item.food) {
      const base = { qty: draft.qty, unit: draft.unit, grams: draft.grams };
      next = applyCandidate(base, item.food, { qty: draft.qty, unit: draft.unit });
    } else {
      next = scaleItem(draft, draft.qty);
    }
    onSave({ ...next, key: draft.key, query: draft.query, candidates: draft.candidates, busy: undefined, err: undefined }, mt);
  };

  return (
    <Sheet
      open={true}
      onClose={onClose}
      eyebrow="Edit item"
      title={item.name}
      footer={
        <div className="space-y-2.5">
          <Button variant="danger" onClick={() => onDelete(item)}>
            <Trash2 size={16} /> Delete
          </Button>
          <Button onClick={save}>Save changes</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-semibold text-muted">Name</span>
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-surface2 px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </label>

        <div>
          <span className="text-xs font-semibold text-muted">Quantity</span>
          <div className="mt-1.5 flex items-center gap-2">
            <button type="button" onClick={() => setQty(draft.qty - (item.food ? 0.5 : 1))} disabled={draft.qty <= (item.food ? 0.5 : 1)} aria-label="Decrease quantity" className="grid size-10 place-items-center rounded-xl bg-surface2 text-muted disabled:opacity-40">
              <Minus size={16} />
            </button>
            <input
              type="number"
              min={item.food ? 0.5 : 1}
              step={item.food ? 0.5 : 1}
              value={draft.qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="h-11 w-24 rounded-xl border border-line bg-surface2 px-2 text-center font-semibold tabular-nums outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
            <button type="button" onClick={() => setQty(draft.qty + (item.food ? 0.5 : 1))} aria-label="Increase quantity" className="grid size-10 place-items-center rounded-xl bg-surface2 text-muted">
              <Plus size={16} />
            </button>
            <span className="text-xs text-muted">{draft.unit}</span>
          </div>
        </div>

        {item.food && (
          <label className="block">
            <span className="text-xs font-semibold text-muted">Unit</span>
            <select
              value={draft.unit}
              onChange={(e) => {
                const unit = e.target.value;
                if (item.food) {
                  const base = { qty: draft.qty, unit: draft.unit, grams: draft.grams };
                  const next = applyCandidate(base, item.food, { unit });
                  setDraft({ ...draft, ...next });
                }
              }}
              className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-surface2 px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
            >
              {Object.keys(item.food.portions).map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </label>
        )}

        <div>
          <span className="text-xs font-semibold text-muted">Meal</span>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {MEAL_TYPES.map((m: string) => (
              <button
                key={m}
                type="button"
                onClick={() => setMt(m)}
                className={`min-h-9 rounded-xl border px-1 text-xs font-semibold ${mt === m ? "border-brand bg-brandsoft text-brandstrong" : "border-line bg-surface text-muted"}`}
              >
                {m.slice(0, 4)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
