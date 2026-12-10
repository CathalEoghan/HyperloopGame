// Scheduling departures: the prompt after connecting a city, and the Schedule loop screen
import { test, expect, seedSave, INTROS_SEEN } from './helpers.js'

const timetable = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hyperloop_timetable') || '[]'))

test('a newly connected city is scheduled from its prompt, and can be taken off and put back', async ({ page }) => {
    await seedSave(page, { purchasedCities: ['London', 'Paris'] }, INTROS_SEEN)
    await page.goto('/')
    await page.locator('.loading-screen.loading-clickable').click({ force: true, timeout: 90_000 })

    // Paris's new development is revealed first, then "Paris is connected! It earns nothing until a loop is scheduled
    // for it."
    const prompt = page.getByText('Paris is connected!')
    for (let i = 0; i < 10 && !(await prompt.isVisible()); i++) {
        const next = page.getByRole('button', { name: 'Continue', exact: true })
        if (await next.isVisible()) await next.click()
        else await page.waitForTimeout(1000)
    }
    await expect(prompt).toBeVisible()
    await page.getByRole('button', { name: 'Schedule a loop' }).click()

    const parisRow = page.locator('.sched-row', { hasText: 'Paris' })
    await page.getByRole('button', { name: 'Add to timetable' }).click()
    await expect(parisRow).toHaveCount(1)
    await expect(parisRow).toContainText(/Gate \d+/)

    const entry = (await timetable(page)).find(e => e.name === 'Paris')
    expect(entry.gate).toBeGreaterThanOrEqual(1)
    expect(entry.gate).toBeLessThanOrEqual(30)
    expect(entry.minuteOfDay).toBeGreaterThanOrEqual(0)
    expect(entry.minuteOfDay).toBeLessThan(24 * 60)

    await parisRow.getByRole('button', { name: 'Remove' }).click()
    await expect(parisRow).toHaveCount(0)
    expect((await timetable(page)).some(e => e.name === 'Paris')).toBe(false)

    // Right after a change the screen ignores clicks for a moment, so the rest of a double-click can't make a second one
    // (DOUBLE_CLICK_MS in src/utils/doubleClick.js)
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Add to timetable' }).click()
    await expect(parisRow).toHaveCount(1)
    expect((await timetable(page)).some(e => e.name === 'Paris')).toBe(true)
})
