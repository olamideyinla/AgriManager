import type { AlertSeverity, InventoryCategory } from '../../shared/types'

export function inventoryCategoryLabel(cat: InventoryCategory): string {
  const map: Record<InventoryCategory, string> = {
    feed: 'Feed',
    medication: 'Medication',
    fertilizer: 'Fertilizer',
    seed: 'Seed',
    chemical: 'Chemical',
    fuel: 'Fuel',
    packaging: 'Packaging',
    produce: 'Produce',
    other: 'Other',
  }
  return map[cat] ?? cat
}

export function alertSeverityLabel(severity: AlertSeverity): string {
  return severity.toUpperCase()
}

export function truncate(str: string, maxLen = 40): string {
  if (str.length <= maxLen) return str
  return str.slice(0, maxLen - 1) + '…'
}

export function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
}
