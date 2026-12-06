const { isSafeOrderId } = require('./orderEnquiryId');

describe('isSafeOrderId', () => {
  it('accepts checkout order ids', () => {
    expect(isSafeOrderId('ORD-1733480000000-k3f')).toBe(true);
    expect(isSafeOrderId('  ORD-1-abc  ')).toBe(true);
    expect(isSafeOrderId('ORD-ABC-123')).toBe(true);
  });

  it('rejects ids that could point at another document', () => {
    expect(isSafeOrderId('')).toBe(false);
    expect(isSafeOrderId(null)).toBe(false);
    expect(isSafeOrderId(undefined)).toBe(false);
    expect(isSafeOrderId('orders/someone-else')).toBe(false);
    expect(isSafeOrderId('../orders/x')).toBe(false);
    expect(isSafeOrderId('ORD-has space')).toBe(false);
    expect(isSafeOrderId('ORD-')).toBe(false);
    expect(isSafeOrderId('ord-1')).toBe(false);
    expect(isSafeOrderId('ORD-1/../../users')).toBe(false);
    expect(isSafeOrderId('ORD-1.2')).toBe(false);
  });
});
