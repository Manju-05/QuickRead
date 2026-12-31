import { getCategoryBulletLabels } from '@/lib/categoryMeta';
import { classifySource, sanitizeHttpsUrl } from '@/lib/sourcesMeta';
import {
  CardFact,
  NewsBullet,
  NewsCategory,
  NewsItem,
  RegionType,
} from '@/types/news';

const CATEGORY_RULES: Array<{ pattern: RegExp; category: NewsCategory }> = [
  {
    pattern:
      /\b(constable|appsc|ups?c|ssc|rrb|railway|group[- ]?[a-d1-4]|high court|district court|slprb|govt job|government job|sarkari|police recruitment|ibps)\b/i,
    category: 'Govt Jobs',
  },
  {
    pattern:
      /\b(hackathon|hackathons|devpost|smart india hackathon|coding competition|buildathon|game jam)\b/i,
    category: 'Hackathons',
  },
  {
    pattern:
      /\b(internship|internships|intern role|summer intern|step intern|apprenticeship|campus placement|student program)\b/i,
    category: 'Internships',
  },
  {
    pattern:
      /\b(hiring|is hiring|remote job|software engineer|backend engineer|frontend engineer|fullstack|career|layoff|salary|recruitment|job opening|workatastartup)\b/i,
    category: 'IT & Jobs',
  },
  {
    pattern:
      /\b(agent|agentic|mcp|tool[- ]?use|browser[- ]?use|autonomous|workflow|copilot)\b/i,
    category: 'Agents',
  },
  {
    pattern:
      /\b(rust|zig|rattle|blood|mojo|gleam|typescript|python|golang|compiler|language|wasm|syntax|jvm|swift|kotlin)\b/i,
    category: 'New Languages',
  },
  {
    pattern:
      /\b(llm|model|weights|deepseek|llama|gemini|claude|gpt|quantiz|inference|gpu|benchmark|multimodal|openai|anthropic|neural|diffusion|reasoning|meta ai)\b/i,
    category: 'AI Models',
  },
  {
    pattern:
      /\b(cli|terminal|sqlite|vite|next\.?js|docker|kubernetes|editor|neovim|ide|sdk|git|postgres|database|devtools|linux|framework)\b/i,
    category: 'Dev Tools',
  },
];

const TECH_SIGNAL_REGEX =
  /\b(ai|llm|gpt|claude|gemini|deepseek|llama|model|agent|mcp|rust|zig|rattle|blood|golang|python|typescript|gleam|mojo|compiler|gpu|webgpu|sqlite|postgres|wasm|inference|open[- ]?source|developer|cli|terminal|linux|docker|kubernetes|framework|neural|benchmark|transformer|coding|next\.?js|vite|react|software|api|database|browser|security|chip|robotics|nvidia|openai|anthropic|google|meta|microsoft|apple|github|arxiv|ml|machine learning|hackathon|internship|hiring|job|career|engineer|constable|court|appsc)\b/i;

const NOISE_BLOCKLIST_REGEX =
  /\b(shrooms?|recreational drugs?|memecoin|shitcoin|casino|gambling|betting|nsfw|onlyfans|escort|airdrop)\b/i;

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function clampWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ').replace(/[.,;:!?]+$/, '')}…`;
}

function inferCategory(text: string): NewsCategory {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return 'Trending on X/HN';
}

function estimateReadTimeSec(bullets: NewsBullet[], headline: string): number {
  const words =
    headline.split(/\s+/).length +
    bullets.reduce((acc, b) => acc + b.text.split(/\s+/).length, 0);
  return Math.max(12, Math.min(30, Math.round((words / 240) * 60)));
}

function buildSecondBulletFallback(
  category: NewsCategory,
  sourceType: string,
  domain: string
): string {
  switch (category) {
    case 'Govt Jobs':
      return `Check official educational qualification, age limit, and reservation criteria inside the notification PDF on ${domain}.`;
    case 'IT & Jobs':
      return `Verify work mode (remote/hybrid/onsite), required stack, and compensation details on ${domain}.`;
    case 'Hackathons':
      return `Open to builders and students — check team size, skill tracks, and eligibility rules on ${domain}.`;
    case 'Internships':
      return `Review degree, graduation year, and required coursework or portfolio links on ${domain}.`;
    case 'AI Models':
      return `Signals active model progress tracked from ${sourceType.toLowerCase()} source ${domain}.`;
    case 'Agents':
      return `Affects how autonomous tools plan, authenticate, and execute real tasks.`;
    case 'New Languages':
      return `Compare compile speed, safety guarantees, and ecosystem maturity before adopting.`;
    case 'Dev Tools':
      return `Aims to streamline everyday developer workflows with tighter speed or simplicity.`;
    default:
      return `Drawing developer attention across ${sourceType.toLowerCase()} source ${domain}.`;
  }
}

