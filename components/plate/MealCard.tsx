"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { SwipeableRow } from "./SwipeableRow";
import { MealIcon } from "./MealIcon";
import { EditItemSheet } from "./EditItemSheet";
import { Button } from "./ui";
import type { Meal } from "./types";

export function MealCard({
  type,
  meal,
  open,
  setOpen,
  remove,
  onAdd,
  updateItem,
}: {
  type: string;
  meal?: Meal;
  open: boolean;
  setOpen: () => void;
  remove: (item: any, mealType: string) => void;
  onAdd: () => void;
  updateItem?: (item: any, patch: Record<string, any>) => void;
}) {
  const items: any[] = meal?.items ?? [];
  const kcal = items.reduce((a: number, i: any) => a + i.kcal, 0);
  const [editing, setEditing] = useState<any>(null);

  if (items.length === 0) {
    return (
      <div className="border-t border-line/70 first:border-t-0">
        <button
          onClick={onAdd}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <span className="flex min-w-0 items-center gap-3">
            <MealIcon type={type} size={16} className="size-9" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{type}</span>
              <span className="block text-[11px] text-muted">Nothing logged — add a meal</span>
            </span>
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brandsoft text-brandstrong">
            <Plus size={16} />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-line/70 first:border-t-0">
      <button
        onClick={() => setOpen()}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <MealIcon type={type} size={16} className="size-9" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold">{type}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted">
              {Math.round(kcal)} kcal · {items.length} item{items.length === 1 ? "" : "s"}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {items.map((i) => i.name).join(", ")}
          </span>
        </span>
        {open ? (
          <ChevronUp size={16} className="shrink-0 text-muted" />
        ) : (
          <ChevronDown size={16} className="shrink-0 text-muted" />
        )}
      </button>

      {open && (
        <div className="pb-2 pl-[70px] pr-4">
          {items.map((item) => (
            <div key={item.id ?? item.name} className="mb-1">
              <SwipeableRow
                onTap={() => setEditing(item)}
                onDelete={() => remove(item, type)}
                deleteLabel="Delete"
              >
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface2 px-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">{item.name}</div>
                    <div className="text-[11px] text-muted">
                      {item.qty} {item.unit}
                    </div>
                  </div>
                  <div className="shrink-0 tabular-nums text-muted">
                    {Math.round(item.kcal)} kcal
                  </div>
                </div>
              </SwipeableRow>
            </div>
          ))}
          <Button variant="secondary" className="w-full" onClick={onAdd}>
            <Plus size={15} /> Add another {type}
          </Button>
        </div>
      )}

      {editing && (
        <EditItemSheet
          item={editing}
          mealType={type}
          onClose={() => setEditing(null)}
          onSave={(next: any, mt: string) => {
            setEditing(null);
            if (updateItem) {
              updateItem(next, { ...next, mealType: mt });
            }
          }}
          onDelete={(it: any) => {
            remove(it, type);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
