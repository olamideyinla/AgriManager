# AgriManagerX — Organic Search & Content Strategy

**Prepared:** 24 December 2026
**Author role:** Agricultural SEO strategist (SaaS)
**Primary markets:** Nigeria, Ghana, Kenya, Uganda, Tanzania, South Africa
**Secondary markets:** Other English-speaking agricultural markets (Zambia, Zimbabwe, Rwanda, Malawi, Cameroon-Anglophone, India, Philippines)
**Target users:** poultry / layer / broiler / livestock / fish / crop farmers, commercial farm managers, agricultural cooperatives

---

## 0. Methodology & data-honesty statement (read first)

This strategy is built to be **actioned and measured**, not admired. Two kinds of statements appear, and they are kept strictly separate:

- **Fact (verified):** anything about AgriManagerX's *current* pages, keyword targeting, internal links, and structure. Source = the live codebase (`config/seoPages.ts`, `geoPages.ts`, `calculators/config.ts`, `blog/content.ts`, `prerender.mjs`, `LandingFooter.tsx`). I read all of it; these claims are reliable.
- **Hypothesis (unverified):** every statement about search demand, keyword difficulty, competition, or ranking. These are labelled **[HYPOTHESIS]** and must be validated before heavy investment.

**What I could NOT access in this environment, and why numbers are never invented:**

| Data source | Status | Why it matters |
|---|---|---|
| Google Search Console (queries, impressions, clicks, position) | ❌ not connected | The single best source — it's *your own* real demand. Start here. |
| Google Keyword Planner / Ahrefs / SEMrush (volume, difficulty) | ❌ no tool access | Needed for absolute volumes & difficulty. |
| Google Trends (by country) | ❌ no access | Needed for seasonality & relative interest per market. |
| Local SERPs per country | ⚠️ limited | Web search here is US-only; African SERPs differ materially. |

**Therefore this document contains no fabricated search volumes, difficulty scores, or rankings.** Where prioritisation is given, it is a *strategic* priority (based on intent value, product fit, and portfolio gaps), not a volume claim. Section 11 lists the exact steps to attach real numbers.

> The highest-value next action is not in this file — it is to open **GSC → Performance**, export the last 3–6 months of queries, and reconcile them against the clusters in §4. GSC will tell you which of these hypotheses are already earning impressions.

---

## 1. Existing page inventory (verified)

AgriManagerX already has a **strong, non-thin content footprint**. Current indexable pages:

### 1a. Core / conversion pages (15)
`/` (home), `/features`, `/pricing`, `/about`, `/demo`, `/contact`, `/partners`, `/partners/apply`, `/privacy`, `/terms`, `/solutions/livestock`, `/solutions/crops`, `/solutions/machinery`, `/blog` (hub), `/farm-calculators` (hub).

### 1b. Vertical "software" landing pages (10) — commercial
| Slug | Current target keyword (verified) |
|---|---|
| `/poultry-farm-management-software` | Poultry farm management software |
| `/layer-farm-management-software` | Layer farm management software |
| `/broiler-farm-management-software` | Broiler farm management software |
| `/fish-farm-management-software` | Fish farm management software |
| `/livestock-management-software` | Cattle and livestock management software |
| `/pig-farm-management-software` | Pig farm management software |
| `/crop-farm-management-software` | Crop farm management software |
| `/farm-accounting-software` | Farm accounting software |
| `/farm-inventory-management-software` | Farm inventory management software |
| `/farm-production-reporting-software` | Farm production reporting software |

### 1c. Country landing pages (6) — commercial + local
`/farm-management-software-{nigeria,ghana,kenya,uganda,tanzania,south-africa}` → "Farm management software {Country}".

### 1d. Free calculators (8 + hub) — transactional / tool
FCR, broiler-production, egg-production, cost-per-crate-of-eggs, poultry-farm-profitability, fish-farming-profitability, livestock-mortality-rate, farm-operating-cost.

### 1e. Knowledge centre (32 articles across 8 categories) — informational
Categories: poultry-farming, livestock-farming, fish-farming, crop-farming, farm-accounting, farm-management, agricultural-technology, farm-profitability. (Full list in `blog/content.ts`.)

