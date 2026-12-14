// How Global Events reach the money: an event multiplies its own city's income and nothing else, the home terminal
// earns nothing from one, the time the game was closed is paid at the events that were on then, and the feature only
// opens at Rank 18 (and stays open after a retire).
import { beforeEach, describe, expect, it } from 'vitest'
import { ensureGlobalEvents, currentGlobalEvents, globalEventAt, resetGlobalEventsCache } from './globalEvents.js'
import { isFeatureUnlocked } from './featureUnlocks.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { EconomyManager } from 'Managers/EconomyManager/EconomyManager.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { AchievementManager } from 'Managers/AchievementManager/AchievementManager.js'

const HOUR = 3600000
const DAY = 24 * HOUR
const T0 = Date.UTC(2027, 2, 1, 9, 30)
const CITY = Object.fromEntries(allCities.map(c => [c.name, c]))

// A terminal with its home city and a few connections, every connection on the timetable
function makeEconomy(names) {
    const progression = new ProgressionManager(new RankManager())
    const economy = new EconomyManager(progression)
    progression.purchasedCities = names.map(n => CITY[n])
    economy.isCityEarning = c => c.name !== names[0] && names.includes(c.name)
    return economy
}

// An event on at T0 in a city the game has, of the kind asked for (a boost or a cut)
function eventAtT0(boost) {
    return currentGlobalEvents(ensureGlobalEvents(T0), T0).find(e => CITY[e.city] && (boost ? e.multiplier > 1 : e.multiplier < 1))
}

beforeEach(() => resetGlobalEventsCache())

describe('a city\'s income', () => {
    it('shows a cut as a × line in the breakdown, like a boost, and multiplies the whole total by it', () => {
        for (const boost of [true, false]) {
            const event = eventAtT0(boost)
            const economy = makeEconomy(['London', event.city])
            economy._now = () => new Date(T0)
            const city = CITY[event.city]
            const before = economy.getCityBoostBreakdown(city).totalBoost
            economy.cityEventAt = (name, ms) => globalEventAt(ensureGlobalEvents(T0), name, ms)
            const { lines, totalBoost } = economy.getCityBoostBreakdown(city)
            expect(lines).toContain(`${event.name}: ×${String(+event.multiplier.toFixed(2))}`)
            expect(1 + totalBoost).toBeCloseTo((1 + before) * event.multiplier, 6)
        }
    })

    it('is multiplied by an event on in that city, and only that city', () => {
        for (const boost of [true, false]) {
            const event = eventAtT0(boost)
            const other = ['Tokyo', 'Lagos', 'Lima'].find(n => !currentGlobalEvents(ensureGlobalEvents(T0), T0).some(e => e.city === n))
            const economy = makeEconomy(['London', event.city, other])
            economy._now = () => new Date(T0)
            const before = [event.city, other].map(n => economy.calculateCityIncome(CITY[n]))
            economy.cityEventAt = (name, ms) => globalEventAt(ensureGlobalEvents(T0), name, ms)
            const after = [event.city, other].map(n => economy.calculateCityIncome(CITY[n]))
            expect(economy.getCityEvent(CITY[event.city])?.type).toBe(event.type)
            expect(after[0] / before[0]).toBeCloseTo(event.multiplier, 5)
            expect(after[1]).toBe(before[1])
        }
    })

    it('in the home terminal stays at nothing whatever event is on there', () => {
        const event = eventAtT0(true)
        const economy = makeEconomy([event.city, 'Tokyo'])
        economy._now = () => new Date(T0)
        economy.cityEventAt = (name, ms) => globalEventAt(ensureGlobalEvents(T0), name, ms)
        expect(economy.getCityEvent(CITY[event.city])).not.toBeNull()
        expect(economy.calculateCityEarning(CITY[event.city])).toBe(0)
    })
})

describe('the time the game was closed', () => {
    it('is paid at the event while it was on, and normally after it ended', () => {
        const state = ensureGlobalEvents(T0)
        // a big boost that ended in the few days before T0
        let event = null
        for (let t = T0 - 2 * HOUR; t > T0 - 6 * DAY && !event; t -= HOUR) {
            event = currentGlobalEvents(state, t).find(e => e.multiplier >= 2 && e.end < T0 - HOUR && CITY[e.city])
        }
        const economy = makeEconomy(['London', event.city])
        const from = event.end - 6 * HOUR, to = event.end + 6 * HOUR   // six hours with it, six without
        const plain = economy.calculateOfflineIncome(from, to, () => 1)
        economy.cityEventAt = (name, ms) => globalEventAt(state, name, ms)
        const withEvents = economy.calculateOfflineIncome(from, to, () => 1)
        expect(withEvents / plain).toBeCloseTo((event.multiplier * 6 + 6) / 12, 0)
    })
})

