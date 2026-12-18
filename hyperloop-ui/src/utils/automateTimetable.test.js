import { describe, it, expect, beforeEach } from 'vitest'
import { automateTimetable, readTimetable } from './timetable.js'
import { allCities } from 'CityManager/CityRegistry.js'

// Automate Schedule spreads loops over the day. It used to give every city a time "later today" first, so late in the
// evening every loop landed in the last few minutes: 30 cities automated at 23:40 all left at 23:55, every day.
const cities = allCities.slice(0, 31)   // a home and 30 connected cities
const at = (h, m) => new Date(2026, 11, 17, h, m).getTime()
const counts = (slots) => slots.reduce((map, s) => map.set(s.minuteOfDay, (map.get(s.minuteOfDay) || 0) + 1), new Map())

describe('Automate Schedule', () => {
    beforeEach(() => localStorage.clear())

    it('spreads the loops out late in the evening instead of sending them all at 23:55', () => {
        const { added, skipped } = automateTimetable(cities, at(23, 40))
        expect(skipped).toBe(0)
        expect(added.length).toBe(30)
        const busiest = Math.max(...counts(added).values())
        expect(busiest).toBe(1)                       // no two loops at the same minute
        expect(added.filter(s => s.minuteOfDay >= 23 * 60 + 50).length).toBeLessThan(3)
    })

    it('still sends loops today when most of the day is left, spread across it', () => {
        const { added } = automateTimetable(cities, at(8, 0))
        expect(added.every(s => s.minuteOfDay >= 8 * 60 + 15)).toBe(true)
        expect(Math.max(...counts(added).values())).toBe(1)
        const hours = new Set(added.map(s => Math.floor(s.minuteOfDay / 60)))
        expect(hours.size).toBeGreaterThan(10)
    })

    it('keeps cities already on the timetable where they are', () => {
        automateTimetable(cities.slice(0, 11), at(12, 0))
        const before = readTimetable().map(s => `${s.name}@${s.minuteOfDay}`)
        automateTimetable(cities, at(12, 30))
        const after = readTimetable().map(s => `${s.name}@${s.minuteOfDay}`)
        before.forEach(entry => expect(after).toContain(entry))
        expect(after.length).toBe(30)
    })
})
