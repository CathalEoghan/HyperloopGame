// The Antarctic Peninsula's reward: connecting it - the game's last city - gives the whole Aurora bundle free, once
// per save (the southern lights are what you'd see from there). Any piece already owned is paid back as the Reputation it
// costs in the Shop instead, so nobody who bought Aurora first misses out. The bundle stays on sale in the Shop as well.
// Claimed once and remembered for good (SaveManager's AUX_KEYS and PRESTIGE_KEEP_KEYS): connecting it again on a
// later run gives nothing more.
import { SHOP_BUNDLES } from '../data/shopCatalog.js'
import { readCosmetics, writeCosmetics, bundlePieces, isOwned, withPurchase } from './cosmetics.js'

export const ANTARCTIC_REWARD_KEY = 'hyperloop_antarctic_reward'
export const ANTARCTIC_REWARD_BUNDLE = 'aurora'

export function antarcticRewardClaimed() {
    try { return localStorage.getItem(ANTARCTIC_REWARD_KEY) === '1' } catch { return true }
}

// Gives what's left of the bundle and works out the Reputation for the rest. Returns null if it was claimed already,
// otherwise { given: [names], refunded: [names], reputation } - the caller adds the Reputation (ProgressionManager).
export function claimAntarcticReward() {
    if (antarcticRewardClaimed()) return null
    const bundle = SHOP_BUNDLES.find(b => b.id === ANTARCTIC_REWARD_BUNDLE)
    if (!bundle) return null
    let state = readCosmetics()
    const given = [], refunded = []
    let reputation = 0
    for (const { category, id, item } of bundlePieces(bundle)) {
        // The general theme is just called "Aurora", the bundle's own name: "Aurora theme" reads better in a list
        const name = item.name === bundle.name ? `${item.name} theme` : item.name
        if (isOwned(state, category, id)) { refunded.push(name); reputation += item.cost || 0 }
        else { state = withPurchase(state, category, id); given.push(name) }
    }
    if (given.length) writeCosmetics(state)
    try { localStorage.setItem(ANTARCTIC_REWARD_KEY, '1') } catch { /* storage unavailable */ }
    return { bundle, given, refunded, reputation }
}
