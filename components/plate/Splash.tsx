"use client";
import { Utensils } from "lucide-react";

/**
 * Full-screen loading splash shown while the session/me data boots.
 * Uses the design tokens so it follows light/dark/system theme.
 */
export function Splash() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-app px-6 text-center">
      {/* ambient blobs */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-lime/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -left-32 h-56 w-56 rounded-full bg-coral/10 blur-3xl" />

      <div className="relative flex w-full max-w-sm flex-col items-center gap-5 animate-pop-in">
        {/* logo tile */}
        <div className="grid size-20 place-items-center rounded-[28px] bg-gradient-to-br from-brand to-brandstrong text-white shadow-[0_24px_50px_-20px_rgba(30,157,89,0.55)]">
          <Utensils size={30} strokeWidth={2.2} />
        </div>

        {/* wordmark */}
        <div className="text-4xl font-extrabold tracking-tight">
          fork<span className="text-brand">8</span>
        </div>

        {/* tagline */}
        <p className="text-sm font-medium text-muted">
          Fueling your day, one meal at a time
        </p>

        {/* animated meal dots */}
        <div className="mt-1 flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="animate-wave rounded-full bg-brand/70"
              style={{
                width: 6,
                height: 6 + i * 4,
                animationDelay: `${i * 0.15}s`,
              }}
            />
          ))}
        </div>

        {/* skeleton hint */}
        <div className="w-full space-y-2 pt-2">
          <div className="h-3 w-2/3 mx-auto rounded-full bg-surface3" />
          <div className="mx-auto h-2 w-1/2 rounded-full bg-surface3" />
        </div>
      </div>
    </div>
  );
}
