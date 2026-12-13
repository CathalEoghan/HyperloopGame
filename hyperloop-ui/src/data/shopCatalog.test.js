// The Shop's monthly featured theme (data/shopCatalog.js getFeaturedTheme)
import { describe, expect, it } from 'vitest'
import { getFeaturedTheme, SHOP_BUNDLES } from './shopCatalog.js'

const month = (m) => getFeaturedTheme(new Date(2027, m, 15))
const built = (id) => SHOP_BUNDLES.some(b => b.id === id)

describe('the featured theme', () => {
    it('follows the months', () => {
        const plan = ['aurora', 'princess', 'clover', 'circus', 'greenhouse', 'ocean', 'paradise', 'rockstar', 'playroom', 'poltergeist', 'jazz', 'gingerbread']
        plan.forEach((id, m) => expect(month(m)?.id ?? null).toBe(built(id) ? id : null))
    })

    it('changes at midnight on the 1st', () => {
        expect(getFeaturedTheme(new Date(2026, 11, 31, 23, 59))?.id).toBe('gingerbread')
        expect(getFeaturedTheme(new Date(2027, 0, 1, 0, 0))?.id).toBe('aurora')
    })

    it('is only a theme with a bundle, so it has a piece on every tab', () => {
        for (let m = 0; m < 12; m++) {
            const f = month(m)
            if (f) { expect(built(f.id)).toBe(true); expect(f.tagline.length).toBeGreaterThan(0) }
        }
    })
})
