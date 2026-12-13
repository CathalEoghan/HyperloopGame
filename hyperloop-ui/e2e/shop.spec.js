// Buying and equipping cosmetics in the Shop
import { test, expect, enterGame, seedSave, ADVANCED_GAME } from './helpers.js'

const cosmetics = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hyperloop_cosmetics') || '{}'))
const reputation = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hyperloop_save')).reputation)

test.beforeEach(async ({ page }) => {
    await seedSave(page, ADVANCED_GAME.patch, ADVANCED_GAME.storage)
    await enterGame(page)
    await page.getByRole('button', { name: 'Open the Shop' }).click()
    await expect(page.locator('.shop-modal')).toBeVisible()
    // It always opens on Bundles, the first tab
    await expect(page.locator('.shop-nav-item').first()).toHaveClass(/shop-nav-item-active/)
    await expect(page.locator('.shop-tab-title')).toHaveText('Bundles')
})

test('buying a theme spends Reputation, equips it and recolours the game', async ({ page }) => {
    const accentBefore = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-accent'))
    const repBefore = await reputation(page)
    await page.locator('.shop-nav-item', { hasText: 'General themes' }).click()
    const card = page.locator('.shop-item', { has: page.locator('.shop-item-name', { hasText: /^Ocean$/ }) }).last()

    await card.locator('.shop-btn-buy').click()
    await expect(card.locator('.shop-equipped')).toBeVisible()

    const state = await cosmetics(page)
    expect(state.equipped.generalTheme).toBe('ocean')
    expect(await reputation(page)).toBeLessThan(repBefore)
    const accentAfter = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-accent'))
    expect(accentAfter.trim()).not.toBe(accentBefore.trim())
})

test('buying a bundle gets every piece and equips them all', async ({ page }) => {
    await page.locator('.shop-nav-item', { hasText: 'Bundles' }).click()
    const card = page.locator('.shop-bundle-card', { hasText: 'Kitty' })

    await card.locator('.shop-btn-buy').click()
    await expect(card.locator('.shop-equipped')).toBeVisible()

    const state = await cosmetics(page)
    for (const category of ['generalTheme', 'boardTheme', 'hyperLinkTheme', 'workSound', 'cursorTheme', 'openingAudio']) {
        expect(state.owned, category).toContain(`${category}:kitty`)
        expect(state.equipped[category], category).toBe('kitty')
    }
})

test('the bundle preview opens from its card and Escape closes it before the Shop', async ({ page }) => {
    await page.locator('.shop-nav-item', { hasText: 'Bundles' }).click()
    await page.locator('.shop-bundle-card', { hasText: 'Fairy' }).getByRole('button', { name: 'Preview' }).click()
    await expect(page.locator('.shop-lightbox-bundle')).toContainText('Fairy bundle')

    await page.keyboard.press('Escape')
    await expect(page.locator('.shop-lightbox-bundle')).toHaveCount(0)
    await expect(page.locator('.shop-modal')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.shop-modal')).toHaveCount(0)
})
