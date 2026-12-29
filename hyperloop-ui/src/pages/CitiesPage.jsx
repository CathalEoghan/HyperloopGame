import ConnectCityModal from '../components/ConnectCityModal.jsx'
import { formatEventEffect } from '../data/globalEvents.js'
import { formatEventTimeLeft } from '../utils/globalEvents.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'
import NotEnoughFundsModal from '../components/NotEnoughFundsModal.jsx'
import { formatCompact } from '../utils/formatCompact.js'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom'
import BoostTooltip from '../components/BoostTooltip.jsx'
import ScheduleModal from '../components/ScheduleModal.jsx'
import ConnectedCityModal from '../components/ConnectedCityModal.jsx'
import LevelUpModal from '../components/LevelUpModal.jsx'
import UnderConstructionModal from '../components/UnderConstructionModal.jsx'
import PageIntroModal from '../components/PageIntroModal.jsx'
import NewTag from '../components/NewTag.jsx'
import { useSeenUnlocks, isNewUnlock, cityKey } from '../utils/newUnlocks.js'
import AbbreviatedNumber from '../components/AbbreviatedNumber.jsx'
import './CitiesPage.css'
import './CardGrid.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { allCities } from '../../../CityManager/CityRegistry'
import { MAX_LINE_LEVEL } from 'Managers/ProgressionManager/ProgressionManager.js'
import cityImages from '../data/cityImages.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { matchesPlace } from '../utils/search.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import crowdIcon from '../assets/misc/crowd.png'
import { perHour } from '../utils/income.js'
import boardIcon from '../assets/misc/board.png'
import clockIcon from '../assets/misc/clock.png'
import growthIcon from '../assets/misc/growth.png'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { planBulkBuy } from '../utils/bulkBuy.js'
import { usePersistedChoice } from '../utils/usePersistedChoice.js'
import { isGrantedCity } from '../utils/grantedCities.js'
import { cityRewardStatus } from '../utils/cityReward.js'
import { CITY_MILESTONES, CONTINENT_MILESTONES, readClaimedMilestones } from '../data/developmentMilestones.js'
import MilestoneChip from '../components/MilestoneChip.jsx'
import cityIcon from '../assets/misc/city.png'
import globeIcon from '../assets/misc/globe.png'
import { playClickSound2, playConstructionSound, playFarewellAcceptSound, playHoverSound, playNotEnoughFundsSound, playBigMomentSound } from '../utils/sound.js'
import { formatTime } from '../utils/time.js';
import { flagSrc } from '../utils/flagSrc.js'
import { fallbackTo, thumbnailOf } from '../utils/cloudinaryImage.js'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { useDoubleClickGuard } from '../utils/doubleClick.js'

const CONTINENTS = ['All', 'Europe', 'Asia', 'Africa', 'North America', 'South America', 'Oceania']
// Antarctica only joins the filter once the secret Antarctic Peninsula has been unlocked, so it doesn't give the finale away
const ALL_CONTINENTS = [...CONTINENTS, 'Antarctica']
const CONTINENT_COLOURS = {
    'Europe': '#4a90d9',
    'Asia': '#e67e22',
    'Africa': '#27ae60',
    'North America': '#8e44ad',
    'South America': '#c0392b',
    'Oceania': '#16a085',
    'Antarctica': '#5dade2',
    'All': '#444'
}

