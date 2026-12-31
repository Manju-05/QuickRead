import { SourceType } from '@/types/news';

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
]);

/**
 * Validates and cleans a publisher URL so "Read more" always uses a clean,
 * standard, HTTPS-secured URL with tracking parameters stripped.
 */
export function sanitizeHttpsUrl(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (parsed.protocol === 'http:') {
      parsed.protocol = 'https:';
    }
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (
        TRACKING_PARAMS.has(key.toLowerCase()) ||
        key.toLowerCase().startsWith('utm_')
      ) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return 'web';
  }
}

interface SourceClassification {
  sourceName: string;
  sourceDomain: string;
  sourceType: SourceType;
}

const KNOWN_SOURCES: Array<{
  match: (host: string) => boolean;
  name: string;
  type: SourceType;
}> = [
  // Official Government Recruitment Portals (India & State Boards)
  { match: (h) => h === 'slprb.ap.gov.in', name: 'APSLPRB Official', type: 'Official Portal' },
  { match: (h) => h === 'psc.ap.gov.in', name: 'APPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'aphc.gov.in' || h.endsWith('.aphc.gov.in'), name: 'AP High Court', type: 'Official Portal' },
  { match: (h) => h === 'tgpsc.gov.in' || h.endsWith('.tgpsc.gov.in'), name: 'TGPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'tgprb.in' || h.endsWith('.tgprb.in'), name: 'TGPRB Official', type: 'Official Portal' },
  { match: (h) => h === 'tshc.gov.in' || h.endsWith('.tshc.gov.in'), name: 'TS High Court', type: 'Official Portal' },
  { match: (h) => h === 'kpsc.karnataka.gov.in', name: 'KPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'ksp-recruitment.in' || h.endsWith('.ksp-recruitment.in'), name: 'KSP Recruitment', type: 'Official Portal' },
  { match: (h) => h === 'tnpsc.gov.in' || h.endsWith('.tnpsc.gov.in'), name: 'TNPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'mpsc.org.in' || h.endsWith('.mpsc.org.in'), name: 'MPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'ssc.gov.in' || h === 'ssc.nic.in', name: 'SSC Official', type: 'Official Portal' },
  { match: (h) => h === 'sih.gov.in', name: 'Smart India Hackathon', type: 'Official Portal' },
  { match: (h) => h === 'indianrailways.gov.in' || h.endsWith('.rrbcdg.gov.in'), name: 'Railways (RRB)', type: 'Official Portal' },
  { match: (h) => h === 'upsc.gov.in', name: 'UPSC Official', type: 'Official Portal' },
  { match: (h) => h === 'ibps.in' || h.endsWith('.ibps.in'), name: 'IBPS Official', type: 'Official Portal' },
  { match: (h) => h.endsWith('.gov.in') || h.endsWith('.nic.in'), name: 'Govt of India / State', type: 'Official Portal' },

  // Hackathons, Internships & Job Boards
  { match: (h) => h === 'unstop.com' || h.endsWith('.unstop.com'), name: 'Unstop', type: 'Job Board' },
  { match: (h) => h === 'devpost.com' || h.endsWith('.devpost.com'), name: 'Devpost', type: 'Job Board' },
  { match: (h) => h === 'remotive.com' || h.endsWith('.remotive.com'), name: 'Remotive Jobs', type: 'Job Board' },
  { match: (h) => h === 'internshala.com' || h.endsWith('.internshala.com'), name: 'Internshala', type: 'Job Board' },
  { match: (h) => h === 'ycombinator.com' || h === 'workatastartup.com', name: 'YC Startup Jobs', type: 'Job Board' },
  { match: (h) => h === 'careers.google.com', name: 'Google Careers', type: 'Official Site' },
  { match: (h) => h === 'careers.microsoft.com', name: 'Microsoft Careers', type: 'Official Site' },

  // Official Labs & Big Tech Newsrooms
  { match: (h) => h === 'openai.com' || h.endsWith('.openai.com'), name: 'OpenAI Official', type: 'Official Site' },
  { match: (h) => h === 'anthropic.com' || h.endsWith('.anthropic.com'), name: 'Anthropic Official', type: 'Official Site' },
  { match: (h) => h === 'rattle.org' || h.endsWith('.rattle.org'), name: 'Rattle Official', type: 'Official Site' },
  { match: (h) => h === 'blood-lang.org' || h.endsWith('.blood-lang.org'), name: 'Blood Official', type: 'Official Site' },
  { match: (h) => h === 'ai.meta.com' || h === 'about.fb.com' || h === 'engineering.fb.com' || h.endsWith('.meta.com'), name: 'Meta News / AI', type: 'Official Site' },
  { match: (h) => h === 'blog.google' || h === 'ai.google.dev' || h === 'deepmind.google' || h.endsWith('.googleblog.com'), name: 'Google AI Official', type: 'Official Site' },
  { match: (h) => h.endsWith('microsoft.com'), name: 'Microsoft Official', type: 'Official Site' },
  { match: (h) => h.endsWith('nvidia.com'), name: 'NVIDIA Official', type: 'Official Site' },
  { match: (h) => h.endsWith('apple.com'), name: 'Apple Official', type: 'Official Site' },
  { match: (h) => h === 'aws.amazon.com' || h.endsWith('.aws.amazon.com'), name: 'AWS Official', type: 'Official Site' },
  { match: (h) => h === 'huggingface.co' || h.endsWith('.huggingface.co'), name: 'Hugging Face', type: 'Official Site' },
  { match: (h) => h === 'modelcontextprotocol.io', name: 'MCP Official', type: 'Official Site' },
  { match: (h) => h === 'ghostty.org', name: 'Ghostty Official', type: 'Official Site' },
  { match: (h) => h === 'ziglang.org', name: 'Zig Official', type: 'Official Site' },
  { match: (h) => h === 'rust-lang.org' || h.endsWith('.rust-lang.org'), name: 'Rust Official', type: 'Official Site' },
  { match: (h) => h === 'typescriptlang.org', name: 'TypeScript Official', type: 'Official Site' },

  // Major Tech Magazines & News Outlets
  { match: (h) => h.endsWith('techcrunch.com'), name: 'TechCrunch', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('theverge.com'), name: 'The Verge', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('arstechnica.com'), name: 'Ars Technica', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('wired.com'), name: 'Wired', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('technologyreview.com'), name: 'MIT Tech Review', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('venturebeat.com'), name: 'VentureBeat', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('reuters.com'), name: 'Reuters', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('bloomberg.com'), name: 'Bloomberg', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('ft.com'), name: 'Financial Times', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('theinformation.com'), name: 'The Information', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('forbes.com'), name: 'Forbes', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('zdnet.com'), name: 'ZDNet', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('infoq.com'), name: 'InfoQ', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('spectrum.ieee.org'), name: 'IEEE Spectrum', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('theregister.com'), name: 'The Register', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('tomshardware.com'), name: "Tom's Hardware", type: 'Tech Magazine' },
  { match: (h) => h.endsWith('cnbc.com'), name: 'CNBC Tech', type: 'Tech Magazine' },
  { match: (h) => h.endsWith('thenewstack.io'), name: 'The New Stack', type: 'Tech Magazine' },

  // Research & Academic Papers
  { match: (h) => h === 'arxiv.org' || h.endsWith('.arxiv.org'), name: 'arXiv Research', type: 'Research Paper' },
  { match: (h) => h.endsWith('nature.com'), name: 'Nature', type: 'Research Paper' },
  { match: (h) => h.endsWith('openreview.net'), name: 'OpenReview', type: 'Research Paper' },
  { match: (h) => h.endsWith('acm.org'), name: 'ACM Digital Library', type: 'Research Paper' },

  // Open Source Platforms
  { match: (h) => h === 'github.blog', name: 'GitHub Blog', type: 'Official Site' },
  { match: (h) => h === 'github.com', name: 'GitHub', type: 'Open Source' },
  { match: (h) => h === 'gitlab.com', name: 'GitLab', type: 'Open Source' },

  // Social Platforms
  { match: (h) => h === 'x.com' || h === 'twitter.com', name: 'X (Twitter)', type: 'X / Social' },
  { match: (h) => h === 'bsky.app', name: 'Bluesky', type: 'X / Social' },
  { match: (h) => h === 'threads.net', name: 'Threads', type: 'X / Social' },
  { match: (h) => h === 'linkedin.com' || h.endsWith('.linkedin.com'), name: 'LinkedIn', type: 'LinkedIn' },

  // Developer Publications & Communities
  { match: (h) => h === 'dev.to', name: 'DEV Community', type: 'Dev Publication' },
  { match: (h) => h.endsWith('medium.com'), name: 'Medium', type: 'Dev Publication' },
  { match: (h) => h.endsWith('substack.com'), name: 'Substack', type: 'Dev Publication' },
  { match: (h) => h === 'news.ycombinator.com', name: 'Hacker News', type: 'Community' },
  { match: (h) => h.endsWith('reddit.com'), name: 'Reddit', type: 'Community' },
  { match: (h) => h === 'lobste.rs', name: 'Lobste.rs', type: 'Community' },
];

export function classifySource(url: string, fallbackName?: string): SourceClassification {
  const domain = extractDomain(url);
  for (const entry of KNOWN_SOURCES) {
    if (entry.match(domain)) {
      return {
        sourceName: entry.name,
        sourceDomain: domain,
        sourceType: entry.type,
      };
    }
  }
  return {
    sourceName: fallbackName && fallbackName !== 'Hacker News' ? fallbackName : domain,
    sourceDomain: domain,
    sourceType: 'Web Article',
  };
}

export function getSourceTypeBadgeStyle(type: SourceType): string {
  switch (type) {
    case 'Official Portal':
      return 'bg-amber-500/15 text-amber-800 border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30';
    case 'Official Site':
      return 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25';
    case 'Job Board':
      return 'bg-teal-500/12 text-teal-700 border-teal-500/25 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/25';
    case 'Tech Magazine':
      return 'bg-blue-500/12 text-blue-700 border-blue-500/25 dark:bg-blue-500/15 dark:text-sky-300 dark:border-sky-400/25';
    case 'Research Paper':
      return 'bg-violet-500/12 text-violet-700 border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/25';
    case 'Open Source':
      return 'bg-slate-500/12 text-slate-700 border-slate-500/25 dark:bg-zinc-500/20 dark:text-zinc-200 dark:border-white/15';
    case 'X / Social':
      return 'bg-zinc-900/10 text-zinc-800 border-zinc-400/40 dark:bg-white/10 dark:text-white dark:border-white/25';
    case 'LinkedIn':
      return 'bg-sky-500/15 text-sky-800 border-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/30';
    case 'Dev Publication':
      return 'bg-orange-500/12 text-orange-800 border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/25';
    default:
      return 'bg-slate-500/10 text-slate-600 border-slate-300/60 dark:bg-white/[0.06] dark:text-zinc-300 dark:border-white/10';
  }
}
