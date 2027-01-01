import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

export interface OrgUsageCounts {
  enterprises: number
  locations: number
  users: number
}

/** Consolidates the count-vs-limit queries that EnterprisesPage, FarmLocationsPage,
 *  and TeamPage each independently run, so a single Dashboard check doesn't need
 *  its own copy. Counts match exactly what those pages compare against
 *  TIERS[tier].limits (total enterprises across every status, not just active). */
export function useOrgUsageCounts(orgId: string | undefined): OrgUsageCounts | undefined {
  return useLiveQuery(async () => {
    if (!orgId) return undefined

    const locations = await db.farmLocations.where('organizationId').equals(orgId).toArray()
    const locIds = new Set(locations.map(l => l.id))
    const infras = await db.infrastructures.where('farmLocationId').anyOf([...locIds]).toArray()
    const infraIds = new Set(infras.map(i => i.id))
    const enterprises = await db.enterpriseInstances.where('infrastructureId').anyOf([...infraIds]).toArray()
    const users = await db.appUsers.where('organizationId').equals(orgId).toArray()

    return {
      enterprises: enterprises.length,
      locations: locations.length,
      users: users.length,
    }
  }, [orgId])
}
