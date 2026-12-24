// Every upgrade the Development page sells does something: buying it changes the income, or the figure the game reads
// for its effect (Work earnings, the offline cap, delay costs, re-roll cost, VIP chance...), at a moment its condition
// holds (a morning boost in the morning, Christmas Day's on Christmas Day). The few that act in App.jsx itself (events,
// rank-ups, the Daily Bonus, Hyper-Link likes, the Progress page's claims) are listed, so a new upgrade can't slip in
// without being checked one way or the other.
import { describe, expect, it } from 'vitest'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { allCities } from 'CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { EconomyManager } from 'Managers/EconomyManager/EconomyManager.js'

// Acted on outside the economy (App.jsx, loops.js, ProgressPage.jsx), each checked by reading where it's used
const ACTED_ON_ELSEWHERE = new Set(['farewellWindowExtension', 'positiveEventBoost', 'bonusDurationExtension', 'freeRerollOnRankUp', 'dailyLoginRep',
    'freeRepOnRankUp', 'dailyLoginMultiplier', 'progressRewardBoost', 'likePositiveEventChance', 'positiveEventReputationBonus', 'milestoneReputationBonus',
    'earlyRetirement', 'prestigePoints'])

const at = (y, m, d, h) => +new Date(y, m, d, h)
const WHEN = {
    morningBoost: at(2026, 11, 21, 9), afternoonBoost: at(2026, 11, 21, 14), eveningBoost: at(2026, 11, 21, 19), nightBoost: at(2026, 11, 21, 23),
    businessWeekBoost: at(2026, 11, 21, 14), weekendBoost: at(2026, 11, 20, 14), christmasBoost: at(2026, 11, 25, 14), valentinesBoost: at(2027, 1, 14, 14),
    halloweenBoost: at(2026, 9, 31, 14), fourthOfJulyBoost: at(2026, 6, 4, 14), easterBoost: at(2027, 2, 28, 14), newYearsBoost: at(2027, 0, 1, 14),
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const whenFor = (u) => {
    if (u.effectType !== 'seasonBoost') return WHEN[u.effectType] ?? null
    const month = MONTHS.findIndex(m => u.name.includes(m))
    const season = { Spring: 3, Summer: 6, Autumn: 9, Winter: 0 }[['Spring', 'Summer', 'Autumn', 'Winter'].find(s => u.name.includes(s))]
    return at(2026, month >= 0 ? month : season, 10, 14)
}

function economy(upgrades, clockMs, extraCity = null) {
    localStorage.clear()
    const pm = new ProgressionManager(new RankManager())
    const em = new EconomyManager(pm)
    em.coordinates = cityCoordinates
    // A home city, cities on every continent including a small, an Arctic, an equatorial and a southern one, and one
    // earning development of each category
    for (const name of ['London', 'Manchester', 'Paris', 'Nuuk', 'Sydney', 'Nairobi', 'Toronto', 'São Paulo', 'Tokyo', 'Galway', 'Singapore']) {
        const c = allCities.find(x => x.name === name); if (c) pm.purchaseCity(c)
    }
    if (extraCity) pm.purchaseCity(extraCity)
    for (const cat of ['Food', 'Recreation', 'Shopping', 'Service', 'Infrastructure', 'Enterprise']) {
        const d = allDevelopments.find(x => x.category === cat && x.revenue); if (d) { pm.unlockReward(d); pm.purchaseDevelopment(d) }
    }
    for (const u of upgrades) { pm.unlockReward(u); pm.purchaseDevelopment(u) }
    localStorage.setItem('hyperloop_timetable', JSON.stringify(pm.purchasedCities.slice(1).map(c => ({ name: c.name, minuteOfDay: 720 }))))
    localStorage.setItem('hyperloop_achievements', JSON.stringify(['firstSteps']))
    em.setCityScheduleHours(Object.fromEntries(pm.purchasedCities.map(c => [c.name, 12])))
    em.setBoardLoopCount(20)
    if (clockMs) em._clockMs = clockMs
    return em
}

// Everything an upgrade can move, read the same way the game reads it
const readings = (em) => {
    const pm = em.progressionManager
    const city = pm.purchasedCities.find(c => c.country !== pm.purchasedCities[0].country)
    return {
        income: em.calculateDevelopmentIncome() + em.calculatePopulationIncome(),
        work: em.getWorkMultiplier(pm.purchasedUpgrades.filter(u => u.effectType === 'workClickBonus').length),
        offlineCap: em.calculateOfflineCap(), delayCompensation: em.calculateDelayCompensation(1000), delayRep: em.calculateDelayRepCost(20),
        negativeEvents: em.getNegativeEventReduction(), farewellRep: em.getFarewellRepGain(5), reroll: em.getRerollRepCost(15), vip: em.getVipChance(),
        workRep: em.getWorkRepChance(), buildCost: em.calculateDiscountedBuildCost(100000), upgradeCost: em.calculateDiscountedUpgradeCost(100000),
        choices: em.getCityChoiceCount(), farewellCash: em.getFarewellCityIncomeBonus(city), foundersHall: em.getFoundersHallMultiplier(Date.now() - 3 * 864e5),
    }
}

describe('every upgrade takes effect', () => {
    it('changes the income or the figure for its effect, at a time its condition holds', () => {
        const noEffect = []
        for (const u of allUpgrades) {
            if (ACTED_ON_ELSEWHERE.has(u.effectType)) continue
            const when = whenFor(u)
            // An advertising campaign only boosts its own country: give it a city there
            const extraCity = u.effectType === 'countryAdvertisingBoost' ? allCities.find(c => c.country === u.country && c.tier > 0) : null
            const before = economy([], when, extraCity), after = economy([u], when, extraCity)
            const a = readings(before), b = readings(after)
            if (!Object.keys(a).some(k => a[k] !== b[k])) noEffect.push(`${u.name} (${u.effectType})`)
        }
        expect(noEffect).toEqual([])
    })

    it('knows about every kind of upgrade', () => {
        const checkedHere = new Set(allUpgrades.map(u => u.effectType).filter(t => !ACTED_ON_ELSEWHERE.has(t)))
        expect(checkedHere.size + ACTED_ON_ELSEWHERE.size).toBe(new Set(allUpgrades.map(u => u.effectType)).size)
    })
})
