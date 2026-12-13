// Global Events: ten events running at once in cities around the world (data/globalEvents.js), each lasting 24 to 48
// hours and multiplying that one city's income while it lasts. Picked from every city, connected or not, so most are
// happening somewhere the player isn't (yet) connected to.
//
// Stored as { active: [ten events], past: [events that ended in the last few days] }, each event
// { type, city, start, end } (ms). When one ends, the next takes its place starting at the moment it ended, so the
// world is never without ten. A reload after a long absence fills in the events that ran meanwhile, so offline
// earnings can be priced at the events that were on at each moment (EconomyManager.calculateOfflineIncome reads
// cityEventAt through its clock). The world is the terminal's, not the run's: a retire keeps it.
import { GLOBAL_EVENT_TYPES, GLOBAL_EVENT_BY_ID } from '../data/globalEvents.js'

export const GLOBAL_EVENTS_KEY = 'hyperloop_global_events'
export const GLOBAL_EVENT_COUNT = 10
const HOUR = 3600000
export const MIN_DURATION_MS = 24 * HOUR
export const MAX_DURATION_MS = 48 * HOUR
// Ended events are kept this long, for offline payouts that reach back over them
const KEEP_PAST_MS = 8 * 24 * HOUR

let cache = null

const validEvent = e => e && typeof e === 'object' && typeof e.city === 'string' && !!GLOBAL_EVENT_BY_ID[e.type]
    && Number.isFinite(e.start) && Number.isFinite(e.end) && e.end > e.start
export const validGlobalEvents = v => !!v && typeof v === 'object' && Array.isArray(v.active) && Array.isArray(v.past)
    && v.active.every(validEvent) && v.past.every(validEvent)

function read() {
    try {
        const v = JSON.parse(localStorage.getItem(GLOBAL_EVENTS_KEY))
        return validGlobalEvents(v) ? v : null
    } catch { return null }
}
function write(state) {
    try { localStorage.setItem(GLOBAL_EVENTS_KEY, JSON.stringify(state)) } catch { /* storage full: picked again next load */ }
}

const pick = (list, rnd) => list[Math.floor(rnd() * list.length)]
const duration = rnd => Math.round((MIN_DURATION_MS + rnd() * (MAX_DURATION_MS - MIN_DURATION_MS)) / 60000) * 60000

// A new event starting at `start`, in a city that has none on right now
function newEvent(cityNames, busy, start, rnd) {
    const free = cityNames.filter(n => !busy.has(n))
    const city = pick(free.length ? free : cityNames, rnd)
    return { type: pick(GLOBAL_EVENT_TYPES, rnd).id, city, start, end: start + duration(rnd) }
}

// Brings the events up to `now`: any that have ended are moved to the past and replaced. The first time, ten are started
// part-way through, so they don't all end together. cityNames: every city an event can be in.
export function ensureGlobalEvents(cityNames, now = Date.now(), rnd = Math.random) {
    if (!cityNames?.length) return cache || { active: [], past: [] }
    let state = cache || read()
    let changed = false
    if (!state) {
        const busy = new Set()
        const active = []
        for (let i = 0; i < GLOBAL_EVENT_COUNT; i++) {
            const e = newEvent(cityNames, busy, 0, rnd)
            const length = e.end
            e.start = now - Math.round(rnd() * length * 0.9)
            e.end = e.start + length
            busy.add(e.city)
            active.push(e)
        }
        state = { active, past: [] }
        changed = true
    } else {
        const known = new Set(cityNames)
        const active = state.active.filter(e => known.has(e.city))   // a city that no longer exists drops out
        if (active.length !== state.active.length) changed = true
        const past = [...state.past]
        const busy = new Set(active.map(e => e.city))
        while (active.length < GLOBAL_EVENT_COUNT) {
            const e = newEvent(cityNames, busy, now, rnd)
            busy.add(e.city); active.push(e); changed = true
        }
        for (let i = 0; i < active.length; i++) {
            // Long gone (a long absence): nothing before the kept window matters, so the chain restarts there
            if (active[i].end < now - KEEP_PAST_MS) {
                busy.delete(active[i].city)
                active[i] = newEvent(cityNames, busy, now - KEEP_PAST_MS, rnd)
                busy.add(active[i].city)
                changed = true
            }
            while (active[i].end <= now) {
                past.push(active[i])
                busy.delete(active[i].city)
                active[i] = newEvent(cityNames, busy, active[i].end, rnd)
                busy.add(active[i].city)
                changed = true
            }
        }
        const keptPast = past.filter(e => e.end > now - KEEP_PAST_MS)
        if (keptPast.length !== state.past.length) changed = true
        state = { active, past: keptPast }
    }
    if (changed) write(state)
    cache = state
    return state
}

// The next moment an event ends: ensureGlobalEvents needn't run again before then
export function nextGlobalEventChange() {
    return cache?.active.length ? Math.min(...cache.active.map(e => e.end)) : 0
}

// The event on in a city at a moment (with its name and multiplier), or null
export function globalEventAt(state, cityName, ms) {
    if (!state) return null
    const e = state.active.find(x => x.city === cityName && x.start <= ms && ms < x.end)
        || state.past.find(x => x.city === cityName && x.start <= ms && ms < x.end)
    return e ? { ...e, ...GLOBAL_EVENT_BY_ID[e.type] } : null
}

// Everything on right now, with names and multipliers, soonest to end first
export function currentGlobalEvents(state, now = Date.now()) {
    if (!state) return []
    return state.active.filter(e => e.start <= now && now < e.end)
        .map(e => ({ ...e, ...GLOBAL_EVENT_BY_ID[e.type] }))
        .sort((a, b) => a.end - b.end)
}

// How long until an event ends (its end, in ms): "1d 4h left", "6h 12m left", "8m left"
export function formatEventTimeLeft(end, now = Date.now()) {
    const minutes = Math.max(1, Math.ceil((end - now) / 60000))
    const d = Math.floor(minutes / 1440), h = Math.floor((minutes % 1440) / 60), m = minutes % 60
    if (d > 0) return `${d}d ${h}h left`
    if (h > 0) return `${h}h ${m}m left`
    return `${m}m left`
}

// For tests and Delete Save: forget what's held in memory
export function resetGlobalEventsCache() { cache = null }
