import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { normaliseSearch, searchMatches, SETTINGS_KEYWORDS } from './settingsSearch.js'

// A row's searchable text, as rowSearchText builds it from the page
const row = (title, desc = '') => normaliseSearch(`${title} ${desc} ${SETTINGS_KEYWORDS[title] || ''}`)
const finds = (query, title, desc) => searchMatches(row(title, desc), query)

describe('Settings search', () => {
    it('finds Colour-Blind Friendly however it is typed', () => {
        for (const q of ['color blind', 'colour blind', 'colorblind', 'Colour-Blind', 'COLOR', 'blind', 'deuteranopia'])
            expect(finds(q, 'Colour-Blind Friendly'), q).toBe(true)
    })

    it('finds rows by the words people use instead of their names', () => {
        expect(finds('font size', 'Text Size')).toBe(true)
        expect(finds('volume', 'Sounds')).toBe(true)
        expect(finds('mute', 'Sounds')).toBe(true)
        expect(finds('keybinds', 'Keyboard Shortcuts')).toBe(true)
        expect(finds('full screen', 'Fullscreen')).toBe(true)
        expect(finds('fps', 'Globe Texture Quality')).toBe(true)
        expect(finds('kilometers', 'Distance')).toBe(true)
        expect(finds('12 hour', 'Time')).toBe(true)
        expect(finds('animations', 'Reduce Motion')).toBe(true)
        expect(finds('backup', 'Export Save')).toBe(true)
        expect(finds('start over', 'Delete Save')).toBe(true)
        expect(finds('popups', 'Email Pop-Ups')).toBe(true)
    })

    it('takes the words in any order, and finds a word from its first letters', () => {
        expect(finds('size text', 'Text Size')).toBe(true)
        expect(finds('notif', 'Browser Notifications')).toBe(true)
        expect(finds('split flap', 'Split-Flap Animation')).toBe(true)
    })

    it('does not find every row for "on" or a stray letter inside a word', () => {
        expect(finds('on', 'Text Size')).toBe(false)
        expect(finds('on', 'Distance')).toBe(false)
        expect(finds('ize', 'Text Size')).toBe(false)
    })

    it('finds nothing for words that are not there', () => {
        expect(finds('colour blind', 'Text Size')).toBe(false)
        expect(finds('volume', 'Distance')).toBe(false)
    })

    it('every keyword entry belongs to a row title on the Settings page', () => {
        // A renamed row would quietly lose its extra words
        const page = readFileSync(new URL('../pages/SettingsPage.jsx', import.meta.url), 'utf8')
        for (const k of Object.keys(SETTINGS_KEYWORDS)) expect(page.includes(`settings-label-title">${k}<`) || page.includes(`'${k}'`), k).toBe(true)
    })
})