**Inventory verdict:** the portfolio is broad and purpose-built, with one canonical page per core commercial head term and a healthy informational layer. The strategic job is **not** "make more pages" — it is **fill specific gaps, resolve a few cannibalisation risks, deepen localisation, and build topical authority for AI search.**

---

## 2. Existing keyword targeting (verified)

Each page family already maps cleanly to an intent tier:

- **Head commercial terms** → vertical pages (`*-software`) + homepage ("farm management software", "farm management app").
- **Geo-modified commercial** → country pages ("farm management software Nigeria", etc.).
- **Tool / transactional** → calculators ("feed conversion ratio calculator", "cost per crate of eggs calculator").
- **Informational long-tail** → 32 articles ("how to calculate FCR", "layers vs broilers", "is catfish farming profitable").
- **Navigational** → home / brand.

This is a textbook structure. The gaps are in **breadth within clusters** (layer/broiler/fish/crop specifics), **localisation depth** (country guides beyond Nigeria), and **audience pages** (cooperatives, commercial managers).

---

## 3. Keyword cannibalisation analysis (verified structure → risk assessment)

Cannibalisation = two+ pages competing for the same query, splitting authority. Findings, with resolutions:

| # | Competing pages | Risk | Verdict & resolution |
|---|---|---|---|
| C1 | `/poultry-farm-management-software` vs `/layer-…` vs `/broiler-…` | **Medium** — "poultry" is the parent of layers+broilers; the poultry page can absorb layer/broiler queries | **Keep all three, differentiate hard.** Poultry = hub for the head term "poultry farm management software" + generic poultry. Layer page owns *egg/layer* intent; broiler page owns *meat-bird/FCR* intent. **Action:** ensure the poultry page's body targets "poultry" (not "layer"/"broiler") and links *down* to both; layer/broiler H1s already differentiate (verified). Monitor in GSC: if the poultry page ranks for "layer software", add a disambiguating section + internal link. |
| C2 | `/fish-farm-management-software` vs `/fish-farming-profitability-calculator` vs `/blog/is-catfish-farming-profitable` | **Low** | Distinct intents (commercial / tool / informational). Keep; cross-link in a triangle. |
| C3 | `/feed-conversion-ratio-calculator` vs `/blog/how-to-calculate-feed-conversion-ratio-poultry` vs `/blog/improve-feed-conversion-fish-farming` | **Low** | Tool vs how-to vs species guide. Healthy. Ensure the calculator is the canonical ranking target for "FCR calculator"; the guides should link *to* it and not re-optimise for "calculator". |
| C4 | `/cost-per-crate-of-eggs-calculator` vs `/blog/how-to-price-a-crate-of-eggs` | **Low** | Tool vs pricing guide. Cross-link. |
| C5 | 6 country pages vs each other | **None** | Different geo-modifiers; no overlap. |
| C6 | Country pages vs vertical pages for "**poultry** software **Nigeria**"-type combos | **Medium (latent)** | **No page currently owns enterprise+country combos.** Do **not** build 60 thin combo pages (§7 "do not build"). Instead, each country page already carries enterprise sections — strengthen those so the country page can rank for combo queries. |
| C7 | `/blog/layers-vs-broilers-which-is-more-profitable` vs layer & broiler landing pages | **Low** | Informational comparison vs commercial. Article should link to both landing pages. |
| C8 | Homepage vs `/features` vs vertical pages for the head "farm management software" | **Low–Medium** | Homepage owns the global head term; `/features` owns feature-depth; verticals own enterprise-modified. Confirm the homepage (not `/features`) is canonical for the bare head term in GSC. |

**Net:** no severe cannibalisation. Two items to actively monitor in GSC (C1, C6/C8). The single-source-of-truth architecture (one page per head term) is already protecting you.

---

## 4. Keyword clusters (11 clusters)

Each cluster: a **head term**, representative **supporting/long-tail** terms, the **dominant intent**, and the **canonical page** (existing or proposed). **All demand is [HYPOTHESIS]** pending GSC/keyword-tool validation; terms listed are real phrasings farmers use, not volume claims.

> Legend — Intent: **I** informational · **C** commercial · **T** transactional · **N** navigational. Page status: ✅ exists · 🟡 exists-but-thin/strengthen · 🆕 proposed (see §7).

