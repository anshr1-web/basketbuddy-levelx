import { z } from "zod";
import { buildRecipe, type RecipeInput, type RecipeResult } from "./recipe";

export const recipeInputSchema = z.strictObject({
  dish: z.string().trim().min(2).max(100),
  servings: z.number().int().min(1).max(12),
  vegetarian: z.boolean(),
  pantry: z.string().trim().max(400).default(""),
});

const proposalSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  amount: z.string().trim().min(1).max(80),
  productId: z.string().min(1).max(80).nullable(),
  packs: z.number().int().min(0).max(100),
  pantryMatch: z.string().trim().max(400),
});

const modelSchema = z.strictObject({
  outcome: z.enum(["recipe", "unclear"]),
  dish: z.string().trim().max(100),
  ingredients: z.array(proposalSchema).max(30),
  tip: z.string().trim().max(240),
});

export const modelJsonSchema = z.toJSONSchema(modelSchema, { target: "draft-7" });
delete modelJsonSchema.$schema;

export class RecipeError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function parseModelRecipe(raw: string | undefined, input: RecipeInput): RecipeResult {
  const invalid = () => new RecipeError("INVALID_RESULT", 502, "The recipe response was incomplete. Please try again.");
  if (!raw || raw.length > 48_000) throw invalid();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  const parsed = modelSchema.safeParse(data);
  if (!parsed.success) throw invalid();
  const { outcome, dish, tip, ingredients } = parsed.data;
  if (outcome === "unclear") {
    if (ingredients.length !== 0) throw invalid();
    throw new RecipeError("UNCLEAR_DISH", 422, "Enter a specific dish, such as vegetable pulao, and try again.");
  }
  if (!dish || !tip || !ingredients.length) throw invalid();
  try {
    return buildRecipe("ai", dish, tip, ingredients, input);
  } catch {
    throw invalid();
  }
}
