export function getCartQuantityLimit(stock) {
  if (!Number.isFinite(stock)) return 0;
  return Math.min(100, Math.max(0, Math.floor(stock)));
}
