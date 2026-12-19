// Journalist: every entry in the Journal complete - every city connected (which fills in every country) and every
// development, upgrade and Prestige upgrade built. Counted from the Journal's own record, so it spans retirements.
import { beforeEach, describe, expect, it } from 'vitest'
import { ACHIEVEMENT_BY_ID } from 'Managers/AchievementManager/achievements.js'
import { AchievementManager } from 'Managers/AchievementManager/AchievementManager.js'
import { allCities } from '../../../CityManager/CityRegistry'
import { allDevelopments } from '../../../DevelopmentManager/DevelopmentRegistry'
import { allUpgrades } from '../../../UpgradeManager/UpgradeRegistry.js'
import { PRESTIGE_UPGRADES } from '../../../Managers/PrestigeManager/prestigeUpgrades.js'
import { JOURNAL_KEY } from './journal.js'

const pm = { purchasedDevelopments: [], purchasedUpgrades: [], purchasedCities: [], reputation: 0, balance: 0, totalCashEarned: 0, getDevelopmentUpgradeLevel: () => 0 }
const ctx = () => new AchievementManager().buildContext(pm, { rank: 1 })
const journalist = ACHIEVEMENT_BY_ID.journalist
const COUNTRIES = new Set(allCities.map(c => c.country)).size
const DEVS = [...allDevelopments, ...allUpgrades, ...PRESTIGE_UPGRADES].map(d => d.name)
const everything = () => ({
    cities: Object.fromEntries(allCities.map(c => [c.name, { seen: 1, connected: 1 }])),
    devs: Object.fromEntries(DEVS.map(n => [n, { seen: 1, built: 1 }])),
})

describe('Journalist', () => {
    beforeEach(() => localStorage.removeItem(JOURNAL_KEY))

    it("counts the Journal's three tabs together", () => {
        expect(ctx().journalTotal).toBe(allCities.length + COUNTRIES + DEVS.length)
        expect(ctx().journalComplete).toBe(0)
        expect(journalist.check(ctx())).toBe(false)
    })

    it('counts a country once any of its cities is connected, and only seen entries not at all', () => {
        localStorage.setItem(JOURNAL_KEY, JSON.stringify({ cities: { London: { seen: 1, connected: 1 }, Manchester: { seen: 1 } }, devs: { Pub: { seen: 1 } } }))
        expect(ctx().journalComplete).toBe(2)   // London and England
    })

    it('is still locked with one development missing', () => {
        const j = everything(); delete j.devs[DEVS[0]]
        localStorage.setItem(JOURNAL_KEY, JSON.stringify(j))
        expect(ctx().journalComplete).toBe(ctx().journalTotal - 1)
        expect(journalist.check(ctx())).toBe(false)
    })

    it('unlocks with everything complete', () => {
        localStorage.setItem(JOURNAL_KEY, JSON.stringify(everything()))
        expect(journalist.check(ctx())).toBe(true)
    })
})
