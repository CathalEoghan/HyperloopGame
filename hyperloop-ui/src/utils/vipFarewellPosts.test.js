import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { generateHyperLinkPost } from './hyperLinkEngine.js'
import { POSTS } from '../data/hyperLinkData.js'

// A VIP's farewell has its own posts (vipFarewell): App.jsx sends that trigger for a VIP who isn't the celebrity, and the
// ordinary farewell's while the list is empty
describe('VIP farewell posts', () => {
    const own = POSTS.vipFarewell
    beforeAll(() => { if (!own?.length) POSTS.vipFarewell = ['VIP off to {city}', 'Someone important just left for {city}'] })
    afterAll(() => { if (!own?.length) delete POSTS.vipFarewell })

    it('come from their own list, naming the city', () => {
        const seen = new Set()
        for (let i = 0; i < 400; i++) {
            const p = generateHyperLinkPost({ terminalName: 'Grand Central', homeCity: { name: 'London' }, usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: [], schedule: [], arrivals: [], reputation: 100, trigger: { type: 'vipFarewell', data: { city: 'Lisbon' } } })
            if (p?.usedPostId?.startsWith('vipFarewell_')) {
                seen.add(p.usedPostId)
                expect(p.text).not.toMatch(/[{}]/)
                if (POSTS.vipFarewell[+p.usedPostId.split('_')[1]].includes('{city}')) expect(p.text).toContain('Lisbon')
            }
        }
        expect(seen.size).toBe(POSTS.vipFarewell.length)
    })

    it('a VIP greeting comes from its own list too, naming the city', () => {
        const seen = new Set()
        for (let i = 0; i < 400; i++) {
            const p = generateHyperLinkPost({ terminalName: 'Grand Central', homeCity: { name: 'London' }, usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: [], schedule: [], arrivals: [], reputation: 100, trigger: { type: 'vipArrival', data: { city: 'Lisbon' } } })
            if (p?.usedPostId?.startsWith('vipArrival_')) {
                seen.add(p.usedPostId)
                expect(p.text).not.toMatch(/[{}]/)
                if (POSTS.vipArrival[+p.usedPostId.split('_')[1]].includes('{city}')) expect(p.text).toContain('Lisbon')
            }
        }
        expect(seen.size).toBe(POSTS.vipArrival.length)
    })
})
