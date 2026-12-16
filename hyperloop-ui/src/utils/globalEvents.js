// Global Events: 25 events running at once in cities around the world (data/globalEvents.js), each lasting 24 to 48
// hours and multiplying that one city's income while it lasts.
//
// Shared by every player: nothing is stored or random. The events are worked out from the time with a fixed formula,
// so every copy of the game, online or not, has the same ones on at the same moment, and can say what was on at any
// moment since they began (which is how offline earnings are priced: EconomyManager reads cityEventAt through its clock).
//
// How: "slots", each a chain of events running back to back from EPOCH (and any added later by a GLOBAL_EVENT_ERAS line,
// from its date, starting through their first day). An event's length, kind and city come from a hash
// of its slot and its place in the chain. Its city is picked from the fixed list in data/globalEventCities.js (the one
// in force when it starts). A city already taken by an earlier slot at the same time is passed over for the next one in
// the list, so no city has two events at once; the same goes for a kind already on as often as it may be (see
// GLOBAL_EVENT_ERAS for the rules of each period). Everything the formula reads must stay as it is - the epoch,
// the hash, the order of data/globalEvents.js and of the city lists - or the events everyone is in the middle of would change.
import { GLOBAL_EVENT_TYPES, GLOBAL_EVENT_BY_ID, GLOBAL_EVENT_ERAS, maxAtOnce } from '../data/globalEvents.js'
import { CITY_POOLS } from '../data/globalEventCities.js'

// The most events there will be at once (the last GLOBAL_EVENT_ERAS line's), and when each slot begins
export const GLOBAL_EVENT_COUNT = GLOBAL_EVENT_ERAS.at(-1).events
const HOUR = 3600000
export const MIN_DURATION_MS = 24 * HOUR
export const MAX_DURATION_MS = 48 * HOUR
// When the chains begin (1 December 2026, UTC): each slot's first event is already part-way through by then
const EPOCH = Date.UTC(2026, 11, 1)

// A number from 0 to 1 that only depends on the numbers given (an integer hash)
function hash(a, b, c) {
    let h = 0x9e3779b9
    for (const n of [a, b, c]) {
        h = Math.imul(h ^ n, 0x85ebca6b)
        h ^= h >>> 13
        h = Math.imul(h, 0xc2b2ae35)
        h ^= h >>> 16
    }
    return (h >>> 0) / 4294967296
}

// The GLOBAL_EVENT_ERAS line in force for an event starting at `ms`
const eraAt = (ms) => {
    let era = GLOBAL_EVENT_ERAS[0]
    for (const e of GLOBAL_EVENT_ERAS) if (ms >= e.from) era = e
    return era
}
// When slot i begins: EPOCH for the first line's slots, a later line's date for the slots it adds
const slotFrom = (i) => {
    for (const era of GLOBAL_EVENT_ERAS) if (era.events > i) return Math.max(era.from, EPOCH)
    return EPOCH
}

// How many events are on at `ms` (GLOBAL_EVENT_COUNT, unless a later GLOBAL_EVENT_ERAS line has added slots that are
// still arriving)
export function globalEventCountAt(ms) {
    extend(ms)
    return slots.filter(s => eventInSlot(s, ms)).length
}

const poolAt = (ms) => {
    let pool = CITY_POOLS[0].cities
    for (const p of CITY_POOLS) if (ms >= p.from) pool = p.cities
    return pool
}

// slots[i]: that slot's events so far, in order, back to back
const slots = Array.from({ length: GLOBAL_EVENT_COUNT }, () => [])

// The event in a slot at a moment (binary search), or null
function eventInSlot(slot, ms) {
    let lo = 0, hi = slot.length - 1
    while (lo <= hi) {
        const mid = (lo + hi) >> 1
        const e = slot[mid]
        if (ms < e.start) hi = mid - 1
        else if (ms >= e.end) lo = mid + 1
        else return e
    }
    return null
}

// The events of earlier slots overlapping [start, end)
function overlapping(slotIndex, start, end) {
    const found = []
    for (let j = 0; j < slotIndex; j++) {
        const slot = slots[j]
        let e = eventInSlot(slot, start)
        let k = e ? slot.indexOf(e) : -1
        // nothing of that slot's on at `start` (it hasn't begun yet): its first event, if it begins before `end`
        if (!e && slot.length && slot[0].start > start) { e = slot[0]; k = 0 }
        while (e && e.start < end) {
            found.push(e)
            e = slot[++k]
        }
    }
    return found
}

