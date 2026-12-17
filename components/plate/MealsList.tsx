"use client";
import { MealCard } from "./MealCard";

export function MealsList({
  meals,
  openMeal,
  setOpenMeal,
  remove,
  onAdd,
  updateItem,
}: {
  meals: any[];
  openMeal: string | null;
  setOpenMeal: (v: string | null) => void;
  remove: (item: any, mealType: string) => void;
  onAdd: (meal: string) => void;
  updateItem?: (item: any, patch: Record<string, any>) => void;
}) {
  return (
    <section className="mt-4 overflow-hidden rounded-[28px] border border-line bg-surface shadow-lg">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h2 className="text-sm font-bold">Today&apos;s meals</h2>
        <span className="text-[11px] font-semibold text-muted">
          {meals.flatMap((m: any) => m.items).length} items
        </span>
      </div>
      {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => (
        <MealCard
          key={type}
          type={type}
          meal={meals.find((m: any) => m.type === type)}
          open={openMeal === type}
          setOpen={() => setOpenMeal(openMeal === type ? null : type)}
          remove={remove}
          onAdd={() => onAdd(type)}
          updateItem={updateItem}
        />
      ))}
    </section>
  );
}
