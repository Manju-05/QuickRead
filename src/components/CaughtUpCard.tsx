'use client';

import { Bookmark, CheckCircle2, Flame } from 'lucide-react';

interface CaughtUpCardProps {
  readCount: number;
  totalCount: number;
  streakCount: number;
  savedCount: number;
  onOpenSaved: () => void;
}

export function CaughtUpCard({
  readCount,
  totalCount,
  streakCount,
  savedCount,
  onOpenSaved,
}: CaughtUpCardProps) {
  return (
    <section className="relative flex flex-col w-full h-full bg-white dark:bg-[#0C0D11] overflow-hidden">
      {/* Editorial Top Banner */}
      <div className="relative h-[40%] min-h-[210px] w-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 text-white px-6 text-center overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-emerald-300/20 blur-2xl" />

        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 shadow-lg mb-4">
          <CheckCircle2 className="h-9 w-9 text-white" />
        </div>
        <span className="relative font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-50/90">
          All Stories Read
        </span>
      </div>

      {/* Content Sheet */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
        <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-zinc-50">
          You&apos;re All Caught Up
        </h2>

        <p className="mt-2.5 text-sm text-slate-600 dark:text-zinc-400 max-w-xs leading-relaxed">
          That&apos;s every available update right now. Check back later for fresh
          stories.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 w-full max-w-[280px]">
          <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] py-3.5 px-3">
            <div className="font-mono text-xl font-bold text-slate-900 dark:text-zinc-50 tabular-nums">
              {readCount}/{totalCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
              Stories read
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] py-3.5 px-3">
            <div className="flex items-center justify-center gap-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              <Flame className="h-4 w-4 fill-amber-500/25" />
              {streakCount}d
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
              Daily streak
            </div>
          </div>
        </div>

        {savedCount > 0 && (
          <button
            type="button"
            onClick={onOpenSaved}
            className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 px-5 py-2.5 text-xs font-semibold transition-opacity cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5" />
            View Saved ({savedCount})
          </button>
        )}
      </div>
    </section>
  );
}
