// December 2026's Prestige changes: eight new upgrades (Tone Checker, Insider Knowledge, Tunnel Boring Machines, Local
// Promoters, then Birthday Gift, Community Note, Manager's Discount, Intimidating Aura), two of them split out of older
// ones, and Better Interest Rates at x4
import { beforeEach, describe, expect, it } from 'vitest'
import { PrestigeManager, PRESTIGE_KEY, migratePrestige } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_UPGRADES, PRESTIGE_LAYERS, PRESTIGE_VALUES, NEW_IN_DECEMBER_2026, MOVED_IN_DECEMBER_2026 } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { ConstructionManager } from 'Managers/ConstructionManager/ConstructionManager.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { TimeManager } from 'Managers/TimeManager/TimeManager.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { promotedMultiplier, GLOBAL_EVENT_TYPES } from '../data/globalEvents.js'
import { ensureGlobalEvents, currentGlobalEvents, upcomingGlobalEvents, resetGlobalEventsCache } from './globalEvents.js'
import { setBirthday, readBirthday, isBirthday, nextBirthdayChange, BIRTHDAY_CHANGE_DAYS } from 'Managers/PrestigeManager/birthday.js'
import { EconomyManager } from 'Managers/EconomyManager/EconomyManager.js'
import { makeManagerPost } from './hyperLinkProfile.js'
import { SHOP_BUNDLES } from '../data/shopCatalog.js'
import { bundlePrice, bundleUnownedTotal, readCosmetics } from './cosmetics.js'
import { updateAgreed, hasNoTimeLimit } from './emailEngine.js'

const store = (state) => localStorage.setItem(PRESTIGE_KEY, JSON.stringify(state))
const stored = () => JSON.parse(localStorage.getItem(PRESTIGE_KEY))
// Every upgrade in the layers given, as they were before December 2026 (without the new ones, Opening Party in Layer 1)
const oldLayers = (...layers) => PRESTIGE_UPGRADES.filter(u => layers.includes(MOVED_IN_DECEMBER_2026[u.id] ?? u.layer) && !NEW_IN_DECEMBER_2026.includes(u.id)).map(u => u.id)

beforeEach(() => localStorage.clear())

describe('the tree', () => {
    it('has eleven upgrades in every layer', () => {
        for (const { layer } of PRESTIGE_LAYERS) expect(PRESTIGE_UPGRADES.filter(u => u.layer === layer)).toHaveLength(11)
        expect(PRESTIGE_UPGRADES.reduce((t, u) => t + u.cost, 0)).toBe(121)
    })
})

describe('a Prestige state from before December 2026', () => {
    it('gives Tunnel Boring Machines to an Advanced Engineering owner and Tone Checker to a Cult of Celebrity owner', () => {
        store({ points: 3, owned: [...oldLayers(1), 'advancedEngineering', 'cultOfCelebrity'] })
        const manager = new PrestigeManager()
        expect(manager.has('tunnelBoringMachines')).toBe(true)
        expect(manager.has('toneChecker')).toBe(true)
        expect(manager.points).toBe(3)
        expect(stored().v).toBe(3)
        // and the static check everything else uses agrees, even without a manager made first
        store({ points: 0, owned: ['advancedEngineering'] })
        expect(PrestigeManager.owns('tunnelBoringMachines')).toBe(true)
    })

    it('gives nothing to anyone who owned neither', () => {
        store({ points: 0, owned: oldLayers(1) })
        const manager = new PrestigeManager()
        expect(manager.has('tunnelBoringMachines')).toBe(false)
        expect(manager.has('toneChecker')).toBe(false)
    })

    it('keeps open every layer that was open, though the layer under it has a new upgrade', () => {
        store({ points: 0, owned: [...oldLayers(1, 2), 'fiveStarResearchers'] })
        const manager = new PrestigeManager()
        // Cult of Celebrity was owned (it's in Layer 2), so Tone Checker came with it: Layer 1 is full again anyway.
        // Insider Knowledge is new in Layer 2 and not owned, yet Layer 3 stays open
        expect(manager.has('insiderKnowledge')).toBe(false)
        expect(manager.layerUnlocked(2)).toBe(true)
        expect(manager.layerUnlocked(3)).toBe(true)
        expect(manager.layerUnlocked(4)).toBe(false)
        expect(manager.openUpTo).toBe(3)
    })

    it('does it once: buying Advanced Engineering after the update brings nothing extra', () => {
        store({ points: 10, owned: oldLayers(1) })
        const manager = new PrestigeManager()
        manager.points = 10; manager.save()
        expect(manager.buy('toneChecker')).toBe(true)
        expect(manager.buy('advancedEngineering')).toBe(true)
        expect(new PrestigeManager().has('tunnelBoringMachines')).toBe(false)
        expect(PrestigeManager.owns('tunnelBoringMachines')).toBe(false)
    })

    it('works out the open layers from the old tree only', () => {
        expect(migratePrestige([]).openUpTo).toBe(1)
        expect(migratePrestige(oldLayers(1)).openUpTo).toBe(2)
        expect(migratePrestige(oldLayers(1, 2, 3)).openUpTo).toBe(4)
        expect(migratePrestige(oldLayers(1, 2, 3)).owned).toEqual(expect.arrayContaining(['tunnelBoringMachines', 'toneChecker']))
    })
})

