// src/services/catalog/pricing.util.js
// Pure price-resolution helpers shared by catalog, cart and checkout services.
// No db access, no side effects — money is always integer paise.

const toIntPaise = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Unit price for a quantity, honoring bulk tiers.
 * The tier with the highest minQty that is still <= qty wins; the tier price
 * REPLACES the variant base price (it is not a delta). Below the first tier
 * (or when no tiers exist) the variant base pricePaise applies.
 *
 * @param {Object} variant - Variant-like object: { pricePaise, priceTiers?: [{ minQty, pricePaise }] }
 * @param {number} qty - Quantity ordered (defaults to 1)
 * @returns {number} Per-unit price in paise
 */
export const resolveUnitPrice = (variant, qty = 1) => {
  if (!variant) return 0;

  const basePaise = toIntPaise(variant.pricePaise);
  const tiers = Array.isArray(variant.priceTiers) ? variant.priceTiers : [];

  const applicable = tiers
    .filter((tier) => toIntPaise(tier?.minQty) <= qty)
    .sort((a, b) => toIntPaise(a.minQty) - toIntPaise(b.minQty));

  if (applicable.length === 0) return basePaise;

  return toIntPaise(applicable[applicable.length - 1].pricePaise);
};

/**
 * Lowest per-unit price a variant can ever sell for (base or any tier) —
 * used for "from ₹X" badges on listing screens.
 *
 * @param {Object} variant - Variant-like object: { pricePaise, priceTiers?: [{ minQty, pricePaise }] }
 * @returns {number} Lowest per-unit price in paise
 */
export const resolveLowestUnitPrice = (variant) => {
  if (!variant) return 0;

  const candidates = [toIntPaise(variant.pricePaise)];
  const tiers = Array.isArray(variant.priceTiers) ? variant.priceTiers : [];
  tiers.forEach((tier) => candidates.push(toIntPaise(tier?.pricePaise)));

  return Math.min(...candidates);
};

/**
 * Sum of per-unit surcharges for the selected options (integer paise).
 *
 * @param {Array<Object>} options - Option-like objects: [{ priceDeltaPaise }, …]
 * @returns {number} Total per-unit delta in paise
 */
export const sumOptionDeltas = (options) => {
  if (!Array.isArray(options)) return 0;

  return options.reduce((total, option) => total + toIntPaise(option?.priceDeltaPaise), 0);
};
