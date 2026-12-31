export interface RawStory {
  id: string;
  title: string;
  url: string;
  content: string;
  sourceName: string;
  publishedAt: string;
  score: number;
}

const TECH_AI_KEYWORDS =
  /\b(ai|llm|gpt|claude|gemini|deepseek|llama|model|agent|mcp|rust|zig|go|python|typescript|gleam|mojo|compiler|gpu|webgpu|sqlite|wasm|inference|open[- ]?source|dev|cli|terminal|linux|framework|neural|benchmark|transformer|coding)\b/i;

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fetch top AI/tech stories from Hacker News Firebase API (free, no key required).
 */
export async function fetchHackerNewsTop(limit = 8): Promise<RawStory[]> {
  try {
    const idsRes = await fetch(
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      { signal: AbortSignal.timeout(4000), next: { revalidate: 300 } }
    );
    if (!idsRes.ok) return [];
    const ids: number[] = (await idsRes.json()).slice(0, 30);

    const items = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
            { signal: AbortSignal.timeout(3000) }
          );
          if (!r.ok) return null;
          return r.json();
        } catch {
          return null;
        }
      })
    );

    return items
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          item.type === 'story' &&
          typeof item.title === 'string' &&
          TECH_AI_KEYWORDS.test(item.title)
      )
      .slice(0, limit)
      .map((item) => ({
        id: `hn-${item.id}`,
        title: String(item.title),
        url:
          typeof item.url === 'string'
            ? item.url
            : `https://news.ycombinator.com/item?id=${item.id}`,
        content:
          typeof item.text === 'string'
            ? stripHtml(item.text)
            : `${String(item.title)} — trending discussion with ${item.descendants ?? 0} comments on Hacker News.`,
        sourceName: 'Hacker News',
        publishedAt: new Date(
          (typeof item.time === 'number' ? item.time : Date.now() / 1000) * 1000
        ).toISOString(),
        score: typeof item.score === 'number' ? item.score : 100,
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch hot posts from Reddit tech/AI subreddits (free JSON endpoint).
 */
export async function fetchRedditSubreddit(
  subreddit: 'LocalLLaMA' | 'MachineLearning',
  limit = 5
): Promise<RawStory[]> {
  try {
    const res = await fetch(
      `https://www.reddit.com/r/${subreddit}/hot.json?limit=${limit + 4}`,
      {
        headers: { 'User-Agent': 'PulseAI/1.0 (Anti-Doomscroll Tech Reader)' },
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const children: Array<{ data: Record<string, unknown> }> =
      data?.data?.children ?? [];

    return children
      .map((c) => c.data)
      .filter((post) => !post.stickied && typeof post.title === 'string')
      .slice(0, limit)
      .map((post) => ({
        id: `reddit-${post.id}`,
        title: String(post.title),
        url:
          typeof post.url === 'string' && !String(post.url).startsWith('/r/')
            ? post.url
            : `https://www.reddit.com${post.permalink}`,
        content:
          typeof post.selftext === 'string' && post.selftext.trim().length > 0
            ? stripHtml(post.selftext).slice(0, 600)
            : `${String(post.title)} — trending on r/${subreddit}.`,
        sourceName: `r/${subreddit}`,
        publishedAt: new Date(
          (typeof post.created_utc === 'number'
            ? post.created_utc
            : Date.now() / 1000) * 1000
        ).toISOString(),
        score: typeof post.score === 'number' ? post.score : 80,
      }));
  } catch {
    return [];
  }
}

/**
 * Lightweight RSS/Atom feed fetcher for plugging in any custom blog or changelog.
 */
export async function fetchRssFeed(
  feedUrl: string,
  sourceName: string,
  limit = 5
): Promise<RawStory[]> {
  try {
    const res = await fetch(feedUrl, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];

    return itemMatches.slice(0, limit).map((block, idx) => {
      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const descMatch = block.match(
        /<description[^>]*>([\s\S]*?)<\/description>/i
      );
      const pubMatch = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);

      const cleanTitle = stripHtml(
        (titleMatch?.[1] ?? 'Tech Update').replace(/<!\[CDATA\[|\]\]>/g, '')
      );
      const cleanUrl = (linkMatch?.[1] ?? feedUrl)
        .replace(/<!\[CDATA\[|\]\]>/g, '')
        .trim();
      const cleanDesc = stripHtml(
        (descMatch?.[1] ?? cleanTitle).replace(/<!\[CDATA\[|\]\]>/g, '')
      ).slice(0, 500);

      return {
        id: `rss-${sourceName.toLowerCase().replace(/\W+/g, '')}-${idx}`,
        title: cleanTitle,
        url: cleanUrl,
        content: cleanDesc,
        sourceName,
        publishedAt: pubMatch?.[1]
          ? new Date(pubMatch[1]).toISOString()
          : new Date().toISOString(),
        score: 120 - idx * 10,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchLiveRawStories(limit = 12): Promise<RawStory[]> {
  const [hn, llama, ml] = await Promise.all([
    fetchHackerNewsTop(7),
    fetchRedditSubreddit('LocalLLaMA', 4),
    fetchRedditSubreddit('MachineLearning', 3),
  ]);

  const combined = [...hn, ...llama, ...ml];
  const seen = new Set<string>();
  const deduped: RawStory[] = [];

  for (const story of combined) {
    const key = story.title.toLowerCase().slice(0, 48);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(story);
  }

  return deduped
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
