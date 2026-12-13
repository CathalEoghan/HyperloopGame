// Global Events (utils/globalEvents.js): the schedule every player shares. Worked out from the time alone, so these
// check it from fixed moments rather than the real clock, and the answers never change from one run to the next.
import { beforeEach, describe, expect, it } from 'vitest'
import {
    GLOBAL_EVENT_COUNT, MIN_DURATION_MS, MAX_DURATION_MS,
    ensureGlobalEvents, currentGlobalEvents, globalEventAt, formatEventTimeLeft, resetGlobalEventsCache,
} from './globalEvents.js'
import { GLOBAL_EVENT_TYPES, GLOBAL_EVENT_BY_ID, GLOBAL_EVENT_ERAS, formatEventEffect } from '../data/globalEvents.js'
import { CITY_POOLS } from '../data/globalEventCities.js'

const HOUR = 3600000
const DAY = 24 * HOUR
// A fixed moment a few months after the events began (1 December 2026)
const T0 = Date.UTC(2027, 2, 1, 9, 30)

beforeEach(() => resetGlobalEventsCache())

describe('the events on at any moment', () => {
    it('are always ten, each in a different city, none of them twice', () => {
        const state = ensureGlobalEvents(T0 + 365 * DAY)
        for (let t = T0; t < T0 + 365 * DAY; t += HOUR) {
            const events = currentGlobalEvents(state, t)
            expect(events).toHaveLength(GLOBAL_EVENT_COUNT)
            expect(new Set(events.map(e => e.city)).size).toBe(GLOBAL_EVENT_COUNT)
            // never two of the same kind at once (no two Papal Visits)
            expect(new Set(events.map(e => e.type)).size).toBe(GLOBAL_EVENT_COUNT)
        }
    })

    it('last 24 to 48 hours, and are all on at that moment', () => {
        const state = ensureGlobalEvents(T0)
        for (const e of currentGlobalEvents(state, T0)) {
            expect(e.end - e.start).toBeGreaterThanOrEqual(MIN_DURATION_MS)
            expect(e.end - e.start).toBeLessThanOrEqual(MAX_DURATION_MS)
            expect(e.start).toBeLessThanOrEqual(T0)
            expect(e.end).toBeGreaterThan(T0)
        }
    })

    it('come from the city list and the list of event kinds, with the kind\'s own name and effect', () => {
        const cities = new Set(CITY_POOLS.flatMap(p => p.cities))
        for (const e of currentGlobalEvents(ensureGlobalEvents(T0), T0)) {
            expect(cities.has(e.city)).toBe(true)
            expect(GLOBAL_EVENT_BY_ID[e.type]).toBeDefined()
            expect(e.name).toBe(GLOBAL_EVENT_BY_ID[e.type].name)
            expect(e.multiplier).toBe(GLOBAL_EVENT_BY_ID[e.type].multiplier)
        }
    })

    it('are listed soonest-ending first', () => {
        const ends = currentGlobalEvents(ensureGlobalEvents(T0), T0).map(e => e.end)
        expect(ends).toEqual([...ends].sort((a, b) => a - b))
    })
})

describe('shared by every player', () => {
    it('come out the same however the schedule was first worked out', () => {
        const first = JSON.stringify(currentGlobalEvents(ensureGlobalEvents(T0), T0))
        // A different player whose game first looked a year ahead, then at an earlier moment, then at T0
        resetGlobalEventsCache()
        ensureGlobalEvents(T0 + 365 * DAY)
        currentGlobalEvents(ensureGlobalEvents(T0 - 30 * DAY), T0 - 30 * DAY)
        expect(JSON.stringify(currentGlobalEvents(ensureGlobalEvents(T0), T0))).toBe(first)
    })

    it('do not change when the computer\'s clock is moved and moved back', () => {
        const state = ensureGlobalEvents(T0 + 100 * DAY)
        const before = JSON.stringify(currentGlobalEvents(state, T0))
        currentGlobalEvents(state, T0 + 100 * DAY)
        expect(JSON.stringify(currentGlobalEvents(state, T0))).toBe(before)
    })
})

