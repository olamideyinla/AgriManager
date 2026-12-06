/**
 * The knowledge-centre content store.
 *
 * Scalable, data-driven CMS (same single-source pattern as the other SEO
 * phases): routes, prerender manifest, sitemap, category pages and related-article
 * links all derive from CATEGORIES + ARTICLES. Publishing an article = adding one
 * entry here.
 *
 * Deliberately seeded with a few genuinely useful long-form articles rather than
 * mass-produced filler. The wider 30-topic pipeline lives as editorial briefs in
 * docs/seo/article-briefs.md, to be written up to this same standard over time.
 * Category pages are only generated for categories that have ≥1 published
 * article, so there are never thin/empty category pages.
 *
 * Author byline is the editorial team (honest — this is first-party company
 * content); no named individuals are invented.
 */

export type ArticleCategorySlug =
  | 'poultry-farming'
  | 'livestock-farming'
  | 'fish-farming'
  | 'crop-farming'
  | 'farm-accounting'
  | 'farm-management'
  | 'agricultural-technology'
  | 'farm-profitability'

export type Category = {
  slug: ArticleCategorySlug
  name: string
  emoji: string
  description: string
}

export type ArticleBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'callout'; title: string; text: string; cta?: { label: string; to: string } }

export type Article = {
  slug: string
  category: ArticleCategorySlug
  title: string
  metaTitle: string
  metaDescription: string
  excerpt: string
  author: string
  datePublished: string // YYYY-MM-DD
  dateUpdated: string // YYYY-MM-DD
  readingMinutes: number
  body: ArticleBlock[]
  related: { label: string; to: string }[]
}

const AUTHOR = 'The AgriManagerX Team'

export const CATEGORIES: Category[] = [
  { slug: 'poultry-farming', name: 'Poultry Farming', emoji: '🐔', description: 'Practical guides on raising layers and broilers profitably — feed, health, production, and the numbers that matter.' },
  { slug: 'livestock-farming', name: 'Livestock Farming', emoji: '🐄', description: 'Managing cattle, pigs, and other livestock: health, breeding, feeding, and cost per head.' },
  { slug: 'fish-farming', name: 'Fish Farming', emoji: '🐟', description: 'Running catfish, tilapia, and other aquaculture enterprises profitably, pond by pond.' },
  { slug: 'crop-farming', name: 'Crop Farming', emoji: '🌾', description: 'Field operations, inputs, and harvest — getting more margin from every field and season.' },
  { slug: 'farm-accounting', name: 'Farm Accounting', emoji: '💰', description: 'Costing, pricing, cash flow, and bookkeeping built for how farms actually earn and spend.' },
  { slug: 'farm-management', name: 'Farm Management', emoji: '📋', description: 'Running the whole operation: records, labour, planning, and making decisions on real numbers.' },
  { slug: 'agricultural-technology', name: 'Agricultural Technology', emoji: '📱', description: 'Tools and technology that help small and mid-size farms work smarter — including offline-first mobile apps.' },
  { slug: 'farm-profitability', name: 'Farm Profitability', emoji: '📈', description: 'Turning a working farm into a profitable business: margins, cost control, and benchmarking.' },
]

