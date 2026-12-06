import { productById } from "./catalogue";

export type Cart = Record<string, number>;
export type PackSelection = { productId: string; packs: number };

export const CART_STORAGE_KEY = "basketbuddy.cart.v1";
export const DELIVERY_FEE_PAISE = 3500;
export const FREE_DELIVERY_PAISE = 49900;

function stockQuantity(id: string, quantity: unknown): number {
  const product = productById.get(id);
  if (!product || typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0) return 0;
  return Math.min(product.stock, quantity);
}

export function readCart(raw: string | null): Cart {
  if (!raw) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const cart: Cart = {};
  for (const [id, stored] of Object.entries(value)) {
    const quantity = stockQuantity(id, stored);
    if (quantity > 0) cart[id] = quantity;
  }
  return cart;
}

export function setQuantity(cart: Cart, productId: string, quantity: number): Cart {
  if (!productById.has(productId) || !Number.isSafeInteger(quantity) || quantity < 0) return cart;
  const next = { ...cart };
  const capped = stockQuantity(productId, quantity);
  if (capped > 0) next[productId] = capped;
  else delete next[productId];
  return next;
}

export function addPacks(cart: Cart, items: readonly PackSelection[]): Cart {
  const next = { ...cart };
  for (const { productId, packs } of items) {
    const additional = stockQuantity(productId, packs);
    if (!additional) continue;
    const existing = stockQuantity(productId, next[productId]);
    next[productId] = stockQuantity(productId, existing + additional);
  }
  return next;
}

export function cartTotals(cart: Cart) {
  let itemCount = 0;
  let subtotalPaise = 0;
  for (const [id, raw] of Object.entries(cart)) {
    const product = productById.get(id);
    const quantity = stockQuantity(id, raw);
    if (!product || !quantity) continue;
    itemCount += quantity;
    subtotalPaise += quantity * product.pricePaise;
  }
  const deliveryPaise = subtotalPaise > 0 && subtotalPaise < FREE_DELIVERY_PAISE ? DELIVERY_FEE_PAISE : 0;
  return { itemCount, subtotalPaise, deliveryPaise, totalPaise: subtotalPaise + deliveryPaise };
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatMoney(paise: number): string {
  return currency.format(paise / 100);
}
