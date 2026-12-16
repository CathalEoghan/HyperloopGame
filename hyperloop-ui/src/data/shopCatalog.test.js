// The Shop's monthly featured theme (data/shopCatalog.js getFeaturedTheme)
import { describe, expect, it } from 'vitest'
import { getFeaturedTheme, getFeaturedThemes, SHOP_BUNDLES } from './shopCatalog.js'

const month = (m) => getFeaturedTheme(new Date(2027, m, 15))
const built = (id) => SHOP_BUNDLES.some(b => b.id === id)

describe('the featured theme', () => {
    it('follows the months', () => {
        // November is Scholar, with Jazz taking it whenever Scholar isn't in the Shop
        const plan = ['aurora', 'princess', 'clover', 'circus', 'greenhouse', 'ocean', 'paradise', 'rockstar', 'playroom', 'poltergeist', ['scholar', 'jazz'], 'gingerbread']
        plan.forEach((ids, m) => expect(month(m)?.id ?? null).toBe([ids].flat().find(built) ?? null))
    })

    it('changes at midnight on the 1st', () => {
        expect(getFeaturedTheme(new Date(2026, 11, 31, 23, 59))?.id).toBe('gingerbread')
        expect(getFeaturedTheme(new Date(2027, 0, 1, 0, 0))?.id).toBe('aurora')
    })

    it('is two in every month, each joining once its bundle exists', () => {
        const ids = m => getFeaturedThemes(new Date(2027, m, 15)).map(f => f.id)
        const pairs = { 0: ['aurora', 'midnight'], 1: ['princess', 'prosperity'], 2: ['clover', 'catwalk'], 3: ['circus', 'duck'], 4: ['greenhouse', 'fairy'],
            5: ['ocean', 'parlour'], 6: ['paradise', 'patriot'], 7: ['rockstar', 'woof'], 8: ['playroom', 'varsity'], 9: ['poltergeist', 'harvest'],
            10: ['scholar', 'jazz'], 11: ['gingerbread', 'starlight'] }
        for (const [m, pair] of Object.entries(pairs)) expect(ids(+m)).toEqual(pair.filter(built))
        // Each has its own line, and the first is still the month's main theme
        for (const f of getFeaturedThemes(new Date(2027, 3, 15))) expect(f.tagline.length).toBeGreaterThan(0)
        expect(getFeaturedTheme(new Date(2027, 3, 15)).id).toBe('circus')
    })

    it('is only a theme with a bundle, so it has a piece on every tab', () => {
        for (let m = 0; m < 12; m++) {
            const f = month(m)
            if (f) { expect(built(f.id)).toBe(true); expect(f.tagline.length).toBeGreaterThan(0) }
        }
    })
})