### Cluster 1 — Farm management software (core)
- Head: *farm management software / farm management app* — **C**
- Supporting: farm management software for small farms, offline farm app, farm record keeping app, best farm management software [Nigeria/Kenya] **[HYPOTHESIS: "best" = high commercial intent]**, farm management system
- Canonical: `/` + `/features` ✅; "best … in [country]" → 🆕 roundup (§7, use with care)

### Cluster 2 — Poultry management
- Head: *poultry farm management software* — **C** → `/poultry-farm-management-software` ✅
- Informational spokes: poultry record keeping, poultry vaccination schedule ✅, poultry farming for beginners [country] 🆕, poultry house management, Newcastle/biosecurity ✅
- Tool: poultry profitability calculator ✅

### Cluster 3 — Layer / egg production
- Head: *layer farm management software* — **C** → `/layer-farm-management-software` ✅
- Spokes **(gap-rich)**: point of lay / age at first egg 🆕, egg production percentage (hen-day) 🆕, layer feeding programme 🆕, molting & second-lay 🆕, cost per crate of eggs ✅(calc)+✅(guide), egg production calculator ✅
- Intent mix: I (guides) + T (calculators) + C (page)

### Cluster 4 — Broiler production
- Head: *broiler farm management software* — **C** → `/broiler-farm-management-software` ✅
- Spokes: broiler FCR ✅, reducing broiler mortality ✅, broiler stocking density 🆕, broiler growth/weight-by-week curve 🆕, economic sell weight 🆕, broiler production calculator ✅
- Intent mix: I + T + C

### Cluster 5 — Livestock records (cattle, pigs, small ruminants)
- Head: *livestock management software / cattle management software* — **C** → `/livestock-management-software` ✅
- Spokes: cattle record keeping ✅, dairy milk records / cost per litre ✅, pig farming for beginners ✅, sow productivity ✅, **goat/sheep farming** 🆕 (gap), **dairy farm management software** 🟡 (covered by cattle page — strengthen or split, validate in GSC)
- Tool: livestock mortality rate calculator ✅

### Cluster 6 — Fish farming / aquaculture
- Head: *fish farm management software* — **C** → `/fish-farm-management-software` ✅
- Spokes: catfish profitability ✅, catfish vs tilapia ✅, stocking density ✅, improve fish FCR ✅, **tilapia profitability** 🆕, **pond water quality / prep** 🆕, fish profitability calculator ✅
- Strong existing coverage; add tilapia + water-quality spokes.

### Cluster 7 — Crop management
- Head: *crop farm management software* — **C** → `/crop-farm-management-software` ✅
- Spokes: cost per hectare ✅, crop season planning ✅, which fields make money ✅, managing inputs ✅, **per-crop guides (maize / tomato / rice / vegetables) record keeping & costing** 🆕 (gap — high local relevance), gross margin per crop 🆕

### Cluster 8 — Farm accounting
- Head: *farm accounting software* — **C** → `/farm-accounting-software` ✅
- Spokes: farm bookkeeping basics ✅, P&L by enterprise ✅, records lenders want ✅, accounts receivable ✅, **farm cash flow management** 🆕, **pricing your farm produce** 🆕
- Tool: 🆕 break-even / gross-margin calculator (see §7)

### Cluster 9 — Inventory management
- Head: *farm inventory management software* — **C** → `/farm-inventory-management-software` ✅
- Spokes: managing farm inputs ✅, feed inventory / stock-out prevention 🆕, tracking drugs & vaccines stock 🆕
- Thin informational layer today — add 1–2 spokes.

### Cluster 10 — Farm profitability & benchmarking
- Head: *farm profitability / how to make a farm profitable* — **I/C** → `/farm-production-reporting-software` ✅ (commercial) + profitability articles ✅
- Spokes: reduce feed costs ✅, benchmark your farm ✅, break-even ✅, **cost per bird/kg/litre/egg** (money metrics) — partly covered, expand into a **benchmarks hub** 🆕 (AI-search magnet, §10)

