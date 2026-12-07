// Starting a brand-new game through the opening screens
import { test, expect, playOpening, readSave } from './helpers.js'

test.use({ storageState: { cookies: [], origins: [] } })   // no save: the opening screens show

test('a new game starts with the chosen name, home city and manager', async ({ page }) => {
    await playOpening(page, { terminalName: 'Northern Lights', managerName: 'Alex', homeCity: 'London' })

    await expect(page.locator('.TerminalName')).toHaveText('Northern Lights')
    await expect(page.locator('.HomeCity')).toContainText('London')
    await expect(page.locator('.globe-container canvas')).toBeVisible()

    const save = await readSave(page)
    expect(save.terminalName).toBe('Northern Lights')
    expect(save.purchasedCities).toEqual(['London'])
    expect(save.rank).toBe(1)
})
