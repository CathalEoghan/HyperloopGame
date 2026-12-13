// The daily press conference's Reputation is won during the quiz but kept off the counter until the Daily Bonus is
// collected, then arrives all at once - also when the game is reloaded in between.
import { test, expect, seedSave, clickThroughLoading, ADVANCED_GAME } from './helpers.js'

const WON = 35   // what the press conference below earned

test('press conference Reputation lands on the counter only when the bonus is collected', async ({ page }) => {
    const today = new Date().toDateString()
    await seedSave(page, { ...ADVANCED_GAME.patch, reputation: 500 + WON }, {
        ...ADVANCED_GAME.storage,
        // Today's bonus, waiting to be collected, with its press conference already attended
        hyperloop_last_login: today,
        hyperloop_pending_daily: JSON.stringify({ cashBonus: 10000, repBonus: 0, interestBoosted: false, basis: 'minimum', day: today }),
        hyperloop_press_meeting: JSON.stringify({ done: true, answers: [{ rep: 5 }, { rep: 5 }, { rep: 0 }, { rep: 5 }, { rep: 20 }] }),
    })
    await page.goto('/')
    await clickThroughLoading(page)
    const bonus = page.locator('.daily-login-modal')
    await expect(bonus).toBeVisible({ timeout: 30_000 })
    await expect(bonus.locator('.daily-login-meeting-earned')).toHaveText(`+${WON}`)

    const counter = page.locator('.reputation')
    const shown = async () => Number((await counter.innerText()).replace(/[^\d]/g, ''))
    expect(await shown()).toBe(500)

    await bonus.getByRole('button', { name: /^Collect/ }).click()
    await expect(bonus).toBeHidden()
    await expect.poll(shown).toBe(500 + WON)
})
