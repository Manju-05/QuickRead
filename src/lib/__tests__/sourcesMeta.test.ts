import { describe, expect, it } from 'vitest';
import {
  classifySource,
  extractDomain,
  getSourceTypeBadgeStyle,
  sanitizeHttpsUrl,
} from '@/lib/sourcesMeta';

describe('sanitizeHttpsUrl', () => {
  it('upgrades http URLs to https and strips tracking params', () => {
    const cleaned = sanitizeHttpsUrl(
      'http://techcrunch.com/2026/ai-launch/?utm_source=x&fbclid=abc&ref=hn&keep=1'
    );
    expect(cleaned).toBe('https://techcrunch.com/2026/ai-launch/?keep=1');
  });

  it('rejects javascript:, data:, empty, and malformed URLs', () => {
    expect(sanitizeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeHttpsUrl('data:text/html,hi')).toBeNull();
    expect(sanitizeHttpsUrl('')).toBeNull();
    expect(sanitizeHttpsUrl('not a url')).toBeNull();
  });
});

describe('extractDomain', () => {
  it('strips www prefix and lowercases hostname', () => {
    expect(extractDomain('https://WWW.TheVerge.com/tech/123')).toBe('theverge.com');
  });
});

describe('classifySource', () => {
  it.each([
    ['https://slprb.ap.gov.in/', 'APSLPRB Official', 'Official Portal'],
    ['https://psc.ap.gov.in/', 'APPSC Official', 'Official Portal'],
    ['https://aphc.gov.in/', 'AP High Court', 'Official Portal'],
    ['https://www.tgprb.in/', 'TGPRB Official', 'Official Portal'],
    ['https://www.tgpsc.gov.in/', 'TGPSC Official', 'Official Portal'],
    ['https://tshc.gov.in/', 'TS High Court', 'Official Portal'],
    ['https://kpsc.karnataka.gov.in/', 'KPSC Official', 'Official Portal'],
    ['https://www.tnpsc.gov.in/', 'TNPSC Official', 'Official Portal'],
    ['https://mpsc.org.in/', 'MPSC Official', 'Official Portal'],
    ['https://ssc.gov.in/', 'SSC Official', 'Official Portal'],
    ['https://upsc.gov.in/', 'UPSC Official', 'Official Portal'],
    ['https://www.ibps.in/', 'IBPS Official', 'Official Portal'],
    ['https://ai.meta.com/blog/test', 'Meta News / AI', 'Official Site'],
    ['https://openai.com/news/test', 'OpenAI Official', 'Official Site'],
    ['https://techcrunch.com/test', 'TechCrunch', 'Tech Magazine'],
    ['https://arxiv.org/abs/2612.00001', 'arXiv Research', 'Research Paper'],
    ['https://github.com/anthropics/rattle', 'GitHub', 'Open Source'],
    ['https://x.com/user/status/1', 'X (Twitter)', 'X / Social'],
    ['https://www.linkedin.com/posts/abc', 'LinkedIn', 'LinkedIn'],
    ['https://dev.to/user/post', 'DEV Community', 'Dev Publication'],
    ['https://remotive.com/remote-jobs/test', 'Remotive Jobs', 'Job Board'],
  ])('classifies %s as %s (%s)', (url, expectedName, expectedType) => {
    const res = classifySource(url);
    expect(res.sourceName).toBe(expectedName);
    expect(res.sourceType).toBe(expectedType);
  });

  it('returns non-empty badge classes for all source types', () => {
    expect(getSourceTypeBadgeStyle('Official Portal')).toContain('amber');
    expect(getSourceTypeBadgeStyle('Official Site')).toContain('emerald');
    expect(getSourceTypeBadgeStyle('Job Board')).toContain('teal');
  });
});
