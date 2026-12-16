// The figures the "Import this save?" popup shows for the file and for the current game
import { describe, expect, it } from 'vitest'
import { summariseSave, summariseCurrentGame } from './saveSummary.js'

const SAVE = {
    terminalName: ' Other Central ', rank: 62, balance: 184_940_000.7, reputation: 415, createdAt: Date.UTC(2026, 11, 4), timestamp: Date.UTC(2026, 11, 16, 2, 41),
    purchasedCities: ['London', 'Paris', 'Tokyo'], purchasedDevelopments: ['Pub', 'Bakery'], purchasedUpgrades: ['Commemorative Displays', 'Early Retirement'],
}

describe('summariseSave', () => {
    it('reads the headline figures from a file and its extras', () => {
        const s = summariseSave(SAVE, {
            hyperloop_achievements: JSON.stringify(['firstSteps', 'connected', 'firstSteps', 'notARealOne']),
            hyperloop_prestige_history: JSON.stringify([{ rank: 55 }, { rank: 70 }]),
            hyperloop_prestige: JSON.stringify({ points: 3, owned: [] }),
            hyperloop_lifetime_created_at: String(Date.UTC(2026, 5, 1)),
        })
        expect(s).toMatchObject({ terminal: 'Other Central', rank: 62, reputation: 415, cities: 3, home: 'London', achievements: 2, retirements: 2, prestigePoints: 3, started: Date.UTC(2026, 5, 1), savedAt: SAVE.timestamp, hasExtras: true })
        // The two upgrades handed over by rank milestones aren't counted as built
        expect(s.built).toBe(2)
    })

    it('shows nothing it can\'t read, rather than failing', () => {
        const s = summariseSave({ terminalName: 7, rank: '62', balance: 'lots', purchasedCities: 'London', purchasedDevelopments: [null] }, null)
        expect(s).toMatchObject({ terminal: null, rank: null, balance: null, cities: null, home: null, built: null, achievements: null, retirements: null, started: null, hasExtras: false })
        expect(summariseSave(null, null)).toBeNull()
        expect(summariseSave(SAVE, { hyperloop_achievements: '{not json', hyperloop_prestige_history: 5 })).toMatchObject({ achievements: null, retirements: 0 })
    })

    it('reads the current game from storage the same way', () => {
        localStorage.clear()
        localStorage.setItem('hyperloop_save', JSON.stringify(SAVE))
        localStorage.setItem('hyperloop_achievements', JSON.stringify(['firstSteps']))
        expect(summariseCurrentGame()).toMatchObject({ terminal: 'Other Central', rank: 62, achievements: 1, retirements: 0 })
        localStorage.removeItem('hyperloop_save')
        expect(summariseCurrentGame()).toBeNull()
    })
})
