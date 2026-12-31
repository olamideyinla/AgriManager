export type CurrencyConfig = {
  code: string
  symbol: string
  symbolPosition: 'before' | 'after'
  thousandsSeparator: string
  decimalSeparator: string
  decimals: number
  pro: { monthly: number; annual: number }
  x: { annual: number }
  // Legacy, only ever rendered by the unrouted src/features/landing/LandingPage.tsx
  // (superseded by src/features/landing/home/HomePage.tsx) — optional so every
  // newly-added country below doesn't need hand-authored marketing copy for a
  // component nothing links to.
  exampleRevenue?: string
  exampleCostPerEgg?: string
}

/** 50% launch discount applied to all paid plans for the first year.
 *  year-1 price = full price × FIRST_YEAR_DISCOUNT (= original pre-doubling price).
 *  After year 1, billing reverts to the full price. */
export const FIRST_YEAR_DISCOUNT = 0.5

// ── Pricing methodology for every country added in the "all countries" pass ───
// (everything below the original ~23 hand-curated entries, which are left
// exactly as they were). Each local price is the USD base price
// (pro: $20/mo, $200/yr · x: $3000/yr) converted at an approximate USD
// exchange rate and rounded to a clean local denomination. These rates are a
// snapshot, not a live feed — there is no FX API integrated into this app.
// Revisit periodically; do not treat as financially precise. Currency CODE,
// SYMBOL, and formatting convention (decimals/position) are the
// high-confidence part of this change — the ISO 4217 standard is stable
// reference data. The price AMOUNTS are the approximate part.
//
// decimals: 0 for most currencies (matches the existing convention in this
// file, where a whole-number local price is already large enough to read
// clearly); decimals: 2 only for "strong" currencies (EUR/GBP/CHF-scale)
// where the monthly price would otherwise be a confusingly small whole
// number — same reasoning already applied to BRL in the original entries.

