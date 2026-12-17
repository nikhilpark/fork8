"use client";
import { useEffect, useRef } from "react";
import { Keyboard, Loader2, Mic, Plus, Sparkles, Square } from "lucide-react";
import { Sheet, Button, cx } from "./ui";
import { MEAL_META, MEAL_TYPES, MealIcon } from "./MealIcon";

const EXAMPLES = [
  "2 rotis, dal and salad",
  "3 boiled eggs + toast",
  "Paneer bhurji with 1 roti",
];

export function QuickLogSheet({
  open,
  onClose,
  value,
  setValue,
  mealType,
  setMealType,
  working,
  listening,
  onVoice,
  onManual,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  value: string;
  setValue: (v: string) => void;
  mealType: string;
  setMealType: (v: string) => void;
  working: boolean;
  listening: boolean;
  onVoice: () => void;
  onManual: () => void;
  onSubmit: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => ref.current?.focus(), 260);
      return () => clearTimeout(t);
    }
  }, [open]);

  const submit = () => {
    if (!value.trim() || working) return;
    onSubmit();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Quick log"
      title="What did you eat?"
      footer={
        <div className="space-y-2.5">
          <Button
            size="lg"
            className="w-full"
            onClick={submit}
            disabled={!value.trim() || working || listening}
          >
            {working ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Understanding your meal…
              </>
            ) : (
              <>
                <Sparkles size={18} /> Analyze meal
              </>
            )}
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={onVoice} disabled={working}>
              {listening ? <Square size={15} className="fill-current" /> : <Mic size={16} />}
              {listening ? "Stop listening" : "Voice input"}
            </Button>
            <Button variant="secondary" onClick={onManual} disabled={working}>
              <Plus size={16} /> Add manually
            </Button>
          </div>
        </div>
      }
    >
      <div className="pb-2">
        <p className="text-xs font-semibold text-muted">Meal</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {MEAL_TYPES.map((m) => {
            const meta = MEAL_META[m];
            const active = mealType === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMealType(m)}
                className={cx(
                  "flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 text-[11px] font-semibold transition-all",
                  active
                    ? "border-brand bg-brandsoft text-brandstrong shadow-sm"
                    : "border-line bg-surface text-muted hover:bg-surface2",
                )}
                aria-pressed={active}
                style={active ? { borderColor: meta.color, backgroundColor: meta.bg, color: meta.color } : undefined}
              >
                <MealIcon type={m} size={16} className="size-8" />
                {m}
              </button>
            );
          })}
        </div>

        <div
          className={cx(
            "mt-4 rounded-[24px] border bg-surface2 p-3 transition-all",
            listening ? "border-brand ring-4 ring-brand/10" : "border-line focus-within:border-brand focus-within:bg-surface focus-within:ring-4 focus-within:ring-brand/10",
          )}
        >
          {listening ? (
            <div className="flex min-h-[112px] flex-col items-center justify-center gap-3 py-3">
              <div className="flex items-end gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span
                    key={i}
                    className="animate-wave w-1.5 rounded-full bg-brand"
                    style={{ height: 16 + (i % 3) * 8, animationDelay: `${i * 90}ms` }}
                  />
                ))}
              </div>
              <p className="text-sm font-semibold text-brand">Listening… speak naturally</p>
              <p className="text-xs text-muted">{value || "Try: “two rotis and dal”"}</p>
            </div>
          ) : (
            <textarea
              ref={ref}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={3}
              maxLength={500}
              placeholder="e.g. 2 rotis, a katori of dal, salad and a glass of buttermilk"
              className="w-full resize-none bg-transparent text-[15px] leading-6 text-ink outline-none placeholder:text-muted/65"
            />
          )}
        </div>

        {!listening && !value && (
          <div className="mt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
              <Keyboard size={12} /> Try one
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setValue(ex)}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-brand/40 hover:bg-brandsoft hover:text-brandstrong"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-brandsoft/70 px-3.5 py-3 text-xs leading-5 text-brandstrong">
          <Sparkles size={14} className="mt-0.5 shrink-0" />
          <p>
            Just describe it naturally — we&apos;ll split the items, match portions, and
            calculate calories and macros for you to review.
          </p>
        </div>
      </div>
    </Sheet>
  );
}
