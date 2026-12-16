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

test('Import asks before replacing the game, and Cancel keeps it', async ({ page }) => {
    await seedSave(page, {}, INTROS_SEEN)
    await enterGame(page)
    await openTab(page, 'Settings')
    const current = await readSave(page)

    // A save file for another terminal, picked in the file chooser
    const file = { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...current, terminalName: 'Other Central' })) }
    const row = page.locator('.settings-row', { hasText: 'Import Save' })
    await row.locator('input[type=file]').setInputFiles(file)

    // Nothing is replaced yet: a popup shows the file next to the current game and waits
    const popup = page.getByRole('dialog', { name: 'Import this save?' })
    await expect(popup).toBeVisible()
    await expect(popup).toContainText('other.json')
    await expect(popup.locator('tr', { hasText: 'Terminal' }).first()).toContainText('Other Central')
    await expect(popup.locator('tr', { hasText: 'Terminal' }).first()).toContainText(current.terminalName)
    await expect(popup.locator('tr', { hasText: 'Rank' })).toContainText(String(current.rank))
    expect((await readSave(page)).terminalName).toBe(current.terminalName)
    await popup.getByRole('button', { name: 'Cancel' }).click()
    await expect(popup).toBeHidden()
    // Escape cancels too
    await row.locator('input[type=file]').setInputFiles(file)
    await expect(popup).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    expect((await readSave(page)).terminalName).toBe(current.terminalName)

    // A file that isn't a save is turned away without asking
    await row.locator('input[type=file]').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') })
    await expect(row).toContainText('Invalid save file')
})
