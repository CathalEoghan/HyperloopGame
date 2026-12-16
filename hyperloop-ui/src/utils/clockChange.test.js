// Turning the computer's clock back and forward while playing (utils/time.js)
import { describe, expect, it } from 'vitest'
import { gapAfterClockChange, markLastSeen } from './time.js'

const H = 3600 * 1000
describe('gapAfterClockChange', () => {
    it('counts ordinary ticks and long gaps as they are', () => {
        expect(gapAfterClockChange(0, 1000)).toEqual({ gap: 1, owed: 0 })
        expect(gapAfterClockChange(0, 3 * H)).toEqual({ gap: 10800, owed: 0 })
    })
    it('pays nothing for the clock going back, then forward again', () => {
        const back = gapAfterClockChange(10 * H, 7 * H)
        expect(back).toEqual({ gap: 0, owed: 10800 })
        // Playing on with the clock behind earns as normal
        expect(gapAfterClockChange(7 * H, 7 * H + 1000, back.owed)).toEqual({ gap: 1, owed: 10800 })
        // Forward to the real time again: the 3 hours aren't offline time
        expect(gapAfterClockChange(7 * H + 1000, 10 * H + 1000, back.owed)).toEqual({ gap: 0, owed: 0 })
    })
    it('pays real time away beyond what is owed', () => {
        expect(gapAfterClockChange(0, 5 * H, 2 * 3600)).toEqual({ gap: 3 * 3600, owed: 0 })
    })
    it('ignores a time that is not a number', () => {
        expect(gapAfterClockChange(NaN, 1000, 5)).toEqual({ gap: 0, owed: 5 })
    })
})

describe('markLastSeen', () => {
    it('does not move back when the clock is turned back a little', () => {
        localStorage.setItem('hb', String(10 * H))
        markLastSeen('hb', 7 * H)
        expect(localStorage.getItem('hb')).toBe(String(10 * H))
        markLastSeen('hb', 11 * H)
        expect(localStorage.getItem('hb')).toBe(String(11 * H))
    })
    it('lets go of a time more than a day ahead (a wrong clock put right)', () => {
        localStorage.setItem('hb', String(400 * 24 * H))
        markLastSeen('hb', 10 * H)
        expect(localStorage.getItem('hb')).toBe(String(10 * H))
    })
})
