// The Antarctic Peninsula finale: £25 billion and 100 Reputation to connect, and the Aurora bundle (once per save) for it,
// with Reputation paid back for any pieces already owned (utils/antarcticReward.js)
import { beforeEach, describe, expect, it } from 'vitest'
import { ConstructionManager } from 'Managers/ConstructionManager/ConstructionManager.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { TimeManager } from 'Managers/TimeManager/TimeManager.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { claimAntarcticReward, antarcticRewardClaimed, ANTARCTIC_REWARD_KEY } from './antarcticReward.js'
import { readCosmetics, writeCosmetics, isOwned } from './cosmetics.js'
import { startPrestigeRun } from 'Managers/SaveManager.js'

// writeCosmetics tells the page about the change on window, which a test run has no page for
if (typeof window === 'undefined') globalThis.window = new EventTarget()

const peninsula = allCities.find(c => c.continent === 'Antarctica')
const setup = (balance, reputation) => {
    const pm = new ProgressionManager(new RankManager())
    pm.balance = balance
    pm.reputation = reputation
    return { pm, cm: new ConstructionManager(pm, new TimeManager()) }
}

beforeEach(() => { localStorage.clear(); peninsula.underConstruction = false; peninsula.finishTime = null })

describe('connecting the Antarctic Peninsula', () => {
    it('costs £25 billion and 100 Reputation', () => {
        const { cm } = setup(0, 0)
        expect(cm.calculateTierConnectionCost(peninsula)).toBe(25_000_000_000)
        expect(cm.calculateTierConnectionRepCost(peninsula)).toBe(100)
        expect(cm.calculateTierConnectionRepCost(allCities.find(c => c.tier === 3))).toBe(0)
    })
    it('takes both when there is enough of both', () => {
        const { pm, cm } = setup(30_000_000_000, 150)
        expect(cm.startStationConstruction(peninsula)).toBe(true)
        expect(pm.balance).toBe(5_000_000_000)
        expect(pm.reputation).toBe(50)
    })
    it('is refused without spending anything when the Reputation is short', () => {
        const { pm, cm } = setup(30_000_000_000, 99)
        expect(cm.canAffordConnection(peninsula)).toBe(false)
        expect(cm.startStationConstruction(peninsula)).toBe(false)
        expect(pm.balance).toBe(30_000_000_000)
        expect(pm.reputation).toBe(99)
    })
    it('is refused without spending anything when the cash is short', () => {
        const { pm, cm } = setup(24_999_999_999, 500)
        expect(cm.startStationConstruction(peninsula)).toBe(false)
        expect(pm.reputation).toBe(500)
    })
})

describe('the Aurora reward', () => {
    it('gives the whole bundle when none of it is owned, and only once', () => {
        const r = claimAntarcticReward()
        expect(r.given).toHaveLength(6)
        expect(r.given).toContain('Aurora theme')
        expect(r.reputation).toBe(0)
        expect(isOwned(readCosmetics(), 'boardTheme', 'aurora')).toBe(true)
        expect(antarcticRewardClaimed()).toBe(true)
        expect(claimAntarcticReward()).toBe(null)
    })
    it('pays back the Shop price of pieces already owned', () => {
        writeCosmetics({ owned: ['boardTheme:aurora', 'cursorTheme:aurora'], equipped: {} })
        const r = claimAntarcticReward()
        expect(r.refunded).toEqual(['Aurora board', 'Aurora cursor'])
        expect(r.reputation).toBe(60)
        expect(r.given).toHaveLength(4)
    })
    it('pays back all 225 when the whole bundle is owned', () => {
        writeCosmetics({ owned: ['generalTheme:aurora', 'boardTheme:aurora', 'hyperLinkTheme:aurora', 'workSound:aurora', 'cursorTheme:aurora', 'openingAudio:aurora'], equipped: {} })
        const r = claimAntarcticReward()
        expect(r.given).toHaveLength(0)
        expect(r.reputation).toBe(225)
        expect(localStorage.getItem(ANTARCTIC_REWARD_KEY)).toBe('1')
    })
    it('is never given again after a retire, when the Peninsula is connected on a later run', () => {
        expect(claimAntarcticReward().given).toHaveLength(6)
        startPrestigeRun('Grand Central', 'London')   // the real retire: wipes the run, keeps what lasts
        expect(antarcticRewardClaimed()).toBe(true)
        expect(isOwned(readCosmetics(), 'generalTheme', 'aurora')).toBe(true)   // and the bundle itself is kept
        expect(claimAntarcticReward()).toBe(null)
    })
})
