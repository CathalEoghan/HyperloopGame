// Building a development from the Development page
import { test, expect, enterGame, seedSave, readSave, openTab, INTROS_SEEN } from './helpers.js'

test('building a development spends cash and starts its construction', async ({ page }) => {
    // A new game in London starts with Fish & Chips ready to build
    await seedSave(page, {}, INTROS_SEEN)
    await enterGame(page)
    const before = await readSave(page)
    expect(before.unlockedDevelopments).toContain('Fish & Chips')
    await openTab(page, 'Development')

    await page.locator('.cg-card-avail', { hasText: 'Fish & Chips' }).locator('.cg-connect').click()
    await expect(page.locator('.cg-card', { hasText: 'Fish & Chips' })).toContainText(/BUILDING|Building/)

    const after = await readSave(page)
    expect(after.developmentsUnderConstruction.map(d => d.name)).toContain('Fish & Chips')
    expect(after.balance).toBeLessThan(before.balance)
})
