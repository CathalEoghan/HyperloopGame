// The press corps: the journalists who ask the questions at the daily press conference (components/PressMeeting.jsx).
// Two or three per newspaper, each with a name, a gender and a look (which avatar they get, see utils/pressAvatars.js),
// made once for a save and then kept for good, the same way the email characters keep their names (utils/emailEngine.js),
// so the same faces keep coming back to the press conference day after day.
//
// Now and then the Journalist from the emails turns up too, as a freelancer (cameoReporter, CAMEO_CHANCE).
import { FIRST_NAMES_MALE, FIRST_NAMES_FEMALE, SURNAMES } from '../data/hyperLinkData.js'
import { OUTLETS } from '../data/pressReporters.js'

export const PRESS_CORPS_KEY = 'hyperloop_press_corps'
// How many different looks there are for each gender. A journalist's look is a number below this, and each journalist of a
// gender gets a different one; utils/pressAvatars.js turns it into a picture
export const LOOKS_PER_GENDER = 30
// The email Journalist's own look, which never changes so she is always recognisable
export const CAMEO_LOOK = 'cameo'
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

// This save's press corps, made and stored the first time it's needed
export function loadPressCorps() {
    try {
        const saved = JSON.parse(localStorage.getItem(PRESS_CORPS_KEY))
        if (validCorps(saved)) return saved
    } catch { /* none yet, or unreadable: make a new one */ }
    const avoid = Object.values(emailCast()).map(c => c?.name).filter(Boolean)
    const corps = makeCorps(Math.random, avoid)
    try { localStorage.setItem(PRESS_CORPS_KEY, JSON.stringify(corps)) } catch { /* storage full: a new corps next time */ }
    return corps
}

// The Journalist from the emails, as a freelance reporter, or null until the emails have given her a name
export function cameoReporter() {
    const name = emailCast().journalist?.name
    return typeof name === 'string' && name ? { id: CAMEO_ID, name, gender: 'f', outlet: FREELANCE, look: CAMEO_LOOK } : null
}
