"use client";
import { useEffect, useRef, useState } from "react";
import { Flame, Mic, Plus, Send, Utensils } from "lucide-react";
import { parseMealText } from "@/lib/api/parse";
import { scaleNutrition, type Candidate } from "@/lib/nutrition";
import { inferMealType } from "@/lib/parser/mealType";
import { MealCard } from "./MealCard";
import { ManualFood } from "./ManualFood";
import { cap, fmt, mkKey, prepItems } from "./types";

export function Today({
  totals,
  meals,
  openMeal,
  setOpenMeal,
  removeItem,
  setOnboard,
  targets,
  name,
  text: value,
  setText: setValue,
  setDraft,
  notify,
  streak,
}: any) {
  const [processingStep, setProcessingStep] = useState(0);

  const processingMessages = [
    "Understanding your meal...",
    "Identifying food items...",
    "Estimating portion sizes...",
    "Calculating calories and macros...",
    "Preparing your food log...",
  ];
  const [working, setWorking] = useState(false);
  const [listening, setListening] = useState(false);
  const [manual, setManual] = useState(false);
  const left = Math.round(targets.kcal - totals.kcal)
  const remaining = targets.kcal - totals.kcal;
const progress = Math.min(100, (totals.kcal / targets.kcal) * 100);
const exceeded = remaining < 0;
 const run = async (t: string = value) => {
  if (!t.trim() || working) return;
  setWorking(true);
  try {
    const parsed = await parseMealText(t);
setDraft({ ...parsed, items: prepItems(parsed.items), rawText: t });  

} catch (e: any) {
    notify(e.message ?? "Couldn't parse that, try rephrasing");
  } finally {
    setWorking(false);
  }
};

const recRef = useRef<any>(null);
useEffect(() => () => recRef.current?.abort?.(), []);

const toggleMic = () => {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) {
    notify("Voice input isn't supported in this browser. Try Chrome or Safari.");
    return;
  }
  if (listening) {
    recRef.current?.stop();
    return;
  }
  const rec = new SR();
  rec.lang = "en-IN"; // better with Indian food words
  rec.interimResults = true;
  rec.continuous = false;
  let heard = "";
  rec.onresult = (e: any) => {
    heard = Array.from(e.results).map((r: any) => r[0].transcript).join(" ").trim();
    setValue(heard);
  };
  rec.onerror = (e: any) => {
    heard = "";
    notify(
      e.error === "not-allowed" ? "Microphone access was blocked"
      : e.error === "no-speech" ? "Didn't catch that, try again"
      : "Voice input failed",
    );
  };
  rec.onend = () => {
    setListening(false);
    if (heard) run(heard);
  };
  recRef.current = rec;
  setValue("");
  setListening(true);
  rec.start();
};

  return (
    <>
      <div className="flex items-end justify-between pt-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-[#7b887f]">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </p>
            {streak.count > 0 && (
              <span
                title={
                  streak.loggedToday
                    ? "Today's logged"
                    : "Log a meal today to keep your streak"
                }
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold lg:hidden ${
                  streak.loggedToday
                    ? "bg-[#e2f5e7] text-[#208850]"
                    : "bg-[#fff3d6] text-[#9b7526]"
                }`}
              >
                <Flame size={13} />
                {streak.count} {streak.count === 1 ? "day" : "days"}
                {!streak.loggedToday && (
                  <span className="font-medium"> · log today</span>
                )}
              </span>
            )}
          </div>
          {(() => {
            const h = new Date().getHours();
            const hi =
              h < 12
                ? "Good morning"
                : h < 17
                  ? "Good afternoon"
                  : "Good evening";
            return name ? `${hi}, ${name}` : hi;
          })()}
        </div>
        <button
          onClick={() => setOnboard(true)}
          className="hidden rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#1d8b50] shadow-sm lg:block"
        >
          Edit goals
        </button>
      </div>
      <div className="mt-6">
        {/* <div className="mb-3 flex gap-2 overflow-x-auto">
          <button
            onClick={() => setValue("2 eggs with toast")}
            disabled={working}
            className="whitespace-nowrap rounded-full bg-[#e1f5e6] px-3 py-2 text-xs font-medium text-[#228750]"
          >
            My usual breakfast
          </button>

          <button
            onClick={() => setValue("protein shake")}
            disabled={working}
            className="whitespace-nowrap rounded-full bg-white px-3 py-2 text-xs font-medium text-[#65716b]"
          >
            Protein shake
          </button>

          <button
            onClick={() => setValue("rice with dal and curd")}
            disabled={working}
            className="whitespace-nowrap rounded-full bg-white px-3 py-2 text-xs font-medium text-[#65716b]"
          >
            Yesterday's lunch
          </button>
        </div> */}

        {/* INPUT */}
        <div
          className={`flex items-center gap-2 rounded-2xl border bg-white p-2 shadow-sm transition-all duration-300 ${
            working
              ? "border-[#9bd8ae] shadow-[0_0_0_3px_rgba(30,155,89,0.08)]"
              : "border-[#dfe9e1]"
          }`}
        >
         <button
  onClick={toggleMic}
  aria-label={listening ? "Stop listening" : "Use voice input"}
  className={`grid size-10 shrink-0 place-items-center rounded-xl ${
    listening
      ? "animate-pulse bg-[#d9f5df] text-[#1e9b59] ring-2 ring-[#1e9b59]/40"
      : "bg-[#f1f7f2] text-[#228750]"
  }`}
>
  <Mic size={18} />
</button>

          <input
            value={value}
            disabled={working}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              )
                run();
            }}
            aria-label="Describe your meal"
            className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-[#9ca8a0] disabled:opacity-60"
placeholder={
  listening ? "Listening… say what you ate"
  : working ? "Understanding your meal…"
  : "What did you eat? e.g. 2 rotis with dal"
}          />

          <button
            aria-label="Log meal"
            onClick={() => run()}
            disabled={working || !value.trim()}
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1e9b59] text-white transition-all duration-200 hover:bg-[#17844b] active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {working ? (
              <div className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Send size={17} />
            )}
          </button>
        </div>
        <div className="mt-2 flex justify-end">
          <button
            onClick={() => setManual(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-medium text-[#208850] shadow-sm dark:bg-[#1b2520]"
          >
            <Plus size={13} /> Add manually
          </button>
        </div>

        {/* PROCESSING ANIMATION */}
        {/* PROCESSING OVERLAY */}
        <div
          className={`fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-6 transition-all duration-300 ${
            working
              ? "visible opacity-100"
              : "invisible opacity-0 pointer-events-none"
          }`}
        >
          <div
            className={`w-full max-w-sm rounded-[28px] bg-[#fbfdfb] p-7 text-center shadow-2xl transition-all duration-300 dark:bg-[#17201c] ${
              working ? "translate-y-0 scale-100" : "translate-y-4 scale-95"
            }`}
          >
            {/* Animated icon */}
            <div className="relative mx-auto mb-6 grid size-20 place-items-center">
              <div className="absolute inset-0 animate-ping rounded-full bg-[#1e9b59]/10" />

              <div className="absolute inset-1 animate-spin rounded-full border-[3px] border-[#dceee1] border-t-[#1e9b59]" />

              <div className="relative grid size-12 place-items-center rounded-full bg-[#e5f6e9] text-[#1e9b59]">
                <Utensils size={23} />
              </div>
            </div>

            <h3 className="text-xl font-semibold text-[#17231e] dark:text-[#edf5f0]">
              Creating your food log
            </h3>

            <p
              key={processingStep}
              className="mt-2 min-h-5 animate-pulse text-sm text-[#718078]"
            >
              {processingMessages[processingStep]}
            </p>

            {/* Progress animation */}
            <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-[#e5eee7]">
              <div className="h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-[#1e9b59]" />
            </div>

            <p className="mt-4 text-xs text-[#9aa79e]">
              Analyzing ingredients and nutritional values
            </p>
          </div>
        </div>
      </div>
    
      <div className="mt-6 rounded-[28px] bg-[#19352a] p-6 text-white shadow-[0_18px_40px_-24px_#19352a]">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[#b7d1c2]">Daily fuel</span>
          <span className="text-xs text-[#b7d1c2]">
            {fmt(targets.kcal)} kcal goal
          </span>
        </div>
        <div className="mt-5 flex items-center gap-6">
      <div className="flex shrink-0 flex-col items-center">
  <div
    className="grid size-32 place-items-center rounded-full"
    style={{
      background: `conic-gradient(
        ${exceeded ? "#e88b72" : "#55d783"} ${progress * 3.6}deg,
        #315346 0deg
      )`,
    }}
  >
    <div className="grid size-24 place-items-center rounded-full bg-[#19352a] text-center">
      <div>
        <div className="text-2xl font-semibold tabular-nums">
          {fmt(totals.kcal)}
        </div>
        <div className="text-[10px] text-[#b7d1c2]">
          kcal consumed
        </div>
      </div>
    </div>
  </div>

  <div className={`mt-2 text-xs font-medium ${
    exceeded ? "text-[#f2a18b]" : "text-[#b7d1c2]"
  }`}>
    {exceeded
      ? `${fmt(Math.abs(remaining))} kcal over`
      : `${fmt(remaining)} kcal left`}
  </div>
</div>
        
          <div className="grid flex-1 grid-cols-3 gap-3">
            {[
              ["Protein", totals.protein, targets.protein, "#65d99a"],
              ["Carbs", totals.carbs, targets.carbs, "#e8c86e"],
              ["Fat", totals.fat, targets.fat, "#df9a72"],
            ].map(([l, v, t, c]: any) => (
              <div key={l}>
                <div className="text-xs text-[#b7d1c2]">{l}</div>
                <div className="mt-1 text-lg font-semibold tabular-nums">
                  {fmt(v)}
                  <span className="text-xs font-normal text-[#b7d1c2]">
                    /{t}g
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-[#315346]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (v / t) * 100)}%`,
                      background: c,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        
      </div>
      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Today&apos;s meals</h2>
        <span className="text-xs text-[#7b887f]">
          {meals.flatMap((m: any) => m.items).length} items logged
        </span>
      </div>
      <div className="mt-3 space-y-3">
        {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => (
          <MealCard
            key={type}
            type={type}
            meal={meals.find((m: any) => m.type === type)}
            open={openMeal === type}
            setOpen={() => setOpenMeal(openMeal === type ? null : type)}
            remove={removeItem}
          />
        ))}
      </div>
      {manual && (
        <ManualFood
          onClose={() => setManual(false)}
          onAdd={(cand: Candidate) => {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const mealType = cap(inferMealType(null, new Date(), tz));
            const n = scaleNutrition(cand, cand.portions.piece ?? 100);
            setManual(false);
            setDraft({
              mealType,
              rawText: `Manual: ${cand.name}`,
              items: [
                {
                  key: mkKey(),
                  name: cand.name,
                  foodId: null,
                  qty: 1,
                  unit: "piece",
                  ...n,
                  confidence: 0.9,
                  estimated: false,
                  food: cand,
                  candidates: [cand],
                  query: cand.name,
                },
              ],
            });
          }}
        />
      )}
    </>
  );
}
