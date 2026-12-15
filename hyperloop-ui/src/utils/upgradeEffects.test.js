// Development-tab upgrades and Prestige perks: what the income breakdown popups say a city or development earns is what
// the economy really pays, whatever mix is owned and whatever the date (seasons, months, weekdays, special days, the
// time of day); the Development page's total is the sum of its cards; each simple income upgrade moves income by the
// amount its description gives; and the Prestige layers only open in order.
import { describe, expect, it } from 'vitest'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { allCities } from 'CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { EconomyManager } from 'Managers/EconomyManager/EconomyManager.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_UPGRADES, PRESTIGE_LAYERS } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { EFFECT_DESCRIPTIONS } from './effectDescriptions.js'

const CITY = Object.fromEntries(allCities.map(c => [c.name, c]))
const earning = allDevelopments.filter(d => d.revenue)

// A small random generator with a fixed seed, so a failure can be run again
function seeded(seed) {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function makeEconomy({ home = 'London', cities, developments, upgrades, reputation = 0 }) {
    const progression = new ProgressionManager(new RankManager())
    const economy = new EconomyManager(progression)
    progression.purchasedCities = [CITY[home], ...cities.filter(c => c.name !== home)]
    progression.purchasedDevelopments = developments
    progression.purchasedUpgrades = upgrades
    progression.reputation = reputation
    economy.coordinates = cityCoordinates
    economy.createdAt = Date.now() - 12 * 86400000
    economy.isCityEarning = c => c.name !== home
    return { progression, economy }
}

const DATES = [
    new Date(2027, 0, 1, 12), new Date(2027, 1, 14, 9), new Date(2027, 2, 28, 15), new Date(2027, 4, 1, 20),
    new Date(2027, 6, 4, 23), new Date(2027, 7, 20, 3), new Date(2027, 9, 31, 13), new Date(2027, 11, 25, 7),
]

describe('the income breakdowns', () => {
    it('add up to what the economy pays, for any mix of upgrades and Prestige perks, on any day', () => {
        const random = seeded(11)
        for (let trial = 0; trial < 12; trial++) {
            const pick = (list, share) => list.filter(() => random() < share)
            const owned = trial % 3 === 0 ? PRESTIGE_UPGRADES.map(u => u.id) : pick(PRESTIGE_UPGRADES.map(u => u.id), 0.5)
            localStorage.setItem('hyperloop_prestige', JSON.stringify({ points: Math.floor(random() * 30), owned }))
            const home = trial % 2 ? 'Sydney' : 'London'
            const { progression, economy } = makeEconomy({
                home,
                cities: pick(allCities, 0.25),
                developments: pick(earning, 0.4),
                upgrades: trial === 0 ? allUpgrades.slice() : pick(allUpgrades, 0.5),
                reputation: Math.floor(random() * 3000),
            })
            progression.purchasedDevelopments.forEach(d => { if (random() < 0.3) progression.developmentUpgradeLevels[d.name] = 1 + Math.floor(random() * 5) })
            economy.setBoardLoopCount(Math.floor(random() * 20))
            for (const date of DATES) {
                economy._now = () => date
                const founders = economy.getFoundersHallMultiplier()
                let sum = 0
                for (const d of progression.purchasedDevelopments) {
                    const paid = economy.getEffectiveDevIncomeWithBoosts(d)
                    sum += paid
                    const shown = (1 + economy.getDevBoostBreakdown(d).totalBoost) * d.revenue * economy.getDevelopmentBusyMultiplier()
                    // (the paid figure is rounded down to whole pounds before Founders' Hall, so compare as a ratio)
                    if (paid > 0) expect(shown / (paid * founders)).toBeCloseTo(1, 4)
                }
                if (sum > 0) expect(economy.calculateDevelopmentIncome() / sum).toBeCloseTo(1, 4)
                for (const c of progression.purchasedCities.slice(1)) {
                    const shown = (1 + economy.getCityBoostBreakdown(c).totalBoost) * economy.getCityBaseIncome(c)
                    expect(shown / (economy.calculateCityIncome(c) * founders)).toBeCloseTo(1, 6)
                }
            }
        }
    })
})

describe('each income upgrade on its own', () => {
    // One upgrade, every city and development, reputation 0 (so its own bonus is not in the base): the increase is
    // exactly the percentage in its description, on a day it applies
    const SIMPLE = { developmentBoost: 'dev', connectionBoost: 'city' }
    it('moves income by what its description says', () => {
        for (const upgrade of allUpgrades.filter(u => SIMPLE[u.effectType])) {
            const kind = SIMPLE[upgrade.effectType]
            const total = ups => {
                const { economy, progression } = makeEconomy({ cities: allCities, developments: earning, upgrades: ups })
                economy._now = () => DATES[0]
                return kind === 'dev' ? economy.calculateDevelopmentIncome()
                    : progression.purchasedCities.slice(1).reduce((s, c) => s + economy.calculateCityIncome(c), 0)
            }
            const percent = Number(EFFECT_DESCRIPTIONS[upgrade.effectType](upgrade.effectValue, upgrade).match(/\+([\d.]+)%/)[1])
            expect(total([upgrade]) / total([]) - 1, upgrade.name).toBeCloseTo(percent / 100, 6)
        }
    })

    it('pays a season, month or special day only when it applies, and Festive Freak doubles it', () => {
        const winter = allUpgrades.find(u => u.name === 'Winter Escape Packages')
        const christmas = allUpgrades.find(u => u.effectType === 'christmasBoost')
        const december = allUpgrades.find(u => u.name === 'December Ticket Deals')
        const { economy } = makeEconomy({ cities: [CITY.Paris], developments: [], upgrades: [winter, christmas, december] })
        economy._now = () => new Date(2027, 11, 25, 12)
        expect(economy.getCurrentSeasonUpgrade().effectValue).toBe(winter.effectValue)
        expect(economy.getCurrentMonthUpgrade().effectValue).toBe(december.effectValue)
        expect(economy.getSpecialDayBonus()).toBe(christmas.effectValue)
        economy._now = () => new Date(2027, 6, 25, 12)
        expect(economy.getCurrentSeasonUpgrade()).toBeNull()
        expect(economy.getCurrentMonthUpgrade()).toBeNull()
        expect(economy.getSpecialDayBonus()).toBe(0)
        localStorage.setItem('hyperloop_prestige', JSON.stringify({ points: 0, owned: ['festiveFreak'] }))
        economy._now = () => new Date(2027, 11, 25, 12)
        expect(economy.getCurrentSeasonUpgrade().effectValue).toBe(winter.effectValue * 2)
        expect(economy.getSpecialDayBonus()).toBe(christmas.effectValue * 2)
        expect(EFFECT_DESCRIPTIONS.christmasBoost(christmas.effectValue)).toContain(`${christmas.effectValue * 200}%`)
    })

    it('follows a southern home city\'s seasons', () => {
        const summer = allUpgrades.find(u => u.name === 'Summer Holiday Packages')
        const { economy } = makeEconomy({ home: 'Sydney', cities: [], developments: [], upgrades: [summer] })
        economy._now = () => new Date(2027, 0, 10, 12)
        expect(economy.getCurrentSeasonUpgrade()?.name).toBe('Summer Holiday Packages')
    })

    it('pays Easter Weekend Deals on Easter Sunday only', () => {
        const easter = allUpgrades.find(u => u.effectType === 'easterBoost')
        const { economy } = makeEconomy({ cities: [], developments: [], upgrades: [easter] })
        // Easter Sunday: 28 March 2027, 16 April 2028, 20 April 2025
        for (const [y, m, d] of [[2027, 2, 28], [2028, 3, 16], [2025, 3, 20]]) {
            economy._now = () => new Date(y, m, d, 12)
            expect(economy.getSpecialDayBonus()).toBe(easter.effectValue)
            economy._now = () => new Date(y, m, d + 1, 12)
            expect(economy.getSpecialDayBonus()).toBe(0)
        }
    })
})

describe('the Prestige tree', () => {
    it('opens each layer only once the one before is complete, and charges each layer\'s price', () => {
        localStorage.setItem('hyperloop_prestige', JSON.stringify({ points: 1000, owned: [] }))
        const manager = new PrestigeManager()
        for (let layer = 1; layer <= PRESTIGE_LAYERS.length; layer++) {
            const ids = PRESTIGE_UPGRADES.filter(u => u.layer === layer).map(u => u.id)
            const next = PRESTIGE_UPGRADES.find(u => u.layer === layer + 1)
            for (const id of ids) {
                if (next) expect(manager.buy(next.id)).toBe(false)
                const before = manager.points
                expect(manager.buy(id)).toBe(true)
                expect(before - manager.points).toBe(PRESTIGE_UPGRADES.find(u => u.id === id).cost)
                expect(manager.buy(id)).toBe(false)
            }
        }
        expect(manager.owned.length).toBe(PRESTIGE_UPGRADES.length)
    })

    it('refuses an upgrade the player can\'t afford', () => {
        localStorage.setItem('hyperloop_prestige', JSON.stringify({ points: 0, owned: [] }))
        const manager = new PrestigeManager()
        const first = PRESTIGE_UPGRADES.find(u => u.layer === 1)
        expect(manager.blockedReason(first.id)).toMatch(/^Needs 1 more Prestige Point$/)
        expect(manager.buy(first.id)).toBe(false)
    })
})