describe('a Prestige state with only the first four new upgrades (version 2)', () => {
    it('keeps open a layer that the first four completed, and gives nothing away again', () => {
        const firstTen = (layer) => PRESTIGE_UPGRADES.filter(u => u.layer === layer && !['birthdayGift', 'communityNote', 'managersDiscount', 'intimidatingAura'].includes(u.id)).map(u => u.id)
        store({ v: 2, points: 0, owned: [...firstTen(1), ...firstTen(2).filter(id => id !== 'advancedEngineering')], openUpTo: 1 })
        const manager = new PrestigeManager()
        expect(manager.layerUnlocked(2)).toBe(true)
        expect(manager.layerUnlocked(3)).toBe(false)
        expect(manager.has('birthdayGift')).toBe(false)
        expect(stored().v).toBe(3)
        // Version 2 had already split Advanced Engineering: buying it now brings nothing extra
        manager.points = 10; manager.save()
        expect(manager.buy('advancedEngineering')).toBe(true)
        expect(PrestigeManager.owns('tunnelBoringMachines')).toBe(false)
    })
})

describe('the moves between layers', () => {
    it('puts Community Note in Layer 1 at 1 point and Opening Party in Layer 2 at 2', () => {
        expect(PRESTIGE_UPGRADES.find(u => u.id === 'communityNote')).toMatchObject({ layer: 1, cost: 1 })
        expect(PRESTIGE_UPGRADES.find(u => u.id === 'openingParty')).toMatchObject({ layer: 2, cost: 2 })
    })
    it('counts Opening Party in Layer 1 when working out what was open before', () => {
        const withoutParty = oldLayers(1).filter(id => id !== 'openingParty')
        expect(migratePrestige(withoutParty).openUpTo).toBe(1)
        expect(migratePrestige(oldLayers(1)).openUpTo).toBe(2)
    })
})

describe('a new player', () => {
    it('still has to finish each layer to open the next', () => {
        store({ points: 1000, owned: [] })
        const manager = new PrestigeManager()
        for (const u of PRESTIGE_UPGRADES.filter(x => x.layer === 1 && x.id !== 'birthdayGift')) expect(manager.buy(u.id)).toBe(true)
        expect(manager.layerUnlocked(2)).toBe(false)
        expect(manager.buy('openingParty')).toBe(false)       // Layer 2 now
        expect(manager.buy('birthdayGift')).toBe(true)
        expect(manager.layerUnlocked(2)).toBe(true)
        expect(manager.buy('openingParty')).toBe(true)
    })
})

