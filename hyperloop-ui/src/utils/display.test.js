import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { handleFullscreenKey, isFullscreen, isBrowserFullscreen } from './display.js'

const key = (over = {}) => ({ key: 'F11', ctrlKey: false, altKey: false, metaKey: false, repeat: false, preventDefault: vi.fn(), ...over })

// Unit tests run in Node: stand-ins for the bits of document, window and navigator the fullscreen code uses
describe('F11 and fullscreen', () => {
    let element, enabled, browserFs, activation
    beforeEach(() => {
        element = null; enabled = true; browserFs = false; activation = { isActive: true }
        const root = {}
        root.requestFullscreen = vi.fn(async () => { element = root })
        globalThis.document = {
            documentElement: root,
            get fullscreenEnabled() { return enabled },
            get fullscreenElement() { return element },
            exitFullscreen: vi.fn(async () => { element = null }),
        }
        globalThis.window = { matchMedia: () => ({ get matches() { return browserFs } }) }
        vi.stubGlobal('navigator', { get userActivation() { return activation } })
    })
    afterEach(() => { delete globalThis.window; vi.unstubAllGlobals() })

    it('enters the game fullscreen when the key press counts as a gesture, keeping the browser out of it', () => {
        const e = key()
        expect(handleFullscreenKey(e)).toBe(true)
        expect(e.preventDefault).toHaveBeenCalled()
        expect(document.documentElement.requestFullscreen).toHaveBeenCalled()
    })

    it("leaves F11 to the browser when the press doesn't count (Chrome), instead of blocking it for nothing", () => {
        activation = { isActive: false }
        const e = key()
        expect(handleFullscreenKey(e)).toBe(false)
        expect(e.preventDefault).not.toHaveBeenCalled()
        expect(document.documentElement.requestFullscreen).not.toHaveBeenCalled()
    })

    it('leaves F11 to the browser where there is no way to tell', () => {
        activation = undefined
        expect(handleFullscreenKey(key())).toBe(false)
    })

    it('leaves the game fullscreen whether or not the press counts', () => {
        element = document.documentElement
        activation = { isActive: false }
        expect(handleFullscreenKey(key())).toBe(true)
        expect(document.exitFullscreen).toHaveBeenCalled()
    })

    it("counts the browser's own full screen as on, and leaves its F11 alone", () => {
        browserFs = true
        expect(isFullscreen()).toBe(true)
        expect(isBrowserFullscreen()).toBe(true)
        const e = key()
        expect(handleFullscreenKey(e)).toBe(false)
        expect(e.preventDefault).not.toHaveBeenCalled()
    })

    it('ignores other keys, held modifiers and auto-repeat', () => {
        for (const e of [key({ key: 'F10' }), key({ ctrlKey: true }), key({ altKey: true }), key({ metaKey: true }), key({ repeat: true })]) {
            expect(handleFullscreenKey(e)).toBe(false)
            expect(e.preventDefault).not.toHaveBeenCalled()
        }
    })

    it('leaves F11 to the browser where fullscreen is not available', () => {
        enabled = false
        expect(handleFullscreenKey(key())).toBe(false)
    })
})
