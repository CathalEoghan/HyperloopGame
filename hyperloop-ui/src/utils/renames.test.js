// Renamed cities and developments (SaveManager.js's RENAMES) come through a load under their new names: in the save itself,
// in the Journal (kept for good, so it can hold names from long before the rename) and for the secret developments.
import { beforeEach, describe, expect, it } from 'vitest'
import { buildSave, loadGame } from 'Managers/SaveManager.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { JOURNAL_KEY, readJournal } from './journal.js'

const writeSave = (edit) => {
    const rank = new RankManager()
    const progression = new ProgressionManager(rank)
    progression.purchasedCities = [allCities.find(c => c.name === 'London')]
    const save = buildSave(progression, rank, 'Test Central', 0)
    edit(save)
    delete save.checksum
    localStorage.setItem('hyperloop_save', JSON.stringify(save))
}
const load = () => {
    const rank = new RankManager()
    const progression = new ProgressionManager(rank)
    loadGame(progression, rank)
    return progression
}

beforeEach(() => localStorage.clear())

describe('renamed items in a save', () => {
    it('come back under their new names', () => {
        writeSave(save => {
            save.purchasedDevelopments = ['Painted Ceramics Store']
            save.unlockedDevelopments = ['Arts and Crafts Store']
            save.developmentBuiltDates = { 'Painted Ceramics Store': '2026-12-01T10:00:00.000Z' }
        })
        const pm = load()
        expect(pm.purchasedDevelopments.map(d => d.name)).toEqual(['Vegan Restaurant'])
        expect(pm.unlockedDevelopments.map(d => d.name)).toContain('Luggage Store')
        expect(pm.developmentBuiltDates['Vegan Restaurant']).toBe('2026-12-01T10:00:00.000Z')
    })

    it('keep a built secret development', () => {
        writeSave(save => { save.purchasedDevelopments = ['Speakeasy'] })
        expect(load().purchasedDevelopments.map(d => d.name)).toEqual(['Speakeasy'])
    })
})

describe('renamed items in the Journal', () => {
    it('move to the new name', () => {
        localStorage.setItem(JOURNAL_KEY, JSON.stringify({
            cities: { Denpasar: { seen: 100, connected: 200 }, London: { seen: 50, connected: 60 } },
            devs: { 'Painted Ceramics Store': { seen: 300, built: 400 } },
        }))
        writeSave(() => {})
        load()
        const j = readJournal()
        expect(j.cities.Bali).toEqual({ seen: 100, connected: 200 })
        expect(j.cities.Denpasar).toBeUndefined()
        expect(j.cities.London).toEqual({ seen: 50, connected: 60 })
        expect(j.devs['Vegan Restaurant']).toEqual({ seen: 300, built: 400 })
        expect(j.devs['Painted Ceramics Store']).toBeUndefined()
    })

    it('keep the earliest time of each when both names are there', () => {
        localStorage.setItem(JOURNAL_KEY, JSON.stringify({
            cities: {},
            devs: { 'Painted Ceramics Store': { seen: 300, built: 400 }, 'Vegan Restaurant': { seen: 250 } },
        }))
        writeSave(() => {})
        load()
        expect(readJournal().devs['Vegan Restaurant']).toEqual({ seen: 250, built: 400 })
    })
})
