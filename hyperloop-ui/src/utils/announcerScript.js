// Station announcements: WHAT is said. Each announcement is built from short recorded clips (a phrase, a number, a
// letter, a city), listed here in order with the pauses between them. utils/announcer.js plays them.
//
// The clips are in public/announcer/<voice>/<id>.mp3, recorded with Kokoro (see CREDITS.txt), one set per voice. Each
// piece was cut out of a whole spoken sentence, so it keeps the pitch and pace it has mid-sentence and the joins don't
// jump. They were recorded dry: the hall's echo, the PA speaker's tone, the chime and the crowd are added as they play.
// tools/announcer has the scripts that record them; a city, phrase or wish added here needs recording there too.

// Only Emma for now. George (British), Nova and Liam (American) are recorded in tools/announcer too, and come back by
// adding them here and packing their clips into public/announcer
export const VOICES = [
    { id: 'emma', name: 'Emma', accent: 'British' },
]
export const DEFAULT_VOICE = 'emma'

// The setting, from what's stored: 'off', 'finalCalls', or 'all' - which is also what nothing (or anything else) means,
// so announcements are on unless the player switches them to final calls only, or off
export function modeFrom(stored) {
    return stored === 'off' || stored === 'finalCalls' ? stored : 'all'
}

// The ticker's special-day wishes (utils/hyperLinkEngine.js specialDayWishes), in the order they were recorded
export const WISHES = [
    "a happy St. Patrick's Day!", 'a happy Pancake Day!', 'a safe and happy Bonfire Night!', 'a happy Thanksgiving!',
    'a very happy Diwali!', 'a happy Lunar New Year!', 'a lucky Friday the 13th!', 'a happy Halloween!',
    'a happy holiday season!', 'a happy New Year!', "a happy Valentine's Day!", 'a happy Fourth of July!',
    'a happy Easter!', 'a blessed Ramadan!', 'a happy Eid!',
]

// Pauses, in seconds: between the pieces of a sentence (they were cut from whole sentences with their own small gaps,
// so none is added), a breath before the time a delayed loop is now expected, a beat after a time and between the cities of a list, and between
// sentences
const JOIN = 0
const BREATH = 0.12
const BEAT = 0.15
const LIST = 0.45
const STOP = 0.6

// A city's clip name: its name in plain lower-case letters and dashes ("São Paulo" -> "sao-paulo"). Each city is
// recorded with the word before it, cut where that word starts (so nothing of "to" is left on the front of the city):
// "to-" "to São Paulo." ending a sentence, and for lists "lt-" "to São Paulo," first, "lm-" "São Paulo," in the
// middle and "la-" "and São Paulo." last
export function citySlug(name) {
    const plain = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/ı/g, 'i')
    return plain.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || null
}
const city = (kind, name) => { const s = citySlug(name); return s && `${kind}-${s}` }

// "13:35" -> thirteen thirty-five, "09:05" -> oh nine oh five, "00:00" -> zero zero hundred. `end`: the time ends the
// sentence ("...expected to depart at fourteen fifteen.")
export function timeClips(time, end = false) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(time || ''))
    if (!m) return null
    const h = Number(m[1]), min = Number(m[2])
    if (h > 23 || min > 59) return null
    return [`h${h}`, `${end ? 'mf' : 'm'}${min}`]
}

// A delay, said whole: "This service has been delayed by one hour and fifteen minutes." (delays are multiples of five
// minutes, up to four hours)
export function delayClip(minutes) {
    const rounded = Math.round(Number(minutes) / 5) * 5
    if (!Number.isFinite(rounded) || rounded < 5 || rounded > 240) return null
    return `delay${rounded}`
}

const gate = (g) => (Number.isInteger(g) && g >= 1 && g <= 30 ? `g${g}` : null)
const run = (ids, after = JOIN) => ids.map((clip, i) => ({ clip, after: i === ids.length - 1 ? after : JOIN }))

// Final calls, the soonest first. One call keeps its time and gate:
//   "Final call for passengers travelling on the thirteen thirty-five service to Helsinki. Please proceed to Gate
//    twenty-four immediately."
// Several become one: "Final call for passengers travelling to Helsinki, Lagos, and Tokyo. Please proceed to your gates
// immediately." - with more than three, "... Helsinki, Lagos, Tokyo, and two other destinations."
export function orderFinalCalls(calls) {
    return [...calls].sort((a, b) => (a.until ?? 0) - (b.until ?? 0))
}
export function finalCallSteps(calls) {
    const list = orderFinalCalls(calls).filter(c => citySlug(c.city))
    if (list.length === 0) return null
    if (list.length === 1) {
        const c = list[0]
        const t = timeClips(c.time), g = gate(c.gate)
        if (!t || !g) return [...run(['fc_travelling', city('to', c.city)], STOP), ...run(['proceed_gates'])]
        return [...run(['fc_on_the', ...t], BEAT), ...run(['service', city('to', c.city)], STOP), ...run(['proceed_gate', g, 'immediately'])]
    }
    const named = list.slice(0, 3).map(c => c.city)
    const others = Math.min(list.length - 3, 59)
    const steps = run(['fc_travelling', city('lt', named[0])], LIST)
    if (others > 0) {
        named.slice(1).forEach(name => steps.push({ clip: city('lm', name), after: LIST }))
        steps.push({ clip: `others${others}`, after: STOP })
    } else {
        named.slice(1, -1).forEach(name => steps.push({ clip: city('lm', name), after: LIST }))
        steps.push({ clip: city('la', named[named.length - 1]), after: STOP })
    }
    steps.push(...run(['proceed_gates']))
    return steps
}

