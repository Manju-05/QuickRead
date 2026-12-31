'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkX,
  ChevronDown,
  ChevronUp,
  Loader2,
  WifiOff,
} from 'lucide-react';
import { MOCK_NEWS } from '@/data/mockNews';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import {
  ensureInitialAuthSession,
  subscribeToAuth,
} from '@/lib/firebase/auth';
import { isFirebaseConfigured } from '@/lib/firebase/client';
import {
  loadCloudReadHistory,
  loadCloudUserProfile,
  saveCloudReadHistory,
  saveCloudUserProfile,
  setCloudBookmark,
  subscribeToStories,
  subscribeToUserBookmarks,
} from '@/lib/firebase/store';
import { fetchUnlimitedMultiSourceBatch } from '@/lib/pipeline/client';
import { classifySource, sanitizeHttpsUrl } from '@/lib/sourcesMeta';
import {
  computeNextStreak,
  getTodayDateKey,
  loadBookmarks,
  loadReadToday,
  loadStreak,
  loadTextSize,
  loadTheme,
  loadUserPreferences,
  saveBookmarks,
  saveReadToday,
  saveStreak,
  saveTextSize,
  saveTheme,
  saveUserPreferences,
  StreakState,
  toggleBookmarkStorage,
} from '@/lib/storage';
import {
  FeedResponse,
  FilterTab,
  NewsItem,
  TextSize,
  UserPreferences,
} from '@/types/news';
import { CaughtUpCard } from './CaughtUpCard';
import { NewsCard } from './NewsCard';
import { OnboardingModal } from './OnboardingModal';
import { QrIntroSplash } from './QrIntroSplash';
import { QrLogo } from './QrLogo';
import { TopicsSheet } from './TopicsSheet';
import { UserSettingsModal } from './UserSettingsModal';

interface NewsDeckProps {
  initialFeed: FeedResponse;
}

const TAB_QUERY_MAP: Record<string, FilterTab> = {
  'for-you': 'For You',
  all: 'All',
  'govt-jobs': 'Govt Jobs',
  'it-jobs': 'IT & Jobs',
  internships: 'Internships',
  hackathons: 'Hackathons',
  'ai-models': 'AI Models',
  agents: 'Agents',
  'new-languages': 'New Languages',
  'dev-tools': 'Dev Tools',
  trending: 'Trending',
  saved: 'Saved',
};

const CURATED_METADATA_BY_ID = new Map(MOCK_NEWS.map((m) => [m.id, m]));

function enrichCuratedStory(item: NewsItem): NewsItem {
  const canonical = CURATED_METADATA_BY_ID.get(item.id);
  const bestUrl =
    sanitizeHttpsUrl(canonical?.sourceUrl ?? item.sourceUrl) ?? item.sourceUrl;
  const meta = classifySource(
    bestUrl,
    canonical?.sourceName ?? item.sourceName
  );
  return {
    ...item,
    bullets: canonical?.bullets ?? item.bullets,
    facts: canonical?.facts ?? item.facts,
    calendarEvents: canonical?.calendarEvents ?? item.calendarEvents,
    sourceUrl: bestUrl,
    sourceName: canonical?.sourceName ?? meta.sourceName,
    sourceDomain: canonical?.sourceDomain ?? meta.sourceDomain,
    sourceType: canonical?.sourceType ?? meta.sourceType,
    proofLabel: canonical?.proofLabel ?? item.proofLabel,
    proofUrl: canonical?.proofUrl ?? item.proofUrl,
    region: canonical?.region ?? item.region,
    imageUrl: canonical?.imageUrl ?? item.imageUrl,
  };
}

function scoreStoryForPreferences(
  item: NewsItem,
  prefs: UserPreferences | null
): number {
  if (!prefs) return (item.score ?? 0) + (item.isTrending ? 150 : 0);
  let score = 0;

  if (prefs.interests.includes(item.category)) score += 60;

  if (item.region && item.region === prefs.region) {
    score += 55;
  } else if (item.region === 'India' && prefs.region !== 'Global') {
    score += 30;
  }

  if (prefs.occupation === 'Student') {
    if (item.category === 'Internships' || item.category === 'Hackathons') {
      score += 35;
    }
    if (item.category === 'Govt Jobs') score += 20;
  } else if (prefs.occupation === 'Job Seeker') {
    if (item.category === 'Govt Jobs' || item.category === 'IT & Jobs') {
      score += 35;
    }
  } else if (prefs.occupation === 'IT Professional') {
    if (
      item.category === 'IT & Jobs' ||
      item.category === 'AI Models' ||
      item.category === 'Agents'
    ) {
      score += 25;
    }
  } else if (prefs.occupation === 'Business / Founder') {
    if (item.category === 'AI Models' || item.category === 'Agents') {
      score += 25;
    }
  }

  if (item.isTrending) score += 15;
  return score;
}

