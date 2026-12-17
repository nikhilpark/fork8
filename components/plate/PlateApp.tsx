"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleUserRound, Home, TrendingDown, Utensils } from "lucide-react";
import { getMe } from "@/lib/api/me";
import { getDay, saveLog, deleteItem, setDayType as saveDayType, updateItem, restoreItem } from "@/lib/api/logs";
import { adjustTargets, type DayType } from "@/lib/dayTypes";
import { Today } from "./Today";
import { Splash } from "./Splash";
import { Confirm } from "./Confirm";
import { Insights } from "./Insights";
import { StreakCard } from "./StreakCard";
import { Profile } from "./Profile";
import { Onboarding } from "./Onboarding";
import { DEFAULT_TARGETS, cap, fmt, prepItems, todayStr, type Draft, type Item, type Meal } from "./types";
import type { WeekSummary } from "@/lib/weekly";
import type { ItemSnapshot } from "@/lib/api/logs";

type Theme = "light" | "dark" | "system";
const THEME_KEY = "fork8:theme";

type ToastState = {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
} | null;

const nav = [
  { id: "today", label: "Today", icon: Home },
  { id: "insights", label: "Insights", icon: TrendingDown },
  { id: "profile", label: "Profile", icon: CircleUserRound },
];

export default function PlateApp() {
  const router = useRouter();
  const [booting, setBooting] = useState(true);
  const [me, setMe] = useState<any>(null);
  const [screen, setScreen] = useState("today");
  const [meals, setMeals] = useState<Meal[]>([]);
  const [text, setText] = useState("");
  const [streak, setStreak] = useState({ count: 0, loggedToday: false });
  const [week, setWeek] = useState<WeekSummary | null>(null);
  const [dayType, setDayTypeState] = useState<DayType>("normal");
  const [dayTypeLocked, setDayTypeLocked] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [openMeal, setOpenMeal] = useState<string | null>(null);
  const [dark, setDark] = useState(false);
  const [onboard, setOnboard] = useState(false);
  const [onStep, setOnStep] = useState(1);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickLogMeal, setQuickLogMeal] = useState<string | null>(null);

  const toastId = useRef(0);
  const [pendingDelete, setPendingDelete] = useState<ItemSnapshot | null>(null);

  const notify = (m: string, opts?: { actionLabel?: string; onAction?: () => void }) => {
    const id = ++toastId.current;
    setToast({ id, message: m, actionLabel: opts?.actionLabel, onAction: opts?.onAction });
    setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 5000);
  };

  // theme
  const getStoredTheme = (): Theme => {
    try {
      const v = localStorage.getItem(THEME_KEY);
      if (v === "light" || v === "dark" || v === "system") return v;
    } catch {}
    return "system";
  };
  const [theme, setThemeState] = useState<Theme>("system");
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = () => setDark(theme === "dark" || (theme === "system" && mq.matches));
    h();
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [theme]);
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const targets = me?.goal
    ? {
        kcal: me.goal.kcal,
        protein: me.goal.proteinG,
        carbs: me.goal.carbsG,
        fat: me.goal.fatG,
      }
    : DEFAULT_TARGETS;

  const dayTargets = useMemo(
    () => adjustTargets(targets, dayType, me?.profile?.sex),
    [targets.kcal, targets.protein, targets.carbs, targets.fat, dayType, me?.profile?.sex],
  );

  const refreshMe = async () => {
    const m = await getMe();
    if (!m.unauthenticated) setMe(m);
  };

  const loadDay = async () => {
    const d = await getDay(todayStr());
    const grouped: Record<string, Item[]> = {};
    for (const l of d.logs) {
      const t = cap(l.mealType);
      for (const i of l.items) {
        (grouped[t] ??= []).push({
          ...i,
          loggedAt: l.loggedAt,
          rawText: l.rawText,
        } as Item);
      }
    }
    setMeals(Object.entries(grouped).map(([type, items]) => ({ type, items })));
    setStreak({ count: d.streak, loggedToday: d.loggedToday });
    setWeek(d.week ?? null);
    setDayTypeState(d.dayType ?? "normal");
    setDayTypeLocked(!!d.dayTypeLocked);
  };

  const undoDelete = async () => {
    if (!pendingDelete) return;
    try {
      await restoreItem(pendingDelete);
      await loadDay();
      notify("Item restored");
    } catch (e: any) {
      notify(e.message ?? "Couldn't restore item");
    } finally {
      setPendingDelete(null);
    }
  };

  const removeItem = async (item: Item, mealType?: string) => {
    if (!item?.id) return;
    const snapshot: ItemSnapshot = {
      mealType: cap(mealType ?? item.mealType ?? "snack"),
      loggedAt: item.loggedAt ?? null,
      rawText: item.rawText ?? "",
      item,
    };
    try {
      await deleteItem(item.id);
    } catch (e: any) {
      notify(e.message ?? "Couldn't delete item");
      return;
    }
    setPendingDelete(snapshot);
    await loadDay();
    notify("Item removed", { actionLabel: "Undo", onAction: undoDelete });
  };

  const updateItemById = async (item: Item, patch: Record<string, any>) => {
    if (!item.id) return;
    try {
      await updateItem(item.id, patch);
      await loadDay();
      notify("Item updated");
    } catch (e: any) {
      notify(e.message ?? "Couldn't update item");
    }
  };

  const changeDayType = async (t: DayType) => {
    if (t === dayType && dayTypeLocked) return;
    const prev = { type: dayType, locked: dayTypeLocked };
    setDayTypeState(t);
    setDayTypeLocked(true);
    try {
      await saveDayType(todayStr(), t);
      await loadDay();
    } catch (e: any) {
      setDayTypeState(prev.type);
      setDayTypeLocked(prev.locked);
      notify(e.message ?? "Couldn't update day type");
    }
  };

  // boot: who am I?
  useEffect(() => {
    (async () => {
      try {
        const m = await getMe();
        if (m.unauthenticated) {
          router.replace("/login");
          return;
        }
        setMe(m);
        if (!m.profile) setOnboard(true);
        setBooting(false);
      } catch {
        setBooting(false);
        notify("Couldn't reach the server");
      }
    })();
  }, []);

  useEffect(() => {
    if (me?.profile) loadDay().catch(() => notify("Couldn't load today's meals"));
  }, [me]);

  const totals = useMemo(
    () =>
      meals
        .flatMap((m) => m.items)
        .reduce(
          (a, i) => ({
            kcal: a.kcal + i.kcal,
            protein: a.protein + i.protein,
            carbs: a.carbs + i.carbs,
            fat: a.fat + i.fat,
          }),
          { kcal: 0, protein: 0, carbs: 0, fat: 0 },
        ),
    [meals],
  );

  const saveDraft = async () => {
    if (!draft || saving) return;
    setSaving(true);
    try {
      await saveLog(draft.mealType, draft.rawText ?? "", draft.items);
      await loadDay();
      const kcal = draft.items.reduce((a, i) => a + i.kcal, 0);
      notify(`Logged to ${draft.mealType} · ${fmt(kcal)} kcal`);
      setDraft(null);
      setText("");
    } catch (e: any) {
      notify(e.message ?? "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const removeItemHandler = async (item: Item, mealType?: string) => {
    await removeItem(item, mealType);
  };

  if (booting)
    return (
      <div className={dark ? "dark" : ""}>
        <Splash />
      </div>
    );

  if (onboard)
    return (
      <div className={dark ? "dark" : ""}>
      <Onboarding
        step={onStep}
        setStep={setOnStep}
        initial={me}
        onDone={async () => {
          await refreshMe();
          setOnboard(false);
          setOnStep(1);
          setScreen("today");
        }}
        onCancel={
          me?.profile
            ? () => {
                setOnboard(false);
                setOnStep(1);
              }
            : undefined
        }
      />
      </div>
    );

  return (
    <div className={dark ? "dark" : ""}>
      <main className="min-h-screen bg-app text-ink font-sans">
        <div className="mx-auto min-h-screen max-w-md bg-app lg:max-w-6xl lg:px-8">
          <header className="flex items-center justify-between px-5 pb-2 pt-7 lg:px-0">
            <div className="flex items-center gap-2">
              <div className="grid size-8 place-items-center rounded-xl bg-brandsoft text-brandstrong">
                <Utensils size={16} />
              </div>
              <div className="text-xl font-bold tracking-tight">
                fork<span className="text-brand">8</span>
              </div>
            </div>
          </header>
          <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-10">
            <section className="px-5 pb-28 lg:px-0">
              {screen === "today" ? (
                <Today
                  totals={totals}
                  meals={meals}
                  openMeal={openMeal}
                  setOpenMeal={setOpenMeal}
                  name={me?.profile?.name}
                  removeItem={removeItemHandler}
                  setOnboard={setOnboard}
                  targets={dayTargets}
                  dayType={dayType}
                  dayTypeLocked={dayTypeLocked}
                  onDayType={changeDayType}
                  text={text}
                  setText={setText}
                  setDraft={setDraft}
                  notify={notify}
                  streak={streak}
                  week={week}
                  quickLogOpen={quickLogOpen}
                  setQuickLogOpen={setQuickLogOpen}
                  quickLogMeal={quickLogMeal}
                  setQuickLogMeal={setQuickLogMeal}
                  updateItem={updateItemById}
                />
              ) : screen === "insights" ? (
                <Insights refreshMe={refreshMe} notify={notify} />
              ) : (
                <Profile
                  me={me}
                  theme={theme}
                  setTheme={setThemeState}
                  setOnboard={setOnboard}
                />
              )}
            </section>
            <aside className="hidden lg:block lg:pt-10">
              <nav
                className="mb-6 flex gap-2 rounded-3xl border border-line bg-surface p-2 shadow-lg"
                aria-label="Primary navigation"
              >
                {nav.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setScreen(id)}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-3 text-xs font-semibold ${
                      screen === id ? "bg-brandsoft text-brandstrong" : "text-muted hover:text-ink"
                    }`}
                  >
                    <Icon size={17} />
                    {label}
                  </button>
                ))}
              </nav>
              <StreakCard count={streak.count} loggedToday={streak.loggedToday} />
            </aside>
          </div>
        </div>

        {/* Mobile bottom nav with a central Log CTA */}
        <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
          <div className="mx-auto flex max-w-md items-end justify-between gap-2 border-t border-line bg-surface/95 px-3 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setScreen(id)}
                className={`flex min-h-11 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${
                  screen === id ? "text-brandstrong" : "text-muted"
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
            <button
              onClick={() => {
                setScreen("today");
                setQuickLogMeal(null);
                setQuickLogOpen(true);
              }}
              aria-label="Log a meal"
              className="grid h-12 min-h-12 size-12 shrink-0 place-items-center self-center rounded-full bg-brand text-white shadow-xl shadow-brand/30 transition active:scale-95"
            >
              +
            </button>
          </div>
        </div>

        {draft && (
          <Confirm
            draft={draft}
            setDraft={setDraft}
            save={saveDraft}
            notify={notify}
            saving={saving}
          />
        )}
        {toast && (
          <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-hero px-4 py-3 text-sm font-semibold text-white shadow-2xl animate-toast-up max-w-[calc(100vw-32px)]">
            <span className="block">{toast.message}</span>
            {toast.actionLabel && (
              <button
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="mt-1 text-lime underline"
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
