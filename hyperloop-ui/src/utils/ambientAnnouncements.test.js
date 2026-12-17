import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

// The soundtrack under a station announcement: it fades away completely and pauses while the voice is on, then fades
// back in from where it was (utils/ambient.js, setAmbientAnnouncing)
class FakeAudio {
    constructor(src) { this.src = src; this.volume = 1; this.paused = true; this.currentTime = 0; this.listeners = {} }
    play() { this.paused = false; FakeAudio.last = this; return Promise.resolve() }
    pause() { this.paused = true }
    addEventListener(type, fn) { this.listeners[type] = fn }
}

describe('the music and station announcements', () => {
    let ambient
    beforeAll(async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'setTimeout', 'performance', 'Date'] })
        globalThis.Audio = FakeAudio
        ambient = await import('./ambient.js')
        ambient.startAmbient(() => 1)
        vi.advanceTimersByTime(6 * 60 * 1000)   // past the first gap: a track is playing
    })
    afterAll(() => { vi.useRealTimers(); delete globalThis.Audio })

    it('fades away and pauses for the announcement, then fades back in and carries on', () => {
        const track = FakeAudio.last
        expect(track && !track.paused).toBe(true)
        const full = track.volume
        expect(full).toBeGreaterThan(0)

        ambient.setAmbientAnnouncing(true)
        vi.advanceTimersByTime(600)
        expect(track.volume).toBeLessThan(full)      // fading
        vi.advanceTimersByTime(1000)
        expect(track.paused).toBe(true)              // gone completely, and paused rather than dropped
        vi.advanceTimersByTime(15000)
        expect(track.paused).toBe(true)              // still quiet while the voice is on

        ambient.setAmbientAnnouncing(false)
        vi.advanceTimersByTime(200)
        expect(track.paused).toBe(false)             // the same track carries on...
        expect(FakeAudio.last).toBe(track)
        expect(track.volume).toBeLessThan(full)      // ...fading back in
        vi.advanceTimersByTime(4000)
        expect(track.volume).toBeCloseTo(full, 2)
    })
})
