// The journalists' faces at the press conference. A journalist has a gender and a look number (utils/pressCorps.js);
// this turns them into a picture.
//
// The real icons go in src/assets/press/journalists, named by gender: m01.png, m02.png ... for men and w01.png, w02.png ...
// (or f01.png ...) for women (png, webp, jpg or svg), plus journalist.png for the Journalist from the emails. They're picked up by the build
// on their own: nothing else needs changing. A look number picks one of that gender's icons, so any number of icons works,
// and journalists keep their face for good as long as icons are only ever added (adding new ones may give some journalists
// a new face once, which is harmless). Until there are icons, or for a gender with none yet, a simple drawn placeholder
// is used instead.
const ICONS = import.meta.glob('../assets/press/journalists/*.{png,webp,jpg,jpeg,svg}', { eager: true, import: 'default' })

const byGender = { m: [], f: [] }
let cameoIcon = null
for (const [path, src] of Object.entries(ICONS).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))) {
    const name = path.split('/').pop().replace(/\.\w+$/, '').toLowerCase()
    if (name === 'journalist') cameoIcon = src
    else if (/^m\d+$/.test(name)) byGender.m.push(src)
    else if (/^[fw]\d+$/.test(name)) byGender.f.push(src)
}

// ---- placeholders ----------------------------------------------------------------------------------------------------
// Three skin tones, six hair colours (four natural, grey, and one dyed) and eight shirts, mixed by the look number
const SKIN = ['#f3d2b5', '#d6a274', '#8a5a3c']
const HAIR = ['#2a1f19', '#5b3a26', '#a0522d', '#d9b45f', '#a3a3a3', '#d66aa6']
const SHIRT = ['#3f6fb5', '#c0504d', '#4f9a6b', '#e0a43a', '#7b5ea7', '#2f8f9d', '#d9725b', '#55606e']

function placeholderSvg(gender, look) {
    const cameo = look === 'cameo'
    const n = cameo ? 0 : look
    const skin = cameo ? SKIN[1] : SKIN[n % SKIN.length]
    const hair = cameo ? '#3b2a20' : HAIR[Math.floor(n / SKIN.length) % HAIR.length]
    const shirt = cameo ? '#6a4fa0' : SHIRT[(n * 5 + Math.floor(n / 6)) % SHIRT.length]
    const longHair = gender === 'f'
        ? `<path d="M22 44 Q20 24 40 22 Q60 24 58 44 L60 64 Q52 58 50 48 L30 48 Q28 58 20 64 Z" fill="${hair}"/>`
        : ''
    const fringe = gender === 'f'
        ? `<path d="M26 40 Q28 24 40 24 Q54 24 54 40 Q46 30 34 34 Q30 36 26 40 Z" fill="${hair}"/>`
        : `<path d="M26 40 Q26 22 40 22 Q55 22 54 40 Q50 31 40 31 Q30 31 26 40 Z" fill="${hair}"/>`
    const glasses = cameo
        ? '<g fill="none" stroke="#2a2a2a" stroke-width="1.6"><circle cx="34" cy="43" r="4.2"/><circle cx="46" cy="43" r="4.2"/><path d="M38.2 43h3.6"/></g>'
        : ''
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
<circle cx="40" cy="40" r="40" fill="#e9eef5"/>
${longHair}
<path d="M14 80 Q16 60 40 58 Q64 60 66 80 Z" fill="${shirt}"/>
<rect x="35" y="50" width="10" height="10" rx="3" fill="${skin}"/>
<circle cx="40" cy="42" r="14" fill="${skin}"/>
${fringe}
<circle cx="34.5" cy="43" r="1.7" fill="#2a2a2a"/><circle cx="45.5" cy="43" r="1.7" fill="#2a2a2a"/>
<path d="M35 49 Q40 53 45 49" fill="none" stroke="#2a2a2a" stroke-width="1.6" stroke-linecap="round"/>
${glasses}
<path d="M33 58 L40 70 L47 58" fill="none" stroke="#f4f4f4" stroke-width="2"/>
</svg>`
}
const placeholderCache = new Map()
function placeholderSrc(gender, look) {
    const key = `${gender}:${look}`
    if (!placeholderCache.has(key)) placeholderCache.set(key, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeholderSvg(gender, look))}`)
    return placeholderCache.get(key)
}

// The picture for a reporter on a question ({ gender, look }). A reporter saved before journalists had faces gets one from
// their name, so it stays the same each time
export function avatarSrc(reporter) {
    if (!reporter) return null
    const gender = reporter.gender === 'm' || reporter.gender === 'f' ? reporter.gender : 'f'
    // The Journalist from the emails: her own picture if there is one, then her look from the women's faces. ('cameo' is
    // the fixed look she had before she picked one, on a press conference saved then)
    if (cameoIcon && reporter.id === 'email-journalist') return cameoIcon
    if (reporter.look === 'cameo') return placeholderSrc('f', 'cameo')
    const look = Number.isInteger(reporter.look) ? reporter.look : [...String(reporter.name || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 30
    const icons = byGender[gender]
    return icons.length ? icons[look % icons.length] : placeholderSrc(gender, look)
}
