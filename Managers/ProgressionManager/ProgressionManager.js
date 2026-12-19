import { tidyLine, cutText } from '../textClean.js';
import { PrestigeManager } from '../PrestigeManager/PrestigeManager.js'
import { Upgrade } from "../../UpgradeManager/Upgrade.js";
import { Development } from "../../DevelopmentManager/Development.js";
import { STARTING_BALANCE, TIER_CONNECTION_COST } from './economyConstants.js';

// Renaming a development, and removing one (it goes back to Available to build), each cost this much Reputation
export const DEV_RENAME_REP_COST = 20;
export const DEV_REMOVE_REP_COST = 20;
// Automate schedule (the Departure Board's "fill every unscheduled city in for me" button) costs this much
// Reputation per use, so there's a reason to place departures by hand instead of always letting it pick for you.
export const AUTOMATE_SCHEDULE_REP_COST = 10;
// Legal Loopholes: renaming costs half (rounded up)
export const getRenameRepCost = () => PrestigeManager.owns('legalLoopholes') ? Math.ceil(DEV_RENAME_REP_COST / 2) : DEV_RENAME_REP_COST;
// The longest custom name a development can have, so it fits on its card
export const DEV_NAME_MAX_LENGTH = 20;

// A custom name as it is kept: control characters dropped, spaces tidied and trimmed, cut to the limit.
// Returns '' when nothing is left.
export function sanitizeDevelopmentName(raw) {
    if (typeof raw !== 'string') return '';
    return cutText(tidyLine(raw), DEV_NAME_MAX_LENGTH);
}

// The name a development would end up with from what was typed. Its own name always counts as itself, even when it is
// longer than the limit for custom names (some are up to 24 characters), so Reset can always put it back.
export function resolveDevelopmentName(development, raw) {
    const tidy = typeof raw === 'string' ? tidyLine(raw) : '';
    if (tidy === development.name) return development.name;
    return sanitizeDevelopmentName(raw);
}

// Levels 1-3 are the original, gentle curve (cash cost as a fraction of the development's own price). Levels
// 4-10 exist so a development is never fully "finished" - each one costs roughly 1.6x the one before (level 4
// costs 3x the development's base price, level 10 costs over 50x it), a flat +50% more revenue every time. The
// revenue keeps growing, but the ever-steeper cost means each level is worth less per pound than the last - it's
// meant to stay a real sink however much income has grown, not something a thriving economy finishes and forgets.
const UPGRADE_CASH_PCTS = [0, 0.15, 0.35, 0.50, 3.00, 4.80, 7.68, 12.29, 19.66, 31.46, 50.33];
const UPGRADE_REP_COSTS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
const UPGRADE_BOOST_PCTS = [0, 15, 35, 50, 50, 50, 50, 50, 50, 50, 50];
const UPGRADE_TOTAL_PCTS = [0, 15, 50, 100, 150, 200, 250, 300, 350, 400, 450];
export const MAX_DEV_LEVEL = UPGRADE_CASH_PCTS.length - 1; // 10

// A connected city's own late-game sink: "upgrading the line" to it, 10 levels, priced off what it cost to
// connect in the first place (so a Tier 3 city's line is a much bigger sink than a Tier 1 city's). Cost grows
// ~1.6x per level (level 1 costs 3x the connection price, level 10 over 200x it) for a flat +40% income each
// time - same diminishing-value shape as the development levels above, so cash still matters deep into the
// late game even once every city is connected and every development is built and maxed.
// The connection price itself - the same table the Construction Manager charges from, so a line upgrade always moves with it
const LINE_BASE_COST = TIER_CONNECTION_COST;
const LINE_LEVEL_CASH_MULT = 3.00; // level 1's cost, as a multiple of the city's connection price
const LINE_LEVEL_CASH_GROWTH = 1.6; // each further level costs this much more than the one before
// Same curve as a development's UPGRADE_REP_COSTS (5 up to 50) rather than a flat 10 at every level - a
// level 10 city line should cost noticeably more Reputation than a level 1 one, same as a level 10
// development upgrade does, and the two sinks land on a comparable total income payoff (400% vs 450%).
const LINE_LEVEL_REP_COSTS = UPGRADE_REP_COSTS;
const LINE_LEVEL_INCOME_PCT = 40; // +40% income per level, every level
export const MAX_LINE_LEVEL = 10;

