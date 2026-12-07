// Makes src/assets/cities-zoom/: each city's picture at 1040 x 780 (twice the size of the thumbnails in cities-thumb, and
// cropped the same way), for zooming in on the photo in the press conference's "What city is pictured?". Each is only
// downloaded when a player zooms in on it. Also writes src/data/cityZoom.js, which finds a city's zoom picture by its name
// (the same file names as its thumbnail, read from src/data/cityThumbnails.js).
// Run from hyperloop-ui/:   node generate-city-zoom.cjs   (only makes the pictures that are missing)
const sharp = require('sharp')
const path = require('path')
const fs = require('fs')

const inputDir = './src/assets/cities'
const outputDir = './src/assets/cities-zoom'

async function main() {
    fs.mkdirSync(outputDir, { recursive: true })
    const existing = new Set(fs.readdirSync(outputDir).map(f => f.toLowerCase()))
    let made = 0
    for (const file of fs.readdirSync(inputDir)) {
        if (!file.match(/\.(jpg|jpeg|png)$/i)) continue
        const outName = file.replace(/\.(jpg|jpeg|png)$/i, '.webp')
        if (existing.has(outName.toLowerCase())) continue
        await sharp(path.join(inputDir, file))
            .resize(1040, 780, { fit: 'cover' })
            .sharpen({ sigma: 0.5 })
            .webp({ quality: 66 })
            .toFile(path.join(outputDir, outName))
        made++
    }
    console.log(`Made ${made} zoom pictures in ${outputDir}.`)

    // City name -> file name, from the thumbnails list: `import NewYork from '../assets/cities-thumb/NewYork.jpg'` and
    // `"New York": NewYork,` (names and identifiers can have accents: Kraków)
    const thumbs = fs.readFileSync('./src/data/cityThumbnails.js', 'utf8')
    const fileOf = {}
    for (const m of thumbs.matchAll(/import\s+([\p{L}\p{N}_$]+)\s+from\s+['"]\.\.\/assets\/cities-thumb\/([^'"]+)\.\w+['"]/gu)) fileOf[m[1]] = m[2]
    const names = {}
    const missing = []
    for (const m of thumbs.matchAll(/^\s*(?:"([^"]+)"|([\p{L}\p{N}_$]+)):\s*([\p{L}\p{N}_$]+),?\s*$/gmu)) {
        const name = m[1] ?? m[2]
        const file = fileOf[m[3]]
        if (!file) continue
        if (fs.existsSync(path.join(outputDir, `${file}.webp`))) names[name] = file
        else missing.push(name)
    }
    const lines = [
        '// Made by generate-city-zoom.cjs. Do not edit by hand.',
        "// A city's larger picture, for zooming in on it in the press conference (null if it has none). Each file is only",
        '// downloaded when it is shown.',
        "const FILES = import.meta.glob('../assets/cities-zoom/*.webp', { eager: true, import: 'default' })",
        'const NAMES = {',
        ...Object.entries(names).map(([name, file]) => `    ${JSON.stringify(name)}: ${JSON.stringify(file)},`),
        '}',
        'export const cityZoomPicture = (name) => FILES[`../assets/cities-zoom/${NAMES[name]}.webp`] ?? null',
        '',
    ]
    fs.writeFileSync('./src/data/cityZoom.js', lines.join('\n'))
    console.log(`Wrote src/data/cityZoom.js: ${Object.keys(names).length} cities.`)
    if (missing.length) console.error(`No zoom picture for: ${missing.join(', ')}`)
}
main().catch(err => { console.error('Error:', err.message); process.exit(1) })
