import { describe, it, expect } from 'vitest'
import { waitingRewards } from './progressRewards.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'
import { PRESTIGE_UPGRADES } from 'Managers/PrestigeManager/prestigeUpgrades.js'

const cities = [
    { name: 'London', country: 'United Kingdom' },
    { name: 'Manchester', country: 'United Kingdom' },
    { name: 'Lagos', country: 'Nigeria' },
]
const dev = allDevelopments[0], upgrade = allUpgrades[0], prestige = PRESTIGE_UPGRADES[0]
const base = { purchasedCities: cities, purchasedDevelopments: [dev], purchasedUpgrades: [upgrade], owns: id => id === prestige.id }

describe('Progress rewards waiting to be claimed (the Progress tab count)', () => {
    it('counts a card for each city, each country, each development or upgrade, and each Prestige upgrade owned', () => {
        const r = waitingRewards({ ...base, claimed: new Set(), claimedPrestige: new Set() })
        expect(r).toEqual({ cities: 3, countries: 2, developments: 3, total: 8 })
    })

    it('leaves out the ones already claimed', () => {
        const claimed = new Set(['city:London', 'country:Nigeria', 'dev:' + dev.name])
        const r = waitingRewards({ ...base, claimed, claimedPrestige: new Set(['prestige:' + prestige.id]) })
        expect(r).toEqual({ cities: 2, countries: 1, developments: 1, total: 4 })
    })

    it('is nothing for a new terminal with everything claimed', () => {
        expect(waitingRewards({ purchasedCities: [], owns: () => false, claimed: new Set(), claimedPrestige: new Set() }).total).toBe(0)
    })
})
