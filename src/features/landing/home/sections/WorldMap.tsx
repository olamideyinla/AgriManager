// WorldMap — schematic world map built from a generated dot grid (same
// visual technique as the previous AfricaMap: a single SVG path of
// zero-length "h0" segments rendered as round dots via strokeLinecap).
// Continent shapes are coarse rectangular approximations, not traced
// coastlines — this is a stylized marketing graphic, not a cartographic
// reference. Country markers are plain colored dots (no flag icons —
// flag artwork only exists locally for the original 6 African markets,
// and hand-drawing new national flags risks getting them visibly wrong).

interface Box { x0: number; x1: number; y0: number; y1: number }

// Coarse continent bounding boxes in a 200×100 equirectangular-style
// viewBox (x: 0–200 maps to -180°..+180° longitude, y: 0–100 maps to
// +90°..-90° latitude).
const CONTINENTS: Box[] = [
  { x0: 16,  x1: 60,  y0: 12, y1: 42 },  // North America
  { x0: 40,  x1: 56,  y0: 38, y1: 50 },  // Central America taper
  { x0: 50,  x1: 84,  y0: 48, y1: 88 },  // South America
  { x0: 84,  x1: 116, y0: 12, y1: 34 },  // Europe
  { x0: 84,  x1: 116, y0: 34, y1: 72 },  // Africa
  { x0: 112, x1: 192, y0: 10, y1: 58 },  // Asia
  { x0: 160, x1: 192, y0: 60, y1: 78 },  // Australia
]

function inAnyBox(x: number, y: number): boolean {
  return CONTINENTS.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1)
}

function buildDotPath(step: number): string {
  const segments: string[] = []
  for (let y = 0; y <= 100; y += step) {
    for (let x = 0; x <= 200; x += step) {
      if (inAnyBox(x, y)) segments.push(`M${x} ${y}h0`)
    }
  }
  return segments.join('')
}

const DOTS = buildDotPath(4)

function lngLatToPoint(lng: number, lat: number) {
  return { x: ((lng + 180) / 360) * 200, y: ((90 - lat) / 180) * 100 }
}

const MARKERS: { n: string; lng: number; lat: number }[] = [
  { n: 'Nigeria',   lng: 8.7,    lat: 9.1 },
  { n: 'Ghana',     lng: -1.0,   lat: 7.9 },
  { n: 'Kenya',     lng: 37.9,   lat: 0.0 },
  { n: 'UK',        lng: -2.0,   lat: 54.0 },
  { n: 'USA',       lng: -98.6,  lat: 39.8 },
  { n: 'Brazil',    lng: -51.9,  lat: -14.2 },
  { n: 'India',     lng: 79.0,   lat: 22.0 },
  { n: 'Indonesia', lng: 118.0,  lat: -2.0 },
  { n: 'Australia', lng: 134.0,  lat: -25.0 },
]

const CONNECTIONS: [string, string][] = [
  ['USA', 'UK'],
  ['UK', 'Nigeria'],
  ['Nigeria', 'Ghana'],
  ['Nigeria', 'Kenya'],
  ['Kenya', 'India'],
  ['India', 'Indonesia'],
  ['Indonesia', 'Australia'],
  ['USA', 'Brazil'],
  ['Brazil', 'Nigeria'],
]

export default function WorldMap() {
  const byName = new Map(MARKERS.map(m => [m.n, lngLatToPoint(m.lng, m.lat)]))
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <svg viewBox="0 0 200 100" className="block w-full overflow-visible" fill="none" aria-hidden>
        <path d={DOTS} className="stroke-ag-200/70" strokeWidth={1.6} strokeLinecap="round" />
        {CONNECTIONS.map(([a, b]) => {
          const pa = byName.get(a)!
          const pb = byName.get(b)!
          return (
            <line
              key={`${a}-${b}`}
              x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
              className="ag-map-connect stroke-ag-400/70"
              strokeWidth={0.5}
              strokeLinecap="round"
              strokeDasharray="0.6 2.4"
            />
          )
        })}
      </svg>
      {MARKERS.map(m => {
        const p = lngLatToPoint(m.lng, m.lat)
        return (
          <span
            key={m.n}
            title={m.n}
            className="ag-map-pulse absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ag-600 shadow ring-2 ring-white"
            style={{ left: `${(p.x / 200) * 100}%`, top: `${p.y}%` }}
          />
        )
      })}
    </div>
  )
}
