// Global Events (utils/globalEvents.js): the schedule every player shares. Worked out from the time alone, so these
// check it from fixed moments rather than the real clock, and the answers never change from one run to the next.
import { beforeEach, describe, expect, it } from 'vitest'
import {
    GLOBAL_EVENT_COUNT, MIN_DURATION_MS, MAX_DURATION_MS,
    ensureGlobalEvents, currentGlobalEvents, globalEventAt, globalEventCountAt, formatEventTimeLeft, resetGlobalEventsCache,
} from './globalEvents.js'
import { GLOBAL_EVENT_TYPES, GLOBAL_EVENT_BY_ID, GLOBAL_EVENT_ERAS, maxAtOnce, formatEventEffect } from '../data/globalEvents.js'
import { CITY_POOLS } from '../data/globalEventCities.js'

const HOUR = 3600000
const DAY = 24 * HOUR
// A fixed moment a few months after the events began (1 December 2026)
const T0 = Date.UTC(2027, 2, 1, 9, 30)

beforeEach(() => resetGlobalEventsCache())

describe('the events on at any moment', () => {
    it('before 20 December 2026: always ten, each in a different city, none of them twice', () => {
        const until = GLOBAL_EVENT_ERAS[1].from
        const state = ensureGlobalEvents(until)
        // (from 3 December: in the first day and a half, before every slot's first event had begun, a kind could show twice)
        for (let t = Date.UTC(2026, 11, 3); t < until; t += HOUR) {
            const events = currentGlobalEvents(state, t)
            expect(events).toHaveLength(10)
            expect(new Set(events.map(e => e.city)).size).toBe(10)
            expect(new Set(events.map(e => e.type)).size).toBe(10)
        }
    })

    it('from a day after 20 December: always 25, each in a different city, a boost at most twice (a Papal Visit once), a cut any number of times', () => {
        const state = ensureGlobalEvents(T0 + 365 * DAY)
        let repeatedCut = false
        for (let t = T0; t < T0 + 365 * DAY; t += HOUR) {
            const events = currentGlobalEvents(state, t)
            expect(events).toHaveLength(GLOBAL_EVENT_COUNT)
            expect(new Set(events.map(e => e.city)).size).toBe(GLOBAL_EVENT_COUNT)
            const onNow = {}
            events.forEach(e => { onNow[e.type] = (onNow[e.type] || 0) + 1 })
            for (const [id, n] of Object.entries(onNow)) {
                expect(n).toBeLessThanOrEqual(maxAtOnce(GLOBAL_EVENT_BY_ID[id]))
                if (n > 1 && GLOBAL_EVENT_BY_ID[id].multiplier < 1) repeatedCut = true
            }
        }
        expect(GLOBAL_EVENT_COUNT).toBe(25)
        expect(repeatedCut).toBe(true)
    })

    it('the extra fifteen arrive through the first day after 20 December', () => {
        const from = GLOBAL_EVENT_ERAS[1].from
        expect(globalEventCountAt(from - HOUR)).toBe(10)
        expect(globalEventCountAt(from + 12 * HOUR)).toBeGreaterThan(10)
        expect(globalEventCountAt(from + DAY)).toBe(25)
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
    it('is about half boosts and half cuts (each a coin flip), sometimes very lucky or unlucky, across many cities', () => {
        const state = ensureGlobalEvents(T0 + 365 * DAY)
        const seen = new Map()
        let fewest = 25, most = 0
        for (let t = T0; t < T0 + 365 * DAY; t += 12 * HOUR) {
            const events = currentGlobalEvents(state, t)
            const boostsNow = events.filter(e => e.multiplier >= 1).length
            fewest = Math.min(fewest, boostsNow); most = Math.max(most, boostsNow)
            for (const e of events) seen.set(`${e.city}@${e.start}`, e)
        }
        const events = [...seen.values()]
        const boosts = events.filter(e => e.multiplier >= 1).length / events.length
        expect(Math.abs(boosts - 0.5)).toBeLessThan(0.04)
        expect(fewest).toBeLessThan(9)
        expect(most).toBeGreaterThan(16)
        expect(new Set(events.map(e => e.city)).size).toBeGreaterThan(300)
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