// Lifetime cash/Reputation earned (the Progress page's Lifetime Stats) - unlike totalCashEarned/reputationEarnedThisRun
// below, which are this run only, these two keep their own tally across every run, in their own localStorage keys
// (see SaveManager's AUX_KEYS/PRESTIGE_KEEP_KEYS: wiped by an actual Delete Save, kept through a Prestige retirement).
const LIFETIME_CASH_KEY = 'hyperloop_lifetime_cash_earned';
const LIFETIME_REP_KEY = 'hyperloop_lifetime_reputation_earned';
// How many times Experimental Technology has ever been claimed, across every run - see claimExperimentalTechnology()
// below (the only place that bumps it) and ExperimentalTechnology.js, which reads this same key to work out the
// Prestige Points/cost tier it's currently offering.
const LIFETIME_EXPTECH_CLAIMS_KEY = 'hyperloop_lifetime_exptech_claims';
// Per-city lifetime counts for the Progress page's Most Claimed/Skipped City - see recordCityClaim/recordCitySkip
// below, the only places that bump them. A rank-up's offer of several cities counts towards both: the city
// actually picked from it is a claim, every other city shown in that offer (including one rerolled away
// entirely) is a skip. Lobbying Suavity's direct search-picker has no offer to skip from, so picking a city
// there is a claim with no corresponding skip. "Claim all" (either kind) shows no choice at all, so it counts
// towards neither.
const LIFETIME_CITY_CLAIMS_KEY = 'hyperloop_lifetime_city_claims';
// What Global Events have added to and taken away from the terminal's income, across every run: see
// recordGlobalEventIncome below, and EconomyManager.globalEventEffectPerSecond / lastOfflineEventEffect for how it's worked out
const LIFETIME_EVENT_GAINED_KEY = 'hyperloop_lifetime_event_income_gained';
const LIFETIME_EVENT_LOST_KEY = 'hyperloop_lifetime_event_income_lost';
const LIFETIME_CITY_SKIPS_KEY = 'hyperloop_lifetime_city_skips';
function loadLifetimeNumber(key) {
    try {
        const v = Number(localStorage.getItem(key));
        return Number.isFinite(v) && v >= 0 ? v : 0;
    } catch { return 0; }
}
function saveLifetimeNumber(key, value) {
    try { localStorage.setItem(key, String(Math.round(value))); } catch { /* storage full */ }
}
function loadLifetimeMap(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return Object.fromEntries(Object.entries(parsed).filter(([, v]) => Number.isFinite(v) && v >= 0));
        }
    } catch { /* nothing saved yet, or unreadable */ }
    return {};
}
function saveLifetimeMap(key, map) {
    try { localStorage.setItem(key, JSON.stringify(map)); } catch { /* storage full */ }
}