function CitiesPage({ purchasedCities, constructionManager, unlockedCities, balance, reputation, economyManager, onDisconnect, onUpgradeCityLine, homeCity, onSave, preSelectedCity, onPreSelectedCityHandled, terminalName, topOffset = 113 }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    const [selectedCity, setSelectedCity] = useState(() => preSelectedCity || null)
    const [showNoFunds, setShowNoFunds] = useState(false)
    const [showLineUpgradeModal, setShowLineUpgradeModal] = useState(false)
    const [search, setSearch] = useState('')
    const [storedContinent, setActiveContinent] = usePersistedChoice('citiesContinent', ALL_CONTINENTS, 'All')
    const [sortBy, setSortBy] = usePersistedChoice('citiesSort', ['alphabetical', 'country', 'income-high', 'income-low', 'population-high', 'tier'], 'alphabetical')
    const [enlargedImage, setEnlargedImage] = useState(null)
    // The city whose departure is being scheduled from its card (the Schedule modal opens straight onto it), if any
    const [scheduleCity, setScheduleCity] = useState(null)
    const [, setTimetableTick] = useState(0)   // re-draws the card once a departure has been added or moved
    const [confirmDisconnect, setConfirmDisconnect] = useState(false)
    const [showBulkBuyTip, setShowBulkBuyTip] = useState(null) // the Connect all affordable button, while hovered
    const [continentTip, setContinentTip] = useState(null) // the continent filter button being hovered ({ anchor, continent })
    const [showIncomeTip, setShowIncomeTip] = useState(null) // the toolbar's income total, while hovered (what's boosting it)
    // Ready to connect shows two rows until "Show all": a long list of cities to connect would otherwise push every connected
    // city off the screen. How many cards make two rows depends on the page's width, so it's measured as the page resizes.
    const [showAllReady, setShowAllReady] = useState(false)
    const [gridColumns, setGridColumns] = useState(8)
    const contentRef = useRef(null)
    useEffect(() => {
        const el = contentRef.current
        if (!el || typeof ResizeObserver === 'undefined') return
        // 180px cards and 12px gaps (.cg-grid), inside the Ready box's 14px padding and 1.5px border either side
        const observer = new ResizeObserver(([entry]) => setGridColumns(Math.max(1, Math.floor((entry.contentRect.width - 31 + 12) / 192))))
        observer.observe(el)
        return () => observer.disconnect()
    }, [])
    // Shown once, the first time a player opens this page - skipped entirely once they've retired, since by
    // then they already know how connecting and scheduling works.
    const [showIntro, setShowIntro] = useState(() =>
        PrestigeManager.getHistory().length === 0 && localStorage.getItem('hyperloop_cities_intro_seen') !== 'true'
    )
    const closeIntro = () => { localStorage.setItem('hyperloop_cities_intro_seen', 'true'); setShowIntro(false) }

    // Keep selectedCity in sync with preSelectedCity: the useState initializer above only captures it once at
    // mount, so a later preSelectedCity change (e.g. a second "jump to city" trigger while this page stays
    // mounted) would otherwise be silently ignored.
    useEffect(() => {
        if (preSelectedCity) {
            setSelectedCity(preSelectedCity)
            onPreSelectedCityHandled?.()
        }
    }, [preSelectedCity])

    const underConstruction = allCities.filter(city =>
        constructionManager.progressionManager.citiesUnderConstruction.some(c => c.name === city.name)
    )
    const purchased = allCities.filter(city => purchasedCities.some(p => p.name === city.name))
    const available = allCities.filter(city =>
        (unlockedCities || []).includes(city) &&
        !purchasedCities.some(p => p.name === city.name) &&
        !underConstruction.some(c => c.name === city.name)
    )
    const connectedAndBuilding = [...purchased, ...underConstruction]
    const antarcticaKnown = [...purchased, ...underConstruction, ...available].some(c => c.continent === 'Antarctica')
    const continentTabs = antarcticaKnown ? ALL_CONTINENTS : CONTINENTS
    // A saved Antarctica choice means nothing before the Peninsula is unlocked (a new run, say): show All instead
    const activeContinent = continentTabs.includes(storedContinent) ? storedContinent : 'All'

    // Same grouping the continent filter pills use, reused for the "connected / total" progress badge so a
    // continent's number always means the same thing there as it does in the filter itself.
    const cityInContinent = (city, cont) => cont === 'All' ? true : city.continent === cont
    // Counts the Antarctic Peninsula from the start, as the Progress page's "Cities collected" total does (380, see there)
    const continentCityTotal = (cont) => allCities.filter(c => cityInContinent(c, cont)).length
    const continentCityConnected = (cont) => purchased.filter(c => cityInContinent(c, cont)).length
    // What the milestone behind a filter button says: the next city tier on All, the continent's bonus on a continent. Worked
    // out from what has been claimed this run on every draw, so once a reward is collected its tooltip is simply gone.
    const continentMilestoneTip = (cont) => {
        const claimed = readClaimedMilestones()
        if (cont === 'All') {
            const done = Number.isFinite(claimed.Cities) ? claimed.Cities : 0
            const next = CITY_MILESTONES.find(t => t.count > Math.max(done, purchased.length))
            if (!next || done >= CITY_MILESTONES[CITY_MILESTONES.length - 1].count) return null
            return `${purchased.length} ${purchased.length === 1 ? 'city' : 'cities'} connected. Next city milestone at ${next.count}: +${next.reputation} Reputation`
        }
        const tier = CONTINENT_MILESTONES[cont]
        if (!tier || claimed[`continent:${cont}`]) return null
        return `Connect every city from this continent for a bonus ${tier.reputation} Reputation`
    }

    // The toolbar's "Next milestone" chip: the next city-count tier on All, the whole-continent bonus on a continent
    // (Antarctica has none). Same claimed-this-run rule as the filter buttons' hover text above
    const milestoneChip = (() => {
        const claimed = readClaimedMilestones()
        if (activeContinent === 'All') {
            const done = Number.isFinite(claimed.Cities) ? claimed.Cities : 0
            const next = CITY_MILESTONES.find(t => t.count > Math.max(done, purchased.length))
            const list = CITY_MILESTONES.map(t => ({ text: `${t.count} cities: +${t.reputation} Reputation`, done: done >= t.count }))
            return next
                ? <MilestoneChip icon={cityIcon} label={`${next.count} cities`} have={purchased.length} target={next.count} reputation={next.reputation} tiers={list} />
                : <MilestoneChip icon={cityIcon} doneLabel="All city milestones reached" tiers={list} />
        }
        const tier = CONTINENT_MILESTONES[activeContinent]
        if (!tier) return null
        const total = continentCityTotal(activeContinent)
        const list = [{ text: `Every city in ${activeContinent} (${total}): +${tier.reputation} Reputation`, done: !!claimed[`continent:${activeContinent}`] }]
        return claimed[`continent:${activeContinent}`]
            ? <MilestoneChip icon={globeIcon} doneLabel={`All of ${activeContinent} connected`} tiers={list} />
            : <MilestoneChip icon={globeIcon} label={`all of ${activeContinent}`} have={continentCityConnected(activeContinent)} target={total} reputation={tier.reputation} tiers={list} />
    })()

    // What "Connect all affordable" would spend, right now, on the whole available list - regardless of the
    // search box or the continent filter, since those only narrow what's shown, not what the button means.
    // A city's cost doesn't change as others are connected, so this is just "cheapest first, while the money lasts" -
    // see utils/bulkBuy.js. The Antarctic Peninsula is left out: at £25 billion and 100 Reputation it's the game's finale,
    // a purchase to make on purpose from its own Connect, not one to sweep up in a batch. Nothing else costs Reputation.
    const bulkConnectable = available.filter(city => city.tier !== 0)
    const connectAllPlan = planBulkBuy(
        bulkConnectable,
        city => ({ cash: constructionManager.calculateTierConnectionCost(city) }),
        { cash: balance },
    )
    // What the "Connect all affordable" hover preview lists: which cities it would actually buy, cheapest
    // first (planBulkBuy's own order), so a player can check it isn't about to spend on three Tier 1s instead
    // of holding out for a Tier 3 - the button itself only ever shows the total.
    // The plan itself ignores the search box and continent filter (see the comment above it), so whenever either
    // is actually narrowing the visible list, the preview says so up front rather than looking scoped to what's shown.
    const connectAllLines = connectAllPlan.toBuy.length > 0
        ? [
            `${connectAllPlan.toBuy.length} ${connectAllPlan.toBuy.length === 1 ? 'city' : 'cities'}`,
            ...(activeContinent !== 'All' || search.trim() !== '' ? ['(every continent, ignoring the current filter)'] : []),
            ...connectAllPlan.toBuy.map(city =>
                `${city.name} — ${constructionManager.calculateTierConnectionCost(city).toLocaleString('en-GB', { maximumFractionDigits: 0 })}`),
            `Total: ${connectAllPlan.totalCash.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`,
        ]
        : []
    const connectAllAffordable = () => {
        const pm = constructionManager.progressionManager
        // Re-plan against the real balance at the moment of the click (bug #122: the displayed balance can be
        // up to a second stale), then connect each one - startStationConstruction re-checks affordability itself,
        // so nothing is lost even if something elsewhere spent cash in between.
        const plan = planBulkBuy(bulkConnectable, city => ({ cash: constructionManager.calculateTierConnectionCost(city) }), { cash: pm.balance })
        let connectedAny = false
        plan.toBuy.forEach(city => { if (constructionManager.startStationConstruction(city)) connectedAny = true })
        // Nothing affordable: only the cannot-afford sound, not a click as well
        if (connectedAny) { playClickSound2(); playConstructionSound(); onSave() } else playNotEnoughFundsSound()
    }

    // Each city's income is worked out once per render and reused. Sorting by income used to
    // recalculate it inside every comparison, which froze the page every second in a late
    // game (bug #90). A connected city counts what it earns now (nothing while it is off the timetable); a city that
    // isn't connected yet, or is still being built, counts what it would earn, so the income sorts still mean something.
    const connectedNames = new Set(purchasedCities.map(c => c.name))
    const incomeCache = new Map()
    const cityIncome = (city) => {
        if (!incomeCache.has(city)) {
            const amount = connectedNames.has(city.name) ? economyManager.calculateCityEarning(city) : economyManager.calculateCityIncome(city)
            incomeCache.set(city, economyManager.withFoundersHall(amount))
        }
        return incomeCache.get(city)
    }

    const sortCities = (cities) => {
        const result = [...cities]
        // Ties (every Tier 1 city, say, or every city not on the timetable yet) are A–Z rather than in whatever order the
        // city list happens to hold them
        if (sortBy === 'income-high') return result.sort((a, b) => cityIncome(b) - cityIncome(a) || a.name.localeCompare(b.name))
        if (sortBy === 'income-low') return result.sort((a, b) => cityIncome(a) - cityIncome(b) || a.name.localeCompare(b.name))
        if (sortBy === 'population-high') return result.sort((a, b) => b.population - a.population || a.name.localeCompare(b.name))
        if (sortBy === 'tier') return result.sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name))
        if (sortBy === 'country') return result.sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name))
        return result.sort((a, b) => a.name.localeCompare(b.name))
    }

    const applyFilters = (cities) => {
        let result = cities
        if (activeContinent !== 'All') result = result.filter(c => c.continent === activeContinent)
        if (search.trim()) result = result.filter(c =>
            matchesPlace(c.name, c.country, search)
        )
        return sortCities(result)
    }

    const filteredPurchased = applyFilters(connectedAndBuilding)
    // Cards show cities still being built, but the totals count only finished ones.
    const builtNames = new Set(purchased.map(c => c.name))
    const filteredBuilt = filteredPurchased.filter(c => builtNames.has(c.name))
    const filteredAvailable = applyFilters(available)
    // Cities unlocked since the player last looked (utils/newUnlocks.js) wear a NEW tag, and the ones that were new when the
    // page opened come first in "Ready to connect". That order is kept for the whole visit, so cards don't jump as their
    // tags fade. Only the grid is reordered: "Connect all affordable" still goes by its own order
    const seenUnlocks = useSeenUnlocks()
    const [newWhenOpened] = useState(() => new Set(available.filter(c => isNewUnlock(seenUnlocks, cityKey(c.name))).map(c => c.name)))
    const shownAvailable = newWhenOpened.size === 0 ? filteredAvailable
        : [...filteredAvailable.filter(c => newWhenOpened.has(c.name)), ...filteredAvailable.filter(c => !newWhenOpened.has(c.name))]

    // The summary on the right (cities, countries, income) covers the continent picked, like its "x / y cities", and not
    // the search: searching for one city used to leave "15 / 400 cities" beside "0 countries" and nothing an hour
    const summaryBuilt = purchased.filter(c => cityInContinent(c, activeContinent))
    const builtCountryCount = new Set(summaryBuilt.map(c => c.country)).size
    const totalPopulation = summaryBuilt.reduce((sum, c) => sum + c.population, 0)
    const totalIncome = summaryBuilt.reduce((sum, c) => sum + cityIncome(c), 0)

    const formatPopulation = (pop) => {
        if (pop >= 1000000000) return (pop / 1000000000).toFixed(1) + ' billion'
        if (pop >= 1000000) return Math.round(pop / 1000000) + ' million'
        return pop.toLocaleString('en-GB', { maximumFractionDigits: 0 })
    }

    const getDisconnectCost = (city) => Math.floor(constructionManager.calculateTierConnectionCost(city) / 2)

    const closeModal = () => { setSelectedCity(null); setConfirmDisconnect(false); setShowLineUpgradeModal(false) }

    // Escape peels back whatever is open on this page one layer at a time - the full-size picture, then a dialog opened from
    // the card, then the card itself - and the page-level Escape (back to Home) only gets a turn once none is left. The
    // hooks are registered lowest layer first on purpose: the later one is registered, the higher it ranks.
    useEscapeToClose(() => { playClickSound2(); closeModal() }, !!selectedCity)
    useEscapeToClose(() => { playClickSound2(); setConfirmDisconnect(false) }, confirmDisconnect)
    useEscapeToClose(() => { playClickSound2(); setShowLineUpgradeModal(false) }, showLineUpgradeModal)
    useEscapeToClose(() => { playClickSound2(); setShowNoFunds(false) }, showNoFunds)
    useEscapeToClose(() => { playClickSound2(); setEnlargedImage(null) }, !!enlargedImage)

    // Connect straight from a card's Connect button, as the city's own popup does (the real balance, not the one on screen: bug #122)
    // A connected card leaves the cities to connect, and the next one moves up under the pointer: the rest of a double-click
    // mustn't connect that one too
    const quickConnectGuard = useDoubleClickGuard()
    // Can't connect it (the real balance and Reputation, not the ones on screen): the not-enough-cash popup when it's
    // the cash that's short, otherwise the Reputation help (only the Antarctic Peninsula costs Reputation). True if refused.
    const refuseConnect = (city) => {
        const pm = constructionManager.progressionManager
        const cost = constructionManager.calculateTierConnectionCost(city)
        if (pm.balance < cost) { setShowNoFunds({ cost, balance: pm.balance }); playNotEnoughFundsSound(); return true }
        if (pm.reputation < constructionManager.calculateTierConnectionRepCost(city)) { refuseForReputation(); return true }
        return false
    }
    const connectNow = (city) => {
        if (quickConnectGuard.tooSoon()) return
        if (refuseConnect(city)) return
        playClickSound2()
        constructionManager.startStationConstruction(city)
        if (constructionManager.progressionManager.citiesUnderConstruction.includes(city)) { playConstructionSound(); onSave(); quickConnectGuard.shown() }
    }

    // One city card in the grid: the photo (tier and line level on it), then the flag and name, then what it earns - or,
    // for a city still to connect, its cost and a Connect button.
    const renderCityCard = (city, isAvailable = false) => {
        const isUnderConstruction = underConstruction.some(c => c.name === city.name)
        const dailyIncome = cityIncome(city)
        const isHome = !isUnderConstruction && !isAvailable && economyManager.isHomeCity(city)
        const offTimetable = !isUnderConstruction && !isAvailable && !isHome && !economyManager.isCityEarning(city)
        const lineLevel = constructionManager.progressionManager.getCityLineLevel(city)
        // A gold frame marks a city's line fully upgraded (level 10, the cap - see MAX_LINE_LEVEL in
        // ProgressionManager.js), matching the same treatment a maxed-out development gets.
        const isMaxed = !isUnderConstruction && !isAvailable && lineLevel === 10
        const cost = isAvailable ? constructionManager.calculateTierConnectionCost(city) : 0
        const repCost = isAvailable ? constructionManager.calculateTierConnectionRepCost(city) : 0
        const canAfford = balance >= cost && reputation >= repCost
        return (
            <button
                className={`cg-card${isAvailable ? ' cg-card-avail' : ''}${isMaxed ? ' cg-card-maxed' : ''}`}
                key={city.name}
                onClick={() => { playClickSound2(); setSelectedCity(city) }}
                onMouseEnter={() => playHoverSound()}
            >
                <div className="cg-photo">
                    <img src={cityThumbnails[city.name] || cityImages[city.name]} alt="" loading="lazy" />
                    {city.tier > 0 && <span className="cg-tier">T{city.tier}</span>}
                    {isAvailable && isNewUnlock(seenUnlocks, cityKey(city.name)) && <NewTag seenKey={cityKey(city.name)} />}
                    {/* Out of 10, so it's clear how far the line can still go (MAX shows once it's all the way) */}
                    {!isUnderConstruction && !isAvailable && lineLevel > 0 && <span className="cg-lvl">{lineLevel >= MAX_LINE_LEVEL ? 'LVL MAX' : `LVL ${lineLevel}/${MAX_LINE_LEVEL}`}</span>}
                    {/* A Global Event on in the city (utils/globalEvents.js): its effect in the photo's bottom corner, named on hover */}
                    {(() => {
                        const ev = economyManager.getCityEvent(city)
                        if (!ev) return null
                        const home = economyManager.isHomeCity(city)
                        const tipId = `event-${city.name}`
                        return (
                            <span className={`cg-event ${home ? 'cg-event-none' : ev.multiplier >= 1 ? 'cg-event-up' : 'cg-event-down'}`}
                                onMouseEnter={e => tip.enter(e, tipId)} onMouseLeave={tip.leave}>
                                {globalEventIcon(ev.type) && <img src={globalEventIcon(ev.type)} alt="" />}{ev.name}{!home && ` ${formatEventEffect(ev.multiplier)}`}
                                {tip.show(tipId, home
                                    ? [`${ev.name}, ${formatEventTimeLeft(ev.end)}`, 'No effect here: your home terminal earns no income of its own']
                                    : [`${ev.name}, ${formatEventTimeLeft(ev.end)}`, `${formatEventEffect(ev.multiplier)} income from this city while it lasts`])}
                            </span>
                        )
                    })()}
                    {isUnderConstruction && (
                        <div className="cg-building">
                            <b>BUILDING</b>
                            <span>{formatTime(constructionManager.timeManager.getTimeRemaining(city.finishTime))}</span>
                        </div>
                    )}
                </div>
                <div className="cg-body">
                    <div className="cg-name">
                        {countryFlags[city.country] && <img className="cg-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                        <span>{city.name}</span>
                    </div>
                    {isAvailable ? (
                        <>
                        <div className="cg-line">
                            <span className={`cg-cash${canAfford ? '' : ' cg-cash-short'}`}><img src={cashIcon} alt="£" /><AbbreviatedNumber value={cost} />
                                {repCost > 0 && <>{'\u00a0+\u00a0'}<img src={reputationIcon} alt="Reputation" />{repCost}</>}</span>
                            {/* Mouse shortcut to the Connect in the city's popup (a click anywhere else on the card opens that popup) */}
                            <span className="cg-connect" aria-hidden="true" onClick={e => { e.stopPropagation(); connectNow(city) }}>Connect</span>
                        </div>
                        {/* What it would earn once connected and scheduled, lighter so it doesn't compete with the cost */}
                        <div className="cg-line cg-would-earn">
                            <AbbreviatedNumber value={perHour(dailyIncome)} prefix="+" suffix="/hr" />
                        </div>
                        </>
                    ) : isUnderConstruction ? (
                        <div className="cg-line cg-muted">Connecting...</div>
                    ) : isHome ? (
                        <div className="cg-line cg-muted" onMouseEnter={e => tip.enter(e, `home-${city.name}`)} onMouseLeave={tip.leave}>
                            Home terminal{tip.show(`home-${city.name}`, 'Your home terminal: it earns no income of its own')}
                        </div>
                    ) : offTimetable ? (
                        <div className="cg-line cg-warn" onMouseEnter={e => tip.enter(e, `off-${city.name}`)} onMouseLeave={tip.leave}>
                            Not scheduled{tip.show(`off-${city.name}`, 'Not on the timetable: it earns nothing until it has a scheduled departure')}
                        </div>
                    ) : (
                        <div className="cg-line">
                            <span className="cg-cash"><AbbreviatedNumber value={perHour(dailyIncome)} icon={cashIcon} iconAlt="£" iconSize={13} suffix="/hr" /></span>
                            {city.tier === 0
                                ? <span className="cg-pop">Secret city</span>
                                // The people icon says what the figure is (it was a bare "2.3M"), and the tooltip spells it out
                                : <span className="cg-pop" onMouseEnter={e => tip.enter(e, `pop-${city.name}`)} onMouseLeave={tip.leave}>
                                    <img src={crowdIcon} alt="Population" />{shortPopulation(city.population)}
                                    {tip.show(`pop-${city.name}`, `Population: ${Number(city.population).toLocaleString('en-GB')}`)}
                                </span>}
                        </div>
                    )}
                </div>
            </button>
        )
    }

    // A card's population, short: 6M, 1.5M, 850k (the full figure is in the city's popup)
    const shortPopulation = (pop) => {
        const trim = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('en-GB')
        if (pop >= 1e9) return trim(pop / 1e9) + 'B'
        if (pop >= 1e6) return trim(pop / 1e6) + 'M'
        if (pop >= 1e3) return trim(pop / 1e3) + 'k'
        return pop.toLocaleString('en-GB')
    }

    // The page runs right down to the ticker (+122: it used to stop 55px short, leaving a blank band that cut a row off mid-word)
    return (
        <div className="background" style={{ height: `calc(100vh - ${topOffset + 122}px)` }}>
            {showIntro && (
                <PageIntroModal title="Cities" onClose={closeIntro} points={[
                    { icon: boardIcon, text: <>Connect cities, then schedule a loop for each one. <strong>A city only earns once it has a loop scheduled.</strong></> },
                    { icon: clockIcon, text: <><strong>Afternoon departures earn the most.</strong></> },
                    { icon: growthIcon, text: <>Upgrade a city's line to <strong>boost its ticket revenue</strong>.</> },
                    // Tiers were never explained anywhere: the T1-T3 badge on every card
                    { icon: cashIcon, text: <>The <strong>T1, T2 or T3</strong> on a card is the city's tier: a higher tier costs more to connect and earns more.</> },
                ]} />
            )}
            {/* One toolbar: search, continents, sort - and, on the right, what the shown cities add up to */}
            <div className="cg-toolbar">
                <input
                    className="city-search"
                    type="text"
                    placeholder="Search cities or countries..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    // Escape with something typed clears it, as every other search in the game does
                    onKeyDown={e => { if (e.key === 'Escape' && search) { e.preventDefault(); e.stopPropagation(); setSearch('') } }}
                />
                <div className="cg-chips">
                    {continentTabs.map(c => (
                        <button
                            key={c}
                            className={`cg-chip${activeContinent === c ? ' cg-chip-on' : ''}`}
                            style={activeContinent === c ? { background: CONTINENT_COLOURS[c], borderColor: CONTINENT_COLOURS[c] } : {}}
                            onClick={() => { playClickSound2(); setActiveContinent(c) }}
                            onMouseEnter={(e) => { playHoverSound(); setContinentTip({ anchor: e.currentTarget, continent: c }) }}
                            onMouseLeave={() => setContinentTip(null)}
                        >
                            {c}
                        </button>
                    ))}
                </div>
                <select className="city-sort-select" aria-label="Sort cities" value={sortBy} onMouseEnter={() => playHoverSound()} onChange={e => { playClickSound2(); setSortBy(e.target.value) }}>
                    <option value="alphabetical">A–Z</option>
                    <option value="country">Country</option>
                    <option value="income-high">Highest income</option>
                    <option value="income-low">Lowest income</option>
                    <option value="population-high">Population</option>
                    <option value="tier">Tier</option>
                </select>
                <div className="cg-summary">
                    <span><b>{continentCityConnected(activeContinent)}</b> / {continentCityTotal(activeContinent)} cities</span>
                    <span><b>{builtCountryCount}</b> {builtCountryCount === 1 ? 'country' : 'countries'}</span>
                    <span className="cg-summary-income" onMouseEnter={e => setShowIncomeTip(e.currentTarget)} onMouseLeave={() => setShowIncomeTip(null)}>
                        <AbbreviatedNumber value={perHour(totalIncome)} icon={cashIcon} iconAlt="£" iconSize={14} suffix="/hr" />
                        <BoostTooltip anchor={showIncomeTip} text lines={[
                            `Population served: ${formatPopulation(totalPopulation)}`,
                            `Reputation bonus: ${economyManager.formatReputationIncomeBonus()} (every 2 Reputation you hold is +1% to city and development income)`,
                            ...(PrestigeManager.owns('generationalWisdom') ? [`Generational Wisdom bonus: +${formatCompact(Math.round((economyManager.getGenerationalWisdomMultiplier() - 1) * 100), 1e9)}% (every unspent Prestige Point is +5%, on top of every other boost)`] : []),
                            ...(economyManager.hasUpgradeByName("Founders' Hall") ? [`Founders' Hall bonus: +${+((economyManager.getFoundersHallMultiplier() - 1) * 100).toFixed(1)}% (+${PrestigeManager.owns('foundersHallExpansion') ? 10 : 5}% for each day your terminal has been open)`] : []),
                        ]} />
                    </span>
                </div>
                {/* Its own line under the rest, on the right under the totals (see DevelopmentPage) */}
                {milestoneChip && <div className="cg-milestone-row">{milestoneChip}</div>}
                {continentTip && continentTip.anchor.isConnected && continentMilestoneTip(continentTip.continent) && (
                    <BoostTooltip anchor={continentTip.anchor} lines={[continentMilestoneTip(continentTip.continent)]} text />
                )}
            </div>

            <div className="cities-content" ref={contentRef}>
                {scheduleCity && createPortal(
                <ScheduleModal
                    purchasedCities={purchasedCities}
                    terminalName={terminalName}
                    initialCity={scheduleCity}
                    onChange={() => { setTimetableTick(t => t + 1); onSave?.() }}
                    onClose={() => setScheduleCity(null)}
                />,
                document.body
            )}
            {enlargedImage && (
                    <div className="modal-overlay" style={{ zIndex: 200 }} onClick={() => setEnlargedImage(null)}>
                        <img src={enlargedImage} alt="enlarged" onError={fallbackTo(thumbnailOf(enlargedImage, cityImages, cityThumbnails))} style={{ maxWidth: '90vw', maxHeight: '90vh', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '12px', border: '3px solid black' }} />
                    </div>
                )}

                {/* "Connect Kraków?" - the same popup the globe uses (components/ConnectCityModal.jsx) */}
                {selectedCity && available.includes(selectedCity) && !underConstruction.some(c => c.name === selectedCity.name) && (
                    <ConnectCityModal
                        city={selectedCity}
                        cityEvent={economyManager.getCityEvent(selectedCity)}
                        earnsPerHour={perHour(cityIncome(selectedCity))}
                        rewardStatus={cityRewardStatus(selectedCity, constructionManager.progressionManager)}
                        cost={constructionManager.calculateTierConnectionCost(selectedCity)}
                        repCost={constructionManager.calculateTierConnectionRepCost(selectedCity)}
                        balance={balance}
                        reputation={reputation}
                        onClose={closeModal}
                        onConnect={() => {
                            // The balance shown on screen refreshes once a second, so check the real one (bug #122).
                            // Can't afford it: only the cannot-afford sound, not a click as well.
                            if (refuseConnect(selectedCity)) closeModal()
                            else {
                                playClickSound2()
                                constructionManager.startStationConstruction(selectedCity)
                                // The popup closes, so the rest of a double-click lands on the grid: not on another card's Connect
                                if (constructionManager.progressionManager.citiesUnderConstruction.includes(selectedCity)) { playConstructionSound(); onSave(); quickConnectGuard.shown() }
                                closeModal()
                            }
                        }}
                    />
                )}
                {/* A city still being connected - the same popup as a development being built (components/UnderConstructionModal.jsx) */}
                {selectedCity && underConstruction.some(c => c.name === selectedCity.name) && (
                    <UnderConstructionModal
                        tag="Connecting"
                        name={selectedCity.name}
                        image={cityImages[selectedCity.name] || cityThumbnails[selectedCity.name]}
                        fallback={cityThumbnails[selectedCity.name]}
                        country={selectedCity.country}
                        remaining={formatTime(constructionManager.timeManager.getTimeRemaining(selectedCity.finishTime))}
                        skipCost={constructionManager.calculateSkipCost(selectedCity)}
                        skipLabel="Connect instantly"
                        reputation={constructionManager.progressionManager.reputation}
                        onEnlarge={setEnlargedImage}
                        onClose={closeModal}
                        onSkip={() => {
                            // The real Reputation, not the figure on screen, which can be a second old (bug #170)
                            if (!constructionManager.skipConstruction(selectedCity)) { refuseForReputation(constructionManager.progressionManager.reputation < constructionManager.calculateSkipCost(selectedCity)); return }
                            playClickSound2(); playFarewellAcceptSound(); onSave(); closeModal()
                        }}
                    />
                )}
                {/* A connected city - the same popup the globe uses (components/ConnectedCityModal.jsx) */}
                {selectedCity && !available.includes(selectedCity) && !underConstruction.some(c => c.name === selectedCity.name) && (() => {
                    const canDisconnect = homeCity && selectedCity.name !== homeCity.name
                    // Amicable Breakups: disconnecting costs nothing and refunds half the connection cost
                    const amicable = PrestigeManager.owns('amicableBreakups')
                    const disconnectCost = canDisconnect && !amicable ? getDisconnectCost(selectedCity) : 0
                    // A city Government Grants connected for free has nothing to refund
                    const refund = canDisconnect && amicable && !isGrantedCity(selectedCity.name) ? getDisconnectCost(selectedCity) : 0
                    const canAfford = amicable || (balance >= disconnectCost && reputation >= 20)
                    return (
                        <ConnectedCityModal
                            city={selectedCity}
                            economyManager={economyManager}
                            progressionManager={constructionManager.progressionManager}
                            onClose={closeModal}
                            onEnlarge={setEnlargedImage}
                            onSchedule={purchasedCities.some(c => c.name === selectedCity.name) ? setScheduleCity : null}
                            onUpgradeLine={() => setShowLineUpgradeModal(true)}
                            confirming={confirmDisconnect}
                            onConfirming={setConfirmDisconnect}
                            disconnect={canDisconnect ? {
                                cost: disconnectCost, refund, amicable, canAfford, balance, reputation,
                                onConfirm: () => {
                                    // Checked again against the real balance and Reputation: the figures on screen can be a second old (bug #170)
                                    const pm = constructionManager.progressionManager
                                    if (!canAfford || (!amicable && (pm.balance < disconnectCost || pm.reputation < 20))) { refuseForReputation(!amicable && pm.reputation < 20); return }
                                    playClickSound2()
                                    onDisconnect(selectedCity)
                                    closeModal()
                                },
                            } : null}
                        />
                    )
                })()}

                {showNoFunds && (
                    <NotEnoughFundsModal cost={showNoFunds.cost} balance={showNoFunds.balance} action="connect this city" onClose={() => setShowNoFunds(false)} />
                )}

                {/* Line upgrade modal - a per-city, 10-level investment (see ProgressionManager.getCityLineUpgradeCostInfo),
                    steeper every level, with no cap on how far the game can keep going once everything else is bought. */}
                {showLineUpgradeModal && selectedCity && (() => {
                    const pm = constructionManager.progressionManager
                    const info = pm.getCityLineUpgradeCostInfo(selectedCity)
                    if (!info) return null
                    return (
                        <LevelUpModal
                            tag="Upgrade line"
                            title={`Line to ${selectedCity.name}`}
                            info={info}
                            repDiscount={PrestigeManager.owns('goodStanding')}
                            balance={pm.balance}
                            reputation={pm.reputation}
                            onClose={() => setShowLineUpgradeModal(false)}
                            onUpgrade={() => {
                                // The real balance, not the on-screen one, which can be up to a second old (bug #170)
                                const canAfford = pm.balance >= info.cashCost && pm.reputation >= info.repCost
                                if (!canAfford || !onUpgradeCityLine(selectedCity)) { refuseForReputation(pm.reputation < info.repCost); return }
                                info.nextLevel === 10 ? playBigMomentSound() : playFarewellAcceptSound()
                                setShowLineUpgradeModal(false)
                            }}
                        />
                    )
                })()}

                {/* Cities waiting to be connected come first - they're what there is to do next */}
                {filteredAvailable.length > 0 && (
                    <section className="cg-ready">
                        <div className="cg-sechead">
                            <h2>Ready to connect <span className="cg-count">{filteredAvailable.length}</span></h2>
                            <button className="cg-bulk" aria-disabled={connectAllPlan.toBuy.length === 0}
                                onMouseEnter={(e) => { if (connectAllPlan.toBuy.length !== 0) playHoverSound(); setShowBulkBuyTip(e.currentTarget) }}
                                onMouseLeave={() => setShowBulkBuyTip(null)}
                                onClick={connectAllAffordable}>
                                Connect all affordable
                                {connectAllPlan.toBuy.length > 0 && <span className="bulk-buy-cost">(<img src={cashIcon} alt="£" /><AbbreviatedNumber value={connectAllPlan.totalCash} exact={false} />)</span>}
                                {/* The button lifts 1px on hover: place the tooltip where it ends up, so it doesn't shift once the lift finishes */}
                                <BoostTooltip anchor={showBulkBuyTip} lines={connectAllLines} liftTo={connectAllPlan.toBuy.length > 0 ? 1 : 0} />
                            </button>
                        </div>
                        <div className="cg-grid">{(showAllReady ? shownAvailable : shownAvailable.slice(0, gridColumns * 2)).map(city => renderCityCard(city, true))}</div>
                        {filteredAvailable.length > gridColumns * 2 && (
                            <button className="cg-more" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowAllReady(v => !v) }}>
                                {showAllReady ? 'Show less' : `Show all ${filteredAvailable.length}`}
                            </button>
                        )}
                    </section>
                )}

                {filteredPurchased.length > 0 && (
                    <section>
                        <div className="cg-sechead">
                            <h2>Connected <span className="cg-count">{filteredBuilt.length}</span></h2>
                        </div>
                        <div className="cg-grid">{filteredPurchased.map(city => renderCityCard(city))}</div>
                    </section>
                )}

                {/* A search or continent that matches nothing used to leave the page blank under the toolbar */}
                {filteredPurchased.length === 0 && filteredAvailable.length === 0 && (
                    <p className="cities-no-results" style={{ textAlign: 'center', color: '#888', margin: '32px 16px' }}>
                        No cities match{search.trim() ? <> "{search.trim()}"</> : null}{activeContinent !== 'All' ? <> in {activeContinent}</> : null}.
                    </p>
                )}
            </div>
        </div>
    )
}

export default CitiesPage;