describe('looking up one city', () => {
    it('finds the event on in a city, and nothing in a city without one', () => {
        const state = ensureGlobalEvents(T0)
        const [e] = currentGlobalEvents(state, T0)
        expect(globalEventAt(state, e.city, T0)).toMatchObject({ city: e.city, type: e.type })
        expect(globalEventAt(state, e.city, e.end)).not.toMatchObject({ start: e.start })   // over at its end
        expect(globalEventAt(state, 'Nowhere', T0)).toBeNull()
    })

    it('knows what was on days ago, for pricing the time the game was closed', () => {
        const state = ensureGlobalEvents(T0)
        const past = T0 - 5 * DAY
        for (const e of currentGlobalEvents(state, past)) expect(globalEventAt(state, e.city, past)?.type).toBe(e.type)
    })

    it('has nothing before the events began', () => {
        expect(globalEventAt(ensureGlobalEvents(T0), 'London', Date.UTC(2026, 0, 1))).toBeNull()
    })
})

describe('over a year', () => {
    it('mixes boosts and cuts about as often as the list of kinds does, across many cities', () => {
        const state = ensureGlobalEvents(T0 + 365 * DAY)
        const seen = new Map()
        for (let t = T0; t < T0 + 365 * DAY; t += 12 * HOUR) {
            for (const e of currentGlobalEvents(state, t)) seen.set(`${e.city}@${e.start}`, e)
        }
        const events = [...seen.values()]
        const boosts = events.filter(e => e.multiplier >= 1).length / events.length
        const boostKinds = GLOBAL_EVENT_TYPES.filter(t => t.multiplier >= 1).length / GLOBAL_EVENT_TYPES.length
        expect(Math.abs(boosts - boostKinds)).toBeLessThan(0.08)
        expect(new Set(events.map(e => e.city)).size).toBeGreaterThan(200)
    })
})

describe('kinds added later', () => {
    it('only turn up in events starting after their date, so no event on (or over) when they arrive changes', () => {
        for (let i = 1; i < GLOBAL_EVENT_ERAS.length; i++) {
            const { from } = GLOBAL_EVENT_ERAS[i]
            const before = new Set(GLOBAL_EVENT_TYPES.slice(0, GLOBAL_EVENT_ERAS[i - 1].count).map(t => t.id))
            const state = ensureGlobalEvents(from + 60 * DAY)
            const seen = new Set()
            for (let t = from - 30 * DAY; t < from + 60 * DAY; t += 6 * HOUR) {
                for (const e of currentGlobalEvents(state, t)) {
                    if (e.start < from) expect(before.has(e.type)).toBe(true)
                    else seen.add(e.type)
                }
            }
            // and after it, every kind of the longer list shows up within two months
            expect(seen.size).toBe(GLOBAL_EVENT_ERAS[i].count)
        }
    })

    it('every kind has a different id, and the eras cover the whole list', () => {
        expect(new Set(GLOBAL_EVENT_TYPES.map(t => t.id)).size).toBe(GLOBAL_EVENT_TYPES.length)
        expect(GLOBAL_EVENT_ERAS.at(-1).count).toBe(GLOBAL_EVENT_TYPES.length)
    })
})

describe('wording', () => {
    it('writes the effect as ×N for a boost and -N% for a cut', () => {
        expect(formatEventEffect(3)).toBe('×3')
        expect(formatEventEffect(1.5)).toBe('×1.5')
        expect(formatEventEffect(0.75)).toBe('-25%')
        expect(formatEventEffect(0.5)).toBe('-50%')
    })

    it('writes the time left in days and hours, then hours and minutes', () => {
        expect(formatEventTimeLeft(T0 + DAY + 4 * HOUR, T0)).toBe('1d 4h left')
        expect(formatEventTimeLeft(T0 + 3 * HOUR + 20 * 60000, T0)).toBe('3h 20m left')
        expect(formatEventTimeLeft(T0 + 30 * 1000, T0)).toBe('1m left')
    })
})
