// Every page and the main popups open without errors, and nothing makes the page scroll sideways, at desktop and tablet
// size. (The game shows a "Desktop recommended" notice on phone-sized screens, so those aren't held to this.)
import { test, expect, enterGame, seedSave, openTab, clearPopups, clickAnimated, ADVANCED_GAME } from './helpers.js'

const noSidewaysScroll = async (page, where) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `${where} scrolls sideways`).toBeLessThanOrEqual(1)
}

for (const [label, viewport] of [['desktop', { width: 1440, height: 900 }], ['tablet', { width: 768, height: 1024 }]]) {
    test(`pages and popups open cleanly on ${label}`, async ({ page }) => {
        test.setTimeout(240_000)   // a long walk through the whole game
        await page.setViewportSize(viewport)
        await seedSave(page, ADVANCED_GAME.patch, ADVANCED_GAME.storage)
        await enterGame(page)
        await noSidewaysScroll(page, 'Home')

        for (const tab of ['Cities', 'Development', 'Progress', 'Settings']) {
            await openTab(page, tab)
            await noSidewaysScroll(page, tab)
        }
        await clickAnimated(page.locator('.TerminalNameBlock'))   // the terminal's name goes back Home
        await clearPopups(page)
        await expect(page.locator('.globe-container')).toBeVisible()

        const popups = [
            ['Shop', page.getByRole('button', { name: 'Open the Shop' }), '.shop-modal'],
            ['Mail', page.getByRole('button', { name: 'Open your emails' }), '.emails-overlay, [class*="emails"]'],
            ['Achievements', page.getByRole('button', { name: 'Achievements' }), '.achievements-panel'],
            ['Hyper-Link', page.getByRole('button', { name: 'Hyper-Link' }), '[class*="hyperlink-phone"]:not(.hyperlink-phone-btn)'],
        ]
        for (const [name, opener, panel] of popups) {
            await clickAnimated(opener)
            await expect(page.locator(panel).first(), name).toBeVisible()
            await noSidewaysScroll(page, name)
            await page.keyboard.press('Escape')
            await clearPopups(page)
        }
    })
}
