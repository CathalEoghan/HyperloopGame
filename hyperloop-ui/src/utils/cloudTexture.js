// A soft, seamless cloud layer drawn once in code, so there is nothing to download. Alpha carries the cloud cover
// (white where cloudy, clear elsewhere); the globe shades it for day and night. It wraps around left to right so
// the seam at the date line can't show. Kept deliberately small - 1024 x 512 is about a fifth of a second of work.
function hash(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + seed * 144665) | 0
    h = (h ^ (h >>> 13)) * 1274126177
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Smooth value noise on a grid that repeats every `cols` cells sideways
function valueNoise(u, v, cols, seed) {
    const x0 = Math.floor(u), y0 = Math.floor(v)
    const fx = u - x0, fy = v - y0
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    const xa = ((x0 % cols) + cols) % cols, xb = (xa + 1) % cols
    const a = hash(xa, y0, seed), b = hash(xb, y0, seed)
    const c = hash(xa, y0 + 1, seed), d = hash(xb, y0 + 1, seed)
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy
}

export function makeCloudCanvas(width = 1024, height = 512, seed = 7) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return canvas
    const image = ctx.createImageData(width, height)
    const octaves = 5
    for (let y = 0; y < height; y++) {
        // Fewer clouds towards the poles, where the map is squeezed the most
        const lat = Math.abs(y / height - 0.5) * 2
        const polar = 1 - lat * lat * 0.55
        for (let x = 0; x < width; x++) {
            let amp = 0.5, freq = 1, sum = 0, norm = 0
            for (let o = 0; o < octaves; o++) {
                const cols = 8 * freq
                sum += amp * valueNoise((x / width) * cols, (y / height) * 4 * freq, cols, seed + o)
                norm += amp
                amp *= 0.55
                freq *= 2
            }
            const n = (sum / norm) * polar
            const t = Math.min(1, Math.max(0, (n - 0.43) / 0.2))
            const alpha = t * t * (3 - 2 * t)
            const i = (y * width + x) * 4
            image.data[i] = image.data[i + 1] = image.data[i + 2] = 255
            image.data[i + 3] = Math.round(alpha * 255)
        }
    }
    ctx.putImageData(image, 0, 0)
    return canvas
}

// The real cloud cover, from the free "live cloud maps" project (CC0; built from EUMETSAT satellite data and
// refreshed every three hours). Resolves to a canvas in the same form as makeCloudCanvas (white, with the cloud
// cover in alpha), or rejects when the picture can't be loaded or doesn't look like a cloud map - a blocked
// network, an outage, a changed address - so the caller can keep the generated layer instead.
const LIVE_CLOUD_BASE = 'https://clouds.matteason.co.uk/images'
const THREE_HOURS = 3 * 60 * 60 * 1000

export function liveCloudUrl(width = 2048) {
    // A new address every three hours, so a copy cached by the browser can't outlive the next update
    return `${LIVE_CLOUD_BASE}/${width}x${width / 2}/clouds.jpg?v=${Math.floor(Date.now() / THREE_HOURS)}`
}

export const LIVE_CLOUD_REFRESH_MS = THREE_HOURS