### Cluster 11 — Agricultural calculators (tools)
- Head: *farm calculators / [metric] calculator* — **T** → `/farm-calculators` ✅ + 8 calculators ✅
- Gaps (high-value, link to products): **stocking-density calculator**, **egg-production forecast / point-of-lay**, **pig weight-gain / feed-cost calculator**, **break-even calculator**, **cattle weight estimator (heart-girth)**, **dairy feed-cost calculator**. Build 2–3, not all (§7).

---

## 5. Intent classification framework

| Intent | Query signals | Page type | Primary CTA | Example |
|---|---|---|---|---|
| **Informational** | how to, what is, guide, schedule, vs, best practice, why | Blog guide / glossary | "Open the calculator" / soft product mention | "how to calculate FCR" |
| **Commercial** | software, app, system, for [enterprise], best, vs [competitor], in [country] | Vertical / country landing, comparison | "Start free" / "Book a demo" | "poultry farm management software" |
| **Transactional** | free [metric] calculator, pricing, sign up, download, demo | Calculator, `/pricing`, `/demo`, `/auth/signup` | Use tool → "Track this automatically" | "cost per crate of eggs calculator" |
| **Navigational** | AgriManagerX, agrimanagerx [feature], brand + login | Home, brand pages | — | "agrimanagerx pricing" |

**Funnel logic:** Informational guides (top) → link to Calculators (tool, mid) → link to Vertical/Country pages (commercial) → `/demo` + `/auth/signup` (transactional/convert). This is the backbone of §8.

---

## 6. Keyword → page mapping (canonical owner per cluster)

One canonical page owns each head term; everything else supports it. (Condensed — full mapping lives in the clusters above.)

| Head term (intent) | Canonical page | Supporting assets |
|---|---|---|
| farm management software / app (C) | `/` + `/features` | all verticals, country pages, "best in [country]" 🆕 |
| poultry farm management software (C) | `/poultry-farm-management-software` | poultry guides, poultry profitability calc |
| layer / egg production software (C) | `/layer-farm-management-software` | egg calc, cost-per-crate calc + guide, layer guides 🆕 |
| broiler farm management software (C) | `/broiler-farm-management-software` | FCR calc + guide, broiler-production calc, broiler guides 🆕 |
| fish farm management software (C) | `/fish-farm-management-software` | fish profitability calc, catfish/tilapia guides |
| cattle & livestock software (C) | `/livestock-management-software` | mortality calc, cattle/dairy/pig guides, goat 🆕 |
| pig farm management software (C) | `/pig-farm-management-software` | pig guides, sow productivity, pig calc 🆕 |
| crop farm management software (C) | `/crop-farm-management-software` | per-crop guides 🆕, cost-per-hectare |
| farm accounting software (C) | `/farm-accounting-software` | bookkeeping/P&L/cash-flow guides, break-even calc 🆕 |
| farm inventory software (C) | `/farm-inventory-management-software` | inputs/feed-stock guides 🆕 |
| farm production reporting (C) | `/farm-production-reporting-software` | benchmarks hub 🆕, profitability guides |
| [metric] calculator (T) | each `/…-calculator` | the guide that explains the metric |
| farm software [country] (C) | `/farm-management-software-{country}` | localised guides 🆕 (start-a-farm-in-[country]) |

---

## 7. Genuinely useful missing pages (prioritised, non-thin)

Rule applied: **a new page earns its place only if it serves a distinct intent with original, useful content and a clear internal-link role.** Volumes are [HYPOTHESIS] — validate in GSC/GKP first. Priorities are *strategic* (fit × gap × funnel value), not volume.

### Tier A — build first (clear gap, strong intent, product-aligned)
1. **Country start-up guides** (I → funnels to country pages): "How to start a poultry farm in **Kenya**", "…in **Ghana**"; "**Catfish** farming in Nigeria: costs & setup"; "**Dairy** farming in Kenya: records & margins". *Why not thin:* each is a substantive, locally-specific guide (costs, local breeds, local prices in-copy) — mirrors the existing Nigeria poultry guide, extended to your other 5 markets.
2. **Layer specifics** (I/T): "Point of lay & age at first egg", "Egg production % (hen-day/hen-housed) explained" + 🆕 **egg-production forecast calculator**. *Gap:* Cluster 3 is under-served vs its commercial page.
3. **Break-even / gross-margin calculator** (T) + supporting guide. *Why:* highest-intent money tool; links straight to accounting + profitability pages.
4. **Goat & sheep (small-ruminant) management** (C/I): a vertical-style page *only if the product supports it* — otherwise a guide under livestock. *Validate product fit first.*