function buildThirdBulletFallback(
  category: NewsCategory,
  domain: string
): string {
  switch (category) {
    case 'Govt Jobs':
      return `Confirm start date, last date, fee, and hall-ticket updates strictly on ${domain}.`;
    case 'IT & Jobs':
      return `Open the verified listing on ${domain} to review requirements and apply directly.`;
    case 'Hackathons':
      return `Confirm submission deadlines, judging criteria, and prizes on ${domain}.`;
    case 'Internships':
      return `Apply early through ${domain} with 2–3 deployed projects or GitHub links.`;
    case 'AI Models':
      return `Review weights, API pricing, or eval charts directly on ${domain}.`;
    case 'Agents':
      return `Audit permissions and sandboxing carefully before wiring into production.`;
    case 'New Languages':
      return `Read official docs and benchmarks on ${domain} before rewriting hot paths.`;
    case 'Dev Tools':
      return `Check install instructions and migration notes on ${domain}.`;
    default:
      return `Read the full thread or article on ${domain} for complete context.`;
  }
}

export function draftSummaryClient(input: {
  id?: string;
  title: string;
  content?: string;
  url?: string;
  sourceName?: string;
  categoryOverride?: NewsCategory;
  region?: RegionType | 'India' | 'Global';
  facts?: CardFact[];
  proofLabel?: string;
  proofUrl?: string;
  author?: string;
  imageUrl?: string;
  publishedAt?: string;
  score?: number;
}): NewsItem | null {
  const safeUrl = sanitizeHttpsUrl(input.url);
  if (!safeUrl) return null;

  const meta = classifySource(safeUrl, input.sourceName);
  const headline = clampWords(stripHtml(input.title), 14);
  const content = stripHtml(input.content ?? '');
  const category =
    input.categoryOverride ?? inferCategory(`${headline} ${content}`);
  const [label1, label2, label3] = getCategoryBulletLabels(category);

  const sentences = content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const bullets: [NewsBullet, NewsBullet, NewsBullet] = [
    {
      label: label1,
      text: clampWords(
        sentences[0] || `${meta.sourceName} posted "${headline}".`,
        20
      ),
    },
    {
      label: label2,
      text: clampWords(
        sentences[1] ||
          buildSecondBulletFallback(category, meta.sourceType, meta.sourceDomain),
        19
      ),
    },
    {
      label: label3,
      text: clampWords(
        sentences[2] || buildThirdBulletFallback(category, meta.sourceDomain),
        17
      ),
    },
  ];

  const publishedAt = input.publishedAt || new Date().toISOString();
  const safeProofUrl = sanitizeHttpsUrl(input.proofUrl) ?? undefined;
  const safeImageUrl = sanitizeHttpsUrl(input.imageUrl) ?? undefined;

  return {
    id: input.id || `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    headline,
    category,
    bullets,
    facts: input.facts,
    readTimeSec: estimateReadTimeSec(bullets, headline),
    sourceName: meta.sourceName,
    sourceUrl: safeUrl,
    sourceDomain: meta.sourceDomain,
    sourceType: meta.sourceType,
    proofLabel: input.proofLabel,
    proofUrl: safeProofUrl,
    region: input.region ?? 'Global',
    author: input.author,
    imageUrl: safeImageUrl,
    publishedAt,
    createdAtMs: Date.parse(publishedAt) || Date.now(),
    score: input.score ?? 100,
    isTrending: (input.score ?? 0) >= 120,
  };
}

interface AlgoliaHit {
  objectID: string;
  title?: string;
  url?: string;
  story_text?: string;
  author?: string;
  points?: number;
  num_comments?: number;
  created_at?: string;
}

async function fetchAlgoliaWebNews(
  page: number
): Promise<{ items: NewsItem[]; hasMore: boolean }> {
  try {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=60&page=${page}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return { items: [], hasMore: false };
    const data = (await res.json()) as {
      hits?: AlgoliaHit[];
      nbPages?: number;
    };
    const items: NewsItem[] = [];

    for (const hit of data.hits ?? []) {
      if (!hit.title || !hit.url) continue;
      if (NOISE_BLOCKLIST_REGEX.test(`${hit.title} ${hit.url}`)) continue;
      if (!TECH_SIGNAL_REGEX.test(`${hit.title} ${hit.url}`)) continue;

      const points = typeof hit.points === 'number' ? hit.points : 1;
      const comments = typeof hit.num_comments === 'number' ? hit.num_comments : 0;
      const cleanedUrl = sanitizeHttpsUrl(hit.url);
      if (!cleanedUrl) continue;
      const sourcePreview = classifySource(cleanedUrl);
      const isTrustedDomain =
        sourcePreview.sourceType === 'Official Site' ||
        sourcePreview.sourceType === 'Official Portal' ||
        sourcePreview.sourceType === 'Tech Magazine' ||
        sourcePreview.sourceType === 'Research Paper' ||
        sourcePreview.sourceType === 'Open Source' ||
        sourcePreview.sourceType === 'LinkedIn';

      // Filter out zero-engagement noise from unknown blogs
      if (!isTrustedDomain && points < 2 && comments < 1) continue;

      const hnProofUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const domainHost = new URL(cleanedUrl).hostname.replace(/^www\./, '');

      const content = hit.story_text
        ? stripHtml(hit.story_text)
        : `Published on ${domainHost} (${points} upvotes, ${comments} comments on Hacker News).`;

      const draft = draftSummaryClient({
        id: `algolia-${hit.objectID}`,
        title: hit.title,
        content,
        url: hit.url,
        proofLabel: 'Hacker News',
        proofUrl: hnProofUrl,
        author: hit.author,
        publishedAt: hit.created_at,
        score: Math.max(points, comments * 2),
      });
      if (draft) items.push(draft);
    }

    return {
      items,
      hasMore: page + 1 < (data.nbPages ?? page + 2),
    };
  } catch {
    return { items: [], hasMore: false };
  }
}

async function fetchStartupJobs(
  page: number
): Promise<{ items: NewsItem[]; hasMore: boolean }> {
  try {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search_by_date?tags=job&hitsPerPage=8&page=${page}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return { items: [], hasMore: false };
    const data = (await res.json()) as {
      hits?: AlgoliaHit[];
      nbPages?: number;
    };
    const items: NewsItem[] = [];

    for (const hit of data.hits ?? []) {
      if (!hit.title) continue;
      const targetUrl =
        hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const postedDate = hit.created_at
        ? new Date(hit.created_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Recently';

      const facts: CardFact[] = [
        { label: 'Job Type', value: 'IT · YC Startup Role' },
        { label: 'Qualification', value: 'CS / Relevant Experience' },
        { label: 'Posted Date', value: postedDate },
        { label: 'Deadline', value: 'Rolling (check listing)' },
      ];

      const draft = draftSummaryClient({
        id: `hnjob-${hit.objectID}`,
        title: hit.title,
        content:
          hit.story_text ||
          `Active startup engineering role published via Y Combinator Jobs. Review role requirements, tech stack, and location directly on the employer page.`,
        url: targetUrl,
        categoryOverride: 'IT & Jobs',
        region: 'Global',
        facts,
        proofLabel: 'YC Jobs',
        proofUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
        publishedAt: hit.created_at,
        score: 140,
      });
      if (draft) items.push(draft);
    }

    return {
      items,
      hasMore: page + 1 < (data.nbPages ?? page + 2),
    };
  } catch {
    return { items: [], hasMore: false };
  }
}

interface DevToArticle {
  id: number;
  title: string;
  description: string;
  canonical_url: string;
  url: string;
  cover_image?: string | null;
  social_image?: string | null;
  published_at: string;
  positive_reactions_count?: number;
  user?: { name?: string; username?: string };
  tag_list?: string[];
}

const DEVTO_FEED_PLAN: Array<{ tag: string; category?: NewsCategory }> = [
  { tag: 'hackathon', category: 'Hackathons' },
  { tag: 'internship', category: 'Internships' },
  { tag: 'ai', category: 'AI Models' },
  { tag: 'machinelearning', category: 'AI Models' },
  { tag: 'programming' },
  { tag: 'rust', category: 'New Languages' },
  { tag: 'typescript', category: 'New Languages' },
  { tag: 'opensource', category: 'Dev Tools' },
];

async function fetchDevToArticles(
  page: number
): Promise<{ items: NewsItem[]; hasMore: boolean }> {
  try {
    const slot = DEVTO_FEED_PLAN[(page - 1) % DEVTO_FEED_PLAN.length];
    const tagPage = Math.floor((page - 1) / DEVTO_FEED_PLAN.length) + 1;
    const res = await fetch(
      `https://dev.to/api/articles?tag=${slot.tag}&per_page=8&page=${tagPage}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return { items: [], hasMore: false };
    const articles = (await res.json()) as DevToArticle[];
    if (!Array.isArray(articles) || articles.length === 0) {
      return { items: [], hasMore: false };
    }

    const items: NewsItem[] = [];
    for (const a of articles) {
      const targetUrl = a.canonical_url || a.url;
      if (!targetUrl || !a.title) continue;

      const publishedLabel = a.published_at
        ? new Date(a.published_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Recently';

      let facts: CardFact[] | undefined;
      if (slot.category === 'Hackathons') {
        facts = [
          { label: 'Track', value: 'Developer Hackathon' },
          { label: 'Eligibility', value: 'Students & Builders' },
          { label: 'Posted', value: publishedLabel },
          { label: 'Details', value: 'See official post' },
        ];
      } else if (slot.category === 'Internships') {
        facts = [
          { label: 'Track', value: 'Tech Internship / Guide' },
          { label: 'Eligibility', value: 'Students & Freshers' },
          { label: 'Posted', value: publishedLabel },
          { label: 'Details', value: 'Check link to apply' },
        ];
      }

      const draft = draftSummaryClient({
        id: `devto-${a.id}`,
        title: a.title,
        content:
          a.description ||
          `${a.title} — tagged ${(a.tag_list ?? [slot.tag]).join(', ')}.`,
        url: targetUrl,
        sourceName: 'DEV Community',
        categoryOverride: slot.category,
        facts,
        proofLabel: 'DEV Community',
        proofUrl: a.url,
        author: a.user?.name || a.user?.username,
        imageUrl: a.cover_image || a.social_image || undefined,
        publishedAt: a.published_at,
        score: (a.positive_reactions_count ?? 10) * 3,
      });
      if (draft) items.push(draft);
    }

    return { items, hasMore: true };
  } catch {
    return { items: [], hasMore: false };
  }
}

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category: string;
  job_type?: string;
  candidate_required_location?: string;
  salary?: string;
  publication_date: string;
}

