"use client";
import { useEffect, useState } from "react";
import { computeTargets, type Sex, type Activity, type GoalType } from "@/lib/targets";
import { submitOnboarding } from "@/lib/api/me";
import { ACTIVITY, DIETS, SEXES } from "./constants";

type Form = {
  heightCm: string;
  weightKg: string;
  age: string;
  name: string;
  sex: Sex;
  activity: Activity;
  dietType: "veg" | "eggetarian" | "non_veg";
  goal: GoalType;
  rate: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export function Onboarding({ step, setStep, initial, onDone, onCancel }: any) {
  const labels = [
    "Your basics",
    "Movement",
    "Your goal",
    "Your diet",
    "Your targets",
  ];
  const p = initial?.profile;
  const g = initial?.goal;
  const [form, setForm] = useState<Form>({
    heightCm: p?.heightCm?.toString() ?? "",
    name: p?.name ?? "",
    weightKg: p?.weightKg?.toString() ?? "",
    age: p?.age?.toString() ?? "",
    sex: p?.sex ?? "male",
    activity: p?.activityLevel ?? "moderate",
    dietType: p?.dietType ?? "non_veg",
    goal: g?.type ?? "lose",
    rate: g?.rateKgPerWeek || 0.5,
    kcal: g?.kcal ?? 2000,
    proteinG: g?.proteinG ?? 120,
    carbsG: g?.carbsG ?? 220,
    fatG: g?.fatG ?? 60,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const h = +form.heightCm,
    w = +form.weightKg,
    a = +form.age;
  const step1Ok =
    form.name.trim().length > 0 &&
    h >= 100 &&
    h <= 250 &&
    w >= 30 &&
    w <= 300 &&
    a >= 18 &&
    a <= 100;
  // compute starting targets when we reach the last screen
  useEffect(() => {
    if (step !== 5) return;
    const t = computeTargets({
      heightCm: h,
      weightKg: w,
      age: a,
      sex: form.sex,
      activity: form.activity,
      goal: form.goal,
      rateKgPerWeek: form.goal === "maintain" ? 0 : form.rate,
    });
    set({ kcal: t.kcal, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG });
  }, [step]);

  const submit = async () => {
    setBusy(true);
    setErr("");
    try {
      await submitOnboarding({
        heightCm: h,
        weightKg: w,
        name: form.name.trim(),
        age: a,
        sex: form.sex,
        activityLevel: form.activity,
        dietType: form.dietType,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        goalType: form.goal,
        rateKgPerWeek: form.goal === "maintain" ? 0 : form.rate,
        kcal: form.kcal,
        proteinG: form.proteinG,
        carbsG: form.carbsG,
        fatG: form.fatG,
      });
      await onDone();
    } catch (e: any) {
      setErr(e.message ?? "Couldn't save");
    } finally {
      setBusy(false);
    }
  };

  const pick = (on: boolean) =>
    on
      ? "border-[#28a866] bg-[#e7f7ea] text-[#208850]"
      : "border-[#e1eae2] bg-white";

  return (
    <main className="min-h-screen bg-[#f6f8f6] px-5 py-8 text-[#17231e]">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <span className="text-xl font-semibold">
            fork<span className="text-[#28a866]">8</span>
          </span>
          <span className="text-sm text-[#89968e]">{step} of 5</span>
        </div>
        <div className="mt-5 h-1.5 rounded-full bg-[#dce9de]">
          <div
            className="h-full rounded-full bg-[#28a866] transition-all"
            style={{ width: `${step * 20}%` }}
          />
        </div>

        <div className="pt-16">
          <p className="text-sm font-medium text-[#28a866]">
            {labels[step - 1]}
          </p>

          {step === 1 && (
            <>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight">
                Let&apos;s get to know you.
              </h1>
              <p className="mt-3 text-[#718078]">
                We&apos;ll use this to set a starting point for your targets.
              </p>

              <label className="mt-9 block text-sm text-[#718078]">
                What should we call you?
                <input
                  type="text"
                  autoComplete="given-name"
                  maxLength={40}
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  placeholder="Your first name"
                  className="mt-2 h-12 w-full rounded-xl border border-[#dce7de] bg-white px-3 outline-none focus:border-[#28a866]"
                />
              </label>

              <div className="mt-5 grid grid-cols-3 gap-3">
                {(
                  [
                    ["Height (cm)", "heightCm"],
                    ["Weight (kg)", "weightKg"],
                    ["Age", "age"],
                  ] as const
                ).map(([label, key]) => (
                  <label key={key} className="text-sm text-[#718078]">
                    {label}
                    <input
                      type="number"
                      inputMode="decimal"
                      value={form[key]}
                      onChange={(e) =>
                        set({ [key]: e.target.value } as Partial<Form>)
                      }
                      className="mt-2 h-12 w-full rounded-xl border border-[#dce7de] bg-white px-3 outline-none focus:border-[#28a866]"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {SEXES.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => set({ sex: s.key })}
                    className={`rounded-2xl border p-3 text-sm font-medium ${pick(form.sex === s.key)}`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
              {!step1Ok && (form.heightCm || form.weightKg || form.age) && (
                <p className="mt-3 text-xs text-[#89968e]">
                  Add your name, height 100–250 cm, weight 30–300 kg, and age
                  18+.
                </p>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="mt-3 text-4xl font-semibold">
                How active are you?
              </h1>
              <div className="mt-8 space-y-3">
                {ACTIVITY.map((x) => (
                  <button
                    key={x.key}
                    onClick={() => set({ activity: x.key })}
                    className={`w-full rounded-2xl border bg-white p-4 text-left ${form.activity === x.key ? "border-[#28a866] ring-2 ring-[#d8f3df]" : "border-[#e1eae2]"}`}
                  >
                    <div className="font-medium">{x.title}</div>
                    <div className="mt-1 text-sm text-[#89968e]">{x.desc}</div>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="mt-3 text-4xl font-semibold">
                What&apos;s your goal?
              </h1>
              <div className="mt-8 grid grid-cols-3 gap-2">
                {(["lose", "maintain", "gain"] as GoalType[]).map((x) => (
                  <button
                    key={x}
                    onClick={() => set({ goal: x })}
                    className={`rounded-2xl border p-4 font-medium capitalize ${pick(form.goal === x)}`}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {form.goal !== "maintain" && (
                <label className="mt-10 block text-sm text-[#718078]">
                  Weekly pace: <strong>{form.rate.toFixed(2)} kg/week</strong>
                  <input
                    type="range"
                    min={0.25}
                    max={1}
                    step={0.05}
                    value={form.rate}
                    onChange={(e) => set({ rate: Number(e.target.value) })}
                    className="mt-5 w-full accent-[#28a866]"
                  />
                  <div className="mt-2 flex justify-between text-xs">
                    <span>0.25 kg/week</span>
                    <span>1 kg/week</span>
                  </div>
                </label>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="mt-3 text-4xl font-semibold">How do you eat?</h1>
              <div className="mt-8 space-y-3">
                {DIETS.map((x) => (
                  <button
                    key={x.key}
                    onClick={() => set({ dietType: x.key })}
                    className={`w-full rounded-2xl border p-5 text-left font-medium ${pick(form.dietType === x.key)}`}
                  >
                    {x.title}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h1 className="mt-3 text-4xl font-semibold">
                Your starting point.
              </h1>
              <p className="mt-3 text-[#718078]">
                Tap any number to adjust. You can change these later in your
                profile.
              </p>
              <div className="mt-8 space-y-3">
                {(
                  [
                    ["Calories", "kcal", "kcal"],
                    ["Protein", "proteinG", "g"],
                    ["Carbs", "carbsG", "g"],
                    ["Fat", "fatG", "g"],
                  ] as const
                ).map(([label, key, unit]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between rounded-2xl bg-white p-4"
                  >
                    <span className="text-[#718078]">{label}</span>
                    <span className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        value={form[key]}
                        onChange={(e) =>
                          set({
                            [key]: Number(e.target.value),
                          } as Partial<Form>)
                        }
                        className="w-24 rounded-lg border border-[#dce7de] px-2 py-1 text-right font-semibold tabular-nums outline-none focus:border-[#28a866]"
                      />
                      <span className="text-sm text-[#89968e]">{unit}</span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        {err && <p className="mt-6 text-sm text-red-600">{err}</p>}

        <button
          onClick={() => (step === 5 ? submit() : setStep(step + 1))}
          disabled={busy || (step === 1 && !step1Ok)}
          className="mt-12 min-h-14 w-full rounded-2xl bg-[#1e9b59] font-semibold text-white disabled:opacity-50"
        >
          {step === 5 ? (busy ? "Saving…" : "Start tracking") : "Continue"}
        </button>
        {step > 1 && (
          <button
            onClick={() => setStep(step - 1)}
            className="mt-3 w-full py-3 text-sm text-[#718078]"
          >
            Back
          </button>
        )}
        {step === 1 && onCancel && (
          <button
            onClick={onCancel}
            className="mt-3 w-full py-3 text-sm text-[#718078]"
          >
            Cancel
          </button>
        )}
      </div>
    </main>
  );
}