// Spots a map where the satellites missed a stretch. The live map fills any row with no data by drawing a straight
// fade from the last good pixel on the left to the first on the right (index.js in the live-cloud-maps project), so a
// big hole - a whole satellite missing over Asia and the western Pacific, say - comes out as long horizontal streaks
// that barely change along a row but jump from one row to the next (the rows start and end on different cloud, so each
// fade is a little different). Real cloud varies in every direction. A hole whose edges happen to be smooth gives soft
// fades that this lets through, but those are faint; the harsh striped kind is what it's for.
// The map is cut into blocks and each compares its change across (along the row) with its change down: a block is
// streaked when it changes down at least six times as much as across. The map is rejected when streaked blocks that sit
// next to another streaked block in the same row make up more than 2% of the band looked at (about a 20°-wide patch, a
// little smaller than the one seen over the western Pacific). Needing a neighbour leaves out the narrow fill the map
// always has at the 180° meridian, and long thin real clouds (a jet-stream band) stay well under the 2%.
// Only the band between about 60°N and 60°S is looked at: nearer the poles the flat map stretches everything sideways
// (and the project mirrors in the poles anyway), which would look like streaks without being any.
// `lum` is one brightness (0-255) per pixel.
export function looksSmeared(lum, width, height, { block = Math.max(8, Math.round(width / 64)), share = 0.02 } = {}) {
    const top = Math.floor(height / 6), bottom = Math.ceil(height * 5 / 6)
    // A smaller map packs the same cloud into fewer pixels, so each pixel-to-pixel change is bigger: the bar scales with it
    const scale = Math.max(1, 2048 / width)
    const cols = Math.floor(width / block)
    let blocks = 0, smeared = 0
    for (let by = top; by + block <= bottom; by += block) {
        const row = []
        for (let c = 0; c < cols; c++) {
            const bx = c * block
            let across = 0, down = 0
            for (let y = by; y < by + block - 1; y++) {
                const line = y * width
                for (let x = bx; x < bx + block - 1; x++) {
                    const v = lum[line + x]
                    across += Math.abs(lum[line + x + 1] - v)
                    down += Math.abs(lum[line + width + x] - v)
                }
            }
            const n = (block - 1) * (block - 1)
            across /= n; down /= n
            row.push(down > 3 * scale && down > across * 6)
        }
        blocks += cols
        // the map wraps round, so the first and last blocks in a row are neighbours
        for (let c = 0; c < cols; c++) if (row[c] && (row[(c + cols - 1) % cols] || row[(c + 1) % cols])) smeared++
    }
    return blocks > 0 && smeared / blocks > share
}

// The live map is a JPEG with blocky compression edges, which show up close to the globe: a slight blur smooths
// them out without losing the shape of the clouds (browsers without canvas filters just get the map as it is)
function softened(canvas) {
    try {
        const out = document.createElement('canvas')
        out.width = canvas.width
        out.height = canvas.height
        const ctx = out.getContext('2d')
        if (!('filter' in ctx)) return canvas
        ctx.filter = `blur(${Math.max(1, canvas.width / 1600)}px)`
        ctx.drawImage(canvas, 0, 0)
        return out
    } catch { return canvas }
}

export function loadLiveCloudCanvas(width = 2048, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        const timer = setTimeout(() => { img.src = ''; reject(new Error('timeout')) }, timeoutMs)
        img.onerror = () => { clearTimeout(timer); reject(new Error('load failed')) }
        img.onload = () => {
            clearTimeout(timer)
            try {
                const canvas = document.createElement('canvas')
                canvas.width = img.naturalWidth
                canvas.height = img.naturalHeight
                const ctx = canvas.getContext('2d', { willReadFrequently: true })
                ctx.drawImage(img, 0, 0)
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
                const px = data.data
                const lum = new Uint8Array(px.length / 4)
                let sum = 0
                for (let i = 0, j = 0; i < px.length; i += 4, j++) {
                    lum[j] = px[i]   // greyscale: red, green and blue are the same
                    sum += px[i]
                    px[i + 3] = px[i]
                    px[i] = px[i + 1] = px[i + 2] = 255
                }
                const mean = sum / lum.length / 255
                // Real cloud cover is neither almost nothing nor almost everything
                if (!(mean > 0.05 && mean < 0.8)) { reject(new Error('unexpected image')); return }
                // A map with smeared streaks where the satellites missed a stretch: keep what's showing (the last good
                // live map, or the generated clouds) until the next update, three hours on
                if (looksSmeared(lum, canvas.width, canvas.height)) { reject(new Error('smeared image')); return }
                ctx.putImageData(data, 0, 0)
                resolve(softened(canvas))
            } catch (e) { reject(e) }   // e.g. a canvas the browser refuses to read
        }
        img.src = liveCloudUrl(width)
    })
}
