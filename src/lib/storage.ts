import { NewsItem, TextSize, UserPreferences } from '@/types/news';

const KEYS = {
  bookmarks: 'pulseai_bookmarks_v1',
  savedItems: 'pulseai_saved_items_v1',
  readToday: 'pulseai_read_today_v1',
  streak: 'pulseai_streak_v1',
  theme: 'pulseai_theme_v1',
  textSize: 'pulseai_text_size_v1',
  preferences: 'pulseai_preferences_v1',
  communityStories: 'pulseai_community_stories_v1',
} as const;

export interface ReadTodayState {
  date: string;
  ids: string[];
}

export interface StreakState {
  count: number;
  lastCompletedDate: string | null;
  totalArticlesRead: number;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  const saved = localStorage.getItem(KEYS.theme);
  return saved === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.theme, theme);
}

export function loadTextSize(): TextSize {
  if (typeof window === 'undefined') return 'md';
  const saved = localStorage.getItem(KEYS.textSize);
  return saved === 'sm' || saved === 'lg' ? saved : 'md';
}

export function saveTextSize(size: TextSize): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.textSize, size);
}

export function loadUserPreferences(): UserPreferences | null {
  if (typeof window === 'undefined') return null;
  return safeParse<UserPreferences | null>(
    localStorage.getItem(KEYS.preferences),
    null
  );
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.preferences, JSON.stringify(prefs));
}

export function loadLocalCommunityStories(): NewsItem[] {
  if (typeof window === 'undefined') return [];
  return safeParse<NewsItem[]>(localStorage.getItem(KEYS.communityStories), []);
}

export function saveLocalCommunityStory(item: NewsItem): NewsItem[] {
  const next = [item, ...loadLocalCommunityStories()];
  if (typeof window !== 'undefined') {
    localStorage.setItem(KEYS.communityStories, JSON.stringify(next));
  }
  return next;
}

export function loadBookmarks(): { ids: string[]; items: Record<string, NewsItem> } {
  if (typeof window === 'undefined') return { ids: [], items: {} };
  const ids = safeParse<string[]>(localStorage.getItem(KEYS.bookmarks), []);
  const items = safeParse<Record<string, NewsItem>>(
    localStorage.getItem(KEYS.savedItems),
    {}
  );
  return { ids, items };
}

export function saveBookmarks(ids: string[], items: Record<string, NewsItem>): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.bookmarks, JSON.stringify(ids));
  localStorage.setItem(KEYS.savedItems, JSON.stringify(items));
}

export function toggleBookmarkStorage(item: NewsItem): {
  ids: string[];
  items: Record<string, NewsItem>;
  saved: boolean;
} {
  const current = loadBookmarks();
  const exists = current.ids.includes(item.id);
  const nextIds = exists
    ? current.ids.filter((id) => id !== item.id)
    : [item.id, ...current.ids];

  const nextItems = { ...current.items };
  if (exists) {
    delete nextItems[item.id];
  } else {
    nextItems[item.id] = item;
  }

  saveBookmarks(nextIds, nextItems);
  return { ids: nextIds, items: nextItems, saved: !exists };
}

export function loadReadToday(): ReadTodayState {
  const today = getTodayDateKey();
  if (typeof window === 'undefined') return { date: today, ids: [] };
  const parsed = safeParse<ReadTodayState>(localStorage.getItem(KEYS.readToday), {
    date: today,
    ids: [],
  });
  if (parsed.date !== today) {
    const reset = { date: today, ids: [] };
    localStorage.setItem(KEYS.readToday, JSON.stringify(reset));
    return reset;
  }
  return parsed;
}

export function saveReadToday(state: ReadTodayState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.readToday, JSON.stringify(state));
}

export function loadStreak(): StreakState {
  if (typeof window === 'undefined') {
    return { count: 0, lastCompletedDate: null, totalArticlesRead: 0 };
  }
  return safeParse<StreakState>(localStorage.getItem(KEYS.streak), {
    count: 0,
    lastCompletedDate: null,
    totalArticlesRead: 0,
  });
}

export function saveStreak(state: StreakState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.streak, JSON.stringify(state));
}

export function computeNextStreak(
  current: StreakState,
  newReadCountToday: number,
  dailyTotal: number
): StreakState {
  const today = getTodayDateKey();
  const yesterday = getYesterdayDateKey();

  const nextStreak: StreakState = {
    ...current,
    totalArticlesRead: current.totalArticlesRead + 1,
  };

  if (
    newReadCountToday >= Math.min(3, dailyTotal) &&
    current.lastCompletedDate !== today
  ) {
    nextStreak.count =
      current.lastCompletedDate === yesterday ? current.count + 1 : 1;
    nextStreak.lastCompletedDate = today;
  }

  return nextStreak;
}

export function markStoryRead(
  storyId: string,
  dailyTotal: number
): { readToday: ReadTodayState; streak: StreakState; changed: boolean } {
  const today = getTodayDateKey();
  const currentRead = loadReadToday();
  const currentStreak = loadStreak();

  if (currentRead.ids.includes(storyId)) {
    return { readToday: currentRead, streak: currentStreak, changed: false };
  }

  const nextRead: ReadTodayState = {
    date: today,
    ids: [...currentRead.ids, storyId],
  };
  saveReadToday(nextRead);

  const nextStreak = computeNextStreak(
    currentStreak,
    nextRead.ids.length,
    dailyTotal
  );
  saveStreak(nextStreak);

  return { readToday: nextRead, streak: nextStreak, changed: true };
}
