import { calendarDateInputValue, formatCalendarDate } from './utils/calendarDate';
import { cartLineId } from './utils/cartLine';

test('keeps a date-only pick-up value on the selected day', () => {
  expect(calendarDateInputValue('2026-12-06')).toBe('2026-12-06');
  const label = formatCalendarDate('2026-12-06', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  expect(label).toContain('6');
  expect(label).toContain('12');
  expect(label).toContain('2026');
});

test('keeps different customisations as separate basket lines', () => {
  const plain = cartLineId({
    id: 'cake-1',
    cakeId: 'cake-1',
    selectedSize: { size: '6 inch' },
    notes: '',
  });
  const noted = cartLineId({
    id: 'cake-1',
    cakeId: 'cake-1',
    selectedSize: { size: '6 inch' },
    notes: 'Happy birthday',
  });
  expect(plain).not.toBe(noted);
});
