// The ambient soundtrack and the Shop's previews: a preview fades the music out and stops it, and the next track only
// comes after a fresh gap. Runs the player on a fake clock with a stand-in for the browser's Audio.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MIN = 60 * 1000
let played

class FakeAudio {
    constructor(src) { this.src = src; this.volume = 1; this.paused = true; this.listeners = {}; played.push(this) }
    play() { this.paused = false; return Promise.resolve() }
    pause() { this.paused = true }
    addEventListener(name, fn) { this.listeners[name] = fn }
}

let ambient
beforeEach(async () => {
    played = []
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
    vi.stubGlobal('Audio', FakeAudio)
    vi.resetModules()
    ambient = await import('./ambient.js')
    ambient.startAmbient(() => 1)
})
afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

const playing = () => played.filter(a => !a.paused)

describe('the ambient music and Shop previews', () => {
    it('fades a playing track out over a second and stops it', () => {
        vi.advanceTimersByTime(5 * MIN + 200)               // the first gap: a track starts
        expect(playing()).toHaveLength(1)
        const track = playing()[0]
        const before = track.volume
        ambient.fadeOutAmbient()
        vi.advanceTimersByTime(500)
        expect(track.volume).toBeGreaterThan(0)
        expect(track.volume).toBeLessThan(before)            // fading, not cut off
        vi.advanceTimersByTime(600)
        expect(track.paused).toBe(true)
        expect(playing()).toHaveLength(0)
    })

    it('eases out over two seconds when the Shop opens, rather than cutting off', () => {
        vi.advanceTimersByTime(5 * MIN + 200)
        const track = playing()[0]
        const before = track.volume
        ambient.setAmbientShopOpen(true)
        const levels = []
        for (let i = 0; i < 19; i++) { vi.advanceTimersByTime(100); levels.push(track.volume / before) }
        expect(track.paused).toBe(false)                     // still going after 1.9 seconds...
        expect(levels[4]).toBeGreaterThan(0.5)               //   at half a second, most of the way up still
        expect(levels[9]).toBeGreaterThan(0.15)              //   and audible at one second
        expect(levels.every((v, i) => i === 0 || v <= levels[i - 1])).toBe(true)   // only ever going down
        vi.advanceTimersByTime(300)
        expect(track.paused).toBe(true)                      // ...and stopped once it has faded away
    })

    it('waits a fresh gap before the next track, which is a different one', () => {
        vi.advanceTimersByTime(5 * MIN + 200)
        const first = playing()[0]
        ambient.fadeOutAmbient()
        vi.advanceTimersByTime(3.9 * MIN)                    // under the shortest gap: still quiet
        expect(playing()).toHaveLength(0)
        vi.advanceTimersByTime(2.2 * MIN)                    // past the longest: the next track
        expect(playing()).toHaveLength(1)
        expect(playing()[0].src).not.toBe(first.src)
    })

    it('pushes the next track back when a preview plays during the quiet gap', () => {
        vi.advanceTimersByTime(4.9 * MIN)                    // just before the first track was due
        ambient.fadeOutAmbient()
        vi.advanceTimersByTime(3.9 * MIN)
        expect(playing()).toHaveLength(0)
    })
})

describe('a fade cut short', () => {
    it("doesn't carry over to the next track when the sound is muted part-way through the Shop's fade", () => {
        let volume = 1
        ambient.startAmbient(() => volume)
        vi.advanceTimersByTime(5 * MIN + 200)
        ambient.setAmbientShopOpen(true)
        vi.advanceTimersByTime(500)                          // fading...
        volume = 0                                           // ...and the sound is switched off
        vi.advanceTimersByTime(500)
        expect(playing()).toHaveLength(0)
        ambient.setAmbientShopOpen(false)
        volume = 1
        vi.advanceTimersByTime(6.5 * MIN)                    // the next track, after its gap
        const next = playing()
        expect(next).toHaveLength(1)
        vi.advanceTimersByTime(5000)
        expect(next[0].paused).toBe(false)                   // still playing, not faded out at once
    })
})

describe('the ambient music in a hidden tab with Sounds in Background off', () => {
    it('pauses the track where it is and fades it back in on return, instead of dropping it', () => {
        let hidden = false
        vi.stubGlobal('document', { get hidden() { return hidden } })
        ambient.startAmbient(() => (hidden ? 0 : 1))   // sound.js's check: nothing allowed while hidden
        vi.advanceTimersByTime(5 * MIN + 200)
        const track = playing()[0]
        const full = track.volume
        hidden = true
        vi.advanceTimersByTime(10 * MIN)                     // away for a while
        expect(track.paused).toBe(true)
        expect(played).toHaveLength(1)                       // no new track started meanwhile
        hidden = false
        vi.advanceTimersByTime(300)
        expect(track.paused).toBe(false)                     // the same track carries on
        expect(track.volume).toBeLessThan(full)              //   easing back in
        vi.advanceTimersByTime(3000)
        expect(track.volume).toBeCloseTo(full)
    })
})
