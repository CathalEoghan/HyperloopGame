// Settings that change how the game behaves
import { test, expect, enterGame, seedSave, openTab, readSave, INTROS_SEEN } from './helpers.js'

test('Reduce Motion turns on, and stays on after a reload', async ({ page }) => {
    await seedSave(page, {}, INTROS_SEEN)
    await enterGame(page)
    await openTab(page, 'Settings')

    await page.locator('.settings-row', { hasText: 'Reduce Motion' }).getByRole('button', { name: 'On' }).click()
    await expect(page.locator('html')).toHaveClass(/reduce-motion/)

    await enterGame(page)
    await expect(page.locator('html')).toHaveClass(/reduce-motion/)
})

test('Delete Save asks first, then starts a new game', async ({ page }) => {
    await seedSave(page, {}, INTROS_SEEN)
    await enterGame(page)
    expect(await readSave(page)).not.toBeNull()
    await openTab(page, 'Settings')

    const row = page.locator('.settings-row', { hasText: 'Delete Save' })
    await row.getByRole('button', { name: 'Delete' }).click()
    await row.getByRole('button', { name: 'Cancel' }).click()
    await expect(row.getByRole('button', { name: 'Delete' })).toBeVisible()

    await row.getByRole('button', { name: 'Delete' }).click()
    // Confirm Delete ignores clicks for a moment after it shows, so the rest of a double-click on Delete can't confirm it
    // (DOUBLE_CLICK_MS in src/utils/doubleClick.js)
    await page.waitForTimeout(500)
    await row.getByRole('button', { name: 'Confirm Delete' }).click()

    // Back to the opening screens, asking for a terminal name. The page reloads to get there, so this waits as long as the
    // other tests let the game load (helpers.js): with the slower tests running alongside, 15 seconds wasn't always enough.
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 90_000 })
    expect(await readSave(page)).toBeNull()
})
