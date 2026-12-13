// Global Events: the popup from the top bar, and an event in one of the player's own cities showing the same way
// everywhere it's shown. The events are the same for every player and worked out from the time, so the test asks the
// game's own schedule (utils/globalEvents.js) which ones are on.
import { test, expect, enterGame, seedSave, openTab, ADVANCED_GAME } from './helpers.js'
import { ensureGlobalEvents, currentGlobalEvents, globalEventCountAt } from '../src/utils/globalEvents.js'

// The event on now with the most time left (so it can't end during the test), in a city other than the home one
function eventOnNow() {
    const now = Date.now()
    return currentGlobalEvents(ensureGlobalEvents(now), now).filter(e => e.city !== 'London').at(-1)
}

test('the Global Events popup lists them all, keeps Close in view, and goes to a city on the globe', async ({ page }) => {
    await seedSave(page, ADVANCED_GAME.patch, ADVANCED_GAME.storage)
    await enterGame(page)
    await page.locator('.GlobalEventsButton').click()
    const popup = page.getByRole('dialog', { name: 'Global Events' })
    await expect(popup).toBeVisible()
    // A few are shown at first, the rest behind "Show all"
    await popup.locator('.global-events-more').click()
    await expect(popup.locator('.global-event')).toHaveCount(globalEventCountAt(Date.now()))
    await expect(popup.locator('.global-events-dot')).not.toHaveCount(0)
    // However long the list, Close stays on screen
    await expect(popup.getByRole('button', { name: 'Close' })).toBeInViewport()
    // A row turns the globe to its city: the popup closes and the Home tab is showing, from whichever page it was opened on
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await openTab(page, 'Cities')
    await page.locator('.GlobalEventsButton').click()
    await popup.locator('.global-event').first().click()
    await expect(popup).toBeHidden()
    await expect(page.locator('.bottomNav .Home.active')).toBeVisible()
})

test('an event in a connected city shows on its badge, its card and its popup', async ({ page }) => {
    const event = eventOnNow()
    const boost = event.multiplier >= 1
    // (and the "schedule your first loop" prompt a newly added city would bring, already seen)
    await seedSave(page, { ...ADVANCED_GAME.patch, purchasedCities: ['London', event.city] }, { ...ADVANCED_GAME.storage, hyperloop_first_loop_prompt: '1' })
    await enterGame(page)

    // The top bar's badge: one event in the player's cities, coloured for a boost or a cut
    const badge = page.locator('.GlobalEventsBadge')
    await expect(badge).toHaveText('1')
    await expect(badge).toHaveClass(new RegExp(`GlobalEventsBadge-${boost ? 'up' : 'down'}`))

    // In the popup, under the player's own cities
    await page.locator('.GlobalEventsButton').click()
    const popup = page.getByRole('dialog', { name: 'Global Events' })
    await expect(popup.locator('.global-events-list').first().locator(`[data-city="${event.city}"]`)).toContainText(event.name)
    await popup.getByRole('button', { name: 'Close' }).click()
    // Seen now: the badge goes until another event reaches one of the player's cities
    await expect(badge).toBeHidden()

    // On the city's card, and in the popup the card opens
    await openTab(page, 'Cities')
    const cardBadge = page.locator('.cg-event', { hasText: event.name })
    await expect(cardBadge).toHaveClass(new RegExp(`cg-event-${boost ? 'up' : 'down'}`))
    await cardBadge.click()
    await expect(page.getByText(`${event.name} on now`, { exact: false })).toBeVisible()
})
