// Makes src/data/countryOutlines.json: each country's outline, for the press conference's "Which country is this?" question
// (utils/pressMeeting.js, outline). From Natural Earth's 1:50m countries (public domain), via the world-atlas package, like
// generate-country-borders.cjs. Only needed again to change the source, the detail or which countries are in.
//
// Only the country's main land: its largest piece, plus any piece at least 5% its size lying within 3° of what's already
// kept (so Japan keeps Hokkaido, Kyushu and Shikoku, Italy keeps Sicily and Sardinia, New Zealand both islands), and never
// far-off territory (no Alaska or Hawaii for the US, no French Guiana for France, no Svalbard for Norway). Holes are kept,
// so Lesotho shows inside South Africa. Countries whose main land is under MIN_AREA_KM2 are left out as too small to know
// by shape alone, and so are the game's countries the source has no outline for (England, Scotland and Wales) and any in SKIP.
//
// Each outline is an SVG path in a 100 x 100 box, the shape centred and as large as fits, drawn with the longitude
// squeezed by the cosine of its middle latitude so northern countries aren't stretched sideways.
//
// Run from hyperloop-ui/:   npm install --no-save world-atlas@2.0.2 topojson-client@3.1.0   then   node generate-country-outlines.cjs
const topo = require('topojson-client')
const fs = require('fs')
const path = require('path')

const MIN_AREA_KM2 = 20000
// Too scattered to read as one shape (Indonesia's islands come out as a jumble)
const SKIP = new Set(['Indonesia'])
const NEAR_DEG = 3
const PIECE_SHARE = 0.05
// The game's name for a country where Natural Earth's differs
const ALIASES = {
    'Bosnia and Herzegovina': 'Bosnia and Herz.', 'Cape Verde': 'Cabo Verde', 'Democratic Republic of the Congo': 'Dem. Rep. Congo',
    'Dominican Republic': 'Dominican Rep.', 'Federated States of Micronesia': 'Micronesia', 'Ivory Coast': "Côte d'Ivoire",
    'Macau': 'Macao', 'North Macedonia': 'Macedonia', 'Republic of the Congo': 'Congo', 'The Bahamas': 'Bahamas',
    'The Netherlands': 'Netherlands',
}

const world = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
const features = topo.feature(world, world.objects.countries).features
const byName = new Map(features.map(f => [f.properties.name, f]))


// In the 100 x 100 box: how far a simplified line may stray from the real one, and the smallest ring worth drawing
const TOLERANCE = 0.5
const MIN_RING_AREA = 1.5
// Douglas-Peucker: the fewest points that stay within `tol` of the line
function simplify(points, tol) {
    if (points.length < 3) return points
    const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1
    const stack = [[0, points.length - 1]]
    while (stack.length) {
        const [a, b] = stack.pop()
        const [ax, ay] = points[a], [bx, by] = points[b]
        const len = Math.hypot(bx - ax, by - ay) || 1
        let far = -1, farD = tol
        for (let i = a + 1; i < b; i++) {
            const d = Math.abs((bx - ax) * (ay - points[i][1]) - (ax - points[i][0]) * (by - ay)) / len
            if (d > farD) { far = i; farD = d }
        }
        if (far >= 0) { keep[far] = 1; stack.push([a, far], [far, b]) }
    }
    return points.filter((_, i) => keep[i])
}
const boxArea = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1 } return Math.abs(a / 2) }

const KM_PER_DEG = 111.32
const ringArea = (ring) => {   // km², roughly: planar area in degrees, shrunk by the cosine of its latitude
    let a = 0, lat = 0
    for (let i = 0; i < ring.length; i++) {
        const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length]
        a += x1 * y2 - x2 * y1; lat += y1
    }
    return Math.abs(a / 2) * Math.cos((lat / ring.length) * Math.PI / 180) * KM_PER_DEG * KM_PER_DEG
}
const bbox = (ring) => ring.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity])
// Shortest distance between two outlines' points, in degrees (every few points: close enough to decide "within 3°")
function gap(a, b) {
    const ba = bbox(a), bb = bbox(b)
    const dx = Math.max(0, bb[0] - ba[2], ba[0] - bb[2]), dy = Math.max(0, bb[1] - ba[3], ba[1] - bb[3])
    if (Math.hypot(dx, dy) > NEAR_DEG) return Infinity
    const step = (r) => Math.max(1, Math.floor(r.length / 300))
    let best = Infinity
    for (let i = 0; i < a.length; i += step(a)) for (let j = 0; j < b.length; j += step(b)) {
        best = Math.min(best, Math.hypot(a[i][0] - b[j][0], a[i][1] - b[j][1]))
    }
    return best
}

