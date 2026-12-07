// Makes src/data/countryBorders.json: the land borders between countries (not the coastlines, which are on the globe's
// picture), for the faint borders on the press conference's map question (components/MapQuizGlobe.jsx). From Natural
// Earth's 1:50m countries (public domain), via the world-atlas package. Each line is a flat list of [lng, lat, lng, lat...]
// rounded to 0.01° (about a kilometre), with repeated points dropped. Only needed again to change the source or detail.
// Run from hyperloop-ui/:   npm install --no-save world-atlas@2.0.2 topojson-client@3.1.0   then   node generate-country-borders.cjs
const topo = require('topojson-client')
const fs = require('fs')

const world = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
// Only the arcs shared by two different countries: their borders
const mesh = topo.mesh(world, world.objects.countries, (a, b) => a !== b)
const lines = mesh.coordinates.map(line => {
    const out = []
    let prevLng = null, prevLat = null
    for (const [lng, lat] of line) {
        const l = Math.round(lng * 100) / 100, t = Math.round(lat * 100) / 100
        if (l === prevLng && t === prevLat) continue
        out.push(l, t)
        prevLng = l; prevLat = t
    }
    return out
}).filter(line => line.length >= 4)
fs.writeFileSync('src/data/countryBorders.json', JSON.stringify(lines))
console.log(`${lines.length} border lines, ${lines.reduce((n, l) => n + l.length / 2, 0)} points`)