// Boarding calls, as a loop starts boarding (in "All announcements" only), in one of three wordings, never the same twice
// running:
export const BOARDINGS = [
    ['b_now', 'bg_way'],          // We are now boarding the thirteen thirty-five service to Helsinki. Please make your way to Gate twelve.
    ['b_begun', 'bg_proceed'],    // Boarding has now begun for the thirteen thirty-five service to Helsinki. Passengers should proceed to Gate twelve.
    ['b_trav', 'bg_taking'],      // Passengers travelling on the thirteen thirty-five service to Helsinki. Boarding is now taking place at Gate twelve.
]
export function pickBoarding(last, random = Math.random) {
    const choices = BOARDINGS.map((_, i) => i).filter(i => i !== last)
    return choices[Math.floor(random() * choices.length)] ?? 0
}
const gateEnd = (g) => (Number.isInteger(g) && g >= 1 && g <= 30 ? `gf${g}` : null)
export function boardingSteps({ city: name, time, gate: g, variant = 0 }) {
    const [opening, gateLead] = BOARDINGS[variant] || BOARDINGS[0]
    const t = timeClips(time), place = city('to', name), end = gateEnd(g)
    if (!t || !place || !end) return null
    return [...run([opening, ...t], BEAT), ...run(['service', place], STOP), ...run([gateLead, end])]
}

// "We regret to announce a delay to the thirteen thirty-five service to Helsinki. This service has been delayed by forty
//  minutes. It is now expected to depart at fourteen fifteen. We apologise for any inconvenience."
// Departures only: an arriving loop's delay isn't announced
export function delaySteps({ city: name, arrival, originalTime, time, minutes }) {
    if (arrival) return null
    const was = timeClips(originalTime), now = timeClips(time, true), long = delayClip(minutes), place = city('to', name)
    if (!was || !now || !long || !place) return null
    return [
        ...run(['delay_to_the', ...was], BEAT), ...run(['service', place], STOP),
        ...run([long], STOP),
        ...run(['expect_depart'], BREATH), ...run(now, STOP),
        ...run(['apologise']),
    ]
}

// "Good evening, ladies and gentlemen. From all of us here at the terminal, we wish you a happy holiday season!"
export function greetingSteps({ wish, hour = new Date().getHours() }) {
    const i = WISHES.indexOf(wish)
    if (i < 0) return null
    const part = hour < 12 ? 'good_morning' : hour < 18 ? 'good_afternoon' : 'good_evening'
    return [...run([part], STOP), ...run([`greet${i}`])]
}

// When the game opens, one of six (the home city rather than the terminal's own name: a name the player typed can't have
// been recorded), each an opening that runs into "to London." and a closing sentence:
export const WELCOMES = [
    ['welcome', 'safe_journey'],          // Welcome to London. We wish all passengers travelling through today a safe and peaceful journey.
    ['welcome_lg', 'close_thanks'],       // Ladies and gentlemen, welcome to London. Thank you for travelling with us today. We wish you a pleasant journey.
    ['welcome_warm', 'close_hyperloop'],  // A warm welcome to London. Thank you for choosing to travel by hyperloop. We hope you have a comfortable journey.
    ['welcome_hello', 'close_boards'],    // Hello, and welcome to London. Please check the departure boards for the latest information on your service.
    ['welcome', 'close_hyperloop'],       // Welcome to London. Thank you for choosing to travel by hyperloop. We hope you have a comfortable journey.
    ['welcome_lg', 'safe_journey'],       // Ladies and gentlemen, welcome to London. We wish all passengers travelling through today a safe and peaceful journey.
]
// Which welcome to give: any but the last one given
export function pickWelcome(last, random = Math.random) {
    const others = WELCOMES.map((w, i) => i).filter(i => i !== last)
    return others[Math.floor(random() * others.length)]
}
export function welcomeSteps({ city: name, variant = 0 }) {
    const place = city('to', name)
    const [opening, closing] = WELCOMES[variant] || WELCOMES[0]
    if (!place) return null
    return [...run([opening, place], STOP), ...run([closing])]
}