### Tier B — build after Tier A validates
5. **Stocking-density calculator** (fish + poultry) (T) — strong AI-search/tool magnet.
6. **Per-crop record-keeping/costing guides** (I): maize, tomato, rice, vegetables — pick the 2–3 biggest per market.
7. **"Farm management software for cooperatives"** (C) — audience page for the cooperative user segment (multi-farm / X-plan fit). *Validate the product genuinely serves co-ops.*
8. **Benchmarks hub** (I, AI-search): "Typical FCR / mortality / cost-per-egg ranges" — clearly framed as *typical ranges with sources*, never invented stats (§10).

### Tier C — consider, with caution
9. **"Best farm management software/apps in [Nigeria/Kenya]"** roundup (C, high intent): only if written as a *genuinely useful, honest* comparison (incl. honest trade-offs). Self-serving thin listicles risk trust and Google scrutiny. Pair with the existing "how to choose" checklist.
10. **"AgriManagerX vs [competitor]"** (C): build *after* you identify your real top-2 SERP competitors per market (via local SERP checks) — one honest comparison page each, not a template farm.

### ⛔ Explicitly DO NOT build (thin-content traps)
- **Enterprise × country matrices** ("poultry farm software Nigeria", "broiler software Kenya" … = 10 × 6 = 60 near-duplicate pages). Instead strengthen enterprise sections *inside* the 6 country pages (resolves C6).
- **One page per city/state** ("farm software Lagos/Kano/Nairobi"). Location-spam; no unique content.
- **Duplicate calculators** that restate an existing one with a synonym.
- **Thin "ultimate guide" stubs** that don't add original operational detail beyond existing articles.

---

## 8. Internal linking structure

Adopt an explicit **hub-and-spoke + funnel** model. (The footer already links every vertical/country/calculator/category sitewide — good baseline; the work below is *contextual in-body* linking.)

### 8a. The three hub types
1. **Commercial hubs** = the 10 vertical pages + 6 country pages. Each should link *out* to: its calculators, its top 3–5 guides, and 2–3 sibling verticals (e.g. poultry ↔ layer ↔ broiler). *(SEO pages already render a "related" block — populate it per the map in §6.)*
2. **Tool hubs** = `/farm-calculators` + each calculator. Each calculator links to: the guide that explains the metric, and the vertical product page it serves (via the existing `featureLink`). ✅ pattern exists.
3. **Content hubs** = `/blog` + 8 category pages. Category pages link to their articles; articles link up to money pages and laterally to 2–3 related articles. ✅ `related` exists.

### 8b. Funnel link rules (contextual, in-body)
- **Every guide** links *down* to (a) the relevant **calculator** (tool) and (b) the relevant **vertical/country** page (commercial). Use descriptive anchors ("open the FCR calculator", "see broiler farm management software"). The existing `callout` block does this — ensure every article has one.
- **Every calculator** links *up* to its explainer guide and *across* to its product page. ✅
- **Every vertical page** links to its **country** context where relevant and to 2 sibling verticals.
- **Country pages** link to the **localised start-up guide** (§7 Tier A) and the enterprise verticals named in their copy.

### 8c. Anchor-text discipline
- Vary anchors; avoid repeating the exact head term every time (reduces self-cannibalisation signals). Mix exact ("poultry farm management software"), partial ("manage your layer flock"), and branded.
- Resolve **C1** by making the poultry page link to layer/broiler with *layer/broiler* anchors, not "poultry".

### 8d. Pillar consolidation
Designate `/features` and `/farm-production-reporting-software` as **pillars**; ensure the strongest guides and all verticals link into them, and they link back out — concentrating topical authority on "farm management" and "farm reporting/KPIs".

---

## 9. 90-day editorial calendar

