// Features that open up as the player ranks up, so a new terminal isn't handed everything at once.
// A feature stays open once it has been reached: retiring back to Rank 1 never takes Hyper-Link, Mail or the Shop away
// again (every past run in the prestige history counts as a rank reached).
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'

// In the order they open. `title` and `text` are what the "You've unlocked..." popup says; `name` is the short name used
// when several open at once (with `text` as its tooltip).
export const FEATURES = [
    { id: 'hyperlink', rank: 3, name: 'Hyper-Link', title: "You've unlocked Hyper-Link!", text: 'Read what passengers are posting about your terminal!' },
    { id: 'dailyBonus', rank: 5, name: 'Daily Bonus', title: "You've unlocked the Daily Bonus feature!", text: 'Check in every day to earn some extra cash for your terminal!' },
    { id: 'delays', rank: 8, name: 'Delays', title: "You've unlocked the Delays feature!", text: "It's uncommon, but now some arriving and departing loops can get delayed!" },
    { id: 'hyperlinkPosting', rank: 10, name: 'Hyper-Link posting', title: "You've unlocked the Hyper-Link posting feature!", text: 'You can now post to your own Hyper-Link account for extra Reputation! Just be careful - not every post will get the attention you want!' },
    { id: 'vip', rank: 12, name: 'VIP passengers', title: "You've unlocked the VIP passengers feature!", text: 'Sometimes, a celebrity will transit through your terminal. Say farewell to them as they leave to gain a big Reputation bonus!' },
    { id: 'emails', rank: 15, name: 'Emails', title: "You've unlocked Emails!", text: 'Tackle three different requests every day to earn extra Reputation!' },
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
    const fresh = announced ? reached.filter(f => !announced.has(f.id)) : []
    if (!announced) announced = new Set()
    reached.forEach(f => announced.add(f.id))
    try { localStorage.setItem(FEATURES_ANNOUNCED_KEY, JSON.stringify([...announced])) } catch { /* storage full */ }
    return fresh
}
