import { describe, expect, it } from 'vitest'
import { toastShowMs } from './toastTiming.js'

describe('how long a toast stays up', () => {
    it('keeps a short achievement at 4.5 seconds', () => {
        expect(toastShowMs({ title: 'Globetrotter', subtitle: 'Connect 10 cities' })).toBe(4500)
    })
    it('gives a long global event campaign longer to read', () => {
        const ms = toastShowMs({
            title: 'People travelling to the Grand Prix in Monaco are flocking to your loops!',
            subtitle: '+10 Reputation · ×2 income from Monaco for the next 1d 20h',
        })
        expect(ms).toBeGreaterThan(8000)
        expect(ms).toBeLessThanOrEqual(10000)
    })
    it('never stays more than 10 seconds', () => {
        expect(toastShowMs({ title: 'x'.repeat(1000) })).toBe(10000)
    })
})
