"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";

const ACTION_W = 92;
const FULL_SWIPE = 148;
let closeActive: (() => void) | null = null;

/**
 * Swipe-right row: reveals a Delete action on the left; a full swipe deletes.
 * Tap opens the row's primary action (edit). Vertical scrolling stays native.
 */
export function SwipeableRow({
  children,
  onTap,
  onDelete,
  deleteLabel = "Delete",
  className,
}: {
  children: ReactNode;
  onTap?: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  className?: string;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; dx: number; axis: "x" | "y" | null }>({
    x: 0,
    y: 0,
    dx: 0,
    axis: null,
  });
  const moved = useRef(false);
  const haptic = useRef(false);
  const closeRef = useRef<() => void>(() => {});
  closeRef.current = () => setDx(0);

  useEffect(() => () => {
    if (closeActive === closeRef.current) closeActive = null;
  }, []);

  const open = () => setDx(ACTION_W);
  const close = () => setDx(0);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    moved.current = false;
    haptic.current = false;
    start.current = { x: e.clientX, y: e.clientY, dx, axis: null };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    const ddx = e.clientX - s.x;
    const ddy = e.clientY - s.y;
    if (!s.axis) {
      if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
      if (Math.abs(ddx) > Math.abs(ddy) * 1.2) {
        s.axis = "x";
        setDragging(true);
        if (closeActive && closeActive !== closeRef.current) closeActive();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else {
        s.axis = "y";
      }
    }
    if (s.axis !== "x") return;
    moved.current = true;
    e.preventDefault();
    const raw = s.dx + ddx;
    setDx(raw < 0 ? raw * 0.15 : Math.min(raw, ACTION_W + 48));
    if (raw > 64 && !haptic.current) {
      haptic.current = true;
      navigator.vibrate?.(8);
    }
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (s.axis === "x") {
      const raw = s.dx + (e.clientX - s.x);
      setDragging(false);
      if (raw > FULL_SWIPE && onDelete) {
        navigator.vibrate?.(18);
        setDx(0);
        if (closeActive === closeRef.current) closeActive = null;
        onDelete();
      } else if (raw > 52) {
        open();
        closeActive = closeRef.current;
      } else {
        close();
        if (closeActive === closeRef.current) closeActive = null;
      }
      start.current.axis = null;
      setTimeout(() => (moved.current = false), 60);
    }
  };

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      <div
        className="absolute inset-y-0 left-0 flex items-stretch"
        style={{ width: ACTION_W }}
        aria-hidden={dx < 4}
      >
        <button
          type="button"
          tabIndex={dx > 4 ? 0 : -1}
          onClick={() => {
            setDx(0);
            if (closeActive === closeRef.current) closeActive = null;
            onDelete?.();
          }}
          className="flex w-full flex-col items-center justify-center gap-0.5 bg-danger text-white transition active:brightness-95"
          aria-label={deleteLabel}
        >
          <Trash2 size={17} />
          <span className="text-[10px] font-bold uppercase tracking-wider">{deleteLabel}</span>
        </button>
      </div>
      <div
        role={onTap ? "button" : undefined}
        tabIndex={onTap ? 0 : undefined}
        aria-label={onTap ? "Edit item" : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          setDragging(false);
          close();
        }}
        onKeyDown={(e) => {
          if (onTap && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onTap();
          }
        }}
        onClick={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (dx > 4) {
            close();
            if (closeActive === closeRef.current) closeActive = null;
            return;
          }
          onTap?.();
        }}
        className="relative z-10 touch-pan-y select-none bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50"
        style={{
          transform: `translate3d(${dx}px,0,0)`,
          transition: dragging ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
