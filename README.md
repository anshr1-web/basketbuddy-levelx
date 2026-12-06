# BasketBuddy

**Groceries for what you want to cook**

Ansh Raj, Alliance University · LevelX workshop project

[Open the live BasketBuddy store](https://basketbuddy-levelx.vercel.app/) · [Public GitHub repository](https://github.com/anshr1-web/basketbuddy-levelx)

BasketBuddy turns a dish into a grocery list you can edit before shopping. For example, the four-serving paneer butter masala sample calls for 400 g of paneer. The store sells 200 g packs at ₹95 each, so selecting just the paneer adds two packs for ₹190.

## Run locally

Use Node.js 24 LTS and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open [BasketBuddy on localhost](http://localhost:3000). The market, checkout and all three sample recipes work with the environment variables blank. For a production run, use `npm run build` followed by `npm start` after stopping the dev server.

The app uses Next.js 16.5.0 App Router, TypeScript, React and Tailwind CSS. Images and fonts ship locally. [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) · [Next.js support policy](https://nextjs.org/support-policy)

## Shop the demo store

- Search and filter 40 products across vegetables, fruits, dairy, grains, spices and snacks. Each product has a pack size, a price in integer paise, a sample stock limit and a local illustration.
- Add packs, adjust quantities or remove a line in the basket. The app recalculates prices from the catalogue and saves product IDs and quantities to localStorage. It ignores invalid entries, caps quantities to stock and keeps working in memory when storage is unavailable.
- Delivery costs ₹35 on nonempty baskets below ₹499. Delivery is free at ₹499 and above. An empty basket costs ₹0.
- Choose **Place demo order** for a simulated confirmation. This clears the basket. Stock and prices are sample data. No payment, delivery, account or backend order is created.

## Plan a recipe

Open **Recipe planner**, choose a serving count from 1 to 12, and enter any ingredients already at home. The **Sample recipes** panel offers paneer butter masala, vegetable pulao and kanda poha. These curated recipes scale locally and are labelled **Sample recipe**.

With Gemini enabled, enter a dish, set the vegetarian preference and choose **Generate shopping list**. The server sends those fields and the catalogue IDs, names, categories and pack sizes to Google using the official `@google/genai` SDK. It requests structured JSON, validates it with Zod, then checks IDs, pack counts and pantry entries against local data. The model supplies ingredient suggestions and a short tip. BasketBuddy computes all prices.

The review distinguishes cooking amounts from packs to buy, identifies missing ingredients and pantry exclusions, and updates the estimate as you select products. The estimate excludes delivery. **Add selected items to cart** applies each review once, up to remaining stock. A vague or non-food response asks for a more specific dish.

### Enable Gemini locally

1. Open `.env.local` in the same folder as `package.json`. For a fresh clone, first run `cp .env.example .env.local` if that file does not already exist.
2. Enter your key after `GEMINI_API_KEY=` in that local file. Leave `GEMINI_MODEL=` blank to use `gemini-3.1-flash-lite`, or enter another model that supports structured text output through the Interactions API.
3. Restart `npm run dev`. In a second terminal run `npm run verify:ai`. This sends three real requests through the running app. A missing key stops the check at the first request.

| Live scenario | Expected result |
| --- | --- |
| Paneer butter masala, 4 servings, salt at home | A four-serving AI recipe with paneer packs. Review the salt exclusion and the catalogue-based estimate. |
| Vegetable pulao, 2 servings | A two-serving AI recipe with a basmati rice match. |
| Repair a bicycle tyre | HTTP 422 with a request for a specific dish. |

The key is read by the server only. The browser receives a configuration flag. Local environment files are ignored by Git, and the published template has blank values. Google lists standard input and output for the default model on its free tier. Project access, regional availability and quotas can affect a live request. [Gemini quickstart](https://ai.google.dev/gemini-api/docs/quickstart) · [Structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Model pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite)

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

All four commands passed during the workshop build. The 12 automated tests cover catalogue integrity, invalid storage, quantities, money, delivery thresholds, request limits, sample scaling, malformed responses and SDK error handling. The SDK tests use fixtures.

With a key configured, `npm run verify:ai` also passed all three live checks through the local server. Paneer butter masala for four and vegetable pulao for two each returned HTTP 200 with an AI-sourced shopping list, the expected catalogue match and a positive estimate. The bicycle repair request returned HTTP 422 with `UNCLEAR_DISH`.

Chrome checks at desktop and mobile widths covered search, filters, the full 40-item catalogue, empty states, cart persistence, quantity changes, both delivery cases, keyboard dismissal, simulated checkout, pantry exclusions and adding selected sample-recipe packs once.

### Hosted submission checks

A fresh Chrome session opened [the public store](https://basketbuddy-levelx.vercel.app/) without cookies or a Vercel sign-in. Both the production homepage and the public GitHub README were accessible anonymously.

| Production check | Observed result |
| --- | --- |
| Search, quantities and basket | Searching for tomatoes and increasing the quantity to two packs produced ₹56 in groceries plus ₹35 delivery. The ₹91 basket survived a refresh. |
| Simulated checkout and samples | Checkout showed the demo-order confirmation. Opening a dish labelled **Sample recipe** made zero recipe API requests. |
| Live paneer butter masala for four | HTTP 200 with an AI-generated shopping list. This run suggested two paneer packs and estimated ₹714 for the full list before delivery. Selecting only paneer added exactly two packs, and repeat-add was disabled. |
| Live non-food request | “Repair a bicycle tyre” returned HTTP 422 with `UNCLEAR_DISH` and the planner asked for a specific dish. |

## Publish to GitHub and deploy to Vercel

The submission's Vercel project is linked to `anshr1-web/basketbuddy-levelx`. Pushes to `main` deploy the repository root to [the production store](https://basketbuddy-levelx.vercel.app/).

1. Review `git status --short`. Include the source, local assets, lockfile, README, observation notes and blank `.env.example` in your initial commit, then push to your GitHub repository. To check the exclusion locally, run `git check-ignore .env.local`.
2. In Vercel, choose **Add New → Project** and import the repository. Use the repository root and the **Next.js** framework preset. The submission project runs on Node.js 26.x with Vercel's default build and output settings.
3. Under **Environment Variables**, add `GEMINI_API_KEY` as a **Production** secret. The submission uses the same default model as the local checks, with `GEMINI_MODEL` unset. Deploy, or redeploy after changing variables.
4. Open the deployed site and try **Plan a recipe**. To repeat the three-case live API check on the submission, run `npm run verify:ai -- https://basketbuddy-levelx.vercel.app`. [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)

## Workshop reference and observations

The [NxtWave Academy LevelX Blinkit workshop](https://github.com/nxtwaveacademy/tezlt-rea-blinkit) inspired this smaller recipe-first grocery project. REA found the public Blinkit tab and inspected its rendered accessibility tree on 6 December 2026. It reported an access-denied screen. Footer text mentioned grocery types, but product cards, category navigation, search and cart behavior could not be verified. The [inspection notes](docs/REA_OBSERVATIONS.md) record the actual tools, evidence IDs and design assumptions.

The product illustrations are original local artwork. The hero is an illustrative food photograph generated with the built-in imagegen tool. [Hero image](public/images/paneer-hero.jpg)

<details><summary>Hero image prompt</summary>

Create an original editorial food photograph for an Indian grocery recipe-to-cart hero. Wide landscape tightly framed overhead flat lay (true 90 degree view), a single large warm ivory shallow ceramic bowl filled with richly saturated burnt orange paneer butter masala, distinct golden cubes of paneer, delicate cream swirl and fresh cilantro. Bowl sits slightly right of center, occupying more than half the image. Around it on a pale peach matte plaster tabletop are a folded natural cotton kitchen towel with thin muted rust stripes diagonally on the right, two whole small red tomatoes on a vine and a few fresh cilantro stems towards lower left, a dark tarnished brass spoon trailing towards bottom right, a small pinch of spice. Cropped casually along edges, rich natural textures, crisp but gentle daylight from upper left, warm and appetizing cookbook photography, refined authentic home cooking. Fill the frame. No lettering, no labels, no logos or graphic elements.

</details>
