"use client";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";

export function MealCard({ type, meal, open, setOpen, remove }: any) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_4px_20px_-18px_#19352a] dark:bg-[#1b2520]">
      <button
        onClick={setOpen}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <div className="font-semibold">{type}</div>
          <div className="mt-1 text-xs text-[#89968e]">
            {meal?.items?.reduce((a: any, i: any) => a + i.kcal, 0) || 0} kcal
          </div>
        </div>
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && (
        <div className="mt-4 border-t border-[#edf1ed] pt-2">
          {meal?.items?.length ? (
            meal.items.map((item: any, i: number) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 text-sm"
              >
                <div>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-xs text-[#89968e]">
                    {item.qty} {item.unit}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-[#536159]">
                    {item.kcal} kcal
                  </span>
                  <button
                    onClick={() => remove(item)}
                    aria-label={`Remove ${item.name}`}
                    className="text-[#b0bbb3]"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="py-3 text-sm text-[#a0aaa3]">Nothing logged yet</p>
          )}
        </div>
      )}
    </div>
  );
}
