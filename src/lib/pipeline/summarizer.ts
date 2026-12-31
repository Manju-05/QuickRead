import { NewsBullet, NewsCategory, NewsItem } from '@/types/news';
import { RawStory } from './sources';

const CATEGORY_RULES: Array<{ pattern: RegExp; category: NewsCategory }> = [
  {
    pattern: /\b(agent|agentic|mcp|tool[- ]?use|browser[- ]?use|autonomous|workflow)\b/i,
    category: 'Agents',
  },
  {
    pattern: /\b(rust|zig|mojo|gleam|typescript|python|golang|go\s|compiler|language|wasm|syntax)\b/i,
    category: 'New Languages',
  },
  {
    pattern: /\b(llm|model|weights|deepseek|llama|gemini|claude|gpt|quantiz|inference|gpu|benchmark|multimodal)\b/i,
    category: 'AI Models',
  },
  {
    pattern: /\b(cli|terminal|sqlite|vite|next\.?js|docker|editor|neovim|ide|sdk|git|postgres)\b/i,
    category: 'Dev Tools',
  },
];

function inferCategory(text: string): NewsCategory {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return 'Trending on X/HN';
}

function clampWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ').replace(/[.,;:!?]+$/, '')}…`;
}

function estimateReadTimeSec(bullets: NewsBullet[], headline: string): number {
  const wordCount =
    headline.split(/\s+/).length +
    bullets.reduce((acc, b) => acc + b.text.split(/\s+/).length, 0);
  // ~240 WPM skimming pace, clamped between 12s and 30s
  return Math.max(12, Math.min(30, Math.round((wordCount / 240) * 60)));
}

function heuristicSummarize(raw: RawStory): NewsItem {
  const category = inferCategory(`${raw.title} ${raw.content}`);
  const headline = clampWords(raw.title, 12);

  const sentences = raw.content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);

  const whatHappened = clampWords(
    sentences[0] || `${raw.sourceName} surfaced "${headline}" as a top developer discussion.`,
    18
  );
  const whyItMatters = clampWords(
    sentences[1] ||
      `Signals growing developer momentum around ${category.toLowerCase()} workflows and tooling.`,
    18
  );
  const keyTakeaway = clampWords(
    sentences[2] ||
      'Open the source link if you want benchmarks, code, or release notes.',
    16
  );

  const bullets: [NewsBullet, NewsBullet, NewsBullet] = [
    { label: 'What happened', text: whatHappened },
    { label: 'Why it matters', text: whyItMatters },
    { label: 'Key takeaway', text: keyTakeaway },
  ];

  return {
    id: raw.id,
    headline,
    category,
    bullets,
    readTimeSec: estimateReadTimeSec(bullets, headline),
    sourceName: raw.sourceName,
    sourceUrl: raw.url,
    publishedAt: raw.publishedAt,
    score: raw.score,
    isTrending: raw.score >= 250,
  };
}

interface LlmSummaryPayload {
  headline: string;
  category: NewsCategory;
  whatHappened: string;
  whyItMatters: string;
  keyTakeaway: string;
}

const VALID_CATEGORIES = new Set<NewsCategory>([
  'AI Models',
  'Agents',
  'New Languages',
  'Dev Tools',
  'Trending on X/HN',
]);

function buildPrompt(raw: RawStory): string {
  return `Summarize this tech/AI story into ultra-concise JSON for a 15-second anti-doomscroll reader.
Rules:
- headline: catchy, factual, MAX 12 words.
- category: one of "AI Models" | "Agents" | "New Languages" | "Dev Tools" | "Trending on X/HN".
- whatHappened, whyItMatters, keyTakeaway: 1 crisp sentence each, TOTAL <= 55 words across all three.
- Return ONLY valid JSON with keys: headline, category, whatHappened, whyItMatters, keyTakeaway.

Title: ${raw.title}
Source: ${raw.sourceName}
Content: ${raw.content.slice(0, 1200)}`;
}

async function callOpenAI(raw: RawStory, apiKey: string): Promise<LlmSummaryPayload | null> {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: buildPrompt(raw) }],
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  return content ? (JSON.parse(content) as LlmSummaryPayload) : null;
}

async function callGemini(raw: RawStory, apiKey: string): Promise<LlmSummaryPayload | null> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(raw) }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
      signal: AbortSignal.timeout(6000),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? (JSON.parse(text) as LlmSummaryPayload) : null;
}

export function isLlmConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
}

/**
 * Summarize a raw article using OpenAI or Gemini if configured,
 * otherwise cleanly fall back to deterministic heuristic summarization.
 */
export async function summarizeArticle(raw: RawStory): Promise<NewsItem> {
  try {
    let parsed: LlmSummaryPayload | null = null;
    if (process.env.GEMINI_API_KEY) {
      parsed = await callGemini(raw, process.env.GEMINI_API_KEY);
    } else if (process.env.OPENAI_API_KEY) {
      parsed = await callOpenAI(raw, process.env.OPENAI_API_KEY);
    }

    if (!parsed || !parsed.headline || !parsed.whatHappened) {
      return heuristicSummarize(raw);
    }

    const headline = clampWords(parsed.headline, 12);
    const category = VALID_CATEGORIES.has(parsed.category)
      ? parsed.category
      : inferCategory(raw.title);

    const bullets: [NewsBullet, NewsBullet, NewsBullet] = [
      { label: 'What happened', text: clampWords(parsed.whatHappened, 20) },
      { label: 'Why it matters', text: clampWords(parsed.whyItMatters, 20) },
      { label: 'Key takeaway', text: clampWords(parsed.keyTakeaway, 18) },
    ];

    return {
      id: raw.id,
      headline,
      category,
      bullets,
      readTimeSec: estimateReadTimeSec(bullets, headline),
      sourceName: raw.sourceName,
      sourceUrl: raw.url,
      publishedAt: raw.publishedAt,
      score: raw.score,
      isTrending: raw.score >= 250,
    };
  } catch {
    return heuristicSummarize(raw);
  }
}
