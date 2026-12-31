// A stateful in-memory stand-in for the Supabase/PostgREST client, good enough to
// drive the real sync engine end-to-end in integration tests (P6). It models the
// handful of query shapes the engine actually uses:
//   pull     : from(t).select('*').gte('server_updated_at', since).order(...).order(...).range(a,b)
//   push     : from(t).upsert(payload, { onConflict: 'id', count: 'exact' })
//   tombstone: from(t).update({ deleted_at }, { count: 'exact' }).eq('id', id)
//   health   : from('sync_health').upsert(...)
// It assigns a monotonic server_updated_at on every write (as the real DB trigger
// does), so the delta cursor and 3-way merge behave realistically. Single-org, no
// RLS enforcement — tenant isolation is covered by server policies, not here.

type Row = Record<string, unknown>

export class FakeSupabase {
  private tables = new Map<string, Map<string, Row>>()
  private clock = 0

  auth = {
    getSession: async () => ({ data: { session: { user: { id: 'test-user' } } }, error: null }),
    refreshSession: async () => ({ data: { session: null }, error: null }),
  }

  /** Total rows the server holds for a table (test assertions on duplicates etc.). */
  count(table: string): number {
    return this.tables.get(table)?.size ?? 0
  }

  rows(table: string): Row[] {
    return [...(this.tables.get(table)?.values() ?? [])]
  }

  private tbl(name: string): Map<string, Row> {
    let m = this.tables.get(name)
    if (!m) { m = new Map(); this.tables.set(name, m) }
    return m
  }

  private stamp(): string {
    this.clock += 1
    // Monotonic, lexicographically-ordered ISO timestamps.
    return new Date(Date.UTC(2026, 0, 1, 0, 0, 0, this.clock)).toISOString()
  }

  from(table: string) {
    return new FakeQuery(this, table)
  }

  // Internal ops used by FakeQuery ----------------------------------------------
  _upsert(table: string, payload: Row | Row[]): { error: null; count: number } {
    const rows = Array.isArray(payload) ? payload : [payload]
    const m = this.tbl(table)
    for (const r of rows) {
      const id = String(r.id)
      const existing = m.get(id) ?? {}
      m.set(id, { ...existing, ...r, server_updated_at: this.stamp() })
    }
    return { error: null, count: rows.length }
  }

  _update(table: string, id: string, vals: Row): { error: null; count: number } {
    const m = this.tbl(table)
    const existing = m.get(id)
    if (!existing) return { error: null, count: 0 }
    m.set(id, { ...existing, ...vals, server_updated_at: this.stamp() })
    return { error: null, count: 1 }
  }

  _select(table: string, since: string, offset: number, limit: number): { data: Row[]; error: null } {
    const all = [...(this.tables.get(table)?.values() ?? [])]
      .filter((r) => String(r.server_updated_at ?? '') >= since)
      .sort((a, b) => {
        const sa = String(a.server_updated_at ?? ''), sb = String(b.server_updated_at ?? '')
        if (sa !== sb) return sa < sb ? -1 : 1
        return String(a.id) < String(b.id) ? -1 : 1
      })
    return { data: all.slice(offset, offset + limit), error: null }
  }
}

class FakeQuery {
  private _since = '1970-01-01T00:00:00.000Z'
  private _updateVals: Row | null = null
  private srv: FakeSupabase
  private table: string
  constructor(srv: FakeSupabase, table: string) {
    this.srv = srv
    this.table = table
  }

  select() { return this }
  order() { return this }

  gte(column: string, value: string) { void column; this._since = value; return this }

  upsert(payload: Row | Row[]) {
    return Promise.resolve(this.srv._upsert(this.table, payload))
  }

  update(vals: Row) { this._updateVals = vals; return this }

  eq(column: string, value: string) {
    // Only used to finalise a tombstone update (WHERE id = value).
    void column
    return Promise.resolve(this.srv._update(this.table, String(value), this._updateVals ?? {}))
  }

  range(offset: number, end: number) {
    return Promise.resolve(this.srv._select(this.table, this._since, offset, end - offset + 1))
  }
}
