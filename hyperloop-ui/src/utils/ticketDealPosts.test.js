import { describe, it, expect, vi, afterEach } from 'vitest'
import { generateHyperLinkPost } from './hyperLinkEngine.js'
import { POSTS } from '../data/hyperLinkData.js'

// The twelve Ticket Deals upgrades share one list of posts, shown only in the month whose deal is owned (the only one that
// is running), with {month} filled in as that month's name
const posts = (deals, n = 1500) => {
    const out = []
    for (let i = 0; i < n; i++) {
        const p = generateHyperLinkPost({ terminalName: 'Grand Central', usedPostIds: [], usedPfps: [], purchasedCities: [], purchasedDevelopments: [], purchasedUpgrades: deals.map(name => ({ name, effectType: 'seasonBoost' })), schedule: [], arrivals: [], rankSet: 5, reputation: 100 })
        if (p?.usedPostId?.startsWith('ticketDeals_')) out.push(p)
    }
    return out
}

describe('Ticket Deals posts', () => {
    afterEach(() => vi.useRealTimers())

    it('show in the month of an owned deal, naming that month, and every post can come up', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 21, 12))
        const shown = posts(['December Ticket Deals'])
        expect(new Set(shown.map(p => p.usedPostId)).size).toBe(POSTS.ticketDeals.length)
        for (const p of shown) {
            expect(p.text).not.toMatch(/[{}]/)
            if (POSTS.ticketDeals[+p.usedPostId.split('_')[1]].includes('{month}')) expect(p.text).toMatch(/December/)
        }
    })

    it('stay away in a month whose deal is not owned', () => {
        vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 21, 12))
        expect(posts(['January Ticket Deals', 'June Ticket Deals'], 600)).toHaveLength(0)
        vi.setSystemTime(new Date(2027, 0, 10, 12))
        expect(posts(['January Ticket Deals'], 600).length).toBeGreaterThan(0)
    })
})
