import { describe, it, expect } from 'vitest'
import { delayRefusalRepCost, BASE_DELAY_REP_COST, DELAY_REP_COST_CAP } from './delayCosts.js'
import { EVENTS } from '../data/events.js'

describe('delay refusal cost', () => {
    it('starts at the old flat 20 when delays begin, and climbs with rank', () => {
        expect(delayRefusalRepCost(8)).toBe(BASE_DELAY_REP_COST)
        expect(delayRefusalRepCost(1)).toBe(BASE_DELAY_REP_COST)
        expect(delayRefusalRepCost(20)).toBe(40)
        expect(delayRefusalRepCost(42)).toBe(70)
        expect(delayRefusalRepCost(100)).toBe(DELAY_REP_COST_CAP)
        expect(delayRefusalRepCost(400)).toBe(DELAY_REP_COST_CAP)
    })
    it('is always a whole multiple of 5 and never falls as rank rises', () => {
        let last = 0
        for (let r = 1; r <= 200; r++) {
            const c = delayRefusalRepCost(r)
            expect(c % 5).toBe(0)
            expect(c).toBeGreaterThanOrEqual(last)
            last = c
        }
    })
})

describe('timed events', () => {
    const avg = e => { let s = 0; for (let i = 0; i < 2000; i++) s += e.duration(); return s / 2000 }
    it('a passive boost is worth more than it was (6x for 30s-3min), still under an instant 5% payout', () => {
        for (const e of EVENTS.filter(e => e.effectType === 'passiveBoost')) {
            const dayShare = (e.effect.multiplier - 1) * avg(e) / 86400
            expect(dayShare).toBeGreaterThan(5 * 105 / 86400)
            expect(dayShare).toBeLessThan(0.05)
        }
    })
    it('a passive cut bites about three times as hard as it did (-50% for 30s-3min)', () => {
        for (const e of EVENTS.filter(e => e.effectType === 'passivePenalty')) {
            expect((1 - e.effect.multiplier) * avg(e)).toBeGreaterThan(2.5 * 0.5 * 105)
        }
    })
})
