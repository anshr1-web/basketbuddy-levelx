"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Apple, ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Carrot, Cookie, CookingPot,
  Grid2X2, Leaf, Milk, Search, ShoppingBasket, Soup, Sprout, Store, Wheat, X,
} from "lucide-react";
import { categories, products, type Category } from "@/lib/catalogue";
import { addPacks, cartTotals, formatMoney, setQuantity, type PackSelection } from "@/lib/cart";
import { useCart, updateCart } from "./cart-store";
import ProductImage from "./ProductImage";
import Quantity from "./Quantity";
import Basket from "./Basket";
import RecipePlanner from "./RecipePlanner";

const aisleIcons = { All: Grid2X2, Vegetables: Carrot, Fruits: Apple, Dairy: Milk, Grains: Wheat, Spices: Sprout, Snacks: Cookie };
const allAisles = ["All", ...categories] as const;

function BrandMark() {
  return <span aria-hidden="true" className="brand-mark"><ShoppingBasket strokeWidth={2.1}/></span>;
}

export default function Storefront({ configured }: {configured: boolean}) {
  const params = useSearchParams();
  const planner = params.get("view") === "planner";
  const sampleId = params.get("sample") ?? undefined;
  const [category, setCategory] = useState<Category | "All">("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const [basketOpen, setBasketOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const cart = useCart();
  const { itemCount } = cartTotals(cart);
  const searchTerm = query.toLowerCase().trim();
  const filtered = products.filter(product =>
    (category === "All" || product.category === category) &&
    [product.name, product.category, product.id.replaceAll("-", " ")].some(text => text.toLowerCase().includes(searchTerm))
  );

  function shop() {
    window.history.pushState(null, "", "/");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openPlanner(sample = false) {
    window.history.pushState(null, "", "/?view=planner" + (sample ? "&sample=paneer-butter-masala" : ""));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function addRecipe(items: PackSelection[]) {
    updateCart(current => {
      const next = addPacks(current, items);
      const count = cartTotals(next).itemCount - cartTotals(current).itemCount;
      const requested = items.reduce((sum, item) => sum + item.packs, 0);
      const message = count === 1 ? "1 pack added" : count + " packs added";
      setNotice(count < requested ? message + " from the recipe. Your basket has reached the stock limit for some items." : message + " from the recipe.");
      return next;
    });
    setBasketOpen(true);
  }
  function resetFilters() { setCategory("All"); setQuery(""); setLimit(12); }

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-head">
      <div className="container header-row">
        <Link href="/" className="brand" onNavigate={resetFilters} aria-label="BasketBuddy home"><BrandMark/>BasketBuddy</Link>
        <nav aria-label="Main navigation">
          <Link href="/" className={!planner ? "active" : ""} aria-current={!planner ? "page" : undefined}><Store size={17}/> Market</Link>
          <Link href="/?view=planner" className={planner ? "active" : ""} aria-current={planner ? "page" : undefined}><BookOpen size={17}/> Recipe planner</Link>
        </nav>
        <div className="header-actions"><span className="demo-label"><i/>Demo store</span>
          <button id="basket-trigger" className="basket-btn" aria-haspopup="dialog" aria-label={"Open basket, " + itemCount + " packs"} onClick={() => {setNotice(""); setBasketOpen(true);}}>
            <ShoppingBasket size={19}/><span>Basket</span><b>{itemCount}</b>
          </button>
        </div>
      </div>
    </header>
    <main id="main-content">
      {planner ? <RecipePlanner key={sampleId ?? "custom"} configured={configured} onAdd={addRecipe} onShop={shop} initialSampleId={sampleId}/> : <div className="container store-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-kicker"><span/><CookingPot size={16}/> RECIPE PLANNER</div>
            <h1 id="hero-title">From recipe<br/><em>to basket.</em></h1>
            <p>Groceries for what you want to cook</p>
            <button className="hero-button" onClick={() => openPlanner()}>Plan a recipe <ArrowRight size={17}/></button>
          </div>
          <div className="hero-photo">
            <Image src="/images/paneer-hero.jpg" alt="Paneer butter masala with a cream swirl and fresh coriander" fill sizes="(max-width: 650px) 100vw, 56vw" priority/>
            <button className="dish-note" onClick={() => openPlanner(true)} aria-label="View paneer butter masala sample recipe">
              <span className="dish-note-icon"><Soup size={24} strokeWidth={1.5}/></span>
              <span><small>ON THE MENU</small><strong>Paneer butter masala</strong></span>
              <ArrowUpRight size={16}/>
            </button>
          </div>
        </section>
        <section className="market" aria-labelledby="market-heading">
          <div className="market-head">
            <div className="market-title"><h2 id="market-heading">Shop the market</h2><span className="market-count" aria-live="polite">{filtered.length} products</span></div>
            <label className="search"><Search size={20}/><span className="sr-only">Search groceries</span>
              <input ref={search} type="search" placeholder="Search groceries…" value={query} onChange={event => {setQuery(event.target.value); setLimit(12);}}/>
              {query && <button type="button" aria-label="Clear search" onClick={() => {setQuery(""); search.current?.focus();}}><X size={16}/></button>}
            </label>
          </div>
          <div className="filters" role="group" aria-label="Filter by category">
            {allAisles.map(name => {const Icon = aisleIcons[name]; return <button key={name} aria-pressed={category === name} onClick={() => {setCategory(name); setLimit(12);}}>
              <Icon size={17} strokeWidth={1.7}/>{name === "All" ? "All items" : name}
            </button>;})}
          </div>
          <div className="product-grid">
            {filtered.slice(0, limit).map(product => <article className="product-card" key={product.id}>
              <div className="product-art" data-category={product.category}><ProductImage product={product}/></div>
              <div className="product-body">
                <div className="product-category">{product.category}</div>
                <h3>{product.name}</h3>
                <div className="pack-size">{product.packSize}</div>
                <div className="product-bottom"><strong>{formatMoney(product.pricePaise)}</strong><Quantity product={product} quantity={cart[product.id] ?? 0} change={delta => updateCart(current => setQuantity(current, product.id, (current[product.id] ?? 0) + delta))}/></div>
              </div>
            </article>)}
          </div>
          {!filtered.length && <div className="no-results"><Search size={26}/><h3>No groceries found</h3><p>Try another name or browse all categories.</p><button className="secondary" onClick={resetFilters}>Clear filters</button></div>}
          {filtered.length > limit && <div className="load-more"><button className="secondary" onClick={() => setLimit(limit + 12)}>Show more groceries <ArrowDown size={16}/></button></div>}
        </section>
      </div>}
    </main>
    <footer className="site-foot"><div className="container footer-row"><span><Leaf size={16}/> BasketBuddy <i> / </i> Demo store</span><span>Ansh Raj · Alliance University</span></div></footer>
    {basketOpen && <Basket cart={cart} notice={notice} onClose={() => setBasketOpen(false)}/>}
  </>;
}