let remotiveFetchedOnce = false;

async function fetchRemotiveJobsOnce(): Promise<NewsItem[]> {
  if (remotiveFetchedOnce) return [];
  remotiveFetchedOnce = true;

  try {
    const res = await fetch(
      'https://remotive.com/api/remote-jobs?category=software-dev&limit=10',
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { jobs?: RemotiveJob[] };
    const jobs = data.jobs ?? [];

    const items: NewsItem[] = [];
    for (const job of jobs.slice(0, 10)) {
      const location = job.candidate_required_location || 'Remote / Global';
      const jobType = job.job_type
        ? job.job_type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Full-time';
      const salary = job.salary?.trim() || 'Not disclosed';
      const postedDate = job.publication_date
        ? new Date(job.publication_date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Recently';

      const facts: CardFact[] = [
        { label: 'Job Type', value: `IT · ${jobType}` },
        { label: 'Location', value: location.slice(0, 32) },
        { label: 'Pay / Salary', value: salary.slice(0, 28) },
        { label: 'Posted / End', value: `${postedDate} · Rolling` },
      ];

      const content = `${job.company_name} is hiring for ${job.title} (${jobType}, ${location}). Compensation: ${salary}. Apply directly through the verified Remotive listing.`;

      const draft = draftSummaryClient({
        id: `remotive-${job.id}`,
        title: `${job.company_name} Hiring: ${job.title}`,
        content,
        url: job.url,
        sourceName: 'Remotive Jobs',
        categoryOverride: 'IT & Jobs',
        region: /india|worldwide|anywhere/i.test(location) ? 'India' : 'Global',
        facts,
        proofLabel: 'Remotive',
        proofUrl: job.url,
        publishedAt: job.publication_date,
        score: 160,
      });
      if (draft) items.push(draft);
    }
    return items;
  } catch {
    return [];
  }
}

interface GitHubRepo {
  id: number;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  pushed_at: string;
  owner?: { login?: string };
}

async function fetchGitHubTrendingRepos(
  page: number
): Promise<{ items: NewsItem[]; hasMore: boolean }> {
  try {
    const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const q = encodeURIComponent(`(ai OR llm OR agent OR mcp) pushed:>${cutoff}`);
    const res = await fetch(
      `https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=6&page=${page}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) return { items: [], hasMore: false };
    const data = (await res.json()) as {
      items?: GitHubRepo[];
      total_count?: number;
    };
    const repos = data.items ?? [];
    if (repos.length === 0) return { items: [], hasMore: false };

    const items: NewsItem[] = [];
    for (const repo of repos) {
      const desc =
        repo.description?.trim() ||
        'Active open-source AI and developer project on GitHub.';
      const lang = repo.language ? `Built in ${repo.language}. ` : '';
      const content = `${desc} ${lang}Momentum: ${repo.stargazers_count.toLocaleString()} stars and ${repo.forks_count.toLocaleString()} forks on GitHub.`;

      const draft = draftSummaryClient({
        id: `gh-${repo.id}`,
        title: `${repo.full_name}: ${clampWords(desc, 8)}`,
        content,
        url: repo.html_url,
        sourceName: 'GitHub',
        proofLabel: 'GitHub Repo',
        proofUrl: repo.html_url,
        author: repo.owner?.login,
        publishedAt: repo.pushed_at,
        score: Math.min(2000, Math.round(repo.stargazers_count / 20)),
      });
      if (draft) items.push(draft);
    }

    return {
      items,
      hasMore: page * 6 < Math.min(1000, data.total_count ?? 80),
    };
  } catch {
    return { items: [], hasMore: false };
  }
}

let feedPageCursor = 0;

function interleaveArrays<T>(arrays: T[][]): T[] {
  const result: T[] = [];
  const maxLen = Math.max(0, ...arrays.map((a) => a.length));
  for (let i = 0; i < maxLen; i++) {
    for (const arr of arrays) {
      if (i < arr.length) result.push(arr[i]);
    }
  }
  return result;
}

export async function fetchUnlimitedMultiSourceBatch(
  excludeIds: Set<string> = new Set(),
  excludeUrls: Set<string> = new Set(),
  reset = false
): Promise<{ items: NewsItem[]; hasMore: boolean }> {
  if (reset) {
    feedPageCursor = 0;
    remotiveFetchedOnce = false;
  }
  const algoliaPage = feedPageCursor;
  const oneBasedPage = feedPageCursor + 1;
  feedPageCursor += 1;

  const [algoliaRes, devToRes, githubRes, startupJobsRes, remotiveItems] =
    await Promise.all([
      fetchAlgoliaWebNews(algoliaPage),
      fetchDevToArticles(oneBasedPage),
      fetchGitHubTrendingRepos(oneBasedPage),
      fetchStartupJobs(algoliaPage),
      fetchRemotiveJobsOnce(),
    ]);

  const interleaved = interleaveArrays([
    algoliaRes.items,
    remotiveItems,
    devToRes.items,
    startupJobsRes.items,
    githubRes.items,
  ]);

  const seenIds = new Set(excludeIds);
  const seenUrls = new Set(excludeUrls);
  const fresh: NewsItem[] = [];

  for (const item of interleaved) {
    const cleanUrl = item.sourceUrl.replace(/\/$/, '').toLowerCase();
    if (seenIds.has(item.id) || seenUrls.has(cleanUrl)) continue;
    seenIds.add(item.id);
    seenUrls.add(cleanUrl);
    fresh.push(item);
  }

  return {
    items: fresh,
    hasMore:
      algoliaRes.hasMore ||
      devToRes.hasMore ||
      githubRes.hasMore ||
      startupJobsRes.hasMore,
  };
}