export class ProgressionManager {
    constructor(rankManager) {
        this.purchasedCities = [];
        this.unlockedCities = [];
        this.unlockedRewards = [];
        this.unlockedUpgrades = [];
        this.purchasedUpgrades = [];
        this.unlockedDevelopments = [];
        this.purchasedDevelopments = [];
        this.citiesUnderConstruction = [];
        this.balance = STARTING_BALANCE;
        this.reputation = 50;
        this.totalCashEarned = 0;
        // Cash handed over this run rather than earned (see addBonusCash): kept apart so it never counts as XP, but the email
        // requests to earn cash count it
        this.bonusCashEarned = 0;
        this.rankManager = rankManager;
        this.developmentsUnderConstruction = [];
        this.developmentUpgradeLevels = {};
        // Line-upgrade level per connected city, keyed by name exactly like developmentUpgradeLevels - see
        // getCityLineLevel() below for why it can't live as a field on the City object itself.
        this.cityLineLevels = {};
        // Custom names players have given developments: original name -> custom name. Only ever used for display.
        this.developmentNames = {};
        // Real-world date (ISO string) a connected city, or a built/launched/purchased development or upgrade,
        // was completed - keyed by name exactly like developmentUpgradeLevels/cityLineLevels above, and for the
        // same reason: City/Development/Upgrade objects are shared singletons rebuilt fresh from their registries
        // on every load, not restored from the save (see SaveManager), so this can't live as a field on them.
        // Missing from these maps (anything owned before this feature shipped) just means the card shows no
        // date, rather than a fabricated one.
        this.cityConnectedDates = {};
        this.developmentBuiltDates = {};
        // Arriving loops greeted in this run (a prestige starts it again, like the farewell count)
        this.greetingsGiven = 0;
        // Reputation actually earned this run (gains only, not spends) - a separate running total from
        // `reputation` itself, which also falls when Reputation is spent. Starts again each run, unlike
        // lifetimeReputationEarned below.
        this.reputationEarnedThisRun = 0;
        // This run's totalCashEarned/reputationEarnedThisRun reset every run; these two don't - see their
        // constants above for where they're actually kept.
        this.lifetimeCashEarned = loadLifetimeNumber(LIFETIME_CASH_KEY);
        this.lifetimeReputationEarned = loadLifetimeNumber(LIFETIME_REP_KEY);
        this.lifetimeExperimentalTechClaims = loadLifetimeNumber(LIFETIME_EXPTECH_CLAIMS_KEY);
        this.lifetimeCityClaims = loadLifetimeMap(LIFETIME_CITY_CLAIMS_KEY);
        this.lifetimeCitySkips = loadLifetimeMap(LIFETIME_CITY_SKIPS_KEY);
        this.lifetimeEventIncomeGained = loadLifetimeNumber(LIFETIME_EVENT_GAINED_KEY);
        this.lifetimeEventIncomeLost = loadLifetimeNumber(LIFETIME_EVENT_LOST_KEY);
    }

    // Bumps Experimental Technology's lifetime claim count - see purchaseDevelopment below, the only place
    // this is called, right after the current tier's Prestige Points have already been paid out. Doubling the
    // count here, rather than when it's claimed, is what makes the NEXT claim (a future run's) twice as rich.
    claimExperimentalTechnology() {
        this.lifetimeExperimentalTechClaims += 1;
        saveLifetimeNumber(LIFETIME_EXPTECH_CLAIMS_KEY, this.lifetimeExperimentalTechClaims);
    }

    // Called from App.jsx's pickCityFromOffer and the Lobbying Suavity picker (which only claims): a city picked from
    // a rank-up's offer of several bumps its claim count; every other city that offer showed (whether passed over for the one
    // chosen, or rerolled away without being chosen at all) bumps its skip count instead.
    recordCityClaim(cityName) {
        this.lifetimeCityClaims[cityName] = (this.lifetimeCityClaims[cityName] || 0) + 1;
        saveLifetimeMap(LIFETIME_CITY_CLAIMS_KEY, this.lifetimeCityClaims);
    }

    recordCitySkip(cityName) {
        this.lifetimeCitySkips[cityName] = (this.lifetimeCitySkips[cityName] || 0) + 1;
        saveLifetimeMap(LIFETIME_CITY_SKIPS_KEY, this.lifetimeCitySkips);
    }

