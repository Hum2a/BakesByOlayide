import { calendarDateInputValue, formatCalendarDate, parseCalendarDate } from './calendarDate';

describe('parseCalendarDate', () => {
  it('returns null for empty values', () => {
    expect(parseCalendarDate(null)).toBeNull();
    expect(parseCalendarDate(undefined)).toBeNull();
    expect(parseCalendarDate('')).toBeNull();
  });

  it('parses a date-only string as a local calendar day', () => {
    const parsed = parseCalendarDate('2026-12-06');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(6);
  });

  it('ignores a time suffix and keeps the calendar day', () => {
    const parsed = parseCalendarDate('2026-01-02T23:30:00.000Z');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(0);
    expect(parsed.getDate()).toBe(2);
  });

  it('parses other date strings and rejects junk', () => {
    expect(parseCalendarDate('6 Dec 2026')).toBeInstanceOf(Date);
    expect(parseCalendarDate('not-a-date')).toBeNull();
  });
});

describe('formatCalendarDate', () => {
  it('formats a date-only value in en-GB without shifting the day', () => {
    const label = formatCalendarDate('2026-12-06', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    expect(label).toContain('6');
    expect(label).toContain('12');
    expect(label).toContain('2026');
  });

  it('returns an empty string for null and the raw value when it cannot be parsed', () => {
    expect(formatCalendarDate(null)).toBe('');
    expect(formatCalendarDate('soon')).toBe('soon');
  });
});

describe('calendarDateInputValue', () => {
  it('keeps the first YYYY-MM-DD and stringifies everything else', () => {
    expect(calendarDateInputValue(' 2026-12-06 ')).toBe('2026-12-06');
    expect(calendarDateInputValue('2026-12-06T00:00:00Z')).toBe('2026-12-06');
    expect(calendarDateInputValue('')).toBe('');
    expect(calendarDateInputValue(null)).toBe('');
    expect(calendarDateInputValue('tomorrow')).toBe('tomorrow');
  });
});