describe('the feature', () => {
    it('opens at Rank 18', () => {
        expect(isFeatureUnlocked('globalEvents', 17)).toBe(false)
        expect(isFeatureUnlocked('globalEvents', 18)).toBe(true)
    })

    it('stays open after retiring back to Rank 1', () => {
        const history = [{ rank: 50, retiredAt: T0 - DAY }]
        const original = PrestigeManager.getHistory
        PrestigeManager.getHistory = () => history
        try {
            expect(isFeatureUnlocked('globalEvents', 1)).toBe(true)
        } finally {
            PrestigeManager.getHistory = original
        }
    })
})

describe('what events add and take away (the Progress page\'s lifetime totals)', () => {
    // A terminal with one boosted and one cut city, priced at T0
    function twoEvents() {
        const up = eventAtT0(true), down = eventAtT0(false)
        const economy = makeEconomy(['London', up.city, down.city])
        economy._now = () => new Date(T0)
        return { economy, on: () => { economy.cityEventAt = (name, ms) => globalEventAt(ensureGlobalEvents(T0), name, ms) } }
    }

    it('live, is the difference events make to the income per second, split into boosts and cuts', () => {
        const { economy, on } = twoEvents()
        const without = economy.calculateDailyIncome()
        on()
        const { gained, lost } = economy.globalEventEffectPerSecond()
        expect(gained).toBeGreaterThan(0)
        expect(lost).toBeGreaterThan(0)
        expect(economy.calculateDailyIncome() - without).toBeCloseTo(gained - lost, 6)
    })

    it('offline, is the difference events made to the offline pay', () => {
        const { economy, on } = twoEvents()
        const from = T0 - 2 * HOUR, to = T0 + 2 * HOUR
        const without = economy.calculateOfflineIncome(from, to, () => 1)
        expect(economy.lastOfflineEventEffect).toEqual({ gained: 0, lost: 0 })
        on()
        const withEvents = economy.calculateOfflineIncome(from, to, () => 1)
        const { gained, lost } = economy.lastOfflineEventEffect
        expect(withEvents - without).toBeCloseTo(gained - lost, 3)
    })

    it('adds up across every run, kept in the browser', () => {
        const progression = new ProgressionManager(new RankManager())
        progression.recordGlobalEventIncome(1500.4, 0)
        progression.recordGlobalEventIncome(0, 200)
        progression.recordGlobalEventIncome(-5, Number.NaN)   // ignored
        const later = new ProgressionManager(new RankManager())
        expect(later.lifetimeEventIncomeGained).toBe(1500)
        expect(later.lifetimeEventIncomeLost).toBe(200)
    })
})

describe('the Global Events achievements', () => {
    // A fresh player each time, with just these counts
    const unlockedWith = (counters) => {
        localStorage.clear()
        const achievements = new AchievementManager()
        Object.entries(counters).forEach(([k, v]) => achievements.addCounter(k, v))
        const rank = new RankManager()
        achievements.evaluate(new ProgressionManager(rank), rank)
        return ['disaster', 'happyDays', 'theWorldKeepsSpinning'].filter(id => achievements.has(id))
    }

    it('Disaster! and Happy Days come with the first cut and the first boost', () => {
        expect(unlockedWith({})).toEqual([])
        expect(unlockedWith({ negativeGlobalEvents: 1 })).toEqual(['disaster'])
        expect(unlockedWith({ positiveGlobalEvents: 1 })).toEqual(['happyDays'])
    })

    it('The World Keeps Spinning needs 20 of either kind together', () => {
        expect(unlockedWith({ positiveGlobalEvents: 12, negativeGlobalEvents: 7 })).not.toContain('theWorldKeepsSpinning')
        expect(unlockedWith({ positiveGlobalEvents: 12, negativeGlobalEvents: 8 })).toContain('theWorldKeepsSpinning')
    })
})
