import { ACHIEVEMENTS, ACHIEVEMENT_IDS, ACHIEVEMENT_BY_ID } from './achievements.js'
import { PrestigeManager } from '../PrestigeManager/PrestigeManager.js'
import { PRESTIGE_UPGRADES } from '../PrestigeManager/prestigeUpgrades.js'
import { allCities } from '../../CityManager/CityRegistry.js'
import { allUpgrades } from '../../UpgradeManager/UpgradeRegistry.js'
import { allDevelopments } from '../../DevelopmentManager/DevelopmentRegistry.js'
import { readLivestreamClicks } from '../PrestigeManager/livestream.js'
import { readFoundSecrets, secretDevelopments } from '../../DevelopmentManager/SecretDevelopments.js'

export const ACHIEVEMENTS_KEY = 'hyperloop_achievements'
export const COUNTERS_KEY = 'hyperloop_achievement_counters'
// Achievements earned but not yet looked at (the red dot on the Achievements page)
export const UNSEEN_KEY = 'hyperloop_achievements_unseen'
// When each achievement was earned ({ id: timestamp }). Only kept from when this was added: older ones have no date.
export const DATES_KEY = 'hyperloop_achievement_dates'

const REGULAR_CITIES = allCities.filter(c => c.continent !== 'Antarctica')
const REGULAR_CONTINENTS = new Set(REGULAR_CITIES.map(c => c.continent)).size
// Upgrades handed out as milestone rewards (or Early Retirement) aren't "constructed" by the player. VIP Pods
// (vipChanceMultiplier) is the Rank 200 milestone's: no city offers it and it is never bought.
export const NOT_BUILT = new Set(['dailyLoginMultiplier', 'terminalAgeBoost', 'workPerAchievement', 'earlyRetirement', 'vipChanceMultiplier'])
// One Advertising Campaign upgrade for each country: Universal Brand wants them all
// The Journal's entries (hyperloop-ui/src/components/JournalModal.jsx), for Journalist: every city, every country (filled in
// once any of its cities is connected) and every development, upgrade and Prestige upgrade
const JOURNAL_KEY = 'hyperloop_journal'
const JOURNAL_COUNTRIES = [...new Set(allCities.map(c => c.country))]
const JOURNAL_DEV_NAMES = [...allDevelopments, ...allUpgrades, ...PRESTIGE_UPGRADES].map(d => d.name)
const JOURNAL_TOTAL = allCities.length + JOURNAL_COUNTRIES.length + JOURNAL_DEV_NAMES.length
// How many of the Journal's entries are complete: a city connected, a country with a city connected, a development built
// (also the share card's "Journal x / y", components/ShareCardModal.jsx)
export const JOURNAL_ENTRY_TOTAL = JOURNAL_TOTAL
export function journalComplete() {
    let j = null
    try { j = JSON.parse(localStorage.getItem(JOURNAL_KEY)) } catch { j = null }
    const cities = (j && typeof j.cities === 'object' && j.cities) || {}, devs = (j && typeof j.devs === 'object' && j.devs) || {}
    const cityDone = name => !!cities[name]?.connected
    return allCities.filter(c => cityDone(c.name)).length
        + JOURNAL_COUNTRIES.filter(country => allCities.some(c => c.country === country && cityDone(c.name))).length
        + JOURNAL_DEV_NAMES.filter(name => !!devs[name]?.built).length
}
const AD_CAMPAIGN_TOTAL = allUpgrades.filter(u => u.effectType === 'countryAdvertisingBoost').length

// Unlocked achievements and running totals (Work presses, farewells). Stored apart from the run, so a prestige
// keeps them: an achievement is earned once, for good.
export class AchievementManager {
    constructor() {
        this.unlocked = new Set()
        this.counters = {}
        this.unseen = new Set()
        this.dates = {}
        this.load()
    }

