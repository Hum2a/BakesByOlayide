import { cartLineId } from './cartLine';

describe('cartLineId', () => {
  const base = {
    id: 'cake-1',
    cakeId: 'cake-1',
    selectedSize: { size: '6 inch' },
    selectedShape: { name: 'Round' },
    selectedFinish: { name: 'Buttercream' },
    notes: '',
  };

  it('uses the product-specific id before the generic id', () => {
    expect(cartLineId({ id: 'ignored', cupcakeId: 'cup-9' }).startsWith('cup-9::')).toBe(true);
    expect(cartLineId({ id: 'ignored', cookieId: 'cookie-2' }).startsWith('cookie-2::')).toBe(true);
    expect(cartLineId({ id: 'ignored', brownieId: 'br-1' }).startsWith('br-1::')).toBe(true);
    expect(cartLineId({ id: 'ignored', bentoId: 'be-1' }).startsWith('be-1::')).toBe(true);
    expect(cartLineId({ id: 'fallback' }).startsWith('fallback::')).toBe(true);
  });

  it('separates lines that differ by size, shape, finish, flavour, topper, occasion, decoration, addons, or notes', () => {
    const plain = cartLineId(base);
    expect(cartLineId({ ...base, selectedSize: { size: '8 inch' } })).not.toBe(plain);
    expect(cartLineId({ ...base, selectedShape: { name: 'Heart' } })).not.toBe(plain);
    expect(cartLineId({ ...base, selectedFinish: { name: 'Fondant' } })).not.toBe(plain);
    expect(cartLineId({ ...base, selectedFlavour: { name: 'Chocolate' } })).not.toBe(plain);
    expect(cartLineId({ ...base, selectedFlavour: 'Vanilla' })).not.toBe(plain);
    expect(cartLineId({ ...base, topper: 'Gold' })).not.toBe(plain);
    expect(cartLineId({ ...base, occasion: 'Wedding' })).not.toBe(plain);
    expect(cartLineId({ ...base, decorationStyle: 'Drip' })).not.toBe(plain);
    expect(cartLineId({ ...base, addons: ['Candles'] })).not.toBe(plain);
    expect(cartLineId({ ...base, addon: 'Sprinkles' })).not.toBe(plain);
    expect(cartLineId({ ...base, notes: 'Happy birthday' })).not.toBe(plain);
  });

  it('treats the same customisation as one line, including addon order and note whitespace', () => {
    const left = cartLineId({ ...base, addons: ['B', 'A'], notes: '  hello  ' });
    const right = cartLineId({ ...base, addons: [{ name: 'A' }, { name: 'B' }], notes: 'hello' });
    expect(left).toBe(right);
  });

  it('accepts string and number option values', () => {
    expect(cartLineId({ id: 'x', selectedSize: '6', selectedFlavour: 2 })).toContain('::6::');
  });
});
