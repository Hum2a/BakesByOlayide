import { canWriteReviewForOrder, formatOrderTimestamp, getCustomerOrderStatusPresentation } from './customerOrderUi';

describe('formatOrderTimestamp', () => {
  it('returns placeholders for empty and invalid values', () => {
    expect(formatOrderTimestamp(null)).toEqual({ date: '—', time: '' });
    expect(formatOrderTimestamp(undefined)).toEqual({ date: '—', time: '' });
    expect(formatOrderTimestamp('nope')).toEqual({ date: '—', time: '' });
    expect(formatOrderTimestamp({})).toEqual({ date: '—', time: '' });
  });

  it('formats Firestore timestamps, Dates, numbers, and strings', () => {
    const date = new Date(2026, 5, 15, 14, 5);
    const expected = formatOrderTimestamp(date);
    expect(expected.date).toContain('2026');
    expect(expected.time).toMatch(/\d{2}:\d{2}/);
    expect(formatOrderTimestamp({ toDate: () => date })).toEqual(expected);
    expect(formatOrderTimestamp(date.getTime())).toEqual(expected);
    expect(formatOrderTimestamp(date.toISOString()).date).toContain('2026');
  });
});

describe('getCustomerOrderStatusPresentation', () => {
  it.each([
    ['pending', 'Awaiting approval', 'account-order-status--pending'],
    ['unpaid', 'Awaiting approval', 'account-order-status--pending'],
    ['incomplete', 'Awaiting approval', 'account-order-status--pending'],
    ['confirmed', 'Confirmed', 'account-order-status--confirmed'],
    ['paid', 'Confirmed', 'account-order-status--confirmed'],
    ['ready', 'Ready for pickup', 'account-order-status--ready'],
    ['completed', 'Completed', 'account-order-status--completed'],
    ['cancelled', 'Cancelled', 'account-order-status--cancelled'],
    ['baking', 'Processing', 'account-order-status--pending'],
    [undefined, 'Awaiting approval', 'account-order-status--pending'],
  ])('maps %s', (status, label, className) => {
    const presentation = getCustomerOrderStatusPresentation(status);
    expect(presentation.label).toBe(label);
    expect(presentation.className).toBe(className);
    expect(presentation.icon).toBeTruthy();
  });
});

describe('canWriteReviewForOrder', () => {
  it('allows reviews only after the order is accepted', () => {
    expect(canWriteReviewForOrder('confirmed')).toBe(true);
    expect(canWriteReviewForOrder('PAID')).toBe(true);
    expect(canWriteReviewForOrder('ready')).toBe(true);
    expect(canWriteReviewForOrder('completed')).toBe(true);
    expect(canWriteReviewForOrder('pending')).toBe(false);
    expect(canWriteReviewForOrder('cancelled')).toBe(false);
    expect(canWriteReviewForOrder('')).toBe(false);
  });
});
