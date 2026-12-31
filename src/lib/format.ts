import { NewsCategory, NewsItem } from '@/types/news';

export function formatRelativeTime(
  isoDate: string,
  nowMs: number | null = null
): string {
  if (nowMs === null) {
    return 'Today';
  }
  const diffMs = Math.max(0, nowMs - new Date(isoDate).getTime());
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatDayLabel(
  isoDate: string,
  nowMs: number | null = null
): string {
  if (nowMs === null) return 'Today';
  const storyDate = new Date(isoDate);
  const nowDate = new Date(nowMs);
  if (
    storyDate.getFullYear() === nowDate.getFullYear() &&
    storyDate.getMonth() === nowDate.getMonth() &&
    storyDate.getDate() === nowDate.getDate()
  ) {
    return 'Today';
  }
  return storyDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

const KNOWN_STORY_IMAGES = new Set([
  'pulse-01',
  'pulse-02',
  'pulse-03',
  'pulse-04',
  'pulse-05',
  'pulse-06',
  'pulse-07',
  'pulse-08',
  'pulse-09',
  'pulse-10',
  'pulse-11',
  'pulse-12',
]);

const CATEGORY_FALLBACK_IMAGES: Record<NewsCategory, string> = {
  'New Languages': '/images/stories/pulse-01.jpg',
  'AI Models': '/images/stories/pulse-03.jpg',
  Agents: '/images/stories/pulse-04.jpg',
  'Dev Tools': '/images/stories/pulse-08.jpg',
  'IT & Jobs': '/images/stories/cat-it-jobs.jpg',
  Hackathons: '/images/stories/cat-hackathons.svg',
  Internships: '/images/stories/cat-internships.svg',
  'Govt Jobs': '/images/stories/cat-govt-jobs.svg',
  'Trending on X/HN': '/images/stories/pulse-10.jpg',
};

export function getStoryImageUrl(item: NewsItem): string {
  if (item.imageUrl) return item.imageUrl.replace(/\.png$/i, '.jpg');
  if (KNOWN_STORY_IMAGES.has(item.id)) {
    return `/images/stories/${item.id}.jpg`;
  }
  return (
    CATEGORY_FALLBACK_IMAGES[item.category] ?? '/images/stories/pulse-03.jpg'
  );
}

export function getCategoryStyles(category: NewsCategory): {
  badge: string;
  accentText: string;
  dot: string;
  bar: string;
} {
  switch (category) {
    case 'Govt Jobs':
      return {
        badge: 'bg-amber-600/95 text-white border-amber-200/40',
        accentText: 'text-amber-700 dark:text-amber-400',
        dot: 'bg-amber-600 dark:bg-amber-400',
        bar: 'bg-amber-600',
      };
    case 'IT & Jobs':
      return {
        badge: 'bg-teal-600/95 text-white border-teal-200/40',
        accentText: 'text-teal-700 dark:text-teal-400',
        dot: 'bg-teal-600 dark:bg-teal-400',
        bar: 'bg-teal-600',
      };
    case 'Hackathons':
      return {
        badge: 'bg-fuchsia-600/95 text-white border-fuchsia-200/40',
        accentText: 'text-fuchsia-700 dark:text-fuchsia-400',
        dot: 'bg-fuchsia-600 dark:bg-fuchsia-400',
        bar: 'bg-fuchsia-600',
      };
    case 'Internships':
      return {
        badge: 'bg-cyan-600/95 text-white border-cyan-200/40',
        accentText: 'text-cyan-700 dark:text-cyan-400',
        dot: 'bg-cyan-600 dark:bg-cyan-400',
        bar: 'bg-cyan-600',
      };
    case 'AI Models':
      return {
        badge: 'bg-violet-600/90 text-white border-violet-300/30',
        accentText: 'text-violet-600 dark:text-violet-400',
        dot: 'bg-violet-500 dark:bg-violet-400',
        bar: 'bg-violet-500',
      };
    case 'Agents':
      return {
        badge: 'bg-emerald-600/90 text-white border-emerald-300/30',
        accentText: 'text-emerald-600 dark:text-emerald-400',
        dot: 'bg-emerald-500 dark:bg-emerald-400',
        bar: 'bg-emerald-500',
      };
    case 'New Languages':
      return {
        badge: 'bg-orange-500/90 text-white border-orange-200/40',
        accentText: 'text-orange-600 dark:text-orange-400',
        dot: 'bg-orange-500 dark:bg-orange-400',
        bar: 'bg-orange-500',
      };
    case 'Dev Tools':
      return {
        badge: 'bg-sky-600/90 text-white border-sky-300/30',
        accentText: 'text-sky-600 dark:text-sky-400',
        dot: 'bg-sky-500 dark:bg-sky-400',
        bar: 'bg-sky-500',
      };
    case 'Trending on X/HN':
    default:
      return {
        badge: 'bg-rose-600/90 text-white border-rose-300/30',
        accentText: 'text-rose-600 dark:text-rose-400',
        dot: 'bg-rose-500 dark:bg-rose-400',
        bar: 'bg-rose-500',
      };
  }
}
