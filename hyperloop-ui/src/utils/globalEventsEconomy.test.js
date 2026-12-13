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
