import { describe, it, expect, vi, afterEach } from 'vitest'
import { generateHyperLinkPost } from './hyperLinkEngine.js'
import { POSTS } from '../data/hyperLinkData.js'

// The Travel Packages upgrades share three lists: the continents ({continent} is one with a package, any time), the seasons
// ({season}, only in the season whose package is owned, by the home city's hemisphere) and the weekend deals (weekends only)
const posts = (pool, upgrades, home = 'London', n = 1500) => {
    const out = []
    for (let i = 0; i < n; i++) {
        const p = generateHyperLinkPost({ terminalName: 'Grand Central', homeCity: { name: home }, usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: upgrades.map(name => ({ name })), schedule: [], arrivals: [], rankSet: 5, reputation: 100 })
        if (p?.usedPostId?.startsWith(pool + '_')) out.push(p)
    }
    return out
}
const at = date => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(date) }

describe('Travel Packages posts', () => {
    afterEach(() => vi.useRealTimers())

    it('name a continent with a package, and every post can come up', () => {
        at(new Date(2026, 11, 21, 12))
        const shown = posts('continentPackages', ['European Travel Packages', 'Asian Travel Packages'])
        expect(new Set(shown.map(p => p.usedPostId)).size).toBe(POSTS.continentPackages.length)
        for (const p of shown) {
            expect(p.text).not.toMatch(/[{}]/)
            if (POSTS.continentPackages[+p.usedPostId.split('_')[1]].includes('{continent}')) expect(p.text).toMatch(/Europe|Asia/)
            expect(p.text).not.toMatch(/Africa|Oceania|America/)
        }
        expect(posts('continentPackages', ['Summer Holiday Packages'], 'London', 400)).toHaveLength(0)
    })

    it('follow the home city\'s season, with a capital only at the start of a post', () => {
        at(new Date(2026, 11, 21, 12))
        const winter = posts('seasonPackages', ['Winter Escape Packages'])
        expect(new Set(winter.map(p => p.usedPostId)).size).toBe(POSTS.seasonPackages.length)
        for (const p of winter) {
            expect(p.text).not.toMatch(/[{}]/)
            const template = POSTS.seasonPackages[+p.usedPostId.split('_')[1]]
            if (template.startsWith('{season}')) expect(p.text).toMatch(/^Winter /)
            else if (template.includes('{season}')) expect(p.text).toMatch(/ winter /)
        }
        // December is summer in Sydney, not in London
        expect(posts('seasonPackages', ['Summer Holiday Packages'], 'London', 400)).toHaveLength(0)
        expect(posts('seasonPackages', ['Summer Holiday Packages'], 'Sydney').length).toBeGreaterThan(0)
        expect(posts('seasonPackages', ['Winter Escape Packages'], 'Sydney', 400)).toHaveLength(0)
    })

    it('weekend deals post on a weekend only', () => {
        at(new Date(2026, 11, 19, 12)) // a Saturday
        expect(new Set(posts('weekendGetawayDeals', ['Weekend Getaway Deals']).map(p => p.usedPostId)).size).toBe(POSTS.weekendGetawayDeals.length)
        at(new Date(2026, 11, 21, 12)) // a Monday
        expect(posts('weekendGetawayDeals', ['Weekend Getaway Deals'], 'London', 400)).toHaveLength(0)
    })
})
