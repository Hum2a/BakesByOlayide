/** Checkout order ids: ORD-<timestamp>-<random>. Shared with the Express API. */
export function isSafeOrderId(value: unknown): boolean {
  return /^ORD-[A-Za-z0-9-]+$/.test(String(value ?? "").trim());
}
