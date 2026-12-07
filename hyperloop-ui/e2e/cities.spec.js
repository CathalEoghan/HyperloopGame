// Connecting a city from the Cities page
import { test, expect, enterGame, seedSave, readSave, openTab, INTROS_SEEN } from './helpers.js'

test('connecting a city spends cash, starts building it, and survives a reload', async ({ page }) => {
    await seedSave(page, { unlockedCities: ['Paris'] }, INTROS_SEEN)
    await enterGame(page)
    const before = await readSave(page)
    await openTab(page, 'Cities')

    await page.locator('.cg-card-avail', { hasText: 'Paris' }).locator('.cg-connect').click()
    await expect(page.locator('.cg-card', { hasText: 'Paris' })).toContainText(/BUILDING|Connecting/)

    const after = await readSave(page)
    expect(after.citiesUnderConstruction.map(c => c.name)).toContain('Paris')
    expect(after.balance).toBeLessThan(before.balance)

    // The save the page wrote is the one the game loads again
    await enterGame(page)
    expect((await readSave(page)).citiesUnderConstruction.map(c => c.name)).toContain('Paris')
    await openTab(page, 'Cities')
    await expect(page.locator('.cg-card', { hasText: 'Paris' })).toContainText(/BUILDING|Connecting/)
})

test('a city that costs more than the balance is refused', async ({ page }) => {
    await seedSave(page, { unlockedCities: ['Paris'], balance: 10 }, INTROS_SEEN)
    await enterGame(page)
    await openTab(page, 'Cities')

    await page.locator('.cg-card-avail', { hasText: 'Paris' }).locator('.cg-connect').click()
    await expect(page.getByText(/not enough/i).first()).toBeVisible()
    expect((await readSave(page)).citiesUnderConstruction).toEqual([])
})