    unlockReward(reward) {
        // Already built: a city reconnected after a disconnect keeps the development it brought (see disconnectCity), and
        // reconnecting it used to put that development back on the unlocked lists as well, as if it could be built again
        if (this.purchasedDevelopments.includes(reward) || this.purchasedUpgrades.includes(reward)) return;
        if (!this.unlockedRewards.includes(reward)) this.unlockedRewards.push(reward);
        if (reward instanceof Upgrade && !this.unlockedUpgrades.includes(reward)) this.unlockedUpgrades.push(reward);
        if (reward instanceof Development && !this.unlockedDevelopments.includes(reward)) this.unlockedDevelopments.push(reward);
    }

    unlockCity(city) {
        if (!this.unlockedCities.includes(city)) this.unlockedCities.push(city);
    }

    // Cash that is handed over rather than earned: Progress page rewards, the lump sum of a positive event and Personal
    // Image Branding's farewell and greeting cash. It goes into
    // the balance only, so it can't count towards XP (a single payout used to skip several ranks), the Prestige cash points or
    // the cash-earned totals. Same as the Sign-On Bonus, which also goes straight into the balance.
    addBonusCash(amount) {
        if (Number.isFinite(amount) && amount > 0) { this.balance += amount; this.bonusCashEarned += amount; }
    }

    // Adds to the lifetime totals of income Global Events have brought in and cost (each >= 0). Saved only when a total
    // has grown by a whole pound or more, as it's called every second with small amounts
    recordGlobalEventIncome(gained, lost) {
        if (Number.isFinite(gained) && gained > 0) {
            const before = Math.round(this.lifetimeEventIncomeGained);
            this.lifetimeEventIncomeGained += gained;
            if (Math.round(this.lifetimeEventIncomeGained) !== before) saveLifetimeNumber(LIFETIME_EVENT_GAINED_KEY, this.lifetimeEventIncomeGained);
        }
        if (Number.isFinite(lost) && lost > 0) {
            const before = Math.round(this.lifetimeEventIncomeLost);
            this.lifetimeEventIncomeLost += lost;
            if (Math.round(this.lifetimeEventIncomeLost) !== before) saveLifetimeNumber(LIFETIME_EVENT_LOST_KEY, this.lifetimeEventIncomeLost);
        }
    }

    addCash(amount) {
    if (amount > 0) {
        this.totalCashEarned += amount;
        this.balance += amount;
        this.lifetimeCashEarned += amount;
        saveLifetimeNumber(LIFETIME_CASH_KEY, this.lifetimeCashEarned);
    } else {
        this.balance = Math.max(0, this.balance + amount);
    }
}

    addReputation(amount) {
        if (amount > 0) {
            this.reputationEarnedThisRun += amount;
            this.lifetimeReputationEarned += amount;
            saveLifetimeNumber(LIFETIME_REP_KEY, this.lifetimeReputationEarned);
        }
        this.reputation = Math.max(0, this.reputation + amount);
    }

    spendReputation(amount) {
        if (this.reputation >= amount) { this.reputation -= amount; return true; }
        return false;
    }

    spendCash(amount) {
        if (this.balance >= amount) { this.balance -= amount; return true; }
        return false;
    }

    purchaseCity(city) {
        if (this.purchasedCities.includes(city)) return;
        if (!this.cityConnectedDates[city.name]) this.cityConnectedDates[city.name] = new Date().toISOString();
        city.rewards.forEach(reward => this.unlockReward(reward));
        this.purchasedCities.push(city);
        this.unlockedCities = this.unlockedCities.filter(c => c !== city);
        // Colour Theory: a newly connected city opens at Line Level 1, with no cash or Reputation paid. Not the home city
        // (the first one connected): it never earns, its line can't be upgraded, and a free level there only put a
        // pointless "LVL 1" on its card. Nor a city whose line can't be upgraded at all (the tier 0 Antarctic Peninsula).
        if (PrestigeManager.owns('colourTheory') && this.purchasedCities[0] !== city && this.canUpgradeCityLine(city)
            && !this.cityLineLevels[city.name]) this.cityLineLevels[city.name] = 1;
    }

