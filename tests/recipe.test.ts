import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../app/api/recipe/route";
import { productById } from "../lib/catalogue";
import { makeSampleRecipe, sampleRecipes } from "../lib/recipe-samples";
import { parseModelRecipe, recipeInputSchema } from "../lib/recipe-validation";

const input = { dish: "Paneer butter masala", servings: 4, vegetarian: true, pantry: "salt, tomato" };
const paneer = { name: "Paneer", amount: "400 g", productId: "paneer", packs: 2, pantryMatch: "" };
const fixture = {
  outcome: "recipe", dish: input.dish, tip: "Fold the paneer into the gravy at the end.",
  ingredients: [
    paneer,
    { name: "Tomatoes", amount: "400 g", productId: "tomatoes", packs: 1, pantryMatch: "" },
    { name: "Kasuri methi", amount: "1 tsp", productId: null, packs: 0, pantryMatch: "" },
    { name: "Namak", amount: "to taste", productId: "salt", packs: 1, pantryMatch: "salt" },
  ],
};

test("request bounds reject empty dishes, long strings, non-integer servings and missing preference", () => {
  assert.deepEqual(recipeInputSchema.parse({ ...input, dish: "  Palak paneer   ", pantry: undefined }), {
    ...input, dish: "Palak paneer", pantry: "",
  });
  for (const dish of ["  ", "a", "x".repeat(101), null]) {
    assert.equal(recipeInputSchema.safeParse({ ...input, dish }).success, false);
  }
  for (const servings of [0, -1, 1.5, 13, "4", null]) {
    assert.equal(recipeInputSchema.safeParse({ ...input, servings }).success, false);
  }
  for (const edit of [{ pantry: "x".repeat(401) }, { vegetarian: undefined }, { vegetarian: "true" }]) {
    assert.equal(recipeInputSchema.safeParse({ ...input, ...edit }).success, false);
  }
});

test("model fixtures become catalogue-backed packs with separate pantry and unavailable lines", () => {
  const result = parseModelRecipe(JSON.stringify(fixture), input);
  assert.deepEqual(result.ingredients.map((item) => item.status), ["matched", "pantry", "unavailable", "pantry"]);
  assert.equal(result.ingredients[0].amount, "400 g");
  assert.equal(result.ingredients[0].packs, 2);
  assert.equal(result.estimatedPaise, productById.get("paneer")!.pricePaise * 2);
  for (const item of result.ingredients.slice(1)) {
    assert.equal(item.productId, null);
    assert.equal(item.packs, 0);
  }
});

test("malformed model output, unknown IDs, duplicate matches and fabricated pantry entries are rejected", () => {
  const invalidResults = [
    undefined, "broken", "[]", JSON.stringify({}),
    JSON.stringify({ ...fixture, tip: " " }), JSON.stringify({ ...fixture, ingredients: [] }),
    JSON.stringify({ ...fixture, ingredients: [paneer, { ...paneer, name: "Paneer cubes" }] }),
    ...[
      { productId: "wrong" }, { productId: "__proto__" }, { packs: 0 }, { packs: 1.25 }, { packs: -1 },
      { packs: "1" }, { productId: null, packs: 1 }, { pricePaise: 1 }, { pantryMatch: "pepper" },
    ].map((edit) => JSON.stringify({ ...fixture, ingredients: [{ ...paneer, ...edit }] })),
  ];
  for (const text of invalidResults) {
    assert.throws(() => parseModelRecipe(text, input), { code: "INVALID_RESULT", status: 502 });
  }
});

test("the proposal explicitly flags stock shortfalls and costs only available packs", () => {
  const product = productById.get("paneer")!;
  const result = parseModelRecipe(JSON.stringify({ ...fixture, ingredients: [{ ...paneer, packs: product.stock + 1 }] }), input);
  assert.equal(result.ingredients[0].packs, product.stock);
  assert.equal(result.ingredients[0].requestedPacks, product.stock + 1);
  assert.equal(result.estimatedPaise, product.stock * product.pricePaise);
});

test("an unclear dish returns actionable feedback without a basket", () => {
  const unclear = { outcome: "unclear", dish: "", ingredients: [], tip: "" };
  assert.throws(() => parseModelRecipe(JSON.stringify(unclear), input), { code: "UNCLEAR_DISH", status: 422 });
});