function makeEvent(slotIndex, n, start) {
    const duration = Math.round((MIN_DURATION_MS + hash(slotIndex, n, 1) * (MAX_DURATION_MS - MIN_DURATION_MS)) / 60000) * 60000
    const end = start + duration
    const others = overlapping(slotIndex, start, end)
    const takenTypes = new Set(others.map(e => e.type))
    const takenCities = new Set(others.map(e => e.city))
    const era = eraAt(start)
    const types = GLOBAL_EVENT_TYPES.slice(0, era.count)
    let type
    if (era.coinFlip) {
        // A boost or a cut on a coin flip, then the first kind of that sort from a hashed starting point not already on as
        // often as it may be (a cut always may). Every boost kind full at once (never, with 22 kinds) turns it into a cut.
        const onNow = {}
        others.forEach(e => { onNow[e.type] = (onNow[e.type] || 0) + 1 })
        const boost = hash(slotIndex, n, 4) < 0.5
        const pick = (list) => {
            const first = Math.floor(hash(slotIndex, n, 2) * list.length)
            for (let k = 0; k < list.length; k++) {
                const t = list[(first + k) % list.length]
                if ((onNow[t.id] || 0) < maxAtOnce(t)) return t.id
            }
            return null
        }
        type = (boost && pick(types.filter(t => t.multiplier >= 1))) || pick(types.filter(t => t.multiplier < 1))
    } else {
        // The first kind from the hashed starting point that no earlier slot has on at the same time
        const firstType = Math.floor(hash(slotIndex, n, 2) * types.length)
        type = types[firstType].id
        for (let k = 0; k < types.length; k++) {
            type = types[(firstType + k) % types.length].id
            if (!takenTypes.has(type)) break
        }
    }
    const pool = poolAt(start)
    const first = Math.floor(hash(slotIndex, n, 3) * pool.length)
    let city = pool[first]
    for (let k = 0; k < pool.length; k++) {
        city = pool[(first + k) % pool.length]
        if (!takenCities.has(city)) break
    }
    return { type, city, start, end, n }
}

// Works the chains out up to `until`. A later slot needs the earlier ones a little further on (to see which cities they
// hold), so each slot goes one event-length further than the next.
function extend(until) {
    for (let i = 0; i < GLOBAL_EVENT_COUNT; i++) {
        const slot = slots[i]
        const horizon = until + (GLOBAL_EVENT_COUNT - i) * MAX_DURATION_MS
        if (slot.length === 0) {
            const from = slotFrom(i)
            if (from === EPOCH) {
                // already part-way through its first event when the events began
                const firstLength = MIN_DURATION_MS + hash(i, 0, 1) * (MAX_DURATION_MS - MIN_DURATION_MS)
                slot.push(makeEvent(i, 0, Math.round((EPOCH - hash(i, 0, 0) * firstLength) / 60000) * 60000))
            } else {
                // a slot added later starts its first event some time in the first day from its date, so they don't
                // all arrive together (and every one of its events follows the new line's rules)
                slot.push(makeEvent(i, 0, Math.round((from + hash(i, 0, 0) * MIN_DURATION_MS) / 60000) * 60000))
            }
        }
        while (slot[slot.length - 1].end <= horizon) {
            const last = slot[slot.length - 1]
            slot.push(makeEvent(i, last.n + 1, last.end))
        }
    }
}

let current = null   // { at, active } as of the last ensureGlobalEvents

// The events as of `now`: { at, active } - the ones on at that moment. The schedule is worked out as far as needed first.
export function ensureGlobalEvents(now = Date.now()) {
    extend(now)
    current = { at: now, active: slots.map(s => eventInSlot(s, now)).filter(Boolean) }
    return current
}

// The next moment an event ends: ensureGlobalEvents needn't run again before then
export function nextGlobalEventChange() {
    return current?.active.length ? Math.min(...current.active.map(e => e.end)) : 0
}

const withType = e => ({ ...e, ...GLOBAL_EVENT_BY_ID[e.type] })

// The event on in a city at a moment (with its name and multiplier), or null. Any moment since the events began works,
// so an offline payout can ask about the hours it covers.
export function globalEventAt(state, cityName, ms) {
    if (!state || ms < EPOCH - MAX_DURATION_MS) return null
    if (ms > (state.at ?? 0) + MAX_DURATION_MS) extend(ms)
    for (const slot of slots) {
        const e = eventInSlot(slot, ms)
        if (e && e.city === cityName) return withType(e)
    }
    return null
}

// Everything on right now, with names and multipliers, soonest to end first
export function currentGlobalEvents(state, now = Date.now()) {
    if (!state) return []
    if (now > state.at + MAX_DURATION_MS) extend(now)
    return slots.map(s => eventInSlot(s, now)).filter(Boolean).map(withType).sort((a, b) => a.end - b.end)
}

// The events starting after `now` and up to `withinMs` later (Insider Knowledge), with names and multipliers, soonest first.
// The schedule is worked out that far ahead first; it comes out the same for everyone, so this is what will happen.
export function upcomingGlobalEvents(state, now = Date.now(), withinMs = 24 * 3600000) {
    if (!state) return []
    const until = now + withinMs
    extend(until)
    const found = []
    for (const slot of slots) {
        // Newest first, stopping at the first that started before now (a slot's events run back to back)
        for (let k = slot.length - 1; k >= 0 && slot[k].start > now; k--) {
            if (slot[k].start <= until) found.push(slot[k])
        }
    }
    return found.map(withType).sort((a, b) => a.start - b.start)
}

// How long until an event ends (its end, in ms): "1d 4h left", "6h 12m left", "8m left"
export function formatEventTimeLeft(end, now = Date.now()) {
    const minutes = Math.max(1, Math.ceil((end - now) / 60000))
    const d = Math.floor(minutes / 1440), h = Math.floor((minutes % 1440) / 60), m = minutes % 60
    if (d > 0) return `${d}d ${h}h left`
    if (h > 0) return `${h}h ${m}m left`
    return `${m}m left`
}

// For tests: start the schedule over (it comes out the same)
export function resetGlobalEventsCache() {
    slots.forEach(s => { s.length = 0 })
    current = null
}
