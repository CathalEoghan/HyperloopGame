import { PrestigeManager } from '../PrestigeManager/PrestigeManager.js';
import { PRESTIGE_VALUES as PV } from '../PrestigeManager/prestigeUpgrades.js';
import { ACHIEVEMENT_IDS } from '../AchievementManager/achievements.js';
import { INCOME_SCALE } from './incomeScale.js';
import { allCities } from '../../CityManager/CityRegistry.js';
import { DEV_REMOVE_REP_COST } from '../ProgressionManager/ProgressionManager.js';
import { getCapacityMultiplier, getCapacityPercent, getTierCapacity, getDemandBand } from './capacityCurve.js';
import { isBirthday } from '../PrestigeManager/birthday.js';

// How long before a departure, and after an arrival, its passengers are physically standing in the terminal
// (not sealed in a pod mid-flight, where they can't shop) - shared with the UI's footfall count
// (see hyperloop-ui/src/utils/loops.js, which imports these) and spelled out in getDevelopmentBusyExplanation
// below so the player can learn the rule rather than just seeing a bare count.
export const DEPARTURE_FOOTFALL_HOURS = 3;
export const ARRIVAL_FOOTFALL_MINUTES = 60;

// Cached against the raw stored string: income maths asks for this once per city, every second
let achievementCache = { raw: undefined, n: 0 };

const SECONDS_IN_A_DAY = 86400;
const POPULATION_INCOME_MODIFIER = 0.0001 * INCOME_SCALE;
// VIP passengers: the chance a departure has one (x10 with VIP Pods), and how much more their farewell is worth.
const VIP_BASE_CHANCE = 0.02;
const VIP_REP_MULTIPLIER = 5;

// Tier 0 is the Antarctic Peninsula: a research base that sees about 20 people a departure, so it earns tier 1's
// rate per passenger (£40 a day each) and no more - a little pocket money, not a real line.
const TIER_INCOME = {
    0: 800 * INCOME_SCALE,
    1: 10000 * INCOME_SCALE,
    2: 50000 * INCOME_SCALE,
    3: 100000 * INCOME_SCALE
};
// Terminal footfall: how much of their 10-100% a development earns, floored at 10% with nobody in the building, +5%
// for every loop currently putting people in the terminal - a departure from 3 hours out (early arrivals, security)
// until it leaves, or an arrival for an hour after it lands (bags, deciding where to go). A loop mid-flight, sealed
// in its pod, contributes nothing (see getTerminalFootfallCount in utils/loops.js, and
// EconomyManager.setBoardLoopCount, set by the UI each tick from that count).
// Rainforest Conservation Projects: the cities this close to the equator (degrees of latitude, north or south) earn its bonus
export const EQUATOR_BONUS_MAX_LATITUDE = 10;
// Arctic Tourism Initiatives: the cities further north than this (degrees of latitude) earn its bonus
export const ARCTIC_BONUS_MIN_LATITUDE = 60;
const DEV_BUSY_FLOOR_PCT = 10;   // with the Delivery Drones Prestige upgrade the floor is PRESTIGE_VALUES.deliveryDronesFootfallFloor instead
const DEV_BUSY_PCT_PER_LOOP = 5;
const DEV_BUSY_CEILING_PCT = 100;
// A live passive-income event nudges how busy the terminal looks, not just the headline income figure: a Profits
// Surge/Viral Coverage/etc. shifts the busy% up, a Staff Sickness/Bad Press/etc. shifts it down. This stacks on
// top of (doesn't replace) the flat passive multiplier calculateDailyIncome applies for the same event - the event
// both scales development income directly and makes the busy status itself visibly reflect what's going on.
const DEV_BUSY_EVENT_SHIFT_PCT = 20;

// A city's own base income (tier plus population), with no boosts: used for the city card, for the Work
// calculation, and for the Schedule loop preview's estimated daily income - all from the one formula.
export function baseCityIncome(city) {
    return (TIER_INCOME[city.tier] || 0) + city.population * POPULATION_INCOME_MODIFIER;
}

// A Work click is worth this many seconds of the player's BASE income: tier and population income of every connected
// city on the departure timetable plus the (levelled) revenue of every development, before any boost, event or
// Prestige perk. Work only grows by connecting, scheduling and building, by the Work upgrades, or by Prestige Work
// perks, so passive boosts (including how busy a connection or the terminal happens to be right now) never inflate
// it. A city off the timetable, or the home city (which never earns), adds nothing. The minimum keeps the very
// first clicks worthwhile.
const WORK_SECONDS_OF_INCOME = 10;
const WORK_MIN_CLICK = 250;
// How much a click can vary: between 1/3 and 5/3 of the average (the same spread as before)
const WORK_ROLL_MIN = 1 / 3;
const WORK_ROLL_SPREAD = 4 / 3;

// Levels 1-3 are the original curve; 4-10 each add a further flat +50% (see UPGRADE_CASH_PCTS in
// ProgressionManager.js for the steadily steeper cost that pays for them).
const UPGRADE_MULTIPLIERS = [1.0, 1.15, 1.50, 2.00, 2.50, 3.00, 3.50, 4.00, 4.50, 5.00, 5.50];
// A city's own "line upgrade" levels (see getCityLineUpgradeCostInfo in ProgressionManager.js): +40% income per
// level, flat, for all 10 levels - the cost side is what makes each level progressively less worth it.
const LINE_LEVEL_INCOME_PCT = 0.40;

// Home-country bonus per local-transport upgrade. The six starter cities set their own value; any other home city
// (Personal Favours) gets one from the same idea, smaller for countries with more cities: 24% / sqrt(cities in the
// country), capped at 20% (bug #153). 1-2 cities: 20%, 7 cities: 9%, 35 cities: 4%.
const citiesPerCountry = {};
allCities.forEach(c => { citiesPerCountry[c.country] = (citiesPerCountry[c.country] || 0) + 1; });
export function getLocalCountryBoostValue(city) {
    if (!city) return 0;
    if (city.localCountryBoostValue > 0) return city.localCountryBoostValue;
    const n = citiesPerCountry[city.country] || 1;
    return Math.round(Math.min(0.20, 0.24 / Math.sqrt(n)) * 100) / 100;
}

export class EconomyManager {
    constructor(progressionManager) {
        this.progressionManager = progressionManager;
                this.activeEvent = null;
        // City name → { lat, lng }. Set once by the UI so every income calculation
        // (not just the ones that pass coordinates) applies the Arctic/Equator upgrades.
        this.coordinates = null;
        // When this save was created, set by the UI. Lets the figures shown on screen include the Founders' Hall bonus.
        this.createdAt = null;
        // How many loops are currently putting people in the home terminal (see getTerminalFootfallBreakdown in
        // utils/loops.js) - not loops literally in the air, whose passengers can't shop. Set once by the UI each
        // tick, since this manager has no access to the schedule storage that lives in the UI layer.
        this.boardLoopCount = 0;
        // While calculateOfflineIncome steps through an absence, the moment of the step being priced. Every
        // holiday, season, month, weekday and time-of-day boost reads the clock through _now(), so each step is
        // paid at the boosts that were running then, not the ones running when the player came back.
        this._clockMs = null;
        // The same count, split into departures-about-to-leave vs. arrivals-just-landed, so the busy status can
        // explain itself (e.g. "2 loops nearing departure, 1 just arrived") instead of just showing a bare number.
        this.boardLoopBreakdown = { departures: 0, arrivals: 0 };
        // City name → the hour (0-23) that city's loop is timetabled to depart. Set once by the UI each tick from
        // the timetable, since this manager has no access to the schedule storage that lives in the UI layer (same
        // pattern as boardLoopCount above). Connection demand/capacity is driven by this scheduled hour rather than
        // the live clock - a loop timetabled for the afternoon earns at afternoon demand all day, not whatever hour
        // it happens to be when the player looks: unlike developments (whose footfall is genuinely live), a city's
        // own timetabled slot is what decides how many people turn up for it.
        this.cityScheduleHours = {};
        // Global Events (utils/globalEvents.js): (cityName, ms) => the event on in that city at that moment, or null. Set by
        // the UI, which holds the events and knows whether the feature has opened. An event multiplies its own city's
        // income only; read through _now(), so an offline payout is priced at the events that were on at each moment.
        this.cityEventAt = null;
    }

    // The Global Event on in a city right now (or at the moment being priced offline), or null
    getCityEvent(city) {
        if (typeof this.cityEventAt !== 'function' || !city) return null;
        try { return this.cityEventAt(city.name, this._now().getTime()) || null; } catch { return null; }
    }

