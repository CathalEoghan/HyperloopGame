import { describe, it, expect } from 'vitest'
import { pickDelayMinutes, ARRIVAL_DELAY_MAX_MINUTES } from './loops.js'

// Evenly spread stand-ins for Math.random
const draws = (n) => Array.from({ length: n }, (_, i) => (i + 0.5) / n)
const lengths = (minuteOfDay, longest) => draws(400).map(r => pickDelayMinutes(minuteOfDay, longest, () => r))

describe('how long a delay is', () => {
    it('is 10 minutes to 4 hours, on the 5 minutes, for a departure with the day ahead of it', () => {
        const all = lengths(12 * 60, 240)
        expect(Math.min(...all)).toBe(10)
        expect(Math.max(...all)).toBe(240)
        expect(all.every(d => d % 5 === 0)).toBe(true)
    })

    it('keeps an arrival to an hour', () => {
        const all = lengths(9 * 60, ARRIVAL_DELAY_MAX_MINUTES)
        expect(Math.max(...all)).toBe(ARRIVAL_DELAY_MAX_MINUTES)
    })

    // A 22:30 loop has 85 minutes before 23:55. Picking from 10-240 and capping sent about two delays in three to 23:55
    it('late in the evening, spreads over the room left rather than piling up at 23:55', () => {
        const start = 22 * 60 + 30
        const all = lengths(start, 240)
        expect(Math.max(...all)).toBe(85)
        expect(all.every(d => start + d <= 23 * 60 + 55 && d >= 10)).toBe(true)
        const atCutoff = all.filter(d => start + d === 23 * 60 + 55).length / all.length
        expect(atCutoff).toBeLessThan(0.1)
    })

    it('is 10 minutes when that is all the room there is', () => {
        expect(lengths(23 * 60 + 45, 240).every(d => d === 10)).toBe(true)
    })
})