    // The date shown on a development's or upgrade's card. Kept if it already has one.
    recordBuiltDate(item) {
        if (!this.developmentBuiltDates[item.name]) this.developmentBuiltDates[item.name] = new Date().toISOString();
    }

    purchaseDevelopment(development) {
        const isUnlocked = this.unlockedDevelopments.includes(development) || this.unlockedUpgrades.includes(development);
        if (!isUnlocked) return;
        if (this.purchasedDevelopments.includes(development) || this.purchasedUpgrades.includes(development)) return;
        if (!this.developmentBuiltDates[development.name]) this.developmentBuiltDates[development.name] = new Date().toISOString();
        if (development instanceof Upgrade) {
            this.purchasedUpgrades.push(development);
            if (development.effectType === 'prestigePoints') {
                PrestigeManager.award(development.effectValue, development.name);
                // Experimental Technology's own tier (see ExperimentalTechnology.js) only climbs once it's actually
                // been bought - not just by time or runs passing - so the claim is counted here, after the payout.
                if (development.name === 'Experimental Technology') this.claimExperimentalTechnology();
            }
            this.unlockedUpgrades = this.unlockedUpgrades.filter(u => u !== development);
        } else {
            this.purchasedDevelopments.push(development);
            // Colour Theory: a development that earns money opens at Upgrade Level 1, with no cash or Reputation paid
            if (development.revenue && PrestigeManager.owns('colourTheory') && !this.developmentUpgradeLevels[development.name]) this.developmentUpgradeLevels[development.name] = 1;
            this.unlockedDevelopments = this.unlockedDevelopments.filter(d => d !== development);
        }
        this.unlockedRewards = this.unlockedRewards.filter(r => r !== development);
    }

    // Every city a rank-up could hand out: not connected, not already unlocked. The Antarctic Peninsula is the
    // secret finale city, so it is never part of a normal unlock. Lobbying Suavity lets the player pick from these.
    getUnlockableCities(allCities) {
        return allCities.filter(city =>
            city.continent !== 'Antarctica' &&
            !this.purchasedCities.includes(city) && !this.unlockedCities.includes(city)
        );
    }

        // exclude: a city that must not come back, e.g. the one being re-rolled away (bug #106).
        getRandomUnlockedCity(allCities, exclude = null) {
        const eligible = this.getUnlockableCities(allCities).filter(city => city !== exclude);
        if (eligible.length === 0) return null;
        return eligible[Math.floor(Math.random() * eligible.length)];
    }

    // The cities a rank-up offers to choose from: `count` random cities from the unlockable pool, or fewer when
    // fewer are left. `exclude` is the previous offer when re-rolling: those cities only come back to fill the
    // offer if there are not enough others.
    getCityChoices(allCities, count, exclude = []) {
        const pool = this.getUnlockableCities(allCities);
        const shuffle = (list) => {
            const a = [...list];
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        };
        const fresh = shuffle(pool.filter(city => !exclude.includes(city)));
        const offer = fresh.slice(0, count);
        if (offer.length < count) offer.push(...shuffle(pool.filter(city => exclude.includes(city))).slice(0, count - offer.length));
        return offer;
    }

    removeUnlockedCity(city) {
        this.unlockedCities = this.unlockedCities.filter(c => c !== city);
    }

