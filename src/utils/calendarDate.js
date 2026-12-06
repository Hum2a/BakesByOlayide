/** Parse a calendar date without shifting YYYY-MM-DD across timezones. */
export function parseCalendarDate(value) {
  if (value == null || value === '') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatCalendarDate(value, options) {
  const parsed = parseCalendarDate(value);
  if (!parsed) return value == null ? '' : String(value);
  return parsed.toLocaleDateString('en-GB', options);
}

/** Keep an `<input type="date">` value as YYYY-MM-DD. */
export function calendarDateInputValue(value) {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value || '').trim());
  return match ? match[1] : String(value || '');
}
