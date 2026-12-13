// The top bar fits at common window widths now it has Shop, Emails and Global Events: no button runs into Work, and
// nothing pushes the page sideways. (It ran into Work twice while the Global Events button was being added.)
import { test, expect, enterGame, seedSave, ADVANCED_GAME } from './helpers.js'

test('the top bar\'s buttons don\'t overlap at 1024 to 1920 wide', async ({ page }) => {
    await seedSave(page, ADVANCED_GAME.patch, ADVANCED_GAME.storage)
    await enterGame(page)
    for (const width of [1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        await page.waitForTimeout(300)
        const layout = await page.evaluate(() => {
            const box = sel => document.querySelector(sel)?.getBoundingClientRect()
            const buttons = [...document.querySelectorAll('.TopBanner .ShopButton')].map(b => b.getBoundingClientRect())
            const work = box('.work-banner-btn')
            return {
                // space between the last button (Global Events) and Work
                gapToWork: Math.min(...buttons.map(b => work.left - b.right)),
                // the buttons themselves don't overlap each other
                overlapping: buttons.some((b, i) => i > 0 && b.left < buttons[i - 1].right - 0.5),
                sideways: document.documentElement.scrollWidth - innerWidth,
            }
        })
        expect(layout.gapToWork, `space before Work at ${width}px`).toBeGreaterThan(0)
        expect(layout.overlapping, `buttons overlapping at ${width}px`).toBe(false)
        expect(layout.sideways, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0)
    }
})
