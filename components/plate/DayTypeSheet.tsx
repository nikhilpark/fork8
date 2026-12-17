"use client";
import { useState } from "react";
import { Check, Lock, X } from "lucide-react";
import { DAY_TYPES, DAY_TYPE_META, type DayType } from "@/lib/dayTypes";
import { DayTypeIcon } from "./DayTypeIcon";

const shortName = (t: DayType) => DAY_TYPE_META[t].label.replace(/ day$/, "");

export function DayTypeSheet({
  current,
  locked,
  dateLabel,
  onClose,
  onConfirm,
}: {
  current: DayType;
  locked: boolean;
  dateLabel: string;
  onClose: () => void;
  onConfirm: (t: DayType) => void;
}) {
  const [selected, setSelected] = useState<DayType>(current);
  const meta = DAY_TYPE_META[selected];
  const changed = selected !== current;
  const canConfirm = !locked || changed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Day type"
    >
      <button
        aria-label="Close day type sheet"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        tabIndex={-1}
      />
      <div className="relative w-full max-w-md rounded-t-[32px] bg-surface p-5 pb-8 text-ink shadow-2xl  dark:text-ink sm:rounded-[32px] sm:pb-6">
        <div className="mx-auto h-1 w-10 rounded-full bg-surface3 sm:hidden" />
        <div className="mt-4 flex items-start justify-between gap-3 sm:mt-1">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-brandstrong dark:text-brandstrong">
              {locked && <Lock size={11} />}
              {locked ? `Locked for ${dateLabel}` : `Set for ${dateLabel}`}
            </p>
            <h2 className="mt-1 text-xl font-semibold">
              {locked ? "Day type is locked" : "Choose today's day type"}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface2 dark:hover:bg-surface2"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-2 text-sm leading-5 text-muted dark:text-muted">
          {locked
            ? "It stays fixed for the rest of the day. Only change it if you really need to — your targets and weekly budget will update."
            : "This sets your target once for the whole day and locks it in."}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {DAY_TYPES.map((t) => {
            const m = DAY_TYPE_META[t];
            const active = selected === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setSelected(t)}
                aria-pressed={active}
                className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                  active
                    ? "shadow-sm"
                    : "border-line hover:bg-surface dark:border-line dark:hover:bg-surface2"
                }`}
                style={
                  active
                    ? { backgroundColor: m.bg, borderColor: m.color, color: m.color }
                    : undefined
                }
              >
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-xl"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.65)" : m.soft }}
                >
                  <DayTypeIcon type={t} size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{shortName(t)}</span>
                  <span className="mt-0.5 block text-[11px] opacity-75">
                    {m.deltaLabel || "Usual target"}
                  </span>
                </span>
                {active && <Check size={15} className="ml-auto shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="min-h-11 flex-1 rounded-2xl bg-surface2 px-4 text-sm font-medium text-muted transition hover:bg-surface2 dark:bg-surface2 dark:text-muted"
          >
            Cancel
          </button>
          <button
            onClick={() => canConfirm && onConfirm(selected)}
            disabled={!canConfirm}
            className="inline-flex min-h-11 flex-[1.4] items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brandstrong disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock size={14} />
            {!locked
              ? `Lock in ${shortName(selected)}`
              : changed
                ? `Change to ${shortName(selected)}`
                : "Locked"}
          </button>
        </div>
      </div>
    </div>
  );
}
