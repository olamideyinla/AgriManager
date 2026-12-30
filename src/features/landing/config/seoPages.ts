/**
 * Content for the SEO vertical landing pages rendered by SeoLandingPage.
 *
 * Single source of truth: the route list, the prerender manifest
 * (src/prerender/entry-server.tsx) and the generated sitemap all derive from
 * SEO_PAGES, so adding an entry here publishes a fully prerendered, indexed
 * page with no other wiring.
 *
 * Rule honoured throughout: every capability described maps to real product
 * functionality (the six modules in config/modules.ts and the EnterpriseTypes
 * in shared/types/enterprise.ts). Nothing here invents features.
 */

export type SeoFaq = { q: string; a: string }
export type SeoSection = { h2: string; body: string; bullets?: string[] }
export type SeoRelatedLink = { label: string; to: string }

export type SeoPage = {
  slug: string
  keyword: string
  emoji: string
  badge: string
  metaTitle: string
  metaDescription: string
  h1: string
  heroSub: string
  intro: string
  problemTitle: string
  problems: string[]
  solutionTitle: string
  solutionIntro: string
  sections: SeoSection[]
  example: { title: string; body: string }
  faqs: SeoFaq[]
  related: SeoRelatedLink[]
  ctaLine: string
  ctaLabel: string
}

