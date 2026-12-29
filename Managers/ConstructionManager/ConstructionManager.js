import { PrestigeManager } from '../PrestigeManager/PrestigeManager.js'
import { FIVE_SECONDS, TEN_SECONDS, TWENTY_SECONDS, FORTY_FIVE_SECONDS, TWO_MINUTES, FIVE_MINUTES } from '../TimeManager/TimeManager.js'
import { TIER_CONNECTION_COST, TIER_CONNECTION_REP_COST } from '../ProgressionManager/economyConstants.js'

// Finishing a build early costs Reputation by the time left: 1 per 5 seconds, never less than 2
export const SKIP_MS_PER_REP = 5000
export const SKIP_MIN_REP = 2

export class ConstructionManager {
    constructor(progressionManager, timeManager) {
        this.progressionManager = progressionManager;
        this.timeManager = timeManager;
    }

    calculateTierTime(city) {
        if (city.tier === 0) return FIVE_MINUTES;
        if (city.tier === 1) return TWENTY_SECONDS;
        if (city.tier === 2) return FORTY_FIVE_SECONDS;
        if (city.tier === 3) return TWO_MINUTES;
        throw new Error(`Unknown city tier: ${city.tier}`)
    }

    update() {
        this.progressionManager.citiesUnderConstruction.forEach(city => {
            if (!city.underConstruction) return;
            if (this.isConstructionComplete(city)) {
                this.completeStationConstruction(city);
            }
        });

        this.progressionManager.developmentsUnderConstruction.forEach(development => {
            if (!development.underConstruction) return;
            if (this.isConstructionComplete(development)) {
                this.completeDevelopmentConstruction(development);
            }
        });
    }

        startTutorialConstruction(city) {
        // Only one starter city can ever be under construction.
        this.progressionManager.citiesUnderConstruction.forEach(c => { c.underConstruction = false; });
        this.progressionManager.citiesUnderConstruction.length = 0;
        const duration = TEN_SECONDS;
        city.finishTime = this.timeManager.getFinishTime(duration);
        city.underConstruction = true;
        this.progressionManager.citiesUnderConstruction.push(city);
    }

        startStationConstruction(city) {
        // Never charge for a city that's already connected or already being built.
        const pm = this.progressionManager;
        if (pm.purchasedCities.includes(city) || pm.citiesUnderConstruction.includes(city)) return false;
        // Only a city you have been offered can be connected (the Antarctic Peninsula finale is the exception).
        if (city.tier !== 0 && !pm.unlockedCities.includes(city)) return false;
        const connectionCost = this.calculateTierConnectionCost(city);
        const repCost = this.calculateTierConnectionRepCost(city);
        // Both checked before either is spent, so a refusal never takes the cash and keeps the Reputation (or the other way round)
        if (pm.balance < connectionCost || pm.reputation < repCost) return false;
        pm.spendCash(connectionCost);
        if (repCost > 0) pm.spendReputation(repCost);

        // Tunnel Boring Machines: connected immediately (finishes on the next tick). Advanced Engineering did this too until
        // December 2026; it's developments only now
        const duration = PrestigeManager.owns('tunnelBoringMachines') ? 0 : this.calculateTierTime(city);
        city.finishTime = this.timeManager.getFinishTime(duration);
        city.underConstruction = true;
        this.progressionManager.citiesUnderConstruction.push(city);
        return true;
    }

    // Reputation to finish this city or development right now (0 when there is nothing left to wait for)
    calculateSkipCost(item) {
        if (!item || !item.underConstruction || item.finishTime == null) return 0;
        const remaining = this.timeManager.getTimeRemaining(item.finishTime);
        if (remaining <= 0) return 0;
        return Math.max(SKIP_MIN_REP, Math.ceil(remaining / SKIP_MS_PER_REP));
    }

    // Spend Reputation to finish a build now. It is done by the next tick, the same way Advanced Engineering and Tunnel
    // Boring Machines builds are, so everything that happens when a build completes still happens in one place.
    skipConstruction(item) {
        const pm = this.progressionManager;
        const isBuilding = pm.citiesUnderConstruction.includes(item) || pm.developmentsUnderConstruction.includes(item);
        if (!isBuilding) return false;
        const cost = this.calculateSkipCost(item);
        if (cost <= 0) return false; // already finishing: a second click must not charge again
        if (!pm.spendReputation(cost)) return false;
        item.finishTime = this.timeManager.getNow();
        return true;
    }

    isConstructionComplete(item) {
        return this.timeManager.whenIsTimerReady(item.finishTime);
    }

    completeStationConstruction(city) {
        city.underConstruction = false;
        city.finishTime = null;
        this.progressionManager.purchaseCity(city);
        this.progressionManager.citiesUnderConstruction =
            this.progressionManager.citiesUnderConstruction.filter(c => c !== city);
    }

    calculateTierConnectionCost(city) {
        const cost = TIER_CONNECTION_COST[city.tier]
        if (cost === undefined) throw new Error("Error: tier not recognised.")
        return cost
    }

    // Reputation on top of the cash: only the Antarctic Peninsula has any (economyConstants.js)
    calculateTierConnectionRepCost(city) {
        return TIER_CONNECTION_REP_COST[city.tier] || 0
    }

    canAffordConnection(city) {
        const pm = this.progressionManager
        return pm.balance >= this.calculateTierConnectionCost(city) && pm.reputation >= this.calculateTierConnectionRepCost(city)
    }

    startDevelopmentConstruction(development, discountedCost) {
        // Never charge for a development that is already built or being built, or that hasn't been unlocked (the
        // same guards as startStationConstruction), whatever the UI does.
        const pm = this.progressionManager;
        if (pm.purchasedDevelopments.includes(development) || pm.purchasedUpgrades.includes(development)
            || pm.developmentsUnderConstruction.includes(development)) return false;
        if (!pm.unlockedDevelopments.includes(development) && !pm.unlockedUpgrades.includes(development)) return false;
        const cost = discountedCost ?? development.cost;
        if (!this.progressionManager.spendCash(cost)) return false;
        const duration = PrestigeManager.owns('advancedEngineering') ? 0 : TWENTY_SECONDS;
        development.finishTime = this.timeManager.getFinishTime(duration);
        development.underConstruction = true;
        this.progressionManager.developmentsUnderConstruction.push(development);
        // The game screen hooks this to notice builds that unlock achievements (Priorities, Hunger Games)
        this.onDevelopmentStart?.(development);
        return true;
    }

    completeDevelopmentConstruction(development) {
        development.underConstruction = false;
        development.finishTime = null;
        this.progressionManager.purchaseDevelopment(development);
        this.progressionManager.developmentsUnderConstruction =
            this.progressionManager.developmentsUnderConstruction.filter(d => d !== development);
    }
}