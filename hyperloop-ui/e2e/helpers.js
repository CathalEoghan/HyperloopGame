// Shared steps for the end-to-end tests.
import { expect, test as base } from '@playwright/test'
import { fileURLToPath } from 'node:url'

export const NEW_GAME_STATE = fileURLToPath(new URL('./.state/new-game.json', import.meta.url))
export const TERMINAL_NAME = 'Test Central'
export const MANAGER_NAME = 'Tester'

// The opening screens: terminal name, home city, manager name, then the terminal being built and the welcome popup
export async function playOpening(page, { terminalName, managerName, homeCity }) {
    await pickSmallGlobe(page)
    await page.goto('/')
    await page.locator('input').first().fill(terminalName)
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByText(homeCity, { exact: true }).first().click()
    const inputs = page.locator('input')
    for (let i = 0; i < await inputs.count(); i++) {
        if (!(await inputs.nth(i).inputValue())) await inputs.nth(i).fill(managerName)
    }
    await page.getByRole('button', { name: /Launch terminal/ }).click()
    // "Building your terminal in London..." turns into "London is ready!", which is clicked to enter
    await clickAnimated(page.locator('.construction-screen.construction-clickable'), 90_000)
    await page.locator('.construction-screen').waitFor({ state: 'detached', timeout: 15_000 })
    await page.getByRole('button', { name: /Let's go/ }).click()
}

// The 2K globe pictures: the 8K and 16K ones are slow to download and decode in a test browser, and the globe's look
// isn't what these tests check. Set before the game loads, so it is kept in the saved new game too.
export async function pickSmallGlobe(page) {
    await page.addInitScript(() => { try { localStorage.setItem('globeQuality', '2k') } catch { /* no storage */ } })
}

// The loading screen turns clickable once the globe is ready; clicking it enters the game
export async function clickThroughLoading(page) {
    await page.locator('.loading-screen.loading-clickable').waitFor({ state: 'visible', timeout: 90_000 })
    // On a phone-sized screen a "Desktop recommended" notice sits on top first
    const smallScreen = page.getByRole('button', { name: 'Continue anyway' })
    if (await smallScreen.isVisible()) await smallScreen.click()
    await clickAnimated(page.locator('.loading-screen.loading-clickable'))
    await page.locator('.loading-screen').waitFor({ state: 'detached', timeout: 15_000 })
}

// Clicks something that never sits still: a pulsing button (the Terminal Board button, Achievements with something new)
// or a screen with moving parts. Playwright would wait forever for it to stop moving, so this waits for it to be on
// screen and clicks it where it is.
export async function clickAnimated(locator, timeout = 15_000) {
    await locator.waitFor({ state: 'visible', timeout })
    await locator.click({ force: true })
}

// Loads the game from whatever save the browser holds, and clears any popups that greet the player
export async function enterGame(page) {
    await page.goto('/')
    await clickThroughLoading(page)
    await clearPopups(page)
}

// Clicks through the popups that can appear on their own (rank-ups, milestones, new features, daily bonus, a loop
// to wave off...), until none are left
export async function clearPopups(page) {
    for (let i = 0; i < 40; i++) {
        const clicked = await page.evaluate(() => {
            const labels = ['Continue anyway', 'Claim all', 'Claim reward', 'Collect', 'Continue', 'Got it', 'Accept', 'Welcome!', "Let's go", 'Greet the passengers', 'Say goodbye']
            const visible = el => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'
            const btn = [...document.querySelectorAll('.farewell-button, button')]
                .find(b => visible(b) && (b.classList.contains('farewell-button') || labels.some(l => b.textContent.trim().startsWith(l))))
            if (!btn) return false
            btn.click()
            return true
        })
        if (!clicked) return
        await page.waitForTimeout(400)
    }
}

// Changes the saved game before the page loads (more cash, extra cities...). `patch` is merged into the save, and
// `storage` sets other localStorage keys. Applied once per test, so reloads later in the test keep the game's own save.
export async function seedSave(page, patch = {}, storage = {}) {
    await page.addInitScript(({ patch, storage }) => {
        if (sessionStorage.getItem('e2e-seeded')) return
        sessionStorage.setItem('e2e-seeded', '1')
        const save = JSON.parse(localStorage.getItem('hyperloop_save'))
        Object.assign(save, patch)
        delete save.checksum   // the game only checks a checksum that is there
        localStorage.setItem('hyperloop_save', JSON.stringify(save))
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
    }, { patch, storage })
}

export const readSave = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hyperloop_save')))

// Skips each page's first-visit introduction popup, for tests that aren't about them
export const INTROS_SEEN = {
    ...Object.fromEntries(['cities', 'developments', 'progress', 'board', 'prestige'].map(k => [`hyperloop_${k}_intro_seen`, 'true'])),
    // The once-a-game "first new city" nudge (FirstUnlockModal), which a save with one city and one waiting would get
    hyperloop_first_unlock_nudge: '1',
}

// A terminal well into the game (Rank 33: Hyper-Link, Mail, Global Events and the Shop open), with the popups those features and
// pages would show on a first visit already seen
export const ADVANCED_GAME = {
    patch: { rank: 33, totalCashEarned: 30e6, balance: 5e6, reputation: 500 },
    storage: {
        ...INTROS_SEEN,
        hyperloop_features_announced: JSON.stringify(['hyperlink', 'dailyBonus', 'delays', 'hyperlinkPosting', 'vip', 'emails', 'globalEvents', 'shop']),
        hyperloop_auto_claim_rankups: 'true',
    },
}

// Opens a page from the bottom tabs
export async function openTab(page, name) {
    await page.locator(`.bottomNav .${name}`).first().click()
    await clearPopups(page)
    await expect(page.locator(`.bottomNav .${name}.active`)).toBeVisible()
}

// Every test starts from the new game made in global-setup.js, and fails if the page throws an error. Failing to
// download an image is left out: that depends on the network, not the game.
export const test = base.extend({
    storageState: NEW_GAME_STATE,
    // The saved new game includes the game's one-tab lock and heartbeat, which would make a test's fresh tab think
    // another tab is already running the game ("Already playing"). Cleared on the tab's first load only, so a reload
    // during a test behaves as it does for a player.
    page: async ({ page }, use) => {
        await page.addInitScript(() => {
            if (sessionStorage.getItem('e2e-tab')) return
            sessionStorage.setItem('e2e-tab', '1')
            for (const key of ['hyperloop_active_tab', 'hyperloop_takeover_request', 'hyperloop_heartbeat_at']) localStorage.removeItem(key)
        })
        await use(page)
    },
    pageErrors: [async ({ page }, use) => {
        const errors = []
        page.on('pageerror', e => errors.push(e.message))
        page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()) })
        await use(errors)
        expect(errors, 'errors in the page').toEqual([])
    }, { auto: true }],
})
export { expect }
