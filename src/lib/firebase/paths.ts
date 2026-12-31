/**
 * Strict Firestore collection and document paths scoped by appId and uid.
 *
 * Structure:
 *   artifacts/{appId}/public/data/stories/{storyId}   -> Shared daily & community stories
 *   artifacts/{appId}/users/{uid}/state/profile       -> Theme, feedMode, streak & totals
 *   artifacts/{appId}/users/{uid}/bookmarks/{storyId} -> User's Read Later library
 *   artifacts/{appId}/users/{uid}/readHistory/{date}  -> Daily YYYY-MM-DD read IDs
 */
export function getStoriesCollectionPath(appId: string): string {
  return `artifacts/${appId}/public/data/stories`;
}

export function getStoryDocPath(appId: string, storyId: string): string {
  return `artifacts/${appId}/public/data/stories/${storyId}`;
}

export function getUserProfileDocPath(appId: string, uid: string): string {
  return `artifacts/${appId}/users/${uid}/state/profile`;
}

export function getUserBookmarksCollectionPath(
  appId: string,
  uid: string
): string {
  return `artifacts/${appId}/users/${uid}/bookmarks`;
}

export function getUserBookmarkDocPath(
  appId: string,
  uid: string,
  storyId: string
): string {
  return `artifacts/${appId}/users/${uid}/bookmarks/${storyId}`;
}

export function getUserReadHistoryDocPath(
  appId: string,
  uid: string,
  dateKey: string
): string {
  return `artifacts/${appId}/users/${uid}/readHistory/${dateKey}`;
}
