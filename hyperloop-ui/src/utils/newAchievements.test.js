// The achievements added on 14 December 2026: the state checks (run against the game's snapshot every second), the
// days-in-a-row count behind Old Reliable, the Shop's equipped-bundle checks and the Shop previews record.
import { beforeEach, describe, expect, it } from 'vitest'
import { ACHIEVEMENT_BY_ID } from 'Managers/AchievementManager/achievements.js'
import { AchievementManager } from 'Managers/AchievementManager/AchievementManager.js'
import { SHOP_BUNDLES, getFeaturedTheme } from '../data/shopCatalog.js'
import { bundleCounts, bundlePieces, withPurchase, withEquipped } from './cosmetics.js'
import { recordShopPreview } from './shopPreviews.js'

const check = (id, ctx) => ACHIEVEMENT_BY_ID[id].check(ctx)
const events = (...list) => ({ globalEventsMine: list.map(([type, multiplier]) => ({ type, multiplier })) })

beforeEach(() => localStorage.clear())

describe('Global Events in your cities', () => {
    it('Holy Smoke! wants the Papal Visit, Jackpot a ×3', () => {
        expect(check('holySmoke', events(['papalVisit', 2]))).toBe(true)
        expect(check('holySmoke', events(['royalWedding', 1.5]))).toBe(false)
        expect(check('jackpot', events(['superstarConcert', 3]))).toBe(true)
        expect(check('jackpot', events(['musicFestival', 2.5]))).toBe(false)
    })

    it('Perfect Storm wants five cuts at once, and counts them for its bar', () => {
        const four = events(...Array(4).fill(['transitStrikes', 0.5]), ['techFair', 2])
        expect(check('perfectStorm', four)).toBe(false)
        expect(ACHIEVEMENT_BY_ID.perfectStorm.check.progress.value(four)).toBe(4)
        expect(check('perfectStorm', events(...Array(5).fill(['smogAlert', 0.8])))).toBe(true)
    })

    it('Mixed Fortunes wants a boost and a cut together', () => {
        expect(check('mixedFortunes', events(['techFair', 2], ['smogAlert', 0.8]))).toBe(true)
        expect(check('mixedFortunes', events(['techFair', 2], ['marathon', 2]))).toBe(false)
        expect(check('mixedFortunes', events())).toBe(false)
    })

    it('Campaign Trail wants 100 campaign Reputation', () => {
        expect(check('campaignTrail', { campaignReputation: 90 })).toBe(false)
        expect(check('campaignTrail', { campaignReputation: 100 })).toBe(true)
    })
})

describe('Old Reliable: press conferences on days in a row', () => {
    const day = (d, h = 12) => new Date(2026, 11, d, h)

    it('counts a run of days, once a day, and keeps the longest', () => {
        const a = new AchievementManager()
        for (let d = 1; d <= 6; d++) a.recordDayInARow('pressConferenceDays', day(d))
        a.recordDayInARow('pressConferenceDays', day(6, 20))           // the same day again: no change
        expect(a.counter('pressConferenceDays')).toBe(6)
        expect(check('oldReliable', { pressConferenceDaysBest: a.counter('pressConferenceDaysBest') })).toBe(false)
        a.recordDayInARow('pressConferenceDays', day(7))
        expect(check('oldReliable', { pressConferenceDaysBest: a.counter('pressConferenceDaysBest') })).toBe(true)
    })

    it('starts again after a missed day, but the best stays', () => {
        const a = new AchievementManager()
        for (const d of [1, 2, 3, 5]) a.recordDayInARow('pressConferenceDays', day(d))
        expect(a.counter('pressConferenceDays')).toBe(1)
        expect(a.counter('pressConferenceDaysBest')).toBe(3)
    })

    it('starts again when the clock is turned back, rather than building on it', () => {
        const a = new AchievementManager()
        for (const d of [10, 11, 12]) a.recordDayInARow('pressConferenceDays', day(d))
        a.recordDayInARow('pressConferenceDays', day(9))
        expect(a.counter('pressConferenceDays')).toBe(1)
        expect(a.counter('pressConferenceDaysBest')).toBe(3)
    })

    it("isn't frozen by a wrong date that's later put right", () => {
        const a = new AchievementManager()
        a.recordDayInARow('pressConferenceDays', new Date(2027, 11, 1))   // the clock a year out
        for (const d of [1, 2, 3]) a.recordDayInARow('pressConferenceDays', day(d))
        expect(a.counter('pressConferenceDays')).toBe(3)
    })
})

describe('the Shop', () => {
    const empty = { owned: [], equipped: {} }
    const ownAndWear = (state, bundle) => bundlePieces(bundle).reduce((s, p) => withEquipped(withPurchase(s, p.category, p.id), p.category, p.id), state)

    it('Matching Set wants every piece of a bundle on, and not Classic', () => {
        expect(bundleCounts(empty).bundleEquipped).toBe(false)
        const circus = SHOP_BUNDLES.find(b => b.id === 'circus')
        expect(bundleCounts(ownAndWear(empty, circus)).bundleEquipped).toBe(true)
        // One piece swapped back to Classic: not a matching set
        const mixed = withEquipped(ownAndWear(empty, circus), 'cursorTheme', 'default')
        expect(bundleCounts(mixed).bundleEquipped).toBe(false)
    })

    it("In Season wants this month's featured bundle, and only that one", () => {
        const december = new Date(2026, 11, 14)
        const featured = SHOP_BUNDLES.find(b => b.id === getFeaturedTheme(december).id)
        const other = SHOP_BUNDLES.find(b => b.id !== 'default' && b.id !== featured.id)
        expect(bundleCounts(ownAndWear(empty, featured), december).featuredEquipped).toBe(true)
        expect(bundleCounts(ownAndWear(empty, other), december).featuredEquipped).toBe(false)
    })

    it('In Season counts either of a month with two featured themes', () => {
        const april = new Date(2027, 3, 10)
        for (const id of ['circus', 'duck']) {
            expect(bundleCounts(ownAndWear(empty, SHOP_BUNDLES.find(b => b.id === id)), april).featuredEquipped).toBe(true)
        }
    })

    it('Window Shopper counts different sounds, not the same one twice', () => {
        recordShopPreview('workSound', 'kitty')
        recordShopPreview('workSound', 'kitty')
        expect(recordShopPreview('openingAudio', 'kitty')).toBe(2)
        expect(check('windowShopper', { shopPreviews: 19 })).toBe(false)
        expect(check('windowShopper', { shopPreviews: 20 })).toBe(true)
    })
})

describe('the clock', () => {
    it('Night Owl is from 2 to 4 in the morning', () => {
        expect([1, 2, 3, 4].map(hour => check('nightOwl', { hour }))).toEqual([false, true, true, false])
    })
})