// Filler announcements, for when the terminal is quiet: a whole sentence each (the words are in tools/announcer/script.py
// FILLERS). `needs`: the upgrade or development (any one of several) the terminal must have built for the line to make
// sense; `rare`: heard about a quarter as often as the rest.
export const FILLERS = [
    { id: 'f_luggage' }, { id: 'f_belongings' }, { id: 'f_tickets' }, { id: 'f_boarding' }, { id: 'f_boards' },
    { id: 'f_smoking' }, { id: 'f_children' }, { id: 'f_liquids' }, { id: 'f_ontime' }, { id: 'f_suitcase', rare: true },
    { id: 'f_lost', needs: ['Lost & Found Office'] },
    { id: 'f_wifi', needs: ['Free Wi-Fi'] },
    { id: 'f_info', needs: ['Information Centre'] },
    { id: 'f_service', needs: ['Customer Service Centre'] },
    { id: 'f_access', needs: ['Improved Accessibility Services'] },
    { id: 'f_charging', needs: ['Free Phone Charging Stations'] },
    { id: 'f_prayer', needs: ['Prayer Room'] },
    { id: 'f_quiet', needs: ['Quiet Room'] },
    { id: 'f_family', needs: ['Expanded Family Rooms'] },
    { id: 'f_currency', needs: ['Currency Exchange Centre'] },
    { id: 'f_dutyfree', needs: ['Expanded Duty-Free'] },
    { id: 'f_taxi', needs: ['Taxi Depot'] },
    { id: 'f_train', needs: ['Train Station'] },
    { id: 'f_metro', needs: ['Integrated Metro System'] },
    { id: 'f_watertaxi', needs: ['Water Taxi Transfers'] },
    { id: 'f_ferry', needs: ['Ferry Terminal'] },
    { id: 'f_rideshare', needs: ['Ride Share Kiosks'] },
    { id: 'f_airports', needs: ['Local Airport Links'] },
    { id: 'f_tram', needs: ['Tram Depot'] },
    { id: 'f_bus', needs: ['Bus Transfers'] },
    { id: 'f_rickshaw', needs: ['Cross-Terminal Rickshaw Service'] },
    { id: 'f_cafe', needs: ['Coffee Shop', 'Cat Café', 'Sourdough Café', 'Marzipan Café', 'Coffee Roastery'], rare: true },
    // Airport-style lines any terminal can say: bag drop, security, clearance, gates and baggage reclaim
    { id: 'f_bagdrop' }, { id: 'f_labels' }, { id: 'f_weight' }, { id: 'f_laptops' }, { id: 'f_screening' },
    { id: 'f_clearance' }, { id: 'f_customs' }, { id: 'f_groups' }, { id: 'f_late' }, { id: 'f_gatearea' },
    { id: 'f_reclaim' }, { id: 'f_lookalike' }, { id: 'f_laptop', rare: true },
]

// Which filler to say: one this terminal has what it mentions for (`built(name)`), not among those `heard` lately, rare
// ones a quarter as likely. Once most of what can be said has been heard, `heard` starts again (the caller keeps it,
// and gets back the new list). Returns { id, heard } (id null when there's nothing to say).
export function pickFiller(built, heard = [], random = Math.random) {
    const can = FILLERS.filter(f => !f.needs || f.needs.some(name => built(name)))
    if (can.length === 0) return { id: null, heard }
    let fresh = can.filter(f => !heard.includes(f.id))
    if (fresh.length === 0 || fresh.length < can.length * 0.3) { heard = heard.slice(-2); fresh = can.filter(f => !heard.includes(f.id)) }
    const weight = (f) => (f.rare ? 0.25 : 1)
    let r = random() * fresh.reduce((sum, f) => sum + weight(f), 0)
    const pick = fresh.find(f => (r -= weight(f)) < 0) || fresh[fresh.length - 1]
    return { id: pick.id, heard: [...heard, pick.id] }
}

export function stepsFor(announcement) {
    switch (announcement?.kind) {
        case 'filler': return FILLERS.some(f => f.id === announcement.id) ? [{ clip: announcement.id, after: 0 }] : null
        case 'welcome': return welcomeSteps(announcement)
        case 'finalCalls': return finalCallSteps(announcement.calls || [])
        case 'delay': return delaySteps(announcement)
        case 'boarding': return boardingSteps(announcement)
        case 'greeting': return greetingSteps(announcement)
        default: return null
    }
}

// What to say next from what's waiting: the welcome first, then every final call still in time as one announcement;
// otherwise a delay, then the oldest other announcement still in time, boarding calls after the rest, a filler only when nothing else is waiting (and dropped then). Anything whose moment has passed is dropped.
// Returns { next, rest } (next is null when nothing is left).
export function takeNext(queue, nowMs) {
    const live = (queue || []).filter(item => !(Number.isFinite(item.until) && item.until <= nowMs))
    const welcome = live.find(item => item.kind === 'welcome')
    if (welcome) return { next: welcome, rest: live.filter(item => item !== welcome) }
    const calls = live.filter(item => item.kind === 'finalCall')
    if (calls.length) return { next: { kind: 'finalCalls', calls }, rest: live.filter(item => item.kind !== 'finalCall' && item.kind !== 'filler') }
    // A delay before anything else, then the oldest; a boarding call only once nothing else is waiting
    const rank = (item) => (item.kind === 'delay' ? 0 : item.kind === 'boarding' ? 2 : 1)
    const real = live.filter(item => item.kind !== 'filler').map((item, i) => [item, i])
        .sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j).map(([item]) => item)
    if (real.length) return { next: real[0], rest: real.slice(1) }
    if (!live.length) return { next: null, rest: [] }
    return { next: live[0], rest: [] }
}
