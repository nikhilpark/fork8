"use client";
import { useState } from "react";
import { X } from "lucide-react";
import type { Candidate } from "@/lib/nutrition";

const r1 = (n: number) => Math.round(n * 10) / 10;
const num = (s: string) => (s.trim() === "" ? 0 : Number(s));

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-[#dce7de] bg-white px-3 text-base text-[#17231e] outline-none focus:border-[#28a866] dark:border-[#2b3a32] dark:bg-[#1b2520] dark:text-[#edf5f0]";

export function ManualFood({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (c: Candidate) => void;
}) {
  const [name, setName] = useState("");
  const [serving, setServing] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");
  const [err, setErr] = useState("");

  const p = num(protein);
  const c = num(carbs);
  const f = num(fat);
  const autoKcal = Math.round(4 * p + 4 * c + 9 * f);

  const submit = () => {
    const n = name.trim();
    const grams = num(serving);
    const kcalVal = kcal.trim() === "" ? 4 * p + 4 * c + 9 * f : num(kcal);
    const fib = num(fiber);

    if (n.length < 1 || n.length > 80) return setErr("Give this food a name.");
    if (!(grams >= 1 && grams <= 2000))
      return setErr("Enter the serving size in grams (1–2000). Use 100 if the label is per 100 g.");
    if ([p, c, f, fib, kcalVal].some((v) => !Number.isFinite(v) || v < 0))
      return setErr("Enter valid, non-negative numbers from the label.");
    if (kcalVal <= 0 && p + c + f <= 0)
      return setErr("Enter calories or macros from the label.");

    const k = 100 / grams;
    const cand: Candidate = {
      foodId: null,
      isNew: true,
      name: n,
      source: "custom",
      verified: true,
      kcal100: r1(kcalVal * k),
      protein100: r1(p * k),
      carbs100: r1(c * k),
      fat100: r1(f * k),
      fiber100: r1(fib * k),
      micros: {},
      portions: { piece: Math.round(grams * 10) / 10 },
      aliases: [],
      note: "Entered manually from a label.",
    };

    if (cand.kcal100 > 900) return setErr("Calories look too high for that serving size.");
    if (cand.protein100 + cand.carbs100 + cand.fat100 > 105)
      return setErr("Protein, carbs and fat add up to more than 105 g per 100 g. Check the serving size and values.");
    if (cand.fiber100 > cand.carbs100 + 0.5)
      return setErr("Fiber can't be higher than carbs. Check the values.");

    onAdd(cand);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/30">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-[#fbfdfb] p-5 pb-8 text-[#17231e] shadow-2xl dark:bg-[#17201c] dark:text-[#edf5f0]">
        <div className="mx-auto h-1 w-10 rounded-full bg-[#d4ddd6]" />
        <div className="mt-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#32a964]">From the label</p>
            <h2 className="mt-1 text-xl font-semibold">Add food manually</h2>
            <p className="mt-1 text-xs text-[#718078]">
              Enter values from the packet. Saved to your foods when you log it.
            </p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <label className="mt-5 block text-sm text-[#607168] dark:text-[#9fb0a6]">
          Food name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Lay's Magic Masala"
            maxLength={80}
            autoFocus
            className={field}
          />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block text-sm text-[#607168] dark:text-[#9fb0a6]">
            Serving size (g)
            <input
              type="number"
              inputMode="decimal"
              min={1}
              max={2000}
              value={serving}
              onChange={(e) => setServing(e.target.value)}
              placeholder="30"
              className={field}
            />
          </label>
          <label className="block text-sm text-[#607168] dark:text-[#9fb0a6]">
            Calories (kcal)
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
              placeholder={autoKcal > 0 ? `${autoKcal} (auto)` : "from label"}
              className={field}
            />
          </label>
        </div>
        <p className="mt-1.5 text-[11px] text-[#89968e]">
          Values below are per serving. If the label lists per 100 g, set serving size to 100.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {(
            [
              ["Protein (g)", protein, setProtein],
              ["Carbs (g)", carbs, setCarbs],
              ["Fat (g)", fat, setFat],
              ["Fiber (g, optional)", fiber, setFiber],
            ] as const
          ).map(([label, val, set]) => (
            <label key={label} className="block text-sm text-[#607168] dark:text-[#9fb0a6]">
              {label}
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={val}
                onChange={(e) => set(e.target.value)}
                placeholder="0"
                className={field}
              />
            </label>
          ))}
        </div>

        {err && <p className="mt-4 text-sm text-[#b42318]">{err}</p>}

        <button
          onClick={submit}
          className="mt-5 min-h-12 w-full rounded-2xl bg-[#1e9b59] font-semibold text-white shadow-lg shadow-[#1e9b59]/20"
        >
          Add to meal
        </button>
        <button
          onClick={onClose}
          className="mt-2 min-h-11 w-full text-sm font-medium text-[#718078]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
