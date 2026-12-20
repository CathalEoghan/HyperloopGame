// The "Share my terminal" card (components/ShareCardModal.jsx): a 1200 x 630 PNG, the size chat apps and social sites
// preview best, drawn on a canvas in the browser so it needs no server.
//
// Left: the terminal's name, home city and manager, six stats, and the Journal and
// achievements. Right: a world map with the home terminal and every connected city, joined to it by a line in the
// theme's accent colour. The game's logo and the date sit in the bottom corners, so anyone who sees it knows what it is.
import logoSrc from '../assets/misc/globeIcon.png'   // the Loading screen's logo (Splash.jsx's Wordmark)
import mapSrc from '../assets/misc/worldLandStrip.png'
import cashSrc from '../assets/misc/cash.png'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from './flagSrc.js'

export const CARD_W = 1200
export const CARD_H = 630

// The map strip is the world from 75°N to 58°S, flat (as in GlobalEventsModal), so a city's place on it is a straight line
// from its latitude and longitude
const MAP_TOP_LAT = 75
const MAP_BOTTOM_LAT = -58

const loadImage = src => new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
})

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
}

// Shrinks the font until the text fits `maxW`, for a long terminal name
function fitFont(ctx, text, weight, size, family, maxW, min = 26) {
    let s = size
    ctx.font = `${weight} ${s}px ${family}`
    while (s > min && ctx.measureText(text).width > maxW) { s -= 2; ctx.font = `${weight} ${s}px ${family}` }
    return s
}

// Cuts text down with "…" to fit `maxW`, at the font already set
function ellipsize(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text
    let t = text
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
    return t.trimEnd() + '…'
}