async function main() {
// The game's countries, from its city list
const { allCities } = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'CityManager', 'CityRegistry.js')).href)
const gameCountries = [...new Set(allCities.filter(c => c.continent !== 'Antarctica').map(c => c.country))].sort()
const out = {}, skipped = []
for (const country of gameCountries) {
    if (SKIP.has(country)) { skipped.push(`${country} (too scattered)`); continue }
    const f = byName.get(ALIASES[country] || country)
    if (!f) { skipped.push(`${country} (no outline)`); continue }
    let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    // Pieces either side of the date line are brought together (Russia's far east, Fiji)
    polys = polys.map(p => {
        const lons = p[0].map(([x]) => x)
        if (Math.max(...lons) - Math.min(...lons) > 180) return p.map(r => r.map(([x, y]) => [x < 0 ? x + 360 : x, y]))
        return p
    })
    const main = polys.reduce((m, p) => (ringArea(p[0]) > ringArea(m[0]) ? p : m))
    const mainLon = (bbox(main[0])[0] + bbox(main[0])[2]) / 2
    polys = polys.map(p => {
        const c = (bbox(p[0])[0] + bbox(p[0])[2]) / 2
        return Math.abs(c - mainLon) > 180 ? p.map(r => r.map(([x, y]) => [x + (c > mainLon ? -360 : 360), y])) : p
    })
    const mainArea = ringArea(main[0])
    const kept = [main]
    let grew = true
    while (grew) {
        grew = false
        for (const p of polys) {
            if (kept.includes(p) || ringArea(p[0]) < mainArea * PIECE_SHARE) continue
            if (kept.some(k => gap(k[0], p[0]) <= NEAR_DEG)) { kept.push(p); grew = true }
        }
    }
    const area = kept.reduce((t, p) => t + ringArea(p[0]), 0)
    if (area < MIN_AREA_KM2) { skipped.push(`${country} (${Math.round(area).toLocaleString()} km²)`); continue }

    // Into the 100 x 100 box
    const every = kept.flatMap(p => p[0])
    const [x0, y0, x1, y1] = bbox(every)
    const squeeze = Math.cos(((y0 + y1) / 2) * Math.PI / 180)
    const w = (x1 - x0) * squeeze, h = y1 - y0
    const scale = 96 / Math.max(w, h)
    const offX = (100 - w * scale) / 2, offY = (100 - h * scale) / 2
    const px = ([x, y]) => [offX + (x - x0) * squeeze * scale, offY + (y1 - y) * scale]
    let d = ''
    for (const p of kept) for (const ring of p) {
        // A closed ring starts and ends on the same point, which Douglas-Peucker can't measure from: it's simplified in
        // two halves, split at the point furthest from the start
        const all = ring.map(px)
        let k = 0
        all.forEach((q, i) => { if (Math.hypot(q[0] - all[0][0], q[1] - all[0][1]) > Math.hypot(all[k][0] - all[0][0], all[k][1] - all[0][1])) k = i })
        const pts = k > 0 ? [...simplify(all.slice(0, k + 1), TOLERANCE).slice(0, -1), ...simplify(all.slice(k), TOLERANCE)] : all
        // A speck too small to see at this size (a lake, an islet) is left out
        if (pts.length < 4 || boxArea(pts) < MIN_RING_AREA) continue
        d += 'M' + pts.slice(0, -1).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + 'Z'
    }
    out[country] = d
}
fs.writeFileSync('src/data/countryOutlines.json', JSON.stringify(out))
console.log(`${Object.keys(out).length} outlines, ${Math.round(JSON.stringify(out).length / 1024)} KB`)
console.log(`Left out ${skipped.length}: ${skipped.join(', ')}`)
}
main()