test("curated recipes change cooking amounts and retail packs with servings, and retain sample attribution", () => {
  for (const sample of sampleRecipes) {
    const result = makeSampleRecipe(sample.id, { ...input, servings: sample.servings });
    assert.equal(result.source, "sample");
    assert.ok(result.ingredients.some((item) => item.status === "unavailable"));
    assert.ok(result.estimatedPaise > 0);
  }
  const one = makeSampleRecipe("paneer-butter-masala", { ...input, servings: 1 });
  const four = makeSampleRecipe("paneer-butter-masala", input);
  assert.equal(one.ingredients[0].amount, "100 g");
  assert.equal(one.ingredients[0].packs, 1);
  assert.equal(four.ingredients[0].amount, "400 g");
  assert.equal(four.ingredients[0].packs, 2);
  assert.equal(four.ingredients.find((item) => item.name === "Tomatoes")?.status, "pantry");
  assert.throws(() => makeSampleRecipe("vegetable-pulao", { ...input, servings: -1 }));
});

function recipeRequest(body: string, signal?: AbortSignal) {
  return new Request("http://localhost/api/recipe", {
    method: "POST", headers: { "Content-Type": "application/json" }, body, signal,
  });
}

test("the route handles malformed, oversized and unconfigured requests without calling Gemini", async (t) => {
  const saved = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GEMINI_API_KEY;
    const network = t.mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected network call"); });
    for (const [payload, status, code] of [
      ["{", 400, "INVALID_JSON"],
      [JSON.stringify({ ...input, servings: 0 }), 400, "INVALID_INPUT"],
      ["x".repeat(8193), 413, "TOO_LARGE"],
      [JSON.stringify(input), 503, "NOT_CONFIGURED"],
    ] as const) {
      const response = await POST(recipeRequest(payload));
      assert.equal(response.status, status);
      assert.equal((await response.json()).code, code);
    }
    assert.equal(network.mock.callCount(), 0);
  } finally {
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
  }
});

test("the SDK sends a stateless structured request and the route handles fixture responses", async (t) => {
  const saved = process.env.GEMINI_API_KEY;
  try {
    process.env.GEMINI_API_KEY = "local-test-placeholder";
    let providerStatus = 200;
    const network = t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL, init?: RequestInit) => {
      const req = new Request(url, init);
      const body = await req.json();
      assert.equal(body.store, false);
      assert.equal(body.response_format.mime_type, "application/json");
      assert.ok(body.response_format.schema.properties.ingredients);
      const prompt = JSON.parse(body.input);
      assert.equal(prompt.dish, input.dish);
      assert.equal(prompt.servings, input.servings);
      assert.deepEqual(prompt.pantry, ["salt", "tomato"]);
      assert.ok(prompt.catalogue.some((p: { id: string }) => p.id === "paneer"));
      if (providerStatus !== 200) return Response.json({ error: { message: "internal fixture details" } }, { status: providerStatus });
      return Response.json({
        id: "fixture", status: "completed", object: "interaction", model: "configured-model",
        steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(fixture) }] }],
      });
    });
    const success = await POST(recipeRequest(JSON.stringify(input)));
    assert.equal(success.status, 200, JSON.stringify(await success.clone().json()));
    assert.equal((await success.json()).recipe.estimatedPaise, productById.get("paneer")!.pricePaise * 2);
    for (const [status, code] of [[429, "QUOTA"], [403, "MODEL_ACCESS"], [502, "UPSTREAM"]] as const) {
      providerStatus = status;
      const failed = await POST(recipeRequest(JSON.stringify(input)));
      const body = await failed.json();
      assert.equal(body.code, code);
      assert.doesNotMatch(body.error, /internal fixture details|local-test-placeholder/);
    }
    assert.equal(network.mock.callCount(), 4);
    const aborted = await POST(recipeRequest(JSON.stringify(input), AbortSignal.abort()));
    assert.equal(aborted.status, 504);
    assert.equal((await aborted.json()).code, "TIMEOUT");
  } finally {
    if (saved === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved;
  }
});
