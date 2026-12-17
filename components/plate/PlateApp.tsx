"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleUserRound, Home, TrendingDown, Utensils } from "lucide-react";
import { getMe } from "@/lib/api/me";
import { getDay, saveLog, deleteItem } from "@/lib/api/logs";
import { Today } from "./Today";
import { Confirm } from "./Confirm";
import { Insights } from "./Insights";
import { StreakCard } from "./StreakCard";
import { Profile } from "./Profile";
import { Onboarding } from "./Onboarding";
import { DEFAULT_TARGETS, cap, fmt, prepItems, todayStr, type Draft, type Item, type Meal } from "./types";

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
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [openMeal, setOpenMeal] = useState<string | null>("Breakfast");
  const [dark, setDark] = useState(false);
  const [onboard, setOnboard] = useState(false);
  const [onStep, setOnStep] = useState(1);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3000);
  };

  const targets = me?.goal
    ? {
        kcal: me.goal.kcal,
        protein: me.goal.proteinG,
        carbs: me.goal.carbsG,
        fat: me.goal.fatG,
      }
    : DEFAULT_TARGETS;

  const refreshMe = async () => {
    const m = await getMe();
    if (!m.unauthenticated) setMe(m);
  };

  const loadDay = async () => {
    const d = await getDay(todayStr());
    const grouped: Record<string, Item[]> = {};
    for (const l of d.logs) (grouped[cap(l.mealType)] ??= []).push(...l.items);
    setMeals(Object.entries(grouped).map(([type, items]) => ({ type, items })));
    setStreak({ count: d.streak, loggedToday: d.loggedToday });
  };

  // boot: who am I?
  useEffect(() => {
    (async () => {
      const m = await getMe();
      if (m.unauthenticated) {
        router.replace("/login");
        return;
      }
      setMe(m);
      if (!m.profile) setOnboard(true);
      setBooting(false);
    })().catch(() => {
      setBooting(false);
      notify("Couldn't reach the server");
    });
  }, []);

  // load today's meals once we know the user has a profile
  useEffect(() => {
    if (me?.profile)
      loadDay().catch(() => notify("Couldn't load today's meals"));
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

  const removeItem = async (item: Item) => {
    if (!item.id) return;
    try {
      await deleteItem(item.id);
      await loadDay();
    } catch (e: any) {
      notify(e.message ?? "Couldn't delete");
    }
  };

  if (booting)
    return (
      <div className="grid min-h-screen place-items-center text-sm text-[#7b887f]">
        Loading…
      </div>
    );

  if (onboard)
    return (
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
    );
  return (
    <div className={dark ? "dark" : ""}>
      <main className="min-h-screen bg-[#f6f8f6] text-[#17231e] dark:bg-[#111715] dark:text-[#edf5f0] font-sans">
        <div className="mx-auto min-h-screen max-w-md bg-[#f6f8f6] dark:bg-[#111715] lg:max-w-6xl lg:px-8">
          <header className="flex items-center justify-between px-5 pb-2 pt-7 lg:px-0">
            <div>
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-xl bg-[#d9f5df] text-[#167a46]">
                  <Utensils size={16} />
                </div>
                <span className="text-xl font-semibold tracking-tight">
            fork<span className="text-[#28a866]">8</span>
                </span>
              </div>
            </div>
            {/* <button
              onClick={() => setDark(!dark)}
              className="grid size-11 place-items-center rounded-full bg-white text-[#65716b] shadow-sm dark:bg-[#1d2722]"
              aria-label="Toggle theme"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button> */}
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
                  removeItem={removeItem}
                  setOnboard={setOnboard}
                  targets={targets}
                  text={text}
                  setText={setText}
                  setDraft={setDraft}
                  notify={notify}
                  streak={streak}
                />
              ) : screen === "insights" ? (
                <Insights refreshMe={refreshMe} notify={notify} />
              ) : (
                <Profile
                  dark={dark}
                  setDark={setDark}
                  setOnboard={setOnboard}
                  me={me}
                />
              )}
            </section>
            <aside className="hidden lg:block lg:pt-10">
              <nav
                className="mb-6 flex gap-2 rounded-2xl bg-white p-2 shadow-sm"
                aria-label="Primary navigation"
              >
                {nav.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setScreen(id)}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium ${screen === id ? "bg-[#e2f5e7] text-[#198a4e]" : "text-[#8b9890]"}`}
                  >
                    <Icon size={17} />
                    {label}
                  </button>
                ))}
              </nav>
              <StreakCard
                count={streak.count}
                loggedToday={streak.loggedToday}
              />
            </aside>
          </div>
          <div className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-[#e5ebe6] bg-white/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur dark:border-[#26322b] dark:bg-[#17201c]/95 lg:hidden">
            <nav className="flex justify-around">
              {nav.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setScreen(id)}
                  className={`flex min-h-11 min-w-20 flex-col items-center gap-1 text-[11px] font-medium ${screen === id ? "text-[#198a4e]" : "text-[#8b9890]"}`}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </main>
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
        <div className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#19352a] px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}{" "}
    </div>
  );
}
