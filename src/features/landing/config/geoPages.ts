/**
 * Content for the country landing pages rendered by GeoLandingPage.
 *
 * Same single-source pattern as seoPages.ts: routes, prerender manifest and
 * sitemap all derive from GEO_PAGES.
 *
 * These are deliberately NOT doorway pages. Each country has distinct content —
 * the agricultural enterprises that actually dominate there, the real
 * operational challenges farms face locally, a country-specific worked example,
 * and local-currency pricing pulled live from core/config/currencies.ts (the
 * same source the pricing page uses, so numbers never diverge). No invented
 * statistics: claims are qualitative and map to real product functionality.
 *
 * hreflang is intentionally omitted: these pages are English with genuinely
 * different content per country, not locale translations of one another, so
 * hreflang would be a misuse under Google's guidance.
 */

export type GeoFaq = { q: string; a: string }
export type GeoEnterprise = { emoji: string; name: string; note: string }
export type GeoChallenge = { title: string; body: string }
export type GeoRelatedLink = { label: string; to: string }

export type GeoPage = {
  slug: string
  /** CURRENCY_MAP key in core/config/currencies.ts — drives local pricing. */
  countryCode: string
  country: string
  flag: string
  keyword: string
  metaTitle: string
  metaDescription: string
  h1: string
  heroSub: string
  intro: string
  enterprises: GeoEnterprise[]
  challenges: GeoChallenge[]
  example: { title: string; body: string }
  faqs: GeoFaq[]
  related: GeoRelatedLink[]
  ctaLine: string
}

