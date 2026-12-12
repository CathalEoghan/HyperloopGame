// The press corps: the journalists who ask the questions at the daily press conference (components/PressMeeting.jsx).
// Two or three per newspaper, each with a name, a gender and a look (which avatar they get, see utils/pressAvatars.js),
// made once for a save and then kept for good, the same way the email characters keep their names (utils/emailEngine.js),
// so the same faces keep coming back to the press conference day after day.
//
// Now and then the Journalist from the emails turns up too, as a freelancer (cameoReporter, CAMEO_CHANCE).
import { FIRST_NAMES_MALE, FIRST_NAMES_FEMALE, SURNAMES } from '../data/hyperLinkData.js'
import { OUTLETS } from '../data/pressReporters.js'

export const PRESS_CORPS_KEY = 'hyperloop_press_corps'
// How many different looks there are for each gender: the number of faces of each in src/assets/press/journalists (15 men,
// 15 women). A journalist's look is a number below this, and each journalist of a gender gets a different one, so no two
// share a face; utils/pressAvatars.js turns it into a picture. Raise it when more faces are added
export const LOOKS_PER_GENDER = 15
export const CAMEO_ID = 'email-journalist'
export const FREELANCE = 'Freelance'
// How often she asks one of the day's questions
export const CAMEO_CHANCE = 1 / 8

const pick = (list, random) => list[Math.floor(random() * list.length)]

// A fresh press corps. avoidNames: names already taken by someone else (the email characters), so nobody has a double
export function makeCorps(random = Math.random, avoidNames = []) {
    const usedNames = new Set(avoidNames)
    const usedLooks = { m: new Set(), f: new Set() }
    const corps = []
    for (const outlet of OUTLETS) {
        const size = random() < 0.5 ? 2 : 3
        for (let i = 0; i < size; i++) {
            const gender = random() < 0.5 ? 'm' : 'f'
            let name = ''
            for (let tries = 0; tries < 50; tries++) {
                name = `${pick(gender === 'm' ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE, random)} ${pick(SURNAMES, random)}`
                if (!usedNames.has(name)) break
            }
            usedNames.add(name)
            const free = [...Array(LOOKS_PER_GENDER).keys()].filter(n => !usedLooks[gender].has(n))
            const look = free.length ? pick(free, random) : Math.floor(random() * LOOKS_PER_GENDER)
            usedLooks[gender].add(look)
            corps.push({ id: `pc${corps.length + 1}`, name, gender, outlet, look })
        }
    }
    return corps
}

const validMember = (m) => m && typeof m.id === 'string' && typeof m.name === 'string' && m.name && (m.gender === 'm' || m.gender === 'f')
    && typeof m.outlet === 'string' && Number.isInteger(m.look) && m.look >= 0
export const validCorps = (corps) => Array.isArray(corps) && corps.length >= 2 && corps.every(validMember)

// The email characters' names (hyperloop_email_cast), read straight from storage so this file stays free of the email engine
function emailCast() {
    try {
        const cast = JSON.parse(localStorage.getItem('hyperloop_email_cast'))
        return cast && typeof cast === 'object' && !Array.isArray(cast) ? cast : {}
    } catch { return {} }
}

// A corps made when there were more looks than now (30, before the real faces), or with two journalists of a gender on
// the same look: those journalists get a free look instead, and the corps is stored again. Everyone else keeps theirs
function withDistinctLooks(corps) {
    const used = { m: new Set(), f: new Set() }
    let changed = false
    const fixed = corps.map(member => {
        const taken = used[member.gender]
        let look = member.look
        if (look >= LOOKS_PER_GENDER || taken.has(look)) {
            const free = [...Array(LOOKS_PER_GENDER).keys()].filter(n => !taken.has(n))
            look = free.length ? free[Math.floor(Math.random() * free.length)] : look % LOOKS_PER_GENDER
            changed = true
        }
        taken.add(look)
        return look === member.look ? member : { ...member, look }
    })
    if (changed) try { localStorage.setItem(PRESS_CORPS_KEY, JSON.stringify(fixed)) } catch { /* storage full: fixed again next time */ }
    return fixed
}

// This save's press corps, made and stored the first time it's needed
export function loadPressCorps() {
    try {
        const saved = JSON.parse(localStorage.getItem(PRESS_CORPS_KEY))
        if (validCorps(saved)) return withDistinctLooks(saved)
    } catch { /* none yet, or unreadable: make a new one */ }
    const avoid = Object.values(emailCast()).map(c => c?.name).filter(Boolean)
    const corps = makeCorps(Math.random, avoid)
    try { localStorage.setItem(PRESS_CORPS_KEY, JSON.stringify(corps)) } catch { /* storage full: a new corps next time */ }
    return corps
}

// The Journalist from the emails, as a freelance reporter, or null until the emails have given her a name. Her face is one
// of the women's, picked once (one no journalist in the corps has, where there's one free) and then kept for good
export const CAMEO_LOOK_KEY = 'hyperloop_press_cameo_look'
// She only turns up once she has emailed the player herself: the email cast names every character at the first email of
// all, so a name alone doesn't mean the player has met her. "met" is set when her first email arrives; a save from before
// that flag counts her as met if she's in the inbox or the player has answered one of hers ("last")
function journalistHasWritten(journalist) {
    if (journalist.met === true || typeof journalist.last === 'string') return true
    try {
        const emails = JSON.parse(localStorage.getItem('hyperloop_emails'))
        return Array.isArray(emails) && emails.some(e => e?.character === 'journalist')
    } catch { return false }
}

export function cameoReporter() {
    const journalist = emailCast().journalist
    const name = journalist?.name
    if (typeof name !== 'string' || !name || !journalistHasWritten(journalist)) return null
    let look = null
    try { look = JSON.parse(localStorage.getItem(CAMEO_LOOK_KEY)) } catch { /* none yet */ }
    if (!Number.isInteger(look) || look < 0 || look >= LOOKS_PER_GENDER) {
        const taken = new Set(loadPressCorps().filter(m => m.gender === 'f').map(m => m.look))
        const free = [...Array(LOOKS_PER_GENDER).keys()].filter(n => !taken.has(n))
        look = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * LOOKS_PER_GENDER)
        try { localStorage.setItem(CAMEO_LOOK_KEY, JSON.stringify(look)) } catch { /* storage full: picked again next time */ }
    }
    // How the player last answered one of her emails, for what she says first (CAMEO_OPENERS in data/pressReporters.js)
    const last = emailCast().journalist?.last
    return { id: CAMEO_ID, name, gender: 'f', outlet: FREELANCE, look, last: typeof last === 'string' ? last : null }
}
