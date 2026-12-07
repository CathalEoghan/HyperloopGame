// Starts one new game through the real opening screens (terminal name, home city, manager name) and saves the browser
// storage it leaves behind, so every test can begin from a fresh game without playing the opening again.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { NEW_GAME_STATE, TERMINAL_NAME, MANAGER_NAME, playOpening } from './helpers.js'

export default async function globalSetup(config) {
    const { baseURL } = config.projects[0].use
    const browser = await chromium.launch()
    const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } })
    await playOpening(page, { terminalName: TERMINAL_NAME, managerName: MANAGER_NAME, homeCity: 'London' })
    mkdirSync(dirname(NEW_GAME_STATE), { recursive: true })
    await page.context().storageState({ path: NEW_GAME_STATE })
    await browser.close()
}
