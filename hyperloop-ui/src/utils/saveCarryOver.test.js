// What Global Events keep in the browser (which events the player has seen, and the income they've made and cost)
// survives a retire and comes across with an imported save, and a new game starts without it.
import { describe, expect, it } from 'vitest'
import { startPrestigeRun, clearGameState, buildSave, importSave } from 'Managers/SaveManager.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { allCities } from 'CityManager/CityRegistry.js'

const KEYS = ['hyperloop_global_events_seen', 'hyperloop_lifetime_event_income_gained', 'hyperloop_lifetime_event_income_lost']
const T0 = String(Date.UTC(2027, 2, 1, 9, 30))

// Node has no FileReader; importSave only needs readAsText and onload
globalThis.FileReader ??= class {
    readAsText(blob) { blob.text().then(result => this.onload({ target: { result } }), err => this.onerror?.(err)) }
}

describe('Global Events in the save', () => {
    it('are kept through a retire', () => {
        KEYS.forEach(k => localStorage.setItem(k, T0))
        startPrestigeRun('Test Central', 'London')
        KEYS.forEach(k => expect(localStorage.getItem(k)).toBe(T0))
    })

    it('are cleared for a brand-new game', () => {
        KEYS.forEach(k => localStorage.setItem(k, T0))
        clearGameState()
        KEYS.forEach(k => expect(localStorage.getItem(k)).toBeNull())
    })

    it('come across with an imported save, replacing this game\'s', async () => {
        const rank = new RankManager()
        const progression = new ProgressionManager(rank)
        progression.purchasedCities = [allCities.find(c => c.name === 'London')]
        const save = buildSave(progression, rank, 'Imported Central', 0)
        const file = new Blob([JSON.stringify({ ...save, _aux: Object.fromEntries(KEYS.map(k => [k, T0])) })])
        KEYS.forEach(k => localStorage.setItem(k, '1'))
        await importSave(file)
        KEYS.forEach(k => expect(localStorage.getItem(k)).toBe(T0))
    })
})