describe('Tunnel Boring Machines and Advanced Engineering', () => {
    const build = (owned) => {
        store({ v: 3, points: 0, owned, openUpTo: 1 })
        const progression = new ProgressionManager(new RankManager())
        progression.balance = 1e15
        const city = allCities.find(c => c.tier === 2)
        progression.unlockedCities = [city]
        const dev = allDevelopments[0]
        progression.unlockedDevelopments = [dev]
        const time = new TimeManager()
        const construction = new ConstructionManager(progression, time)
        expect(construction.startStationConstruction(city)).toBe(true)
        expect(construction.startDevelopmentConstruction(dev, 0)).toBe(true)
        const now = time.getNow()
        return { city: city.finishTime - now, dev: dev.finishTime - now }
    }
    it('connect cities immediately with Tunnel Boring Machines, and build developments immediately with Advanced Engineering', () => {
        const none = build([])
        expect(none.city).toBeGreaterThan(1000)
        expect(none.dev).toBeGreaterThan(1000)
        const ae = build(['advancedEngineering'])
        expect(ae.dev).toBeLessThanOrEqual(5)
        expect(ae.city).toBeGreaterThan(1000)
        const tbm = build(['tunnelBoringMachines'])
        expect(tbm.city).toBeLessThanOrEqual(5)
        expect(tbm.dev).toBeGreaterThan(1000)
    })
})

describe('Local Promoters', () => {
    it('adds 0.5 to a boost and halves a cut, to the nearest 0.05', () => {
        expect(promotedMultiplier(2)).toBe(2.5)
        expect(promotedMultiplier(1.5)).toBe(2)
        expect(promotedMultiplier(1.75)).toBe(2.25)
        expect(promotedMultiplier(3)).toBe(3.5)
        expect(promotedMultiplier(0.5)).toBe(0.75)
        expect(promotedMultiplier(0.6)).toBe(0.8)
        expect(promotedMultiplier(0.75)).toBe(0.9)
        expect(promotedMultiplier(0.8)).toBe(0.9)
    })
    it('makes every kind of event better for the player, and never turns a cut into a boost', () => {
        for (const t of GLOBAL_EVENT_TYPES) {
            const m = promotedMultiplier(t.multiplier)
            expect(m).toBeGreaterThan(t.multiplier)
            expect(m >= 1).toBe(t.multiplier >= 1)
        }
    })
})

describe('Insider Knowledge', () => {
    beforeEach(() => resetGlobalEventsCache())
    it('lists the events starting in the next day, and they are the ones that do start', () => {
        const now = Date.UTC(2027, 0, 10, 9, 0)
        const state = ensureGlobalEvents(now)
        const day = PRESTIGE_VALUES.insiderKnowledgeHours * 3600000
        const upcoming = upcomingGlobalEvents(state, now, day)
        expect(upcoming.length).toBeGreaterThan(3)
        for (const e of upcoming) {
            expect(e.start).toBeGreaterThan(now)
            expect(e.start).toBeLessThanOrEqual(now + day)
            expect(typeof e.name).toBe('string')
            // when it starts, it really is on
            const later = currentGlobalEvents(ensureGlobalEvents(e.start + 60000), e.start + 60000)
            expect(later.some(x => x.city === e.city && x.start === e.start && x.type === e.type)).toBe(true)
        }
        // soonest first, and nothing already on
        expect(upcoming.map(e => e.start)).toEqual([...upcoming.map(e => e.start)].sort((a, b) => a - b))
        const on = new Set(currentGlobalEvents(ensureGlobalEvents(now), now).map(e => `${e.city}@${e.start}`))
        expect(upcoming.some(e => on.has(`${e.city}@${e.start}`))).toBe(false)
    })
})

describe('Better Interest Rates', () => {
    it('is x4', () => {
        expect(PRESTIGE_VALUES.betterInterestRates).toBe(4)
        expect(PRESTIGE_UPGRADES.find(u => u.id === 'betterInterestRates').description).toBe('x4 cash from the Daily Bonus.')
    })
})