export const ARTICLES: Article[] = [
  {
    slug: 'how-to-calculate-feed-conversion-ratio-poultry',
    category: 'poultry-farming',
    title: 'How to Calculate Feed Conversion Ratio (FCR) in Poultry Farming',
    metaTitle: 'How to Calculate Feed Conversion Ratio (FCR) in Poultry | AgriManagerX',
    metaDescription:
      'Learn how to calculate feed conversion ratio (FCR) in poultry, what a good FCR looks like, and practical ways to improve it — with a worked example.',
    excerpt:
      'Feed is the biggest cost in poultry. Feed conversion ratio tells you how efficiently that feed becomes saleable weight — here is how to calculate and improve it.',
    author: AUTHOR,
    datePublished: '2026-12-04',
    dateUpdated: '2026-12-04',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Feed is the single largest cost on almost every poultry farm — often 60 to 70 percent of the total cost of producing a bird. That makes feed conversion ratio (FCR) the most important efficiency number you can track. If you only measure one thing beyond mortality, measure this.' },
      { type: 'h2', text: 'What is feed conversion ratio?' },
      { type: 'p', text: 'Feed conversion ratio is the amount of feed it takes to produce a unit of live weight. It is a simple ratio, and because it is unitless it works in kilograms, pounds, or bags as long as you stay consistent.' },
      { type: 'p', text: 'The formula is: FCR = total feed consumed ÷ total live weight produced.' },
      { type: 'h3', text: 'A worked example' },
      { type: 'p', text: 'Say a broiler batch eats 3,200 kg of feed and the surviving birds weigh 2,000 kg in total at sale. The FCR is 3,200 ÷ 2,000 = 1.6. That means it took 1.6 kg of feed to put on each kilogram of live weight. The lower the number, the more efficient the flock.' },
      { type: 'callout', title: 'Try it with your own numbers', text: 'Enter your feed and live weight into the free FCR calculator to get your ratio instantly.', cta: { label: 'Open the FCR calculator', to: '/feed-conversion-ratio-calculator' } },
      { type: 'h2', text: 'What is a good FCR?' },
      { type: 'p', text: 'It depends on the breed, the age at sale, the climate, and your management. Commercial broilers often aim for an FCR somewhere in the region of 1.5 to 1.8, while layers are usually measured differently (feed per dozen eggs or per kilogram of egg mass). But the single most useful benchmark is your own trend: an FCR that is creeping up batch after batch is an early warning that something — feed quality, health, or management — is slipping.' },
      { type: 'h2', text: 'Seven ways to improve your FCR' },
      { type: 'ol', items: [
        'Use good-quality feed. Cheap feed that is poorly formulated or spoiled by aflatoxin raises FCR and can cost more per kilogram of weight gained, not less.',
        'Set feeder height and space correctly. Feed spilled on the floor still counts against your FCR but never becomes weight.',
        'Give constant access to clean water. Water intake drives feed intake and growth; a water problem shows up as a feed problem.',
        'Keep the house at the right temperature. Birds that are too hot or too cold waste energy on thermoregulation instead of growth.',
        'Stay on top of health. Subclinical disease and parasites quietly worsen FCR long before you see obvious sickness.',
        'Reduce mortality. Every bird that dies ate feed that produced no saleable weight, so lowering mortality directly improves batch FCR.',
        'Weigh regularly and track the trend. You cannot manage what you do not measure — sampling weight through the batch lets you catch a drift early.',
      ]},
      { type: 'h2', text: 'Why tracking FCR continuously beats a one-off calculation' },
      { type: 'p', text: 'Calculating FCR once at the end of a batch tells you how you did — after it is too late to change anything. The real value comes from watching it through the batch, so a drift from target shows up in days rather than at sale. That requires recording feed and weight as the work happens, ideally on a phone right in the house.' },
      { type: 'callout', title: 'Track FCR automatically', text: 'AgriManagerX calculates feed conversion live from your daily feed and weight records, so you see trends while you can still act on them.', cta: { label: 'See broiler farm management software', to: '/broiler-farm-management-software' } },
    ],
    related: [
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'Broiler production calculator', to: '/broiler-production-calculator' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: '7 ways to reduce feed costs', to: '/blog/how-to-reduce-feed-costs-on-your-farm' },
    ],
  },
  {
    slug: 'how-to-start-poultry-farm-nigeria',
    category: 'poultry-farming',
    title: 'How to Start a Poultry Farm in Nigeria: A Practical Step-by-Step Guide',
    metaTitle: 'How to Start a Poultry Farm in Nigeria (Step-by-Step) | AgriManagerX',
    metaDescription:
      'A practical guide to starting a poultry farm in Nigeria: choosing layers or broilers, capital, housing, sourcing chicks, biosecurity, records, and markets.',
    excerpt:
      'Poultry is one of the most accessible farming businesses in Nigeria — but margins are tight. Here is a practical, step-by-step way to start on the right footing.',
    author: AUTHOR,
    datePublished: '2026-12-04',
    dateUpdated: '2026-12-04',
    readingMinutes: 9,
    body: [
      { type: 'p', text: 'Poultry is one of the most popular ways into farming as a business in Nigeria, and for good reason: demand for eggs and chicken is steady, the cycle is short, and you can start at almost any scale. But margins are thin and feed prices move constantly, so the difference between a farm that grows and one that folds usually comes down to planning and record keeping. Here is a practical way to start.' },
      { type: 'h2', text: '1. Decide: layers or broilers?' },
      { type: 'p', text: 'Layers produce eggs over a long cycle (roughly 18 months of lay) and give you steady income once they come into production, but they tie up capital for longer before they pay back. Broilers finish in six to eight weeks and turn over cash quickly, but you are exposed to feed and day-old-chick prices every single cycle. Many new farmers start with one and add the other once they understand their costs. Be honest about your capital and your appetite for risk before choosing.' },
      { type: 'h2', text: '2. Write a simple business plan and know your capital' },
      { type: 'p', text: 'You do not need a 40-page document, but you do need the numbers: the cost of housing, day-old chicks or point-of-lay birds, feed to finish, medication, labour, and a buffer. Work out your expected cost per bird or per crate and your likely selling price before you spend anything. If the margin is thin on paper, it will be thinner in reality.' },
      { type: 'callout', title: 'Run the numbers first', text: 'Use the free broiler production calculator or poultry profitability calculator to pressure-test your plan before you place a single bird.', cta: { label: 'Open the poultry profitability calculator', to: '/poultry-farm-profitability-calculator' } },
      { type: 'h2', text: '3. Choose location and housing' },
      { type: 'p', text: 'Site the farm where you have access to water, reasonable security, and a route to market, but far enough from dense housing to manage smell and biosecurity. Housing does not have to be expensive, but it must give good ventilation, protection from rain and predators, and the right space per bird. Overcrowding is one of the most common and most costly mistakes new farms make.' },
      { type: 'h2', text: '4. Source good day-old chicks' },
      { type: 'p', text: 'Buy from a reputable hatchery. Cheap chicks of unknown health are a false economy — a weak start shows up as high early mortality and poor growth that no amount of good feed later can fix. Plan your order ahead; good hatcheries are often booked.' },
      { type: 'h2', text: '5. Plan feed and biosecurity' },
      { type: 'p', text: 'Feed will be your biggest cost, so secure a reliable supply of quality feed and store it properly — damp or aflatoxin-affected feed will wreck both health and feed conversion. Set a vaccination schedule appropriate to your area and stick to it, and control who and what enters your houses. Biosecurity is cheaper than an outbreak.' },
      { type: 'h2', text: '6. Keep records from day one' },
      { type: 'p', text: 'This is where most small farms lose money invisibly. Record feed, mortality, eggs or weight, and every cost from the first day. Without records you cannot know your real cost per crate or per bird, you cannot spot a problem early, and you cannot get a loan when you want to expand. Records do not have to mean paper — an offline-first phone app keeps working through power cuts and weak network.' },
      { type: 'callout', title: 'Built for farms like yours', text: 'AgriManagerX is farm management software made for Nigerian poultry farms — prices in Naira, works offline, free to start.', cta: { label: 'See farm management software for Nigeria', to: '/farm-management-software-nigeria' } },
      { type: 'h2', text: '7. Line up your market' },
      { type: 'p', text: 'Know who will buy your eggs or birds before they are ready. Build relationships with egg distributors, retailers, or restaurants early, and keep good records of quality and supply — buyers trust a farm that can show its history.' },
      { type: 'h2', text: 'Common mistakes to avoid' },
      { type: 'ul', items: [
        'Starting too big before you understand your costs.',
        'Buying cheap chicks or cheap feed to save money up front.',
        'Overcrowding houses to raise more birds per square metre.',
        'Skipping vaccinations or biosecurity when things seem fine.',
        'Keeping no records, so problems and losses stay invisible until it is too late.',
      ]},
    ],
    related: [
      { label: 'Farm management software for Nigeria', to: '/farm-management-software-nigeria' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'How to calculate FCR in poultry', to: '/blog/how-to-calculate-feed-conversion-ratio-poultry' },
    ],
  },
  {
    slug: 'how-to-reduce-feed-costs-on-your-farm',
    category: 'farm-profitability',
    title: '7 Practical Ways to Reduce Feed Costs on Your Farm',
    metaTitle: '7 Practical Ways to Reduce Feed Costs on Your Farm | AgriManagerX',
    metaDescription:
      'Feed is the biggest cost on most farms. Seven practical, proven ways to cut feed costs without hurting production — from buying smart to cutting waste and shrinkage.',
    excerpt:
      'Feed is usually 60–70% of production cost. Cutting it even a few percent flows straight to your bottom line — here are seven practical ways to do it.',
    author: AUTHOR,
    datePublished: '2026-12-04',
    dateUpdated: '2026-12-04',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'On most livestock, poultry, and fish farms, feed is the largest single cost — frequently 60 to 70 percent of the total. That is also where the opportunity is: a saving of just a few percent on your biggest cost flows straight to the bottom line, often doing more for profit than a bigger saving on a smaller expense. Here are seven practical ways to reduce feed costs without hurting production.' },
      { type: 'h2', text: '1. Buy quality, not just cheap' },
      { type: 'p', text: 'The cheapest feed is rarely the cheapest cost per kilogram of weight gained. Poorly formulated or spoiled feed raises your feed conversion ratio, so you buy more of it to reach the same weight. Judge feed on cost per unit of output, not cost per bag.' },
      { type: 'h2', text: '2. Buy right — bulk, timing, and storage' },
      { type: 'p', text: 'Where cash flow allows, buying feed in bulk or ahead of price rises can lower your unit cost. But only if you can store it properly: feed spoiled by damp, pests, or aflatoxin is money thrown away, and contaminated feed damages health and growth as well. Good storage is part of good buying.' },
      { type: 'h2', text: '3. Cut physical feed waste' },
      { type: 'p', text: 'Feed spilled on the floor still costs you but never becomes weight or eggs. Set feeder height to the birds’ back level, avoid overfilling, and maintain feeders so they do not leak. In many houses, fixing feeder management alone recovers a noticeable share of feed.' },
      { type: 'h2', text: '4. Improve feed conversion' },
      { type: 'p', text: 'Everything that improves FCR lowers feed cost per unit of output: clean water, correct temperature, good health, and the right feed for each growth stage. Track FCR through the batch so a drift shows up early.' },
      { type: 'callout', title: 'Know your FCR', text: 'Use the free feed conversion ratio calculator to see how efficiently your feed becomes weight.', cta: { label: 'Open the FCR calculator', to: '/feed-conversion-ratio-calculator' } },
      { type: 'h2', text: '5. Reduce mortality' },
      { type: 'p', text: 'Every animal that dies has eaten feed that produced nothing to sell. Lowering mortality through good husbandry and biosecurity directly reduces your effective feed cost per saleable unit — one of the most overlooked feed savings there is.' },
      { type: 'h2', text: '6. Control inventory and expiry' },
      { type: 'p', text: 'Running out of feed forces expensive emergency purchases at a premium; overbuying risks spoilage and expiry. Tracking stock levels with reorder points keeps you buying on a normal schedule at a normal price, and flags feed before it goes off.' },
      { type: 'callout', title: 'Stop the emergency feed runs', text: 'AgriManagerX tracks feed stock with low-stock alerts and expiry dates, so you reorder on time at the right price.', cta: { label: 'See farm inventory management software', to: '/farm-inventory-management-software' } },
      { type: 'h2', text: '7. Close the gap on shrinkage' },
      { type: 'p', text: 'Feed that leaves the store but cannot be accounted for against a flock, field, or pond is pure loss. Recording every issue of feed against what used it makes shrinkage visible — and visibility is usually enough to shrink it.' },
      { type: 'h2', text: 'The common thread: measurement' },
      { type: 'p', text: 'Every one of these savings depends on knowing your numbers — your FCR, your mortality, your feed stock, and your cost per unit. Farms that track these continuously catch problems while they are still small and cheap to fix.' },
    ],
    related: [
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'How to calculate FCR in poultry', to: '/blog/how-to-calculate-feed-conversion-ratio-poultry' },
    ],
  },
  {
    slug: 'farm-record-keeping-guide',
    category: 'farm-management',
    title: 'Farm Record Keeping: What to Track and Why It Matters',
    metaTitle: 'Farm Record Keeping: What to Track and Why It Matters | AgriManagerX',
    metaDescription:
      'A practical guide to farm record keeping: what to track (production, health, feed, finance, labour), why it matters for profit and loans, and how to start.',
    excerpt:
      'Good records are the difference between running a farm and guessing at one. Here is exactly what to track, why it matters, and how to start without drowning in paper.',
    author: AUTHOR,
    datePublished: '2026-12-04',
    dateUpdated: '2026-12-04',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Ask a farmer whether last month was profitable and you often get a feeling, not a figure. Good record keeping turns that feeling into fact — and facts are what let you fix problems early, price your produce correctly, and convince a lender you are worth backing. Here is what to track and why it matters.' },
      { type: 'h2', text: 'Why records matter' },
      { type: 'ul', items: [
        'Decisions: you cannot improve cost per bird, cost per litre, or cost per crate if you do not know what it is.',
        'Early warning: a mortality spike or a feed-conversion drift shows up in records days before it becomes a crisis.',
        'Finance: banks, cooperatives, and investors fund farms that can show a credible history, not a shoebox of receipts.',
        'Buyers and traceability: good records build trust with buyers and prove the history of what you are selling.',
      ]},
      { type: 'h2', text: 'What to track' },
      { type: 'h3', text: 'Production' },
      { type: 'p', text: 'Daily output for each enterprise: eggs collected, weight gain, milk yield, or harvest per field. This is the heartbeat of the farm and the basis of every efficiency number.' },
      { type: 'h3', text: 'Health and mortality' },
      { type: 'p', text: 'Mortality with cause, treatments given, and vaccination dates. Patterns in this data are often the first sign of a problem worth acting on.' },
      { type: 'h3', text: 'Feed and inventory' },
      { type: 'p', text: 'Feed used, stock on hand, and what was issued to which flock, field, or pond. This underpins feed conversion and reveals shrinkage.' },
      { type: 'h3', text: 'Finance' },
      { type: 'p', text: 'Every sale and every expense, tagged to the enterprise it belongs to, so you can see profit and loss per flock or field rather than just a farm-wide blur.' },
      { type: 'h3', text: 'Labour' },
      { type: 'p', text: 'Who did what, and what you pay them. Labour is a real cost and often a source of avoidable loss when it is untracked.' },
      { type: 'h2', text: 'Paper, spreadsheets, or an app?' },
      { type: 'p', text: 'Paper is simple but hard to add up and easy to lose. Spreadsheets add up but rarely get filled in reliably by the people doing the work. A purpose-built app wins when it is easy enough that records get made where the work happens — in the pen, the field, or at the pond. The best record is the one that actually gets entered.' },
      { type: 'callout', title: 'Records that work offline', text: 'AgriManagerX turns daily entries into live cost and profit per enterprise, and keeps working with no signal — so your records are complete because entering them is easy.', cta: { label: 'See farm production reporting software', to: '/farm-production-reporting-software' } },
      { type: 'h2', text: 'How to start without drowning' },
      { type: 'ol', items: [
        'Start with the essentials: daily production, mortality, feed, and cash in and out.',
        'Make entry a routine at a fixed time each day, done by the person closest to the work.',
        'Review weekly — look at trends, not just totals.',
        'Add more detail once the basics are a habit.',
      ]},
    ],
    related: [
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
      { label: 'Is catfish farming profitable?', to: '/blog/is-catfish-farming-profitable' },
    ],
  },
  {
    slug: 'is-catfish-farming-profitable',
    category: 'fish-farming',
    title: 'Is Catfish Farming Profitable? How to Run the Numbers',
    metaTitle: 'Is Catfish Farming Profitable? How to Run the Numbers | AgriManagerX',
    metaDescription:
      'Is catfish farming profitable? Learn the real cost drivers — fingerlings, feed, FCR, mortality — and how to calculate your cost per kilo and break-even price.',
    excerpt:
      'Catfish farming can be profitable — or quietly lose money — depending on a few key numbers. Here is how to work out your real cost per kilo and break-even.',
    author: AUTHOR,
    datePublished: '2026-12-04',
    dateUpdated: '2026-12-04',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Catfish farming has a reputation for good returns, and it can deliver them — but it can also lose money quietly when feed conversion slips or survival is poor. Profitability comes down to a handful of numbers you can estimate before you stock a single fingerling. Here is how to run them.' },
      { type: 'h2', text: 'The main cost drivers' },
      { type: 'p', text: 'Two costs dominate a catfish enterprise: feed and fingerlings. Feed is usually the largest, and because fish are fed to a feed conversion ratio, a worse FCR means more feed to reach the same weight. Fingerling cost and survival rate set how many fish you actually get to harvest. Everything else — water, labour, medication, energy — matters but rarely swings the result as much as these.' },
      { type: 'h2', text: 'Working out your cost per kilo' },
      { type: 'p', text: 'Start from how many fingerlings you stock and your expected survival rate. Multiply surviving fish by your target harvest weight to get total weight. Multiply total weight by your FCR to get the feed you will need, and by the feed price to get feed cost. Add fingerling cost and other costs, then divide the total by total weight. That is your cost per kilogram — your break-even price.' },
      { type: 'h3', text: 'A quick example' },
      { type: 'p', text: 'Stock 2,000 fingerlings at 85% survival and you harvest about 1,700 fish. At 0.8 kg each that is 1,360 kg. At an FCR of 1.6 you will need roughly 2,176 kg of feed. Add feed, fingerling, and other costs, divide by 1,360 kg, and you have a cost per kilo you can compare directly against the market price.' },
      { type: 'callout', title: 'Do this in seconds', text: 'The free fish farming profitability calculator runs this whole projection for you — just enter your numbers.', cta: { label: 'Open the fish farming calculator', to: '/fish-farming-profitability-calculator' } },
      { type: 'h2', text: 'What makes the difference between profit and loss' },
      { type: 'ul', items: [
        'Feed conversion: a drift from 1.5 to 1.9 on the same feed can halve your margin. Track it per pond.',
        'Survival: fingerling losses early in the cycle cut your harvest weight and raise cost per kilo.',
        'Feeding discipline: over- and under-feeding both hurt — the first wastes feed, the second slows growth.',
        'Harvest timing and size: selling at the right size for your market protects your price.',
      ]},
      { type: 'h2', text: 'The case for tracking each pond separately' },
      { type: 'p', text: 'Two ponds stocked the same week can perform very differently. If you only look at the farm as a whole, a good pond hides a poor one. Tracking feed, growth, and mortality per pond shows you exactly where the margin is being made or lost — while you can still do something about it.' },
      { type: 'callout', title: 'Manage every pond as its own business', text: 'AgriManagerX tracks stocking, feed, growth, and cost per kilo per pond, so you always know which ponds are paying.', cta: { label: 'See fish farm management software', to: '/fish-farm-management-software' } },
    ],
    related: [
      { label: 'Fish farming profitability calculator', to: '/fish-farming-profitability-calculator' },
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: '7 ways to reduce feed costs', to: '/blog/how-to-reduce-feed-costs-on-your-farm' },
    ],
  },
  {
    slug: 'cost-per-litre-of-milk-dairy',
    category: 'livestock-farming',
    title: 'How to Calculate Cost Per Litre of Milk on a Small Dairy',
    metaTitle: 'Cost Per Litre of Milk: How to Calculate It on a Small Dairy | AgriManagerX',
    metaDescription:
      'Learn how to calculate your cost per litre of milk, why it decides whether a dairy is profitable, and the practical levers that bring it down — cow by cow.',
    excerpt:
      'For a zero-grazing dairy, feed is the margin. If you do not know your cost per litre, you cannot know whether a cow — or the whole herd — is making money.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'A dairy cow can look productive and still lose money if the feed to produce each litre costs more than the price you are paid for it. On a zero-grazing or semi-zero-grazing farm, feed is the single biggest cost, so cost per litre is the number that actually tells you whether the dairy is a business or a hobby. Here is how to work it out and bring it down.' },
      { type: 'h2', text: 'The formula' },
      { type: 'p', text: 'Cost per litre = total cost over a period ÷ total litres produced in the same period.' },
      { type: 'p', text: 'Include every cost that period: feed and fodder, labour, veterinary and medication, water and energy, and a share of other running costs. Then divide by the litres you sold or used. Compare that figure against the price your buyer or cooperative pays — the gap is your margin per litre.' },
      { type: 'h3', text: 'A quick example' },
      { type: 'p', text: 'If a small herd costs a total of 150,000 over a month (feed, labour, vet, and other) and produces 12,000 litres, the cost per litre is 12.5. If the cooperative pays 35 per litre, there is a healthy margin. If it pays 11, the dairy is losing money on every litre — and no amount of volume fixes that.' },
      { type: 'callout', title: 'Add up your running costs fast', text: 'Use the free farm operating cost calculator to total feed, labour, vet, and energy and get a cost per unit.', cta: { label: 'Open the operating cost calculator', to: '/farm-operating-cost-calculator' } },
      { type: 'h2', text: 'Why you should track it per cow, not just per herd' },
      { type: 'p', text: 'A herd average hides the truth. In most dairies a few cows produce well below what they eat, dragging down the whole herd while the strong cows subsidise them. Tracking feed and yield per cow shows you exactly which animals cost more per litre than they return — the basis for culling and breeding decisions that lift the whole herd.' },
      { type: 'h2', text: 'Four levers that lower cost per litre' },
      { type: 'ol', items: [
        'Feed smarter, not just cheaper: balance the ration so every kilogram of feed produces more milk. Poor-quality feed can raise cost per litre even when it looks cheaper per bag.',
        'Cull or dry off chronic low performers: a cow consistently below the herd on yield-per-feed is a recurring loss.',
        'Improve herd health and fertility: mastitis, long calving intervals, and missed treatments all quietly raise cost per litre.',
        'Record daily: you cannot manage per-cow economics from memory — the farms that lower cost per litre are the ones that measure it.',
      ]},
      { type: 'callout', title: 'See cost per litre, cow by cow', text: 'AgriManagerX tracks feed, health, and milk per animal, so cost per litre and margin are visible for every cow — not just the herd.', cta: { label: 'See cattle & livestock management software', to: '/livestock-management-software' } },
    ],
    related: [
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
      { label: 'Farm management software in Kenya', to: '/farm-management-software-kenya' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'cost-per-hectare-crop-farming',
    category: 'crop-farming',
    title: 'How to Calculate Cost Per Hectare for Any Crop',
    metaTitle: 'How to Calculate Cost Per Hectare (and Why It Matters) | AgriManagerX',
    metaDescription:
      'Learn how to calculate cost per hectare for any crop, what to include, and how tracking cost and yield per field shows which fields actually make money.',
    excerpt:
      'You spend on seed, fertiliser, labour, and fuel all season and only find out at harvest if it paid off. Cost per hectare — tracked per field — tells you sooner.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Crop farming spreads its costs across a whole season and only reveals the result at harvest. Cost per hectare is how you turn that long gamble into something you can measure and compare — field by field, season by season — instead of hoping it worked out.' },
      { type: 'h2', text: 'What goes into cost per hectare' },
      { type: 'ul', items: [
        'Seed or planting material',
        'Fertiliser and soil amendments',
        'Crop protection (herbicides, pesticides, fungicides)',
        'Labour — land prep, planting, weeding, spraying, harvest',
        'Machinery and fuel (or hire costs)',
        'Irrigation, transport, and other field costs',
      ]},
      { type: 'p', text: 'Cost per hectare = total of these costs for a field ÷ the field’s area in hectares. Set it against the field’s revenue (yield × price) and you have margin per hectare — the number that lets you compare one field, crop, or season against another on equal terms.' },
      { type: 'callout', title: 'Total your field costs quickly', text: 'The free farm operating cost calculator adds up your input categories and gives cost per unit of output.', cta: { label: 'Open the operating cost calculator', to: '/farm-operating-cost-calculator' } },
      { type: 'h2', text: 'Why per-field beats a whole-farm average' },
      { type: 'p', text: 'A farm-wide cost per hectare hides your best and worst fields. Two maize fields can return very differently once you account for a re-spray after a missed window, heavier fertiliser on poorer soil, or a longer haul to market. Costing each field separately shows you where the margin is really made — and where next season’s plan needs to change.' },
      { type: 'h2', text: 'How to track it without the end-of-season guesswork' },
      { type: 'p', text: 'The farms that know their cost per hectare record activities and inputs against each field as the season runs — every bag of fertiliser and litre of chemical tied to the field it went on. Then cost and yield per hectare are ready the moment the harvest is in, not reconstructed from memory months later.' },
      { type: 'callout', title: 'Cost and yield, per field', text: 'AgriManagerX logs every activity and input per field and compares it against the harvest, so you see margin per hectare as the season builds.', cta: { label: 'See crop farm management software', to: '/crop-farm-management-software' } },
    ],
    related: [
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: '7 ways to reduce feed costs', to: '/blog/how-to-reduce-feed-costs-on-your-farm' },
    ],
  },
  {
    slug: 'farm-loan-records-lenders-want',
    category: 'farm-accounting',
    title: 'Getting a Farm Loan: What Records Lenders Actually Want',
    metaTitle: 'Getting a Farm Loan: What Records Lenders Want | AgriManagerX',
    metaDescription:
      'What banks, cooperatives, and agri-lenders look for before funding a farm — and how to build the production and financial records that get a yes.',
    excerpt:
      'Farm credit rarely turns on the farm itself — it turns on whether you can show a credible history. Here is exactly what lenders want and how to prepare it.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Many good farms are turned down for finance not because the farm is weak, but because the owner cannot show it. Banks, cooperatives, microfinance lenders, and agri-schemes fund farms that can demonstrate a credible, consistent track record. The good news: those records are the same ones that help you run the farm better anyway.' },
      { type: 'h2', text: 'What lenders look for' },
      { type: 'ul', items: [
        'A production history: consistent records of what you produced and sold over time, not just a good month.',
        'Profit and loss — ideally per enterprise, so the lender sees which parts of the farm make money.',
        'Cash flow: money in and money out, so they can see you can service repayments.',
        'Costs and margins: your cost per bird, per litre, per crate, or per hectare, showing you understand your own economics.',
        'Assets and stock: what the farm owns and holds.',
      ]},
      { type: 'h2', text: 'The problem with a shoebox of receipts' },
      { type: 'p', text: 'A pile of receipts and a notebook is not a record a lender can assess. It cannot be verified, summarised, or trusted, and assembling it into something presentable the week before an application is stressful and rarely convincing. Lenders back farms that look like businesses.' },
      { type: 'h2', text: 'How to build a lender-ready history' },
      { type: 'ol', items: [
        'Record production and finances continuously — daily, as the work happens — so the history is real, not reconstructed.',
        'Tag income and expenses to each enterprise, so profit and loss can be shown per flock, herd, or field.',
        'Keep it exportable: you want to hand over a clean report, not a box.',
        'Start now: a lender wants months of history, so the best time to begin recording is well before you need the loan.',
      ]},
      { type: 'callout', title: 'Walk in with real numbers', text: 'AgriManagerX turns your daily records into exportable financial reports and a loan-readiness view built for presenting your farm to a lender.', cta: { label: 'See farm accounting software', to: '/farm-accounting-software' } },
      { type: 'p', text: 'Whether you farm in Nigeria, Kenya, or anywhere else, the principle is the same: the farm that can show its numbers is the farm that gets funded.' },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Farm management software in Nigeria', to: '/farm-management-software-nigeria' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'choosing-farm-management-software-checklist',
    category: 'agricultural-technology',
    title: 'Choosing Farm Management Software: A Practical Buyer’s Checklist',
    metaTitle: 'Choosing Farm Management Software: A Buyer’s Checklist | AgriManagerX',
    metaDescription:
      'A practical checklist for choosing farm management software: enterprise fit, offline-first, local-currency pricing, ease for workers, reporting, and a free tier.',
    excerpt:
      'Farm software is only useful if your team actually uses it and it fits how your farm runs. Here is a practical checklist for choosing the right one.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'The best farm management software is not the one with the longest feature list — it is the one your team actually uses every day and that fits how your farm really operates. Before you commit, run any option through this checklist.' },
      { type: 'h2', text: 'The checklist' },
      { type: 'h3', text: '1. Does it fit your enterprises?' },
      { type: 'p', text: 'Poultry, fish, cattle, pigs, and crops are run and measured differently. Software built for one may not record the others well. If you run a mixed farm, make sure it handles every enterprise on one account.' },
      { type: 'h3', text: '2. Does it work offline?' },
      { type: 'p', text: 'Farms do not have reliable internet in every pen, pond, or field, and power is not guaranteed. Offline-first software lets your team record where the work happens and syncs when a connection returns. If it needs constant internet, records will not get made.' },
      { type: 'h3', text: '3. Is it priced and billed in your currency?' },
      { type: 'p', text: 'Pricing shown and charged in your local currency avoids nasty exchange-rate surprises and makes the cost easy to judge against your margins.' },
      { type: 'h3', text: '4. Can your workers actually use it?' },
      { type: 'p', text: 'The person entering data is often not the owner. If entry is not fast and simple on an ordinary phone, records will be incomplete — and incomplete records are worse than none.' },
      { type: 'h3', text: '5. Does it turn records into decisions?' },
      { type: 'p', text: 'Look for live cost per unit, feed conversion, mortality, and profit per enterprise — and exportable reports for buyers and lenders. Data entry only pays off if it becomes insight.' },
      { type: 'h3', text: '6. Is there a free tier to try it?' },
      { type: 'p', text: 'You should be able to prove it works on your own farm before paying. A genuine free plan lets you test the fit with no risk.' },
      { type: 'callout', title: 'AgriManagerX checks every box', text: 'Built for poultry, fish, livestock, and crops; offline-first; priced in your local currency; fast on any phone; free to start.', cta: { label: 'See the features', to: '/features' } },
      { type: 'p', text: 'Whatever you choose, pick the tool your team will use in the field tomorrow — not the one with the most impressive demo.' },
    ],
    related: [
      { label: 'All features', to: '/features' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'layers-vs-broilers-which-is-more-profitable',
    category: 'poultry-farming',
    title: 'Layers vs Broilers: Which Is More Profitable?',
    metaTitle: 'Layers vs Broilers: Which Is More Profitable? | AgriManagerX',
    metaDescription:
      'Layers or broilers? Compare cash flow, capital, risk, and margin drivers to decide which poultry enterprise fits your farm — with the numbers to back it up.',
    excerpt:
      'Layers and broilers are both poultry, but they are different businesses — different cash flow, capital, and risk. Here is how to decide which fits your farm.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Layers and broilers are both poultry, but as businesses they behave very differently. Choosing between them — or deciding which to start with — is less about which is "more profitable" in the abstract and more about which fits your capital, your appetite for risk, and your market. Here is how the two compare.' },
      { type: 'h2', text: 'The core difference: cash flow and time' },
      { type: 'p', text: 'Broilers finish in roughly six to eight weeks, so they turn capital over quickly and give you frequent chances to bank a margin — or a loss. Layers tie up capital for months before point of lay, then pay back steadily over a long laying cycle. Broilers are a series of short sprints; layers are a marathon with a slow start.' },
      { type: 'h2', text: 'Capital and time to return' },
      { type: 'ul', items: [
        'Broilers: lower capital per cycle, faster return, but you are exposed to day-old-chick and feed prices every single cycle.',
        'Layers: more capital tied up for longer before income starts, but steadier cash flow once the flock is in lay.',
      ]},
      { type: 'h2', text: 'Risk profile' },
      { type: 'p', text: 'Broiler margins can be thin and swing with feed and market prices; a bad cycle hurts quickly, but you recover quickly too. A layer flock spreads risk over a long cycle, but a disease outbreak or a sustained drop in egg prices mid-cycle is harder to escape because the capital is already committed.' },
      { type: 'h2', text: 'What drives margin in each' },
      { type: 'p', text: 'For broilers it is feed conversion and the sell point — the cost of feed to add the last kilogram versus its value. For layers it is laying percentage held across the cycle and cost per crate as the flock ages. In both, feed is the dominant cost and mortality is the silent killer of margin.' },
      { type: 'callout', title: 'Test both on your numbers', text: 'Use the free poultry profitability calculator (and the broiler production calculator) to compare likely returns with your own prices before you commit.', cta: { label: 'Open the poultry profitability calculator', to: '/poultry-farm-profitability-calculator' } },
      { type: 'h2', text: 'So which should you choose?' },
      { type: 'p', text: 'If you need quicker cash flow and can manage frequent buying and selling, broilers suit you. If you have the capital to wait and want steadier income, layers do. Many farms run both to balance the fast turnover of broilers against the steady income of layers — and manage them on one system so the economics of each are always clear.' },
      { type: 'callout', title: 'Run both on one account', text: 'AgriManagerX tracks layer and broiler flocks side by side, each with the right records and live cost per bird or per crate.', cta: { label: 'See poultry farm management software', to: '/poultry-farm-management-software' } },
    ],
    related: [
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
      { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'How to price a crate of eggs', to: '/blog/how-to-price-a-crate-of-eggs' },
    ],
  },
  {
    slug: 'how-to-price-a-crate-of-eggs',
    category: 'poultry-farming',
    title: 'How to Price a Crate of Eggs for Profit',
    metaTitle: 'How to Price a Crate of Eggs for Profit | AgriManagerX',
    metaDescription:
      'Pricing eggs without knowing your cost loses money quietly. Learn how to price a crate of eggs for profit — starting from your real cost per crate.',
    excerpt:
      'If you price a crate of eggs below what it costs you to produce, you lose money on every crate — often without noticing. Here is how to price for profit.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Plenty of egg farmers price by looking at what the next farm charges. The problem: if your cost of production is higher than that price, you lose money on every crate — quietly, until the losses pile up. Pricing for profit starts with one number you control: your cost per crate.' },
      { type: 'h2', text: 'Step 1: know your cost per crate' },
      { type: 'p', text: 'Add up the feed, labour, medication, energy, packaging, and other costs for a period, and divide by the crates produced. That is your break-even price — the floor below which every crate is a loss. (A crate is taken here as 30 eggs.)' },
      { type: 'callout', title: 'Work out your cost per crate', text: 'The free cost per crate of eggs calculator turns your period costs and egg output into cost per crate and cost per egg.', cta: { label: 'Open the cost per crate calculator', to: '/cost-per-crate-of-eggs-calculator' } },
      { type: 'h2', text: 'Step 2: add a target margin' },
      { type: 'p', text: 'Your selling price should be cost per crate plus the margin you need to make the enterprise worthwhile and to cushion against feed-price rises. A margin set on top of a known cost is a decision; a price copied from a neighbour is a guess.' },
      { type: 'h2', text: 'Step 3: account for grading and seasonality' },
      { type: 'p', text: 'If you grade eggs, larger grades command more and should be priced accordingly. Egg prices also swing seasonally; knowing your cost per crate lets you judge when a market price is genuinely good and when it is below your floor and not worth chasing.' },
      { type: 'h2', text: 'A quick example' },
      { type: 'p', text: 'If your cost per crate is 85% of the prevailing market price, you have a thin but real margin — and you know a 10% feed-price rise could wipe it out, so you plan for that. If your cost per crate is above the market price, no volume fixes it; you need to cut cost (usually feed efficiency and mortality) before you expand.' },
      { type: 'callout', title: 'Keep cost per crate live', text: 'AgriManagerX calculates cost per crate continuously from your feed and collection records, so your pricing always rests on a current number.', cta: { label: 'See layer farm management software', to: '/layer-farm-management-software' } },
    ],
    related: [
      { label: 'Cost per crate of eggs calculator', to: '/cost-per-crate-of-eggs-calculator' },
      { label: 'Egg production calculator', to: '/egg-production-calculator' },
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
      { label: 'Layers vs broilers: which is more profitable?', to: '/blog/layers-vs-broilers-which-is-more-profitable' },
    ],
  },
  {
    slug: 'profit-and-loss-by-enterprise',
    category: 'farm-accounting',
    title: 'Profit and Loss by Enterprise: Why Farm-Wide Totals Lie',
    metaTitle: 'Profit and Loss by Enterprise: Why Farm Totals Lie | AgriManagerX',
    metaDescription:
      'A profitable farm can hide a loss-making enterprise. Learn why profit and loss per enterprise — not a farm-wide total — is how you find and fix the leak.',
    excerpt:
      'A farm that looks profitable overall can be carrying an enterprise that loses money every month. Only per-enterprise profit and loss reveals it.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Ask most farmers if the farm made money last month and they will quote one number — the farm as a whole. That number can be dangerously misleading, because it blends enterprises that make money with ones that quietly lose it.' },
      { type: 'h2', text: 'The hidden-loss problem' },
      { type: 'p', text: 'Imagine a farm running layers and broilers. Overall it shows a modest profit, so everything seems fine. But split the numbers by enterprise and the broilers are strongly profitable while the layers are losing money every month — the broilers are subsidising the layers. The farm-wide total hid a problem that, once seen, is fixable.' },
      { type: 'h2', text: 'Why it happens' },
      { type: 'p', text: 'General bookkeeping tracks money in and out for the whole business. It does not know what a flock, a field, or a herd is, so it cannot tell you which one is the drag. You end up managing a blur instead of the parts.' },
      { type: 'h2', text: 'How per-enterprise P&L works' },
      { type: 'p', text: 'The fix is to tag every sale and every expense to the enterprise it belongs to — this feed to that flock, this sale from that field — so revenue and cost roll up per enterprise as well as farm-wide. Input costs recorded against an enterprise (feed, medicine, stock) flow in automatically. Then you can see, each month, exactly which enterprises earn and which cost.' },
      { type: 'callout', title: 'See profit and loss per flock, field, and herd', text: 'AgriManagerX tags income and expenses to each enterprise, so you get profit and loss per enterprise and farm-wide — not just a blended total.', cta: { label: 'See farm accounting software', to: '/farm-accounting-software' } },
      { type: 'h2', text: 'The payoff' },
      { type: 'p', text: 'Per-enterprise P&L turns vague worry into specific action: fix the losing enterprise, expand the winning one, or drop what cannot be fixed. It is also exactly what a lender wants to see — proof you understand which parts of the farm make money.' },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Getting a farm loan: what records lenders want', to: '/blog/farm-loan-records-lenders-want' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
    ],
  },
  {
    slug: 'why-offline-first-matters-farm-software',
    category: 'agricultural-technology',
    title: 'Why Offline-First Matters for Farm Software',
    metaTitle: 'Why Offline-First Matters for Farm Software | AgriManagerX',
    metaDescription:
      'Farms do not have reliable internet or power in every pen, pond, and field. Here is why offline-first farm software is the difference between complete records and gaps.',
    excerpt:
      'Software that needs constant internet fails exactly where farm records are made — in the pen, the pond, the field. Offline-first is why the records actually get entered.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'A lot of farm software assumes a reliable internet connection. Farms do not have one. Coverage drops in the back field, the poultry house has no Wi-Fi, and the power is not guaranteed. Software that stops working without a connection fails at exactly the moment and place where records need to be made — so the records do not get made.' },
      { type: 'h2', text: 'What offline-first actually means' },
      { type: 'p', text: 'Offline-first means the app works fully without a connection: your team records feed, mortality, eggs, weights, and activities on their phones wherever the work happens, and the data is stored on the device. When a connection returns, everything syncs automatically. The internet becomes a convenience for syncing, not a requirement for working.' },
      { type: 'h2', text: 'Why it decides whether records are complete' },
      { type: 'p', text: 'The best record is the one that actually gets entered. If a worker has to walk back to a spot with signal, or wait until evening, records get delayed, batched from memory, or skipped. Offline entry at the point of work is what makes records complete — and complete records are the whole point of farm software.' },
      { type: 'h2', text: 'Real conditions it handles' },
      { type: 'ul', items: [
        'Weak or no mobile coverage in fields, pens, and ponds.',
        'Power cuts and load-shedding that would otherwise interrupt work.',
        'Affordable phones and limited data — records are stored locally and sync efficiently.',
      ]},
      { type: 'callout', title: 'Built offline-first', text: 'AgriManagerX records everything offline and syncs when a connection returns — so your data is complete because entering it is easy, wherever the work happens.', cta: { label: 'See all features', to: '/features' } },
      { type: 'p', text: 'For farms in regions where connectivity and power are not guaranteed, offline-first is not a nice-to-have — it is the feature that determines whether the software works at all.' },
    ],
    related: [
      { label: 'All features', to: '/features' },
      { label: 'Farm management software in Nigeria', to: '/farm-management-software-nigeria' },
      { label: 'Farm management software in South Africa', to: '/farm-management-software-south-africa' },
      { label: 'Choosing farm management software: a buyer’s checklist', to: '/blog/choosing-farm-management-software-checklist' },
    ],
  },
  {
    slug: 'break-even-analysis-livestock-enterprise',
    category: 'farm-profitability',
    title: 'Break-Even Analysis for a Livestock Enterprise',
    metaTitle: 'Break-Even Analysis for a Livestock Enterprise | AgriManagerX',
    metaDescription:
      'Learn how to run a break-even analysis for a poultry, pig, or livestock enterprise — break-even price and volume — so you know a batch pays before you start it.',
    excerpt:
      'Break-even analysis tells you the price and the volume at which an enterprise stops losing and starts earning — before you commit the money.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Break-even analysis answers a simple, powerful question: at what point does this enterprise stop losing money and start making it? Run it before you place a batch and you turn a gamble into a decision.' },
      { type: 'h2', text: 'Fixed vs variable costs' },
      { type: 'p', text: 'Variable costs rise with output — feed, day-old stock, medication. Fixed costs stay roughly the same whatever you produce — housing, equipment, some labour. Break-even analysis works by covering both from your revenue.' },
      { type: 'h2', text: 'Break-even price and break-even volume' },
      { type: 'ul', items: [
        'Break-even price = total cost ÷ units produced. Sell above it and you profit; below it and you lose.',
        'Break-even volume = fixed costs ÷ (price per unit − variable cost per unit). It is the number of units you must sell to cover everything.',
      ]},
      { type: 'h3', text: 'A worked example' },
      { type: 'p', text: 'Say a broiler batch has fixed costs of 100,000 and each bird costs 1,800 in variable cost (chick, feed, meds) and sells for 2,300. The margin per bird is 500. Break-even volume = 100,000 ÷ 500 = 200 birds. Sell more than 200 birds and the batch is in profit; fewer and it is not. Now you know exactly how much mortality or how small a batch would sink it.' },
      { type: 'callout', title: 'Run the numbers first', text: 'The free profitability and operating cost calculators let you test break-even for a batch before you commit a shilling, naira, or cedi.', cta: { label: 'Open the farm operating cost calculator', to: '/farm-operating-cost-calculator' } },
      { type: 'h2', text: 'Using it to make decisions' },
      { type: 'p', text: 'Break-even is a go/no-go tool. If the volume or price you need to break even looks unrealistic for your market, do not start the batch — or change the plan until the numbers work. Tracked over real batches, your break-even point also shows whether your costs are improving or drifting.' },
      { type: 'callout', title: 'Track it batch after batch', text: 'AgriManagerX shows live cost and margin per batch, so your break-even is grounded in your farm’s real numbers, not estimates.', cta: { label: 'See farm production reporting software', to: '/farm-production-reporting-software' } },
    ],
    related: [
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Profit and loss by enterprise', to: '/blog/profit-and-loss-by-enterprise' },
    ],
  },
  {
    slug: 'pig-farming-for-beginners',
    category: 'livestock-farming',
    title: 'Pig Farming for Beginners: Breeding vs Grow-Finish',
    metaTitle: 'Pig Farming for Beginners: Breeding vs Grow-Finish | AgriManagerX',
    metaDescription:
      'A practical beginner’s guide to pig farming: breeding vs grow-finish, housing, feed, biosecurity (ASF), and the records that make a piggery profitable.',
    excerpt:
      'Pig farming rewards good management and punishes poor biosecurity. Here is a practical starting guide — the two models, the costs, and the records that matter.',
    author: AUTHOR,
    datePublished: '2026-12-05',
    dateUpdated: '2026-12-05',
    readingMinutes: 7,
    body: [
      { type: 'p', text: 'Pigs grow fast, convert feed well, and have a ready market in many regions, which makes piggery an attractive enterprise. But margins depend heavily on management and biosecurity. Here is what a beginner needs to understand before starting.' },
      { type: 'h2', text: 'Two models: breeding vs grow-finish' },
      { type: 'p', text: 'A breeding operation keeps sows and sells weaners (or grows them on), with income tied to how many healthy piglets each sow produces. A grow-finish operation buys weaners and raises them to market weight, with income tied to feed conversion and daily gain. Breeding needs more skill and patience; grow-finish turns over faster but depends on a reliable supply of good weaners. Many farms run both.' },
      { type: 'h2', text: 'Housing' },
      { type: 'p', text: 'Pigs need clean, well-ventilated, dry housing with the right space per animal and good drainage. Overcrowding and poor hygiene are among the fastest ways to lose a herd to disease.' },
      { type: 'h2', text: 'Feed — your biggest cost' },
      { type: 'p', text: 'Feed dominates the cost of a piggery, so feed quality and feed conversion decide your margin. Track feed against the batch and watch conversion through the grow-finish stage; a drift upward is money leaking.' },
      { type: 'h2', text: 'Biosecurity comes first' },
      { type: 'p', text: 'African Swine Fever and other diseases can wipe out a herd, so biosecurity is not optional. Control who and what enters, isolate new or sick animals, keep vaccination and treatment on schedule, and log mortality with cause so patterns show up early.' },
      { type: 'h2', text: 'Measure sow productivity and cost per pig' },
      { type: 'p', text: 'For breeding herds, record service, farrowing, and weaning per sow so litters per year and pigs weaned become real numbers — the basis for culling poor performers. For all pigs, track cost per pig so pricing and expansion decisions rest on evidence.' },
      { type: 'callout', title: 'Measure the herd, not the notebook', text: 'AgriManagerX handles breeding and grow-finish pigs with sow productivity, feed conversion, mortality, and cost per pig on one account.', cta: { label: 'See pig farm management software', to: '/pig-farm-management-software' } },
      { type: 'h2', text: 'Common beginner mistakes' },
      { type: 'ul', items: [
        'Weak biosecurity when things seem fine — until an outbreak.',
        'Cheap feed that worsens conversion and costs more per kilogram of gain.',
        'Keeping unproductive sows too long because their performance was never measured.',
        'No records, so problems and losses stay invisible until it is too late.',
      ]},
    ],
    related: [
      { label: 'Pig farm management software', to: '/pig-farm-management-software' },
      { label: 'Farm management software in Uganda', to: '/farm-management-software-uganda' },
      { label: 'Livestock mortality rate calculator', to: '/livestock-mortality-rate-calculator' },
      { label: 'How to calculate cost per litre of milk', to: '/blog/cost-per-litre-of-milk-dairy' },
    ],
  },
  {
    slug: 'reducing-mortality-in-broiler-production',
    category: 'poultry-farming',
    title: 'Reducing Mortality in Broiler Production',
    metaTitle: 'Reducing Mortality in Broiler Production | AgriManagerX',
    metaDescription:
      'Every broiler that dies ate feed and produced no revenue. Practical ways to cut mortality — brooding, water, heat, biosecurity — and why tracking cause matters.',
    excerpt:
      'Mortality is pure loss: a dead bird ate feed and returns nothing. Cutting it is one of the fastest ways to lift broiler margin. Here is how.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Of all the numbers on a broiler farm, mortality is the most direct hit to profit: every bird that dies has already eaten feed and will return nothing. Cutting mortality by a few percentage points often does more for margin than squeezing feed cost, and most of it comes down to management in the first two weeks.' },
      { type: 'h2', text: 'Get the first week right' },
      { type: 'p', text: 'A large share of broiler mortality happens early. Good brooding — correct temperature, dry litter, clean water and feed within easy reach, and no draughts — sets up the whole batch. Chicks that start weak rarely recover, so the first few days deserve the most attention.' },
      { type: 'h2', text: 'Water, heat, and ventilation' },
      { type: 'ul', items: [
        'Clean water, always available: water intake drives feed intake and survival. A water problem becomes a mortality problem fast.',
        'Right temperature: birds too hot or too cold waste energy and become vulnerable; heat stress is a common, preventable killer.',
        'Ventilation without draughts: fresh air removes ammonia and damp while keeping chicks warm.',
      ]},
      { type: 'h2', text: 'Biosecurity and health' },
      { type: 'p', text: 'Control who and what enters the house, keep vaccinations on schedule, and act on the first signs of disease rather than waiting. Subclinical problems raise mortality quietly before they become obvious.' },
      { type: 'h2', text: 'Avoid overcrowding' },
      { type: 'p', text: 'Too many birds per square metre raises stress, heat, and disease spread, and depresses both growth and survival. The space you "save" by crowding is usually lost to mortality and poor performance.' },
      { type: 'h2', text: 'Track mortality with cause — daily' },
      { type: 'p', text: 'The farms that control mortality are the ones that record it daily with a cause. A cluster of deaths with a similar cause is an early warning you can act on while intervention is still cheap — not something you discover when you count the survivors at sale.' },
      { type: 'callout', title: 'Catch mortality patterns early', text: 'AgriManagerX logs mortality with cause per flock and flags spikes, so problems surface in days. The free mortality rate calculator gives you the percentage in seconds.', cta: { label: 'Open the mortality rate calculator', to: '/livestock-mortality-rate-calculator' } },
    ],
    related: [
      { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
      { label: 'Livestock mortality rate calculator', to: '/livestock-mortality-rate-calculator' },
      { label: 'How to calculate FCR in poultry', to: '/blog/how-to-calculate-feed-conversion-ratio-poultry' },
      { label: 'Broiler production calculator', to: '/broiler-production-calculator' },
    ],
  },
  {
    slug: 'catfish-vs-tilapia-farming',
    category: 'fish-farming',
    title: 'Catfish vs Tilapia: Which Should You Farm?',
    metaTitle: 'Catfish vs Tilapia: Which Should You Farm? | AgriManagerX',
    metaDescription:
      'Catfish or tilapia? Compare growth, hardiness, feed, water needs, and market to decide which fish suits your farm, system, and buyers.',
    excerpt:
      'Catfish and tilapia suit different systems, markets, and risk appetites. Here is how they compare so you can choose the right one for your farm.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Catfish and tilapia are the two most common farmed fish in many regions, and the right choice depends on your water, your system, your market, and how much management you want to take on. Here is how they stack up.' },
      { type: 'h2', text: 'Hardiness and system' },
      { type: 'p', text: 'Catfish are famously hardy — they tolerate higher stocking densities and poorer water conditions, which makes them forgiving for intensive tank and pond systems. Tilapia generally need better water quality and do well in ponds and cage culture. If your water management is still developing, catfish are more forgiving of mistakes.' },
      { type: 'h2', text: 'Growth and feed' },
      { type: 'p', text: 'Both convert feed efficiently when well managed, and feed is the dominant cost either way, so feed conversion is the number to watch. Growth rate and time to market size vary with species, strain, feed, and temperature — use your own pond records to compare rather than generic figures.' },
      { type: 'h2', text: 'Market and price' },
      { type: 'p', text: 'Choose the fish your market actually wants. In some areas catfish command a strong, steady demand; in others tilapia is preferred and fetches a better price. The best fish to farm is the one you can reliably sell at a price above your cost per kilo.' },
      { type: 'callout', title: 'Compare the economics', text: 'The free fish farming profitability calculator lets you project cost per kilo and profit for either species with your own numbers.', cta: { label: 'Open the fish farming calculator', to: '/fish-farming-profitability-calculator' } },
      { type: 'h2', text: 'How to decide' },
      { type: 'p', text: 'If your water quality or experience is limited, catfish forgive more. If you have good water and a market that pays well for tilapia, tilapia can return more. Many farms trial both in separate ponds and let the numbers — survival, feed conversion, and cost per kilo per pond — decide.' },
      { type: 'callout', title: 'Manage each pond as its own business', text: 'AgriManagerX tracks stocking, feed, growth, and cost per kilo per pond for any species, so you can compare catfish and tilapia on real data.', cta: { label: 'See fish farm management software', to: '/fish-farm-management-software' } },
    ],
    related: [
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Fish farming profitability calculator', to: '/fish-farming-profitability-calculator' },
      { label: 'Is catfish farming profitable?', to: '/blog/is-catfish-farming-profitable' },
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
    ],
  },
  {
    slug: 'which-fields-make-money',
    category: 'crop-farming',
    title: 'Which of Your Fields Actually Make Money?',
    metaTitle: 'Which of Your Fields Actually Make Money? | AgriManagerX',
    metaDescription:
      'A whole-farm total hides your best and worst fields. Learn how per-field profit and loss reveals which fields make money — and reshapes next season’s plan.',
    excerpt:
      'Most crop farmers know their total harvest but not which fields paid and which ones ate the margin. Per-field profit and loss changes that.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Ask a crop farmer which of their fields is most profitable and you often get a guess. Yet the answer decides what to plant where next season, which land to invest in, and which to rethink. A whole-farm total cannot tell you — only per-field numbers can.' },
      { type: 'h2', text: 'Why the farm total hides the truth' },
      { type: 'p', text: 'Across a whole farm, a strong field and a weak one average out into a number that looks acceptable while masking a field that loses money every season. Two maize fields can yield similarly yet return very differently once you account for extra fertiliser on poorer soil, a re-spray after a missed window, or a longer haul to market.' },
      { type: 'h2', text: 'Per-field profit and loss' },
      { type: 'p', text: 'Treat each field as its own small enterprise: record the inputs and activities that went onto it, capture its yield, and set revenue against cost. Now you can rank fields by margin per hectare and see exactly where the money is made and lost.' },
      { type: 'callout', title: 'Cost and yield, per field', text: 'AgriManagerX logs every activity and input per field and compares it against the harvest, so field-by-field profitability is clear each season.', cta: { label: 'See crop farm management software', to: '/crop-farm-management-software' } },
      { type: 'h2', text: 'Turn it into next season’s plan' },
      { type: 'p', text: 'Once fields are ranked, decisions follow: put your best crops on your best-returning land, fix or change what underperforms, and stop repeating a loss because it was invisible in the total. Comparing fields across seasons also shows whether your changes are working.' },
      { type: 'h2', text: 'Start with the numbers you already have' },
      { type: 'p', text: 'You do not need a lab — you need to tie costs and yields to fields instead of to the farm as a whole. Begin recording per field this season and next season’s plan will rest on proof instead of memory.' },
    ],
    related: [
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'How to calculate cost per hectare', to: '/blog/cost-per-hectare-crop-farming' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Profit and loss by enterprise', to: '/blog/profit-and-loss-by-enterprise' },
    ],
  },
  {
    slug: 'farm-bookkeeping-basics',
    category: 'farm-accounting',
    title: 'Farm Bookkeeping Basics (Without an Accountant)',
    metaTitle: 'Farm Bookkeeping Basics (Without an Accountant) | AgriManagerX',
    metaDescription:
      'A simple, practical guide to farm bookkeeping: what to record, how to separate farm and personal money, tag costs to enterprises, and keep it lender-ready.',
    excerpt:
      'You do not need an accountant to keep books a bank would respect. You need a simple, consistent habit. Here is where to start.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Good bookkeeping is not about accounting qualifications — it is about a simple, consistent record of money in and money out that lets you see whether the farm is making money and prove it to a lender. Here is a practical starting point.' },
      { type: 'h2', text: 'Record every sale and every expense' },
      { type: 'p', text: 'The foundation is simple: log what comes in (sales of eggs, birds, milk, crops) and what goes out (feed, stock, labour, medication, transport), as it happens. Recorded daily, it is accurate; reconstructed monthly from memory and receipts, it is not.' },
      { type: 'h2', text: 'Separate farm money from personal money' },
      { type: 'p', text: 'One of the most common mistakes is mixing household and farm cash. Keep them separate — even just a dedicated record — so the farm’s real result is not blurred by personal spending.' },
      { type: 'h2', text: 'Tag costs and income to the enterprise' },
      { type: 'p', text: 'Where you can, mark whether a cost or sale belongs to the layers, the broilers, the fish, or a field. That is what later lets you see profit and loss per enterprise instead of one blended total — the difference between knowing your farm and guessing at it.' },
      { type: 'callout', title: 'Books that build themselves', text: 'AgriManagerX records sales and expenses against each enterprise as you go, turning daily entries into live profit and loss and exportable reports — no spreadsheet nights.', cta: { label: 'See farm accounting software', to: '/farm-accounting-software' } },
      { type: 'h2', text: 'Review weekly, not yearly' },
      { type: 'p', text: 'Look at the numbers weekly. Trends — rising feed cost, slipping sales, a buyer falling behind on payment — are cheap to fix early and expensive to discover late. The point of books is not to file them; it is to use them.' },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Profit and loss by enterprise', to: '/blog/profit-and-loss-by-enterprise' },
      { label: 'Getting a farm loan: what records lenders want', to: '/blog/farm-loan-records-lenders-want' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'paper-vs-app-farm-records',
    category: 'farm-management',
    title: 'Paper vs App: Modernising Your Farm Records',
    metaTitle: 'Paper vs App: Modernising Your Farm Records | AgriManagerX',
    metaDescription:
      'Paper and spreadsheets have real limits for farm records. Here is an honest comparison and what to look for if you move to a farm management app.',
    excerpt:
      'Paper is simple but hard to add up; spreadsheets add up but rarely get filled in. Here is an honest look at when an app is worth the switch.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Most farms start with paper, and for a very small operation that is fine. But as a farm grows, the limits of paper — and even spreadsheets — start to cost money. Here is an honest comparison and how to decide whether to modernise.' },
      { type: 'h2', text: 'The trouble with paper' },
      { type: 'p', text: 'Paper is simple and always works, but it is hard to add up, easy to lose, and impossible to analyse. You cannot quickly ask "what was my cost per bird last batch?" of a notebook, and a lender cannot assess it. Patterns stay hidden until they become problems.' },
      { type: 'h2', text: 'The trouble with spreadsheets' },
      { type: 'p', text: 'Spreadsheets can add up and chart, but they rarely get filled in reliably by the people doing the work. The person in the pen or the field is not going to open a laptop, so entries get batched from memory later — late, incomplete, and error-prone.' },
      { type: 'h2', text: 'When an app earns its place' },
      { type: 'p', text: 'A purpose-built app wins when it is easy enough that records get made where the work happens — on a phone, in the pen or field — and then turns those entries into cost, profit, and alerts automatically. The best record is the one that actually gets entered.' },
      { type: 'h2', text: 'What to look for' },
      { type: 'ul', items: [
        'Offline-first, so it works without signal or power.',
        'Fast entry on an ordinary phone, usable by every worker.',
        'Records that become insight — cost per unit, profit per enterprise, exportable reports.',
        'A free tier so you can prove it fits before paying.',
      ]},
      { type: 'callout', title: 'Records that work where you do', text: 'AgriManagerX is offline-first, fast on any phone, and turns daily entries into live cost and profit — free to start.', cta: { label: 'See farm production reporting software', to: '/farm-production-reporting-software' } },
      { type: 'p', text: 'You do not have to switch everything overnight. Start by moving your most valuable records — daily production, mortality, and money — and build from there.' },
    ],
    related: [
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Choosing farm management software: a buyer’s checklist', to: '/blog/choosing-farm-management-software-checklist' },
      { label: 'Why offline-first matters for farm software', to: '/blog/why-offline-first-matters-farm-software' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'how-to-benchmark-your-farm',
    category: 'farm-profitability',
    title: 'How to Benchmark Your Farm Against Best Practice',
    metaTitle: 'How to Benchmark Your Farm Against Best Practice | AgriManagerX',
    metaDescription:
      'Benchmarking shows where your farm stands and whether it is improving. Learn which KPIs to track, how to compare batches, and how to act on the gaps.',
    excerpt:
      'Benchmarking turns "I think it went well" into "here is how this batch compares." The most useful comparison is often your own farm, batch over batch.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Benchmarking means measuring your farm’s performance against a standard — an industry figure, or, most usefully, your own past. It turns a vague sense of how things are going into a clear picture of where you stand and whether you are improving.' },
      { type: 'h2', text: 'Which KPIs to benchmark' },
      { type: 'ul', items: [
        'Feed conversion ratio (FCR) — how efficiently feed becomes weight or eggs.',
        'Mortality rate — survival across the batch or cycle.',
        'Laying percentage (for layers) or daily gain (for broilers and other livestock).',
        'Cost per unit — per bird, per crate, per litre, per kilo, per hectare.',
      ]},
      { type: 'h2', text: 'Your own trend beats any industry number' },
      { type: 'p', text: 'Industry benchmarks are a rough guide, but conditions, breeds, and markets vary so much that the most actionable comparison is your own farm over time. An FCR creeping up batch after batch, or mortality trending down, tells you more than a single external figure.' },
      { type: 'h2', text: 'Compare batches side by side' },
      { type: 'p', text: 'The real insight comes from putting batches next to each other: why did batch four beat batch three? When you can see FCR, mortality, and cost per unit together across batches, the drivers of your best results become obvious — and repeatable.' },
      { type: 'callout', title: 'Benchmark automatically', text: 'AgriManagerX builds KPIs from your daily records and compares batches, flocks, and seasons side by side — no spreadsheets required. The free FCR calculator is a quick place to start.', cta: { label: 'Open the FCR calculator', to: '/feed-conversion-ratio-calculator' } },
      { type: 'h2', text: 'Act on the gaps' },
      { type: 'p', text: 'Benchmarking only pays off if it changes what you do. Find your weakest KPI, fix the cause, and watch the trend. Managed this way, each batch becomes a lesson for the next — and the farm steadily improves instead of repeating.' },
    ],
    related: [
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'How to calculate FCR in poultry', to: '/blog/how-to-calculate-feed-conversion-ratio-poultry' },
      { label: 'Break-even analysis for a livestock enterprise', to: '/blog/break-even-analysis-livestock-enterprise' },
    ],
  },
  {
    slug: 'poultry-vaccination-schedule-guide',
    category: 'poultry-farming',
    title: 'Poultry Vaccination Schedules: A Practical Guide',
    metaTitle: 'Poultry Vaccination Schedule: A Practical Guide | AgriManagerX',
    metaDescription:
      'Why a poultry vaccination schedule matters, the common diseases it protects against, and how to plan, record, and never miss a dose. Follow your local vet’s programme.',
    excerpt:
      'A vaccination missed is a flock at risk. Here is why scheduling matters, what a programme typically covers, and how to make sure nothing is skipped.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Vaccination is one of the cheapest forms of insurance a poultry farm has: the cost of a programme is tiny next to the cost of an outbreak that sweeps a flock. But vaccines only work if they are given on time, to the whole flock, every cycle — which makes scheduling and record-keeping as important as the vaccines themselves.' },
      { type: 'h2', text: 'Why a schedule matters' },
      { type: 'p', text: 'Birds are vulnerable to different diseases at different ages, so protection has to be timed. Miss a window in a busy week and the flock carries a gap in its immunity that a disease can exploit. A written, reminded schedule turns a stressful memory exercise into a routine.' },
      { type: 'h2', text: 'Common diseases a programme protects against' },
      { type: 'p', text: 'In many regions a poultry programme guards against diseases such as Newcastle disease, infectious bursal disease (Gumboro), Marek’s disease, and fowl pox, among others. The exact diseases, vaccines, and timing depend on your region, your birds (layers vs broilers), and local disease pressure — so the programme itself should come from your veterinarian or supplier, not a generic table.' },
      { type: 'callout', title: 'Follow qualified local guidance', text: 'Vaccine choice, timing, and dosing are veterinary decisions. Use this as background and build your actual schedule with your vet or a reputable local supplier.', cta: { label: 'See poultry farm management software', to: '/poultry-farm-management-software' } },
      { type: 'h2', text: 'How to make sure nothing is missed' },
      { type: 'ol', items: [
        'Write the full programme for each flock at placement, with the date each vaccination is due.',
        'Set reminders ahead of each date so the team prepares in advance.',
        'Record every vaccination as it is given — what, when, and to which flock.',
        'Review the record before sale or movement so you can prove the flock’s history.',
      ]},
      { type: 'p', text: 'Kept this way, your vaccination record also becomes part of the credible history buyers, vets, and lenders look for.' },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Reducing mortality in broiler production', to: '/blog/reducing-mortality-in-broiler-production' },
      { label: 'Farm biosecurity basics', to: '/blog/farm-biosecurity-basics' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'how-to-measure-sow-productivity',
    category: 'livestock-farming',
    title: 'How to Measure Sow Productivity (and Why It Matters)',
    metaTitle: 'How to Measure Sow Productivity | AgriManagerX',
    metaDescription:
      'The metrics that reveal which sows earn their keep — litters per year, litter size, pigs weaned, pre-weaning mortality — and how to record and act on them.',
    excerpt:
      'In a breeding herd, a few unproductive sows quietly drag down the whole operation. Measuring sow productivity is how you find and fix that.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'In a breeding herd, the sows are the factory — and like any factory, some units produce far more than others. Measuring sow productivity tells you which sows earn their keep and which are quietly costing you feed and space for too few weaners.' },
      { type: 'h2', text: 'The metrics that matter' },
      { type: 'ul', items: [
        'Litters per sow per year — how often she farrows.',
        'Litter size (born alive) — piglets per litter.',
        'Pigs weaned per litter — what actually survives to weaning (the number that pays).',
        'Pre-weaning mortality — piglet losses before weaning.',
        'Farrowing interval — days between litters; longer intervals mean fewer litters per year.',
      ]},
      { type: 'p', text: 'Together these roll up into pigs weaned per sow per year — the single best measure of a sow’s contribution.' },
      { type: 'h2', text: 'How to record it' },
      { type: 'p', text: 'Log service, farrowing, and weaning events against each individual sow. Over a few litters, a clear picture emerges of each sow’s performance versus the herd average — impossible to see from a stack of undated farrowing notes.' },
      { type: 'h2', text: 'Acting on the numbers' },
      { type: 'p', text: 'A sow consistently weaning well below the herd average over several litters is a recurring loss. Culling chronic under-performers and breeding from the best lifts the productivity of the whole herd — but only if you have measured it.' },
      { type: 'callout', title: 'Measure every sow', text: 'AgriManagerX records service, farrowing, and weaning per sow, so litters per year and pigs weaned become real, comparable numbers.', cta: { label: 'See pig farm management software', to: '/pig-farm-management-software' } },
    ],
    related: [
      { label: 'Pig farm management software', to: '/pig-farm-management-software' },
      { label: 'Pig farming for beginners', to: '/blog/pig-farming-for-beginners' },
      { label: 'Livestock mortality rate calculator', to: '/livestock-mortality-rate-calculator' },
      { label: 'Cattle record keeping guide', to: '/blog/cattle-record-keeping-guide' },
    ],
  },
  {
    slug: 'cattle-record-keeping-guide',
    category: 'livestock-farming',
    title: 'Cattle Record Keeping: Health, Breeding, and Weight',
    metaTitle: 'Cattle Record Keeping: Health, Breeding & Weight | AgriManagerX',
    metaDescription:
      'What to record for each cow — health, breeding, weight, feed — and why individual cattle records drive fertility, profit, and loan readiness.',
    excerpt:
      'Cattle are high-value animals you keep for years, which makes per-animal records worth far more than for a short broiler cycle. Here is what to track.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Cattle are kept for years and are worth a great deal individually, so records that follow each animal pay off far more than for a short-cycle flock. Good cattle records are the basis of herd fertility, health, and the credibility that unlocks finance.' },
      { type: 'h2', text: 'What to record per animal' },
      { type: 'ul', items: [
        'Identity — a tag or name, and parentage where known.',
        'Health — treatments, vaccinations, and any illness, with dates.',
        'Breeding — service, pregnancy checks, and calving events.',
        'Weight — periodic weights against growth or condition targets.',
        'Feed and movement — what the animal is fed and where it is kept.',
      ]},
      { type: 'h2', text: 'Why it matters' },
      { type: 'p', text: 'Reproductive performance — calving intervals, success rates — is where dairy and beef herds make or lose money, and you cannot manage it without breeding records. Health records catch problems early and prove withdrawal periods before sale. And a complete per-animal history is exactly what a buyer, vet, or lender wants to see.' },
      { type: 'h2', text: 'Individual vs herd' },
      { type: 'p', text: 'Keep individual records for breeding stock and high-value animals, and group records where that is enough. The goal is to know each animal’s story well enough to make good decisions about it.' },
      { type: 'callout', title: 'A live history for every animal', text: 'AgriManagerX keeps an individual animal registry with health, breeding, and weight history, alongside herd records — exportable when a buyer or lender asks.', cta: { label: 'See cattle & livestock management software', to: '/livestock-management-software' } },
    ],
    related: [
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'How to calculate cost per litre of milk', to: '/blog/cost-per-litre-of-milk-dairy' },
      { label: 'Farm management software in Kenya', to: '/farm-management-software-kenya' },
      { label: 'Farm biosecurity basics', to: '/blog/farm-biosecurity-basics' },
    ],
  },
  {
    slug: 'farm-biosecurity-basics',
    category: 'livestock-farming',
    title: 'Biosecurity Basics for Small Livestock Farms',
    metaTitle: 'Biosecurity Basics for Small Livestock Farms | AgriManagerX',
    metaDescription:
      'Biosecurity is the cheapest protection against an outbreak that can wipe out a flock or herd. The core practices every small livestock farm should follow.',
    excerpt:
      'An outbreak can undo a whole season in days. Biosecurity — mostly cheap, simple habits — is how you keep disease out in the first place.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Biosecurity is simply keeping disease out of your farm and stopping it spreading if it gets in. For poultry, pigs, and fish especially, an outbreak can wipe out a flock or herd in days — so a handful of cheap, consistent habits are among the highest-return things a farm can do.' },
      { type: 'h2', text: 'The core practices' },
      { type: 'ul', items: [
        'Control who and what enters: limit visitors and vehicles near your animals, and have anyone who must enter follow hygiene steps.',
        'Isolate new and sick animals: quarantine new arrivals before mixing them, and separate sick animals quickly.',
        'Clean and disinfect: footbaths, clean equipment, and regular disinfection of housing between batches.',
        'Control pests and wild birds: rodents and wild birds carry disease into houses and stores.',
        'Dispose of mortality properly: dead animals are a disease source; remove and dispose of them safely and promptly.',
      ]},
      { type: 'h2', text: 'Records are part of biosecurity' },
      { type: 'p', text: 'Logging mortality with cause, treatments, and movements means a pattern — the early sign of an outbreak — shows up while you can still contain it. Biosecurity without records is half-blind.' },
      { type: 'callout', title: 'Spot the early warning', text: 'AgriManagerX logs mortality with cause and keeps health schedules with reminders, so disease patterns surface early across any flock or herd.', cta: { label: 'See cattle & livestock management software', to: '/livestock-management-software' } },
      { type: 'p', text: 'None of this requires expensive infrastructure — mostly it requires discipline and consistency. The farms that avoid outbreaks are rarely the luckiest; they are the most disciplined.' },
    ],
    related: [
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Pig farming for beginners', to: '/blog/pig-farming-for-beginners' },
      { label: 'Poultry vaccination schedules', to: '/blog/poultry-vaccination-schedule-guide' },
      { label: 'Reducing mortality in broiler production', to: '/blog/reducing-mortality-in-broiler-production' },
    ],
  },
  {
    slug: 'improve-feed-conversion-fish-farming',
    category: 'fish-farming',
    title: 'How to Improve Feed Conversion in Fish Farming',
    metaTitle: 'How to Improve Feed Conversion in Fish Farming | AgriManagerX',
    metaDescription:
      'Feed is the biggest cost in aquaculture, so feed conversion decides your margin. Practical ways to improve FCR in catfish and tilapia — feeding, water, grading.',
    excerpt:
      'Feed dominates the cost of a fish batch, so a better feed conversion ratio flows straight to margin. Here is how to improve it, pond by pond.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'In fish farming, feed is usually the largest cost, so feed conversion ratio — the feed needed to produce each kilogram of fish — is the number that most decides whether a batch is profitable. Small improvements in FCR compound across a pond into real money.' },
      { type: 'h2', text: 'Do not overfeed' },
      { type: 'p', text: 'Overfeeding is the most common and expensive FCR mistake. Uneaten feed is money dissolving in the water — and it degrades water quality, which hurts growth further. Feed to appetite and a feeding table for the fish’s size, not by habit.' },
      { type: 'h2', text: 'Protect water quality and oxygen' },
      { type: 'p', text: 'Fish only convert feed efficiently in good water. Low oxygen and poor water quality suppress appetite and growth, so FCR worsens. Manage water exchange and aeration for your stocking density — feed efficiency and water quality are two sides of the same coin.' },
      { type: 'h2', text: 'Grade for size uniformity' },
      { type: 'p', text: 'In a mixed-size pond, larger fish outcompete smaller ones for feed, wasting feed on uneven growth. Grading fish into similar-size groups improves overall conversion and lets you feed each group correctly.' },
      { type: 'h2', text: 'Track FCR per pond' },
      { type: 'p', text: 'You cannot improve what you do not measure. Recording feed and growth per pond gives you live FCR, so a pond drifting from target shows up while you can still fix feeding or water — not at a disappointing harvest.' },
      { type: 'callout', title: 'See FCR as the batch runs', text: 'AgriManagerX tracks feed and growth per pond for live feed conversion and cost per kilo. The free FCR calculator gives you the ratio from your totals.', cta: { label: 'Open the FCR calculator', to: '/feed-conversion-ratio-calculator' } },
    ],
    related: [
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'Catfish vs tilapia: which should you farm?', to: '/blog/catfish-vs-tilapia-farming' },
      { label: 'Catfish stocking density guide', to: '/blog/catfish-stocking-density-guide' },
    ],
  },
  {
    slug: 'catfish-stocking-density-guide',
    category: 'fish-farming',
    title: 'Stocking Density for Catfish Ponds: Getting It Right',
    metaTitle: 'Catfish Stocking Density: Getting It Right | AgriManagerX',
    metaDescription:
      'Stock too low and you waste the pond; too high and you risk oxygen crashes, disease, and poor growth. How to set catfish stocking density for your system.',
    excerpt:
      'Stocking density is a balance: more fish means more potential output but more stress on water, oxygen, and health. Here is how to get it right.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Stocking density — how many fish you put in a pond or tank — is one of the most consequential decisions in a catfish operation. Catfish tolerate high densities, which tempts farmers to push them, but every extra fish demands more oxygen, more feed management, and more disease vigilance.' },
      { type: 'h2', text: 'The trade-off' },
      { type: 'p', text: 'Stock too low and you leave output (and pond capacity) on the table. Stock too high and you risk low-oxygen events, water-quality crashes, slower growth, and faster disease spread — any of which can turn a promising batch into a loss. The right density depends on your system, not a universal number.' },
      { type: 'h2', text: 'What determines your safe density' },
      { type: 'ul', items: [
        'Water exchange and aeration: the more you can refresh and oxygenate water, the higher the density it supports.',
        'System type: flow-through, recirculating, and static ponds support very different densities.',
        'Management capacity: higher densities leave less margin for error and demand closer monitoring.',
      ]},
      { type: 'h2', text: 'Monitor and adjust' },
      { type: 'p', text: 'Treat your first density as a hypothesis to test, not a fixed rule. Watch growth, survival, and water quality closely; if growth slows or mortality climbs, your density is likely outrunning your water management. Record per pond so you can compare densities across batches and settle on what your system actually supports.' },
      { type: 'callout', title: 'Track every pond’s outcome', text: 'AgriManagerX records stocking, survival, growth, and feed per pond, so you can compare stocking densities on real results — not guesswork.', cta: { label: 'See fish farm management software', to: '/fish-farm-management-software' } },
    ],
    related: [
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Improve feed conversion in fish farming', to: '/blog/improve-feed-conversion-fish-farming' },
      { label: 'Livestock mortality rate calculator', to: '/livestock-mortality-rate-calculator' },
      { label: 'Is catfish farming profitable?', to: '/blog/is-catfish-farming-profitable' },
    ],
  },
  {
    slug: 'managing-farm-inputs-records',
    category: 'crop-farming',
    title: 'Managing Farm Inputs: Fertiliser and Chemical Records',
    metaTitle: 'Managing Farm Inputs: Fertiliser & Chemical Records | AgriManagerX',
    metaDescription:
      'Tracking fertiliser, chemicals, and seed per field controls cost, prevents shortages, and records what was applied where. How to manage farm inputs well.',
    excerpt:
      'Inputs are a huge share of crop cost — and a common source of waste and mid-season shortages. Tracking them per field fixes all three.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'Fertiliser, chemicals, and seed are among the biggest costs in crop farming and among the easiest to waste. Managing them well does three things at once: it controls cost per field, prevents the mid-application shortages that force panic purchases, and records exactly what was applied where.' },
      { type: 'h2', text: 'Tie every input to the field it went on' },
      { type: 'p', text: 'The single most useful habit is recording each bag of fertiliser and litre of chemical against the field it was applied to. That turns inputs from a lump cost into cost per field — the basis of knowing which fields actually make money — and gives you a clear record of what was applied where, which matters for both results and traceability.' },
      { type: 'h2', text: 'Avoid shortages and waste' },
      { type: 'p', text: 'Running out of fertiliser mid-application, or discovering expired chemicals on the shelf, both cost money. Tracking stock with reorder points means you buy on a normal schedule at a normal price, and expiry tracking flags products before they are wasted.' },
      { type: 'callout', title: 'Stop the emergency input runs', text: 'AgriManagerX tracks input stock with low-stock alerts and expiry, and ties each issue to the field that used it, so cost per field is accurate.', cta: { label: 'See farm inventory management software', to: '/farm-inventory-management-software' } },
      { type: 'h2', text: 'Turn records into better decisions' },
      { type: 'p', text: 'With inputs tracked per field, you can compare what you spent against what each field yielded, and adjust next season’s plan. A field that absorbs far more input for similar yield is telling you something — if you are recording closely enough to hear it.' },
    ],
    related: [
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'Which of your fields actually make money?', to: '/blog/which-fields-make-money' },
      { label: 'Crop season planning guide', to: '/blog/crop-season-planning-guide' },
    ],
  },
  {
    slug: 'crop-season-planning-guide',
    category: 'crop-farming',
    title: 'Season Planning for Smallholder Crop Farms',
    metaTitle: 'Season Planning for Smallholder Crop Farms | AgriManagerX',
    metaDescription:
      'A practical guide to planning a crop season: mapping fields, assigning crops, scheduling activities, and planning inputs and cash so nothing slips.',
    excerpt:
      'The season is won or lost before you plant. A simple plan — fields, crops, activities, inputs, and timing — keeps the whole season on track.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'A crop season rewards planning and punishes improvisation. A missed spray window, fertiliser that runs out mid-application, or cash that dries up before harvest can all cost a season’s margin — and all are avoidable with a simple plan made before you plant.' },
      { type: 'h2', text: 'Map your fields and assign crops' },
      { type: 'p', text: 'Start by listing your fields with their sizes and what each will grow this season. This is the backbone of everything else — input needs, labour, and the per-field records that later tell you which fields paid.' },
      { type: 'h2', text: 'Schedule the season’s activities' },
      { type: 'p', text: 'Lay out the timeline: land preparation, planting, spraying, fertilising, weeding, and harvest, with target dates for each field. Critical windows — especially spraying and fertilising — are where seasons slip, so put reminders on them.' },
      { type: 'h2', text: 'Plan inputs and cash' },
      { type: 'p', text: 'From the crop plan, work out how much seed, fertiliser, and chemical each field needs and when, so you can buy ahead and avoid shortages. Map the cash too: crop farming spends for months before it earns, so knowing when money goes out helps you avoid running dry before harvest.' },
      { type: 'callout', title: 'Plan the season, log the results', text: 'AgriManagerX lets you map fields, schedule activities with reminders, and record what actually happens — so next season’s plan rests on this season’s proof.', cta: { label: 'See crop farm management software', to: '/crop-farm-management-software' } },
      { type: 'h2', text: 'Review and carry it forward' },
      { type: 'p', text: 'At season end, compare what you planned with what happened and what each field returned. That review is how a plan becomes better every year instead of the same guesses repeated.' },
    ],
    related: [
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'Managing farm inputs: fertiliser and chemical records', to: '/blog/managing-farm-inputs-records' },
      { label: 'How to calculate cost per hectare', to: '/blog/cost-per-hectare-crop-farming' },
      { label: 'Which of your fields actually make money?', to: '/blog/which-fields-make-money' },
    ],
  },
  {
    slug: 'managing-accounts-receivable-farm',
    category: 'farm-accounting',
    title: 'Managing Accounts Receivable on a Farm',
    metaTitle: 'Managing Accounts Receivable on a Farm | AgriManagerX',
    metaDescription:
      'Selling on credit ties up cash and risks bad debt. How to track what each buyer owes, set terms, and follow up — so a sale becomes money in the bank.',
    excerpt:
      'A sale is not money until you are paid. Tracking what buyers owe — and chasing it — is often the difference between a profitable farm and a cash-starved one.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 5,
    body: [
      { type: 'p', text: 'Many farms sell to traders, shops, or institutions on credit — and then quietly carry the risk. A sale recorded is not the same as cash received, and money owed that slips through the cracks is one of the most common reasons a profitable-on-paper farm runs short of cash.' },
      { type: 'h2', text: 'Track what each buyer owes' },
      { type: 'p', text: 'Keep a clear record of every credit sale: who owes, how much, and when it is due. Without that, outstanding balances blur together and old debts are forgotten until they become bad debts.' },
      { type: 'h2', text: 'Set terms and follow up' },
      { type: 'p', text: 'Agree payment terms up front, and follow up promptly when they pass. A polite, consistent follow-up the day a payment is due collects far more than an awkward one months later. Buyers pay the suppliers who keep track.' },
      { type: 'h2', text: 'Watch the cash-flow impact' },
      { type: 'p', text: 'Money tied up in receivables is money you cannot spend on feed, stock, or inputs. Knowing your total outstanding and when it is due lets you plan purchases around when cash will actually arrive — not just when a sale was made.' },
      { type: 'callout', title: 'Never lose track of what you’re owed', text: 'AgriManagerX tracks accounts receivable with outstanding balances and due dates per buyer, as part of your farm’s live financial picture.', cta: { label: 'See farm accounting software', to: '/farm-accounting-software' } },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm bookkeeping basics', to: '/blog/farm-bookkeeping-basics' },
      { label: 'Profit and loss by enterprise', to: '/blog/profit-and-loss-by-enterprise' },
      { label: 'Getting a farm loan: what records lenders want', to: '/blog/farm-loan-records-lenders-want' },
    ],
  },
  {
    slug: 'managing-farm-workers-tasks',
    category: 'farm-management',
    title: 'Managing Farm Workers and Daily Tasks',
    metaTitle: 'Managing Farm Workers and Daily Tasks | AgriManagerX',
    metaDescription:
      'You cannot be everywhere on the farm. How to assign daily tasks clearly, get records made at the point of work, and hold work accountable.',
    excerpt:
      'The owner cannot stand in every pen and field at once. Good worker and task management is how the farm runs well when you are not there.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 6,
    body: [
      { type: 'p', text: 'As a farm grows beyond what the owner can do alone, its performance depends on how well the team works when the owner is not watching. That comes down to three things: clear tasks, records made where the work happens, and accountability.' },
      { type: 'h2', text: 'Assign tasks clearly' },
      { type: 'p', text: 'Workers do best when they know exactly what to do and when. Clear daily tasks — feed this house, vaccinate this flock, spray this field — remove ambiguity and make it obvious when something has not been done.' },
      { type: 'h2', text: 'Get records made at the point of work' },
      { type: 'p', text: 'The person feeding the birds or harvesting the field is the one who should record it, there and then. Records made at the source are accurate; records reconstructed at a desk later are late and patchy. Fast entry on a phone is what makes this realistic for every worker.' },
      { type: 'h2', text: 'Build in accountability' },
      { type: 'p', text: 'When tasks are assigned and entries are logged against who did them, accountability follows naturally — you can see what was done, by whom, and when, without standing over anyone. Reminders mean routine work is not forgotten in a busy week.' },
      { type: 'callout', title: 'Run the team from your phone', text: 'AgriManagerX lets workers record in the field on their phones and supports task assignment and labour tracking — so the farm runs well whether or not you are there.', cta: { label: 'See all features', to: '/features' } },
      { type: 'p', text: 'Managed this way, labour also becomes a measured cost you can tie to enterprises, instead of an untracked expense.' },
    ],
    related: [
      { label: 'All features', to: '/features' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Setting up farm alerts so nothing gets missed', to: '/blog/farm-management-alerts-guide' },
      { label: 'Farm record keeping guide', to: '/blog/farm-record-keeping-guide' },
    ],
  },
  {
    slug: 'farm-management-alerts-guide',
    category: 'farm-management',
    title: 'Setting Up Alerts So Nothing Gets Missed',
    metaTitle: 'Setting Up Farm Alerts So Nothing Gets Missed | AgriManagerX',
    metaDescription:
      'Vaccinations, reorders, mortality spikes, expiry dates — the things that slip in a busy week. How to set up farm alerts so the important stuff never gets missed.',
    excerpt:
      'In a busy week, the important-but-not-urgent things slip — a vaccination, a reorder, a mortality spike. Alerts turn memory into a system.',
    author: AUTHOR,
    datePublished: '2026-12-06',
    dateUpdated: '2026-12-06',
    readingMinutes: 5,
    body: [
      { type: 'p', text: 'Most things that go wrong on a farm are not surprises — they are known tasks that slipped in a busy week. A vaccination not given, feed not reordered in time, a mortality spike noticed late. Alerts turn these from things you have to remember into things the system reminds you of.' },
      { type: 'h2', text: 'The alerts worth setting up' },
      { type: 'ul', items: [
        'Health due: vaccinations and treatments coming up, so the schedule is never missed.',
        'Low stock / reorder: feed, medicine, and inputs approaching their reorder point, before you run out.',
        'Mortality spikes: an unusual cluster of deaths, flagged early while it is still cheap to act.',
        'Expiry: feed and medicine nearing their use-by date, before they are wasted.',
        'Task reminders: routine jobs due, assigned to the right worker.',
      ]},
      { type: 'h2', text: 'Decide who gets each alert' },
      { type: 'p', text: 'An alert only works if it reaches the person who can act. Route health and stock alerts to the manager who orders and schedules, and task reminders to the worker responsible. An alert no one owns is just noise.' },
      { type: 'h2', text: 'Set it once, then trust it' },
      { type: 'p', text: 'The value of alerts is that they let you stop holding everything in your head. Set the reorder points, the health schedule, and the task list once, and the system watches for you — freeing your attention for the decisions only you can make.' },
      { type: 'callout', title: 'Let the system watch for you', text: 'AgriManagerX raises alerts for health schedules, low stock, expiry, and mortality, and carries task reminders for your team.', cta: { label: 'See poultry farm management software', to: '/poultry-farm-management-software' } },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Managing farm workers and daily tasks', to: '/blog/managing-farm-workers-tasks' },
      { label: 'Poultry vaccination schedules', to: '/blog/poultry-vaccination-schedule-guide' },
    ],
  },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug)
}

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug)
}

export function articlesInCategory(slug: ArticleCategorySlug): Article[] {
  return ARTICLES.filter((a) => a.category === slug).sort((a, b) =>
    b.datePublished.localeCompare(a.datePublished),
  )
}

/** Categories that have at least one published article (so we never ship empty category pages). */
export function nonEmptyCategories(): Category[] {
  return CATEGORIES.filter((c) => ARTICLES.some((a) => a.category === c.slug))
}

export function allArticlesNewestFirst(): Article[] {
  return [...ARTICLES].sort((a, b) => b.datePublished.localeCompare(a.datePublished))
}