export const SEO_PAGES: SeoPage[] = [
  {
    slug: 'poultry-farm-management-software',
    keyword: 'Poultry farm management software',
    emoji: '🐔',
    badge: 'Poultry',
    metaTitle: 'Poultry Farm Management Software | AgriManagerX',
    metaDescription:
      'Poultry farm management software for layers and broilers. Track feed, mortality, eggs, weight, and cost per bird from your phone — even offline. Free to start.',
    h1: 'Poultry Farm Management Software for Layers & Broilers',
    heroSub:
      'Record feed, mortality, eggs, and weight from the pen on your phone — then see feed conversion, cost per bird, and batch profit without touching a spreadsheet.',
    intro:
      'AgriManagerX is poultry farm management software built for the way real poultry farms run: records made in the house by the people doing the work, visible to the owner wherever they are. It covers both layer and broiler operations, works offline on an ordinary Android or iOS phone, and turns the daily feed, water, mortality, and egg entries into the numbers that actually tell you whether a batch is making money.',
    problemTitle: 'Why poultry farms lose money they never see',
    problems: [
      'A mortality spike starts on Monday but nobody adds up the tally until the batch is sold — and the loss is already baked in.',
      'Feed is the biggest cost on the farm, yet feed conversion is rarely calculated until it is far too late to correct.',
      'Egg counts, feed bags, and drug purchases live in three different notebooks, so cost per crate and cost per bird are guesses.',
      'The owner is not in the house every hour, and right now, if they are not there, they simply do not know what happened.',
    ],
    solutionTitle: 'One live record of every flock',
    solutionIntro:
      'AgriManagerX gives you a live picture of every flock — feed, water, mortality, weight, eggs, and cost — updated by your team as the work happens and visible to you from anywhere.',
    sections: [
      {
        h2: 'Daily flock records in seconds',
        body: 'Workers log feed, water, mortality, and observations straight from the poultry house, even with no signal. Entries sync automatically the moment a connection returns, so the record is complete because entering it is finally easy.',
        bullets: [
          'Feed and water consumption per house, per day',
          'Mortality with cause logging so patterns surface early',
          'Fast, one-hand entry designed for use inside the house',
          'Full offline capture with automatic sync',
        ],
      },
      {
        h2: 'Feed conversion and cost per bird, calculated live',
        body: 'Because feed and stock counts are recorded as they happen, AgriManagerX computes feed conversion ratio and cost per bird continuously — not in a post-mortem after the birds are gone. Underperformance shows up in days, while you can still act on it.',
        bullets: [
          'Live feed conversion ratio (FCR) per batch',
          'Feed cost, medicine cost, and losses rolled into cost per bird',
          'Weight and growth tracked against your targets',
        ],
      },
      {
        h2: 'Health, vaccination, and treatment schedules',
        body: 'Vaccination and treatment schedules come with automatic reminders, so nothing slips in a busy week. Treatments are logged against the flock, and drug withdrawal periods are tracked so birds are never sold inside a withdrawal window.',
      },
      {
        h2: 'Batch economics and whole-farm profit',
        body: 'Every batch closes out with its real margin — feed, medicine, labour, and mortality against revenue. The financial dashboard rolls flocks up into whole-farm profit and loss, so the farm stops being a mystery and starts being a business you control.',
      },
    ],
    example: {
      title: 'Worked example: catching a bad batch early',
      body: 'A 2,000-bird broiler batch is eating to target on paper, but AgriManagerX shows FCR drifting from 1.6 toward 1.9 over five days while daily weight gain flattens. That early signal — visible before the batch is anywhere near market weight — is the difference between adjusting feed or ventilation now and discovering a thin-margin batch only at sale. The same records later produce the cost-per-bird figure you take to your buyer.',
    },
    faqs: [
      {
        q: 'Does the poultry software work for both layers and broilers?',
        a: 'Yes. AgriManagerX supports layer and broiler enterprises side by side, each with the right records — egg production and laying percentage for layers, weight gain and feed conversion for broilers — on the same farm account.',
      },
      {
        q: 'Can workers record flock data without internet?',
        a: 'Yes. The app is offline-first. Workers capture feed, mortality, and egg records in the house with no signal, and everything syncs automatically when the phone is back online.',
      },
      {
        q: 'How does it calculate cost per bird?',
        a: 'It combines the feed, medicine, and other inputs recorded against a flock with mortality and current stock counts, so cost per bird and cost per crate update as the batch runs rather than only at closeout.',
      },
      {
        q: 'Is there a free plan for small poultry farms?',
        a: 'Yes. The free plan covers up to three enterprises with full daily tracking and the financial dashboard, and it works offline. You can upgrade for team access, PDF reports, payroll, and invoicing when you are ready.',
      },
    ],
    related: [
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
      { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Livestock operations', to: '/solutions/livestock' },
    ],
    ctaLine: "Your birds can't tell you when something's wrong. Your data can.",
    ctaLabel: 'Talk to Sales About Poultry',
  },
  {
    slug: 'layer-farm-management-software',
    keyword: 'Layer farm management software',
    emoji: '🥚',
    badge: 'Layers',
    metaTitle: 'Layer Farm Management Software | Egg Production | AgriManagerX',
    metaDescription:
      'Layer farm management software to track egg production, laying percentage, feed, and cost per crate. Works offline on any phone. Free to start with AgriManagerX.',
    h1: 'Layer Farm Management Software for Egg Producers',
    heroSub:
      'Track daily egg collection, laying percentage, feed, and mortality per house — and see cost per crate and profit per flock as the records come in.',
    intro:
      'AgriManagerX is layer farm management software for commercial egg producers. It records daily egg collection and feed by house, tracks laying percentage against the age of the flock, and turns those entries into cost per crate and profit per flock — the two numbers that decide whether your layer operation is actually working.',
    problemTitle: 'The hidden leaks in a layer operation',
    problems: [
      'Lay percentage drops a few points and nobody notices until a month of production has quietly gone missing.',
      'Egg sales, feed deliveries, and crate counts are recorded in separate books, so cost per crate is never really known.',
      'Depletion and culling decisions are made on gut feel instead of on the point where a flock stops paying for its feed.',
      'Spent-hen sales and grading are not tracked, so the true revenue of the flock is understated.',
    ],
    solutionTitle: 'Every house, every day, fully accounted for',
    solutionIntro:
      'AgriManagerX records egg collection, feed, and mortality per house and holds them against flock age, so laying performance and economics are visible every single day.',
    sections: [
      {
        h2: 'Daily egg collection and laying percentage',
        body: 'Log eggs collected per house in seconds, including grading where you use it. The system holds collection against bird numbers and flock age so your laying percentage — and any dip in it — is visible the day it happens, not at the end of the cycle.',
        bullets: [
          'Egg collection per house, per day, offline-capable',
          'Laying percentage against flock age',
          'Mortality and culling with cause logging',
        ],
      },
      {
        h2: 'Cost per crate and feed management',
        body: 'Feed is recorded as it is used and pulled straight from inventory, so feed cost per crate of eggs is calculated live. Low-stock alerts on feed and reorder points mean no emergency feed runs that blow your cost structure for the month.',
        bullets: [
          'Live cost per crate of eggs',
          'Feed drawn from tracked inventory with low-stock alerts',
          'Feed cost trended across the laying cycle',
        ],
      },
      {
        h2: 'Flock depletion and lay-curve decisions',
        body: 'With laying percentage and feed cost both tracked, AgriManagerX shows you the point at which a flock stops earning its keep — so depletion and replacement decisions rest on the lay curve and the numbers, not on a hunch.',
      },
      {
        h2: 'Profit per flock and whole-farm reporting',
        body: 'Egg revenue, spent-hen sales, feed, medicine, and labour roll up into profit per flock and whole-farm profit and loss. Export-ready reports back you up in front of buyers and lenders.',
      },
    ],
    example: {
      title: 'Worked example: the flock that stopped paying',
      body: 'A 1,500-bird layer flock is past peak and holding at 68% lay. AgriManagerX shows feed cost per crate climbing week on week as production eases, and pinpoints the week where cost per crate overtakes your farm-gate price. That is the depletion signal — and it is on the screen weeks before it would have shown up in an end-of-cycle reckoning.',
    },
    faqs: [
      {
        q: 'Can I track egg production per house or pen?',
        a: 'Yes. Egg collection, feed, and mortality are all recorded per house, so you can compare houses and see which flocks are carrying the farm and which are lagging.',
      },
      {
        q: 'Does it calculate cost per crate of eggs?',
        a: 'Yes. Feed and other inputs recorded against a flock are combined with egg collection to produce cost per crate continuously through the laying cycle.',
      },
      {
        q: 'Will it help me decide when to deplete a flock?',
        a: 'It tracks laying percentage against flock age alongside feed cost per crate, so you can see the point where a flock no longer covers its running cost and plan replacement with evidence.',
      },
      {
        q: 'Does it work offline in the laying house?',
        a: 'Yes. Records are captured offline on a phone and sync automatically when a connection returns.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
    ],
    ctaLine: 'Know your cost per crate before the month is over.',
    ctaLabel: 'Talk to Sales About Layers',
  },
  {
    slug: 'broiler-farm-management-software',
    keyword: 'Broiler farm management software',
    emoji: '🍗',
    badge: 'Broilers',
    metaTitle: 'Broiler Farm Management Software | Feed Conversion | AgriManagerX',
    metaDescription:
      'Broiler farm management software to track feed conversion, weight gain, mortality, and cost per bird. See the best day to sell. Works offline. Free to start.',
    h1: 'Broiler Farm Management Software for Meat Birds',
    heroSub:
      'Track feed conversion, daily weight gain, and mortality per batch — and know the most profitable day to sell before your feed cost eats the margin.',
    intro:
      'AgriManagerX is broiler farm management software built around the two things that make or break a meat-bird batch: feed conversion and timing. It records feed, weight, and mortality as the batch grows, calculates FCR and cost per bird live, and helps you find the day where the next kilo of gain costs more than it is worth.',
    problemTitle: 'Where broiler margin disappears',
    problems: [
      'Feed is 60–70% of the cost of a bird, yet FCR is usually only known after the batch has already been sold.',
      'Birds are held too long "to put on weight", while feed quietly turns margin into loss past the economic sell point.',
      'A mortality problem in week two is spotted in week five, when the batch is already compromised.',
      'Cost per bird is a rough average, so you negotiate with buyers without knowing your real floor price.',
    ],
    solutionTitle: 'Run every batch on live numbers',
    solutionIntro:
      'AgriManagerX turns daily feed, weight, and mortality entries into live feed conversion, cost per bird, and a clear view of the economic sell point.',
    sections: [
      {
        h2: 'Live feed conversion ratio per batch',
        body: 'Feed recorded against the batch plus regular weight sampling gives you FCR that updates continuously. A drift from target shows up in days, so you can correct feed, water, or ventilation while it still changes the outcome.',
        bullets: [
          'Continuous FCR per batch',
          'Daily or periodic weight sampling against growth targets',
          'Feed drawn from tracked inventory',
        ],
      },
      {
        h2: 'The most profitable day to sell',
        body: 'As birds grow, each additional kilo of gain costs more feed. AgriManagerX holds live feed cost against weight gain so you can see where marginal feed cost overtakes marginal value — the economic sell point — instead of holding birds on gut feel.',
      },
      {
        h2: 'Mortality and health tracking',
        body: 'Mortality is logged with cause, and vaccination and treatment schedules carry automatic reminders. Drug withdrawal periods are tracked so no batch is sold inside a withdrawal window.',
        bullets: [
          'Mortality with cause logging and early-pattern alerts',
          'Vaccination and treatment reminders',
          'Withdrawal-period tracking before sale',
        ],
      },
      {
        h2: 'Cost per bird and batch closeout',
        body: 'Every batch closes out with feed, medicine, labour, and mortality set against revenue, giving you a true cost per bird and batch margin — the floor price you take into every buyer negotiation.',
      },
    ],
    example: {
      title: 'Worked example: finding the sell point',
      body: 'A broiler batch is gaining well at day 35, but AgriManagerX shows the feed needed for each extra 100g of live weight climbing sharply while the market price per kilo is flat. The system flags that marginal feed cost has crossed marginal value around day 38 — the point past which holding the birds burns margin. You sell on evidence, not on "a few more days".',
    },
    faqs: [
      {
        q: 'How does it calculate feed conversion ratio?',
        a: 'FCR is derived from feed recorded against the batch and weight captured through sampling, updating continuously so you see trends rather than a single end-of-batch figure.',
      },
      {
        q: 'Can it really tell me the best day to sell?',
        a: 'It shows live feed cost against weight gain so you can see where the cost of additional gain overtakes its value. The decision stays yours — the software gives you the numbers to make it.',
      },
      {
        q: 'Does it track drug withdrawal periods?',
        a: 'Yes. Treatments are logged against the batch with withdrawal periods tracked, so you are warned before selling birds still inside a withdrawal window.',
      },
      {
        q: 'Is it free to start?',
        a: 'Yes. The free plan covers up to three enterprises with full daily tracking and the financial dashboard, and works offline.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Layer farm management software', to: '/layer-farm-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Livestock operations', to: '/solutions/livestock' },
    ],
    ctaLine: 'Stop feeding margin away. Sell on the numbers.',
    ctaLabel: 'Talk to Sales About Broilers',
  },
  {
    slug: 'fish-farm-management-software',
    keyword: 'Fish farm management software',
    emoji: '🐟',
    badge: 'Aquaculture',
    metaTitle: 'Fish Farm Management Software | Aquaculture | AgriManagerX',
    metaDescription:
      'Fish farm management software for catfish and tilapia. Track stocking, feed, growth, mortality, and cost per kilo per pond. Works offline. Free to start.',
    h1: 'Fish Farm Management Software for Aquaculture',
    heroSub:
      'Track stocking, feeding, sampling, and mortality per pond or tank — and see feed conversion and cost per kilo as your fish grow.',
    intro:
      'AgriManagerX is fish farm management software for catfish, tilapia, and other aquaculture operations. It records stocking, daily feeding, growth sampling, and mortality per pond or tank, and converts them into feed conversion and cost per kilo — so you manage each pond as a unit that either makes money or does not.',
    problemTitle: 'What sinks a fish-farming margin',
    problems: [
      'Feed is the dominant cost, but feeding rates drift from the table and feed conversion is rarely tracked per pond.',
      'Mortality in a pond goes unrecorded day to day, so stocking density and survival are never really known at harvest.',
      'Growth sampling is irregular, so nobody knows whether fish are on track to reach market size on schedule.',
      'Cost per kilo at harvest is a guess, making pricing and the decision to restock pure instinct.',
    ],
    solutionTitle: 'Manage each pond as its own enterprise',
    solutionIntro:
      'AgriManagerX tracks stocking, feed, growth, and losses per pond, turning them into live feed conversion and cost per kilo for every batch of fish.',
    sections: [
      {
        h2: 'Stocking and pond records',
        body: 'Record each stocking event — numbers, source, and date — against the pond or tank. Every pond becomes a managed batch with its own survival, growth, and cost history from fingerling to harvest.',
        bullets: [
          'Stocking events per pond or tank',
          'Stocking density and running survival',
          'Full batch history from stocking to harvest',
        ],
      },
      {
        h2: 'Feeding and feed conversion',
        body: 'Daily feed is logged per pond and drawn from tracked inventory, so feed conversion and feed cost per kilo are calculated as the fish grow — not reconstructed afterwards. Feeding drift away from plan is visible immediately.',
        bullets: [
          'Daily feed per pond, offline-capable',
          'Live feed conversion ratio and feed cost per kilo',
          'Feed stock tracked with low-stock alerts',
        ],
      },
      {
        h2: 'Growth sampling and harvest planning',
        body: 'Regular weight sampling is held against target growth, so you know whether each pond will hit market size on schedule and can plan harvests and restocking around real data.',
      },
      {
        h2: 'Cost per kilo and pond profitability',
        body: 'At harvest, feed, fingerlings, medicine, and labour are set against revenue to give cost per kilo and profit per pond — the figures that drive your pricing and your restocking decisions.',
      },
    ],
    example: {
      title: 'Worked example: comparing two ponds',
      body: 'Two catfish ponds were stocked the same week. AgriManagerX shows pond A tracking an FCR of 1.5 and pond B drifting to 1.9 on the same feed — a gap that, left unseen, would quietly halve the margin on pond B. With both ponds on screen, you investigate water quality and feeding on B now, not at a disappointing harvest.',
    },
    faqs: [
      {
        q: 'Does it support catfish and tilapia?',
        a: 'Yes. The fish enterprise type handles any species you stock; you record stocking, feed, sampling, and harvest per pond or tank regardless of species.',
      },
      {
        q: 'Can I track each pond separately?',
        a: 'Yes. Each pond or tank is its own batch with independent stocking, feed, growth, mortality, and cost records, so you can compare ponds directly.',
      },
      {
        q: 'How is cost per kilo worked out?',
        a: 'Feed, fingerlings, medicine, and other inputs recorded against a pond are combined with the harvested weight to give cost per kilo, updated as the batch runs.',
      },
      {
        q: 'Does it work without internet at the ponds?',
        a: 'Yes. Feeding and sampling are recorded offline on a phone and sync automatically when a connection returns.',
      },
    ],
    related: [
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Livestock operations', to: '/solutions/livestock' },
    ],
    ctaLine: 'Every pond is a business. Run it like one.',
    ctaLabel: 'Talk to Sales About Fish Farms',
  },
  {
    slug: 'livestock-management-software',
    keyword: 'Cattle and livestock management software',
    emoji: '🐄',
    badge: 'Livestock',
    metaTitle: 'Cattle & Livestock Management Software | AgriManagerX',
    metaDescription:
      'Cattle and livestock management software to track herds, individual animals, health, breeding, weight, and cost per head. Works offline. Free to start.',
    h1: 'Cattle & Livestock Management Software',
    heroSub:
      'Track herds and individual animals — health, feed, breeding, weight, and losses — with a live cost per head and full traceability from arrival to sale.',
    intro:
      'AgriManagerX is cattle and livestock management software for dairy and beef herds and mixed livestock operations. It handles both batch records and an individual animal registry, tracks health and breeding events, monitors weight against targets, and gives you a live cost per head with the kind of records that make your farm credible to buyers, vets, and lenders.',
    problemTitle: 'Where livestock operations get caught out',
    problems: [
      'A disease noticed two days late spreads through the whole herd before anyone reacts.',
      'Breeding and calving events live in a diary, so reproductive performance is never properly measured.',
      'Feed conversion and cost per head quietly worsen for weeks before anyone checks.',
      'When a buyer, vet, or lender asks for history, the records are scattered across notebooks — or missing.',
    ],
    solutionTitle: 'See every animal, every day, from anywhere',
    solutionIntro:
      'AgriManagerX gives you a live picture of every animal and every herd — health, feed, growth, breeding, and losses — updated as the work happens and visible wherever you are.',
    sections: [
      {
        h2: 'Herd and individual animal records',
        body: 'Work at the level that suits each enterprise: batch and flock records for scale, or an individual animal registry with tag numbers, weights, and full life history for breeding stock and high-value animals.',
        bullets: [
          'Individual animal registry with weight history',
          'Batch and herd records for larger groups',
          'Full history from arrival to sale',
        ],
      },
      {
        h2: 'Health, vaccination, and treatment management',
        body: 'Vaccination and treatment schedules carry automatic reminders so routine health work is never missed. Treatments are logged per animal or group, with drug withdrawal periods tracked ahead of any sale.',
        bullets: [
          'Scheduled vaccinations and treatments with reminders',
          'Treatment logs per animal or group',
          'Withdrawal-period tracking before sale',
        ],
      },
      {
        h2: 'Breeding and reproductive events',
        body: 'Service, pregnancy, and calving events are recorded against each animal, so reproductive performance — calving intervals, success rates — becomes a measured number instead of a vague impression.',
      },
      {
        h2: 'Growth, feed, and cost per head',
        body: 'Weights are tracked against targets and feed is recorded as it is used, so underperformance surfaces in days and every batch or animal ends with a true cost per head and margin.',
      },
    ],
    example: {
      title: 'Worked example: catching a mortality pattern early',
      body: 'Across a beef herd, AgriManagerX flags three mortalities logged in one pen within 48 hours, each with a similar cause note. That cluster — easy to miss when losses are scattered through a paper book — prompts an early vet call and isolation, while intervention is still cheap and the rest of the herd is still protected.',
    },
    faqs: [
      {
        q: 'Does it handle both dairy and beef cattle?',
        a: 'Yes. AgriManagerX supports dairy and beef enterprises, and other livestock such as pigs, rabbits, and custom animal types, on the same farm account.',
      },
      {
        q: 'Can I track individual animals as well as herds?',
        a: 'Yes. You can keep an individual animal registry with tags, weights, and life history for breeding and high-value stock, and use batch records for larger groups.',
      },
      {
        q: 'Does it record breeding and calving?',
        a: 'Yes. Reproductive events are recorded per animal so you can measure calving intervals and reproductive performance over time.',
      },
      {
        q: 'Will the records satisfy buyers and lenders?',
        a: 'The system builds a complete, exportable history per animal and per batch — arrivals, health, weights, and costs — which is exactly the kind of record buyers, vets, and lenders ask for.',
      },
    ],
    related: [
      { label: 'Pig farm management software', to: '/pig-farm-management-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Livestock operations', to: '/solutions/livestock' },
    ],
    ctaLine: "Your animals can't tell you when something's wrong. Your data can.",
    ctaLabel: 'Talk to Sales About Livestock',
  },
  {
    slug: 'pig-farm-management-software',
    keyword: 'Pig farm management software',
    emoji: '🐖',
    badge: 'Piggery',
    metaTitle: 'Pig Farm Management Software | Piggery | AgriManagerX',
    metaDescription:
      'Pig farm management software for breeding and grow-finish piggeries. Track litters, feed, weight gain, mortality, and cost per pig. Works offline. Free to start.',
    h1: 'Pig Farm Management Software for Piggeries',
    heroSub:
      'Track breeding, farrowing, feed, and weight gain across breeding and grow-finish herds — with a live feed conversion and cost per pig.',
    intro:
      'AgriManagerX is pig farm management software for piggeries running breeding and grow-finish operations. It records breeding and farrowing events, tracks feed and weight gain through the grow-finish stage, logs mortality with cause, and turns it all into live feed conversion and cost per pig.',
    problemTitle: 'What erodes a piggery’s margin',
    problems: [
      'Sow productivity — litters per year, pigs weaned per litter — is rarely measured, so poor performers stay in the herd too long.',
      'Feed conversion through grow-finish drifts unnoticed, and feed is the largest cost in the operation.',
      'Mortality, especially pre-weaning, is under-recorded, so the real survival rate is unknown.',
      'Cost per pig at sale is a rough average, so pricing and culling decisions are guesswork.',
    ],
    solutionTitle: 'Breeding and grow-finish on one record',
    solutionIntro:
      'AgriManagerX tracks the whole cycle — breeding, farrowing, grow-finish feed and weight — so sow productivity and cost per pig are measured, not estimated.',
    sections: [
      {
        h2: 'Breeding and farrowing records',
        body: 'Service, farrowing, and weaning events are recorded against each sow, so litters per year, litter size, and pigs weaned become real numbers you can use to decide which sows earn their place.',
        bullets: [
          'Service, farrowing, and weaning events per sow',
          'Litter size and pigs weaned per litter',
          'Reproductive performance measured over time',
        ],
      },
      {
        h2: 'Grow-finish feed conversion and weight gain',
        body: 'Through the grow-finish stage, feed is recorded against the batch and weight is sampled against targets, giving live feed conversion and daily gain — so a drift from target is caught in days.',
        bullets: [
          'Live feed conversion for grow-finish batches',
          'Weight gain against growth targets',
          'Feed drawn from tracked inventory',
        ],
      },
      {
        h2: 'Health and mortality tracking',
        body: 'Mortality is logged with cause — including pre-weaning losses — and vaccination and treatment schedules carry reminders, with withdrawal periods tracked ahead of sale.',
      },
      {
        h2: 'Cost per pig and batch economics',
        body: 'Feed, medicine, labour, and losses are set against revenue to give a true cost per pig and batch margin, so pricing and culling rest on evidence.',
      },
    ],
    example: {
      title: 'Worked example: the under-performing sow',
      body: 'Across a breeding herd, AgriManagerX surfaces one sow averaging 8.5 pigs weaned per litter against a herd average of 11, over three litters. That gap — invisible in a stack of farrowing notes — makes the culling decision obvious and lifts the productivity of the whole breeding herd.',
    },
    faqs: [
      {
        q: 'Does it support both breeding and grow-finish herds?',
        a: 'Yes. AgriManagerX has dedicated breeding and grow-finish pig enterprise types, so you can run the full cycle on one farm account.',
      },
      {
        q: 'Can I track sow productivity?',
        a: 'Yes. Service, farrowing, and weaning events are recorded per sow, so litters per year and pigs weaned per litter are measured and comparable across the herd.',
      },
      {
        q: 'How is cost per pig calculated?',
        a: 'Feed and other inputs recorded against a batch are combined with mortality and stock counts to give cost per pig, updated as the batch runs.',
      },
      {
        q: 'Does it work offline in the piggery?',
        a: 'Yes. All records are captured offline on a phone and sync automatically when a connection returns.',
      },
    ],
    related: [
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
    ],
    ctaLine: 'Measure the herd, not just the notebook.',
    ctaLabel: 'Talk to Sales About Piggery',
  },
  {
    slug: 'crop-farm-management-software',
    keyword: 'Crop farm management software',
    emoji: '🌾',
    badge: 'Crops',
    metaTitle: 'Crop Farm Management Software | Field Records | AgriManagerX',
    metaDescription:
      'Crop farm management software to plan seasons, log field activities and inputs, and track yield and cost per field. Works offline. Free to start with AgriManagerX.',
    h1: 'Crop Farm Management Software for Field Operations',
    heroSub:
      'Log every activity, input, and harvest per field — so you see cost and performance building through the season, not just at the end.',
    intro:
      'AgriManagerX is crop farm management software that turns fields into managed units. It plans the season, logs planting, spraying, fertilising, and harvest per field, ties every input to the field it went on, and shows cost and yield building as the season runs — so you finally know which fields make money and which ones eat it.',
    problemTitle: 'Why crop decisions arrive too late',
    problems: [
      'You spend on seed, fertiliser, labour, and fuel all season and only find out at harvest whether it worked.',
      'Records are scattered, so next season starts with the same guesses instead of last season’s lessons.',
      'Activities slip — spraying happens late, fertiliser runs out mid-application — and nobody is sure what went on which field.',
      'Cost per field and yield per field are never compared, so there is no basis to change the crop plan.',
    ],
    solutionTitle: 'Turn every field into a managed unit',
    solutionIntro:
      'AgriManagerX logs every activity, input, and harvest per field, so cost and performance are visible through the season and provable at the end.',
    sections: [
      {
        h2: 'Season planning and activity scheduling',
        body: 'Map fields and plots, assign crops, and schedule the season’s activities up front. Scheduled work carries reminders so critical spray and application windows are not missed in a busy week.',
        bullets: [
          'Field and plot records with crop assignments',
          'Season plan with scheduled activities and reminders',
          'Activity logging offline, right in the field',
        ],
      },
      {
        h2: 'Input tracking per field',
        body: 'Every bag of fertiliser and litre of chemical is tied to the field it went on and drawn straight from tracked inventory, so input cost per field is accurate and stock never silently runs out mid-application.',
        bullets: [
          'Inputs tied to the exact field',
          'Drawn from inventory with low-stock alerts',
          'A clear record of what was applied where',
        ],
      },
      {
        h2: 'Harvest, yield, and cost per field',
        body: 'Yields are captured per field and compared instantly against the cost that went into them, so field-by-field profitability is clear the moment the harvest is in.',
      },
      {
        h2: 'Season review and next-season planning',
        body: 'At season end you have field-by-field profitability and a full activity record, so next season’s crop plan rests on proof rather than memory.',
      },
    ],
    example: {
      title: 'Worked example: the field that looked fine',
      body: 'Two maize fields yield similarly, but AgriManagerX shows field B absorbed far more fertiliser and a re-spray after a missed window, leaving its margin per hectare well below field A. That comparison — impossible from scattered notes — reshapes next season’s input plan for field B.',
    },
    faqs: [
      {
        q: 'Does it handle both annual and perennial crops?',
        a: 'Yes. AgriManagerX supports annual and perennial crop enterprises, each with field records, activity logs, inputs, and harvest tracking.',
      },
      {
        q: 'Can I see cost and yield per field?',
        a: 'Yes. Inputs and activities are recorded per field and set against the yield from that field, so cost per field and margin per field are clear each season.',
      },
      {
        q: 'Will it remind us about spraying and fertilising?',
        a: 'Yes. Activities scheduled in the season plan carry reminders so critical application windows are not missed.',
      },
      {
        q: 'Can activities be logged without internet?',
        a: 'Yes. Planting, spraying, and harvest are recorded offline in the field and sync automatically when a connection returns.',
      },
    ],
    related: [
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Crop & field management', to: '/solutions/crops' },
    ],
    ctaLine: 'Farm the season with your eyes open.',
    ctaLabel: 'Talk to Sales About Crops',
  },
  {
    slug: 'farm-accounting-software',
    keyword: 'Farm accounting software',
    emoji: '💰',
    badge: 'Finance',
    metaTitle: 'Farm Accounting Software | Profit & Loss | AgriManagerX',
    metaDescription:
      'Farm accounting software that turns daily records into profit and loss per enterprise. Track sales, expenses, receivables, payroll, and invoicing. Free to start.',
    h1: 'Farm Accounting Software Built for Real Farms',
    heroSub:
      'Turn every sale, expense, and input into live profit and loss by enterprise — with receivables, payroll, and invoicing in the same place.',
    intro:
      'AgriManagerX is farm accounting software that speaks farming, not just debits and credits. Because the production records and the money records sit in one system, every sale and expense lands against the right enterprise automatically — so you get profit and loss per flock, per field, and per herd without a single spreadsheet night.',
    problemTitle: 'Why farm books never quite add up',
    problems: [
      'General accounting tools do not know what a flock or a field is, so profit per enterprise is impossible to see.',
      'Sales and expenses are reconstructed from memory and receipts months later, when the detail is already lost.',
      'Money owed by buyers slips through the cracks, and cash flow is a constant surprise.',
      'When a bank asks for figures, pulling together a credible picture takes days of spreadsheet work.',
    ],
    solutionTitle: 'Production and money in one system',
    solutionIntro:
      'AgriManagerX records sales and expenses against the enterprise they belong to, so profit and loss, receivables, and cash position are always current.',
    sections: [
      {
        h2: 'Profit and loss by enterprise',
        body: 'Every sale and expense is tagged to a flock, field, herd, or the whole farm, so the financial dashboard shows profit and loss per enterprise and across the farm — the view that turns the farm from a mystery into a business you control.',
        bullets: [
          'Sales and expenses tagged to each enterprise',
          'Live profit and loss per enterprise and farm-wide',
          'Input costs flow in from production records automatically',
        ],
      },
      {
        h2: 'Receivables and cash flow',
        body: 'Track what each buyer owes and when it is due, so money owed stops slipping through the cracks and your cash position is something you can actually see.',
        bullets: [
          'Accounts receivable with due dates',
          'Outstanding balances per buyer',
          'Recurring transactions for regular costs',
        ],
      },
      {
        h2: 'Payroll and invoicing',
        body: 'Run worker payroll and issue professional invoices and receipts from the same system, so labour cost lands in the right enterprise and sales documents are produced in seconds.',
      },
      {
        h2: 'Bank- and lender-ready reports',
        body: 'Export-ready financial reports — including a loan-readiness view — mean you walk into every bank meeting with real numbers instead of a shoebox of receipts.',
      },
    ],
    example: {
      title: 'Worked example: the enterprise quietly losing money',
      body: 'On paper the farm is profitable, but AgriManagerX’s per-enterprise profit and loss shows the layer unit carrying a loss that the broiler unit was hiding at the farm level. Seeing it by enterprise — not just as one farm total — is what makes the fix possible.',
    },
    faqs: [
      {
        q: 'How is this different from general accounting software?',
        a: 'General tools do not understand farm enterprises. AgriManagerX ties money to flocks, fields, and herds and pulls input costs straight from production records, so you get profit and loss per enterprise, not just a farm-wide total.',
      },
      {
        q: 'Does it track money buyers owe me?',
        a: 'Yes. Accounts receivable tracks outstanding balances per buyer with due dates, so nothing owed is forgotten.',
      },
      {
        q: 'Can it produce invoices and run payroll?',
        a: 'Yes. Invoicing, receipts, and worker payroll are built in, and both flow into the right enterprise’s accounts. These are included on the Pro plan.',
      },
      {
        q: 'Are the reports suitable for a bank or lender?',
        a: 'Yes. Financial reports are export-ready and include a loan-readiness view designed for presenting your farm’s numbers to a lender.',
      },
    ],
    related: [
      { label: 'Farm inventory management software', to: '/farm-inventory-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'All features', to: '/features' },
    ],
    ctaLine: 'Stop guessing whether the farm made money. Know it.',
    ctaLabel: 'Talk to Sales About Accounting',
  },
  {
    slug: 'farm-inventory-management-software',
    keyword: 'Farm inventory management software',
    emoji: '📦',
    badge: 'Inventory',
    metaTitle: 'Farm Inventory Management Software | Stock & Inputs | AgriManagerX',
    metaDescription:
      'Farm inventory management software for feed, seed, fertiliser, and medicine. Real-time stock, low-stock alerts, expiry tracking, and usage tied to production. Free to start.',
    h1: 'Farm Inventory Management Software for Inputs & Stock',
    heroSub:
      'Track feed, seed, fertiliser, medicine, and spare parts across every store — with low-stock alerts, expiry tracking, and usage tied to what it was used on.',
    intro:
      'AgriManagerX is farm inventory management software that treats your stores as what they are: money on shelves. It keeps real-time stock levels across every store, warns you before you run out or before medicine expires, and ties every issue of stock to the animal, field, or machine it was used on — so inputs are accounted for and costed, not just counted.',
    problemTitle: 'What a loose store costs you',
    problems: [
      'Feed or medicine runs out mid-week, forcing an expensive emergency run that wrecks the month’s cost structure.',
      'Medicine and treated feed expire on the shelf because nobody is tracking expiry dates.',
      'Stock quietly disappears with no record of what was used where, so shrinkage is invisible.',
      'Input cost can never be tied back to the flock or field that consumed it, so cost per enterprise is incomplete.',
    ],
    solutionTitle: 'Every input accounted for and connected',
    solutionIntro:
      'AgriManagerX keeps real-time stock across all stores and connects every issue to the animal, field, or machine it served.',
    sections: [
      {
        h2: 'Real-time stock across every store',
        body: 'See current stock levels for feed, seed, fertiliser, medicine, and spare parts across all your stores at a glance, with stock valuation so you know how much capital is sitting on the shelves.',
        bullets: [
          'Live stock levels across multiple stores',
          'Stock valuation at a glance',
          'Receive, issue, and adjust stock with a full history',
        ],
      },
      {
        h2: 'Low-stock alerts and reorder points',
        body: 'Set reorder points and let the system warn you before you run out, so there are no emergency feed runs and no mid-application fertiliser shortages.',
        bullets: [
          'Reorder points with low-stock alerts',
          'Purchase orders and supplier history',
          'Expiry tracking for feed and medicine',
        ],
      },
      {
        h2: 'Usage tied to animals, fields, and machines',
        body: 'When stock is issued it is recorded against the flock, field, or machine that used it, so input cost flows straight into cost per enterprise and shrinkage becomes visible.',
      },
      {
        h2: 'Purchase orders and supplier records',
        body: 'Raise purchase orders, receive against them, and keep a supplier history, so procurement is orderly and what you paid is always on record.',
      },
    ],
    example: {
      title: 'Worked example: no more emergency feed runs',
      body: 'Feed for the broiler house dips below its reorder point and AgriManagerX alerts the manager three days before the house would have run dry. The reorder happens on a normal delivery schedule at the normal price — not as a panic purchase at a premium that quietly erodes the batch margin.',
    },
    faqs: [
      {
        q: 'What kinds of inputs can I track?',
        a: 'Feed, seed, fertiliser, medicine, spare parts — any consumable store. Each item carries stock levels, valuation, and a full movement history.',
      },
      {
        q: 'Will it warn me before stock runs out or expires?',
        a: 'Yes. You set reorder points for low-stock alerts, and expiry tracking flags feed and medicine before it goes out of date.',
      },
      {
        q: 'Does input usage feed into my costs?',
        a: 'Yes. Stock issued is recorded against the animal, field, or machine that used it, so input cost flows into cost per enterprise automatically.',
      },
      {
        q: 'Can I manage multiple stores?',
        a: 'Yes. Stock is tracked across multiple stores with a combined view and valuation.',
      },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'All features', to: '/features' },
    ],
    ctaLine: 'Your stores are money on shelves. Manage them like it.',
    ctaLabel: 'Talk to Sales About Inventory',
  },
  {
    slug: 'farm-production-reporting-software',
    keyword: 'Farm production reporting software',
    emoji: '📊',
    badge: 'Reporting',
    metaTitle: 'Farm Production Reporting Software | KPIs & Reports | AgriManagerX',
    metaDescription:
      'Farm production reporting software that turns daily records into KPIs, batch comparisons, and export-ready reports for banks and buyers. Works offline. Free to start.',
    h1: 'Farm Production Reporting Software & KPIs',
    heroSub:
      'Every record your team makes becomes insight automatically — live KPIs, batch comparisons, and export-ready reports, with no spreadsheet nights.',
    intro:
      'AgriManagerX is farm production reporting software that turns the daily records your team already makes into the numbers that run the farm. Mortality, growth, yield, feed conversion, and cost per unit are calculated automatically and rolled into live KPIs, batch comparisons, and export-ready reports — no formulas, no exports, no Sunday evening with a calculator.',
    problemTitle: 'Why farm reporting usually fails',
    problems: [
      'Numbers live in notebooks and are only added up when something has already gone wrong.',
      'Comparing one batch, field, or season to another means hours of manual spreadsheet work nobody has time for.',
      'Key ratios — feed conversion, mortality rate, yield per hectare — are known late, if at all.',
      'When a bank or buyer wants a report, producing a credible one takes days.',
    ],
    solutionTitle: 'Insight from the records you already make',
    solutionIntro:
      'Because every daily entry flows into the same system, AgriManagerX produces KPIs and reports continuously — not as a separate reporting chore.',
    sections: [
      {
        h2: 'Live performance dashboard',
        body: 'A farm-wide dashboard shows the KPIs that matter — mortality, growth, yield, feed conversion, and cost per animal, field, or batch — updated as records come in, so performance is something you watch rather than reconstruct.',
        bullets: [
          'Farm-wide KPI dashboard',
          'Cost per animal, per field, per batch',
          'Mortality, growth, and yield trends',
        ],
      },
      {
        h2: 'Batch comparison and efficiency analysis',
        body: 'Compare batches, flocks, fields, and seasons side by side to see what actually drives your best results, and run production-efficiency analysis to find where performance is leaking.',
        bullets: [
          'Batch and season comparison',
          'Production-efficiency analysis',
          'Profit and loss by enterprise',
        ],
      },
      {
        h2: 'Export-ready reports for banks and buyers',
        body: 'Produce clean, export-ready reports — including a loan-readiness view — so you walk into every bank meeting and buyer conversation with real numbers behind you.',
      },
      {
        h2: 'Reporting that works offline',
        body: 'Because records are captured offline and synced, reporting reflects what happened in the field and the house — not just what someone remembered to type when they got back to a desk.',
      },
    ],
    example: {
      title: 'Worked example: why batch four beat batch three',
      body: 'Two broiler batches finish weeks apart. AgriManagerX’s batch comparison puts their feed conversion, mortality, and cost per bird side by side and shows batch four’s better margin tracked back to lower first-week mortality. That insight — automatic, not hand-built — becomes the standard you manage the next batch to.',
    },
    faqs: [
      {
        q: 'Do I have to build reports myself?',
        a: 'No. Reports and KPIs are generated automatically from the records your team makes. There are no formulas to write or exports to assemble.',
      },
      {
        q: 'Can I compare batches, fields, or seasons?',
        a: 'Yes. Batch comparison and production-efficiency analysis let you put enterprises side by side to see what drives your best results. Batch comparison is available on the Pro plan.',
      },
      {
        q: 'Are reports suitable for a bank or buyer?',
        a: 'Yes. Reports are export-ready and include a loan-readiness view designed for presenting your farm’s performance to a lender. PDF reports are available on the Pro plan.',
      },
      {
        q: 'Does reporting reflect offline records?',
        a: 'Yes. Offline entries sync automatically, so your KPIs and reports reflect what actually happened in the field and the house.',
      },
    ],
    related: [
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Crop farm management software', to: '/crop-farm-management-software' },
      { label: 'All features', to: '/features' },
    ],
    ctaLine: "Your farm's numbers — without the spreadsheet nights.",
    ctaLabel: 'Talk to Sales About Reporting',
  },
]

export function getSeoPage(slug: string): SeoPage | undefined {
  return SEO_PAGES.find((p) => p.slug === slug)
}
