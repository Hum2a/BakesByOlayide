function linePart(value) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return value.size || value.name || value.flavour || '';
}

/** Same product with different size, finish, toppers, or notes stays a separate line. */
export function cartLineId(item) {
  const productId = item.cupcakeId || item.cookieId || item.brownieId || item.bentoId || item.cakeId || item.id;
  const addons = Array.isArray(item.addons)
    ? item.addons.map((addon) => (typeof addon === 'string' ? addon : addon?.name || '')).sort().join('|')
    : item.addon || '';
  return [
    productId || '',
    linePart(item.selectedSize),
    linePart(item.selectedShape),
    linePart(item.selectedFinish),
    linePart(item.selectedFlavour),
    item.topper || '',
    item.occasion || '',
    item.decorationStyle || '',
    addons,
    (item.notes || '').trim(),
  ].join('::');
}
