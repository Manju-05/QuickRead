'use client';

import { memo, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarPlus,
  Check,
  Forward,
  Globe,
  LayoutGrid,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { downloadCalendarEvent } from '@/lib/calendar';
import { getCategoryLayoutVariant } from '@/lib/categoryMeta';
import {
  formatDayLabel,
  formatRelativeTime,
  getCategoryStyles,
  getStoryImageUrl,
} from '@/lib/format';
import {
  classifySource,
  getSourceTypeBadgeStyle,
  sanitizeHttpsUrl,
} from '@/lib/sourcesMeta';
import { FilterTab, NewsItem, TextSize } from '@/types/news';

interface NewsCardProps {
  item: NewsItem;
  index: number;
  total: number;
  activeTab: FilterTab;
  textSize: TextSize;
  isActive: boolean;
  isNearActive: boolean;
  isOnline: boolean;
  isSaved: boolean;
  onToggleSave: (item: NewsItem) => void;
  onOpenTopics: () => void;
  onNotify: (msg: string) => void;
}

function NewsCardInner({
  item,
  index,
  total,
  activeTab,
  textSize,
  isActive,
  isNearActive,
  isOnline,
  isSaved,
  onToggleSave,
  onOpenTopics,
  onNotify,
}: NewsCardProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminderDate, setReminderDate] = useState('');

  const styles = getCategoryStyles(item.category);
  const layoutVariant = getCategoryLayoutVariant(item.category);
  const hasFactsGrid =
    (layoutVariant === 'job' || layoutVariant === 'opportunity') &&
    Array.isArray(item.facts) &&
    item.facts.length > 0;

  const fallbackImg = getStoryImageUrl({ ...item, imageUrl: undefined });
  const rawPrimaryImg = getStoryImageUrl(item);
  const isExternalImg = /^https?:\/\//i.test(rawPrimaryImg);
  // If offline and the image is external, immediately use our cached local artwork
  const primaryImg =
    imgFailed || (!isOnline && isExternalImg) ? fallbackImg : rawPrimaryImg;

  const safeSourceUrl = sanitizeHttpsUrl(item.sourceUrl);
  const sourceMeta = safeSourceUrl
    ? classifySource(safeSourceUrl, item.sourceName)
    : {
        sourceName: item.sourceName,
        sourceDomain: item.sourceDomain ?? 'web',
        sourceType: item.sourceType ?? 'Web Article',
      };
  const displayType = item.sourceType ?? sourceMeta.sourceType;
  const displayDomain = item.sourceDomain ?? sourceMeta.sourceDomain;
  const displaySourceName =
    item.sourceName && item.sourceName !== 'Hacker News'
      ? item.sourceName
      : sourceMeta.sourceName;
  const safeProofUrl = sanitizeHttpsUrl(item.proofUrl);

  const headlineSizeClass =
    textSize === 'sm'
      ? 'text-[17px] sm:text-[18.5px]'
      : textSize === 'lg'
        ? 'text-[20.5px] sm:text-[22.5px]'
        : 'text-[18.5px] sm:text-[20px]';
  const bodySizeClass =
    textSize === 'sm'
      ? 'text-[12.5px] leading-[1.45]'
      : textSize === 'lg'
        ? 'text-[15px] leading-[1.54]'
        : 'text-[13.5px] leading-[1.48]';

  useEffect(() => {
    queueMicrotask(() => {
      const now = Date.now();
      setNowMs(now);
      const d = new Date(now + 3 * 24 * 60 * 60 * 1000);
      setReminderDate(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    });
  }, []);

  // Catch images already resolved from SW/browser cache before React attaches onLoad
  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    if (el.complete) {
      if (el.naturalWidth > 0) {
        queueMicrotask(() => setImgLoaded(true));
      } else if (!imgFailed && primaryImg !== fallbackImg) {
        queueMicrotask(() => setImgFailed(true));
      } else {
        queueMicrotask(() => setImgLoaded(true));
      }
    }
  }, [primaryImg, fallbackImg, imgFailed]);

  // Stop audio reading cleanly if user swipes to another card
  useEffect(() => {
    if (!isActive && isSpeaking) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      queueMicrotask(() => setIsSpeaking(false));
    }
  }, [isActive, isSpeaking]);

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Audio reading not supported on this browser');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const spokenText = `${item.headline}. ${item.bullets
      .map((b) => `${b.label}. ${b.text}`)
      .join(' ')}`;
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleShare = async () => {
    const deepLink =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?story=${encodeURIComponent(item.id)}`
        : '';
    const linkLine = safeSourceUrl ? `\n\nOfficial source: ${safeSourceUrl}` : '';
    const deepLinkLine = deepLink ? `\nRead on QuickRead: ${deepLink}` : '';
    const proofLine =
      safeProofUrl && safeProofUrl !== safeSourceUrl
        ? `\nSource proof (${item.proofLabel || 'origin'}): ${safeProofUrl}`
        : '';
    const summaryText = `${item.headline}\n\n${item.bullets
      .map((b) => `• ${b.label}: ${b.text}`)
      .join('\n')}${linkLine}${proofLine}${deepLinkLine}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: item.headline,
          text: summaryText,
          url: deepLink || safeSourceUrl || undefined,
        });
        return;
      } catch {
        // Cancelled or unsupported; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      onNotify('Share link & summary copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Could not copy summary');
    }
  };

  const progressPct = Math.min(100, Math.round(((index + 1) / Math.max(1, total)) * 100));

  return (
    <article
      data-story-id={item.id}
      data-index={index}
      className="relative flex flex-col w-full h-full bg-white dark:bg-[#0C0D11] overflow-hidden [contain:layout_paint]"
    >
      {/* Hairline Reading Progress Rail */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] bg-black/15 dark:bg-white/10">
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-[width] duration-300"
        />
      </div>

      {/* 1. Full-Bleed Way2News Editorial Hero Image with Skeleton & Offline Fallback */}
      <div className="relative w-full h-[38%] min-h-[205px] max-h-[320px] shrink-0 overflow-hidden bg-slate-200 dark:bg-zinc-900">
        {!imgLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 animate-pulse"
          />
        )}

        <img
          ref={imgRef}
          src={primaryImg}
          alt={item.headline}
          loading={isNearActive ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (!imgFailed && primaryImg !== fallbackImg) {
              setImgFailed(true);
            } else {
              setImgLoaded(true);
            }
          }}
          className={`h-full w-full object-cover object-center transition-opacity duration-200 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* Category Pill, Region Badge & Read Time (no backdrop-blur for 120fps Android scroll) */}
        <div className="absolute bottom-3 left-4 flex items-center gap-1.5 flex-wrap pr-4">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm ${styles.badge}`}
          >
            {item.category}
          </span>
          {item.region && item.region !== 'Global' && (
            <span className="rounded-full bg-black/75 border border-white/20 px-2 py-0.5 text-[10px] font-medium text-amber-200">
              {item.region}
            </span>
          )}
          <span className="rounded-full bg-black/75 border border-white/15 px-2 py-0.5 font-mono text-[10px] text-white/95">
            {item.readTimeSec}s read
          </span>
        </div>
      </div>

      {/* 2. Domain-Native Editorial / Structured Job Card Body (no nested scroll fighting snap!) */}
      <div className="flex-1 flex flex-col justify-between px-5 pt-3.5 pb-2.5 min-h-0">
        <div className="min-h-0 overflow-hidden">
          <h1
            className={`${headlineSizeClass} font-bold tracking-[-0.025em] leading-[1.22] text-balance text-slate-900 dark:text-zinc-50 line-clamp-3`}
          >
            {item.headline}
          </h1>

          {hasFactsGrid && item.facts ? (
            <>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {item.facts.slice(0, 4).map((fact) => (
                  <div
                    key={fact.label}
                    className={`rounded-xl border px-2.5 py-1.5 ${
                      layoutVariant === 'job'
                        ? 'bg-amber-500/[0.06] dark:bg-amber-500/[0.07] border-amber-500/20 dark:border-amber-400/20'
                        : 'bg-sky-500/[0.06] dark:bg-sky-500/[0.07] border-sky-500/20 dark:border-sky-400/20'
                    }`}
                  >
                    <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {fact.label}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-900 dark:text-zinc-100 leading-snug mt-0.5 line-clamp-1">
                      {fact.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* 1-tap Add to Calendar (.ics) buttons */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {item.calendarEvents?.map((ev) => (
                  <button
                    key={`${ev.date}-${ev.label}`}
                    type="button"
                    onClick={() => {
                      downloadCalendarEvent(ev);
                      onNotify(`Saved ${ev.label} reminder (.ics)`);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 px-2.5 py-1 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300 transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="h-3 w-3 shrink-0" />
                    <span>{ev.label}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setReminderOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/90 dark:border-white/15 px-2.5 py-1 text-[10.5px] font-semibold text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  <CalendarPlus className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{reminderOpen ? 'Cancel' : 'Add to Calendar'}</span>
                </button>
              </div>

              {reminderOpen && (
                <div className="mt-1.5 flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 p-1.5">
                  <input
                    type="date"
                    value={reminderDate}
                    onChange={(e) => setReminderDate(e.target.value)}
                    aria-label="Reminder date"
                    className="flex-1 min-w-0 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-mono text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <button
                    type="button"
                    disabled={!reminderDate || !safeSourceUrl}
                    onClick={() => {
                      if (!reminderDate || !safeSourceUrl) return;
                      downloadCalendarEvent({
                        label: 'Reminder',
                        title: item.headline,
                        date: reminderDate,
                        description: `${item.category} check-in: ${item.bullets[0].text}`,
                        url: safeSourceUrl,
                      });
                      setReminderOpen(false);
                      onNotify(`Calendar reminder saved for ${reminderDate}`);
                    }}
                    className="shrink-0 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Save .ics
                  </button>
                </div>
              )}

              <p className={`mt-2 ${bodySizeClass} text-slate-700 dark:text-zinc-300 line-clamp-3`}>
                {item.bullets[0].text}
              </p>
              {item.bullets[2] && (
                <p className="mt-1 text-[12px] leading-[1.42] text-slate-600 dark:text-zinc-400 line-clamp-2">
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {item.bullets[2].label}:
                  </span>{' '}
                  {item.bullets[2].text}
                </p>
              )}
            </>
          ) : (
            <div className="mt-2.5 space-y-2">
              {item.bullets.map((bullet) => (
                <div
                  key={bullet.label}
                  className="border-l-2 border-slate-200 dark:border-white/15 pl-3"
                >
                  <div
                    className={`font-mono text-[9.5px] uppercase tracking-wider font-semibold ${styles.accentText}`}
                  >
                    {bullet.label}
                  </div>
                  <p
                    className={`${bodySizeClass} text-slate-700 dark:text-zinc-300 mt-0.5 line-clamp-3`}
                  >
                    {bullet.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Verified HTTPS Read-More & Source Proof Strip */}
        <div className="mt-2.5 shrink-0 rounded-2xl bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/35 dark:hover:border-emerald-400/25 transition-colors px-3.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getSourceTypeBadgeStyle(
                  displayType
                )}`}
              >
                {displayType}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate">{displayDomain}</span>
              </span>
            </div>

            {safeSourceUrl && (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={`shrink-0 inline-flex items-center gap-0.5 text-[11px] font-semibold hover:underline underline-offset-4 ${styles.accentText}`}
                title={`Verified HTTPS link on ${displayDomain} (Shortcut: O)`}
              >
                Read more
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {safeProofUrl && safeProofUrl !== safeSourceUrl && (
            <div className="mt-1 pt-1 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[10.5px]">
              <span className="text-slate-500 dark:text-zinc-500 truncate">
                Publisher:{' '}
                <strong className="font-medium text-slate-700 dark:text-zinc-300">
                  {displaySourceName}
                </strong>
              </span>
              <a
                href={safeProofUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="shrink-0 inline-flex items-center gap-0.5 font-mono text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 underline underline-offset-2"
                title="Verify original discovery source / proof"
              >
                Proof: {item.proofLabel || 'Source'}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* 3. Authentic Way2News Bottom Footer Bar */}
      <footer className="shrink-0 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0A0B0E] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200/80 dark:bg-white/[0.08] text-slate-600 dark:text-zinc-300">
            <Globe className="h-4 w-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-semibold text-slate-800 dark:text-zinc-200 truncate">
              {formatRelativeTime(item.publishedAt, nowMs)}
              <span className="mx-1 text-slate-400 dark:text-zinc-600">·</span>
              <span className="font-normal text-slate-500 dark:text-zinc-400">
                {formatDayLabel(item.publishedAt, nowMs)}
              </span>
            </div>
            <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-500 tabular-nums mt-0.5 truncate">
              {index + 1}/{total}{' '}
              {activeTab === 'All' ? 'Stories' : `in ${activeTab}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSpeak}
            aria-label={isSpeaking ? 'Stop listening' : 'Listen to story'}
            title={isSpeaking ? 'Stop audio' : 'Listen aloud'}
            className={`flex h-9 w-9 items-center justify-center rounded-full active:scale-90 transition-all cursor-pointer ${
              isSpeaking
                ? 'text-violet-600 dark:text-violet-300 bg-violet-500/15 ring-2 ring-violet-400/40'
                : 'text-slate-500 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-zinc-100'
            }`}
          >
            {isSpeaking ? (
              <VolumeX className="h-[18px] w-[18px]" />
            ) : (
              <Volume2 className="h-[18px] w-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTopics}
            aria-label="Search and filter categories"
            title="Search & categories (/)"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-500 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-zinc-100 active:scale-90 transition-all cursor-pointer"
          >
            <LayoutGrid className="h-[18px] w-[18px]" />
            {activeTab !== 'All' && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-slate-50 dark:ring-[#0A0B0E]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(item)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save story'}
            title="Save story (S)"
            className={`flex h-9 w-9 items-center justify-center rounded-full active:scale-90 transition-all cursor-pointer ${
              isSaved
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                : 'text-slate-500 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-zinc-100'
            }`}
          >
            <Bookmark
              className={`h-[18px] w-[18px] ${
                isSaved ? 'fill-emerald-500 dark:fill-emerald-400' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share story"
            title="Share story"
            className="flex h-9 w-9 items-center justify-center rounded-full text-blue-600 dark:text-sky-400 hover:bg-blue-500/10 active:scale-90 transition-all cursor-pointer"
          >
            {copied ? (
              <Check className="h-[18px] w-[18px] text-emerald-500" />
            ) : (
              <Forward className="h-[19px] w-[19px]" />
            )}
          </button>
        </div>
      </footer>
    </article>
  );
}

export const NewsCard = memo(NewsCardInner);
