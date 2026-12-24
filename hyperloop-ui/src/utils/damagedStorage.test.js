// Damaged values in the browser's storage: the game keeps what it can use and drops the rest, rather than crashing or
// carrying a broken value along
import { describe, expect, it } from 'vitest'
import { loadGame, buildSave } from 'Managers/SaveManager.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { readSchedule } from './loops.js'

const startedGame = () => {
    const rank = new RankManager()
    const progression = new ProgressionManager(rank)
    progression.purchasedCities = ['London', 'Paris'].map(n => allCities.find(c => c.name === n))
    return buildSave(progression, rank, 'Test Central', 0)
}
const load = save => {
    localStorage.clear()
    localStorage.setItem('hyperloop_save', JSON.stringify(save))
    const rank = new RankManager()
    const progression = new ProgressionManager(rank)
    loadGame(progression, rank)
    return progression
}

describe('a damaged save in storage', () => {
    it('never loads a balance, Reputation or cash earned below zero', () => {
        const pm = load({ ...startedGame(), balance: -500, reputation: -400, totalCashEarned: -1 })
        expect(pm.balance).toBe(0)
        expect(pm.reputation).toBe(0)
        expect(pm.totalCashEarned).toBe(0)
    })

    it('keeps only usable upgrade levels', () => {
        const pm = load({ ...startedGame(), developmentUpgradeLevels: { Pub: 'x', Bakery: null, Cafe: 3, Gym: 11, Spa: 2.5 }, cityLineLevels: { Paris: 'x', Rome: 4 } })
        expect(pm.developmentUpgradeLevels).toEqual({ Cafe: 3 })
        expect(pm.cityLineLevels).toEqual({ Rome: 4 })
    })

    it('keeps the date lists as plain objects, so new dates can be added and saved', () => {
        for (const bad of ['x', [], ['2026-01-01'], 5, true]) {
            const pm = load({ ...startedGame(), cityConnectedDates: bad, developmentBuiltDates: bad })
            expect(pm.cityConnectedDates).toEqual({})
            expect(pm.developmentBuiltDates).toEqual({})
            pm.cityConnectedDates.Paris = '2026-12-16T04:00:00.000Z'
            expect(JSON.parse(JSON.stringify(pm.cityConnectedDates))).toEqual({ Paris: '2026-12-16T04:00:00.000Z' })
        }
        const pm = load({ ...startedGame(), cityConnectedDates: { Paris: '2026-12-01T00:00:00.000Z', London: 7 } })
        expect(pm.cityConnectedDates).toEqual({ Paris: '2026-12-01T00:00:00.000Z' })
    })
})

describe('a damaged day board', () => {
    it('reads back only real entries', () => {
        const entry = { name: 'Paris', time: '09:05', hour: 9, minute: 5, minuteOfDay: 545, gate: 3 }
        localStorage.setItem('departures_test', JSON.stringify([null, entry, {}, 'Paris', { name: 'Rome' }, [1]]))
        expect(readSchedule('departures_test')).toEqual([entry])
    })
})
