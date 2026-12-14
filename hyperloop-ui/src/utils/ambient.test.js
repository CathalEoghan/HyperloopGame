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
    it('fades a playing track out over half a second and stops it', () => {
        vi.advanceTimersByTime(5 * MIN + 200)               // the first gap: a track starts
        expect(playing()).toHaveLength(1)
        const track = playing()[0]
        const before = track.volume
        ambient.fadeOutAmbient()
        vi.advanceTimersByTime(250)
        expect(track.volume).toBeGreaterThan(0)
        expect(track.volume).toBeLessThan(before)            // fading, not cut off
        vi.advanceTimersByTime(400)
        expect(track.paused).toBe(true)
        expect(playing()).toHaveLength(0)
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
