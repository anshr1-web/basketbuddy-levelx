import assert from "node:assert/strict";

const endpoint = new URL("/api/recipe", process.argv[2] || "http://localhost:3000");
const cases = [
  { dish: "Paneer butter masala", servings: 4, pantry: "salt", expectedProduct: "paneer" },
  { dish: "Vegetable pulao", servings: 2, pantry: "", expectedProduct: "basmati-rice" },
  { dish: "Repair a bicycle tyre", servings: 2, pantry: "", expectedProduct: null },
];

try {
  for (const { dish, servings, pantry, expectedProduct } of cases) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dish, servings, pantry, vegetarian: true }),
      signal: AbortSignal.timeout(35_000),
    });
    const body = await response.json();
    if (body.code === "NOT_CONFIGURED") throw new Error("No live test ran. Set GEMINI_API_KEY in .env.local and restart the server.");
    if (expectedProduct) {
      assert.equal(response.status, 200, body.error || "Recipe request failed");
      assert.equal(body.recipe.source, "ai");
      assert.equal(body.recipe.servings, servings);
      assert.ok(body.recipe.ingredients.some((line) => line.productId === expectedProduct && line.packs > 0), "Expected a matching grocery product");
      assert.ok(Number.isSafeInteger(body.recipe.estimatedPaise) && body.recipe.estimatedPaise > 0);
    } else {
      assert.equal(response.status, 422, "Expected the non-food request to be declined");
      assert.equal(body.code, "UNCLEAR_DISH");
    }
    console.log("Passed:", dish);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
