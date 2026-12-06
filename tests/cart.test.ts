import assert from "node:assert/strict";
import test from "node:test";
import { products, productById } from "../lib/catalogue";
import { addPacks, cartTotals, DELIVERY_FEE_PAISE, formatMoney, FREE_DELIVERY_PAISE, readCart, setQuantity } from "../lib/cart";

test("product IDs are unique, stock and catalogue prices are nonnegative integers", () => {
  assert.equal(products.length, productById.size);
  for (const product of products) {
    assert.match(product.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(Number.isSafeInteger(product.pricePaise) && product.pricePaise > 0);
    assert.ok(Number.isSafeInteger(product.stock) && product.stock >= 0);
  }
});

test("invalid storage is ignored and valid items survive a mixed cart", () => {
  for (const invalid of [null, "{x", "null", "[2,3]", "6", '"tomatoes"']) assert.deepEqual(readCart(invalid), {});
  const recovered = readCart('{"unknown":1,"__proto__":5,"constructor":2,"paneer":-1,"carrots":1.5,"milk":"2","butter":0,"bananas":3,"tomatoes":200}');
  assert.deepEqual(recovered, { bananas: 3, tomatoes: productById.get("tomatoes")!.stock });
  assert.deepEqual(readCart(JSON.stringify(recovered)), recovered);
});

test("changing quantities and adding selections respects stock without mutating the starting basket", () => {
  const initial = { paneer: 1, bananas: 2 };
  const next = addPacks(initial, [
    { productId: "paneer", packs: 2 }, { productId: "paneer", packs: 2 },
    { productId: "missing", packs: 1 }, { productId: "bananas", packs: 1000 },
    { productId: "butter", packs: 1.5 }, { productId: "milk", packs: -1 },
  ]);
  assert.deepEqual(next, { paneer: 5, bananas: productById.get("bananas")!.stock });
  assert.deepEqual(initial, { paneer: 1, bananas: 2 });
  assert.deepEqual(setQuantity(initial, "paneer", 0), { bananas: 2 });
  assert.deepEqual(setQuantity({}, "paneer", 1000), { paneer: productById.get("paneer")!.stock });
  for (const invalid of [Infinity, NaN, 1.9, -3]) assert.deepEqual(setQuantity(initial, "paneer", invalid), initial);
  assert.deepEqual(setQuantity(initial, "constructor", 2), initial);
});

test("cart totals use integer catalogue prices and the stated delivery threshold", () => {
  assert.deepEqual(cartTotals({}), { itemCount: 0, subtotalPaise: 0, deliveryPaise: 0, totalPaise: 0 });
  const total = cartTotals({ tomatoes: 1, paneer: 2 });
  assert.deepEqual(total, { itemCount: 3, subtotalPaise: 21800, deliveryPaise: DELIVERY_FEE_PAISE, totalPaise: 25300 });
  // Each case lands exactly one rupee below, on, or above the free delivery boundary.
  const atThreshold = { "basmati-rice": 3, capsicum: 2 };
  assert.equal(cartTotals(atThreshold).subtotalPaise, FREE_DELIVERY_PAISE);
  assert.equal(cartTotals(atThreshold).deliveryPaise, 0);
  assert.equal(cartTotals({ "basmati-rice": 3, curd: 1, lemons: 1 }).subtotalPaise, FREE_DELIVERY_PAISE - 100);
  assert.equal(cartTotals({ "basmati-rice": 3, curd: 1, lemons: 1 }).deliveryPaise, DELIVERY_FEE_PAISE);
  const aboveThreshold = cartTotals({ "basmati-rice": 3, carrots: 1, salt: 1 });
  assert.equal(aboveThreshold.subtotalPaise, FREE_DELIVERY_PAISE + 100);
  assert.equal(aboveThreshold.deliveryPaise, 0);
  assert.equal(formatMoney(12345), "₹123.45");
});
