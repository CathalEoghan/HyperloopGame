import { describe, it, expect, beforeEach } from 'vitest'
import { saveSlot, removeSlot, readTimetable } from './timetable.js'
import { departuresKey, readSchedule } from './loops.js'
import { getDeparturePool } from './loopCodes.js'
import { allCities } from 'CityManager/CityRegistry.js'

// Moving a loop to a time that's already gone today: the new time starts tomorrow, and today's loop, still to leave,
// keeps its old time. It used to be taken off today's board as well, so the city had no loop at all that day.
const cities = allCities.slice(0, 3)   // a home and two connected cities
const at = (h, m) => new Date(2026, 11, 17, h, m).getTime()
const todays = (ms) => readSchedule(departuresKey(ms)).filter(e => e.name === cities[1].name).map(e => e.time)

describe('Moving a loop', () => {
    beforeEach(() => localStorage.clear())

    it("keeps today's loop when the new time has already gone", () => {
        const [number] = getDeparturePool(cities)
        expect(saveSlot({ name: cities[1].name, minuteOfDay: 18 * 60, gate: 1, loopNumber: number }, cities, at(12, 0)).today).toBe(true)
        expect(todays(at(12, 0))).toEqual(['18:00'])
        const moved = saveSlot({ name: cities[1].name, minuteOfDay: 9 * 60, gate: 1, loopNumber: number }, cities, at(12, 5))
        expect(moved).toEqual({ ok: true, today: false })
        expect(todays(at(12, 5))).toEqual(['18:00'])
        expect(readTimetable().find(e => e.name === cities[1].name).minuteOfDay).toBe(9 * 60)
    })

    it("moves today's loop when the new time is still to come", () => {
        const [number] = getDeparturePool(cities)
        saveSlot({ name: cities[1].name, minuteOfDay: 18 * 60, gate: 1, loopNumber: number }, cities, at(12, 0))
        expect(saveSlot({ name: cities[1].name, minuteOfDay: 20 * 60, gate: 1, loopNumber: number }, cities, at(12, 5)).today).toBe(true)
        expect(todays(at(12, 5))).toEqual(['20:00'])
    })

    it("still takes today's loop off when it's removed", () => {
        const [number] = getDeparturePool(cities)
        saveSlot({ name: cities[1].name, minuteOfDay: 18 * 60, gate: 1, loopNumber: number }, cities, at(12, 0))
        removeSlot(cities[1].name, cities, at(12, 5))
        expect(todays(at(12, 5))).toEqual([])
    })
})
