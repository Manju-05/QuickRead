import { describe, expect, it } from 'vitest';
import {
  buildIcsContent,
  escapeIcsText,
  nextDayIcsDate,
  toIcsDate,
} from '@/lib/calendar';

describe('calendar helpers', () => {
  it('formats YYYY-MM-DD and computes next-day exclusive end dates across boundaries', () => {
    expect(toIcsDate('2027-02-28')).toBe('20270228');
    expect(nextDayIcsDate('2027-02-28')).toBe('20270301'); // Non-leap year
    expect(nextDayIcsDate('2028-02-28')).toBe('20280229'); // Leap year
    expect(nextDayIcsDate('2026-12-31')).toBe('20270101'); // Year rollover
  });

  it('escapes RFC 5545 special characters cleanly', () => {
    expect(escapeIcsText('Exam, Hall; Gate\\A\nBring ID')).toBe(
      'Exam\\, Hall\\; Gate\\\\A\\nBring ID'
    );
  });

  it('builds a valid CRLF-delimited iCalendar payload with 2-day reminder alarm', () => {
    const ics = buildIcsContent(
      {
        label: 'PC Exam · Feb 28',
        title: 'AP Police Constable Preliminary Exam',
        date: '2027-02-28',
        description: 'Bring hall ticket, valid ID.',
        url: 'https://slprb.ap.gov.in/',
      },
      new Date('2026-12-31T06:00:00.000Z')
    );

    expect(ics).toContain('BEGIN:VCALENDAR\r\nVERSION:2.0');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270228');
    expect(ics).toContain('DTEND;VALUE=DATE:20270301');
    expect(ics).toContain('DTSTAMP:20261231T060000Z');
    expect(ics).toContain('SUMMARY:AP Police Constable Preliminary Exam');
    expect(ics).toContain('TRIGGER:-P2D');
    expect(ics).toContain('URL:https://slprb.ap.gov.in/');
    expect(ics).toContain('END:VCALENDAR');
  });
});