describe('Birthday Gift', () => {
    const D = (y, m, d, h = 12) => new Date(y, m - 1, d, h)
    it('takes a day and month, once freely and then every six months', () => {
        const t0 = D(2027, 1, 10).getTime()
        expect(setBirthday(31, 2, t0)).toBe(false)              // not a date
        expect(setBirthday(14, 3, t0)).toBe(true)
        expect(readBirthday()).toMatchObject({ day: 14, month: 3, changes: 0 })
        expect(setBirthday(15, 3, t0 + 1000)).toBe(true)         // the free fix
        expect(setBirthday(16, 3, t0 + 2000)).toBe(false)        // locked now
        expect(nextBirthdayChange()).toBe(t0 + 1000 + BIRTHDAY_CHANGE_DAYS * 864e5)
        expect(setBirthday(16, 3, t0 + 1000 + BIRTHDAY_CHANGE_DAYS * 864e5)).toBe(true)
        expect(readBirthday()).toMatchObject({ day: 16, month: 3, changes: 2 })
    })
    it('knows the day, keeping 29 February on the 28th in other years', () => {
        setBirthday(16, 3, 0)
        expect(isBirthday(D(2027, 3, 16))).toBe(true)
        expect(isBirthday(D(2027, 3, 17))).toBe(false)
        localStorage.clear()
        setBirthday(29, 2, 0)
        expect(isBirthday(D(2027, 2, 28))).toBe(true)
        expect(isBirthday(D(2028, 2, 28))).toBe(false)
        expect(isBirthday(D(2028, 2, 29))).toBe(true)
    })
    it('doubles city and development income all day, only with the upgrade', () => {
        setBirthday(16, 3, 0)
        const economy = new EconomyManager(new ProgressionManager(new RankManager()))
        economy._now = () => D(2027, 3, 16)
        store({ v: 3, points: 0, owned: [], openUpTo: 1 })
        expect(economy.getPrestigeCityMultiplier()).toBe(1)
        store({ v: 3, points: 0, owned: ['birthdayGift'], openUpTo: 1 })
        expect(economy.getPrestigeCityMultiplier()).toBe(PRESTIGE_VALUES.birthdayGiftIncome)
        expect(economy.getPrestigeDevMultiplier()).toBe(PRESTIGE_VALUES.birthdayGiftIncome)
        economy._now = () => D(2027, 3, 17)
        expect(economy.getPrestigeCityMultiplier()).toBe(1)
    })
})

describe('Community Note', () => {
    it('halves how often a post bombs', () => {
        let seed = 7
        const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
        const share = () => { let flops = 0; for (let i = 0; i < 20000; i++) if (makeManagerPost('hi', i, rnd).outcome === 'flop') flops++; return flops / 20000 }
        store({ v: 3, points: 0, owned: [], openUpTo: 1 })
        expect(share()).toBeCloseTo(0.2, 1)
        store({ v: 3, points: 0, owned: ['communityNote'], openUpTo: 1 })
        expect(share()).toBeCloseTo(0.1, 1)
    })
})

describe("Manager's Discount", () => {
    it('takes bundles from 20% to 60% off their pieces', () => {
        const bundle = SHOP_BUNDLES.find(b => b.tier !== 'standard')
        const st = readCosmetics()
        const full = bundleUnownedTotal(st, bundle)
        store({ v: 3, points: 0, owned: [], openUpTo: 1 })
        expect(bundlePrice(st, bundle)).toBe(Math.round(full * 0.8))
        store({ v: 3, points: 0, owned: ['managersDiscount'], openUpTo: 1 })
        expect(bundlePrice(st, bundle)).toBe(Math.round(full * 0.4))
    })
})

describe('Intimidating Aura', () => {
    it('lets an agreed request to reach something wait past its deadline, but still ends one to keep something up', () => {
        const reach = { id: 'r', type: 'connectCities', state: 'agreed', target: 3, progress: 0, deadline: 1000, agreedAt: 0, penalty: 10, reward: 20, extra: {}, sender: { name: 'A' } }
        expect(updateAgreed(reach, { cities: 1 }, 2000).state).toBe('failed')
        expect(updateAgreed(reach, { cities: 1, noTimeLimit: true }, 2000).state).toBe('agreed')
        expect(hasNoTimeLimit(reach, true)).toBe(true)
        const hold = { ...reach, type: 'holdRep', target: 100 }
        expect(updateAgreed(hold, { reputation: 500, noTimeLimit: true }, 2000).state).toBe('fulfilled')
        expect(hasNoTimeLimit(hold, true)).toBe(false)
    })
})
