"use client";

import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChefHat, ChevronRight, CircleAlert,
  CookingPot, Leaf, Lightbulb, LoaderCircle, Minus, Plus, ShoppingBasket,
  Soup, Sparkles, Utensils,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { productById } from "../lib/catalogue";
import { formatMoney } from "../lib/cart";
import type { RecipeIngredient, RecipeInput, RecipeResult } from "../lib/recipe";
import { makeSampleRecipe, sampleRecipes } from "../lib/recipe-samples";
import "./recipe.css";

type PlannerProps = {
  configured: boolean;
  initialSampleId?: string;
  onAdd: (items: { productId: string; packs: number }[]) => void;
  onShop: () => void;
};

const sampleIcons = [CookingPot, Soup, Utensils];

function IngredientNotes({ title, items }: { title: string; items: RecipeIngredient[] }) {
  if (!items.length) return null;
  return (
    <section className="rp-notes">
      <h3>{title}</h3>
      <ul>{items.map((item, i) => <li key={i}><span>{item.name}</span><span>{item.amount}</span></li>)}</ul>
    </section>
  );
}

function RecipeReview({ recipe, onAdd, onShop }: Pick<PlannerProps, "onAdd" | "onShop"> & { recipe: RecipeResult }) {
  const rows = recipe.ingredients.flatMap((ingredient) => {
    const product = ingredient.productId ? productById.get(ingredient.productId) : undefined;
    if (ingredient.status !== "matched" || !product || product.stock <= 0 || !Number.isSafeInteger(ingredient.packs) || ingredient.packs <= 0) return [];
    return [{ ingredient, product, packs: Math.min(ingredient.packs, product.stock) }];
  });
  const [selected, setSelected] = useState(() => new Set(rows.map(({ product }) => product.id)));
  const [added, setAdded] = useState(false);
  const committed = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, []);
  const selectedRows = rows.filter(({ product }) => selected.has(product.id));
  const estimate = selectedRows.reduce((sum, { product, packs }) => sum + product.pricePaise * packs, 0);
  function addSelection() {
    if (committed.current || !selectedRows.length) return;
    committed.current = true;
    onAdd(selectedRows.map(({ product, packs }) => ({ productId: product.id, packs })));
    setAdded(true);
  }
  function toggle(id: string) {
    if (committed.current) return;
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="rp-review" aria-labelledby="rp-review-title">
      <div className="rp-result-top">
        <span className="rp-source">{recipe.source === "sample" ? <BookOpen size={15} /> : <Sparkles size={15} />}{recipe.source === "sample" ? "Sample recipe" : "AI-generated recipe"}</span>
        <span>Serves {recipe.servings}</span>
      </div>
      <h2 ref={heading} tabIndex={-1} id="rp-review-title">{recipe.dish}</h2>
      <p className="rp-review-intro">Review the ingredients and choose which packs to add to your cart.</p>
      <h3 className="rp-section-title">Shopping list</h3>
      {rows.length > 0 ? (
        <ul className="rp-matches">
          {rows.map(({ ingredient, product, packs }) => (
            <li key={product.id}>
              <label className="rp-match">
                <input type="checkbox" checked={selected.has(product.id)} disabled={added} onChange={() => toggle(product.id)} aria-label={`Select ${product.name}`} />
                <span className="rp-match-text"><strong>{product.name}</strong><span>For cooking · {ingredient.name}, {ingredient.amount}</span>
                  {ingredient.requestedPacks && ingredient.requestedPacks > packs && <span className="rp-stock-note">Only {packs} of {ingredient.requestedPacks} packs available</span>}
                </span>
                <span className="rp-pack"><strong>{formatMoney(product.pricePaise * packs)}</strong><span>{packs} {packs === 1 ? "pack" : "packs"} × {product.packSize}</span></span>
              </label>
            </li>
          ))}
        </ul>
      ) : <p className="rp-no-matches">This recipe has no catalogue products to add.</p>}
      <div className="rp-extra">
        <IngredientNotes title="Already at home" items={recipe.ingredients.filter((item) => item.status === "pantry")} />
        <IngredientNotes title="Unavailable in our catalogue" items={recipe.ingredients.filter((item) => item.status === "unavailable")} />
      </div>
      <div className="rp-tip"><Lightbulb size={18} aria-hidden="true" /><p><strong>Cooking tip</strong> {recipe.tip}</p></div>
      <div className="rp-review-bottom">
        <div><span>Estimated basket price</span><strong>{formatMoney(estimate)}</strong><small>Selected packs, before delivery</small></div>
        <button className="rp-primary" disabled={added || !selectedRows.length} onClick={addSelection}>
          {added ? <Check size={17} /> : <ShoppingBasket size={17} />}{added ? "Added to cart" : "Add selected items to cart"}
        </button>
      </div>
      {added && <div className="rp-after-add"><span role="status">Cart updated within available stock.</span><button onClick={onShop}>Continue shopping <ArrowRight size={15} /></button></div>}
    </section>
  );
}

