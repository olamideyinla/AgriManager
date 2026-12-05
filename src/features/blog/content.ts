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