// data: { terminalName, home: { name, country }, manager, rank, cities: [{ name, lat, lng }], countries, continents,
//         earned (text), retirements, journal: { done, total }, achievements: { done, total }, accent, date (text) }
export async function drawTerminalCard(canvas, data) {
    canvas.width = CARD_W
    canvas.height = CARD_H
    const ctx = canvas.getContext('2d')
    const accent = data.accent || '#f5a623'
    try { await Promise.all(['700 60px Inter', '600 20px Inter', '400 20px Inter'].map(f => document.fonts.load(f))) } catch { /* draw with what's there */ }
    const [logo, map, cash] = await Promise.all([loadImage(logoSrc), loadImage(mapSrc), loadImage(cashSrc)])
    // The home country's flag, before the home city (built into the game's script, so the canvas can still be copied)
    const flagData = data.home && flagSrc(countryFlags[data.home.country], 80)
    const flag = flagData ? await loadImage(flagData).catch(() => null) : null

    // Background: the departure board's near-black, with a soft glow of the accent behind the map
    ctx.fillStyle = '#15171d'
    ctx.fillRect(0, 0, CARD_W, CARD_H)
    const glow = ctx.createRadialGradient(900, 300, 40, 900, 300, 520)
    glow.addColorStop(0, hexA(accent, 0.16))
    glow.addColorStop(1, hexA(accent, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, CARD_W, CARD_H)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, CARD_W, 8)

    // Map: the land drawn in a muted grey-blue (the strip's own colour swapped out), then the network over it
    const mw = 690, mh = mw * (map.height / map.width), mx = 545, my = Math.round((CARD_H - mh) / 2) - 18   // runs just off the right edge
    const tint = document.createElement('canvas')
    tint.width = map.width; tint.height = map.height
    const tc = tint.getContext('2d')
    tc.drawImage(map, 0, 0)
    tc.globalCompositeOperation = 'source-in'
    tc.fillStyle = '#3a404e'
    tc.fillRect(0, 0, tint.width, tint.height)
    ctx.drawImage(tint, mx, my, mw, mh)
    const place = ({ lat, lng }) => [mx + ((lng + 180) / 360) * mw, my + ((MAP_TOP_LAT - Math.max(MAP_BOTTOM_LAT, Math.min(MAP_TOP_LAT, lat))) / (MAP_TOP_LAT - MAP_BOTTOM_LAT)) * mh]
    const home = data.cities.find(c => c.name === data.home?.name)
    const others = data.cities.filter(c => c !== home)
    if (home) {
        const [hx, hy] = place(home)
        ctx.strokeStyle = hexA(accent, others.length > 60 ? 0.22 : 0.4)
        ctx.lineWidth = 1.2
        for (const c of others) {
            const [x, y] = place(c)
            // A gentle arc rather than a straight line, like a route on an airline map
            ctx.beginPath()
            ctx.moveTo(hx, hy)
            ctx.quadraticCurveTo((hx + x) / 2, (hy + y) / 2 - Math.hypot(x - hx, y - hy) * 0.18, x, y)
            ctx.stroke()
        }
    }
    for (const c of others) {
        const [x, y] = place(c)
        ctx.fillStyle = accent
        ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill()
    }
    if (home) {
        const [hx, hy] = place(home)
        ctx.fillStyle = '#fff'
        ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = accent; ctx.lineWidth = 3
        ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, Math.PI * 2); ctx.stroke()
    }

    // Name, home city and manager
    const left = 64, colW = 470
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = accent
    ctx.font = '700 17px Inter'
    const top = 104
    ctx.fillText('MY HYPERLOOP TERMINAL', left, top)
    // The name on one line if it fits at a good size, otherwise on two
    let nameLines = [data.terminalName]
    let nameSize = fitFont(ctx, data.terminalName, 700, 58, 'Inter', colW, 44)
    if (ctx.measureText(data.terminalName).width > colW) {
        nameSize = 42
        ctx.font = `700 ${nameSize}px Inter`
        const words = data.terminalName.split(/\s+/)
        let first = ''
        for (const w of words) { const next = first ? `${first} ${w}` : w; if (ctx.measureText(next).width > colW && first) break; first = next }
        nameLines = [first, ellipsize(ctx, data.terminalName.slice(first.length).trim(), colW)].filter(Boolean)
    }
    ctx.fillStyle = '#fff'
    nameLines.forEach((line, i) => ctx.fillText(line, left, top + 14 + nameSize + i * nameSize * 1.12))
    let y = top + 14 + nameSize + (nameLines.length - 1) * nameSize * 1.12 + 36
    ctx.font = '400 20px Inter'
    ctx.fillStyle = '#b9bdc8'
    // Home city and manager on one line when they fit, otherwise the manager gets a line of their own rather than being cut off
    const homeParts = [data.home ? `${data.home.name}, ${data.home.country}` : null, data.manager ? `Managed by ${data.manager}` : null].filter(Boolean)
    const oneLine = homeParts.join('  ·  ')
    // The flag goes in front of the home city's line: 24 x 16, with a gap after it
    const flagW = flag ? 24 + 10 : 0
    const homeLines = ctx.measureText(oneLine).width <= colW - flagW ? [oneLine] : homeParts
    // Each line shrinks a little to fit before it's ever cut short (a very long name)
    homeLines.forEach((line, i) => {
        const indent = i === 0 && data.home ? flagW : 0
        if (indent) {
            const fh = 16, fy = y - 15
            ctx.save(); roundRect(ctx, left, fy, 24, fh, 3); ctx.clip(); // cropped to 3:2 rather than stretched, as flags come in other shapes (Switzerland's is square)
            const sr = flag.width / flag.height, sw = sr > 1.5 ? flag.height * 1.5 : flag.width, sh = sr > 1.5 ? flag.height : flag.width / 1.5
            ctx.drawImage(flag, (flag.width - sw) / 2, (flag.height - sh) / 2, sw, sh, left, fy, 24, fh); ctx.restore()
            ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; roundRect(ctx, left + 0.5, fy + 0.5, 23, fh - 1, 3); ctx.stroke()
        }
        fitFont(ctx, line, 400, 20, 'Inter', colW - indent, 15)
        ctx.fillStyle = '#b9bdc8'
        ctx.fillText(ellipsize(ctx, line, colW - indent), left + indent, y + i * 28)
    })
    y += (homeLines.length - 1) * 28

    // Six stats, two rows of three
    const stats = [
        ['Rank', data.rank.toLocaleString('en-GB')],
        ['Cities', data.cities.length.toLocaleString('en-GB')],
        ['Countries', data.countries.toLocaleString('en-GB')],
        ['Continents', String(data.continents)],
        ['Earned', data.earned, true],
        ['Retirements', data.retirements.toLocaleString('en-GB')],
    ]
    const boxW = 150, boxH = 96, gap = 12
    y += 34
    stats.forEach(([label, value, money], i) => {
        const bx = left + (i % 3) * (boxW + gap), by = y + Math.floor(i / 3) * (boxH + gap)
        roundRect(ctx, bx, by, boxW, boxH, 12)
        ctx.fillStyle = '#20232b'; ctx.fill()
        ctx.strokeStyle = '#2e323c'; ctx.lineWidth = 1.5; ctx.stroke()
        ctx.fillStyle = '#8d92a0'
        ctx.font = '600 14px Inter'
        ctx.fillText(label.toUpperCase(), bx + 14, by + 28)
        ctx.fillStyle = '#fff'
        let vx = bx + 14
        const maxW = boxW - 28 - (money ? 26 : 0)
        const size = fitFont(ctx, value, 700, 32, 'Inter', maxW, 18)
        if (money) { ctx.drawImage(cash, vx, by + 74 - size * 0.72, 22, 22 * (cash.height / cash.width)); vx += 26 }
        ctx.font = `700 ${size}px Inter`
        ctx.fillText(ellipsize(ctx, value, maxW), vx, by + 74)
    })
    y += 2 * boxH + gap + 44

    // Journal and achievements, each with a thin bar
    const bars = [['Journal', data.journal], ['Achievements', data.achievements]]
    bars.forEach(([label, { done, total }], i) => {
        const bx = left + i * 243, bw = 231
        ctx.fillStyle = '#b9bdc8'
        ctx.font = '600 16px Inter'
        ctx.fillText(label, bx, y)
        ctx.fillStyle = '#fff'
        ctx.font = '700 16px Inter'
        const t = `${done.toLocaleString('en-GB')} / ${total.toLocaleString('en-GB')}`
        ctx.fillText(t, bx + bw - ctx.measureText(t).width, y)
        roundRect(ctx, bx, y + 12, bw, 8, 4); ctx.fillStyle = '#2a2e37'; ctx.fill()
        const share = total > 0 ? Math.min(1, done / total) : 0
        if (share > 0) { roundRect(ctx, bx, y + 12, Math.max(8, bw * share), 8, 4); ctx.fillStyle = accent; ctx.fill() }
    })

    // The Loading screen's logo bottom right: the glowing gold globe, with HYPERLOOP EMPIRE spaced out beside it (EMPIRE in
    // the accent) and the date under the name
    const ls = 66, lx = CARD_W - ls - 40, ly = CARD_H - ls - 28
    ctx.save()
    ctx.shadowColor = hexA(accent, 0.7)
    ctx.shadowBlur = 18
    ctx.drawImage(logo, lx, ly, ls, ls)
    ctx.restore()
    ctx.font = '700 21px Inter'
    const spaced = (text, x, color) => {   // letter-spaced text, drawn a letter at a time so it works in every browser
        ctx.fillStyle = color
        for (const ch of text) { ctx.fillText(ch, x, CARD_H - 58); x += ctx.measureText(ch).width + 4 }
        return x
    }
    const spacedWidth = text => [...text].reduce((w, ch) => w + ctx.measureText(ch).width + 4, 0) - 4
    const nameW = spacedWidth('HYPERLOOP') + 12 + spacedWidth('EMPIRE')
    const nx = lx - 16 - nameW
    spaced('EMPIRE', spaced('HYPERLOOP', nx, '#f4f4f4') + 8, accent)
    ctx.fillStyle = '#8d92a0'
    ctx.font = '400 15px Inter'
    ctx.fillText(data.date, lx - 16 - ctx.measureText(data.date).width, CARD_H - 35)
    return canvas
}

// '#f5a623' (or 'rgb(...)') with an alpha
function hexA(color, a) {
    const c = color.trim()
    const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
    if (m) {
        const h = m[1].length === 3 ? m[1].split('').map(x => x + x).join('') : m[1]
        return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${a})`
    }
    const r = c.match(/rgba?\(([^)]+)\)/)
    if (r) { const [x, y2, z] = r[1].split(',').map(s => parseFloat(s)); return `rgba(${x}, ${y2}, ${z}, ${a})` }
    return `rgba(245, 166, 35, ${a})`
}
