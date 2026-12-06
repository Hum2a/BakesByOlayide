/** Order ids created by checkout: ORD-<timestamp>-<random>. */
const ORDER_ID_RE = /^ORD-[A-Za-z0-9-]+$/;

function isSafeOrderId(value) {
  return ORDER_ID_RE.test(String(value || '').trim());
}

module.exports = { ORDER_ID_RE, isSafeOrderId };