    disconnectCity(city) {
        this.purchasedCities = this.purchasedCities.filter(c => c !== city);
        if (!this.unlockedCities.includes(city)) this.unlockedCities.push(city);
        // Only a connected city can have its line upgraded, so a disconnected one's level resets - same as a
        // removed development's upgrade level (see removeDevelopment) - rather than letting it quietly keep a
        // paid-for level that reconnecting would otherwise hand back for free.
        delete this.cityLineLevels[city.name];
        // Reconnected later, it shows the new date, not the original one
        delete this.cityConnectedDates[city.name];
        city.rewards.forEach(reward => {
            // A reward that is already built, or being built right now, stays (otherwise its build would be lost)
            const isBuilt = this.purchasedDevelopments.some(d => d.name === reward.name) ||
                            this.purchasedUpgrades.some(u => u.name === reward.name) ||
                            this.developmentsUnderConstruction.some(d => d.name === reward.name);
            if (!isBuilt) {
                this.unlockedDevelopments = this.unlockedDevelopments.filter(d => d.name !== reward.name);
                this.unlockedUpgrades = this.unlockedUpgrades.filter(u => u.name !== reward.name);
                this.unlockedRewards = this.unlockedRewards.filter(r => r.name !== reward.name);
            }
        });
    }

    // Early Retirement is unlocked at Rank 50 and paid for with Reputation, not cash, and it is not built
    // (no construction time). Owning it lets the player prestige.
    hasEarlyRetirement() {
        return this.purchasedUpgrades.some(u => u.effectType === 'earlyRetirement');
    }

    buyEarlyRetirement(upgrade) {
        if (!upgrade || upgrade.effectType !== 'earlyRetirement') return false;
        if (!this.unlockedUpgrades.includes(upgrade) || this.hasEarlyRetirement()) return false;
        const repCost = upgrade.effectValue;
        if (this.reputation < repCost) return false;
        this.addReputation(-repCost);
        if (!this.developmentBuiltDates[upgrade.name]) this.developmentBuiltDates[upgrade.name] = new Date().toISOString();
        this.purchasedUpgrades.push(upgrade);
        this.unlockedUpgrades = this.unlockedUpgrades.filter(u => u !== upgrade);
        return true;
    }

    // What to show for a development: its custom name if it has one, otherwise its own name
    getDevelopmentName(development) {
        return this.developmentNames[development.name] || development.name;
    }

    hasCustomDevelopmentName(development) {
        return !!this.developmentNames[development.name];
    }

    // Only a built development (not an upgrade, and not one still being built) can be renamed
    canRenameDevelopment(development) {
        return this.purchasedDevelopments.includes(development);
    }

    // Gives a built development a new name for getRenameRepCost() Reputation. Typing its original name back removes
    // the custom name; that costs the same. Nothing is charged when the name wouldn't change, or can't be afforded.
    renameDevelopment(development, rawName) {
        if (!this.canRenameDevelopment(development)) return false;
        const name = resolveDevelopmentName(development, rawName);
        if (!name) return false;
        if (name === this.getDevelopmentName(development)) return false;
        if (!this.spendReputation(getRenameRepCost())) return false;
        if (name === development.name) delete this.developmentNames[development.name];
        else this.developmentNames[development.name] = name;
        return true;
    }

    // Takes a built development out: it goes back to Available to build, with its upgrade levels and custom name gone.
    // Costs `repCost` Reputation (so none can be taken that isn't there) and pays back `refund` cash, which is a
    // refund and not earnings.
    removeDevelopment(development, repCost = DEV_REMOVE_REP_COST, refund = 0) {
        if (!this.canRenameDevelopment(development)) return false;
        if (repCost > 0 && !this.spendReputation(repCost)) return false;
        if (refund > 0) this.balance += refund;
        this.purchasedDevelopments = this.purchasedDevelopments.filter(d => d !== development);
        delete this.developmentUpgradeLevels[development.name];
        delete this.developmentNames[development.name];
        // Built again later, it shows the new date, not the original one
        delete this.developmentBuiltDates[development.name];
        // It can be built again only while a connected city still offers it (a city may have been disconnected since)
        if (this.purchasedCities.some(c => c.rewards.some(r => r.name === development.name))) this.unlockReward(development);
        return true;
    }

    getDevelopmentUpgradeLevel(development) {
        return this.developmentUpgradeLevels[development.name] || 0;
    }

