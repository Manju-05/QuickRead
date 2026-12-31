import { describe, expect, it } from 'vitest';
import { draftSummaryClient } from '@/lib/pipeline/client';

describe('draftSummaryClient', () => {
  it('drops unsafe non-http(s) URLs', () => {
    expect(
      draftSummaryClient({
        title: 'Malicious Link',
        url: 'javascript:alert(1)',
      })
    ).toBeNull();
  });

  it('infers Govt Jobs category and domain-native labels with clean HTTPS URL', () => {
    const card = draftSummaryClient({
      title: 'APPSC Group-2 Recruitment Notification Released',
      content: 'Official notification published on the commission portal.',
      url: 'http://psc.ap.gov.in/?utm_source=social&fbclid=123',
    });

    expect(card).not.toBeNull();
    expect(card?.category).toBe('Govt Jobs');
    expect(card?.sourceUrl).toBe('https://psc.ap.gov.in/');
    expect(card?.sourceType).toBe('Official Portal');
    expect(card?.bullets.map((b) => b.label)).toEqual([
      'Sector & Board',
      'Qualification',
      'Dates & Official Updates',
    ]);
  });

  it('infers Hackathons, Internships, and New Languages accurately', () => {
    const hack = draftSummaryClient({
      title: 'National AI Hackathon 2027 Open for Students',
      url: 'https://unstop.com/hackathons/test',
    });
    const intern = draftSummaryClient({
      title: 'Summer Software Engineering Internship Applications Open',
      url: 'https://internshala.com/internships/test',
    });
    const lang = draftSummaryClient({
      title: 'Rattle Compiler Adds Faster Proof Checking',
      url: 'https://rattle.org/',
    });

    expect(hack?.category).toBe('Hackathons');
    expect(intern?.category).toBe('Internships');
    expect(lang?.category).toBe('New Languages');
    expect(lang?.readTimeSec).toBeGreaterThanOrEqual(12);
    expect(lang?.readTimeSec).toBeLessThanOrEqual(30);
  });
});