    load() {
        try {
            const list = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY))
            if (Array.isArray(list)) this.unlocked = new Set(list.filter(id => ACHIEVEMENT_IDS.has(id)))
        } catch { /* nothing saved yet */ }
        // Even More Diverse used to be 50 countries, and More Diverse is now the 50-country one: anyone who has the
        // first earned the second. It gets a red dot, so they see it.
        const needsMoreDiverse = this.unlocked.has('evenMoreDiverse') && !this.unlocked.has('moreDiverse')
        if (needsMoreDiverse) this.unlocked.add('moreDiverse')
        try {
            const list = JSON.parse(localStorage.getItem(UNSEEN_KEY))
            if (Array.isArray(list)) this.unseen = new Set(list.filter(id => this.unlocked.has(id)))
        } catch { /* nothing saved yet */ }
        try {
            const c = JSON.parse(localStorage.getItem(COUNTERS_KEY))
            if (c && typeof c === 'object' && !Array.isArray(c)) {
                Object.entries(c).forEach(([k, v]) => { if (Number.isFinite(v) && v >= 0) this.counters[k] = Math.floor(v) })
            }
        } catch { /* nothing saved yet */ }
        try {
            const d = JSON.parse(localStorage.getItem(DATES_KEY))
            if (d && typeof d === 'object' && !Array.isArray(d)) {
                Object.entries(d).forEach(([id, at]) => { if (this.unlocked.has(id) && Number.isFinite(at)) this.dates[id] = at })
            }
        } catch { /* nothing saved yet */ }
        if (needsMoreDiverse) { this.unseen.add('moreDiverse'); this.save() }
    }

    save() {
        try {
            localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify([...this.unlocked]))
            localStorage.setItem(COUNTERS_KEY, JSON.stringify(this.counters))
            localStorage.setItem(UNSEEN_KEY, JSON.stringify([...this.unseen]))
            localStorage.setItem(DATES_KEY, JSON.stringify(this.dates))
        } catch { /* storage full */ }
    }

    has(id) { return this.unlocked.has(id) }

    get count() { return this.unlocked.size }

    isUnseen(id) { return this.unseen.has(id) }

    // When it was earned (a timestamp), or null for one earned before dates were kept
    unlockedAt(id) { return this.dates[id] ?? null }

    get unseenCount() { return this.unseen.size }

    // The player has looked at this achievement: its red dot goes. Returns true if there was one.
    markSeen(id) {
        if (!this.unseen.delete(id)) return false
        this.save()
        return true
    }

    // Every new achievement looked at at once. Returns how many there were.
    markAllSeen() {
        const n = this.unseen.size
        if (!n) return 0
        this.unseen.clear()
        this.save()
        return n
    }

    // Unlocks one achievement. Returns true if it is new.
    unlock(id) {
        if (!ACHIEVEMENT_IDS.has(id) || this.unlocked.has(id)) return false
        this.unlocked.add(id)
        this.unseen.add(id)
        this.dates[id] = Date.now()
        this.save()
        return true
    }

    counter(name) { return this.counters[name] || 0 }

    addCounter(name, n = 1) {
        this.counters[name] = this.counter(name) + n
        this.save()
    }

    // Keeps the larger of the stored value and this one (a best, like the highest rank reached)
    raiseCounter(name, value) {
        if (!Number.isFinite(value) || value <= this.counter(name)) return
        this.counters[name] = Math.floor(value)
        this.save()
    }

    // A day for a "days in a row" total (Old Reliable: press conferences): by the computer's calendar date, once a day.
    // The day after the last one carries the run on; any other day starts it again at 1 - a missed day, and a clock
    // turned back too (so winding it about can't build a run, and a wrong date put right doesn't freeze the run until
    // that date comes round). Keeps the longest run as `<name>Best`.
    recordDayInARow(name, now = new Date()) {
        const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000)
        const last = this.counters[`${name}Last`]
        if (last === day) return this.counter(name)
        this.counters[name] = last === day - 1 ? this.counter(name) + 1 : 1
        this.counters[`${name}Last`] = day
        if (this.counter(name) > this.counter(`${name}Best`)) this.counters[`${name}Best`] = this.counter(name)
        this.save()
        return this.counter(name)
    }

    // Start a running total from a value the game already knew (the farewell count of a game from before achievements).
    seedCounter(name, value) {
        if (name in this.counters || !Number.isFinite(value) || value <= 0) return
        this.counters[name] = Math.floor(value)
        this.save()
    }

    // A snapshot of the game for the state achievements. `extra.activeLoopKm` lists the length of every loop
    // travelling right now, which only the game screen knows; `extra.bundlesOwned` / `extra.bundlesTotal` are the Shop
    // bundles owned and on sale, and `extra.bundleEquipped` / `extra.featuredEquipped` whether a whole bundle (not Classic)
    // and this month's featured one are equipped (App.jsx, from utils/cosmetics.js - the Shop's catalogue isn't this
    // folder's to read). `extra.globalEventsMine` is the Global Events on now in the cities earning for the terminal
    // ({ type, multiplier } each; empty before the feature opens).
    buildContext(progressionManager, rankManager, extra = {}) {
        const prestige = new PrestigeManager()
        const categories = {}
        let builds = 0
        const count = item => { builds++; categories[item.category] = (categories[item.category] || 0) + 1 }
        progressionManager.purchasedDevelopments.forEach(count)
        progressionManager.purchasedUpgrades.forEach(u => { if (!NOT_BUILT.has(u.effectType)) count(u) })
        let likes = 0
        // The Manager's own posts (ids starting mgr_) don't count: liking yourself earns nothing
        try { likes = (JSON.parse(localStorage.getItem('hyperloop_hyperlink_liked')) || []).filter(id => !String(id).startsWith('mgr_')).length } catch { likes = 0 }
        // Every general theme id the player owns from the Shop (bought individually or as part of a bundle -
        // either way it ends up in this same 'generalTheme:<id>' list, see utils/cosmetics.js), for achievements
        // like I Wanna Be a Rockstar that want a theme purchased rather than currently equipped.
        let ownedThemes = []
        try {
            const owned = JSON.parse(localStorage.getItem('hyperloop_cosmetics'))?.owned
            if (Array.isArray(owned)) ownedThemes = owned.filter(k => typeof k === 'string' && k.startsWith('generalTheme:')).map(k => k.slice('generalTheme:'.length))
        } catch { ownedThemes = [] }
        const cities = progressionManager.purchasedCities
        // Everything built, by name (developments and upgrades alike)
        const builtNames = [
            ...progressionManager.purchasedDevelopments.map(d => d.name),
            ...progressionManager.purchasedUpgrades.filter(u => !NOT_BUILT.has(u.effectType)).map(u => u.name),
        ]
        const loopKm = extra.activeLoopKm || []
        return {
            cities: cities.length,
            regularConnected: cities.filter(c => c.continent !== 'Antarctica').length,
            regularTotal: REGULAR_CITIES.length,
            secretConnected: cities.some(c => c.continent === 'Antarctica'),
            countries: new Set(cities.map(c => c.country)).size,
            continents: new Set(cities.map(c => c.continent).filter(c => c !== 'Antarctica')).size,
            continentsTotal: REGULAR_CONTINENTS,
            cityNames: cities.map(c => c.name),
            // The run's home city: the first city connected (Nom Nom Nomsk, Costa del Nuuk, Czech Mate)
            homeCity: cities[0]?.name ?? null,
            // Any Food development upgraded all the way to its top level (10)
            maxedFood: progressionManager.purchasedDevelopments.some(d => d.category === 'Food' && progressionManager.getDevelopmentUpgradeLevel(d) >= 10),
            positiveEvents: this.counter('positiveEvents'),
            negativeEvents: this.counter('negativeEvents'),
            // Runs ended by retiring (the Past Runs list), for Groundhog Day
            retirements: PrestigeManager.getHistory().length,
            reputation: progressionManager.reputation,
            dailyBonus: this.counter('dailyBonus'),
            // Daily press conferences finished (every question answered or skipped), and those with all 30 Reputation
            pressConferences: this.counter('pressConferences'),
            perfectPressConferences: this.counter('perfectPressConferences'),
            // Email requests fulfilled, ever (counted in App.jsx when a request is met in time)
            emailsFulfilled: this.counter('emailsFulfilled'),
            devUpgrades: this.counter('devUpgrades'),
            cityUpgrades: this.counter('cityUpgrades'),
            citiesAndDevUpgrades: this.counter('devUpgrades') + this.counter('cityUpgrades'),
            builds,
            builtNames,
            ownedThemes,
            // Without the Shop's figures (a caller that didn't pass them) the total is 0, so Cart Blanche can't unlock
            bundlesOwned: extra.bundlesOwned ?? 0,
            bundlesTotal: extra.bundlesTotal ?? 0,
            bundleEquipped: !!extra.bundleEquipped,
            featuredEquipped: !!extra.featuredEquipped,
            shopPreviews: this.counter('shopPreviews'),
            globalEventsMine: extra.globalEventsMine || [],
            // Reputation from Global Event Campaigns, ever (App.jsx globalEventsExperienceTick)
            campaignReputation: this.counter('campaignReputation'),
            pressConferenceDaysBest: this.counter('pressConferenceDaysBest'),
            // The hour on the computer's clock, 0-23 (Night Owl)
            hour: (extra.now ?? new Date()).getHours(),
            adCampaignsOwned: progressionManager.purchasedUpgrades.filter(u => u.effectType === 'countryAdvertisingBoost').length,
            adCampaignsTotal: AD_CAMPAIGN_TOTAL,
            passengers: this.counter('passengers'),
            playtime: this.counter('playtime'),
            longestLoopKm: loopKm.length ? Math.max(...loopKm) : 0,
            shortestLoopKm: loopKm.length ? Math.min(...loopKm) : null,
            categories,
            rank: rankManager.rank,
            balance: progressionManager.balance,
            // Cash actually earned this run (not the starting balance, Sign-On Bonus or refunds, and since Government Grants'
            // XP was split out, not that either)
            runCashEarned: progressionManager.totalCashEarned,
            likes,
            // The Manager's own Hyper-Link posts, ever
            posts: this.counter('posts'),
            farewells: this.counter('farewells'),
            greetings: this.counter('greetings'),
            farewellsAndGreetings: this.counter('farewells') + this.counter('greetings'),
            work: this.counter('work'),
            // Global Events in the player's connected cities, ever (App.jsx globalEventsExperienceTick)
            positiveGlobalEvents: this.counter('positiveGlobalEvents'),
            negativeGlobalEvents: this.counter('negativeGlobalEvents'),
            globalEvents: this.counter('positiveGlobalEvents') + this.counter('negativeGlobalEvents'),
            // Work presses in this run only (cleared by a new game or a prestige). Best P.A. Ever's automatic presses count
            // too, since this is the Livestream click counter, so Couch Potato needs Best P.A. Ever switched off
            runWork: readLivestreamClicks(),
            prestigeEarned: prestige.points > 0 || prestige.owned.length > 0 || PrestigeManager.getHistory().length > 0,
            prestigeOwned: prestige.owned.length,
            prestigeTotal: PRESTIGE_UPGRADES.length,
            journalComplete: journalComplete(),
            journalTotal: JOURNAL_TOTAL,
            // Secret developments found, ever, and how many there are (Password Please, Insider)
            secretsFound: readFoundSecrets().length,
            secretsTotal: secretDevelopments.length,
        }
    }

    // Runs every state achievement against the game. Returns the ids unlocked just now.
    evaluate(progressionManager, rankManager, extra = {}) {
        const ctx = this.buildContext(progressionManager, rankManager, extra)
        const fresh = []
        ACHIEVEMENTS.forEach(a => {
            if (a.check && !this.unlocked.has(a.id) && a.check(ctx)) { this.unlocked.add(a.id); this.unseen.add(a.id); this.dates[a.id] = Date.now(); fresh.push(a.id) }
        })
        if (fresh.length) this.save()
        return fresh
    }

    static byId(id) { return ACHIEVEMENT_BY_ID[id] }
}
