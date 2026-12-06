import { productById } from "./catalogue";
import { buildRecipe, type RecipeInput } from "./recipe";

type Portion = [name: string, productId: string | null, perServing: number, unit: string];
type Sample = { id: string; dish: string; servings: number; tip: string; portions: Portion[] };

const samples: Sample[] = [
  {
    id: "paneer-butter-masala",
    dish: "Paneer butter masala",
    servings: 4,
    tip: "Soften the tomatoes and cashews together before blending for a smoother gravy.",
    portions: [
      ["Paneer", "paneer", 100, "g"],
      ["Tomatoes", "tomatoes", 100, "g"],
      ["Butter", "butter", 8, "g"],
      ["Fresh cream", "fresh-cream", 12, "ml"],
      ["Cashews", "cashews", 5, "g"],
      ["Ginger", "ginger", 2, "g"],
      ["Garlic", "garlic", 2, "g"],
      ["Garam masala", "garam-masala", 1, "g"],
      ["Red chilli powder", "red-chilli-powder", 0.5, "g"],
      ["Salt", "salt", 1, "g"],
      ["Kasuri methi", null, 0.25, "tsp"],
    ],
  },
  {
    id: "vegetable-pulao",
    dish: "Vegetable pulao",
    servings: 2,
    tip: "Rest the covered pot for ten minutes after cooking, then fluff the rice with a fork.",
    portions: [
      ["Basmati rice", "basmati-rice", 75, "g"],
      ["Carrots", "carrots", 40, "g"],
      ["Green peas", "green-peas", 40, "g"],
      ["Onion", "onions", 40, "g"],
      ["Ghee", "ghee", 6, "ml"],
      ["Cumin seeds", "cumin-seeds", 1, "g"],
      ["Salt", "salt", 1, "g"],
      ["Bay leaf", null, 0.5, "leaf"],
    ],
  },
  {
    id: "kanda-poha",
    dish: "Kanda poha",
    servings: 2,
    tip: "Rinse the poha briefly and let it soften in a sieve while the onions cook.",
    portions: [
      ["Poha", "poha", 60, "g"],
      ["Onion", "onions", 50, "g"],
      ["Peanuts", "peanuts", 12, "g"],
      ["Ghee", "ghee", 5, "ml"],
      ["Turmeric", "turmeric", 0.5, "g"],
      ["Lemon", "lemons", 0.25, "pc"],
      ["Salt", "salt", 0.75, "g"],
      ["Curry leaves", null, 4, "leaves"],
    ],
  },
];

export const sampleRecipes = samples.map(({ id, dish, servings }) => ({ id, dish, servings }));

function packCapacity(packSize: string, unit: string) {
  const [size, packUnit] = packSize.split(" ");
  if (unit === "g" && packUnit === "kg") return Number(size) * 1000;
  if (unit === packUnit || (unit === "pc" && packUnit === "pcs")) return Number(size);
  throw new Error("Sample ingredient and pack use incompatible units");
}

export function makeSampleRecipe(id: string, input: RecipeInput) {
  const sample = samples.find((item) => item.id === id);
  if (!sample) throw new Error("Unknown sample recipe");
  if (!Number.isInteger(input.servings) || input.servings < 1 || input.servings > 12) {
    throw new Error("Choose between 1 and 12 servings");
  }
  const proposals = sample.portions.map(([name, productId, perServing, unit]) => {
    const quantity = perServing * input.servings;
    const product = productId === null ? undefined : productById.get(productId);
    const packs = product ? Math.ceil(quantity / packCapacity(product.packSize, unit)) : 0;
    const unitLabel = quantity > 1 && unit === "leaf" ? "leaves" : unit;
    return { name, amount: quantity + " " + unitLabel, productId, packs, pantryMatch: "" };
  });
  return buildRecipe("sample", sample.dish, sample.tip, proposals, input);
}
