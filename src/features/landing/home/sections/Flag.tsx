// Shared country-flag renderer. Uses local circular SVG assets
// (public/newhome/flags/*.svg) so flags render identically on every platform —
// unlike flag emoji, which Windows desktop cannot display.

const CODE: Record<string, string> = {
  Nigeria: 'ng', Ghana: 'gh', Kenya: 'ke', Uganda: 'ug', Tanzania: 'tz', 'South Africa': 'za',
  NG: 'ng', GH: 'gh', KE: 'ke', UG: 'ug', TZ: 'tz', ZA: 'za',
}

function flagSrc(country: string): string {
  return `/newhome/flags/${CODE[country] ?? country.toLowerCase()}.svg`
}

export function Flag({ country, className }: { country: string; className?: string }) {
  return <img src={flagSrc(country)} alt={`${country} flag`} className={className} loading="lazy" width={24} height={24} />
}
