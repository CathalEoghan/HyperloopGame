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

// Final calls, VIPs first and then the soonest. One call keeps its time and gate:
//   "Final call for passengers travelling on the thirteen thirty-five service to Helsinki. Please proceed to Gate
//    twenty-four immediately."
// Several become one: "Final call for passengers travelling to Helsinki, Lagos, and Tokyo. Please proceed to your gates
// immediately." - with more than three, "... Helsinki, Lagos, Tokyo, and two other destinations."
export function orderFinalCalls(calls) {
    return [...calls].sort((a, b) => (b.vip ? 1 : 0) - (a.vip ? 1 : 0) || (a.until ?? 0) - (b.until ?? 0))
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

// When the game opens: "Welcome to London. We wish all passengers travelling through today a safe and peaceful journey."
// (The home city rather than the terminal's own name: a name the player typed can't have been recorded.)
export function welcomeSteps({ city: name }) {
    const place = city('to', name)
    if (!place) return null
    return [...run(['welcome', place], STOP), ...run(['safe_journey'])]
}

export function stepsFor(announcement) {
    switch (announcement?.kind) {
        case 'welcome': return welcomeSteps(announcement)
        case 'finalCalls': return finalCallSteps(announcement.calls || [])
        case 'delay': return delaySteps(announcement)
        case 'greeting': return greetingSteps(announcement)
        default: return null
    }
}

// What to say next from what's waiting: the welcome first, then every final call still in time as one announcement;
// otherwise the oldest other announcement still in time. Anything whose moment has passed is dropped.
// Returns { next, rest } (next is null when nothing is left).
export function takeNext(queue, nowMs) {
    const live = (queue || []).filter(item => !(Number.isFinite(item.until) && item.until <= nowMs))
    const welcome = live.find(item => item.kind === 'welcome')
    if (welcome) return { next: welcome, rest: live.filter(item => item !== welcome) }
    const calls = live.filter(item => item.kind === 'finalCall')
    if (calls.length) return { next: { kind: 'finalCalls', calls }, rest: live.filter(item => item.kind !== 'finalCall') }
    if (!live.length) return { next: null, rest: [] }
    return { next: live[0], rest: live.slice(1) }
}
