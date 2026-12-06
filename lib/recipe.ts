import { productById } from "./catalogue";

export type RecipeInput = {
  dish: string;
  servings: number;
  vegetarian: boolean;
  pantry: string;
};

export type RecipeIngredient = {
  name: string;
  amount: string;
  status: "matched" | "unavailable" | "pantry";
  productId: string | null;
  packs: number;
  requestedPacks?: number;
};

export type RecipeResult = {
  source: "ai" | "sample";
  dish: string;
  servings: number;
  tip: string;
  ingredients: RecipeIngredient[];
  estimatedPaise: number;
};

export type IngredientProposal = {
  name: string;
  amount: string;
  productId: string | null;
  packs: number;
  pantryMatch: string;
};

export function pantryEntries(pantry: string): string[] {
  return pantry.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
}

function normalizedName(name: string) {
  return name.toLowerCase().trim().replaceAll("-", " ").replace(/\s+/g, " ");
}

const pantryAliases: Record<string, string[]> = {
  tomatoes: ["tomato", "tamatar"],
  onions: ["onion", "pyaaz", "pyaz", "kanda"],
  potatoes: ["potato", "aloo"],
  carrots: ["carrot", "gajar"],
  "green-peas": ["peas", "matar"],
  "basmati-rice": ["rice", "basmati", "chawal"],
  "cumin-seeds": ["cumin", "jeera"],
  "coriander-leaves": ["coriander", "cilantro"],
  poha: ["flattened rice"],
  "fresh-cream": ["cream"],
  cashews: ["cashew", "kaju"],
  peanuts: ["peanut", "groundnuts"],
  turmeric: ["haldi", "turmeric powder"],
  salt: ["namak", "table salt"],
};

export function buildRecipe(
  source: RecipeResult["source"],
  dish: string,
  tip: string,
  proposals: IngredientProposal[],
  input: RecipeInput,
): RecipeResult {
  const pantry = new Set(pantryEntries(input.pantry).map(normalizedName));
  const seenProducts = new Set<string>();
  const seenIngredients = new Set<string>();
  let estimatedPaise = 0;

  const ingredients = proposals.map((proposal): RecipeIngredient => {
    const { name, amount, productId, packs, pantryMatch } = proposal;
    const product = productId === null ? undefined : productById.get(productId);
    const label = normalizedName(name);
    if (
      seenIngredients.has(label) ||
      (productId !== null && (!product || seenProducts.has(productId))) ||
      !Number.isSafeInteger(packs) ||
      (product ? packs < 1 : packs !== 0) ||
      (pantryMatch && !pantry.has(normalizedName(pantryMatch)))
    ) {
      throw new Error("Inconsistent ingredient proposal");
    }
    seenIngredients.add(label);
    if (product) seenProducts.add(product.id);

    const names = product
      ? [name, product.name, product.id, ...(pantryAliases[product.id] ?? [])]
      : [name];
    const alreadyAtHome = !!pantryMatch || names.some((candidate) => pantry.has(normalizedName(candidate)));
    if (alreadyAtHome || !product || product.stock === 0) {
      return { name, amount, status: alreadyAtHome ? "pantry" : "unavailable", productId: null, packs: 0 };
    }

    const availablePacks = Math.min(packs, product.stock);
    estimatedPaise += product.pricePaise * availablePacks;
    return {
      name, amount, productId: product.id, status: "matched", packs: availablePacks,
      ...(availablePacks < packs && { requestedPacks: packs }),
    };
  });

  return { source, dish, servings: input.servings, ingredients, estimatedPaise, tip };
}
