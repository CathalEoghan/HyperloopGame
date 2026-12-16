// A few headline figures from a save, for the "Import this save?" popup (components/ImportSaveModal.jsx): the file being
// imported and the game it would replace, side by side. Works from the stored form of both - the file's save object and
// its `_aux` extras, or the browser's own save and extras - so the two are read exactly the same way. Anything missing or
// damaged comes back null and is shown as a dash, never as a crash: the file hasn't been checked properly yet at this point.
import { ACHIEVEMENT_IDS } from 'Managers/AchievementManager/achievements.js'
import { NOT_BUILT } from 'Managers/AchievementManager/AchievementManager.js'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'

const UPGRADE_EFFECT = Object.fromEntries(allUpgrades.map(u => [u.name, u.effectType]))
const num = v => (Number.isFinite(v) ? v : null)
const parse = text => { try { return JSON.parse(text) } catch { return undefined } }
const names = list => (Array.isArray(list) ? list.filter(n => typeof n === 'string') : null)

// `save`: the save object. `aux`: { key: stored text } for the extras, or null when the file has none (an export from
// before extras were included).
export function summariseSave(save, aux) {
    if (!save || typeof save !== 'object') return null
    const cities = names(save.purchasedCities)
    const developments = names(save.purchasedDevelopments)
    const upgrades = names(save.purchasedUpgrades)
    // Built the same way the achievements count them: developments, and upgrades other than the ones handed over by
    // rank milestones
    const built = developments && upgrades ? developments.length + upgrades.filter(n => !NOT_BUILT.has(UPGRADE_EFFECT[n])).length : null
    const extra = key => (aux && typeof aux[key] === 'string' ? parse(aux[key]) : undefined)
    const achievements = extra('hyperloop_achievements')
    const history = extra('hyperloop_prestige_history')
    const prestige = extra('hyperloop_prestige')
    const started = num(extra('hyperloop_lifetime_created_at')) ?? num(save.createdAt)
    return {
        terminal: typeof save.terminalName === 'string' && save.terminalName.trim() ? save.terminalName.trim() : null,
        rank: num(save.rank),
        balance: num(save.balance),
        reputation: num(save.reputation),
        cities: cities ? cities.length : null,
        home: cities?.[0] ?? null,
        built,
        achievements: Array.isArray(achievements) ? new Set(achievements.filter(id => ACHIEVEMENT_IDS.has(id))).size : null,
        achievementsTotal: ACHIEVEMENT_IDS.size,
        retirements: Array.isArray(history) ? history.length : aux ? 0 : null,
        prestigePoints: num(prestige?.points) ?? (aux ? 0 : null),
        started: started && started > 0 ? started : null,
        savedAt: num(save.timestamp),
        hasExtras: !!aux,
    }
}

// The game in this browser right now, read from storage (save it first, so it's up to date)
export function summariseCurrentGame(saveKey = 'hyperloop_save') {
    const save = parse(localStorage.getItem(saveKey))
    const aux = {}
    for (const key of ['hyperloop_achievements', 'hyperloop_prestige_history', 'hyperloop_prestige', 'hyperloop_lifetime_created_at']) {
        const value = localStorage.getItem(key)
        if (value !== null) aux[key] = value
    }
    return summariseSave(save, aux)
}
