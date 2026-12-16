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

describe('Other extras in an imported save', () => {
    const importWith = async (aux) => {
        const rank = new RankManager()
        const progression = new ProgressionManager(rank)
        progression.purchasedCities = [allCities.find(c => c.name === 'London')]
        const save = buildSave(progression, rank, 'Imported Central', 0)
        await importSave(new Blob([JSON.stringify({ ...save, _aux: aux })]))
    }

    it('keeps the press corps, the cameo face, the profile-picture rotation and the first-unlock flag', async () => {
        const aux = {
            hyperloop_press_corps: JSON.stringify([{ id: 'pc1', name: 'Orville Dyer', gender: 'm', outlet: 'The Daily Loop', look: 2 }]),
            hyperloop_press_cameo_look: '3',
            hyperloop_hyperlink_pfp_shown: JSON.stringify({ male_12: 1797388717302, female_3: 1797388000000 }),
            hyperloop_first_unlock_nudge: '1',
        }
        await importWith(aux)
        Object.entries(aux).forEach(([k, v]) => expect(localStorage.getItem(k)).toBe(v))
    })

    it('still skips them when they are damaged', async () => {
        Object.keys(localStorage).forEach(k => localStorage.removeItem(k))
        await importWith({
            hyperloop_press_corps: JSON.stringify([null]),
            hyperloop_press_cameo_look: '"a"',
            hyperloop_hyperlink_pfp_shown: JSON.stringify({ male_12: 'soon' }),
            hyperloop_first_unlock_nudge: '"yes"',
        })
        ;['hyperloop_press_corps', 'hyperloop_press_cameo_look', 'hyperloop_hyperlink_pfp_shown', 'hyperloop_first_unlock_nudge']
            .forEach(k => expect(localStorage.getItem(k)).toBeNull())
    })

    it("forgets which features this browser's old game had announced", async () => {
        localStorage.setItem('hyperloop_features_announced', JSON.stringify(['hyperlink', 'dailyBonus']))
        await importWith({})
        expect(localStorage.getItem('hyperloop_features_announced')).toBeNull()
    })
})
