// The themes built before their files (Zen, Arcade, Disco, Safari, Hieroglyph, Dino): each stays out of the Shop until
// it has a work click, an opening and a photo, then goes on sale whole.
import { describe, expect, it } from 'vitest'
import { SHOP_BUNDLES, SHOP_ITEMS, upcomingThemeFiles } from './shopCatalog.js'

const files = paths => Object.fromEntries(paths.map(p => [p, `/url${p}`]))
const ALL = ['../assets/work-click-sounds/zen2.mp3', '../assets/work-click-sounds/zen1.mp3', '../assets/work-click-sounds/zen10.mp3',
    '../assets/opening-intros/zen.mp3', '../assets/theme-pics/board/zen.jpg']

describe('a theme made before its files', () => {
    it('is ready with a click, its opening and its photo, and plays its clicks in order', () => {
        const f = upcomingThemeFiles('zen', files(ALL))
        expect(f.ready).toBe(true)
        expect(f.clicks).toEqual(['/url../assets/work-click-sounds/zen1.mp3', '/url../assets/work-click-sounds/zen2.mp3', '/url../assets/work-click-sounds/zen10.mp3'])
        expect(f.shop).toBe(f.board)                     // no small photo yet: the big one stands in
    })

    it('waits while any of the three is missing', () => {
        for (const missing of ['work-click-sounds', 'opening-intros', 'theme-pics/board']) {
            expect(upcomingThemeFiles('zen', files(ALL.filter(p => !p.includes(missing)))).ready).toBe(false)
        }
    })

    it("doesn't take another theme's files", () => {
        const f = upcomingThemeFiles('dino', files([...ALL, '../assets/work-click-sounds/disco1.mp3']))
        expect(f.clicks).toEqual([])
        expect(f.ready).toBe(false)
    })

    it('puts nothing in the Shop for a theme whose files are still to come', () => {
        for (const id of ['zen', 'arcade', 'disco', 'safari', 'hieroglyph', 'dino']) {
            if (upcomingThemeFiles(id).ready) continue
            expect(SHOP_BUNDLES.some(b => b.id === id)).toBe(false)
            for (const items of Object.values(SHOP_ITEMS)) expect(items.some(i => i.id === id)).toBe(false)
        }
    })
})
