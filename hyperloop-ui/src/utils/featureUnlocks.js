// Features that open up as the player ranks up, so a new terminal isn't handed everything at once.
// A feature stays open once it has been reached: retiring back to Rank 1 never takes Hyper-Link, Mail or the Shop away
// again (every past run in the prestige history counts as a rank reached).
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'

// In the order they open. `title` and `text` are what the "You've unlocked..." popup says; `name` is the short name used
// when several open at once (with `text` as its tooltip). A `silent` one opens with no popup and isn't named on the XP bar
// as the next reward: delays aren't a treat to look forward to, so they just start happening (the first one says so).
export const FEATURES = [
    { id: 'hyperlink', rank: 3, name: 'Hyper-Link', title: "You've unlocked Hyper-Link!", text: 'Read what passengers are posting about your terminal!' },
    { id: 'journal', rank: 4, name: 'Journal', title: "You've unlocked the Journal!", text: 'Every city, country and development you come across is recorded in it, for good: even retiring keeps it. Open it from the top bar to look up facts and plan which cities to pick.' },
    { id: 'dailyBonus', rank: 5, name: 'Daily Bonus', title: "You've unlocked the Daily Bonus feature!", text: 'Check in every day for extra cash, and attend the daily press conference for Reputation!' },
    { id: 'delays', rank: 8, silent: true, name: 'Delays', title: "You've unlocked the Delays feature!", text: "It's uncommon, but now some arriving and departing loops can get delayed!" },
    { id: 'hyperlinkPosting', rank: 10, name: 'Hyper-Link posting', title: "You've unlocked the Hyper-Link posting feature!", text: 'Post from your own Hyper-Link account for extra Reputation! Careful though - not every post gets the attention you want.' },
    { id: 'vip', rank: 12, name: 'VIP passengers', title: "You've unlocked the VIP passengers feature!", text: 'Now and then a VIP passes through your terminal. Give them a farewell or greeting for 5x the usual Reputation!' },
    { id: 'emails', rank: 15, name: 'Emails', title: "You've unlocked Emails!", text: 'Tackle up to three requests a day to earn extra Reputation!' },
    { id: 'globalEvents', rank: 18, name: 'Global Events', title: "You've unlocked Global Events!", text: '25 events are always happening in cities around the world. Each one boosts or cuts that city\'s income while it lasts, and a boost in one of your scheduled cities brings in Reputation too, so keep an eye out for them!' },
    { id: 'shop', rank: 20, name: 'Shop', title: "You've unlocked the Shop!", text: 'Spend your additional Reputation on cool cosmetics!' },
    { id: 'prestige', rank: 40, name: 'Prestige', title: "You've unlocked the Prestige tab!", text: 'Retire at Rank 50 to start spending your Prestige Points.' },
]
const BY_ID = Object.fromEntries(FEATURES.map(f => [f.id, f]))

// The highest rank this save has ever reached: this run's, or any finished run's
export function highestRankReached(currentRank) {
    const past = PrestigeManager.getHistory().map(r => Number(r.rank) || 0)
    return Math.max(currentRank || 0, ...past)
}

export function isFeatureUnlocked(id, currentRank) {
    const feature = BY_ID[id]
    return !feature || highestRankReached(currentRank) >= feature.rank
}

// Which features have had their popup. Kept apart from the run (a retire keeps it, Delete Save clears it: SaveManager's
// SETTINGS_KEYS). A save that has never had it - one from before this existed, or a brand-new game - starts with
// everything it has already reached counted as announced, so nobody gets a pile of popups for features they've been using.
export const FEATURES_ANNOUNCED_KEY = 'hyperloop_features_announced'

function readAnnounced() {
    try {
        const list = JSON.parse(localStorage.getItem(FEATURES_ANNOUNCED_KEY))
        return Array.isArray(list) ? new Set(list) : null
    } catch { return null }
}

// The features just reached that haven't been announced yet (marked announced as they're returned). The tick asks every
// second, so nothing is read or written unless the rank has changed since the last time.
let lastRankChecked = null
export function takeNewlyUnlocked(currentRank) {
    if (currentRank === lastRankChecked) return []
    lastRankChecked = currentRank
    const reached = FEATURES.filter(f => highestRankReached(currentRank) >= f.rank)
    let announced = readAnnounced()
    const fresh = announced ? reached.filter(f => !announced.has(f.id) && !f.silent) : []
    if (!announced) announced = new Set()
    reached.forEach(f => announced.add(f.id))
    try { localStorage.setItem(FEATURES_ANNOUNCED_KEY, JSON.stringify([...announced])) } catch { /* storage full */ }
    return fresh
}