    setBoardLoopCount(count, breakdown = null) {
        this.boardLoopCount = Math.max(0, count || 0);
        if (breakdown) this.boardLoopBreakdown = { departures: Math.max(0, breakdown.departures || 0), arrivals: Math.max(0, breakdown.arrivals || 0) };
    }

    setCityScheduleHours(hoursByName) {
        this.cityScheduleHours = hoursByName || {};
    }

    getUpgradeSum(effectType) {
        return this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === effectType)
            .reduce((sum, u) => sum + u.effectValue, 0);
    }

    // Social Media Managers (Port Louis): a boost for any city that is the only one purchased in its country -
    // rewards spreading out to minor destinations instead of just stacking up a handful of big ones. Most
    // small countries only ever have one city in the game at all, so for those this is a standing bonus rather
    // than a temporary early-game one; that's intentional, not a bug.
    getSoleCityInCountryBoost(city) {
        if (!this.hasUpgrade('soleCityInCountryBoost')) return 0;
        const countryCityCount = this.progressionManager.purchasedCities.filter(c => c.country === city.country).length;
        if (countryCityCount !== 1) return 0;
        return this.getUpgradeSum('soleCityInCountryBoost');
    }

    // Home-country bonus from the local-transport upgrades. Each one adds the home city's own
    // localCountryBoostValue, which is smaller for countries with more cities (New York 3%,
    // London 12%, Dubai 20%), so no starting city gets a far bigger bonus than another (bug #60).
    getLocalCountryBoost() {
        const homeCity = this.progressionManager.purchasedCities[0];
        if (!homeCity) return 0;
        const count = this.progressionManager.purchasedUpgrades.filter(u => u.effectType === 'localCountryBoost').length;
        return getLocalCountryBoostValue(homeCity) * count;
    }

    // The season the boosts follow right now, for the breakdown labels: shifted six months for a southern home city,
    // the same way getCurrentSeasonUpgrade picks the upgrade (bug #156).
    getCurrentSeasonName() {
        const homeCity = this.progressionManager.purchasedCities[0];
        const homeLat = homeCity ? this.coordinates?.[homeCity.name]?.lat : undefined;
        const month = (this._now().getMonth() + (typeof homeLat === 'number' && homeLat < 0 ? 6 : 0)) % 12;
        return month >= 2 && month <= 4 ? 'Spring' : month >= 5 && month <= 7 ? 'Summer' : month >= 8 && month <= 10 ? 'Autumn' : 'Winter';
    }

    // Prestige upgrades. All percentages are additive with the normal boosts.
    // Unique achievements unlocked, read from the ids stored in 'hyperloop_achievements'. This is what Anniversary
    // Sales and Trophy Cabinet scale with.
    getUniqueAchievementCount() {
        let raw = null;
        try { raw = localStorage.getItem('hyperloop_achievements'); } catch { /* storage unavailable */ }
        if (raw !== achievementCache.raw) {
            let n = 0;
            try {
                const list = JSON.parse(raw);
                if (Array.isArray(list)) n = new Set(list.filter(id => ACHIEVEMENT_IDS.has(id))).size;
            } catch { /* unreadable: none */ }
            achievementCache = { raw, n };
        }
        return achievementCache.n;
    }

    // Prestige percentage perks are multipliers applied after all the ordinary boosts have been added up, so each one
    // keeps its full effect however many other boosts are owned (bug #147). Values live in PRESTIGE_VALUES.

    // Generational Wisdom: x(1 + 5%) for every Prestige Point currently held, so spending points gives some of it back
    getGenerationalWisdomMultiplier() {
        return PrestigeManager.owns('generationalWisdom') ? 1 + PV.generationalWisdomPerPoint * PrestigeManager.pointsHeld() : 1;
    }

    getTrophyCabinetMultiplier() {
        return PrestigeManager.owns('trophyCabinet') ? 1 + PV.trophyCabinetPerAchievement * this.getUniqueAchievementCount() : 1;
    }

    // The perks that apply to one kind of income, as [name, multiplier] pairs (only the ones that do something).
    prestigeMultipliers(kind) {
        const list = [];
        if (PrestigeManager.owns('staffFeedbackForms')) list.push(['Staff Feedback Forms', PV.staffFeedbackForms]);
        const wisdom = this.getGenerationalWisdomMultiplier();
        if (wisdom > 1) list.push(['Generational Wisdom', wisdom]);
        const trophies = this.getTrophyCabinetMultiplier();
        if (trophies > 1) list.push(['Trophy Cabinet', trophies]);
        if (kind === 'dev' && PrestigeManager.owns('irresistibleDiscounts')) list.push(['Irresistible Discounts', PV.irresistibleDiscounts]);
        if (kind === 'city' && PrestigeManager.owns('globalTicketCuts')) list.push(['Global Ticket Cuts', PV.globalTicketCuts]);
        // Birthday Gift: all day on the player's birthday (by the clock the income is being worked out for, so an offline
        // stretch pays it for the hours that fell on the day)
        if (PrestigeManager.owns('birthdayGift') && isBirthday(this._now())) list.push(['Birthday Gift', PV.birthdayGiftIncome]);
        return list;
    }

    getPrestigeDevMultiplier() {
        return this.prestigeMultipliers('dev').reduce((m, [, v]) => m * v, 1);
    }

    getPrestigeCityMultiplier() {
        return this.prestigeMultipliers('city').reduce((m, [, v]) => m * v, 1);
    }

    // The breakdown popups: a "Modifiers:" heading, the + lines (added together), then the x lines (multiplied), then the
    // total, which is the (+X%) shown beside the income. The symbols and the order carry the maths.
    // extra: one more × line ({ mult, label }) or a list of them (a city's line upgrade and its Global Event); a total
    // that comes out below the base (a Global Event cut) is written "-20%"
    finishBreakdown(lines, additive, kind, extra = null) {
        const extras = (Array.isArray(extra) ? extra : [extra]).filter(x => x?.label);
        const mults = this.prestigeBoostLines(kind);
        const founders = this.foundersHallLine();
        if (founders) mults.push(founders);
        extras.forEach(x => mults.push(x.label));
        const prestige = kind === 'dev' ? this.getPrestigeDevMultiplier() : this.getPrestigeCityMultiplier();
        const extraMult = extras.reduce((m, x) => m * (x.mult ?? 1), 1);
        const totalBoost = (1 + additive) * prestige * extraMult * this.getFoundersHallMultiplier() - 1;
        const out = [...lines, ...mults];
        if (out.length === 0) return { lines: out, totalBoost };
        const pct = Math.round(totalBoost * 100);
        return { lines: ['Modifiers:', ...out, ...(out.length > 1 ? [`Total: ${pct < 0 ? '-' : '+'}${Math.abs(pct).toLocaleString('en-GB')}%`] : [])], totalBoost };
    }

    // Lines for the boost breakdown popups.
    prestigeBoostLines(kind) {
        const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '');
        return this.prestigeMultipliers(kind).map(([name, v]) => `${name}: ×${fmt(v)}`);
    }

    // The chance a negative event is skipped. Each owned reduction upgrade cuts whatever chance is left by its own
    // share (1 - the product of what each leaves through), so they stack without ever reaching 100% - five of the
    // six 20% upgrades used to add up to a guaranteed skip, which is what the Crisis Avoidance Specialists Prestige
    // perk is for.
    getNegativeEventReduction() {
        const stillGetsThrough = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'negativeEventReduction')
            .reduce((left, u) => left * (1 - Math.min(1, Math.max(0, u.effectValue))), 1);
        return 1 - stillGetsThrough;
    }

    hasUpgrade(effectType) {
        return this.progressionManager.purchasedUpgrades.some(u => u.effectType === effectType);
    }

    // Every 2 Reputation currently banked is worth +1% to both development and city income (uncapped - Reputation
    // can run well past what any other single bonus in the game reaches). It reads the live balance rather than
    // a running total ever earned, so spending Reputation on a reroll, a rename or Early Retirement is a genuine
    // trade-off: it costs you this bonus too, not just the Reputation itself.
    getReputationIncomeBonus() {
        return this.progressionManager.reputation / 200
    }

    // The Reputation bonus as it's written in every income tooltip: "+197.5%", "+1,250%". Every 2 Reputation is +1%,
    // so an odd balance is worth a half - shown as it is, rather than rounded up (1 Reputation used to read "+1%",
    // the same as 2), and with thousands separators to match the "(+1,308%)" total it adds up to.
    formatReputationIncomeBonus() {
        return `+${(this.getReputationIncomeBonus() * 100).toLocaleString('en-GB', { maximumFractionDigits: 1 })}%`
    }

    hasUpgradeByName(name) {
        return this.progressionManager.purchasedUpgrades.some(u => u.name === name);
    }

    // The per-category income boost for a development's category - Food/Recreation/Shopping/Service's own named
    // upgrade, plus Lost & Found Office (Novosibirsk, one upgrade boosting Shopping and Recreation at once rather
    // than a separately-named upgrade for each). Kept in one place so every caller that needs a development's
    // category boost (the three income functions below, and getCategoryMultiplier here) uses the exact same
    // figure - previously getEffectiveDevIncomeWithBoosts, getDevBoostBreakdown and calculateDevelopmentIncome
    // each rebuilt this themselves without the Lost & Found Office addition, so that upgrade boosted nothing a
    // player's income actually used it for.
    getCategoryBoost(category) {
        const effectTypeMap = {
            'Food':       'foodIncome',
            'Recreation': 'recreationIncome',
            'Shopping':   'shoppingIncome',
            'Service':    'serviceIncome',
        };
        const effectType = effectTypeMap[category];
        let boost = effectType ? this.getUpgradeSum(effectType) : 0;
        if (category === 'Shopping' || category === 'Recreation') boost += this.getUpgradeSum('lostAndFoundBoost');
        return boost;
    }

    getCategoryMultiplier(category) {
        return 1 + this.getCategoryBoost(category);
    }

    // Which connected cities are on the departure timetable. A city only earns while it has a scheduled departure.
    // Read from the saved timetable (see utils/timetable.js) and kept for a moment, since the income is worked out
    // for every city on every tick.
    getScheduledNames() {
        const now = Date.now();
        if (this._scheduledCache && now - this._scheduledCache.at < 100) return this._scheduledCache.names;
        let names = new Set();
        try {
            const list = JSON.parse(localStorage.getItem('hyperloop_timetable'));
            if (Array.isArray(list)) names = new Set(list.filter(e => e && typeof e.name === 'string').map(e => e.name));
        } catch { /* no timetable yet: nothing is scheduled */ }
        this._scheduledCache = { at: now, names };
        return names;
    }

    // The home city is the terminal itself, not a destination: it is never on the timetable (you don't depart to
    // where you already are), so it never earns, whatever the timetable says.
    isHomeCity(city) {
        const home = this.progressionManager.purchasedCities[0];
        return !!home && !!city && city.name === home.name;
    }

    isCityEarning(city) {
        if (!city || this.isHomeCity(city)) return false;
        return this.getScheduledNames().has(city.name);
    }

    // The capacity a connection is running at right now (50-100), and how many passengers that means for its tier.
    // The same curve drives the departure/arrival board, the Schedule loop preview and Active Loops (see
    // utils/loops.js), so every passenger count in the game agrees with this one.
    getConnectionCapacityInfo(city, nowMs = Date.now()) {
        const now = new Date(nowMs);
        // The city's own timetabled departure hour, not the live clock (see cityScheduleHours above) - falls back
        // to the current hour for a city with no scheduled slot known yet (it won't be earning anyway in that case).
        const hour = this.cityScheduleHours[city.name] ?? now.getHours();
        const seed = `${city.name}|${now.toDateString()}|${hour}`;
        const percent = getCapacityPercent(hour, seed);
        const capacity = getTierCapacity(city.tier);
        return { percent, capacity, passengers: Math.round(capacity * percent / 100), band: getDemandBand(hour).name, hour, seed };
    }

    getConnectionCapacityMultiplier(city, nowMs = Date.now()) {
        const now = new Date(nowMs);
        const hour = this.cityScheduleHours[city.name] ?? now.getHours();
        const seed = `${city.name}|${now.toDateString()}|${hour}`;
        return getCapacityMultiplier(hour, seed);
    }

    // Terminal footfall: 10% floor, +5% per loop currently putting people in the terminal, capped at 100%. Drives
    // every development's income (see calculateDevelopmentIncome / getEffectiveDevIncomeWithBoosts) - set each
    // tick by the UI via setBoardLoopCount, since this manager has no access to the schedule storage itself.
    getDevelopmentBusyPercent(loopCount = this.boardLoopCount) {
        const floor = this.getDevelopmentBusyFloor();
        const base = floor + DEV_BUSY_PCT_PER_LOOP * loopCount;
        let shift = 0;
        if (this.activeEvent?.effectType === 'passiveBoost') shift = DEV_BUSY_EVENT_SHIFT_PCT;
        else if (this.activeEvent?.effectType === 'passivePenalty') shift = -DEV_BUSY_EVENT_SHIFT_PCT;
        return Math.max(floor, Math.min(DEV_BUSY_CEILING_PCT, base + shift));
    }

    // The footfall the terminal never drops below, even with nobody in it: 10%, or 50% with Delivery Drones (a Prestige
    // upgrade). It is also where the count starts, so each loop's +5% is added on top of it - with the drones, 10 loops
    // fill the terminal instead of 18. A negative event can't push it under the floor either.
    getDevelopmentBusyFloor() {
        return PrestigeManager.owns('deliveryDrones') ? PV.deliveryDronesFootfallFloor : DEV_BUSY_FLOOR_PCT;
    }

    getDevelopmentBusyMultiplier() {
        return this.getDevelopmentBusyPercent() / 100;
    }

    // The plain-English reason behind the busy%, for a tooltip on the status itself: how many loops in the
    // departures/arrivals breakdown (see boardLoopBreakdown, set by setBoardLoopCount) are actually contributing,
    // with the footfall windows spelled out so the player can learn the rule, not just see a number.
    getDevelopmentBusyExplanation() {
        const { departures: dep, arrivals: arr } = this.boardLoopBreakdown;
        // "in the last hour" reads better than "(within 60m)" for the common case; anything else falls
        // back to minutes so this still makes sense if ARRIVAL_FOOTFALL_MINUTES is ever tuned.
        const arrivalWindow = ARRIVAL_FOOTFALL_MINUTES === 60 ? 'in the last hour' : `within ${ARRIVAL_FOOTFALL_MINUTES}m`;
        let explanation = `${dep} loop${dep === 1 ? '' : 's'} ${dep === 1 ? 'is' : 'are'} nearing departure (within ${DEPARTURE_FOOTFALL_HOURS}h), `
            + `${arr} loop${arr === 1 ? '' : 's'} ${arr === 1 ? 'has' : 'have'} just arrived (${arrivalWindow}).`;
        if (this.activeEvent?.effectType === 'passiveBoost') explanation += ` ${this.activeEvent.title} is also drawing in more passengers.`;
        else if (this.activeEvent?.effectType === 'passivePenalty') explanation += ` ${this.activeEvent.title} is also keeping passengers away.`;
        return explanation;
    }

    // The four-band read-out shown on the Development page and in each development's tooltip.
    getDevelopmentBusyStatus() {
        const pct = this.getDevelopmentBusyPercent();
        const explanation = this.getDevelopmentBusyExplanation();
        if (pct >= 100) return { label: 'Very busy', color: '#1e7e34', explanation };
        if (pct >= 75) return { label: 'Busy', color: '#27ae60', explanation };
        if (pct >= 45) return { label: 'Not very busy', color: '#d4ac0d', explanation };
        return { label: 'Not busy', color: '#c0392b', explanation };
    }

    // What a city earns right now: its full income while it is on the timetable, scaled by how busy that connection
    // is at this moment (nothing while it's off the timetable, and the home city never earns at all).
    // (calculateCityIncome is what the city could earn at full capacity, for the cards and the bonuses that go by it.)
    calculateCityEarning(city, coordinates = null) {
        if (!this.isCityEarning(city)) return 0;
        return this.calculateCityIncome(city, coordinates) * this.getConnectionCapacityMultiplier(city);
    }

    // What a city earns per day before any boost (tier plus population): the first line of the city card.
    getCityBaseIncome(city) {
        return baseCityIncome(city);
    }

    // The multiplier a city's own line-upgrade level gives (x1, x1.4, x1.8, ... up to x5 at level 10).
    getCityLineMultiplier(city) {
        const rawLevel = Math.floor(Number(this.progressionManager.cityLineLevels[city.name])) || 0;
        const level = Math.max(0, Math.min(10, rawLevel));
        return 1 + LINE_LEVEL_INCOME_PCT * level;
    }

    // The multiplier a development's upgrade level gives (x1 up to x5.5 at level 10), shown on the development card.
    getDevLevelMultiplier(development) {
        const rawLevel = Math.floor(Number(this.progressionManager.developmentUpgradeLevels[development.name])) || 0;
        return UPGRADE_MULTIPLIERS[Math.max(0, Math.min(UPGRADE_MULTIPLIERS.length - 1, rawLevel))];
    }

    getEffectiveDevRevenue(development) {
        const base = development.revenue || 0;
        // A level outside 0-10 (a hand-edited save) is treated as the nearest real level, never NaN (bug #82)
        const rawLevel = Math.floor(Number(this.progressionManager.developmentUpgradeLevels[development.name])) || 0;
        const level = Math.max(0, Math.min(UPGRADE_MULTIPLIERS.length - 1, rawLevel));
        return Math.floor(base * UPGRADE_MULTIPLIERS[level]);
    }

    // The date those boosts follow: the real clock, or the step being priced during an offline payout.
    _now() {
        return this._clockMs === null ? new Date() : new Date(this._clockMs);
    }

    isBusinessWeek() {
        const day = this._now().getDay();
        return day >= 1 && day <= 5;
    }

    isWeekend() {
        const day = this._now().getDay();
        return day === 0 || day === 6;
    }

    // Public so a display can show what a season/month/special-day upgrade is really worth (e.g. the
    // Progress page's Special Day Bonus row, which previously showed each upgrade's raw, undoubled
    // effectValue even when Festive Freak was owned - this is the one place that factor lives.
    getFestiveFreakFactor() {
        return PrestigeManager.owns('festiveFreak') ? PV.festiveFreakFactor : 1;
    }

    getSpecialDayBonus() {
        // Festive Freak doubles every one of these (and the season/month boosts below), so it's applied once
        // here rather than at each `return 1.0`.
        const festiveFreak = this.getFestiveFreakFactor();
        const now = this._now();
        const month = now.getMonth();
        const date = now.getDate();
        if (month === 9  && date === 31 && this.hasUpgrade('halloweenBoost')) return this.getUpgradeSum('halloweenBoost') * festiveFreak;
        if (month === 6  && date === 4  && this.hasUpgrade('fourthOfJulyBoost')) return this.getUpgradeSum('fourthOfJulyBoost') * festiveFreak;
        if (month === 0  && date === 1  && this.hasUpgrade('newYearsBoost')) return this.getUpgradeSum('newYearsBoost') * festiveFreak;
        if (month === 11 && date === 25 && this.hasUpgrade('christmasBoost')) return this.getUpgradeSum('christmasBoost') * festiveFreak;
        if (month === 1  && date === 14 && this.hasUpgrade('valentinesBoost')) return this.getUpgradeSum('valentinesBoost') * festiveFreak;
        if (this.hasUpgrade('easterBoost')) {
            const y = now.getFullYear();
            const a = y % 19, b = Math.floor(y/100), c = y % 100;
            const d = Math.floor(b/4), e = b % 4, f = Math.floor((b+8)/25);
            const g = Math.floor((b-f+1)/3), h = (19*a+b-d-g+15) % 30;
            const i = Math.floor(c/4), k = c % 4, l = (32+2*e+2*i-h-k) % 7;
            const m = Math.floor((a+11*h+22*l)/451);
            const easterMonth = Math.floor((h+l-7*m+114)/31) - 1;
            const easterDay = ((h+l-7*m+114) % 31) + 1;
            if (month === easterMonth && date === easterDay) return this.getUpgradeSum('easterBoost') * festiveFreak;
        }
        return 0;
    }

    getSpecialDayMultiplier() {
        return 1 + this.getSpecialDayBonus();
    }

    getTimeOfDayBonus() {
        const hour = this._now().getHours();
        let bonus = 0;
        if (hour >= 6  && hour < 12 && this.hasUpgrade('morningBoost'))   bonus += this.getUpgradeSum('morningBoost');
        if (hour >= 12 && hour < 18 && this.hasUpgrade('afternoonBoost')) bonus += this.getUpgradeSum('afternoonBoost');
        if (hour >= 18 && hour < 22 && this.hasUpgrade('eveningBoost'))   bonus += this.getUpgradeSum('eveningBoost');
        if ((hour >= 22 || hour < 6) && this.hasUpgrade('nightBoost'))    bonus += this.getUpgradeSum('nightBoost');
        return bonus;
    }

    getTimeOfDayMultiplier() {
        return 1 + this.getTimeOfDayBonus();
    }

    // Doubles a season/month upgrade's effect under Festive Freak, without touching the purchased upgrade
    // object itself - everything downstream (totalBoost math, the breakdown tooltip) just reads .effectValue
    // off whatever this hands back, so doubling it here alone is enough.
    _applyFestiveFreak(upgrade) {
        if (!upgrade) return upgrade;
        if (!PrestigeManager.owns('festiveFreak')) return upgrade;
        return { ...upgrade, effectValue: upgrade.effectValue * PV.festiveFreakFactor };
    }

    getCurrentSeasonUpgrade() {
        // The seasons follow the home city's hemisphere: when it is summer in London it is
        // winter in Sydney, so a southern home city's calendar is shifted by six months.
        const homeCity = this.progressionManager.purchasedCities[0];
        const homeLat = homeCity ? this.coordinates?.[homeCity.name]?.lat : undefined;
        const southern = typeof homeLat === 'number' && homeLat < 0;
        const month = (this._now().getMonth() + (southern ? 6 : 0)) % 12;
        const seasons = { Spring: [2,3,4], Summer: [5,6,7], Autumn: [8,9,10], Winter: [11,0,1] };
        const currentSeason = Object.entries(seasons).find(([, months]) => months.includes(month))?.[0];
        if (!currentSeason) return null;
        return this._applyFestiveFreak(this.progressionManager.purchasedUpgrades.find(u =>
            u.effectType === 'seasonBoost' &&
            u.name.toLowerCase().includes(currentSeason.toLowerCase()) &&
            !['january','february','march','april','may','june','july','august','september','october','november','december']
                .some(m => u.name.toLowerCase().includes(m))
        ) || null);
    }

    getCurrentMonthUpgrade() {
        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        const currentMonth = monthNames[this._now().getMonth()];
        return this._applyFestiveFreak(this.progressionManager.purchasedUpgrades.find(u =>
            u.effectType === 'seasonBoost' && u.name.includes(currentMonth)
        ) || null);
    }


    getEffectiveDevIncomeWithBoosts(development) {
        const base = this.getEffectiveDevRevenue(development);
        if (!base) return 0;

        const categoryBoost = this.getCategoryBoost(development.category);
        const devBoost = this.getUpgradeSum('developmentBoost');

        const uniqueContinents = new Set(this.progressionManager.purchasedCities.map(c => c.continent)).size;
        const devContinentBoost = this.getUpgradeSum('devContinentBoost') * uniqueContinents;

        const infraCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Infrastructure').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Infrastructure').length;
        const infraBoost = this.getUpgradeSum('infrastructureDevBoost') * infraCount;

        const enterpriseCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Enterprise').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Enterprise').length;
        const enterpriseBoost = this.getUpgradeSum('enterpriseDevBoost') * enterpriseCount;

        const serviceCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Service').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Service').length;
        const serviceBoost = this.getUpgradeSum('serviceDevBoost') * serviceCount;

        const seasonUpgrade = this.getCurrentSeasonUpgrade();
        const seasonBoost = seasonUpgrade ? seasonUpgrade.effectValue : 0;
        const monthUpgrade = this.getCurrentMonthUpgrade();
        const monthBoost = monthUpgrade ? monthUpgrade.effectValue : 0;
        const bizBoost = this.hasUpgrade('businessWeekBoost') && this.isBusinessWeek() ? this.getUpgradeSum('businessWeekBoost') : 0;
        const wkndBoost = this.hasUpgrade('weekendBoost') && this.isWeekend() ? this.getUpgradeSum('weekendBoost') : 0;
        const specialBoost = this.getSpecialDayBonus();
        const timeBoost = this.getTimeOfDayBonus();
        const repBoost = this.getReputationIncomeBonus();

        const totalBoost = categoryBoost + devBoost + devContinentBoost + infraBoost + enterpriseBoost + serviceBoost + seasonBoost + monthBoost + bizBoost + wkndBoost + specialBoost + timeBoost + repBoost;
        return Math.floor(base * (1 + totalBoost) * this.getPrestigeDevMultiplier() * this.getDevelopmentBusyMultiplier());
    }


    getDevBoostBreakdown(development) {
        const lines = [];
        let totalBoost = 0;

        const categoryBoost = this.getCategoryBoost(development.category);
        if (categoryBoost > 0) { lines.push(`${development.category} bonus: +${Math.round(categoryBoost * 100)}%`); totalBoost += categoryBoost; }

        const devBoost = this.getUpgradeSum('developmentBoost');
        if (devBoost > 0) { lines.push(`Development boost: +${Math.round(devBoost * 100)}%`); totalBoost += devBoost; }

        const uniqueContinents = new Set(this.progressionManager.purchasedCities.map(c => c.continent)).size;
        const devContinentBoost = this.getUpgradeSum('devContinentBoost') * uniqueContinents;
        if (devContinentBoost > 0) { lines.push(`Continent connections: +${Math.round(devContinentBoost * 100)}%`); totalBoost += devContinentBoost; }

        const infraCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Infrastructure').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Infrastructure').length;
        const infraBoost = this.getUpgradeSum('infrastructureDevBoost') * infraCount;
        if (infraBoost > 0) { lines.push(`Infrastructure count: +${Math.round(infraBoost * 100)}%`); totalBoost += infraBoost; }

        const enterpriseCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Enterprise').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Enterprise').length;
        const enterpriseBoost = this.getUpgradeSum('enterpriseDevBoost') * enterpriseCount;
        if (enterpriseBoost > 0) { lines.push(`Enterprise count: +${Math.round(enterpriseBoost * 100)}%`); totalBoost += enterpriseBoost; }

        const serviceCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Service').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Service').length;
        const serviceBoost = this.getUpgradeSum('serviceDevBoost') * serviceCount;
        if (serviceBoost > 0) { lines.push(`Service count: +${Math.round(serviceBoost * 100)}%`); totalBoost += serviceBoost; }

        const seasonUpgrade = this.getCurrentSeasonUpgrade();
        if (seasonUpgrade) {
            const sn = this.getCurrentSeasonName();
            lines.push(`${sn} boost: +${Math.round(seasonUpgrade.effectValue * 100)}%`); totalBoost += seasonUpgrade.effectValue;
        }

        const monthUpgrade = this.getCurrentMonthUpgrade();
        if (monthUpgrade) {
            const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            const mn = monthNames[this._now().getMonth()];
            lines.push(`${mn} boost: +${Math.round(monthUpgrade.effectValue * 100)}%`); totalBoost += monthUpgrade.effectValue;
        }

        if (this.hasUpgrade('businessWeekBoost') && this.isBusinessWeek()) {
            const b = this.getUpgradeSum('businessWeekBoost');
            lines.push(`Business week: +${Math.round(b * 100)}%`); totalBoost += b;
        }
        if (this.hasUpgrade('weekendBoost') && this.isWeekend()) {
            const b = this.getUpgradeSum('weekendBoost');
            lines.push(`Weekend bonus: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        const specialBonus = this.getSpecialDayBonus();
        if (specialBonus > 0) { lines.push(`Special day: +${Math.round(specialBonus * 100)}%`); totalBoost += specialBonus; }

        const hour = this._now().getHours();
        const timePeriod = hour >= 6 && hour < 12 ? 'Morning' : hour >= 12 && hour < 18 ? 'Afternoon' : hour >= 18 && hour < 22 ? 'Evening' : 'Night';
        const timeBonus = this.getTimeOfDayBonus();
        if (timeBonus > 0) { lines.push(`${timePeriod} boost: +${Math.round(timeBonus * 100)}%`); totalBoost += timeBonus; }

        const repBoost = this.getReputationIncomeBonus();
        if (repBoost > 0) { lines.push(`Reputation bonus: ${this.formatReputationIncomeBonus()}`); totalBoost += repBoost; }

        // Terminal footfall is shown separately (the coloured Busy/Not busy status, at the top of the Development
        // page and in this development's own tooltip - see getDevelopmentBusyStatus) rather than folded in here:
        // unlike every other line in this breakdown it can pull income below the base, and the "Boosted revenue"
        // row this feeds only ever renders for a net bonus (totalBoost > 0), so a reduction here would silently
        // disappear from the breakdown instead of showing up as a markdown.

        // Level upgrade: a straight ×multiplier (not an additive % like the lines above), shown as its own
        // "Modifiers:" line - the same way a city's own line upgrade already is in getCityBoostBreakdown below.
        // This used to be left out of both this breakdown and "Boosted revenue" entirely, only appearing once
        // "Live revenue right now" applied it, which made that row jump for a reason this popup never explained
        // (cities show their line upgrade the moment it's bought; developments only showed it once "live" did).
        const devLevel = this.progressionManager.getDevelopmentUpgradeLevel(development);
        const devExtra = devLevel > 0
            ? { mult: this.getDevLevelMultiplier(development), label: `Level upgrade (Lv.${devLevel}): ×${this.getDevLevelMultiplier(development).toFixed(2).replace(/0$/, '').replace(/\.$/, '')}` }
            : null;

        // totalBoost covers everything paid over the base, Founders' Hall included, as shown next to the income
        return this.finishBreakdown(lines, totalBoost, 'dev', devExtra);
    }

        getCityBoostBreakdown(city, coordinates = null) {
        coordinates = coordinates ?? this.coordinates;
        const lines = [];
        let totalBoost = 0;

        const connBoost = this.getUpgradeSum('connectionBoost');
        if (connBoost > 0) { lines.push(`Connection bonus: +${Math.round(connBoost * 100)}%`); totalBoost += connBoost; }

        const continentUpgrade = this.progressionManager.purchasedUpgrades.find(u =>
            u.effectType === 'continentBoost' &&
            u.name.toLowerCase().includes(city.continent?.toLowerCase().split(' ')[0])
        );
        if (continentUpgrade) { lines.push(`${continentUpgrade.name}: +${Math.round(continentUpgrade.effectValue * 100)}%`); totalBoost += continentUpgrade.effectValue; }

        const countryAdBoost = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'countryAdvertisingBoost' && u.country === city.country)
            .reduce((sum, u) => sum + u.effectValue, 0);
        if (countryAdBoost > 0) { lines.push(`Advertising campaign: +${Math.round(countryAdBoost * 100)}%`); totalBoost += countryAdBoost; }

        const homeCity = this.progressionManager.purchasedCities[0];
        if (homeCity && city.country === homeCity.country) {
            const localBoost = this.getLocalCountryBoost();
            if (localBoost > 0) { lines.push(`Local country bonus: +${Math.round(localBoost * 100)}%`); totalBoost += localBoost; }
        }

        if (city.isSouthern && this.hasUpgrade('southernHemisphereBoost')) {
            const b = this.getUpgradeSum('southernHemisphereBoost');
            lines.push(`Southern hemisphere: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        const soleCityBoost = this.getSoleCityInCountryBoost(city);
        if (soleCityBoost > 0) { lines.push(`Sole city in country: +${Math.round(soleCityBoost * 100)}%`); totalBoost += soleCityBoost; }

        if (coordinates && coordinates[city.name]) {
            const lat = coordinates[city.name].lat;
            if (lat > ARCTIC_BONUS_MIN_LATITUDE && this.hasUpgrade('arcticBoost')) {
                const b = this.getUpgradeSum('arcticBoost');
                lines.push(`Arctic bonus: +${Math.round(b * 100)}%`); totalBoost += b;
            }
            if (Math.abs(lat) <= EQUATOR_BONUS_MAX_LATITUDE && this.hasUpgrade('equatorBoost')) {
                const b = this.getUpgradeSum('equatorBoost');
                lines.push(`Equator bonus: +${Math.round(b * 100)}%`); totalBoost += b;
            }
        }

        const continentExpansionBoost = this.getUpgradeSum('continentExpansionBoost');
        if (continentExpansionBoost > 0) {
            const uniqueContinents = new Set(this.progressionManager.purchasedCities.map(c => c.continent)).size;
            const b = continentExpansionBoost * uniqueContinents;
            lines.push(`Continent expansion: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        const countryExpansionBoost = this.getUpgradeSum('countryExpansionBoost');
        if (countryExpansionBoost > 0) {
            const uniqueCountries = new Set(this.progressionManager.purchasedCities.map(c => c.country)).size;
            const b = countryExpansionBoost * uniqueCountries;
            lines.push(`Country expansion: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        const seasonUpgrade = this.getCurrentSeasonUpgrade();
        if (seasonUpgrade) {
            const sn = this.getCurrentSeasonName();
            lines.push(`${sn} boost: +${Math.round(seasonUpgrade.effectValue * 100)}%`); totalBoost += seasonUpgrade.effectValue;
        }

        const monthUpgrade = this.getCurrentMonthUpgrade();
        if (monthUpgrade) {
            const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            const mn = monthNames[this._now().getMonth()];
            lines.push(`${mn} boost: +${Math.round(monthUpgrade.effectValue * 100)}%`); totalBoost += monthUpgrade.effectValue;
        }

        if (city.population < 100000 && this.hasUpgrade('smallCityBoost')) {
            const b = this.getUpgradeSum('smallCityBoost');
            lines.push(`Emerging destination: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        if (this.hasUpgrade('businessWeekBoost') && this.isBusinessWeek()) {
            const b = this.getUpgradeSum('businessWeekBoost');
            lines.push(`Business week: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        if (this.hasUpgrade('weekendBoost') && this.isWeekend()) {
            const b = this.getUpgradeSum('weekendBoost');
            lines.push(`Weekend bonus: +${Math.round(b * 100)}%`); totalBoost += b;
        }

        const specialDayBonus = this.getSpecialDayBonus();
        if (specialDayBonus > 0) { lines.push(`Special day: +${Math.round(specialDayBonus * 100)}%`); totalBoost += specialDayBonus; }

        const hour = this._now().getHours();
        const timePeriod = hour >= 6 && hour < 12 ? 'Morning' : hour >= 12 && hour < 18 ? 'Afternoon' : hour >= 18 && hour < 22 ? 'Evening' : 'Night';
        const timeBonus = this.getTimeOfDayBonus();
        if (timeBonus > 0) { lines.push(`${timePeriod} boost: +${Math.round(timeBonus * 100)}%`); totalBoost += timeBonus; }

        const repBoost = this.getReputationIncomeBonus();
        if (repBoost > 0) { lines.push(`Reputation bonus: ${this.formatReputationIncomeBonus()}`); totalBoost += repBoost; }

        // Line upgrade: a straight ×multiplier (not an additive % like the lines above), shown as its own
        // "Modifiers:" line the same way a Prestige city perk would be.
        const lineLevel = this.progressionManager.getCityLineLevel(city);
        const lineExtra = lineLevel > 0
            ? { mult: this.getCityLineMultiplier(city), label: `Line upgrade (Lv.${lineLevel}): ×${this.getCityLineMultiplier(city).toFixed(2).replace(/0$/, '').replace(/\.$/, '')}` }
            : null;

        // A Global Event in the city, last of the × lines ("Superstar Concert: ×3", "Political Protests: ×0.75"). Cuts are
        // shown as × too, since they multiply the whole total like boosts do, not take a share off the + lines above
        const cityEvent = this.getCityEvent(city);
        const eventExtra = cityEvent
            ? { mult: cityEvent.multiplier, label: `${cityEvent.name}: ×${String(+cityEvent.multiplier.toFixed(2))}` }
            : null;

        // totalBoost covers everything paid over the base, Founders' Hall included, as shown next to the income
        return this.finishBreakdown(lines, totalBoost, 'city', [lineExtra, eventExtra]);
    }

    calculateDevelopmentIncome() {
        const devBoost = this.getUpgradeSum('developmentBoost');

        const uniqueContinents = new Set(this.progressionManager.purchasedCities.map(c => c.continent)).size;
        const devContinentBoost = this.getUpgradeSum('devContinentBoost') * uniqueContinents;

        const infraCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Infrastructure').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Infrastructure').length;
        const infraBoost = this.getUpgradeSum('infrastructureDevBoost') * infraCount;

        const enterpriseCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Enterprise').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Enterprise').length;
        const enterpriseBoost = this.getUpgradeSum('enterpriseDevBoost') * enterpriseCount;

        const serviceCount = this.progressionManager.purchasedDevelopments.filter(d => d.category === 'Service').length
            + this.progressionManager.purchasedUpgrades.filter(u => u.category === 'Service').length;
        const serviceBoost = this.getUpgradeSum('serviceDevBoost') * serviceCount;

        const seasonUpgrade = this.getCurrentSeasonUpgrade();
        const seasonBoost = seasonUpgrade ? seasonUpgrade.effectValue : 0;
        const monthUpgrade = this.getCurrentMonthUpgrade();
        const monthBoost = monthUpgrade ? monthUpgrade.effectValue : 0;
        const bizBoost = this.hasUpgrade('businessWeekBoost') && this.isBusinessWeek() ? this.getUpgradeSum('businessWeekBoost') : 0;
        const wkndBoost = this.hasUpgrade('weekendBoost') && this.isWeekend() ? this.getUpgradeSum('weekendBoost') : 0;
        const specialBoost = this.getSpecialDayBonus();
        const timeBoost = this.getTimeOfDayBonus();
        const repBoost = this.getReputationIncomeBonus();
        const prestigeMult = this.getPrestigeDevMultiplier();

        let developmentIncome = 0;
        this.progressionManager.purchasedDevelopments.forEach(development => {
            const base = this.getEffectiveDevRevenue(development);
            const categoryBoost = this.getCategoryBoost(development.category);
            const totalBoost = categoryBoost + devBoost + devContinentBoost + infraBoost + enterpriseBoost + serviceBoost + seasonBoost + monthBoost + bizBoost + wkndBoost + specialBoost + timeBoost + repBoost;
            developmentIncome += base * (1 + totalBoost) * prestigeMult * this.getDevelopmentBusyMultiplier();
        });
        return developmentIncome;
    }

        calculateCityIncome(city, coordinates = null) {
        coordinates = coordinates ?? this.coordinates;
        const tierBase = TIER_INCOME[city.tier] || 0;
        const popBonus = city.population * POPULATION_INCOME_MODIFIER;
        let income = tierBase + popBonus;

        let totalBoost = 0;

        totalBoost += this.getUpgradeSum('connectionBoost');

        const continentUpgrade = this.progressionManager.purchasedUpgrades.find(u =>
            u.effectType === 'continentBoost' &&
            u.name.toLowerCase().includes(city.continent?.toLowerCase().split(' ')[0])
        );
        if (continentUpgrade) totalBoost += continentUpgrade.effectValue;

        const countryAdBoost = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'countryAdvertisingBoost' && u.country === city.country)
            .reduce((sum, u) => sum + u.effectValue, 0);
        totalBoost += countryAdBoost;

        const homeCity = this.progressionManager.purchasedCities[0];
        if (homeCity && city.country === homeCity.country) {
            totalBoost += this.getLocalCountryBoost();
        }

        if (city.isSouthern && this.hasUpgrade('southernHemisphereBoost')) {
            totalBoost += this.getUpgradeSum('southernHemisphereBoost');
        }

        totalBoost += this.getSoleCityInCountryBoost(city);

        if (coordinates && coordinates[city.name]) {
            const lat = coordinates[city.name].lat;
            if (lat > ARCTIC_BONUS_MIN_LATITUDE && this.hasUpgrade('arcticBoost')) totalBoost += this.getUpgradeSum('arcticBoost');
            if (Math.abs(lat) <= EQUATOR_BONUS_MAX_LATITUDE && this.hasUpgrade('equatorBoost')) totalBoost += this.getUpgradeSum('equatorBoost');
        }

        const continentExpansionBoost = this.getUpgradeSum('continentExpansionBoost');
        if (continentExpansionBoost > 0) {
            const uniqueContinents = new Set(this.progressionManager.purchasedCities.map(c => c.continent)).size;
            totalBoost += continentExpansionBoost * uniqueContinents;
        }

        const countryExpansionBoost = this.getUpgradeSum('countryExpansionBoost');
        if (countryExpansionBoost > 0) {
            const uniqueCountries = new Set(this.progressionManager.purchasedCities.map(c => c.country)).size;
            totalBoost += countryExpansionBoost * uniqueCountries;
        }

        const seasonUpgrade = this.getCurrentSeasonUpgrade();
        if (seasonUpgrade) totalBoost += seasonUpgrade.effectValue;

        const monthUpgrade = this.getCurrentMonthUpgrade();
        if (monthUpgrade) totalBoost += monthUpgrade.effectValue;

        if (city.population < 100000 && this.hasUpgrade('smallCityBoost')) {
            totalBoost += this.getUpgradeSum('smallCityBoost');
        }

        if (this.hasUpgrade('businessWeekBoost') && this.isBusinessWeek()) {
            totalBoost += this.getUpgradeSum('businessWeekBoost');
        }

        if (this.hasUpgrade('weekendBoost') && this.isWeekend()) {
            totalBoost += this.getUpgradeSum('weekendBoost');
        }

        totalBoost += this.getSpecialDayBonus();
        totalBoost += this.getTimeOfDayBonus();
        totalBoost += this.getReputationIncomeBonus();

        income *= (1 + totalBoost) * this.getPrestigeCityMultiplier() * this.getCityLineMultiplier(city);

        // A Global Event in this city: a ×3 Superstar Concert triples it, a ×0.75 Political Protests takes a quarter off
        const cityEvent = this.getCityEvent(city);
        if (cityEvent) income *= cityEvent.multiplier;

        return income;
    }

    calculatePopulationIncome(coordinates = null) {
        return this.progressionManager.purchasedCities
            .reduce((sum, city) => sum + this.calculateCityEarning(city, coordinates), 0);
    }

    // What Global Events are adding to (gained) and taking from (lost) the terminal's income right now, per second: for
    // each earning city with one on, the difference between what it earns and what it would without the event, scaled
    // the same way calculateDailyIncome scales everything (Founders' Hall, and a running income event). Both are >= 0.
    // For the Progress page's lifetime totals (ProgressionManager.recordGlobalEventIncome).
    globalEventEffectPerSecond(createdAt = null) {
        let gained = 0, lost = 0;
        for (const city of this.progressionManager.purchasedCities) {
            const event = this.getCityEvent(city);
            if (!event || event.multiplier === 1 || !this.isCityEarning(city)) continue;
            const earning = this.calculateCityEarning(city);
            const difference = earning - earning / event.multiplier;
            if (difference > 0) gained += difference; else lost -= difference;
        }
        let scale = this.getFoundersHallMultiplier(createdAt) / SECONDS_IN_A_DAY;
        if (this.activeEvent?.effectType === 'passiveBoost' || this.activeEvent?.effectType === 'passivePenalty') scale *= this.activeEvent.effect.multiplier;
        return { gained: gained * scale, lost: lost * scale };
    }

    calculateDailyIncome(coordinates = null, createdAt = null) {
        const base = (this.calculateDevelopmentIncome() + this.calculatePopulationIncome(coordinates)) / SECONDS_IN_A_DAY;
        const foundersMultiplier = this.getFoundersHallMultiplier(createdAt);
        if (this.activeEvent?.effectType === 'passiveBoost' || this.activeEvent?.effectType === 'passivePenalty') {
            return base * foundersMultiplier * this.activeEvent.effect.multiplier;
        }
        return base * foundersMultiplier;
    }

    // What the terminal would have earned between two moments, built up in short steps instead of from the single
    // moment the player came back: each step takes the footfall at that point (footfallAt(ms), which the UI layer
    // supplies since the schedules live there) for the developments, and that day's own capacity roll for each
    // connection - both are things a live session would have changed through the absence. The terminal's own event
    // effects are left out, as for every other offline payout; Global Events count, priced hour by hour like the rest.
    // What Global Events added and took away within that total is left in lastOfflineEventEffect ({ gained, lost }).
    calculateOfflineIncome(startMs, endMs, footfallAt, createdAt = null) {
        this.lastOfflineEventEffect = { gained: 0, lost: 0 };
        if (!(endMs > startMs)) return 0;
        const savedEvent = this.activeEvent;
        this.activeEvent = null;
        try {
            const cities = this.progressionManager.purchasedCities.filter(city => this.isCityEarning(city));
            // The development total includes the current busy multiplier (never 0: the floor is 10%), so it is
            // divided back out to leave the amount at a 100% multiplier to scale per step.
            const busyNow = this.getDevelopmentBusyMultiplier();
            // About 2000 steps at most, however long the absence (the cap can be unlimited)
            const stepMs = Math.max(10 * 60000, Math.ceil((endMs - startMs) / 2000 / 60000) * 60000);
            // Holidays, seasons, months, weekdays and the time of day only change on the hour, so what each city
            // and development earns at full capacity is worked out once per hour of the absence, with the clock
            // set to that moment (a Christmas Day boost pays only for the hours that fell on Christmas Day)
            const incomeByHour = new Map();
            // A connection's capacity only changes from one day to the next (its scheduled hour is fixed)
            const capacityByDay = new Map();
            let total = 0;
            let eventGained = 0, eventLost = 0;
            try {
                for (let t = startMs; t < endMs; t += stepMs) {
                    const stepSeconds = Math.min(stepMs, endMs - t) / 1000;
                    const mid = t + stepSeconds * 500;
                    const when = new Date(mid);
                    const day = when.toDateString();
                    const hourKey = `${day}|${when.getHours()}`;
                    let hourly = incomeByHour.get(hourKey);
                    if (!hourly) {
                        this._clockMs = mid;
                        // with each city's Global Event multiplier that hour (1 for none), to split out what the events made
                        hourly = {
                            dev: this.calculateDevelopmentIncome() / busyNow,
                            cities: cities.map(city => this.calculateCityIncome(city)),
                            events: cities.map(city => this.getCityEvent(city)?.multiplier ?? 1),
                        };
                        incomeByHour.set(hourKey, hourly);
                    }
                    let perDay = hourly.dev * (this.getDevelopmentBusyPercent(footfallAt(mid)) / 100);
                    let eventDifference = 0;
                    cities.forEach((city, i) => {
                        const key = `${city.name}|${day}`;
                        let multiplier = capacityByDay.get(key);
                        if (multiplier === undefined) {
                            multiplier = this.getConnectionCapacityMultiplier(city, mid);
                            capacityByDay.set(key, multiplier);
                        }
                        perDay += hourly.cities[i] * multiplier;
                        const m = hourly.events[i];
                        if (m !== 1) {
                            const difference = hourly.cities[i] * multiplier * (1 - 1 / m);
                            if (difference > 0) eventGained += difference / SECONDS_IN_A_DAY * stepSeconds;
                            else eventLost -= difference / SECONDS_IN_A_DAY * stepSeconds;
                        }
                    });
                    total += perDay / SECONDS_IN_A_DAY * stepSeconds;
                }
            } finally {
                this._clockMs = null;
            }
            const founders = this.getFoundersHallMultiplier(createdAt);
            this.lastOfflineEventEffect = { gained: eventGained * founders, lost: eventLost * founders };
            return total * founders;
        } finally {
            this.activeEvent = savedEvent;
        }
    }

    calculateDiscountedBuildCost(baseCost) {
        const discount = this.getUpgradeSum('developmentDiscount');
        return Math.floor(baseCost * (1 - discount) + 1e-6);   // tolerance: no £1 lost to decimal rounding
    }

    // Bank's discount (developmentDiscount) covers everything built except Experimental Technology, whose price is a flat
    // £1,000,000 per Prestige Point it pays (see ExperimentalTechnology.js)
    isBuildDiscountExempt(item) {
        return item?.effectType === 'prestigePoints';
    }

    // What building this development or upgrade costs right now
    calculateBuildCost(item) {
        return this.isBuildDiscountExempt(item) ? Math.floor(item.cost) : this.calculateDiscountedBuildCost(item.cost);
    }

    // What removing a built development costs and pays back. Amicable Breakups: no Reputation, and half of what the
    // development costs to build now comes back as a refund (the same deal as disconnecting a city).
    getDevelopmentRemoval(development) {
        const amicable = PrestigeManager.owns('amicableBreakups');
        return {
            amicable,
            repCost: amicable ? 0 : DEV_REMOVE_REP_COST,
            refund: amicable ? Math.floor(this.calculateDiscountedBuildCost(development.cost) / 2) : 0,
        };
    }

    calculateDiscountedUpgradeCost(baseCost) {
        const discount = this.getUpgradeSum('developmentUpgradeDiscount');
        return Math.floor(baseCost * (1 - discount) + 1e-6);   // tolerance: no £1 lost to decimal rounding
    }

    roundWorkValue(value) {
        if (value < 1000) return Math.round(value / 10) * 10;
        return Math.round(value / 100) * 100;
    }

    // 1 + 45% per Work upgrade + Anniversary Sales, then Speedy Conveyor Belts multiplies the lot.
    getWorkMultiplier(upgradeCount) {
        let m = 1 + (upgradeCount * 0.45);
        // Anniversary Sales: +5% per unique achievement (additive)
        if (this.hasUpgrade('workPerAchievement')) m += this.getUpgradeSum('workPerAchievement') * this.getUniqueAchievementCount();
        if (PrestigeManager.owns('speedyConveyorBelts')) m *= PV.speedyConveyorBelts;
        return m;
    }

    // BASE income per second (no boosts, events, Founders' Hall or Prestige perks): what a Work click is measured
    // against. Cached for a quarter of a second, since every click asks for it.
    getBasePassivePerSecond() {
        const now = Date.now();
        if (this._passiveCache && now - this._passiveCache.at < 250) return this._passiveCache.value;
        const cities = this.progressionManager.purchasedCities
            .filter(c => this.isCityEarning(c))
            .reduce((sum, c) => sum + (TIER_INCOME[c.tier] || 0) + c.population * POPULATION_INCOME_MODIFIER, 0);
        const developments = this.progressionManager.purchasedDevelopments
            .reduce((sum, d) => sum + this.getEffectiveDevRevenue(d), 0);
        const value = (cities + developments) / SECONDS_IN_A_DAY;
        this._passiveCache = { at: now, value };
        return value;
    }

    calculateWorkClickEarnings() {
        const count = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'workClickBonus').length;
        const multiplier = this.getWorkMultiplier(count);
        const average = this.getBasePassivePerSecond() * WORK_SECONDS_OF_INCOME;
        const roll = (Math.random() + Math.random()) / 2;
        let total = Math.max(WORK_MIN_CLICK, average * (WORK_ROLL_MIN + roll * WORK_ROLL_SPREAD)) * multiplier;
        if (this.activeEvent?.effectType === 'workBoost' || this.activeEvent?.effectType === 'workPenalty') {
            total *= this.activeEvent.effect.multiplier;
        }
        return this.roundWorkValue(total);
    }

    calculateWorkClickRange() {
        const count = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'workClickBonus').length;
        const multiplier = this.getWorkMultiplier(count);
        const average = this.getBasePassivePerSecond() * WORK_SECONDS_OF_INCOME;
        let low = Math.max(WORK_MIN_CLICK, average * WORK_ROLL_MIN) * multiplier;
        let high = Math.max(WORK_MIN_CLICK, average * (WORK_ROLL_MIN + WORK_ROLL_SPREAD)) * multiplier;
        if (this.activeEvent?.effectType === 'workBoost' || this.activeEvent?.effectType === 'workPenalty') {
            low *= this.activeEvent.effect.multiplier;
            high *= this.activeEvent.effect.multiplier;
        }
        return { low: this.roundWorkValue(low), high: this.roundWorkValue(high) };
    }

    calculateOfflineCap() {
        if (PrestigeManager.owns('automatedScheduling')) return Infinity;
        const extensions = this.progressionManager.purchasedUpgrades
            .filter(u => u.effectType === 'offlineCapExtension').length;
        return 172800 + (extensions * 86400);
    }

        calculateDelayCompensation(baseCompensation) {
        const reduction = this.getUpgradeSum('delayCompensationReduction');
        // Clamp both ends: reduction is capped at 100% so compensation can never go
        // negative (paying the player instead of costing them), and the result can
        // never go below 0 even if baseCompensation itself is somehow 0 or negative.
        return Math.max(0, Math.floor(baseCompensation * (1 - Math.min(reduction, 1))));
    }

    // The share of a delay's compensation that the owned upgrades (Quiet Room, Prayer Room...) cut: 0.25 = 25%. Capped at
    // 100% - the same cap calculateDelayCompensation applies - so what the popup shows is what it actually charges.
    getDelayCompensationReduction() {
        return Math.min(this.getUpgradeSum('delayCompensationReduction'), 1)
    }

    // Service Delivery Training's 10 was a flat 10 off a flat 20. The cost now climbs with rank (utils/delayCosts.js), so
    // the upgrade keeps its worth as a share instead: 10 of the original 20, half, off whatever refusing costs now.
    calculateDelayRepCost(baseRepCost) {
        return Math.max(0, Math.round(baseRepCost * (1 - this.getDelayRepCostReduction())));
    }

    // The share of the Reputation a refusal costs that the owned upgrades cut (0.5 = half), capped at all of it
    getDelayRepCostReduction() {
        return Math.min(this.getUpgradeSum('delayRepCostReduction') / 20, 1);
    }

    getWorkRepChance() {
        let chance = 0.005;
        if (this.hasUpgrade('workRepChanceDouble')) chance *= 2;
        if (this.hasUpgrade('workRepChanceTriple')) chance *= 3;
        return chance;
    }

    getRerollRepCost(baseCost) {
        const discount = this.getUpgradeSum('rerollRepDiscount');
        return Math.max(0, baseCost - discount);
    }

    // What multiplies every greet's and farewell's Reputation, by name ([name, factor] pairs), so the popup and Video
    // Message's banner can say so: Hyperloop Pod Refurbishments and Oral Hygiene, which multiply each other. (Personal
    // Styling Retinue has its own badge, and a VIP says so already.)
    getFarewellRepBoosts() {
        const boosts = [];
        if (this.hasUpgrade('farewellRepDoubled')) boosts.push(['Hyperloop Pod Refurbishments', 2]);
        if (PrestigeManager.owns('oralHygiene')) boosts.push(['Oral Hygiene', PV.oralHygiene]);
        return boosts;
    }

    getFarewellRepGain(baseRep = 5, isVip = false) {
        let factor = this.getFarewellRepBoosts().reduce((total, [, f]) => total * f, 1);
        // Personal Styling Retinue: the first arrival or departure you greet/farewell each calendar day pays this
        // many times the Reputation. Read-only (never marks the day used itself) - see isFirstLoopToday below and
        // giveFarewell in App.jsx, the only place that actually consumes it - so a popup or toast still open can
        // safely preview this figure without spending it before the player has actually clicked anything.
        const firstLoopMult = this.getUpgradeSum('firstLoopTripleRep');
        if (firstLoopMult > 0 && this.isFirstLoopToday()) factor *= firstLoopMult;
        // A VIP farewell is worth more, on top of everything else.
        return baseRep * factor * (isVip ? VIP_REP_MULTIPLIER : 1);
    }

    // Whether today's Personal Styling Retinue bonus (see getFarewellRepGain above) is still unclaimed. Read-only:
    // checking this never marks it used - only giveFarewell in App.jsx does that, at the single point every path
    // (the farewell popup, Video Message for both departures and arrivals) funnels through to actually credit it.
    isFirstLoopToday() {
        let last = null;
        try { last = localStorage.getItem('hyperloop_last_farewell_date'); } catch { /* storage unavailable */ }
        return last !== new Date().toDateString();
    }

    // The Personal Styling Retinue multiplier that applies to the next greet/farewell (3 while today's bonus is unclaimed),
    // or 0 when it doesn't - so the popups can name it instead of it being folded invisibly into the Reputation figure.
    getFirstLoopBonus() {
        const mult = this.getUpgradeSum('firstLoopTripleRep');
        return mult > 0 && this.isFirstLoopToday() ? mult : 0;
    }

    // The chance that a departure's passenger is a VIP, rolled when its farewell window opens.
    getVipChance() {
        // VIP Pods (the Rank 200 milestone upgrade) multiplies it: x10
        const multiplier = this.getUpgradeSum('vipChanceMultiplier');
        return Math.min(1, VIP_BASE_CHANCE * (multiplier > 0 ? multiplier : 1));
    }

    getFarewellCityIncomeBonus(city) {
        if (!this.hasUpgrade('personalImageBranding')) return 0;
        // A city that earns nothing (off the timetable, or the home city) pays nothing here either (R3-L3)
        if (!this.isCityEarning(city)) return 0;
        const dailyIncome = this.calculateCityIncome(city);
        return Math.floor(dailyIncome * 0.1);
    }

    // How many cities a rank-up offers to choose from: 3, and Skilled Negotiation Teams adds its effect value (+2).
    getCityChoiceCount() {
        return 3 + this.getUpgradeSum('skilledNegotiationTeams');
    }

    getFoundersHallMultiplier(createdAt = this.createdAt) {
        if (!this.hasUpgradeByName("Founders' Hall") || !Number.isFinite(createdAt) || createdAt <= 0) return 1.0;
        // Never below 0: a save created while the computer's clock was ahead must not turn the bonus into a penalty (bug #179)
        const daysActive = Math.max(0, Math.floor((Date.now() - createdAt) / 86400000));
        // A flat rate per day active (not a step every 10 days): 5%/day, doubled to 10%/day by Founders' Hall
        // Expansion - counted from the terminal's own lifetime creation (App.jsx passes lifetimeCreatedAt in as
        // `createdAt` here), not any one run's start, so retiring never resets the clock or costs a day of it.
        const dailyPct = PrestigeManager.owns('foundersHallExpansion') ? 0.10 : 0.05;
        const boostPct = daysActive * dailyPct;
        return 1 + boostPct;
    }

    // For figures shown on screen: the per-city and per-development income, with the Founders' Hall bonus
    // that the total passive income already includes.
    withFoundersHall(amount) {
        return Math.floor(amount * this.getFoundersHallMultiplier());
    }

    foundersHallLine() {
        const m = this.getFoundersHallMultiplier();
        return m > 1 ? `Founders' Hall: ×${+m.toFixed(2)}` : null;
    }
}