**Principles:** ~2 substantive pieces/week (≈24 total), balanced across clusters and all 6 markets, **zero overlap with the existing 32 articles**, each piece mapped to a cluster + intent + internal-link targets, each with a dedicated section usable as an AI-search answer (§10). Primary keywords are **[HYPOTHESIS]** — re-order by GSC/GKP before writing.

> Cadence note: if bandwidth is one piece/week, do the **bold "anchor"** item each week and defer the second. Localised guides (Tier A) are front-loaded because they unlock your 5 under-served markets.

### Month 1 — Localise the under-served markets + close layer/broiler gaps
| Wk | Anchor piece (cluster · intent · market) | Second piece | Internal links |
|---|---|---|---|
| 1 | **How to start a poultry farm in Kenya** (C2 · I · KE) | Point of lay & age at first egg (C3 · I) | → `/farm-management-software-kenya`, `/layer-…`, egg calc |
| 2 | **How to start a poultry farm in Ghana** (C2 · I · GH) | Broiler stocking density explained (C4 · I) | → `/…-ghana`, `/broiler-…`, broiler calc |
| 3 | **Dairy farming in Kenya: records & margins** (C5 · I · KE) | Egg production % (hen-day) explained (C3 · I) | → `/livestock-…`, `/…-kenya`, mortality calc |
| 4 | **Catfish farming in Nigeria: costs & setup** (C6 · I · NG) | Layer feeding programme by age (C3 · I) | → `/fish-…`, `/…-nigeria`, fish calc |

### Month 2 — Deepen enterprise clusters + accounting
| Wk | Anchor piece | Second piece | Internal links |
|---|---|---|---|
| 5 | **Tilapia farming profitability** (C6 · I) | Broiler growth curve & economic sell weight (C4 · I) | → `/fish-…`, fish calc; `/broiler-…`, broiler calc |
| 6 | **Farm cash-flow management for small farms** (C8 · I) | Pond water quality & prep (C6 · I) | → `/farm-accounting-…`; `/fish-…` |
| 7 | **Goat & sheep farming: records & costs** (C5 · I) | Pricing your farm produce (C8 · I) | → `/livestock-…` (or goat page if built) |
| 8 | **Maize record keeping & cost per hectare** (C7 · I · multi) | Preventing feed stock-outs (C9 · I) | → `/crop-…`, cost calc; `/farm-inventory-…` |

### Month 3 — Crops per market, benchmarks, decision/commercial
| Wk | Anchor piece | Second piece | Internal links |
|---|---|---|---|
| 9 | **Tomato farming records & margins (Kenya/Nigeria)** (C7 · I) | Tracking drugs & vaccine stock (C9 · I) | → `/crop-…`; `/farm-inventory-…` |
| 10 | **Typical farm benchmarks: FCR, mortality, cost-per-egg ranges** (C10 · I, *AI-search hub*) | Gross margin per crop (C7 · I) | → reporting page, all calcs |
| 11 | **How to choose farm software in [Nigeria/Kenya]** *(decision, honest)* (C1 · C) | Rice farming records (C7 · I) | → `/features`, verticals, country pages |
| 12 | **Farm management software for cooperatives** (C1/C5 · C) *(if product-fit confirmed)* | Managing a dairy herd's milk records (C5 · I) | → `/features`, `/pricing`, `/demo` |
| 13 | **Buffer / GSC-driven:** write the piece GSC shows as rising, OR an "AgriManagerX vs [top local competitor]" comparison | Refresh 2 oldest articles (add FAQ + calculator links) | per findings |

**New tools to interleave (not weekly content):** egg-production-forecast calculator (around Wk 2–3), break-even/gross-margin calculator (Wk 6–7), stocking-density calculator (Wk 5). Each ships with its own prerendered page + FAQ (your existing calculator pattern).

**Seasonality caveat [HYPOTHESIS]:** planting/harvest and festive poultry demand (e.g. December) vary by market — confirm timing in **Google Trends per country** and shift crop/poultry pieces to lead the local season by ~6–8 weeks.

---

## 10. Content for AI-powered search (GEO — Generative Engine Optimisation)

AI answer engines (Google AI Overviews, ChatGPT, Perplexity, Gemini) cite **extractable, specific, trustworthy** content. AgriManagerX is well-positioned (offline-first niche, calculators, structured FAQs, and a live `llms.txt`). Priorities:

