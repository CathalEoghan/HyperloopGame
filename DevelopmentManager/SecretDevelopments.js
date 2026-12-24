// Secret developments: built like any other, but no city unlocks them. Each is found by doing something in the game (see
// how below), and once found it stays found for good - a retire keeps the list (SaveManager's PRESTIGE_KEEP_KEYS) and every
// new run puts it back in Ready to develop. Until then nothing gives one away: they aren't in allDevelopments, so the
// Development page, the Journal and the Progress page leave them out of their lists and totals, and a search can't find them.
import { speakeasy } from './Speakeasy.js'
import { newsagent } from './Newsagent.js'
import { poolHall } from './PoolHall.js'
import { boardGameCafe } from './BoardGameCafe.js'
import { twentyFourHourDiner } from './TwentyFourHourDiner.js'

export const SECRET_DEVELOPMENTS_KEY = 'hyperloop_secret_developments'

export const secretDevelopments = [speakeasy, newsagent, poolHall, boardGameCafe, twentyFourHourDiner]

// How each is found, as the Journal tells it once it has been (where it would name the city that unlocks a development)
export const SECRET_HOW = {
    'Speakeasy': 'A secret: found by giving the password, "swordfish", in a search box',
    'Newsagent': 'A secret: found by tapping the announcement ticker three times in a row',
    'Pool Hall': 'A secret: found by clicking the globe beside Cardiff\'s "Did you know?" in the Journal',
    'Board Game Café': 'A secret: found by re-rolling a rank-up\'s cities five times',
    '24-Hour Diner': 'A secret: found by playing between 3am and 4am',
}

// What the player did to find it, as its popup says ("Unlocked by: ...")
export const SECRET_UNLOCKED_BY = {
    'Speakeasy': 'Typed the secret password',
    'Newsagent': 'Tapped the Announcement Ticker 3 times',
    'Pool Hall': 'Clicked Cardiff\'s "Did you know?" globe',
    'Board Game Café': 'Re-rolled 5 times in one rank-up',
    '24-Hour Diner': 'Played between 3am and 4am',
}

// The Board Game Café: this many re-rolls of one rank-up's offer of cities (the free re-roll counts too)
export const BOARD_GAME_CAFE_REROLLS = 5
// The 24-Hour Diner: the game open during this hour of the player's own clock (3 = 3:00 to 3:59am)
export const DINER_HOUR = 3

const NAMES = new Set(secretDevelopments.map(d => d.name))
export const isSecretDevelopment = name => NAMES.has(name)

// The names found so far (only ones the game still has)
export function readFoundSecrets() {
    try {
        const list = JSON.parse(localStorage.getItem(SECRET_DEVELOPMENTS_KEY))
        return Array.isArray(list) ? [...new Set(list.filter(n => NAMES.has(n)))] : []
    } catch { return [] }
}

export const foundSecretDevelopments = () => {
    const found = new Set(readFoundSecrets())
    return secretDevelopments.filter(d => found.has(d.name))
}

// Notes one as found. True the first time, false if it already was (or isn't a secret)
export function markSecretFound(name) {
    if (!NAMES.has(name)) return false
    const found = readFoundSecrets()
    if (found.includes(name)) return false
    found.push(name)
    try { localStorage.setItem(SECRET_DEVELOPMENTS_KEY, JSON.stringify(found)) } catch { /* storage full: found again next time */ }
    return true
}

// Puts every found secret that this run hasn't built, isn't building and hasn't already got back on the unlocked list.
// Returns the ones it added.
export function unlockFoundSecrets(progressionManager) {
    const has = list => d => (list || []).some(x => x.name === d.name)
    return foundSecretDevelopments().filter(d => {
        if (has(progressionManager.purchasedDevelopments)(d) || has(progressionManager.developmentsUnderConstruction)(d)
            || has(progressionManager.unlockedDevelopments)(d)) return false
        progressionManager.unlockReward(d)
        return true
    })
}

// What a part of the game sends when the player does the thing that finds a secret ({ detail: its name }); App.jsx listens
export const SECRET_FOUND_EVENT = 'hyperloop:secret-development'