export function NewsDeck({ initialFeed }: NewsDeckProps) {
  const isOnline = useNetworkStatus();
  const prevOnlineRef = useRef(true);

  const [curatedStories, setCuratedStories] = useState<NewsItem[]>(
    initialFeed.items.map(enrichCuratedStory)
  );
  const [liveStories, setLiveStories] = useState<NewsItem[]>([]);
  const [hasMoreLive, setHasMoreLive] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [textSize, setTextSize] = useState<TextSize>('md');
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>('For You');
  const [currentIndex, setCurrentIndex] = useState(0);

  const [userSettingsOpen, setUserSettingsOpen] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introSubtitle, setIntroSubtitle] = useState('TECH · AI · JOBS · EXAMS');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [firebaseReady, setFirebaseReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedItemsMap, setSavedItemsMap] = useState<Record<string, NewsItem>>(
    {}
  );
  const [readIds, setReadIds] = useState<string[]>([]);
  const [streakState, setStreakState] = useState<StreakState>({
    count: 0,
    lastCompletedDate: null,
    totalArticlesRead: 0,
  });

  const feedRef = useRef<HTMLDivElement | null>(null);
  const authAutoTriedRef = useRef(false);
  const prevUidRef = useRef<string | null>(null);
  const streakRef = useRef(streakState);
  const readIdsRef = useRef(readIds);
  const currentIndexRef = useRef(0);
  const prevStoriesLenRef = useRef(initialFeed.items.length);
  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeStoryIdRef = useRef<string | null>(null);
  const deepLinkAppliedRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingMoreRef = useRef(false);
  const hasMoreLiveRef = useRef(true);
  const isOnlineRef = useRef(true);
  const seenStoryIdsRef = useRef<Set<string>>(
    new Set(initialFeed.items.map((i) => i.id))
  );
  const seenUrlsRef = useRef<Set<string>>(
    new Set(
      initialFeed.items.map((i) => i.sourceUrl.replace(/\/$/, '').toLowerCase())
    )
  );

  // Deduplicated combined feed
  const stories = useMemo(() => {
    const merged: NewsItem[] = [];
    const seenIds = new Set<string>();
    const seenUrls = new Set<string>();
    const seenHeadlines = new Set<string>();

    for (const item of [...liveStories, ...curatedStories, ...MOCK_NEWS]) {
      const hKey = item.headline.toLowerCase().trim();
      const uKey = item.sourceUrl.replace(/\/$/, '').toLowerCase();
      if (seenIds.has(item.id) || seenUrls.has(uKey) || seenHeadlines.has(hKey)) {
        continue;
      }
      seenIds.add(item.id);
      seenUrls.add(uKey);
      seenHeadlines.add(hKey);
      merged.push(item);
    }
    return merged;
  }, [liveStories, curatedStories]);

  useEffect(() => {
    streakRef.current = streakState;
  }, [streakState]);

  useEffect(() => {
    readIdsRef.current = readIds;
  }, [readIds]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    hasMoreLiveRef.current = hasMoreLive;
  }, [hasMoreLive]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  useEffect(() => {
    const ids = new Set<string>();
    const urls = new Set<string>();
    for (const s of stories) {
      ids.add(s.id);
      urls.add(s.sourceUrl.replace(/\/$/, '').toLowerCase());
    }
    seenStoryIdsRef.current = ids;
    seenUrlsRef.current = urls;
  }, [stories]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 1900);
  }, []);

  const applyThemeClass = useCallback((nextTheme: 'dark' | 'light') => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
  }, []);

  const scrollToSlide = useCallback(
    (idx: number, behavior: ScrollBehavior = 'smooth') => {
      const el = feedRef.current;
      if (!el) return;
      el.scrollTo({ top: idx * el.clientHeight, behavior });
    },
    []
  );

  // Network-aware live multi-source loader
  const loadMoreStories = useCallback(async (reset = false) => {
    if (loadingMoreRef.current) return;
    if (!reset && !hasMoreLiveRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const { items, hasMore } = await fetchUnlimitedMultiSourceBatch(
        seenStoryIdsRef.current,
        seenUrlsRef.current,
        reset
      );
      setHasMoreLive(hasMore);
      hasMoreLiveRef.current = hasMore;
      if (items.length > 0) {
        setLiveStories((prev) => [...prev, ...items]);
      }
    } catch {
      // Keep cached stories seamlessly when network drops
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, []);

  // Auto-load live feed when reconnecting from offline
  useEffect(() => {
    if (isOnline && !prevOnlineRef.current) {
      queueMicrotask(() => {
        showToast('Back online · Fetching latest stories');
        if (liveStories.length === 0) {
          void loadMoreStories(true);
        }
      });
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, liveStories.length, loadMoreStories, showToast]);

  // 1. Hydrate local state, handle ?story=/?tab= deep links, init Firebase & live streams
  useEffect(() => {
    let unsubAuth = () => {};

    queueMicrotask(() => {
      const localTheme = loadTheme();
      setTheme(localTheme);
      applyThemeClass(localTheme);
      setTextSize(loadTextSize());

      const params = new URLSearchParams(window.location.search);
      const sharedStoryId = params.get('story');
      const tabSlug = params.get('tab')?.toLowerCase();
      if (sharedStoryId || tabSlug) {
        setShowIntro(false);
      }
      if (tabSlug && TAB_QUERY_MAP[tabSlug]) {
        setActiveTab(TAB_QUERY_MAP[tabSlug]);
      }

      const localPrefs = loadUserPreferences();
      if (localPrefs) {
        setPreferences(localPrefs);
      } else if (!sharedStoryId && !tabSlug) {
        setOnboardingOpen(true);
      }

      const bm = loadBookmarks();
      setSavedIds(bm.ids);
      setSavedItemsMap(bm.items);

      const rt = loadReadToday();
      readIdsRef.current = rt.ids;
      setReadIds(rt.ids);

      const st = loadStreak();
      streakRef.current = st;
      setStreakState(st);

      const configured = isFirebaseConfigured();
      setFirebaseReady(configured);

      if (configured) {
        unsubAuth = subscribeToAuth((nextUser) => {
          const nextUid = nextUser?.uid ?? null;
          if (prevUidRef.current !== null && prevUidRef.current !== nextUid) {
            const today = getTodayDateKey();
            setSavedIds([]);
            setSavedItemsMap({});
            saveBookmarks([], {});
            readIdsRef.current = [];
            setReadIds([]);
            saveReadToday({ date: today, ids: [] });
            const emptyStreak: StreakState = {
              count: 0,
              lastCompletedDate: null,
              totalArticlesRead: 0,
            };
            streakRef.current = emptyStreak;
            setStreakState(emptyStreak);
            saveStreak(emptyStreak);
          }
          prevUidRef.current = nextUid;
          setUser(nextUser);
          if (!nextUser && !authAutoTriedRef.current) {
            authAutoTriedRef.current = true;
            void ensureInitialAuthSession().catch(() => {});
          }
        });
      }

      if (navigator.onLine) {
        void loadMoreStories(true);
      }
    });

    return () => {
      unsubAuth();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
    };
  }, [applyThemeClass, loadMoreStories]);

  // 2. Sync Firestore stories, bookmarks, theme, textSize, preferences, and reads
  useEffect(() => {
    if (!firebaseReady || !user) return;

    let cancelled = false;
    const unsubStories = subscribeToStories((cloudStories) => {
      if (cloudStories.length > 0) {
        setCuratedStories(cloudStories.map(enrichCuratedStory));
      }
    });

    const unsubBookmarks = subscribeToUserBookmarks(user.uid, (bm) => {
      setSavedIds(bm.ids);
      setSavedItemsMap(bm.items);
      saveBookmarks(bm.ids, bm.items);
    });

    const hydrateProfile = async () => {
      const profile = await loadCloudUserProfile(user.uid);
      if (cancelled) return;
      if (profile) {
        if (profile.theme === 'dark' || profile.theme === 'light') {
          setTheme(profile.theme);
          applyThemeClass(profile.theme);
          saveTheme(profile.theme);
        }
        if (
          profile.textSize === 'sm' ||
          profile.textSize === 'md' ||
          profile.textSize === 'lg'
        ) {
          setTextSize(profile.textSize);
          saveTextSize(profile.textSize);
        }
        if (profile.preferences?.onboardingDone) {
          setPreferences(profile.preferences);
          saveUserPreferences(profile.preferences);
          setOnboardingOpen(false);
        }
        const loadedStreak = {
          count: profile.streakCount ?? 0,
          lastCompletedDate: profile.lastCompletedDate ?? null,
          totalArticlesRead: profile.totalArticlesRead ?? 0,
        };
        streakRef.current = loadedStreak;
        setStreakState(loadedStreak);
      }

      const today = getTodayDateKey();
      const cloudReads = await loadCloudReadHistory(user.uid, today);
      if (cancelled) return;
      if (cloudReads.length > 0) {
        const merged = Array.from(
          new Set([...readIdsRef.current, ...cloudReads])
        );
        readIdsRef.current = merged;
        setReadIds(merged);
        saveReadToday({ date: today, ids: merged });
      }
    };

    void hydrateProfile();

    return () => {
      cancelled = true;
      unsubStories();
      unsubBookmarks();
    };
  }, [firebaseReady, user, applyThemeClass]);

  const forYouStories = useMemo(() => {
    return [...stories].sort((a, b) => {
      const diff =
        scoreStoryForPreferences(b, preferences) -
        scoreStoryForPreferences(a, preferences);
      if (diff !== 0) return diff;
      const aTime = a.createdAtMs ?? Date.parse(a.publishedAt);
      const bTime = b.createdAtMs ?? Date.parse(b.publishedAt);
      return bTime - aTime;
    });
  }, [stories, preferences]);

  const counts = useMemo<Record<FilterTab, number>>(
    () => ({
      'For You': forYouStories.length,
      All: stories.length,
      'Govt Jobs': stories.filter((i) => i.category === 'Govt Jobs').length,
      'IT & Jobs': stories.filter((i) => i.category === 'IT & Jobs').length,
      Internships: stories.filter((i) => i.category === 'Internships').length,
      Hackathons: stories.filter((i) => i.category === 'Hackathons').length,
      'AI Models': stories.filter((i) => i.category === 'AI Models').length,
      Agents: stories.filter((i) => i.category === 'Agents').length,
      'New Languages': stories.filter((i) => i.category === 'New Languages')
        .length,
      'Dev Tools': stories.filter((i) => i.category === 'Dev Tools').length,
      Trending: stories.filter((i) => i.isTrending || (i.score ?? 0) >= 120)
        .length,
      Saved: savedIds.length,
    }),
    [stories, forYouStories, savedIds]
  );

  const visibleItems = useMemo(() => {
    switch (activeTab) {
      case 'For You':
        return forYouStories;
      case 'Govt Jobs':
        return stories.filter((i) => i.category === 'Govt Jobs');
      case 'IT & Jobs':
        return stories.filter((i) => i.category === 'IT & Jobs');
      case 'Internships':
        return stories.filter((i) => i.category === 'Internships');
      case 'Hackathons':
        return stories.filter((i) => i.category === 'Hackathons');
      case 'AI Models':
        return stories.filter((i) => i.category === 'AI Models');
      case 'Agents':
        return stories.filter((i) => i.category === 'Agents');
      case 'New Languages':
        return stories.filter((i) => i.category === 'New Languages');
      case 'Dev Tools':
        return stories.filter((i) => i.category === 'Dev Tools');
      case 'Trending':
        return stories.filter((i) => i.isTrending || (i.score ?? 0) >= 120);
      case 'Saved':
        return savedIds
          .map((id) => savedItemsMap[id] ?? stories.find((s) => s.id === id))
          .filter((item): item is NewsItem => Boolean(item));
      case 'All':
      default:
        return stories;
    }
  }, [activeTab, stories, forYouStories, savedIds, savedItemsMap]);

  const showCaughtUpSlide = visibleItems.length > 0 && (activeTab === 'Saved' || !hasMoreLive || !isOnline);
  const totalSlides = visibleItems.length + (showCaughtUpSlide ? 1 : 0);
  const currentItem = visibleItems[currentIndex] ?? null;

  // Apply ?story=<id> deep link and keep current story anchored when live items arrive
  useEffect(() => {
    if (visibleItems.length === 0) return;

    if (!deepLinkAppliedRef.current && typeof window !== 'undefined') {
      const targetId = new URLSearchParams(window.location.search).get('story');
      if (!targetId) {
        deepLinkAppliedRef.current = true;
      } else {
        const idx = stories.findIndex((s) => s.id === targetId);
        if (idx >= 0) {
          deepLinkAppliedRef.current = true;
          activeStoryIdRef.current = targetId;
          queueMicrotask(() => {
            setActiveTab('All');
            setCurrentIndex(idx);
            requestAnimationFrame(() => scrollToSlide(idx, 'auto'));
          });
          return;
        }
      }
    }

    const storiesCountChanged = stories.length !== prevStoriesLenRef.current;
    prevStoriesLenRef.current = stories.length;
    if (!storiesCountChanged) return;

    const anchoredId = activeStoryIdRef.current;
    const activeIdx = currentIndexRef.current;
    if (anchoredId && visibleItems[activeIdx]?.id !== anchoredId) {
      const relocatedIdx = visibleItems.findIndex((s) => s.id === anchoredId);
      if (relocatedIdx >= 0) {
        queueMicrotask(() => {
          currentIndexRef.current = relocatedIdx;
          setCurrentIndex(relocatedIdx);
          scrollToSlide(relocatedIdx, 'auto');
        });
      }
    }
  }, [stories, visibleItems, scrollToSlide]);

  // Lightweight scroll-snap tracker: updates index only after snapping/crossing a card
  useEffect(() => {
    const container = feedRef.current;
    if (!container) return;

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const h = container.clientHeight;
        if (h <= 0) return;
        const nextIdx = Math.max(
          0,
          Math.min(
            Math.max(0, totalSlides - 1),
            Math.round(container.scrollTop / h)
          )
        );
        if (nextIdx !== currentIndexRef.current) {
          currentIndexRef.current = nextIdx;
          activeStoryIdRef.current = visibleItems[nextIdx]?.id ?? null;
          setCurrentIndex(nextIdx);
        }
      });
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [visibleItems, totalSlides]);

  // Prefetch next live batch silently as user nears the end
  useEffect(() => {
    if (activeTab === 'Saved' || !isOnline) return;
    if (
      visibleItems.length > 0 &&
      currentIndex >= visibleItems.length - 5 &&
      hasMoreLiveRef.current
    ) {
      void loadMoreStories(false);
    }
  }, [activeTab, currentIndex, visibleItems.length, isOnline, loadMoreStories]);

  // Record story read silently
  useEffect(() => {
    if (!currentItem) return;
    const itemId = currentItem.id;
    const total = stories.length;
    const uid = firebaseReady ? user?.uid : null;

    queueMicrotask(() => {
      const merged = Array.from(
        new Set([...loadReadToday().ids, ...readIdsRef.current])
      );
      if (merged.includes(itemId)) {
        if (merged.length !== readIdsRef.current.length) {
          readIdsRef.current = merged;
          setReadIds(merged);
        }
        return;
      }

      const today = getTodayDateKey();
      const nextReadIds = [...merged, itemId];
      const nextStreak = computeNextStreak(
        streakRef.current,
        nextReadIds.length,
        total
      );

      readIdsRef.current = nextReadIds;
      streakRef.current = nextStreak;
      setReadIds(nextReadIds);
      setStreakState(nextStreak);
      saveReadToday({ date: today, ids: nextReadIds });
      saveStreak(nextStreak);

      if (uid) {
        if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = setTimeout(() => {
          void saveCloudReadHistory(uid, today, readIdsRef.current);
          void saveCloudUserProfile(uid, {
            streakCount: streakRef.current.count,
            lastCompletedDate: streakRef.current.lastCompletedDate,
            totalArticlesRead: streakRef.current.totalArticlesRead,
          });
        }, 1200);
      }
    });
  }, [currentItem, stories.length, firebaseReady, user]);

  const handleRefreshLatest = useCallback(async () => {
    if (!isOnlineRef.current) {
      showToast('No internet connection — showing cached stories');
      return;
    }
    if (loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const existingIds = new Set(seenStoryIdsRef.current);
      const { items, hasMore } = await fetchUnlimitedMultiSourceBatch(
        new Set(),
        new Set(),
        true
      );
      setHasMoreLive(hasMore);
      hasMoreLiveRef.current = hasMore;
      const freshCount = items.filter((i) => !existingIds.has(i.id)).length;
      if (items.length > 0) {
        setLiveStories(items);
        activeStoryIdRef.current = null;
        setCurrentIndex(0);
        setTopicsOpen(false);
        requestAnimationFrame(() => scrollToSlide(0, 'auto'));
        showToast(
          freshCount > 0
            ? `Refreshed · ${freshCount} new ${freshCount === 1 ? 'story' : 'stories'}`
            : 'Feed refreshed · Up to date'
        );
      } else {
        showToast('Already up to date');
      }
    } catch {
      showToast('Could not refresh right now');
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [scrollToSlide, showToast]);

  const handleSetTheme = useCallback(
    (nextTheme: 'dark' | 'light') => {
      setTheme(nextTheme);
      applyThemeClass(nextTheme);
      saveTheme(nextTheme);
      if (firebaseReady && user) {
        void saveCloudUserProfile(user.uid, { theme: nextTheme });
      }
    },
    [applyThemeClass, firebaseReady, user]
  );

  const handleSetTextSize = useCallback(
    (nextSize: TextSize) => {
      setTextSize(nextSize);
      saveTextSize(nextSize);
      if (firebaseReady && user) {
        void saveCloudUserProfile(user.uid, { textSize: nextSize });
      }
    },
    [firebaseReady, user]
  );

  const handleJumpToStory = useCallback(
    (storyId: string) => {
      const idx = stories.findIndex((s) => s.id === storyId);
      if (idx >= 0) {
        activeStoryIdRef.current = storyId;
        setActiveTab('All');
        setCurrentIndex(idx);
        requestAnimationFrame(() => scrollToSlide(idx, 'auto'));
      }
    },
    [stories, scrollToSlide]
  );

  const handleCompleteOnboarding = useCallback(
    (prefs: UserPreferences) => {
      activeStoryIdRef.current = null;
      setPreferences(prefs);
      saveUserPreferences(prefs);
      setOnboardingOpen(false);
      setActiveTab('For You');
      setCurrentIndex(0);
      requestAnimationFrame(() => scrollToSlide(0, 'auto'));
      showToast(`Tailored for ${prefs.occupation} · ${prefs.region}`);
      if (firebaseReady && user) {
        void saveCloudUserProfile(user.uid, { preferences: prefs });
      }
    },
    [firebaseReady, user, showToast, scrollToSlide]
  );

  const handleSkipOnboarding = useCallback(() => {
    const fallback: UserPreferences = {
      occupation: 'Tech Enthusiast',
      region: 'India (All States)',
      interests: [
        'Govt Jobs',
        'IT & Jobs',
        'Internships',
        'Hackathons',
        'AI Models',
        'Agents',
        'New Languages',
        'Dev Tools',
        'Trending on X/HN',
      ],
      onboardingDone: true,
    };
    setPreferences(fallback);
    saveUserPreferences(fallback);
    setOnboardingOpen(false);
  }, []);

  const handleOpenTopics = useCallback(() => {
    setTopicsOpen(true);
  }, []);

  const handleOpenSaved = useCallback(() => {
    activeStoryIdRef.current = null;
    currentIndexRef.current = 0;
    setActiveTab('Saved');
    setCurrentIndex(0);
    requestAnimationFrame(() => scrollToSlide(0, 'auto'));
  }, [scrollToSlide]);

  const handleSelectTab = (tab: FilterTab) => {
    activeStoryIdRef.current = null;
    currentIndexRef.current = 0;
    setActiveTab(tab);
    setCurrentIndex(0);
    requestAnimationFrame(() => scrollToSlide(0, 'auto'));
  };

  const handleNext = useCallback(() => {
    const maxIdx = Math.max(0, totalSlides - 1);
    if (currentIndex < maxIdx) {
      scrollToSlide(currentIndex + 1, 'smooth');
    } else if (activeTab !== 'Saved' && isOnlineRef.current && hasMoreLiveRef.current) {
      showToast('Loading latest stories…');
      void loadMoreStories(false);
    }
  }, [currentIndex, totalSlides, activeTab, scrollToSlide, showToast, loadMoreStories]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      scrollToSlide(currentIndex - 1, 'smooth');
    }
  }, [currentIndex, scrollToSlide]);

  const handleToggleSave = useCallback(
    (item: NewsItem) => {
      const res = toggleBookmarkStorage(item);
      setSavedIds(res.ids);
      setSavedItemsMap(res.items);
      showToast(res.saved ? 'Saved to Read Later' : 'Removed from Saved');
      if (firebaseReady && user) {
        void setCloudBookmark(user.uid, item, res.saved);
      }
    },
    [firebaseReady, user, showToast]
  );

  const handleFinishIntro = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setUserSettingsOpen(false);
    setIntroSubtitle('TECH · AI · JOBS · EXAMS');
    setShowIntro(true);
  }, []);

  const handleAuthSuccess = useCallback(() => {
    setIntroSubtitle('WELCOME BACK');
    setShowIntro(true);
  }, []);

  const anyModalOpen = userSettingsOpen || topicsOpen || onboardingOpen || showIntro;

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && anyModalOpen) {
        setUserSettingsOpen(false);
        setTopicsOpen(false);
        if (onboardingOpen) handleSkipOnboarding();
        return;
      }
      if (anyModalOpen) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        e.key === 'j' ||
        e.key === 'J' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        handleNext();
      } else if (
        e.key === 'k' ||
        e.key === 'K' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft'
      ) {
        e.preventDefault();
        handlePrev();
      } else if ((e.key === 's' || e.key === 'S') && currentItem) {
        e.preventDefault();
        handleToggleSave(currentItem);
      } else if ((e.key === 'o' || e.key === 'O') && currentItem) {
        e.preventDefault();
        const safeUrl = sanitizeHttpsUrl(currentItem.sourceUrl);
        if (safeUrl) {
          window.open(safeUrl, '_blank', 'noopener,noreferrer');
        }
      } else if (e.key === '/') {
        e.preventDefault();
        setTopicsOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    anyModalOpen,
    onboardingOpen,
    handleSkipOnboarding,
    handleNext,
    handlePrev,
    handleToggleSave,
    currentItem,
  ]);

  const isFullMember = Boolean(user && !user.isAnonymous);
  const totalCount = stories.length;
  const readCountDisplay = Math.min(readIds.length, totalCount);

  return (
    <div className="relative h-dvh w-full overflow-hidden flex items-center justify-center bg-slate-100 dark:bg-[#050507] text-slate-900 dark:text-zinc-100 transition-colors duration-200">
      {/* Refined Desktop Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 hidden sm:block overflow-hidden">
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[480px] w-[780px] rounded-full bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09] blur-3xl" />
        <div className="absolute -bottom-44 left-1/2 -translate-x-1/2 h-[380px] w-[620px] rounded-full bg-sky-500/[0.05] dark:bg-sky-500/[0.06] blur-3xl" />
      </div>

      {/* Main Way2News Stage (Native 120fps CSS Scroll Snap!) */}
      <main className="relative z-10 w-full h-full sm:w-[432px] sm:h-[min(770px,94dvh)]">
        {/* Stacked card depth shadow peek on desktop */}
        {visibleItems.length > 1 && (
          <>
            <div className="pointer-events-none hidden sm:block absolute inset-x-3 -bottom-2.5 top-3 rounded-[30px] bg-white/70 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-white/[0.06] -z-10" />
            <div className="pointer-events-none hidden sm:block absolute inset-x-6 -bottom-4.5 top-6 rounded-[30px] bg-white/40 dark:bg-zinc-900/35 border border-slate-200/50 dark:border-white/[0.04] -z-20" />
          </>
        )}

        {/* Offline Status Pill */}
        {!isOnline && (
          <div className="absolute top-3.5 left-3.5 z-30 inline-flex items-center gap-1.5 rounded-full bg-amber-500/95 text-zinc-950 px-3 py-1 text-[11px] font-semibold shadow-md">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline · Cached</span>
          </div>
        )}

        {/* ONLY Top Floating Control: Static-GPU QR Logo Login / User Settings Button (no blur repaint on scroll!) */}
        <button
          type="button"
          onClick={() => setUserSettingsOpen(true)}
          aria-label={
            isFullMember ? 'Account and user settings' : 'Sign in to QuickRead'
          }
          title={isFullMember ? 'Account & settings' : 'Sign in / User settings'}
          className="absolute top-3.5 right-3.5 z-30 flex items-center justify-center rounded-full p-0.5 bg-black/70 border border-white/25 shadow-lg active:scale-95 transition-transform cursor-pointer"
        >
          <QrLogo size={34} animate={false} />
          <span
            aria-hidden="true"
            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#09090B] ${
              isFullMember ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
        </button>

        {/* Native Scroll-Snap Container (windowed +/- 3 cards for 60/120fps Android scrolling) */}
        <div
          ref={feedRef}
          className="h-full w-full overflow-y-auto snap-y snap-mandatory no-scrollbar overscroll-y-contain touch-pan-y sm:rounded-[30px] sm:border sm:border-slate-200/90 sm:dark:border-white/[0.09] sm:shadow-[0_32px_90px_-24px_rgba(15,23,42,0.3)] sm:dark:shadow-[0_36px_100px_-20px_rgba(0,0,0,0.95)] bg-white dark:bg-[#0C0D11]"
          style={{ WebkitOverflowScrolling: 'touch', willChange: 'scroll-position' }}
        >
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center w-full h-full p-8 text-center">
              <BookmarkX className="h-10 w-10 text-slate-400 dark:text-zinc-500 mb-3" />
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                No stories here yet
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5 max-w-xs">
                {activeTab === 'Saved'
                  ? 'Tap the bookmark icon on any card to build your Read Later list.'
                  : 'Try switching back to For You or All stories.'}
              </p>
              <button
                type="button"
                onClick={() => handleSelectTab('For You')}
                className="mt-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-zinc-950 px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                Back to For You
              </button>
            </div>
          ) : (
            <>
              {visibleItems.map((item, idx) => {
                const isWindowed = Math.abs(idx - currentIndex) <= 3;
                return (
                  <div
                    key={item.id}
                    data-slide-index={idx}
                    data-story-id={item.id}
                    className="h-full w-full shrink-0 snap-start bg-white dark:bg-[#0C0D11] [contain:layout_paint]"
                  >
                    {isWindowed && (
                      <NewsCard
                        item={item}
                        index={idx}
                        total={visibleItems.length}
                        activeTab={activeTab}
                        textSize={textSize}
                        isActive={idx === currentIndex}
                        isNearActive={Math.abs(idx - currentIndex) <= 1}
                        isOnline={isOnline}
                        isSaved={savedIds.includes(item.id)}
                        onToggleSave={handleToggleSave}
                        onOpenTopics={handleOpenTopics}
                        onNotify={showToast}
                      />
                    )}
                  </div>
                );
              })}

              {showCaughtUpSlide && (
                <div
                  data-slide-index={visibleItems.length}
                  className="h-full w-full shrink-0 snap-start bg-white dark:bg-[#0C0D11] [contain:layout_paint]"
                >
                  {Math.abs(visibleItems.length - currentIndex) <= 3 && (
                    <CaughtUpCard
                      readCount={readCountDisplay}
                      totalCount={totalCount}
                      streakCount={streakState.count}
                      savedCount={savedIds.length}
                      onOpenSaved={handleOpenSaved}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Quiet Floating Toast / Loading Indicator */}
        <AnimatePresence>
          {(toastMsg || (isLoadingMore && currentIndex >= visibleItems.length - 1)) && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-none absolute ${
                isOnline ? 'top-3.5' : 'top-12'
              } left-3.5 z-30 inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 dark:bg-zinc-900/90 text-white px-3 py-1 text-[11px] font-medium shadow-lg backdrop-blur-md border border-white/15 whitespace-nowrap max-w-[calc(100%-64px)] truncate`}
            >
              {isLoadingMore && currentIndex >= visibleItems.length - 1 && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
              {toastMsg ?? 'Loading latest stories…'}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Up / Down Arrow Controls on Desktop */}
        {visibleItems.length > 0 && (
          <div className="hidden sm:flex flex-col gap-2 absolute -right-14 top-1/2 -translate-y-1/2 z-20">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex === 0}
              aria-label="Scroll up"
              title="Up arrow (K / ↑)"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 dark:bg-zinc-900/85 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 shadow-md hover:scale-105 disabled:opacity-30 disabled:hover:scale-100 transition-all cursor-pointer"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex >= totalSlides - 1 && !hasMoreLive}
              aria-label="Scroll down"
              title="Down arrow (J / ↓)"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 dark:bg-zinc-900/85 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 shadow-md hover:scale-105 disabled:opacity-30 disabled:hover:scale-100 transition-all cursor-pointer"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        )}
      </main>

      <AnimatePresence>
        {showIntro && (
          <QrIntroSplash onFinish={handleFinishIntro} subtitle={introSubtitle} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {userSettingsOpen && (
          <UserSettingsModal
            isOpen={userSettingsOpen}
            firebaseReady={firebaseReady}
            user={user}
            theme={theme}
            textSize={textSize}
            preferences={preferences}
            readCount={readCountDisplay}
            dailyCap={totalCount}
            streakCount={streakState.count}
            onClose={() => setUserSettingsOpen(false)}
            onAuthSuccess={handleAuthSuccess}
            onReplayIntro={handleReplayIntro}
            onSetTheme={handleSetTheme}
            onSetTextSize={handleSetTextSize}
            onEditProfile={() => setOnboardingOpen(true)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {topicsOpen && (
          <TopicsSheet
            isOpen={topicsOpen}
            activeTab={activeTab}
            counts={counts}
            stories={stories}
            isRefreshing={isLoadingMore}
            onRefreshLatest={() => void handleRefreshLatest()}
            onSelectTab={handleSelectTab}
            onJumpToStory={handleJumpToStory}
            onClose={() => setTopicsOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {onboardingOpen && (
          <OnboardingModal
            isOpen={onboardingOpen}
            initialPreferences={preferences}
            onComplete={handleCompleteOnboarding}
            onSkip={handleSkipOnboarding}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
