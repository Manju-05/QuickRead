export type NewsCategory =
  | 'AI Models'
  | 'Agents'
  | 'New Languages'
  | 'Dev Tools'
  | 'IT & Jobs'
  | 'Hackathons'
  | 'Internships'
  | 'Govt Jobs'
  | 'Trending on X/HN';

export type FilterTab =
  | 'For You'
  | 'All'
  | 'Govt Jobs'
  | 'IT & Jobs'
  | 'Internships'
  | 'Hackathons'
  | 'AI Models'
  | 'Agents'
  | 'New Languages'
  | 'Dev Tools'
  | 'Trending'
  | 'Saved';

export type SourceType =
  | 'Official Site'
  | 'Official Portal'
  | 'Tech Magazine'
  | 'Research Paper'
  | 'Open Source'
  | 'Dev Publication'
  | 'Job Board'
  | 'X / Social'
  | 'LinkedIn'
  | 'Community'
  | 'Web Article';

export type OccupationType =
  | 'Student'
  | 'IT Professional'
  | 'Job Seeker'
  | 'Business / Founder'
  | 'Tech Enthusiast';

export type RegionType =
  | 'Andhra Pradesh'
  | 'Telangana'
  | 'Karnataka'
  | 'Tamil Nadu'
  | 'Maharashtra'
  | 'Delhi NCR'
  | 'India (All States)'
  | 'Global';

export type TextSize = 'sm' | 'md' | 'lg';

export interface CalendarEvent {
  label: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  url: string;
}

export interface UserPreferences {
  occupation: OccupationType;
  region: RegionType;
  interests: NewsCategory[];
  onboardingDone: boolean;
}

export interface NewsBullet {
  label: string;
  text: string;
}

export interface CardFact {
  label: string;
  value: string;
}

export interface NewsItem {
  id: string;
  headline: string;
  category: NewsCategory;
  bullets: [NewsBullet, NewsBullet, NewsBullet];
  facts?: CardFact[];
  calendarEvents?: CalendarEvent[];
  readTimeSec: number;
  sourceName: string;
  sourceUrl: string;
  sourceDomain?: string;
  sourceType?: SourceType;
  proofLabel?: string;
  proofUrl?: string;
  region?: RegionType | 'India' | 'Global';
  author?: string;
  publishedAt: string;
  imageUrl?: string;
  score?: number;
  isTrending?: boolean;
  isCommunity?: boolean;
  submittedBy?: string;
  authorUid?: string;
  createdAtMs?: number;
}

export interface FeedResponse {
  items: NewsItem[];
  source: 'curated' | 'live';
  generatedAt: string;
  dailyCap: number;
  llmEnabled: boolean;
}