1. **Lead every guide with a 40–60 word direct answer** ("**FCR = total feed ÷ live weight produced.** A broiler FCR of 1.5–1.8 is typical…") before the long-form body. LLMs lift these verbatim.
2. **Benchmarks hub with *honest ranges*** (§7 Tier B): FCR, mortality %, cost-per-egg, point-of-lay age — stated as *typical ranges* with a cited source or "varies by breed/management", **never invented precise stats**. This is a prime citation target and must stay truthful (ties to the audit's warning against fabricated numbers).
3. **Keep the calculators** — tools are disproportionately cited and linked by AI as "use this to calculate X". Add the Tier-A/B calculators.
4. **FAQ schema everywhere** (homepage now done; verticals/geo/calculators already have it) — Q&A is the most citation-friendly format.
5. **Comparison tables** (layers vs broilers ✅, catfish vs tilapia ✅, paper vs app ✅) — expand to "software selection criteria" and "enterprise profitability at a glance". Tables are highly extractable.
6. **Entity & E-E-A-T signals** (from the technical audit): populate `Organization.sameAs`, add named expert authors with bios, and consistent NAP — so engines trust and attribute the brand.
7. **Maintain `llms.txt`** (already generated from the route manifest) and keep it in sync as pages are added — a genuine differentiator few competitors have.
8. **Definitions/glossary** ("what is FCR / hen-day production / point of lay / gross margin") — short, standalone, interlinked; classic AI-answer surface.

---

## 11. Measurement & validation (attach real numbers before investing)

This is the step that converts [HYPOTHESIS] → fact. Do it before writing at volume:

1. **GSC → Performance → Queries** (last 6 months): export, then bucket queries into the 11 clusters. This reveals (a) which clusters already earn impressions, (b) pages ranking positions 5–20 (quick-win optimisations), (c) real query phrasings to use as primary keywords, and (d) country breakdowns for your 6 markets.
2. **GSC → Pages**: find pages with impressions but low CTR (title/meta rewrites) and the C1/C6/C8 cannibalisation pairs (two pages ranking for one query).
3. **Keyword tool** (GKP for volume ranges, or Ahrefs/SEMrush for difficulty): size the Tier-A missing pages and re-order §9 by real demand.
4. **Google Trends per country**: seasonality for the crop/poultry calendar; relative interest to prioritise markets.
5. **Local SERP checks** (per-country, via a local proxy/VPN): identify real competitors for the comparison pages (§7 Tier C) and gauge difficulty qualitatively.
6. **Analytics (already wired):** track `CTA Click`, `sign_up`, and the new **`demo_booked`** by landing-page cluster (Plausible/GA4) to see which clusters convert, not just rank. Feed that back into priority.

### KPIs (per the brief's objectives)
| KPI | Source | Cluster lens |
|---|---|---|
| Impressions, clicks, CTR, avg position | GSC | by cluster + by country |
| Organic sessions by landing page | GA4 / Plausible | vertical / country / calculator / guide |
| Country-level organic performance | GSC + GA4 | the 6 primary markets |
| Organic registrations | GA4 `sign_up` (organic) | which clusters convert |
| Qualified demo bookings | `demo_booked` (organic) | which clusters book demos |
| AI-search citations | manual spot-checks (ChatGPT/Perplexity/AI Overviews) | benchmarks, calculators, definitions |

---

## 12. 90-day priorities at a glance

1. **Validate against GSC first** (§11) — reorder everything by real demand.
2. **Localise 5 under-served markets** — country start-up guides (§9 Month 1), strengthen enterprise sections inside the 6 country pages (fixes C6).
3. **Close the layer & broiler content gaps** (Clusters 3–4) + ship 2–3 new calculators.
4. **Resolve C1 cannibalisation** via anchor-text discipline and downward links.
5. **Build the benchmarks hub + lead-answer format** for AI search (§10).
6. **Hold the line on quality** — no enterprise×country matrices, no city pages, no thin listicles. Depth over count.

*All search-demand statements herein are hypotheses pending the validation in §11. The page/keyword/link inventory is verified against the live codebase as of 24 Dec 2026.*
