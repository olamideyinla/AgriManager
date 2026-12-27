export type CurrencyConfig = {
  code: string
  symbol: string
  symbolPosition: 'before' | 'after'
  thousandsSeparator: string
  decimalSeparator: string
  decimals: number
  pro: { monthly: number; annual: number }
  x: { annual: number }
  exampleRevenue: string
  exampleCostPerEgg: string
}

/** 50% launch discount applied to all paid plans for the first year.
 *  year-1 price = full price × FIRST_YEAR_DISCOUNT (= original pre-doubling price).
 *  After year 1, billing reverts to the full price. */
export const FIRST_YEAR_DISCOUNT = 0.5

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
  CM: {
    code: 'XAF', symbol: 'FCFA', symbolPosition: 'after',
    thousandsSeparator: '.', decimalSeparator: ',', decimals: 0,
    pro: { monthly: 10000, annual: 80000 },
    x: { annual: 1200000 },
    exampleRevenue: '1,920,000 FCFA', exampleCostPerEgg: '85 FCFA',
  },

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

  // ── Middle East / North Africa ────────────────────────────────────────────────
  EG: {
    code: 'EGP', symbol: 'EGP', symbolPosition: 'before',
    thousandsSeparator: ',', decimalSeparator: '.', decimals: 0,
    pro: { monthly: 800, annual: 7000 },
    x: { annual: 100000 },
    exampleRevenue: 'EGP 96,000', exampleCostPerEgg: 'EGP 4.20',
  },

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
 *  Populated from CURRENCY_MAP automatically to stay in sync. */
export const CURRENCY_CODE_TO_COUNTRY: Record<string, string> = Object.fromEntries(
  Object.entries(CURRENCY_MAP)
    .filter(([k]) => k !== 'DEFAULT')
    .map(([country, cfg]) => [cfg.code, country])
)

/** Display name + flag for each supported country code (CURRENCY_MAP keys). */
export const COUNTRY_INFO: Record<string, { name: string; flag: string }> = {
  KE: { name: 'Kenya',          flag: '🇰🇪' },
  TZ: { name: 'Tanzania',       flag: '🇹🇿' },
  UG: { name: 'Uganda',         flag: '🇺🇬' },
  RW: { name: 'Rwanda',         flag: '🇷🇼' },
  ET: { name: 'Ethiopia',       flag: '🇪🇹' },
  NG: { name: 'Nigeria',        flag: '🇳🇬' },
  GH: { name: 'Ghana',          flag: '🇬🇭' },
  SN: { name: 'Senegal',        flag: '🇸🇳' },
  CI: { name: "Côte d'Ivoire",  flag: '🇨🇮' },
  CM: { name: 'Cameroon',       flag: '🇨🇲' },
  ZA: { name: 'South Africa',   flag: '🇿🇦' },
  ZM: { name: 'Zambia',         flag: '🇿🇲' },
  MW: { name: 'Malawi',         flag: '🇲🇼' },
  EG: { name: 'Egypt',          flag: '🇪🇬' },
  IN: { name: 'India',          flag: '🇮🇳' },
  PK: { name: 'Pakistan',       flag: '🇵🇰' },
  BD: { name: 'Bangladesh',     flag: '🇧🇩' },
  PH: { name: 'Philippines',    flag: '🇵🇭' },
  ID: { name: 'Indonesia',      flag: '🇮🇩' },
  VN: { name: 'Vietnam',        flag: '🇻🇳' },
  BR: { name: 'Brazil',         flag: '🇧🇷' },
  MX: { name: 'Mexico',         flag: '🇲🇽' },
  CO: { name: 'Colombia',       flag: '🇨🇴' },
}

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
 *  most-specific prefix (e.g. +234 before +23). */
const PHONE_PREFIX_MAP: ReadonlyArray<[string, string]> = [
  ['+880', 'BD'], ['+255', 'TZ'], ['+256', 'UG'], ['+250', 'RW'],
  ['+260', 'ZM'], ['+265', 'MW'], ['+237', 'CM'], ['+221', 'SN'],
  ['+225', 'CI'], ['+234', 'NG'], ['+233', 'GH'], ['+254', 'KE'],
  ['+251', 'ET'], ['+27',  'ZA'], ['+20',  'EG'], ['+91',  'IN'],
  ['+92',  'PK'], ['+63',  'PH'], ['+62',  'ID'], ['+84',  'VN'],
  ['+55',  'BR'], ['+52',  'MX'], ['+57',  'CO'],
].sort((a, b) => b[0].length - a[0].length)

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