export default function RecipePlanner({ configured, initialSampleId, onAdd, onShop }: PlannerProps) {
  const initialSample = sampleRecipes.find((sample) => sample.id === initialSampleId);
  const [dish, setDish] = useState(initialSample?.dish ?? "");
  const [servings, setServings] = useState(String(initialSample?.servings ?? 2));
  const [vegetarian, setVegetarian] = useState(true);
  const [pantry, setPantry] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<{ recipe: RecipeResult; version: number } | null>(() => initialSample ? {
    recipe: makeSampleRecipe(initialSample.id, {
      dish: initialSample.dish, servings: initialSample.servings, vegetarian: true, pantry: "",
    }),
    version: 0,
  } : null);
  const version = useRef(0);
  const currentRequest = useRef<AbortController | null>(null);
  const servingsField = useRef<HTMLInputElement>(null);
  useEffect(() => () => { currentRequest.current?.abort(); }, []);
  const servingCount = Number(servings);
  function clearReview() {
    setReview(null);
    setError("");
  }
  function adjustServings(change: number) {
    clearReview();
    const next = Math.trunc(servingCount) + change;
    setServings(String(Math.max(1, Math.min(12, next))));
  }
  function inputs(dishName: string): RecipeInput | undefined {
    const name = dishName.trim();
    if (name.length < 2 || name.length > 100) {
      setError("Enter a dish name between 2 and 100 characters.");
      return;
    }
    if (!Number.isInteger(servingCount) || servingCount < 1 || servingCount > 12) {
      setError("Choose a whole number of servings between 1 and 12.");
      servingsField.current?.focus();
      return;
    }
    if (pantry.length > 400) {
      setError("Keep the list of ingredients at home within 400 characters.");
      return;
    }
    return { dish: name, servings: servingCount, vegetarian, pantry: pantry.trim() };
  }
  function showRecipe(recipe: RecipeResult) {
    version.current += 1;
    setReview({ recipe, version: version.current });
  }
  function showSample(sample: (typeof sampleRecipes)[number]) {
    if (currentRequest.current) return;
    setError("");
    const input = inputs(sample.dish);
    if (!input) return;
    setDish(sample.dish);
    showRecipe(makeSampleRecipe(sample.id, input));
  }
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!configured || currentRequest.current) return;
    setError("");
    const input = inputs(dish);
    if (!input) return;
    const controller = new AbortController();
    currentRequest.current = controller;
    const timer = window.setTimeout(() => controller.abort("timeout"), 35000);
    setPending(true);
    setReview(null);
    try {
      const response = await fetch("/api/recipe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input), signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "The recipe service is unavailable. Try again shortly.");
      } else if (data?.recipe?.source === "ai" && Array.isArray(data.recipe.ingredients)) {
        showRecipe(data.recipe);
      } else {
        setError("The recipe service returned an unreadable shopping list. Please try again.");
      }
    } catch {
      if (controller.signal.reason === "timeout") setError("The recipe request timed out. Try again or open a sample recipe.");
      else if (!controller.signal.aborted) setError("Couldn’t load a recipe. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
      currentRequest.current = null;
      if (!controller.signal.aborted || controller.signal.reason === "timeout") setPending(false);
    }
  }

  return (
    <div className="recipe-planner">
      <button onClick={onShop} className="rp-back"><ArrowLeft size={16} /> Back to shop</button>
      <header className="rp-header"><h1>Recipe planner</h1><p>Tell us what you’re cooking. Get an ingredient list with the grocery packs you’ll need.</p></header>
      <div className="rp-columns">
        <form className="rp-form" onSubmit={generate} onChange={clearReview}>
          <h2>What’s cooking?</h2>
          <div className="rp-field">
            <label htmlFor="rp-dish">Dish name</label>
            <input id="rp-dish" disabled={pending} value={dish} onChange={(e) => setDish(e.target.value)} maxLength={100} required minLength={2} placeholder="e.g. Paneer butter masala" autoComplete="off" />
          </div>
          <div className="rp-preferences">
            <div className="rp-field"><label htmlFor="rp-servings">Servings</label>
              <div className="rp-stepper">
                <button type="button" aria-label="Decrease servings" disabled={pending || servingCount <= 1} onClick={() => adjustServings(-1)}><Minus size={15} /></button>
                <input id="rp-servings" ref={servingsField} type="number" min={1} max={12} step={1} disabled={pending} required value={servings} onChange={(e) => setServings(e.target.value)} />
                <button type="button" aria-label="Increase servings" disabled={pending || servingCount >= 12} onClick={() => adjustServings(1)}><Plus size={15} /></button>
              </div>
            </div>
            <div className="rp-field"><span className="rp-field-label">Dietary preference</span>
              <label className="rp-vegetarian"><input type="checkbox" disabled={pending} checked={vegetarian} onChange={(e) => setVegetarian(e.target.checked)} /><Leaf size={16} /> Vegetarian</label>
            </div>
          </div>
          <div className="rp-field">
            <label htmlFor="rp-pantry">Already at home <span>(optional)</span></label>
            <textarea id="rp-pantry" disabled={pending} value={pantry} onChange={(e) => setPantry(e.target.value)} maxLength={400} rows={2} placeholder="e.g. Salt, onions, cumin" aria-describedby="rp-pantry-help" />
            <small id="rp-pantry-help">Separate ingredients with commas or new lines.</small>
          </div>
          {!configured && <p className="rp-config"><CircleAlert size={18} /><span><strong>AI recipe generation is not configured.</strong> Choose a sample recipe to explore the planner.</span></p>}
          <button className="rp-primary rp-generate" disabled={!configured || pending} type="submit">
            {pending ? <LoaderCircle className="rp-spin" size={17} /> : <Sparkles size={17} />}{pending ? "Planning your recipe…" : "Generate shopping list"}
          </button>
          {pending && <span role="status" className="rp-sr-only">Generating a recipe.</span>}
          {error && <p className="rp-error" role="alert"><CircleAlert size={17} />{error}</p>}
        </form>
        <aside className="rp-samples" aria-labelledby="rp-samples-title">
          <ChefHat size={28} strokeWidth={1.6} />
          <h2 id="rp-samples-title">Sample recipes</h2>
          <p>Try a curated dish with your serving count and pantry ingredients.</p>
          <div className="rp-sample-list">
            {sampleRecipes.map((sample, i) => {
              const Icon = sampleIcons[i % sampleIcons.length];
              return (
                <button type="button" key={sample.id} onClick={() => showSample(sample)} disabled={pending} aria-label={`Open sample recipe for ${sample.dish}`}>
                  <span className={`rp-sample-symbol rp-symbol-${i}`}><Icon size={22} strokeWidth={1.6} /></span>
                  <span>{sample.dish}</span><ChevronRight size={17} />
                </button>
              );
            })}
          </div>
        </aside>
      </div>
      {review && <RecipeReview key={review.version} recipe={review.recipe} onAdd={onAdd} onShop={onShop} />}
    </div>
  );
}