export const CURRENCY_MAP: Record<string, CurrencyConfig> = {

  // ── East Africa ───────────────────────────────────────────────────────────────
  KE: {
    code: 'KES', symbol: 'KSh', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 2400, annual: 20000 },
    x: { annual: 300000 },
    exampleRevenue: 'KSh 312,000', exampleCostPerEgg: 'KSh 12.50',
  },
  TZ: {
    code: 'TZS', symbol: 'TSh', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 36000, annual: 300000 },
    x: { annual: 4000000 },
    exampleRevenue: 'TSh 7,200,000', exampleCostPerEgg: 'TSh 290',
  },
  UG: {
    code: 'UGX', symbol: 'USh', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 60000, annual: 500000 },
    x: { annual: 8000000 },
    exampleRevenue: 'USh 9,600,000', exampleCostPerEgg: 'USh 420',
  },
  RW: {
    code: 'RWF', symbol: 'FRw', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 14000, annual: 120000 },
    x: { annual: 1600000 },
    exampleRevenue: 'FRw 3,600,000', exampleCostPerEgg: 'FRw 150',
  },
  ET: {
    code: 'ETB', symbol: 'Br', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 1200, annual: 10000 },
    x: { annual: 120000 },
    exampleRevenue: 'Br 160,000', exampleCostPerEgg: 'Br 7',
  },
  BI: { code: 'BIF', symbol: 'FBu', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 58000, annual: 580000 }, x: { annual: 8700000 } },
  DJ: { code: 'DJF', symbol: 'Fdj', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 3550, annual: 35500 }, x: { annual: 533000 } },
  ER: { code: 'ERN', symbol: 'Nfk', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 300, annual: 3000 }, x: { annual: 45000 } },
  SO: { code: 'SOS', symbol: 'Sh', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 11500, annual: 115000 }, x: { annual: 1725000 } },
  SS: { code: 'SSP', symbol: '£', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 26000, annual: 260000 }, x: { annual: 3900000 } },
  SD: { code: 'SDG', symbol: 'ج.س.', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 12000, annual: 120000 }, x: { annual: 1800000 } },
  KM: { code: 'KMF', symbol: 'CF', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 9000, annual: 90000 }, x: { annual: 1350000 } },
  MG: { code: 'MGA', symbol: 'Ar', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 92000, annual: 920000 }, x: { annual: 13800000 } },
  MU: { code: 'MUR', symbol: 'Rs', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 920, annual: 9200 }, x: { annual: 138000 } },
  SC: { code: 'SCR', symbol: 'Rs', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 270, annual: 2700 }, x: { annual: 40500 } },

  // ── West Africa ───────────────────────────────────────────────────────────────
  NG: {
    code: 'NGN', symbol: '₦', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 30000, annual: 300000 },
    x: { annual: 3600000 },
    exampleRevenue: '₦2,400,000', exampleCostPerEgg: '₦85',
  },
  GH: {
    code: 'GHS', symbol: 'GH₵', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 200, annual: 1600 },
    x: { annual: 24000 },
    exampleRevenue: 'GH₵ 36,000', exampleCostPerEgg: 'GH₵ 1.50',
  },
  SN: {
    code: 'XOF', symbol: 'FCFA', symbolPosition: 'after',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 10000, annual: 80000 },
    x: { annual: 1200000 },
    exampleRevenue: '1,920,000 FCFA', exampleCostPerEgg: '85 FCFA',
  },
  CI: {
    code: 'XOF', symbol: 'FCFA', symbolPosition: 'after',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 10000, annual: 80000 },
    x: { annual: 1200000 },
    exampleRevenue: '1,920,000 FCFA', exampleCostPerEgg: '85 FCFA',
  },
  BJ: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  BF: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  GW: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  ML: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  NE: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  TG: { code: 'XOF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  GM: { code: 'GMD', symbol: 'D', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1400, annual: 14000 }, x: { annual: 210000 } },
  GN: { code: 'GNF', symbol: 'FG', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 172000, annual: 1720000 }, x: { annual: 25800000 } },
  LR: { code: 'LRD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 3900, annual: 39000 }, x: { annual: 585000 } },
  SL: { code: 'SLE', symbol: 'Le', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 460, annual: 4600 }, x: { annual: 69000 } },
  CV: { code: 'CVE', symbol: 'Esc', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2000, annual: 20000 }, x: { annual: 300000 } },
  MR: { code: 'MRU', symbol: 'UM', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 800, annual: 8000 }, x: { annual: 120000 } },

  CM: {
    code: 'XAF', symbol: 'FCFA', symbolPosition: 'after',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 10000, annual: 80000 },
    x: { annual: 1200000 },
    exampleRevenue: '1,920,000 FCFA', exampleCostPerEgg: '85 FCFA',
  },
  TD: { code: 'XAF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  CF: { code: 'XAF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  CG: { code: 'XAF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  GQ: { code: 'XAF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  GA: { code: 'XAF', symbol: 'FCFA', symbolPosition: 'after', thousandsSeparator: '.', decimalSeparator: ',', decimals: 0, pro: { monthly: 10000, annual: 80000 }, x: { annual: 1200000 } },
  CD: { code: 'CDF', symbol: 'FC', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 57000, annual: 570000 }, x: { annual: 8550000 } },

  // ── Southern Africa ───────────────────────────────────────────────────────────
  ZA: {
    code: 'ZAR', symbol: 'R', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 300, annual: 2400 },
    x: { annual: 36000 },
    exampleRevenue: 'R 44,000', exampleCostPerEgg: 'R 1.80',
  },
  ZM: {
    code: 'ZMW', symbol: 'ZK', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 500, annual: 4000 },
    x: { annual: 60000 },
    exampleRevenue: 'ZK 96,000', exampleCostPerEgg: 'ZK 4.20',
  },
  MW: {
    code: 'MWK', symbol: 'MK', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 24000, annual: 200000 },
    x: { annual: 3000000 },
    exampleRevenue: 'MK 4,800,000', exampleCostPerEgg: 'MK 200',
  },
  ZW: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  BW: { code: 'BWP', symbol: 'P', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 270, annual: 2700 }, x: { annual: 40500 } },
  NA: { code: 'NAD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 370, annual: 3700 }, x: { annual: 55500 } },
  LS: { code: 'LSL', symbol: 'L', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 370, annual: 3700 }, x: { annual: 55500 } },
  SZ: { code: 'SZL', symbol: 'E', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 370, annual: 3700 }, x: { annual: 55500 } },
  MZ: { code: 'MZN', symbol: 'MT', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1280, annual: 12800 }, x: { annual: 192000 } },
  AO: { code: 'AOA', symbol: 'Kz', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 18000, annual: 180000 }, x: { annual: 2700000 } },

  // ── Middle East / North Africa ────────────────────────────────────────────────
  EG: {
    code: 'EGP', symbol: 'EGP', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 800, annual: 7000 },
    x: { annual: 100000 },
    exampleRevenue: 'EGP 96,000', exampleCostPerEgg: 'EGP 4.20',
  },
  DZ: { code: 'DZD', symbol: 'DA', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2700, annual: 27000 }, x: { annual: 405000 } },
  MA: { code: 'MAD', symbol: 'DH', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 190, annual: 1900 }, x: { annual: 28500 } },
  TN: { code: 'TND', symbol: 'DT', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 62, annual: 620 }, x: { annual: 9300 } },
  LY: { code: 'LYD', symbol: 'LD', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 97, annual: 970 }, x: { annual: 14550 } },
  BH: { code: 'BHD', symbol: '.د.ب', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 8, annual: 76 }, x: { annual: 1130 } },
  IQ: { code: 'IQD', symbol: 'ع.د', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 26000, annual: 260000 }, x: { annual: 3900000 } },
  IL: { code: 'ILS', symbol: '₪', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 74, annual: 740 }, x: { annual: 11000 } },
  JO: { code: 'JOD', symbol: 'د.ا', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 14, annual: 140 }, x: { annual: 2130 } },
  KW: { code: 'KWD', symbol: 'د.ك', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 6, annual: 61 }, x: { annual: 920 } },
  LB: { code: 'LBP', symbol: 'ل.ل', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1790000, annual: 17900000 }, x: { annual: 268500000 } },
  OM: { code: 'OMR', symbol: 'ر.ع.', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 8, annual: 77 }, x: { annual: 1155 } },
  QA: { code: 'QAR', symbol: 'ر.ق', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 73, annual: 730 }, x: { annual: 11000 } },
  SA: { code: 'SAR', symbol: 'ر.س', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 75, annual: 750 }, x: { annual: 11300 } },
  SY: { code: 'SYP', symbol: '£S', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 272000, annual: 2720000 }, x: { annual: 40800000 } },
  AE: { code: 'AED', symbol: 'د.إ', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 74, annual: 740 }, x: { annual: 11000 } },
  YE: { code: 'YER', symbol: '﷼', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 5000, annual: 50000 }, x: { annual: 750000 } },
  IR: { code: 'IRR', symbol: '﷼', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 840000, annual: 8400000 }, x: { annual: 126000000 } },
  PS: { code: 'ILS', symbol: '₪', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 74, annual: 740 }, x: { annual: 11000 } },

  // ── South Asia ────────────────────────────────────────────────────────────────
  IN: {
    code: 'INR', symbol: '₹', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 1000, annual: 8000 },
    x: { annual: 150000 },
    exampleRevenue: '₹ 1,60,000', exampleCostPerEgg: '₹ 5.50',
  },
  PK: {
    code: 'PKR', symbol: 'Rs', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 5000, annual: 40000 },
    x: { annual: 600000 },
    exampleRevenue: 'Rs 640,000', exampleCostPerEgg: 'Rs 28',
  },
  BD: {
    code: 'BDT', symbol: '৳', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 2000, annual: 16000 },
    x: { annual: 240000 },
    exampleRevenue: '৳ 2,80,000', exampleCostPerEgg: '৳ 12',
  },
  LK: { code: 'LKR', symbol: 'Rs', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 6000, annual: 60000 }, x: { annual: 900000 } },
  NP: { code: 'NPR', symbol: 'Rs', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2700, annual: 27000 }, x: { annual: 405000 } },
  BT: { code: 'BTN', symbol: 'Nu.', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1700, annual: 17000 }, x: { annual: 255000 } },
  MV: { code: 'MVR', symbol: 'Rf', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 310, annual: 3100 }, x: { annual: 46000 } },
  AF: { code: 'AFN', symbol: '؋', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1400, annual: 14000 }, x: { annual: 210000 } },

  // ── Southeast Asia ────────────────────────────────────────────────────────────
  PH: {
    code: 'PHP', symbol: '₱', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 1000, annual: 8000 },
    x: { annual: 120000 },
    exampleRevenue: '₱ 120,000', exampleCostPerEgg: '₱ 8',
  },
  ID: {
    code: 'IDR', symbol: 'Rp', symbolPosition: 'before',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 200000, annual: 1600000 },
    x: { annual: 24000000 },
    exampleRevenue: 'Rp 38.400.000', exampleCostPerEgg: 'Rp 2.200',
  },
  VN: {
    code: 'VND', symbol: '₫', symbolPosition: 'after',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 400000, annual: 3200000 },
    x: { annual: 48000000 },
    exampleRevenue: '39.600.000₫', exampleCostPerEgg: '1.900₫',
  },
  TH: { code: 'THB', symbol: '฿', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 650, annual: 6500 }, x: { annual: 97000 } },
  MY: { code: 'MYR', symbol: 'RM', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 89, annual: 890 }, x: { annual: 13400 } },
  SG: { code: 'SGD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 27, annual: 270 }, x: { annual: 4050 } },
  BN: { code: 'BND', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 27, annual: 270 }, x: { annual: 4050 } },
  MM: { code: 'MMK', symbol: 'K', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 42000, annual: 420000 }, x: { annual: 6300000 } },
  KH: { code: 'KHR', symbol: '៛', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 80000, annual: 800000 }, x: { annual: 12000000 } },
  LA: { code: 'LAK', symbol: '₭', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 430000, annual: 4300000 }, x: { annual: 64500000 } },
  TL: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },

  // ── East Asia ─────────────────────────────────────────────────────────────────
  CN: { code: 'CNY', symbol: '¥', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 145, annual: 1450 }, x: { annual: 21800 } },
  JP: { code: 'JPY', symbol: '¥', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 3100, annual: 31000 }, x: { annual: 465000 } },
  KR: { code: 'KRW', symbol: '₩', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 27000, annual: 270000 }, x: { annual: 4050000 } },
  KP: { code: 'KPW', symbol: '₩', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 18000, annual: 180000 }, x: { annual: 2700000 } },
  TW: { code: 'TWD', symbol: 'NT$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 630, annual: 6300 }, x: { annual: 94500 } },
  HK: { code: 'HKD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 156, annual: 1560 }, x: { annual: 23400 } },
  MO: { code: 'MOP', symbol: 'MOP$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 160, annual: 1600 }, x: { annual: 24000 } },
  MN: { code: 'MNT', symbol: '₮', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 69000, annual: 690000 }, x: { annual: 10350000 } },

  // ── Central Asia / Caucasus ───────────────────────────────────────────────────
  KZ: { code: 'KZT', symbol: '₸', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 10700, annual: 107000 }, x: { annual: 1600000 } },
  KG: { code: 'KGS', symbol: 'с', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1720, annual: 17200 }, x: { annual: 258000 } },
  TJ: { code: 'TJS', symbol: 'ЅМ', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 220, annual: 2200 }, x: { annual: 33000 } },
  TM: { code: 'TMT', symbol: 'm', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 70, annual: 700 }, x: { annual: 10500 } },
  UZ: { code: 'UZS', symbol: 'soʻm', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 256000, annual: 2560000 }, x: { annual: 38400000 } },
  GE: { code: 'GEL', symbol: '₾', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  AM: { code: 'AMD', symbol: '֏', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 7800, annual: 78000 }, x: { annual: 1170000 } },
  AZ: { code: 'AZN', symbol: '₼', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 34, annual: 340 }, x: { annual: 5100 } },

  // ── Europe ────────────────────────────────────────────────────────────────────
  GB: { code: 'GBP', symbol: '£', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 16, annual: 160 }, x: { annual: 2400 } },
  // Eurozone + EUR-using micro-states
  AT: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  BE: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  HR: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  CY: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  EE: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  FI: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  FR: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  DE: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  GR: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  IE: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  IT: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  LV: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  LT: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  LU: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  MT: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  NL: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  PT: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  SK: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  SI: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  ES: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  AD: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  MC: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  SM: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  VA: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  ME: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  XK: { code: 'EUR', symbol: '€', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2800 } },
  CH: { code: 'CHF', symbol: 'CHF', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2700 } },
  LI: { code: 'CHF', symbol: 'CHF', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 18, annual: 180 }, x: { annual: 2700 } },
  NO: { code: 'NOK', symbol: 'kr', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 220, annual: 2200 }, x: { annual: 32000 } },
  SE: { code: 'SEK', symbol: 'kr', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 210, annual: 2100 }, x: { annual: 32000 } },
  DK: { code: 'DKK', symbol: 'kr', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 140, annual: 1400 }, x: { annual: 21000 } },
  IS: { code: 'ISK', symbol: 'kr', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2800, annual: 28000 }, x: { annual: 420000 } },
  PL: { code: 'PLN', symbol: 'zł', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 80, annual: 800 }, x: { annual: 12000 } },
  CZ: { code: 'CZK', symbol: 'Kč', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 460, annual: 4600 }, x: { annual: 69000 } },
  HU: { code: 'HUF', symbol: 'Ft', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 7200, annual: 72000 }, x: { annual: 1080000 } },
  RO: { code: 'RON', symbol: 'lei', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 92, annual: 920 }, x: { annual: 13800 } },
  BG: { code: 'BGN', symbol: 'лв', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 36, annual: 360 }, x: { annual: 5400 } },
  AL: { code: 'ALL', symbol: 'L', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1900, annual: 19000 }, x: { annual: 285000 } },
  MK: { code: 'MKD', symbol: 'ден', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1100, annual: 11000 }, x: { annual: 170000 } },
  RS: { code: 'RSD', symbol: 'дин', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2200, annual: 22000 }, x: { annual: 320000 } },
  BA: { code: 'BAM', symbol: 'KM', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 36, annual: 360 }, x: { annual: 5400 } },
  MD: { code: 'MDL', symbol: 'L', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 360, annual: 3600 }, x: { annual: 54000 } },
  UA: { code: 'UAH', symbol: '₴', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 820, annual: 8200 }, x: { annual: 123000 } },
  BY: { code: 'BYN', symbol: 'Br', symbolPosition: 'after', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 66, annual: 660 }, x: { annual: 9900 } },
  RU: { code: 'RUB', symbol: '₽', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1900, annual: 19000 }, x: { annual: 285000 } },
  TR: { code: 'TRY', symbol: '₺', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 700, annual: 7000 }, x: { annual: 100000 } },

  // ── Pacific / Oceania ─────────────────────────────────────────────────────────
  AU: { code: 'AUD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 31, annual: 310 }, x: { annual: 4650 } },
  KI: { code: 'AUD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 31, annual: 310 }, x: { annual: 4650 } },
  NR: { code: 'AUD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 31, annual: 310 }, x: { annual: 4650 } },
  TV: { code: 'AUD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 31, annual: 310 }, x: { annual: 4650 } },
  NZ: { code: 'NZD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 34, annual: 340 }, x: { annual: 5100 } },
  CK: { code: 'NZD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 34, annual: 340 }, x: { annual: 5100 } },
  NU: { code: 'NZD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 34, annual: 340 }, x: { annual: 5100 } },
  PG: { code: 'PGK', symbol: 'K', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 83, annual: 830 }, x: { annual: 12400 } },
  FJ: { code: 'FJD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 45, annual: 450 }, x: { annual: 6800 } },
  SB: { code: 'SBD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 170, annual: 1700 }, x: { annual: 25500 } },
  VU: { code: 'VUV', symbol: 'VT', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2400, annual: 24000 }, x: { annual: 360000 } },
  WS: { code: 'WST', symbol: 'T', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 56, annual: 560 }, x: { annual: 8400 } },
  TO: { code: 'TOP', symbol: 'T$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 47, annual: 470 }, x: { annual: 7100 } },
  FM: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  MH: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  PW: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },

  // ── Latin America ─────────────────────────────────────────────────────────────
  BR: {
    code: 'BRL', symbol: 'R$', symbolPosition: 'before',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 2,
    pro: { monthly: 90, annual: 800 },
    x: { annual: 12000 },
    exampleRevenue: 'R$ 14.400', exampleCostPerEgg: 'R$ 0,58',
  },
  MX: {
    code: 'MXN', symbol: 'MX$', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 300, annual: 2400 },
    x: { annual: 36000 },
    exampleRevenue: 'MX$ 48,000', exampleCostPerEgg: 'MX$ 2.80',
  },
  CO: {
    code: 'COP', symbol: 'COP$', symbolPosition: 'before',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 70000, annual: 600000 },
    x: { annual: 9000000 },
    exampleRevenue: 'COP$ 9.600.000', exampleCostPerEgg: 'COP$ 520',
  },
  CA: { code: 'CAD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 27, annual: 270 }, x: { annual: 4100 } },
  AR: { code: 'ARS', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 20000, annual: 200000 }, x: { annual: 3000000 } },
  BO: { code: 'BOB', symbol: 'Bs', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 140, annual: 1400 }, x: { annual: 20700 } },
  CL: { code: 'CLP', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 18500, annual: 185000 }, x: { annual: 2775000 } },
  CR: { code: 'CRC', symbol: '₡', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 10300, annual: 103000 }, x: { annual: 1545000 } },
  CU: { code: 'CUP', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 480, annual: 4800 }, x: { annual: 72000 } },
  DO: { code: 'DOP', symbol: 'RD$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 1200, annual: 12000 }, x: { annual: 180000 } },
  EC: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  SV: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  PA: { code: 'USD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  GT: { code: 'GTQ', symbol: 'Q', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 155, annual: 1550 }, x: { annual: 23000 } },
  GY: { code: 'GYD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 4200, annual: 42000 }, x: { annual: 630000 } },
  HT: { code: 'HTG', symbol: 'G', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 2650, annual: 26500 }, x: { annual: 397000 } },
  HN: { code: 'HNL', symbol: 'L', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 510, annual: 5100 }, x: { annual: 76000 } },
  JM: { code: 'JMD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 3150, annual: 31500 }, x: { annual: 472000 } },
  NI: { code: 'NIO', symbol: 'C$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 740, annual: 7400 }, x: { annual: 110000 } },
  PY: { code: 'PYG', symbol: '₲', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 157000, annual: 1570000 }, x: { annual: 23550000 } },
  PE: { code: 'PEN', symbol: 'S/', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 75, annual: 750 }, x: { annual: 11300 } },
  SR: { code: 'SRD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 720, annual: 7200 }, x: { annual: 108000 } },
  TT: { code: 'TTD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 136, annual: 1360 }, x: { annual: 20400 } },
  UY: { code: 'UYU', symbol: '$U', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 800, annual: 8000 }, x: { annual: 120000 } },
  VE: { code: 'VES', symbol: 'Bs.S', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 900, annual: 9000 }, x: { annual: 135000 } },
  BZ: { code: 'BZD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 40, annual: 400 }, x: { annual: 6000 } },
  BS: { code: 'BSD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 2, pro: { monthly: 20, annual: 200 }, x: { annual: 3000 } },
  BB: { code: 'BBD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 40, annual: 400 }, x: { annual: 6000 } },
  // Eastern Caribbean dollar
  AG: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  DM: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  GD: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  KN: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  LC: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },
  VC: { code: 'XCD', symbol: '$', symbolPosition: 'before', thousandsSeparator: ',', decimalSeparator: '.', decimals: 0, pro: { monthly: 54, annual: 540 }, x: { annual: 8100 } },

  // ── Fallback ──────────────────────────────────────────────────────────────────
  DEFAULT: {
    code: 'USD', symbol: '$', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 20, annual: 200 },
    x: { annual: 3000 },
    exampleRevenue: '$2,480', exampleCostPerEgg: '$0.032',
  },
}

/** Reverse map: currency code → country code for CURRENCY_MAP lookup.
 *  Populated from CURRENCY_MAP automatically to stay in sync. Currencies
 *  shared by multiple countries (EUR, XOF, XAF, XCD, USD, AUD, NZD...) map to
 *  whichever country happens to be inserted last in CURRENCY_MAP — fine for
 *  this reverse lookup's only real use (recovering a currency a device
 *  already stored before this fix), not for picking a "canonical" country. */
export const CURRENCY_CODE_TO_COUNTRY: Record<string, string> = Object.fromEntries(
  Object.entries(CURRENCY_MAP)
    .filter(([k]) => k !== 'DEFAULT')
    .map(([country, cfg]) => [cfg.code, country])
)

/** Display name + flag for each selectable country code. */
export const COUNTRY_INFO: Record<string, { name: string; flag: string }> = {
  // East Africa
  KE: { name: 'Kenya', flag: '🇰🇪' }, TZ: { name: 'Tanzania', flag: '🇹🇿' }, UG: { name: 'Uganda', flag: '🇺🇬' },
  RW: { name: 'Rwanda', flag: '🇷🇼' }, ET: { name: 'Ethiopia', flag: '🇪🇹' }, BI: { name: 'Burundi', flag: '🇧🇮' },
  DJ: { name: 'Djibouti', flag: '🇩🇯' }, ER: { name: 'Eritrea', flag: '🇪🇷' }, SO: { name: 'Somalia', flag: '🇸🇴' },
  SS: { name: 'South Sudan', flag: '🇸🇸' }, SD: { name: 'Sudan', flag: '🇸🇩' }, KM: { name: 'Comoros', flag: '🇰🇲' },
  MG: { name: 'Madagascar', flag: '🇲🇬' }, MU: { name: 'Mauritius', flag: '🇲🇺' }, SC: { name: 'Seychelles', flag: '🇸🇨' },
  // West Africa
  NG: { name: 'Nigeria', flag: '🇳🇬' }, GH: { name: 'Ghana', flag: '🇬🇭' }, SN: { name: 'Senegal', flag: '🇸🇳' },
  CI: { name: "Côte d'Ivoire", flag: '🇨🇮' }, BJ: { name: 'Benin', flag: '🇧🇯' }, BF: { name: 'Burkina Faso', flag: '🇧🇫' },
  GW: { name: 'Guinea-Bissau', flag: '🇬🇼' }, ML: { name: 'Mali', flag: '🇲🇱' }, NE: { name: 'Niger', flag: '🇳🇪' },
  TG: { name: 'Togo', flag: '🇹🇬' }, GM: { name: 'Gambia', flag: '🇬🇲' }, GN: { name: 'Guinea', flag: '🇬🇳' },
  LR: { name: 'Liberia', flag: '🇱🇷' }, SL: { name: 'Sierra Leone', flag: '🇸🇱' }, CV: { name: 'Cabo Verde', flag: '🇨🇻' },
  MR: { name: 'Mauritania', flag: '🇲🇷' },
  // Central Africa
  CM: { name: 'Cameroon', flag: '🇨🇲' }, TD: { name: 'Chad', flag: '🇹🇩' }, CF: { name: 'Central African Republic', flag: '🇨🇫' },
  CG: { name: 'Congo-Brazzaville', flag: '🇨🇬' }, GQ: { name: 'Equatorial Guinea', flag: '🇬🇶' }, GA: { name: 'Gabon', flag: '🇬🇦' },
  CD: { name: 'DR Congo', flag: '🇨🇩' },
  // Southern Africa
  ZA: { name: 'South Africa', flag: '🇿🇦' }, ZM: { name: 'Zambia', flag: '🇿🇲' }, MW: { name: 'Malawi', flag: '🇲🇼' },
  ZW: { name: 'Zimbabwe', flag: '🇿🇼' }, BW: { name: 'Botswana', flag: '🇧🇼' }, NA: { name: 'Namibia', flag: '🇳🇦' },
  LS: { name: 'Lesotho', flag: '🇱🇸' }, SZ: { name: 'Eswatini', flag: '🇸🇿' }, MZ: { name: 'Mozambique', flag: '🇲🇿' },
  AO: { name: 'Angola', flag: '🇦🇴' },
  // MENA
  EG: { name: 'Egypt', flag: '🇪🇬' }, DZ: { name: 'Algeria', flag: '🇩🇿' }, MA: { name: 'Morocco', flag: '🇲🇦' },
  TN: { name: 'Tunisia', flag: '🇹🇳' }, LY: { name: 'Libya', flag: '🇱🇾' }, BH: { name: 'Bahrain', flag: '🇧🇭' },
  IQ: { name: 'Iraq', flag: '🇮🇶' }, IL: { name: 'Israel', flag: '🇮🇱' }, JO: { name: 'Jordan', flag: '🇯🇴' },
  KW: { name: 'Kuwait', flag: '🇰🇼' }, LB: { name: 'Lebanon', flag: '🇱🇧' }, OM: { name: 'Oman', flag: '🇴🇲' },
  QA: { name: 'Qatar', flag: '🇶🇦' }, SA: { name: 'Saudi Arabia', flag: '🇸🇦' }, SY: { name: 'Syria', flag: '🇸🇾' },
  AE: { name: 'United Arab Emirates', flag: '🇦🇪' }, YE: { name: 'Yemen', flag: '🇾🇪' }, IR: { name: 'Iran', flag: '🇮🇷' },
  PS: { name: 'Palestine', flag: '🇵🇸' },
  // South Asia
  IN: { name: 'India', flag: '🇮🇳' }, PK: { name: 'Pakistan', flag: '🇵🇰' }, BD: { name: 'Bangladesh', flag: '🇧🇩' },
  LK: { name: 'Sri Lanka', flag: '🇱🇰' }, NP: { name: 'Nepal', flag: '🇳🇵' }, BT: { name: 'Bhutan', flag: '🇧🇹' },
  MV: { name: 'Maldives', flag: '🇲🇻' }, AF: { name: 'Afghanistan', flag: '🇦🇫' },
  // Southeast Asia
  PH: { name: 'Philippines', flag: '🇵🇭' }, ID: { name: 'Indonesia', flag: '🇮🇩' }, VN: { name: 'Vietnam', flag: '🇻🇳' },
  TH: { name: 'Thailand', flag: '🇹🇭' }, MY: { name: 'Malaysia', flag: '🇲🇾' }, SG: { name: 'Singapore', flag: '🇸🇬' },
  BN: { name: 'Brunei', flag: '🇧🇳' }, MM: { name: 'Myanmar', flag: '🇲🇲' }, KH: { name: 'Cambodia', flag: '🇰🇭' },
  LA: { name: 'Laos', flag: '🇱🇦' }, TL: { name: 'Timor-Leste', flag: '🇹🇱' },
  // East Asia
  CN: { name: 'China', flag: '🇨🇳' }, JP: { name: 'Japan', flag: '🇯🇵' }, KR: { name: 'South Korea', flag: '🇰🇷' },
  KP: { name: 'North Korea', flag: '🇰🇵' }, TW: { name: 'Taiwan', flag: '🇹🇼' }, HK: { name: 'Hong Kong', flag: '🇭🇰' },
  MO: { name: 'Macao', flag: '🇲🇴' }, MN: { name: 'Mongolia', flag: '🇲🇳' },
  // Central Asia / Caucasus
  KZ: { name: 'Kazakhstan', flag: '🇰🇿' }, KG: { name: 'Kyrgyzstan', flag: '🇰🇬' }, TJ: { name: 'Tajikistan', flag: '🇹🇯' },
  TM: { name: 'Turkmenistan', flag: '🇹🇲' }, UZ: { name: 'Uzbekistan', flag: '🇺🇿' }, GE: { name: 'Georgia', flag: '🇬🇪' },
  AM: { name: 'Armenia', flag: '🇦🇲' }, AZ: { name: 'Azerbaijan', flag: '🇦🇿' },
  // Europe
  GB: { name: 'United Kingdom', flag: '🇬🇧' }, AT: { name: 'Austria', flag: '🇦🇹' }, BE: { name: 'Belgium', flag: '🇧🇪' },
  HR: { name: 'Croatia', flag: '🇭🇷' }, CY: { name: 'Cyprus', flag: '🇨🇾' }, EE: { name: 'Estonia', flag: '🇪🇪' },
  FI: { name: 'Finland', flag: '🇫🇮' }, FR: { name: 'France', flag: '🇫🇷' }, DE: { name: 'Germany', flag: '🇩🇪' },
  GR: { name: 'Greece', flag: '🇬🇷' }, IE: { name: 'Ireland', flag: '🇮🇪' }, IT: { name: 'Italy', flag: '🇮🇹' },
  LV: { name: 'Latvia', flag: '🇱🇻' }, LT: { name: 'Lithuania', flag: '🇱🇹' }, LU: { name: 'Luxembourg', flag: '🇱🇺' },
  MT: { name: 'Malta', flag: '🇲🇹' }, NL: { name: 'Netherlands', flag: '🇳🇱' }, PT: { name: 'Portugal', flag: '🇵🇹' },
  SK: { name: 'Slovakia', flag: '🇸🇰' }, SI: { name: 'Slovenia', flag: '🇸🇮' }, ES: { name: 'Spain', flag: '🇪🇸' },
  AD: { name: 'Andorra', flag: '🇦🇩' }, MC: { name: 'Monaco', flag: '🇲🇨' }, SM: { name: 'San Marino', flag: '🇸🇲' },
  VA: { name: 'Vatican City', flag: '🇻🇦' }, ME: { name: 'Montenegro', flag: '🇲🇪' }, XK: { name: 'Kosovo', flag: '🇽🇰' },
  CH: { name: 'Switzerland', flag: '🇨🇭' }, LI: { name: 'Liechtenstein', flag: '🇱🇮' }, NO: { name: 'Norway', flag: '🇳🇴' },
  SE: { name: 'Sweden', flag: '🇸🇪' }, DK: { name: 'Denmark', flag: '🇩🇰' }, IS: { name: 'Iceland', flag: '🇮🇸' },
  PL: { name: 'Poland', flag: '🇵🇱' }, CZ: { name: 'Czechia', flag: '🇨🇿' }, HU: { name: 'Hungary', flag: '🇭🇺' },
  RO: { name: 'Romania', flag: '🇷🇴' }, BG: { name: 'Bulgaria', flag: '🇧🇬' }, AL: { name: 'Albania', flag: '🇦🇱' },
  MK: { name: 'North Macedonia', flag: '🇲🇰' }, RS: { name: 'Serbia', flag: '🇷🇸' }, BA: { name: 'Bosnia and Herzegovina', flag: '🇧🇦' },
  MD: { name: 'Moldova', flag: '🇲🇩' }, UA: { name: 'Ukraine', flag: '🇺🇦' }, BY: { name: 'Belarus', flag: '🇧🇾' },
  RU: { name: 'Russia', flag: '🇷🇺' }, TR: { name: 'Turkey', flag: '🇹🇷' },
  // Pacific / Oceania
  AU: { name: 'Australia', flag: '🇦🇺' }, NZ: { name: 'New Zealand', flag: '🇳🇿' }, KI: { name: 'Kiribati', flag: '🇰🇮' },
  NR: { name: 'Nauru', flag: '🇳🇷' }, TV: { name: 'Tuvalu', flag: '🇹🇻' }, CK: { name: 'Cook Islands', flag: '🇨🇰' },
  NU: { name: 'Niue', flag: '🇳🇺' }, PG: { name: 'Papua New Guinea', flag: '🇵🇬' }, FJ: { name: 'Fiji', flag: '🇫🇯' },
  SB: { name: 'Solomon Islands', flag: '🇸🇧' }, VU: { name: 'Vanuatu', flag: '🇻🇺' }, WS: { name: 'Samoa', flag: '🇼🇸' },
  TO: { name: 'Tonga', flag: '🇹🇴' }, FM: { name: 'Micronesia', flag: '🇫🇲' }, MH: { name: 'Marshall Islands', flag: '🇲🇭' },
  PW: { name: 'Palau', flag: '🇵🇼' },
  // Americas
  BR: { name: 'Brazil', flag: '🇧🇷' }, MX: { name: 'Mexico', flag: '🇲🇽' }, CO: { name: 'Colombia', flag: '🇨🇴' },
  CA: { name: 'Canada', flag: '🇨🇦' }, AR: { name: 'Argentina', flag: '🇦🇷' }, BO: { name: 'Bolivia', flag: '🇧🇴' },
  CL: { name: 'Chile', flag: '🇨🇱' }, CR: { name: 'Costa Rica', flag: '🇨🇷' }, CU: { name: 'Cuba', flag: '🇨🇺' },
  DO: { name: 'Dominican Republic', flag: '🇩🇴' }, EC: { name: 'Ecuador', flag: '🇪🇨' }, SV: { name: 'El Salvador', flag: '🇸🇻' },
  PA: { name: 'Panama', flag: '🇵🇦' }, GT: { name: 'Guatemala', flag: '🇬🇹' }, GY: { name: 'Guyana', flag: '🇬🇾' },
  HT: { name: 'Haiti', flag: '🇭🇹' }, HN: { name: 'Honduras', flag: '🇭🇳' }, JM: { name: 'Jamaica', flag: '🇯🇲' },
  NI: { name: 'Nicaragua', flag: '🇳🇮' }, PY: { name: 'Paraguay', flag: '🇵🇾' }, PE: { name: 'Peru', flag: '🇵🇪' },
  SR: { name: 'Suriname', flag: '🇸🇷' }, TT: { name: 'Trinidad and Tobago', flag: '🇹🇹' }, UY: { name: 'Uruguay', flag: '🇺🇾' },
  VE: { name: 'Venezuela', flag: '🇻🇪' }, BZ: { name: 'Belize', flag: '🇧🇿' }, BS: { name: 'Bahamas', flag: '🇧🇸' },
  BB: { name: 'Barbados', flag: '🇧🇧' }, AG: { name: 'Antigua and Barbuda', flag: '🇦🇬' }, DM: { name: 'Dominica', flag: '🇩🇲' },
  GD: { name: 'Grenada', flag: '🇬🇩' }, KN: { name: 'Saint Kitts and Nevis', flag: '🇰🇳' }, LC: { name: 'Saint Lucia', flag: '🇱🇨' },
  VC: { name: 'Saint Vincent and the Grenadines', flag: '🇻🇨' },
  // United States (shares DEFAULT/USD pricing but gets its own name/flag)
  US: { name: 'United States', flag: '🇺🇸' },
}

/** Sorted {code,name} list for country-select dropdowns, plus a trailing
 *  "Other country" option — single source of truth, replaces the three
 *  near-identical hardcoded arrays that used to live in SignUpPage,
 *  ProfilePage, and CountryGate. */
export const COUNTRY_OPTIONS: Array<{ code: string; name: string }> = [
  ...Object.entries(COUNTRY_INFO)
    .map(([code, info]) => ({ code, name: info.name }))
    .sort((a, b) => a.name.localeCompare(b.name)),
  { code: 'DEFAULT', name: 'Other country (USD)' },
]

/** Country code → { name, flag }, with a safe fallback for unknown/absent codes. */
export function getCountryInfo(code: string | null | undefined): { name: string; flag: string } {
  if (!code) return { name: 'Unknown', flag: '🌍' }
  return COUNTRY_INFO[code] ?? { name: code, flag: '🌍' }
}

export function getCurrencyConfig(countryCode: string): CurrencyConfig {
  return CURRENCY_MAP[countryCode] ?? CURRENCY_MAP['DEFAULT']!
}

/** Looks up CurrencyConfig by currency code (e.g. 'KES', 'NGN').
 *  Falls back to DEFAULT (USD) for unknown codes. */
export function getCurrencyConfigByCode(currencyCode: string): CurrencyConfig {
  const country = CURRENCY_CODE_TO_COUNTRY[currencyCode]
  return country ? CURRENCY_MAP[country]! : CURRENCY_MAP['DEFAULT']!
}

/** Phone country dial-code prefixes → country key in CURRENCY_MAP.
 *  Entries are sorted longest-first so greedy matching always finds the
 *  most-specific prefix (e.g. +234 before +23). NOT exhaustive for every
 *  country (this is only ever a legacy fallback when a device has no
 *  explicit country selection) — covers the markets this app has actually
 *  seen signups from. Extend as needed; an unmatched prefix safely falls
 *  through to the USD default, it doesn't error. */
const PHONE_PREFIX_MAP: ReadonlyArray<[string, string]> = ([
  ['+880', 'BD'], ['+255', 'TZ'], ['+256', 'UG'], ['+250', 'RW'],
  ['+260', 'ZM'], ['+265', 'MW'], ['+237', 'CM'], ['+221', 'SN'],
  ['+225', 'CI'], ['+234', 'NG'], ['+233', 'GH'], ['+254', 'KE'],
  ['+251', 'ET'], ['+27',  'ZA'], ['+20',  'EG'], ['+91',  'IN'],
  ['+92',  'PK'], ['+63',  'PH'], ['+62',  'ID'], ['+84',  'VN'],
  ['+55',  'BR'], ['+52',  'MX'], ['+57',  'CO'], ['+44',  'GB'],
  ['+1',   'US'], ['+61',  'AU'], ['+64',  'NZ'], ['+49',  'DE'],
  ['+33',  'FR'], ['+39',  'IT'], ['+34',  'ES'], ['+31',  'NL'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length)

/** Infer a CURRENCY_MAP country key from a phone number (e.g. '+2348012…' → 'NG').
 *  Returns null if the number is absent or the prefix is not in our map. */
export function getCountryFromPhone(phone: string | null | undefined): string | null {
  if (!phone) return null
  const norm = phone.startsWith('+') ? phone : `+${phone.replace(/\D/g, '')}`
  for (const [prefix, country] of PHONE_PREFIX_MAP) {
    if (norm.startsWith(prefix)) return country
  }
  return null
}

export function formatPrice(amount: number, config: CurrencyConfig): string {
  const parts = amount.toFixed(config.decimals).split('.')
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, config.thousandsSeparator)
  const formatted =
    config.decimals > 0 && parts[1] ? intPart + config.decimalSeparator + parts[1] : intPart

  if (config.symbolPosition === 'after') return `${formatted} ${config.symbol}`
  const needsSpace = config.symbol.length > 1
  return needsSpace ? `${config.symbol} ${formatted}` : `${config.symbol}${formatted}`
}
