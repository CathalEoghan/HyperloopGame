import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleFullscreenKey } from './display.js'

const key = (over = {}) => ({ key: 'F11', ctrlKey: false, altKey: false, metaKey: false, repeat: false, preventDefault: vi.fn(), ...over })

describe('F11 fullscreen key', () => {
    let element, enabled
    beforeEach(() => {
        element = null
        enabled = true
        const root = {}
        root.requestFullscreen = vi.fn(async () => { element = root })
        // Unit tests run in Node: a stand-in for the bits of document the fullscreen code uses
        globalThis.document = {
            documentElement: root,
            get fullscreenEnabled() { return enabled },
            get fullscreenElement() { return element },
            exitFullscreen: vi.fn(async () => { element = null }),
        }
    })

    it('enters fullscreen and keeps the browser from doing its own', () => {
        const e = key()
        expect(handleFullscreenKey(e)).toBe(true)
        expect(e.preventDefault).toHaveBeenCalled()
        expect(document.documentElement.requestFullscreen).toHaveBeenCalled()
    })

    it('leaves fullscreen when already in it', () => {
        element = document.documentElement
        handleFullscreenKey(key())
        expect(document.exitFullscreen).toHaveBeenCalled()
    })

    it('ignores other keys, held modifiers and auto-repeat', () => {
        for (const e of [key({ key: 'F10' }), key({ ctrlKey: true }), key({ altKey: true }), key({ metaKey: true }), key({ repeat: true })]) {
            expect(handleFullscreenKey(e)).toBe(false)
            expect(e.preventDefault).not.toHaveBeenCalled()
        }
        expect(document.documentElement.requestFullscreen).not.toHaveBeenCalled()
    })

    it('leaves F11 to the browser where fullscreen is not available', () => {
        enabled = false
        const e = key()
        expect(handleFullscreenKey(e)).toBe(false)
        expect(e.preventDefault).not.toHaveBeenCalled()
    })
})
