'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RefreshCw, Search, X } from 'lucide-react';
import { FilterTab, NewsItem } from '@/types/news';

const TABS: Array<{ tab: FilterTab; subtitle: string }> = [
  { tab: 'For You', subtitle: 'Personalized by your role, region & beats' },
  { tab: 'All', subtitle: 'All Govt, IT, Hackathons, AI & web news' },
  { tab: 'Govt Jobs', subtitle: 'AP, TG, KA, TN, MH, SSC, UPSC & IBPS' },
  { tab: 'IT & Jobs', subtitle: 'Software hiring, remote & startup roles' },
  { tab: 'Internships', subtitle: 'Student & early-career opportunities' },
  { tab: 'Hackathons', subtitle: 'SIH, Unstop & coding competitions' },
  { tab: 'AI Models', subtitle: 'Open weights, reasoning & inference' },
  { tab: 'Agents', subtitle: 'MCP, browser & autonomous workflows' },
  { tab: 'New Languages', subtitle: 'Rattle, Blood, compilers & systems' },
  { tab: 'Dev Tools', subtitle: 'Terminals, databases & open source' },
  { tab: 'Trending', subtitle: 'Hottest stories across the web' },
  { tab: 'Saved', subtitle: 'Your Read Later bookmarks' },
];

interface TopicsSheetProps {
  isOpen: boolean;
  activeTab: FilterTab;
  counts: Record<FilterTab, number>;
  stories: NewsItem[];
  isRefreshing: boolean;
  onRefreshLatest: () => void;
  onSelectTab: (tab: FilterTab) => void;
  onJumpToStory: (storyId: string) => void;
  onClose: () => void;
}

export function TopicsSheet({
  isOpen,
  activeTab,
  counts,
  stories,
  isRefreshing,
  onRefreshLatest,
  onSelectTab,
  onJumpToStory,
  onClose,
}: TopicsSheetProps) {
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmed) return [];
    return stories
      .filter((item) => {
        const haystack = [
          item.headline,
          item.category,
          item.region ?? '',
          item.sourceName,
          item.sourceDomain ?? '',
          ...item.bullets.map((b) => b.text),
          ...(item.facts?.map((f) => `${f.label} ${f.value}`) ?? []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmed);
      })
      .slice(0, 12);
  }, [stories, trimmed]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search and filter categories"
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full sm:max-w-[400px] max-h-[84dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#111216] border-t sm:border border-slate-200/80 dark:border-white/10 p-5 shadow-2xl text-slate-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/15 sm:hidden shrink-0" />

        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <h2 className="text-base font-bold tracking-tight">
            Search &amp; Categories
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isRefreshing}
              onClick={onRefreshLatest}
              aria-label="Refresh latest stories"
              title="Refresh latest stories"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>{isRefreshing ? 'Refreshing…' : 'Refresh Latest'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close topics"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Search Input */}
        <div className="relative mb-3 shrink-0">
          <Search className="h-4 w-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search APPSC, constable, Rust, remote…"
            aria-label="Search stories"
            autoFocus
            className="w-full rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 pl-10 pr-8 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Search Results OR Category List */}
        <div className="space-y-1.5 overflow-y-auto no-scrollbar pr-0.5">
          {trimmed ? (
            searchResults.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-zinc-400">
                No stories matching &ldquo;{query.trim()}&rdquo; yet.
              </div>
            ) : (
              searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onJumpToStory(item.id);
                    onClose();
                  }}
                  className="w-full rounded-2xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <span>{item.category}</span>
                    {item.region && item.region !== 'Global' && (
                      <span className="text-slate-400 dark:text-zinc-500">
                        · {item.region}
                      </span>
                    )}
                  </div>
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100 leading-snug mt-0.5 line-clamp-2">
                    {item.headline}
                  </div>
                  <div className="text-[10.5px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                    {item.sourceDomain || item.sourceName}
                  </div>
                </button>
              ))
            )
          ) : (
            TABS.map(({ tab, subtitle }) => {
              const isActive = tab === activeTab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    onSelectTab(tab);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                      : 'bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-800 dark:text-zinc-100'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-sm font-semibold leading-tight">
                      {tab}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 truncate ${
                        isActive
                          ? 'text-slate-300 dark:text-zinc-600'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {subtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive
                          ? 'text-slate-300 dark:text-zinc-600'
                          : 'text-slate-400 dark:text-zinc-500'
                      }`}
                    >
                      {counts[tab]}
                    </span>
                    {isActive && <Check className="h-4 w-4" />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}
