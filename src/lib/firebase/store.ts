import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { MOCK_NEWS } from '@/data/mockNews';
import { NewsItem, TextSize, UserPreferences } from '@/types/news';
import { getFirebaseServices } from './client';
import {
  getStoriesCollectionPath,
  getStoryDocPath,
  getUserBookmarkDocPath,
  getUserBookmarksCollectionPath,
  getUserProfileDocPath,
  getUserReadHistoryDocPath,
} from './paths';

export type ThemeMode = 'dark' | 'light';
export type FeedMode = 'curated' | 'live';

export interface CloudUserProfile {
  theme: ThemeMode;
  textSize?: TextSize;
  feedMode: FeedMode;
  streakCount: number;
  lastCompletedDate: string | null;
  totalArticlesRead: number;
  preferences?: UserPreferences;
  updatedAt: string;
}

export interface CloudBookmarks {
  ids: string[];
  items: Record<string, NewsItem>;
}

/**
 * Ensures the shared Firestore stories collection has initial data.
 * If empty, seeds the 12 curated PulseAI stories atomically using a batch write.
 */
export async function seedStoriesIfEmpty(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const colRef = collection(
    services.db,
    getStoriesCollectionPath(services.appId)
  );
  const existing = await getDocs(colRef);
  if (!existing.empty) return;

  const batch = writeBatch(services.db);
  for (const item of MOCK_NEWS) {
    const ref = doc(services.db, getStoryDocPath(services.appId, item.id));
    batch.set(ref, {
      ...item,
      isCommunity: false,
      createdAtMs: item.createdAtMs ?? Date.parse(item.publishedAt),
    });
  }
  await batch.commit();
}

/**
 * Live listener for shared news stories stored in Firestore.
 * Sorts newest community submissions first, then curated stories by timestamp/order.
 */
export function subscribeToStories(
  onStories: (items: NewsItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};

  const colRef = collection(
    services.db,
    getStoriesCollectionPath(services.appId)
  );

  return onSnapshot(
    colRef,
    (snapshot) => {
      const stories: NewsItem[] = snapshot.docs.map(
        (d) => d.data() as NewsItem
      );
      stories.sort((a, b) => {
        // Community submissions float cleanly to the top by newest first
        if (Boolean(a.isCommunity) !== Boolean(b.isCommunity)) {
          return a.isCommunity ? -1 : 1;
        }
        const aTime = a.createdAtMs ?? Date.parse(a.publishedAt);
        const bTime = b.createdAtMs ?? Date.parse(b.publishedAt);
        return bTime - aTime;
      });
      onStories(stories);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Publishes a new community-submitted signal into the shared Firestore feed.
 */
export async function submitCommunityStory(story: NewsItem): Promise<void> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured.');
  }
  const ref = doc(services.db, getStoryDocPath(services.appId, story.id));
  await setDoc(ref, story);
}

/**
 * Loads user profile (theme, feedMode, streak, totalArticlesRead) from Firestore.
 */
export async function loadCloudUserProfile(
  uid: string
): Promise<CloudUserProfile | null> {
  const services = getFirebaseServices();
  if (!services) return null;

  const ref = doc(services.db, getUserProfileDocPath(services.appId, uid));
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as CloudUserProfile;
}

export async function saveCloudUserProfile(
  uid: string,
  partial: Partial<CloudUserProfile>
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const ref = doc(services.db, getUserProfileDocPath(services.appId, uid));
  await setDoc(
    ref,
    {
      ...partial,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Subscribes to the user's private bookmarks collection.
 */
export function subscribeToUserBookmarks(
  uid: string,
  onBookmarks: (bookmarks: CloudBookmarks) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};

  const colRef = collection(
    services.db,
    getUserBookmarksCollectionPath(services.appId, uid)
  );

  return onSnapshot(colRef, (snapshot) => {
    const entries = snapshot.docs
      .map((d) => d.data() as { story: NewsItem; savedAt: string })
      .filter((e) => Boolean(e?.story?.id))
      .sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));

    const ids: string[] = [];
    const items: Record<string, NewsItem> = {};
    for (const entry of entries) {
      ids.push(entry.story.id);
      items[entry.story.id] = entry.story;
    }
    onBookmarks({ ids, items });
  });
}

export async function setCloudBookmark(
  uid: string,
  item: NewsItem,
  save: boolean
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const ref = doc(
    services.db,
    getUserBookmarkDocPath(services.appId, uid, item.id)
  );
  if (save) {
    await setDoc(ref, {
      story: item,
      savedAt: new Date().toISOString(),
    });
  } else {
    await deleteDoc(ref);
  }
}

export async function loadCloudReadHistory(
  uid: string,
  dateKey: string
): Promise<string[]> {
  const services = getFirebaseServices();
  if (!services) return [];

  const ref = doc(
    services.db,
    getUserReadHistoryDocPath(services.appId, uid, dateKey)
  );
  const snap = await getDoc(ref);
  if (!snap.exists()) return [];
  const data = snap.data() as { ids?: string[] };
  return Array.isArray(data.ids) ? data.ids : [];
}

export async function saveCloudReadHistory(
  uid: string,
  dateKey: string,
  ids: string[]
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const ref = doc(
    services.db,
    getUserReadHistoryDocPath(services.appId, uid, dateKey)
  );
  await setDoc(
    ref,
    {
      date: dateKey,
      ids,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}
