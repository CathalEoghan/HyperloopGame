import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { generateHyperLinkPost } from './hyperLinkEngine.js'
import { POSTS } from '../data/hyperLinkData.js'
import { GLOBAL_EVENT_BY_ID } from '../data/globalEvents.js'

// Global Event posts: each kind of event has its own list (globalEvent_<id>), shown only while that event is on in a city
// earning for the terminal (App.jsx passes those as activeGlobalEvents), with {city} and {cityTag} filled from that city
const KIND = 'zzTestEvent', POOL = `globalEvent_${KIND}`
const posts = (state, n = 1500) => {
    const out = []
    for (let i = 0; i < n; i++) {
        const p = generateHyperLinkPost({ terminalName: 'Grand Central', homeCity: { name: 'London' }, usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: [], schedule: [], arrivals: [], rankSet: 5, reputation: 100, ...state })
        if (p?.usedPostId?.startsWith(POOL + '_')) out.push(p)
    }
    return out
}
const on = [{ type: KIND, city: 'Rio de Janeiro', start: 1000 }]

describe('Global Event posts', () => {
    beforeAll(() => { POSTS[POOL] = ['Anyone else going to {city} for this?', 'so excited #{cityTag}', 'Packing for {city} right now'] })
    afterAll(() => { delete POSTS[POOL] })

    it('come up while their event is on, naming its city and its hashtag', () => {
        const shown = posts({ activeGlobalEvents: on })
        expect(new Set(shown.map(p => p.usedPostId)).size).toBe(3)
        for (const p of shown) {
            expect(p.text).not.toMatch(/[{}]/)
            expect(p.text).toMatch(/Rio de Janeiro|#RioDeJaneiro/)
            expect(p.eventPost).toEqual({ id: p.usedPostId, key: 'Rio de Janeiro@1000' })
        }
    })

    it('stay away with no event on, or for a kind of event without posts of its own', () => {
        expect(posts({ activeGlobalEvents: [] }, 500)).toHaveLength(0)
        expect(posts({}, 500)).toHaveLength(0)
        const other = []
        for (let i = 0; i < 500; i++) { const p = generateHyperLinkPost({ terminalName: 'Grand Central', homeCity: { name: 'London' }, usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: [], schedule: [], arrivals: [], rankSet: 5, reputation: 100, activeGlobalEvents: [{ type: 'noPostsForThis', city: 'Rome', start: 1 }] }); if (p?.usedPostId?.startsWith('globalEvent_')) other.push(p) }
        expect(other).toHaveLength(0)
    })

    it('show each post once while the event is on', () => {
        const shown = posts({ activeGlobalEvents: on, usedEventPostIds: [`${POOL}_0`, `${POOL}_1`] })
        expect(new Set(shown.map(p => p.usedPostId))).toEqual(new Set([`${POOL}_2`]))
        expect(posts({ activeGlobalEvents: on, usedEventPostIds: [`${POOL}_0`, `${POOL}_1`, `${POOL}_2`] }, 500)).toHaveLength(0)
    })

    it('write a city as one hashtag word, keeping its accents', () => {
        POSTS[POOL] = ['#{cityTag}']
        const tag = city => posts({ activeGlobalEvents: [{ type: KIND, city, start: 1 }] }, 300)[0].text
        expect(tag('São Paulo')).toBe('#SãoPaulo')
        expect(tag('Washington, D.C.')).toBe('#WashingtonDC')
        expect(tag('Tbilisi')).toBe('#Tbilisi')
    })

    // The lists written so far: each named for a real kind of event, and every {…} in them one the game fills
    it('are each for a real kind of event, with no stray or unknown {…}', () => {
        const known = ['{city}', '{cityTag}', '{terminalName}', '{currentTime}', '{month}', '{homeCity}']
        for (const key of Object.keys(POSTS).filter(k => k.startsWith('globalEvent_') && k !== POOL)) {
            expect(GLOBAL_EVENT_BY_ID[key.slice('globalEvent_'.length)], `${key} isn't a kind of event`).toBeTruthy()
            for (const text of POSTS[key]) {
                const braces = text.replace(/\{[a-zA-Z]+\}/g, '')
                expect(braces, `stray brace in ${key}: ${text}`).not.toMatch(/[{}]/)
                for (const p of text.match(/\{[a-zA-Z]+\}/g) || []) expect(known, `unknown ${p} in ${key}`).toContain(p)
            }
        }
    })
})
