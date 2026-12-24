// The Progress page's reward cards still waiting to be claimed: one for each connected city, each country with a connected
// city, each development or upgrade built, and each Prestige upgrade owned. Counted here so the Progress page's "Claim
// all" headers, the Progress tab's count (components/BottomNav.jsx) and the daily goals all agree.
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'
import { secretDevelopments } from 'DevelopmentManager/SecretDevelopments.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_UPGRADES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { readStoredList } from './storedList.js'

export const PROGRESS_REWARDS_KEY = 'hyperloop_progress_rewards'                 // claimed: 'city:X', 'country:X', 'dev:X'
export const PRESTIGE_REWARDS_KEY = 'hyperloop_prestige_upgrade_rewards'         // claimed: 'prestige:id' (kept through a prestige)

// Secret developments too: a card only waits once one is built, and none can be built before it's found
const COLLECTIBLE = new Set([...allDevelopments, ...secretDevelopments, ...allUpgrades].map(d => d.name))

// { cities, countries, developments, total }. The claimed lists are read from storage unless given (the Progress page
// passes its own, which change the moment a card is clicked)
export function waitingRewards({
    purchasedCities = [], purchasedDevelopments = [], purchasedUpgrades = [],
    owns = (id) => PrestigeManager.owns(id),
    claimed = new Set(readStoredList(PROGRESS_REWARDS_KEY)),
    claimedPrestige = new Set(readStoredList(PRESTIGE_REWARDS_KEY)),
} = {}) {
    const countries = new Set(purchasedCities.map(c => c.country).filter(Boolean))
    const built = new Set([...purchasedDevelopments, ...purchasedUpgrades].map(d => d.name).filter(name => COLLECTIBLE.has(name)))
    const counts = {
        cities: purchasedCities.filter(c => !claimed.has('city:' + c.name)).length,
        countries: [...countries].filter(c => !claimed.has('country:' + c)).length,
        developments: [...built].filter(name => !claimed.has('dev:' + name)).length
            + PRESTIGE_UPGRADES.filter(u => owns(u.id) && !claimedPrestige.has('prestige:' + u.id)).length,
    }
    return { ...counts, total: counts.cities + counts.countries + counts.developments }
}
