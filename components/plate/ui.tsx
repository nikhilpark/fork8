"use client";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2, X } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "lime" | "soft";
type BtnSize = "sm" | "md" | "lg";

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
}) {
  const v: Record<BtnVariant, string> = {
    primary:
      "bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brandstrong active:scale-[0.98]",
    secondary:
      "bg-surface2 text-ink hover:bg-surface3 active:scale-[0.98]",
    ghost: "text-muted hover:bg-surface2 hover:text-ink",
    danger:
      "bg-danger text-white shadow-lg shadow-danger/20 hover:brightness-95 active:scale-[0.98]",
    lime: "bg-lime text-hero shadow-lg shadow-lime/20 hover:brightness-95 active:scale-[0.98]",
    soft: "bg-brandsoft text-brandstrong hover:brightness-95 active:scale-[0.98]",
  };
  const s: Record<BtnSize, string> = {
    sm: "min-h-9 rounded-xl px-3 text-xs gap-1.5",
    md: "min-h-11 rounded-2xl px-4 text-sm gap-2",
    lg: "min-h-14 rounded-2xl px-5 text-[15px] gap-2",
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:pointer-events-none disabled:opacity-50",
        v[variant],
        s[size],
        className,
      )}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function IconButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-2xl text-muted transition-all duration-200 hover:bg-surface2 hover:text-ink active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-40",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cx(
        "rounded-[28px] border border-line bg-surface shadow-[0_14px_40px_-28px_rgba(14,53,39,0.35)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cx("text-[11px] font-bold uppercase tracking-[0.16em] text-muted", className)}>
      {children}
    </p>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  maxWidth = "sm:max-w-md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[3px] animate-fade-in sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <button
        aria-label="Close sheet"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        tabIndex={-1}
      />
      <div
        className={cx(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[32px] bg-surface text-ink shadow-2xl animate-sheet-up sm:rounded-[32px]",
          maxWidth,
        )}
      >
        <div className="shrink-0 px-5 pb-3 pt-3">
          <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-line sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                  {eyebrow}
                </p>
              )}
              <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-[22px]">
                {title}
              </h2>
            </div>
            <IconButton onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 size-10">
              <X size={19} />
            </IconButton>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-line/70 bg-surface/95 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-xs font-semibold text-muted">
        {label}
        {hint && <span className="font-normal text-muted/80">{hint}</span>}
      </span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-2xl border border-line bg-surface2 px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/10";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("shimmer rounded-2xl", className)} />;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx("flex rounded-2xl border border-line bg-surface2 p-1", className)}
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-9 flex-1 rounded-xl px-3 text-xs font-semibold transition-all",
            value === o.value
              ? "bg-surface text-ink shadow-sm"
              : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
