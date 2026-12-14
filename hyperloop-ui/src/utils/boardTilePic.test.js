// The picture on the "TERMINAL BOARD" button belongs to the Board theme, so a Board theme can be mixed with any General
// theme; a Classic board falls back to the General theme's photo, as it always did.
import { describe, expect, it } from 'vitest'
import { THEME_PICS_BOARD } from '../data/shopCatalog.js'
import { boardTilePic, withEquipped, withPurchase } from './cosmetics.js'

const wearing = (general, board) => {
    let s = { owned: [], equipped: {} }
    for (const [cat, id] of [['generalTheme', general], ['boardTheme', board]]) {
        if (id !== 'default') s = withPurchase(s, cat, id)
        s = withEquipped(s, cat, id)
    }
    return s
}

describe('the Terminal Board button picture', () => {
    it("is the Board theme's photo, whatever General theme it's worn with", () => {
        expect(boardTilePic(wearing('circus', 'circus'))).toBe(THEME_PICS_BOARD.circus)
        expect(boardTilePic(wearing('circus', 'starlight'))).toBe(THEME_PICS_BOARD.starlight)
        expect(boardTilePic(wearing('default', 'clover'))).toBe(THEME_PICS_BOARD.clover)
    })

    it("falls back to the General theme's photo with a Classic board", () => {
        expect(boardTilePic(wearing('aurora', 'default'))).toBe(THEME_PICS_BOARD.aurora)
    })

    it('is none with both Classic, leaving the default photo', () => {
        expect(boardTilePic(wearing('default', 'default'))).toBe(null)
    })
})