export const GEO_PAGES: GeoPage[] = [
  {
    slug: 'farm-management-software-nigeria',
    countryCode: 'NG',
    country: 'Nigeria',
    flag: '🇳🇬',
    keyword: 'Farm management software Nigeria',
    metaTitle: 'Farm Management Software in Nigeria | AgriManagerX',
    metaDescription:
      'Farm management software built for Nigerian poultry, catfish, and mixed farms. Track feed, mortality, and profit in Naira — even when the power and network are down. Free to start.',
    h1: 'Farm Management Software for Nigerian Farms',
    heroSub:
      'Run your poultry, catfish, and mixed farm from your phone — track feed, mortality, and profit in Naira, and keep recording even when the grid and the network go down.',
    intro:
      'Nigeria has one of the largest poultry and aquaculture sectors in Africa, and the farms that thrive are the ones that know their numbers. AgriManagerX is farm management software built for how Nigerian farms actually run: records made by your workers in the pen or at the pond, prices in Naira, and an offline-first app that keeps working through power cuts and weak network coverage.',
    enterprises: [
      { emoji: '🥚', name: 'Layer farms', note: 'Daily egg collection per house and cost per crate, so you know your real margin as feed prices move.' },
      { emoji: '🍗', name: 'Broiler farms', note: 'Live feed conversion and the economic sell point, so you stop feeding margin away near market weight.' },
      { emoji: '🐟', name: 'Catfish & aquaculture', note: 'Stocking, feeding, and growth per pond with cost per kilo — the dominant costs in a Nigerian fish farm.' },
      { emoji: '🐖', name: 'Piggery & mixed livestock', note: 'Breeding, feed, and grow-finish records with cost per pig across your herd.' },
    ],
    challenges: [
      {
        title: 'Feed prices that move every week',
        body: 'Maize and soya prices swing constantly, and feed is the biggest cost on the farm. Because feed is recorded as it is used and drawn from tracked inventory, AgriManagerX shows feed conversion and cost per bird live — so you see the squeeze while you can still react to it.',
      },
      {
        title: 'Unreliable power and network',
        body: 'The app is offline-first. Workers record feed, mortality, and eggs during a power cut or in a location with no signal, and everything syncs automatically when connection returns. Your records never wait for NEPA or the network.',
      },
      {
        title: 'Records that satisfy a Nigerian lender',
        body: 'Access to credit — from a microfinance bank, the BOI, or a CBN-backed scheme — depends on credible records. AgriManagerX builds an exportable history of production and finances, including a loan-readiness report, so you walk into the bank with real numbers.',
      },
    ],
    example: {
      title: 'Worked example: a Lagos layer farm',
      body: 'A layer operation selling eggs by the crate tracks feed, mortality, and collection per house in AgriManagerX. As feed prices climb, the dashboard shows cost per crate rising toward the farm-gate price weeks before it would have shown up in a notebook — giving the owner time to renegotiate feed or adjust pricing instead of discovering a thin month after it has passed.',
    },
    faqs: [
      {
        q: 'Can I see prices and pay in Naira?',
        a: 'Yes. Pricing is shown in Naira and the paid plan is billed in your local currency. You can start completely free with no card.',
      },
      {
        q: 'Does it work during power cuts and poor network?',
        a: 'Yes. AgriManagerX is offline-first. Your team records everything on their phones with no power or signal, and the data syncs automatically once a connection is available.',
      },
      {
        q: 'Is it suitable for catfish as well as poultry?',
        a: 'Yes. It supports catfish and other aquaculture with per-pond stocking, feeding, and cost-per-kilo tracking, alongside layers, broilers, pigs, and crops on the same farm account.',
      },
      {
        q: 'Will the records help me get a farm loan?',
        a: 'Yes. The system produces exportable production and financial reports, including a loan-readiness view designed for presenting your farm to a lender.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Farm accounting software', to: '/farm-accounting-software' },
      { label: 'Farm management software in Ghana', to: '/farm-management-software-ghana' },
    ],
    ctaLine: 'Know your cost per crate before the month is over.',
  },
  {
    slug: 'farm-management-software-ghana',
    countryCode: 'GH',
    country: 'Ghana',
    flag: '🇬🇭',
    keyword: 'Farm management software Ghana',
    metaTitle: 'Farm Management Software in Ghana | AgriManagerX',
    metaDescription:
      'Farm management software for Ghanaian poultry and tilapia farms. Track feed conversion, mortality, and profit in Cedis — works offline on any phone. Free to start.',
    h1: 'Farm Management Software for Ghanaian Farms',
    heroSub:
      'Track feed, mortality, and profit for your poultry or tilapia farm in Cedis — with an offline-first app that keeps recording wherever the work happens.',
    intro:
      'Ghanaian poultry and fish farmers compete against cheap imports, which makes cost control the difference between a farm that grows and one that stalls. AgriManagerX is farm management software that turns the daily records your team already makes into live feed conversion, cost per bird, and cost per kilo — in Cedis, offline, on an ordinary phone.',
    enterprises: [
      { emoji: '🍗', name: 'Broiler farms', note: 'Live feed conversion and cost per bird, so your price can stand up against imported chicken.' },
      { emoji: '🥚', name: 'Layer farms', note: 'Egg collection per house and cost per crate, tracked as feed prices move.' },
      { emoji: '🐟', name: 'Tilapia & catfish', note: 'Per-pond stocking, feeding, and growth with cost per kilo for cage and pond culture.' },
      { emoji: '🐖', name: 'Piggery & livestock', note: 'Breeding and grow-finish records with cost per pig across the herd.' },
    ],
    challenges: [
      {
        title: 'Competing with imported chicken',
        body: 'When buyers can choose cheap imports, margin discipline is everything. AgriManagerX gives you live feed conversion and a true cost per bird, so you know your floor price and can protect your margin batch by batch.',
      },
      {
        title: 'Feed cost and aquaculture efficiency',
        body: 'Feed dominates the cost of both poultry and fish. Feed is recorded against each flock or pond and drawn from tracked inventory, so feed conversion and cost per kilo are visible as the batch runs, not reconstructed at harvest.',
      },
      {
        title: 'Working where the network is weak',
        body: 'The offline-first app lets your team record at the house or the pond with no signal, syncing automatically later — so your data is complete even away from reliable coverage.',
      },
    ],
    example: {
      title: 'Worked example: two tilapia ponds',
      body: 'A tilapia farmer stocks two ponds the same week. AgriManagerX shows one pond holding a tight feed conversion while the other drifts higher on the same feed — a gap that, unseen, would quietly halve the margin on the second pond. With both on screen in Cedis, the farmer investigates feeding and water quality now, not at a disappointing harvest.',
    },
    faqs: [
      {
        q: 'Are prices shown in Ghana Cedis?',
        a: 'Yes. Pricing is displayed in Cedis and the paid plan is billed in your local currency. You can start free with no card.',
      },
      {
        q: 'Does it support tilapia and catfish farming?',
        a: 'Yes. Aquaculture is fully supported with per-pond stocking, feeding, growth sampling, and cost-per-kilo tracking, for both cage and pond systems.',
      },
      {
        q: 'Can workers use it without internet?',
        a: 'Yes. The app is offline-first, so records are captured at the house or pond without a connection and sync automatically when back online.',
      },
      {
        q: 'What phones does it run on?',
        a: 'It runs on ordinary Android and iOS phones and installs straight from the browser — no app store download required.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Broiler farm management software', to: '/broiler-farm-management-software' },
      { label: 'Farm management software in Nigeria', to: '/farm-management-software-nigeria' },
    ],
    ctaLine: 'Protect your margin against the imports — on the numbers.',
  },
  {
    slug: 'farm-management-software-kenya',
    countryCode: 'KE',
    country: 'Kenya',
    flag: '🇰🇪',
    keyword: 'Farm management software Kenya',
    metaTitle: 'Farm Management Software in Kenya | AgriManagerX',
    metaDescription:
      'Farm management software for Kenyan dairy, poultry, and horticulture farms. Track herds, feed, and profit in Shillings — works offline. Loan-ready records. Free to start.',
    h1: 'Farm Management Software for Kenyan Farms',
    heroSub:
      'Run your dairy herd, poultry units, or horticulture plots from your phone — track feed, production, and profit in Shillings, with records your SACCO or cooperative will respect.',
    intro:
      'From zero-grazing dairy to commercial layers and horticulture, Kenyan farms succeed on tight records and tight margins. AgriManagerX is farm management software that turns daily entries into live cost per litre, cost per crate, and profit per enterprise — in Kenya Shillings, offline, on the phone your team already carries.',
    enterprises: [
      { emoji: '🐄', name: 'Dairy cattle', note: 'Per-animal records, feed, health, and breeding — with cost tracking that holds up for a cooperative or SACCO loan.' },
      { emoji: '🥚', name: 'Layers & Kienyeji poultry', note: 'Egg collection and cost per tray for commercial and indigenous flocks alike.' },
      { emoji: '🍗', name: 'Broiler farms', note: 'Feed conversion and cost per bird, batch by batch.' },
      { emoji: '🐟', name: 'Tilapia & catfish', note: 'Per-pond feeding and growth with cost per kilo.' },
    ],
    challenges: [
      {
        title: 'Dairy feed cost versus the milk price',
        body: 'For a zero-grazing herd, feed is the margin. AgriManagerX tracks feed and production per animal so you can see cost per litre against the price your cooperative pays — and spot the cows and the months that are losing money.',
      },
      {
        title: 'Records your SACCO or cooperative will trust',
        body: 'Credit through a SACCO or cooperative rests on credible records. The system keeps a complete, exportable history of production and finances, including a loan-readiness report, so financing conversations start from evidence.',
      },
      {
        title: 'Connectivity beyond town',
        body: 'The offline-first app records in the shed or the field without signal and syncs automatically later, so rural coverage gaps never cost you data.',
      },
    ],
    example: {
      title: 'Worked example: a zero-grazing dairy herd',
      body: 'A smallholder dairy farmer logs feed and milk per cow in AgriManagerX. Over a few weeks the records show two cows whose feed cost per litre sits well above the herd average and the cooperative price — a quiet loss, now visible in Shillings, that reshapes culling and feeding decisions for the whole herd.',
    },
    faqs: [
      {
        q: 'Are prices shown in Kenya Shillings?',
        a: 'Yes. Pricing is displayed in Shillings and the paid plan is billed in your local currency. The free plan needs no card.',
      },
      {
        q: 'Is it good for dairy as well as poultry?',
        a: 'Yes. Dairy is well supported with individual animal records, feed, health, breeding, and cost per litre, alongside layers, broilers, and other enterprises on one account.',
      },
      {
        q: 'Will the records support a SACCO or cooperative loan?',
        a: 'Yes. AgriManagerX produces exportable production and financial reports, including a loan-readiness view for presenting your farm to a lender.',
      },
      {
        q: 'Does it work offline in rural areas?',
        a: 'Yes. It is offline-first: record anywhere without signal, and the data syncs automatically when you are back in coverage.',
      },
    ],
    related: [
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Farm management software in Uganda', to: '/farm-management-software-uganda' },
    ],
    ctaLine: 'Know your cost per litre — cow by cow.',
  },
  {
    slug: 'farm-management-software-uganda',
    countryCode: 'UG',
    country: 'Uganda',
    flag: '🇺🇬',
    keyword: 'Farm management software Uganda',
    metaTitle: 'Farm Management Software in Uganda | AgriManagerX',
    metaDescription:
      'Farm management software for Ugandan piggery, poultry, and dairy farms. Track breeding, feed, biosecurity, and profit in Shillings — works offline. Free to start.',
    h1: 'Farm Management Software for Ugandan Farms',
    heroSub:
      'Manage your piggery, poultry, or dairy from your phone — track breeding, feed, health, and profit in Shillings, with an app that keeps working off the grid.',
    intro:
      'Uganda has one of the strongest pig and mixed-livestock farming cultures in the region, alongside growing poultry and dairy. AgriManagerX is farm management software that measures what matters on these farms — sow productivity, feed conversion, biosecurity, and cost per animal — in Uganda Shillings, offline, on an ordinary phone.',
    enterprises: [
      { emoji: '🐖', name: 'Piggery', note: 'Breeding, farrowing, and grow-finish records with cost per pig and sow productivity you can actually measure.' },
      { emoji: '🐔', name: 'Poultry', note: 'Layers and broilers with egg collection, feed conversion, and cost per bird.' },
      { emoji: '🐄', name: 'Dairy cattle', note: 'Per-animal feed, health, and breeding records with cost per litre.' },
      { emoji: '🐟', name: 'Fish farming', note: 'Per-pond tilapia and catfish feeding and growth with cost per kilo.' },
    ],
    challenges: [
      {
        title: 'Biosecurity and disease records',
        body: 'For pig and poultry farms, a disease outbreak can wipe out a season. AgriManagerX logs mortality with cause and keeps vaccination and treatment schedules with reminders, so health patterns surface early and biosecurity routines are not missed.',
      },
      {
        title: 'Measuring sow and herd productivity',
        body: 'Service, farrowing, and weaning events are recorded per sow, so litters per year and pigs weaned become real numbers — making it clear which animals earn their place and which should be culled.',
      },
      {
        title: 'Recording off the grid',
        body: 'The offline-first app captures records at the sty, coop, or shed without power or signal and syncs automatically later, so coverage and electricity gaps never cost you data.',
      },
    ],
    example: {
      title: 'Worked example: the under-performing sow',
      body: 'Across a breeding herd, AgriManagerX surfaces one sow weaning well below the herd average over three litters — a gap invisible in a stack of farrowing notes. The culling decision becomes obvious, and the productivity of the whole herd rises, with the economics shown in Shillings.',
    },
    faqs: [
      {
        q: 'Are prices shown in Ugandan Shillings?',
        a: 'Yes. Pricing is displayed in Shillings and the paid plan is billed in your local currency. You can start free with no card.',
      },
      {
        q: 'Is it strong for piggery management?',
        a: 'Yes. It has dedicated breeding and grow-finish pig records, sow productivity tracking, mortality with cause, and cost per pig — ideal for Uganda’s pig farms.',
      },
      {
        q: 'Does it help with biosecurity and animal health?',
        a: 'Yes. Vaccination and treatment schedules carry reminders, mortality is logged with cause, and drug withdrawal periods are tracked before sale.',
      },
      {
        q: 'Can it be used without reliable power or internet?',
        a: 'Yes. The app is offline-first, so records are captured without power or signal and sync automatically when a connection returns.',
      },
    ],
    related: [
      { label: 'Pig farm management software', to: '/pig-farm-management-software' },
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Farm management software in Tanzania', to: '/farm-management-software-tanzania' },
    ],
    ctaLine: 'Measure the herd, not just the notebook.',
  },
  {
    slug: 'farm-management-software-tanzania',
    countryCode: 'TZ',
    country: 'Tanzania',
    flag: '🇹🇿',
    keyword: 'Farm management software Tanzania',
    metaTitle: 'Farm Management Software in Tanzania | AgriManagerX',
    metaDescription:
      'Farm management software for Tanzanian poultry, cattle, and fish farms. Track herds, feed, health, and profit in Shillings — works offline across long distances. Free to start.',
    h1: 'Farm Management Software for Tanzanian Farms',
    heroSub:
      'Keep a live picture of every flock, herd, and pond from your phone — feed, health, and profit in Shillings — even when your farm is far from reliable network.',
    intro:
      'Tanzanian farms span poultry, large cattle herds, and growing aquaculture, often over long distances from town. AgriManagerX is farm management software that lets your team record where the work happens and gives you a live picture of production and cost — in Tanzanian Shillings, offline, on an ordinary phone.',
    enterprises: [
      { emoji: '🥚', name: 'Layers & poultry', note: 'Egg collection and cost per tray for commercial and indigenous flocks.' },
      { emoji: '🐄', name: 'Cattle (beef & dairy)', note: 'Herd and individual animal records, health, breeding, and cost per head.' },
      { emoji: '🍗', name: 'Broiler farms', note: 'Feed conversion and cost per bird, batch by batch.' },
      { emoji: '🐟', name: 'Fish farming', note: 'Per-pond tilapia and catfish feeding and growth with cost per kilo.' },
    ],
    challenges: [
      {
        title: 'Managing animals across distance',
        body: 'When you cannot stand in every pen or pond every day, late information costs money. Your team records feed, mortality, and health on their phones as it happens, and you see it live wherever you are — so problems surface in days, not at sale.',
      },
      {
        title: 'Animal health over a wide area',
        body: 'Vaccination and treatment schedules carry automatic reminders, and mortality is logged with cause, so routine health work is not missed and disease patterns across a large herd or flock show up early.',
      },
      {
        title: 'Working far from the network',
        body: 'The offline-first app records without signal and syncs automatically when connection returns, so distance from coverage never leaves gaps in your data.',
      },
    ],
    example: {
      title: 'Worked example: a mortality pattern caught early',
      body: 'On a layer farm, AgriManagerX flags a cluster of mortalities logged in one house within two days, each with a similar cause note — easy to miss in a paper book. That early signal prompts action while it is still cheap, with the cost of the losses shown in Shillings.',
    },
    faqs: [
      {
        q: 'Are prices shown in Tanzanian Shillings?',
        a: 'Yes. Pricing is displayed in Shillings and the paid plan is billed in your local currency. The free plan needs no card.',
      },
      {
        q: 'Can it handle cattle as well as poultry and fish?',
        a: 'Yes. It supports beef and dairy cattle with herd and individual animal records, alongside poultry, fish, pigs, and crops on one account.',
      },
      {
        q: 'How does it help when the farm is far from town?',
        a: 'Your team records on their phones offline, and you see the live picture of every enterprise from anywhere once the data syncs — so you manage by current numbers, not by what you remember from your last visit.',
      },
      {
        q: 'Does it work without internet?',
        a: 'Yes. AgriManagerX is offline-first and syncs automatically when a connection is available.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Cattle & livestock management software', to: '/livestock-management-software' },
      { label: 'Fish farm management software', to: '/fish-farm-management-software' },
      { label: 'Farm management software in Kenya', to: '/farm-management-software-kenya' },
    ],
    ctaLine: 'See every flock and herd — from wherever you are.',
  },
  {
    slug: 'farm-management-software-south-africa',
    countryCode: 'ZA',
    country: 'South Africa',
    flag: '🇿🇦',
    keyword: 'Farm management software South Africa',
    metaTitle: 'Farm Management Software in South Africa | AgriManagerX',
    metaDescription:
      'Farm management software for South African poultry, piggery, and livestock farms. Track feed, production, and profit in Rand — and keep recording through load-shedding. Free to start.',
    h1: 'Farm Management Software for South African Farms',
    heroSub:
      'Track feed, production, and profit for your poultry, piggery, or livestock operation in Rand — with an offline-first app that keeps working right through load-shedding.',
    intro:
      'South African farms run on tight margins and formal market expectations, from commercial broiler houses to piggeries and livestock. AgriManagerX is farm management software that turns daily records into live cost per unit and profit per enterprise — in Rand, on an ordinary phone — and keeps recording when the power is off.',
    enterprises: [
      { emoji: '🍗', name: 'Broiler farms', note: 'Live feed conversion and the economic sell point, so margin is protected batch by batch.' },
      { emoji: '🥚', name: 'Layer farms', note: 'Egg collection per house and cost per tray as feed costs move.' },
      { emoji: '🐖', name: 'Piggery', note: 'Breeding and grow-finish records with sow productivity and cost per pig.' },
      { emoji: '🐄', name: 'Cattle & livestock', note: 'Herd and individual animal records, health, breeding, and cost per head.' },
    ],
    challenges: [
      {
        title: 'Recording through load-shedding',
        body: 'Load-shedding does not have to interrupt your records. AgriManagerX is offline-first: your team keeps recording feed, mortality, and production on their phones through a power cut, and everything syncs automatically when connection returns.',
      },
      {
        title: 'Margin discipline on feed',
        body: 'Feed is the dominant cost in poultry and piggery. Feed recorded against each batch gives live feed conversion and a true cost per bird or per pig, so you see margin pressure early and manage to it.',
      },
      {
        title: 'Traceability and credible records',
        body: 'Formal buyers and lenders expect records. AgriManagerX keeps a complete, exportable history per batch and per animal — arrivals, health, weights, and costs — ready whenever a buyer, vet, or bank asks.',
      },
    ],
    example: {
      title: 'Worked example: protecting a broiler batch',
      body: 'A broiler batch is gaining well, but AgriManagerX shows the feed needed for each extra kilogram climbing while the market price per kilo stays flat. The system flags the point where additional feed costs more than it returns — the economic sell point — so the batch is sold on evidence, with the margin shown in Rand, rather than held on gut feel.',
    },
    faqs: [
      {
        q: 'Are prices shown in South African Rand?',
        a: 'Yes. Pricing is displayed in Rand and the paid plan is billed in your local currency. You can start free with no card.',
      },
      {
        q: 'Does it keep working during load-shedding?',
        a: 'Yes. The app is offline-first, so your team records through power cuts and weak connectivity, and the data syncs automatically when the connection is back.',
      },
      {
        q: 'Is it suitable for commercial poultry and piggery?',
        a: 'Yes. It supports broilers, layers, and breeding and grow-finish pigs with the feed conversion, productivity, and cost-per-unit tracking those operations run on.',
      },
      {
        q: 'Can it produce records for buyers and lenders?',
        a: 'Yes. It keeps an exportable history per batch and animal and produces financial reports, including a loan-readiness view.',
      },
    ],
    related: [
      { label: 'Poultry farm management software', to: '/poultry-farm-management-software' },
      { label: 'Pig farm management software', to: '/pig-farm-management-software' },
      { label: 'Farm production reporting software', to: '/farm-production-reporting-software' },
      { label: 'Farm management software in Kenya', to: '/farm-management-software-kenya' },
    ],
    ctaLine: "Load-shedding shouldn't cost you your records. It won't.",
  },
]

export function getGeoPage(slug: string): GeoPage | undefined {
  return GEO_PAGES.find((p) => p.slug === slug)
}
