/**
 * Metadata + crawlable supporting content for the free calculators.
 * The interactive maths lives in widgets.tsx (keyed by the same slug); this
 * file is the SEO surface: titles, the formula explanation, the assumptions we
 * make, FAQs, and the internal links into the matching product feature.
 *
 * Single-source pattern as seoPages/geoPages: routes, prerender manifest and
 * sitemap all derive from CALCULATORS.
 */

export type CalcFaq = { q: string; a: string }
export type CalcRelated = { label: string; to: string }

export type Calculator = {
  slug: string
  keyword: string
  emoji: string
  metaTitle: string
  metaDescription: string
  h1: string
  heroSub: string
  intro: string
  /** The formula, in plain words, shown as "How it works". */
  formula: string[]
  /** Assumptions the calculator makes — required by the brief. */
  assumptions: string[]
  faqs: CalcFaq[]
  /** Which product feature this tool naturally leads into. */
  featureLink: CalcRelated
  related: CalcRelated[]
}

export const CALCULATORS: Calculator[] = [
  {
    slug: 'feed-conversion-ratio-calculator',
    keyword: 'Feed conversion ratio calculator',
    emoji: '⚖️',
    metaTitle: 'Feed Conversion Ratio (FCR) Calculator — Free | AgriManagerX',
    metaDescription:
      'Free feed conversion ratio calculator. Enter total feed and live weight to get FCR instantly — for poultry, fish, pigs, and livestock. No sign-up required.',
    h1: 'Feed Conversion Ratio (FCR) Calculator',
    heroSub: 'Enter the feed your animals ate and the live weight they produced to get your FCR instantly. The lower the number, the more efficiently feed becomes weight.',
    intro:
      'Feed is the largest cost on most livestock and fish farms, and feed conversion ratio (FCR) is the single best measure of how efficiently that feed turns into saleable weight. This free calculator works for broilers, fish, pigs, and any animal raised for weight — no sign-up needed.',
    formula: [
      'FCR = total feed consumed (kg) ÷ total live weight produced (kg).',
      'Example: 3,200 kg of feed to produce 2,000 kg of live birds gives an FCR of 1.6.',
      'A lower FCR means more weight per kilogram of feed, so a drop from 1.8 to 1.6 is a real cost saving.',
    ],
    assumptions: [
      'Live weight is the weight of surviving animals at the point you measure, not weight gain from a zero base.',
      'Feed is the total consumed by the group over the same period.',
      'FCR is unitless — it works in any weight unit as long as feed and weight use the same one.',
    ],
    faqs: [
      { q: 'What is a good FCR for broilers?', a: 'It depends on breed, age, and management, but commercial broilers often target an FCR in the region of 1.5–1.8. Your own trend over time matters more than any single benchmark — a rising FCR is an early warning.' },
      { q: 'Does FCR apply to fish and pigs too?', a: 'Yes. FCR is used across broilers, fish, and pigs. The calculation is identical: feed divided by live weight produced.' },
      { q: 'Should I use weight gain or total live weight?', a: 'Use total live weight of the surviving animals for a standard FCR. If you start from a meaningful weight (e.g. weaners), you can use weight gain, but keep it consistent across batches so your numbers compare.' },
    ],
    featureLink: { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
    related: [
      { label: 'Broiler production calculator', to: '/broiler-production-calculator' },
      { label: 'Fish farming profitability calculator', to: '/fish-farming-profitability-calculator' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
    ],
  },
  {
    slug: 'broiler-production-calculator',
    keyword: 'Broiler production calculator',
    emoji: '🍗',
    metaTitle: 'Broiler Production & Profit Calculator — Free | AgriManagerX',
    metaDescription:
      'Free broiler production calculator. Project birds sold, feed needed, total cost, revenue, and profit per bird from chicks placed, mortality, FCR, and prices.',
    h1: 'Broiler Production & Profit Calculator',
    heroSub: 'Plan a broiler batch end to end: enter chicks placed, mortality, target weight, FCR, and your prices to see feed needed, total cost, revenue, and profit per bird.',
    intro:
      'Before you place a broiler batch, it pays to know the likely outcome. This free calculator projects the full economics of a batch — birds sold, feed required, total cost, revenue, and net profit — from a handful of planning numbers. No sign-up required.',
    formula: [
      'Birds sold = chicks placed × (1 − mortality %).',
      'Total live weight = birds sold × target weight per bird.',
      'Feed needed = total live weight × FCR, and feed cost = feed needed × feed price.',
      'Net profit = revenue (live weight × sell price) − total cost (feed + chicks + other).',
    ],
    assumptions: [
      '"Other cost per chick" covers medication, labour, energy, and bedding, applied per chick placed.',
      'Sell price is per kilogram of live weight; adjust if you sell dressed or per bird.',
      'Mortality is applied once across the whole batch; it does not model age-specific losses.',
    ],
    faqs: [
      { q: 'How many bags of feed will my batch need?', a: 'The calculator shows total feed in kilograms. Divide by your bag size (e.g. 25 kg) to get the number of bags.' },
      { q: 'What mortality should I assume?', a: 'Well-managed broiler batches often run 3–6% mortality, but use your own farm’s recent history for the most realistic projection.' },
      { q: 'Does it include fixed costs like housing?', a: 'No. It covers the variable cost of the batch. Add fixed or overhead costs separately using the farm operating cost calculator.' },
    ],
    featureLink: { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
    related: [
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'Farm operating cost calculator', to: '/farm-operating-cost-calculator' },
    ],
  },
  {
    slug: 'egg-production-calculator',
    keyword: 'Egg production calculator',
    emoji: '🥚',
    metaTitle: 'Egg Production Calculator — Free | AgriManagerX',
    metaDescription:
      'Free egg production calculator. Enter hens, laying percentage, and period to estimate total eggs, eggs per day, and crates. No sign-up required.',
    h1: 'Egg Production Calculator',
    heroSub: 'Estimate how many eggs and crates your flock will produce from the number of hens, their laying percentage, and the period.',
    intro:
      'Knowing expected egg output helps you plan sales, packaging, and cash flow. This free calculator estimates total eggs, eggs per day, and crates from your flock size and laying percentage. No sign-up required.',
    formula: [
      'Eggs per day = hens × (laying percentage ÷ 100).',
      'Total eggs = eggs per day × number of days.',
      'Crates = total eggs ÷ 30.',
    ],
    assumptions: [
      'Laying percentage is hen-day production: eggs collected per 100 hens per day.',
      'A crate is taken as 30 eggs (adjust mentally if your market uses trays of a different size).',
      'It assumes a steady laying percentage across the period; real lay curves rise to a peak and then decline with flock age.',
    ],
    faqs: [
      { q: 'What laying percentage should I use?', a: 'A healthy commercial flock at peak often lays 85–95%. Earlier and later in the cycle it is lower. Use your own recent collection figures for accuracy.' },
      { q: 'How many eggs are in a crate?', a: 'This calculator uses 30 eggs per crate, the common standard in many markets.' },
      { q: 'Why is my real output lower than the estimate?', a: 'Laying percentage falls as the flock ages, and disease, heat, or feed changes reduce lay. Tracking actual collection daily is the only way to catch a dip early.' },
    ],
    featureLink: { label: 'Layer farm management software', to: '/layer-farm-management-software' },
    related: [
      { label: 'Cost per crate of eggs calculator', to: '/cost-per-crate-of-eggs-calculator' },
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
    ],
  },
  {
    slug: 'cost-per-crate-of-eggs-calculator',
    keyword: 'Cost per crate of eggs calculator',
    emoji: '📦',
    metaTitle: 'Cost Per Crate of Eggs Calculator — Free | AgriManagerX',
    metaDescription:
      'Free cost per crate of eggs calculator. Enter eggs produced and your feed, labour, and other costs to get cost per crate, cost per egg, and profit per crate.',
    h1: 'Cost Per Crate of Eggs Calculator',
    heroSub: 'Find out what a crate of eggs actually costs you to produce — and whether your selling price leaves a profit.',
    intro:
      'Many egg farmers price their crates without knowing their true cost of production. This free calculator turns your period costs and egg output into cost per egg, cost per crate, and — if you add your selling price — profit per crate. No sign-up required.',
    formula: [
      'Total cost = feed + labour + other costs for the period.',
      'Crates = eggs produced ÷ 30, and cost per crate = total cost ÷ crates.',
      'Cost per egg = total cost ÷ eggs; profit per crate = selling price − cost per crate.',
    ],
    assumptions: [
      'A crate is 30 eggs.',
      'Costs and eggs must cover the same period for the result to be meaningful.',
      'It uses the direct costs you enter; it does not add depreciation or finance costs unless you include them under "other".',
    ],
    faqs: [
      { q: 'Why does cost per crate matter?', a: 'It is your break-even point. If a crate costs more to produce than you sell it for, you lose money on every crate — often without realising until the losses add up.' },
      { q: 'What should go into "other" costs?', a: 'Medication, energy, water, packaging, transport, and any overhead you want reflected in the per-crate cost.' },
      { q: 'How can I lower my cost per crate?', a: 'Feed is usually the biggest lever. Improving feed efficiency and reducing mortality both lower cost per crate — and both depend on tracking your flock closely.' },
    ],
    featureLink: { label: 'Farm accounting software', to: '/farm-accounting-software' },
    related: [
      { label: 'Egg production calculator', to: '/egg-production-calculator' },
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
    ],
  },
  {
    slug: 'poultry-farm-profitability-calculator',
    keyword: 'Poultry farm profitability calculator',
    emoji: '💰',
    metaTitle: 'Poultry Farm Profitability Calculator — Free | AgriManagerX',
    metaDescription:
      'Free poultry farm profitability calculator. Enter revenue and your cost categories to get net profit, profit margin, and return on cost. No sign-up required.',
    h1: 'Poultry Farm Profitability Calculator',
    heroSub: 'Add up your revenue and costs to see your net profit, profit margin, and return on cost for a period or a batch.',
    intro:
      'Whether you run layers, broilers, or both, profitability comes down to revenue against a handful of cost categories. This free calculator gives you net profit, margin, and return on cost in seconds. No sign-up required.',
    formula: [
      'Total cost = feed + stock + labour + health + other.',
      'Net profit = total revenue − total cost.',
      'Profit margin = net profit ÷ revenue; return on cost = net profit ÷ total cost.',
    ],
    assumptions: [
      'Revenue and costs should cover the same period or batch.',
      'Margin is on revenue; return on cost shows profit relative to money spent.',
      'It uses the categories provided; group any costs that do not fit under "other".',
    ],
    faqs: [
      { q: 'What is a healthy profit margin for a poultry farm?', a: 'It varies widely by production unit and market. The more useful question is whether your margin is improving over time and how it compares across your own batches.' },
      { q: 'What is the difference between margin and ROI here?', a: 'Margin is profit as a share of revenue; return on cost is profit as a share of what you spent. Both are useful — ROI highlights how hard your money is working.' },
      { q: 'How do I improve profitability?', a: 'Lower feed cost per unit, reduce mortality, and get better prices. You cannot manage what you do not measure, so tracking per-batch economics is the starting point.' },
    ],
    featureLink: { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
    related: [
      { label: 'Broiler production calculator', to: '/broiler-production-calculator' },
      { label: 'Cost per crate of eggs calculator', to: '/cost-per-crate-of-eggs-calculator' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
    ],
  },
  {
    slug: 'fish-farming-profitability-calculator',
    keyword: 'Fish farming profitability calculator',
    emoji: '🐟',
    metaTitle: 'Fish Farming Profitability Calculator — Free | AgriManagerX',
    metaDescription:
      'Free fish farming profitability calculator for catfish and tilapia. Project harvest weight, feed needed, total cost, revenue, profit, and cost per kilo.',
    h1: 'Fish Farming Profitability Calculator',
    heroSub: 'Project a pond or tank from stocking to harvest: enter fingerlings, survival, harvest weight, FCR, and prices to see profit and cost per kilo.',
    intro:
      'Feed and fingerlings dominate the cost of a fish batch, and small changes in survival or FCR move the margin a lot. This free calculator projects harvest weight, feed needed, total cost, revenue, profit, and cost per kilo for catfish, tilapia, and other species. No sign-up required.',
    formula: [
      'Fish harvested = fingerlings stocked × (survival % ÷ 100).',
      'Total weight = fish harvested × harvest weight per fish; feed needed = total weight × FCR.',
      'Net profit = revenue (total weight × sell price) − total cost (feed + fingerlings + other).',
    ],
    assumptions: [
      'Harvest weight is the average weight per fish at sale.',
      '"Other cost total" covers labour, water, medication, and energy for the whole batch.',
      'Sell price and cost per kilo are per kilogram of harvested fish.',
    ],
    faqs: [
      { q: 'Does this work for catfish and tilapia?', a: 'Yes. The calculation is species-agnostic — enter the survival rate, harvest weight, and FCR typical for your species and system.' },
      { q: 'What FCR should I expect for fish?', a: 'It depends on species, feed, and water quality. Use your own pond records where you have them; the calculator makes it easy to test best- and worst-case FCR.' },
      { q: 'Why is cost per kilo so important?', a: 'It is your break-even price. If the market price per kilo is below your cost per kilo, the batch loses money — better to know before you stock than after you harvest.' },
    ],
    featureLink: { label: 'Fish farm management software', to: '/fish-farm-management-software' },
    related: [
      { label: 'Feed conversion ratio calculator', to: '/feed-conversion-ratio-calculator' },
      { label: 'Livestock mortality rate calculator', to: '/livestock-mortality-rate-calculator' },
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
    ],
  },
  {
    slug: 'livestock-mortality-rate-calculator',
    keyword: 'Livestock mortality rate calculator',
    emoji: '📉',
    metaTitle: 'Livestock Mortality Rate Calculator — Free | AgriManagerX',
    metaDescription:
      'Free livestock mortality rate calculator. Enter opening stock and deaths to get your mortality rate, survival rate, and animals remaining. No sign-up required.',
    h1: 'Livestock Mortality Rate Calculator',
    heroSub: 'Work out your mortality and survival rate for any flock or herd from opening stock and deaths in the period.',
    intro:
      'Mortality rate is a core health and economics indicator for any livestock, poultry, or fish operation. This free calculator gives you the mortality rate, survival rate, and animals remaining in seconds. No sign-up required.',
    formula: [
      'Mortality rate = deaths ÷ opening stock × 100.',
      'Survival rate = (opening stock − deaths) ÷ opening stock × 100.',
      'Animals remaining = opening stock − deaths − culls.',
    ],
    assumptions: [
      'Opening stock is the number of animals at the start of the period.',
      'Culls (animals removed alive) are excluded from the mortality rate but reduce the number remaining.',
      'For a fair comparison, use the same period length across batches.',
    ],
    faqs: [
      { q: 'How is mortality rate calculated?', a: 'Divide the number of deaths by the opening stock, then multiply by 100 to get a percentage.' },
      { q: 'What mortality rate is normal?', a: 'It varies by species, age, and system. What matters most is catching a rising trend early — a mortality spike is often the first sign of disease.' },
      { q: 'Should culls count as mortality?', a: 'No. Culls are animals removed alive (for sale or welfare reasons). This calculator keeps them out of the mortality rate but subtracts them from the animals remaining.' },
    ],
    featureLink: { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
    related: [
      { label: 'Broiler production calculator', to: '/broiler-production-calculator' },
      { label: 'Fish farming profitability calculator', to: '/fish-farming-profitability-calculator' },
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
    ],
  },
  {
    slug: 'farm-operating-cost-calculator',
    keyword: 'Farm operating cost calculator',
    emoji: '🧮',
    metaTitle: 'Farm Operating Cost Calculator — Free | AgriManagerX',
    metaDescription:
      'Free farm operating cost calculator. Add up feed, labour, health, energy, and more to get total operating cost, cost per unit, and your cost structure.',
    h1: 'Farm Operating Cost Calculator',
    heroSub: 'Add your operating cost categories to see your total running cost, cost per unit of output, and where the money actually goes.',
    intro:
      'Operating costs decide whether a farm makes money. This free calculator totals your running costs, works out cost per unit of output, and shows your cost structure as a percentage breakdown — so you can see where the big money goes. No sign-up required.',
    formula: [
      'Total operating cost = sum of all cost categories entered.',
      'Cost per unit = total operating cost ÷ output units (birds, kg, crates, etc.).',
      'Each category’s share = category cost ÷ total × 100.',
    ],
    assumptions: [
      'These are operating (running) costs, not one-off capital costs like buildings or equipment purchases.',
      'Enter all figures for the same period.',
      'Output units are optional and only used for the cost-per-unit figure.',
    ],
    faqs: [
      { q: 'What counts as an operating cost?', a: 'Recurring running costs: feed, labour, health and medication, energy, water, transport, maintenance, and other day-to-day expenses. Capital purchases are separate.' },
      { q: 'Why look at the cost structure breakdown?', a: 'Knowing that feed is, say, 70% of your cost tells you where to focus. A 5% saving on your biggest cost beats a 50% saving on a tiny one.' },
      { q: 'How do I get cost per bird or per kilo?', a: 'Enter your output in the optional units field — number of birds, kilograms, or crates — and the calculator divides total cost by it.' },
    ],
    featureLink: { label: 'Farm accounting software', to: '/farm-accounting-software' },
    related: [
      { label: 'Poultry farm profitability calculator', to: '/poultry-farm-profitability-calculator' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
    ],
  },
]

export function getCalculator(slug: string): Calculator | undefined {
  return CALCULATORS.find((c) => c.slug === slug)
}

export const CALCULATORS_HUB = {
  slug: 'farm-calculators',
  metaTitle: 'Free Farm Calculators — Poultry, Fish & Livestock | AgriManagerX',
  metaDescription:
    'Free farm calculators for poultry, fish, and livestock farmers: FCR, broiler production, egg production, cost per crate, profitability, mortality, and operating cost. No sign-up.',
  h1: 'Free Farm Calculators',
  heroSub:
    'A growing set of free tools for poultry, fish, and livestock farmers. No sign-up, works on your phone, and the maths is explained on every page.',
}