    getDevelopmentUpgradeCostInfo(development, upgradeDiscountMultiplier = 1.0) {
        const currentLevel = this.getDevelopmentUpgradeLevel(development);
        const nextLevel = currentLevel + 1;
        if (nextLevel > MAX_DEV_LEVEL) return null;
        return {
            nextLevel,
            // The tiny tolerance stops decimal rounding knocking £1 off a round price (£61,249 for 35% of £175,000)
            cashCost: Math.floor(development.cost * UPGRADE_CASH_PCTS[nextLevel] * upgradeDiscountMultiplier + 1e-6),
            // Good Standing: upgrading developments and cities costs half the Reputation
            repCost: PrestigeManager.owns('goodStanding') ? Math.floor(UPGRADE_REP_COSTS[nextLevel] / 2) : UPGRADE_REP_COSTS[nextLevel],
            boostPct: UPGRADE_BOOST_PCTS[nextLevel],
            totalPct: UPGRADE_TOTAL_PCTS[nextLevel],
        };
    }

    upgradeDevelopment(development, upgradeDiscountMultiplier = 1.0) {
        // Only a finished development can be upgraded (the page only offers it then, but the game checks too, as it does
        // for a city's line)
        if (!this.purchasedDevelopments.includes(development)) return false;
        const info = this.getDevelopmentUpgradeCostInfo(development, upgradeDiscountMultiplier);
        if (!info) return false;
        if (this.balance < info.cashCost || this.reputation < info.repCost) return false;
        this.spendCash(info.cashCost);
        this.addReputation(-info.repCost);
        this.developmentUpgradeLevels[development.name] = info.nextLevel;
        return true;
    }

    // ── City line upgrades ──────────────────────────────────────────────────────────────────────────────────
    // Mirrors the development-level methods above, but keyed by city name and priced off what the city cost to
    // connect (see LINE_BASE_COST). Only a connected city can have its line upgraded.
    getCityLineLevel(city) {
        return this.cityLineLevels[city.name] || 0;
    }

    // Whether a city's line can ever be upgraded. The secret tier 0 Antarctic Peninsula is the finale, a research base
    // that earns a small fixed income (about 20 passengers a departure), so its line is simply never offered for upgrade,
    // even though the price table has a tier 0 connection price. This is the one place to lift that.
    canUpgradeCityLine(city) {
        return !!city && city.tier > 0;
    }

    getCityLineUpgradeCostInfo(city) {
        if (!this.canUpgradeCityLine(city)) return null;
        if (!this.purchasedCities.includes(city)) return null;
        // The home city earns nothing, and a line level on it is dropped on the next load (SaveManager.loadGame), so it
        // can't be bought here either: only the Cities page hid the button, and a paid-for level would have vanished
        if (city === this.purchasedCities[0]) return null;
        const currentLevel = this.getCityLineLevel(city);
        const nextLevel = currentLevel + 1;
        if (nextLevel > MAX_LINE_LEVEL) return null;
        const baseCost = LINE_BASE_COST[city.tier] || 0;
        return {
            nextLevel,
            cashCost: Math.floor(baseCost * LINE_LEVEL_CASH_MULT * Math.pow(LINE_LEVEL_CASH_GROWTH, nextLevel - 1) + 1e-6),
            repCost: PrestigeManager.owns('goodStanding') ? Math.floor(LINE_LEVEL_REP_COSTS[nextLevel] / 2) : LINE_LEVEL_REP_COSTS[nextLevel],
            boostPct: LINE_LEVEL_INCOME_PCT,
            totalPct: LINE_LEVEL_INCOME_PCT * nextLevel,
        };
    }

    upgradeCityLine(city) {
        const info = this.getCityLineUpgradeCostInfo(city);
        if (!info) return false;
        if (this.balance < info.cashCost || this.reputation < info.repCost) return false;
        this.spendCash(info.cashCost);
        this.addReputation(-info.repCost);
        this.cityLineLevels[city.name] = info.nextLevel;
        return true;
    }
}