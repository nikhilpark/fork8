"use client";
import { useEffect, useRef, useState } from "react";
import { Flame, Lock, Pencil, Plus, Sparkles, Utensils } from "lucide-react";
import { parseMealText } from "@/lib/api/parse";
import { scaleNutrition, type Candidate } from "@/lib/nutrition";
import { inferMealType } from "@/lib/parser/mealType";
import { FuelCard } from "./FuelCard";
import { MealsList } from "./MealsList";
import { ManualFood } from "./ManualFood";
import { WeeklyCard } from "./WeeklyCard";
import { DayAdaptive } from "./DayAdaptive";
import { DayTypeIcon } from "./DayTypeIcon";
import { DayTypeSheet } from "./DayTypeSheet";
import { QuickLogSheet } from "./QuickLogSheet";
import { DAY_TYPE_META, normalizeDayType, type DayType } from "@/lib/dayTypes";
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
  week,
  dayType = "normal",
  dayTypeLocked = false,
  onDayType,
  quickLogOpen,
  setQuickLogOpen,
  quickLogMeal,
  setQuickLogMeal,
  updateItem,
}: any) {
  const activeDayType = normalizeDayType(dayType);
  const activeDayMeta = DAY_TYPE_META[activeDayType];
  const [processingStep, setProcessingStep] = useState(0);
  const [working, setWorking] = useState(false);
  const [listening, setListening] = useState(false);
  const [manual, setManual] = useState(false);
  const [dayTypeSheet, setDayTypeSheet] = useState(false);

  const remaining = targets.kcal - totals.kcal;
  const progress = Math.min(100, (totals.kcal / targets.kcal) * 100);
  const exceeded = remaining < 0;
  const itemCount = meals.flatMap((m: any) => m.items).length;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const defaultQuickMeal = inferMealType(null, new Date(), tz);

  const run = async (t: string = value, mealType?: string) => {
    if (!t.trim() || working) return;
    setWorking(true);
    try {
      const parsed = await parseMealText(t);
      setDraft({
        ...parsed,
        mealType: mealType ?? parsed.mealType,
        items: prepItems(parsed.items),
        rawText: t,
      });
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
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    let heard = "";
    rec.onresult = (e: any) => {
      heard = Array.from(e.results).map((r: any) => r[0]?.transcript).join(" ").trim();
      setValue(heard);
    };
    rec.onerror = (e: any) => {
      heard = "";
      notify(
        e.error === "not-allowed"
          ? "Microphone access was blocked"
          : e.error === "no-speech"
            ? "Didn't catch that, try again"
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

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const hour = new Date().getHours();
  const greeting = name
    ? `${hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, ${name}`
    : hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  const openQuickLog = (meal?: string) => {
    if (meal) setQuickLogMeal(cap(meal));
    else setQuickLogMeal(null);
    setQuickLogOpen(true);
  };

  const submitQuickLog = () => {
    if (working) return;
    const mt = quickLogMeal ?? defaultQuickMeal ?? "breakfast";
    run(value, mt);
    setQuickLogOpen(false);
  };

  const macros: [string, number, number, string][] = [
    ["Protein", totals.protein, targets.protein, "var(--brand)"],
    ["Carbs", totals.carbs, targets.carbs, "var(--warning)"],
    ["Fat", totals.fat, targets.fat, "var(--coral)"],
  ];

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pt-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {todayLabel}
            </p>
            {streak.count > 0 && (
              <span
                title={
                  streak.loggedToday
                    ? "Today's logged"
                    : "Log a meal today to keep your streak"
                }
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${
                  streak.loggedToday
                    ? "bg-brandsoft text-brandstrong"
                    : "bg-warningsoft text-warning"
                }`}
              >
                <Flame size={11} />
                {streak.count}d
              </span>
            )}
          </div>
          <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight">
            {greeting}
          </h1>
        </div>
        <button
          onClick={() => setOnboard(true)}
          aria-label="Edit goals"
          title="Edit goals"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 text-xs font-semibold text-brandstrong shadow-sm"
        >
          <Pencil size={13} />
          <span className="hidden sm:inline">Edit goals</span>
        </button>
      </div>

      {/* Daily fuel hero */}
      <FuelCard
        totals={totals}
        targets={targets}
        dayType={activeDayType}
        dayTypeLocked={dayTypeLocked}
        setDayTypeSheet={() => setDayTypeSheet(true)}
        macros={macros}
        exceeded={exceeded}
        remaining={remaining}
        progress={progress}
      />

      <DayAdaptive
        dayType={activeDayType}
        targets={targets}
        totals={totals}
        meals={meals}
        notify={notify}
        onLog={(text: string, mealType?: string) => {
          if (working) return;
          setValue(text);
          run(text, mealType);
        }}
      />

      {week && <WeeklyCard week={week} />}

      {/* Quick log trigger */}
      <section className="mt-4">
        <div className="flex items-center gap-2 rounded-[24px] border border-line bg-surface p-2 shadow-lg">
          <button
            onClick={() => openQuickLog()}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand text-white transition active:scale-[0.98]"
          >
            <Sparkles size={17} />
            Log a meal
          </button>
          <button
            onClick={() => setManual(true)}
            aria-label="Add manually"
            title="Add manually"
            className="grid min-h-12 size-12 shrink-0 place-items-center rounded-2xl bg-surface2 text-muted transition hover:bg-surface3 hover:text-ink"
          >
            <Plus size={18} />
          </button>
        </div>
        <p className="mt-2 px-1 text-xs text-muted">
          Type what you ate, use voice, or add a custom food manually.
        </p>
      </section>

      {/* Today's meals */}
      <MealsList
        meals={meals}
        openMeal={openMeal}
        setOpenMeal={setOpenMeal}
        remove={removeItem}
        onAdd={openQuickLog}
        updateItem={updateItem}
      />

      {/* Quick log sheet */}
      <QuickLogSheet
        open={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        value={value}
        setValue={setValue}
        mealType={quickLogMeal ?? defaultQuickMeal ?? "breakfast"}
        setMealType={setQuickLogMeal}
        working={working}
        listening={listening}
        onVoice={toggleMic}
        onManual={() => {
          setQuickLogOpen(false);
          setManual(true);
        }}
        onSubmit={submitQuickLog}
      />

      {manual && (
        <ManualFood
          onClose={() => setManual(false)}
          onAdd={(cand: Candidate) => {
            const tz2 = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const mealType = cap(inferMealType(null, new Date(), tz2));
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
            setQuickLogOpen(false);
          }}
        />
      )}

      {dayTypeSheet && (
        <DayTypeSheet
          current={activeDayType}
          locked={dayTypeLocked}
          dateLabel="today"
          onClose={() => setDayTypeSheet(false)}
          onConfirm={(t: DayType) => {
            setDayTypeSheet(false);
            onDayType?.(t);
          }}
        />
      )}

      {/* Processing overlay */}
      <div
        className={`fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-6 transition-all duration-300 ${
          working ? "pointer-events-auto visible opacity-100" : "pointer-events-none invisible opacity-0"
        }`}
      >
        <div
          className={`w-full max-w-sm rounded-[32px] bg-surface p-7 text-center shadow-2xl transition-all duration-300  ${
            working ? "translate-y-0 scale-100" : "translate-y-4 scale-95"
          }`}
        >
          <div className="relative mx-auto mb-6 grid size-20 place-items-center">
            <div className="absolute inset-0 animate-ping rounded-full bg-brand/10" />
            <div className="absolute inset-1 animate-spin rounded-full border-[3px] border-brand/20 border-t-brand" />
            <div className="relative grid size-12 place-items-center rounded-2xl bg-brandsoft text-brandstrong">
              <Utensils size={23} />
            </div>
          </div>
          <h3 className="text-xl font-semibold">Creating your food log</h3>
          <p
            key={processingStep}
            className="mt-2 min-h-5 animate-pulse text-sm text-muted"
          >
            {[
              "Understanding your meal...",
              "Identifying food items...",
              "Estimating portion sizes...",
              "Calculating calories and macros...",
              "Preparing your food log...",
            ][processingStep]}
          </p>
          <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-surface2">
            <div className="h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-brand" />
          </div>
          <p className="mt-4 text-xs text-muted">Analyzing ingredients and nutritional values</p>
        </div>
      </div>

      {manual && (
        <ManualFood
          onClose={() => setManual(false)}
          onAdd={(cand: Candidate) => {
            const tz2 = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const mealType = cap(inferMealType(null, new Date(), tz2));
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
            setQuickLogOpen(false);
          }}
        />
      )}
    </>
  );
}
