// Cart Blanche: every Shop bundle owned. Counted like the Shop's own "X/Y sets owned", so a bundle finished piece by piece
// counts, and the free Classic bundle is owned from the start.
import { describe, expect, it } from 'vitest'
import { SHOP_BUNDLES } from '../data/shopCatalog.js'
import { bundleCounts, bundlePieces, withPurchase } from './cosmetics.js'
import { ACHIEVEMENT_BY_ID } from 'Managers/AchievementManager/achievements.js'

const empty = { owned: [], equipped: {} }
const own = (state, bundles) => bundles.reduce((s, b) => bundlePieces(b).reduce((t, p) => withPurchase(t, p.category, p.id), s), state)
const cartBlanche = ACHIEVEMENT_BY_ID.cartBlanche

describe('Cart Blanche', () => {
    it('starts on Classic alone, out of every bundle', () => {
        expect(bundleCounts(empty)).toMatchObject({ bundlesOwned: 1, bundlesTotal: SHOP_BUNDLES.length, bundleEquipped: false, featuredEquipped: false })
        expect(cartBlanche.check(bundleCounts(empty))).toBe(false)
    })

    it('is still locked with one bundle missing', () => {
        const state = own(empty, SHOP_BUNDLES.slice(0, -1))
        expect(bundleCounts(state).bundlesOwned).toBe(SHOP_BUNDLES.length - 1)
        expect(cartBlanche.check(bundleCounts(state))).toBe(false)
    })

    it('unlocks with every bundle owned, however its pieces were bought', () => {
        const state = own(empty, SHOP_BUNDLES)
        expect(cartBlanche.check(bundleCounts(state))).toBe(true)
        const { value, target } = cartBlanche.check.progress
        expect([value(bundleCounts(state)), target(bundleCounts(state))]).toEqual([SHOP_BUNDLES.length, SHOP_BUNDLES.length])
    })

    it("can't unlock without the Shop's figures", () => {
        expect(cartBlanche.check({})).toBe(false)
    })
})
