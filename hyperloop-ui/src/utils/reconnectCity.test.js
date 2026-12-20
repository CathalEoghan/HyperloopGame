// Disconnecting a city keeps the development it brought if that's built; connecting the city again mustn't put the built
// development back on the unlocked lists, as if it could be built a second time
import { describe, expect, it } from 'vitest'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { cityRewardStatus } from './cityReward.js'

describe('Reconnecting a city', () => {
    it("doesn't unlock its built development again", () => {
        const pm = new ProgressionManager()
        const london = allCities.find(c => c.name === 'London'), lima = allCities.find(c => c.name === 'Lima')
        pm.purchaseCity(london); pm.unlockCity(lima); pm.purchaseCity(lima)
        const dev = lima.rewards[0]
        expect(pm.unlockedDevelopments).toContain(dev)
        pm.purchaseDevelopment(dev)
        pm.disconnectCity(lima)
        expect(pm.purchasedDevelopments).toContain(dev)
        pm.purchaseCity(lima)
        expect(pm.purchasedDevelopments).toContain(dev)
        expect(pm.unlockedDevelopments).not.toContain(dev)
        expect(pm.unlockedRewards).not.toContain(dev)
    })

    it('still unlocks a development that was never built', () => {
        const pm = new ProgressionManager()
        const london = allCities.find(c => c.name === 'London'), lima = allCities.find(c => c.name === 'Lima')
        pm.purchaseCity(london); pm.unlockCity(lima); pm.purchaseCity(lima)
        pm.disconnectCity(lima)
        expect(pm.unlockedDevelopments).not.toContain(lima.rewards[0])
        pm.purchaseCity(lima)
        expect(pm.unlockedDevelopments).toContain(lima.rewards[0])
    })

    it("is described as it stands in the Connect popup: new, being built or built", () => {
        const pm = new ProgressionManager()
        const london = allCities.find(c => c.name === 'London'), lima = allCities.find(c => c.name === 'Lima')
        const dev = lima.rewards[0]
        pm.purchaseCity(london); pm.unlockCity(lima)
        expect(cityRewardStatus(lima, pm)).toBe('new')
        pm.purchaseCity(lima)
        pm.developmentsUnderConstruction.push(dev)
        pm.disconnectCity(lima)
        expect(cityRewardStatus(lima, pm)).toBe('building')
        pm.developmentsUnderConstruction = []
        pm.purchaseDevelopment(dev)
        expect(cityRewardStatus(lima, pm)).toBe('built')
    })
})
