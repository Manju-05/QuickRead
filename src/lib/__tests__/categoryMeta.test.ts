import { describe, expect, it } from 'vitest';
import {
  getCategoryBulletLabels,
  getCategoryLayoutVariant,
} from '@/lib/categoryMeta';
import { NewsCategory } from '@/types/news';

const ALL_CATEGORIES: NewsCategory[] = [
  'Govt Jobs',
  'IT & Jobs',
  'Hackathons',
  'Internships',
  'AI Models',
  'Agents',
  'New Languages',
  'Dev Tools',
  'Trending on X/HN',
];

describe('categoryMeta', () => {
  it('assigns distinct card layout variants per domain', () => {
    expect(getCategoryLayoutVariant('Govt Jobs')).toBe('job');
    expect(getCategoryLayoutVariant('IT & Jobs')).toBe('job');
    expect(getCategoryLayoutVariant('Hackathons')).toBe('opportunity');
    expect(getCategoryLayoutVariant('Internships')).toBe('opportunity');
    expect(getCategoryLayoutVariant('AI Models')).toBe('editorial');
    expect(getCategoryLayoutVariant('New Languages')).toBe('editorial');
  });

  it('never repeats the generic What happened/Why it matters/Key takeaway trio', () => {
    const seenTriplets = new Set<string>();
    for (const cat of ALL_CATEGORIES) {
      const labels = getCategoryBulletLabels(cat);
      expect(labels).toHaveLength(3);
      expect(labels.join('|')).not.toBe(
        'What happened|Why it matters|Key takeaway'
      );
      seenTriplets.add(labels.join('|'));
    }
    expect(seenTriplets.size).toBe(ALL_CATEGORIES.length);
  });
});
