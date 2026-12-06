import ConnectCityModal from '../components/ConnectCityModal.jsx'
import NotEnoughFundsModal from '../components/NotEnoughFundsModal.jsx'
import { formatCompact } from '../utils/formatCompact.js'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom'
import BoostTooltip from '../components/BoostTooltip.jsx'
import ScheduleModal from '../components/ScheduleModal.jsx'
import ConnectedCityModal from '../components/ConnectedCityModal.jsx'
import LevelUpModal from '../components/LevelUpModal.jsx'
import UnderConstructionModal from '../components/UnderConstructionModal.jsx'
import PageIntroModal from '../components/PageIntroModal.jsx'
import AbbreviatedNumber from '../components/AbbreviatedNumber.jsx'
import './CitiesPage.css'
import './CardGrid.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { allCities } from '../../../CityManager/CityRegistry'
import cityImages from '../data/cityImages.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { matchesPlace } from '../utils/search.js'
import cashIcon from '../assets/misc/cash.png'
import { perHour } from '../utils/income.js'
import boardIcon from '../assets/misc/board.png'
import clockIcon from '../assets/misc/clock.png'
import growthIcon from '../assets/misc/growth.png'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { planBulkBuy } from '../utils/bulkBuy.js'
import { usePersistedChoice } from '../utils/usePersistedChoice.js'
import { isGrantedCity } from '../utils/grantedCities.js'
import { CITY_MILESTONES, CONTINENT_MILESTONES, readClaimedMilestones } from '../data/developmentMilestones.js'
import { playClickSound2, playConstructionSound, playFarewellAcceptSound, playHoverSound, playNotEnoughFundsSound, playBigMomentSound } from '../utils/sound.js'
import { formatTime } from '../utils/time.js';
import { flagSrc } from '../utils/flagSrc.js'
import { fallbackTo, thumbnailOf } from '../utils/cloudinaryImage.js'
import { useHoverTip } from '../components/useHoverTip.jsx'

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
        return `Collect every city from this continent for a bonus ${tier.reputation} Reputation`
    }

    // What "Connect all affordable" would spend, right now, on the whole available list - regardless of the
    // search box or the continent filter, since those only narrow what's shown, not what the button means.
    // Connecting never costs Reputation, and a city's cost doesn't change as others are connected, so this is
    // just "cheapest first, while the money lasts" - see utils/bulkBuy.js.
    const connectAllPlan = planBulkBuy(
        available,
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
        const plan = planBulkBuy(available, city => ({ cash: constructionManager.calculateTierConnectionCost(city) }), { cash: pm.balance })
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
        if (sortBy === 'income-high') return result.sort((a, b) => cityIncome(b) - cityIncome(a))
        if (sortBy === 'income-low') return result.sort((a, b) => cityIncome(a) - cityIncome(b))
        // Ties (every Tier 1 city, say) are A–Z rather than in whatever order the city list happens to hold them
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
    const builtCountryCount = new Set(filteredBuilt.map(c => c.country)).size
    const filteredAvailable = applyFilters(available)

    const totalPopulation = useMemo(() => filteredBuilt.reduce((sum, c) => sum + c.population, 0), [filteredBuilt])
    const totalIncome = useMemo(() => filteredBuilt.reduce((sum, c) => sum + cityIncome(c), 0), [filteredBuilt])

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
    useEscapeToClose(() => setConfirmDisconnect(false), confirmDisconnect)
    useEscapeToClose(() => { playClickSound2(); setShowLineUpgradeModal(false) }, showLineUpgradeModal)
    useEscapeToClose(() => { playClickSound2(); setShowNoFunds(false) }, showNoFunds)
    useEscapeToClose(() => { playClickSound2(); setEnlargedImage(null) }, !!enlargedImage)

    // Connect straight from a card's Connect button, as the city's own popup does (the real balance, not the one on screen: bug #122)
    const connectNow = (city) => {
        const cost = constructionManager.calculateTierConnectionCost(city)
        if (constructionManager.progressionManager.balance < cost) { setShowNoFunds({ cost, balance: constructionManager.progressionManager.balance }); playNotEnoughFundsSound(); return }
        playClickSound2()
        constructionManager.startStationConstruction(city)
        if (constructionManager.progressionManager.citiesUnderConstruction.includes(city)) { playConstructionSound(); onSave() }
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
        const canAfford = balance >= cost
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
                    {!isUnderConstruction && !isAvailable && lineLevel > 0 && <span className="cg-lvl">LVL {lineLevel}</span>}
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
                        <div className="cg-line">
                            <span className={`cg-cash${canAfford ? '' : ' cg-cash-short'}`}><img src={cashIcon} alt="£" /><AbbreviatedNumber value={cost} /></span>
                            {/* Mouse shortcut to the Connect in the city's popup (a click anywhere else on the card opens that popup) */}
                            <span className="cg-connect" aria-hidden="true" onClick={e => { e.stopPropagation(); connectNow(city) }}>Connect</span>
                        </div>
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
                            <span className="cg-pop">{city.tier === 0 ? 'Secret city' : shortPopulation(city.population)}</span>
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
                <select className="city-sort-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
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
                            ...(economyManager.hasUpgradeByName("Founders' Hall") ? [`Founders' Hall bonus: +${+((economyManager.getFoundersHallMultiplier() - 1) * 100).toFixed(1)}% (+${PrestigeManager.owns('foundersHallExpansion') ? 10 : 5}% for every day your terminal has existed)`] : []),
                        ]} />
                    </span>
                </div>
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

<<<<<<< HEAD
                {selectedCity && (
                    <div className="modal-overlay" onClick={closeModal}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            {underConstruction.some(c => c.name === selectedCity.name) ? (
                                <>
                                    <h3><img src={constructionIcon} alt="construction" style={{ width: '20px', height: '20px', verticalAlign: 'middle', marginRight: '6px', border: 'none', borderRadius: '0' }} />{selectedCity.name}</h3>
                                    <p>Under construction!</p>
                                    <p><strong>{formatTime(constructionManager.timeManager.getTimeRemaining(selectedCity.finishTime))}</strong></p>
                                    {(() => {
                                        const skipCost = constructionManager.calculateSkipCost(selectedCity)
                                        if (skipCost <= 0) return null
                                        const canSkip = constructionManager.progressionManager.reputation >= skipCost
                                        return (
                                            <button className="constructionButton" onMouseEnter={() => { if (canSkip) playHoverSound() }} style={{ opacity: canSkip ? 1 : 0.5 }} aria-disabled={!canSkip} onClick={() => {
                                                // The real Reputation, not the figure on screen, which can be a second old (bug #170)
                                                if (!constructionManager.skipConstruction(selectedCity)) { refuseForReputation(constructionManager.progressionManager.reputation < constructionManager.calculateSkipCost(selectedCity)); return }
                                                playClickSound2(); playFarewellAcceptSound(); onSave(); closeModal()
                                            }}>
                                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                                    Build instantly (<img src={reputationIcon} alt="rep" className="rep-icon" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none' }} />{skipCost})
                                                </span>
                                            </button>
                                        )
                                    })()}
                                    <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                </>
                            ) : available.includes(selectedCity) ? (
                                <>
                                    <h3>Connect {selectedCity.name}?</h3>
                                    {(() => {
                                        const reward = selectedCity.rewards[0]
                                        if (!reward) return null
                                        const article = /^[AEIOU]/i.test(reward.category) ? 'an' : 'a'
                                        return (
                                            <p style={{ fontSize: '0.88rem', color: '#555', margin: '8px 0' }}>
                                                <em>Unlocks {article} <strong>{reward.category}</strong> {reward.revenue ? 'development' : 'upgrade'} once connected</em>
                                            </p>
                                        )
                                    })()}
                                    <button className="constructionButton" onMouseEnter={() => playHoverSound()} onClick={() => {
                                        const cost = constructionManager.calculateTierConnectionCost(selectedCity);
                                        // The balance shown on screen refreshes once a second, so check the real one (bug #122).
                                        // Can't afford it: only the cannot-afford sound, not a click as well.
                                        if (constructionManager.progressionManager.balance < cost) { setShowNoFunds(true); playNotEnoughFundsSound(); closeModal(); }
                                        else {
                                            playClickSound2();
                                            constructionManager.startStationConstruction(selectedCity);
                                            if (constructionManager.progressionManager.citiesUnderConstruction.includes(selectedCity)) { playConstructionSound(); onSave(); }
                                            closeModal();
                                        }
                                    }}>
                                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                            Connect (<img className="cash-icon" src={cashIcon} alt="£" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none', borderRadius: '0' }} />{constructionManager.calculateTierConnectionCost(selectedCity).toLocaleString('en-GB', { maximumFractionDigits: 0 })})
                                        </span>
                                    </button>
                                    <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                </>
                            ) : (
                                <>
                                    <img src={flagSrc(countryFlags[selectedCity.country])} />
                                    <h3>{selectedCity.name}</h3>
                                    <hr />
                                    <p><strong>Country</strong>: {selectedCity.country}</p>
                                    {/* The secret Antarctic city has no permanent population, so there's no figure to show */}
                                    {selectedCity.population > 0 && <p><strong>Population</strong>: {selectedCity.population.toLocaleString('en-GB', { maximumFractionDigits: 0 })}</p>}
                                    {(() => {
                                        const date = formatDate(constructionManager.progressionManager.cityConnectedDates[selectedCity.name])
                                        return date ? <p><strong>Connected</strong>: {date}</p> : null
                                    })()}
                                    {(() => {
                                        const coords = cityCoordinates[selectedCity.name]
                                        const coordsMap = coords ? { [selectedCity.name]: coords } : null
                                        const effectiveIncome = economyManager.withFoundersHall(economyManager.calculateCityIncome(selectedCity, coordsMap))
                                        const { lines, totalBoost } = economyManager.getCityBoostBreakdown(selectedCity, coordsMap)
                                        const boostPct = Math.round(totalBoost * 100)
                                        const baseIncome = economyManager.getCityBaseIncome(selectedCity)
                                        const isHome = economyManager.isHomeCity(selectedCity)
                                        const earning = economyManager.isCityEarning(selectedCity)
                                        const capacity = !isHome && earning ? economyManager.getConnectionCapacityInfo(selectedCity) : null
                                        return (
                                            <div style={{ width: '100%', margin: '8px 0' }}>
                                                {isHome ? (
                                                    <p style={{ margin: '0 0 6px', color: '#555', fontSize: '0.82rem', fontWeight: 'bold' }}>
                                                        This is your home terminal. It earns no departure income.
                                                    </p>
                                                ) : !earning ? (
                                                    <p style={{ margin: '0 0 6px', color: '#c0392b', fontSize: '0.82rem', fontWeight: 'bold' }}>
                                                        Not on the timetable: earning nothing until it has a scheduled departure. The income below is what it earns once it does.
                                                    </p>
                                                ) : capacity && (
                                                    <p style={{ margin: '0 0 6px', color: '#555', fontSize: '0.82rem' }}>
                                                        Running at <strong>{Math.round(capacity.percent)}% capacity</strong> ({capacity.band}) · about <strong>{capacity.passengers} / {capacity.capacity}</strong> passengers
                                                    </p>
                                                )}
                                                {/* Schedule (or change) this city's departure without leaving its card for the Terminal Board */}
                                                {!isHome && purchasedCities.some(c => c.name === selectedCity.name) && (
                                                    <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 8px' }}>
                                                        <button className="lineUpgradeButton"
                                                            onMouseEnter={() => playHoverSound()}
                                                            onClick={(e) => { e.stopPropagation(); playClickSound2(); setScheduleCity(selectedCity.name) }}>
                                                            {readTimetable().some(e => e.name === selectedCity.name) ? 'Edit departure' : 'Schedule departure'}
                                                        </button>
                                                    </div>
                                                )}
                                                {!isHome && (
                                                    <>
                                                        <IncomeRow label="Base income" amount={baseIncome} last={boostPct <= 0 && !capacity} />
                                                        {boostPct > 0 && (
                                                            <IncomeRow label="Boosted income" amount={effectiveIncome} last={!capacity}>
                                                                <span
                                                                    style={{ color: 'var(--ui-accent-on-light, var(--ui-accent, #f5a623))', fontSize: '0.78rem', fontWeight: 'bold', cursor: 'var(--cursor-help, help)', position: 'relative' }}
                                                                    onMouseEnter={(e) => setShowCityBoostTip(e.currentTarget)}
                                                                    onMouseLeave={() => setShowCityBoostTip(null)}
                                                                >
                                                                    (+{boostPct.toLocaleString('en-GB')}%)
                                                                    <BoostTooltip anchor={showCityBoostTip} lines={lines} />
                                                                </span>
                                                            </IncomeRow>
                                                        )}
                                                        {/* What it's actually earning right now: Boosted income is the full-capacity rate, but a loop
                                                            is rarely at 100% capacity - this scales it by the same running-at-X% figure shown above,
                                                            so it's clear why "live" lands below the boosted figure rather than looking like a bug. */}
                                                        {capacity && (
                                                            <IncomeRow label="Live income right now" amount={economyManager.withFoundersHall(economyManager.calculateCityEarning(selectedCity, coordsMap))} last>
                                                                <span style={{ color: '#27ae60', fontSize: '0.78rem', fontWeight: 'bold' }}>
                                                                    ({Math.round(capacity.percent)}% capacity)
                                                                </span>
                                                            </IncomeRow>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        )
                                    })()}
                                    {!economyManager.isHomeCity(selectedCity) && constructionManager.progressionManager.canUpgradeCityLine(selectedCity) && (() => {
                                        const pm = constructionManager.progressionManager
                                        const lineLevel = pm.getCityLineLevel(selectedCity)
                                        const lineInfo = pm.getCityLineUpgradeCostInfo(selectedCity)
                                        return (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '8px 0' }}>
                                                <span style={{ fontSize: '0.85rem', color: '#888' }}>Line upgrade</span>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontWeight: 'bold' }}>{lineLevel} / 10</span>
                                                    {lineInfo && (
                                                        <button className="lineUpgradeButton"
                                                            onMouseEnter={() => playHoverSound()}
                                                            onClick={(e) => { e.stopPropagation(); playClickSound2(); setShowLineUpgradeModal(true) }}>
                                                            Upgrade
                                                        </button>
                                                    )}
                                                </span>
                                            </div>
                                        )
                                    })()}
                                    <p><em>{selectedCity.fact}</em></p>
                                    <img
                                        className="modal-city-image"
                                        // Falls back to the (lower-res, but locally bundled) thumbnail for a city that hasn't
                                        // made it to the Cloudinary host yet, instead of a broken image (bug #91 follow-up).
                                        src={cityImages[selectedCity.name] || cityThumbnails[selectedCity.name]}
                                        onError={fallbackTo(cityThumbnails[selectedCity.name])}
                                        alt={selectedCity.name}
                                        onClick={(e) => { e.stopPropagation(); setEnlargedImage(cityImages[selectedCity.name] || cityThumbnails[selectedCity.name]) }}
                                        style={{ width: '160px', height: '160px', borderRadius: '10px', border: '3px solid black', objectFit: 'cover', cursor: 'zoom-in' }}
                                    />
                                    {homeCity && selectedCity.name !== homeCity.name && (() => {
                                        // Amicable Breakups: disconnecting costs nothing and refunds half the connection cost
                                        const amicable = PrestigeManager.owns('amicableBreakups')
                                        const disconnectCost = amicable ? 0 : getDisconnectCost(selectedCity)
                                        // A city Government Grants connected for free has nothing to refund
                                        const refund = amicable && !isGrantedCity(selectedCity.name) ? getDisconnectCost(selectedCity) : 0
                                        const canAfford = amicable || (balance >= disconnectCost && reputation >= 20)
                                        return confirmDisconnect ? (
                                            <>
                                                <p style={{ color: '#c0392b', fontWeight: 'bold', fontSize: '0.85rem', margin: '12px 0 4px' }}>
                                                    Are you sure? Unbuilt developments will be lost.
                                                </p>
                                                <button
                                                    className="constructionButton"
                                                    onMouseEnter={() => { if (canAfford) playHoverSound() }}
                                                    style={{ borderColor: '#c0392b', color: '#c0392b', opacity: canAfford ? 1 : 0.5 }}
                                                    aria-disabled={!canAfford}
                                                    onClick={() => {
                                                        // Checked again against the real balance and Reputation: the figures on screen can be a second old (bug #170)
                                                        const pm = constructionManager.progressionManager
                                                        if (!canAfford || (!amicable && (pm.balance < disconnectCost || pm.reputation < 20))) { refuseForReputation(!amicable && pm.reputation < 20); return; }
                                                        playClickSound2();
                                                        onDisconnect(selectedCity);
                                                        closeModal();
                                                    }}
                                                >
                                                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                                        {amicable ? (refund === 0 ? <>Confirm (free)</> : <>Confirm (refund <img className="cash-icon cash-icon-refund-gap" src={cashIcon} alt="£" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none', borderRadius: '0' }} />{refund.toLocaleString('en-GB', { maximumFractionDigits: 0 })})</>) : <>Confirm (<img className="cash-icon" src={cashIcon} alt="£" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none', borderRadius: '0' }} />{disconnectCost.toLocaleString('en-GB', { maximumFractionDigits: 0 })} + <img src={reputationIcon} alt="rep" className="rep-icon" style={{ width: '14px', height: '14px', verticalAlign: 'middle', margin: '0 3px 1px 0', border: 'none' }} />20)</>}
                                                    </span>
                                                </button>
                                                {!canAfford && <p style={{ color: '#c0392b', fontSize: '0.75rem', margin: '4px 0' }}>Not enough funds or reputation</p>}
                                                <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setConfirmDisconnect(false) }}>Cancel</button>
                                            </>
                                        ) : (
                                            <>
                                                <button className="closeButton" onMouseEnter={() => playHoverSound()} style={{ borderColor: '#c0392b', color: '#c0392b', marginTop: '8px' }} onClick={() => { playClickSound2(); setConfirmDisconnect(true) }}>
                                                    Disconnect city
                                                </button>
                                                <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                            </>
                                        )
                                    })()}
                                    {(!homeCity || selectedCity.name === homeCity.name) && (
                                        <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
=======
                {/* "Connect Kraków?" - the same popup the globe uses (components/ConnectCityModal.jsx) */}
                {selectedCity && available.includes(selectedCity) && !underConstruction.some(c => c.name === selectedCity.name) && (
                    <ConnectCityModal
                        city={selectedCity}
                        cost={constructionManager.calculateTierConnectionCost(selectedCity)}
                        balance={balance}
                        onClose={closeModal}
                        onConnect={() => {
                            const cost = constructionManager.calculateTierConnectionCost(selectedCity)
                            // The balance shown on screen refreshes once a second, so check the real one (bug #122).
                            // Can't afford it: only the cannot-afford sound, not a click as well.
                            if (constructionManager.progressionManager.balance < cost) { setShowNoFunds({ cost, balance: constructionManager.progressionManager.balance }); playNotEnoughFundsSound(); closeModal() }
                            else {
                                playClickSound2()
                                constructionManager.startStationConstruction(selectedCity)
                                if (constructionManager.progressionManager.citiesUnderConstruction.includes(selectedCity)) { playConstructionSound(); onSave() }
                                closeModal()
                            }
                        }}
                    />
>>>>>>> 6a988a9240ad9cc7ef34db28d01e54a76c947fa4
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
                            if (!constructionManager.skipConstruction(selectedCity)) { playNotEnoughFundsSound(); return }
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
                                    if (!canAfford || (!amicable && (pm.balance < disconnectCost || pm.reputation < 20))) { playNotEnoughFundsSound(); return }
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
<<<<<<< HEAD
                        <div className="modal-overlay" onClick={() => setShowLineUpgradeModal(false)}>
                            <div className="modal" onClick={e => e.stopPropagation()}>
                                <h3>Upgrade the line to {selectedCity.name}</h3>
                                <p>to <strong>Level {info.nextLevel}</strong> for a <strong>+{info.boostPct}% income boost</strong>!</p>
                                <p style={{ fontSize: '0.82rem', color: '#888', margin: '4px 0 12px' }}>
                                    Cumulative total after this upgrade: <strong style={{ color: '#333' }}>+{info.totalPct}%</strong>
                                    {info.nextLevel === 10 && <> <img src={fireworksIcon} alt="" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none' }} /> Maximum reached!</>}
                                </p>
                                <p>Cost: <strong><span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}><span className="cost-cash-icon-wrap"><img src={cashIcon} alt="£" className="cash-icon" style={{ border: 'none' }} /></span>{info.cashCost.toLocaleString('en-GB', { maximumFractionDigits: 0 })}</span></strong>{info.repCost > 0 && <> + <strong><span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}><img src={reputationIcon} alt="rep" className="rep-icon" style={{ border: 'none' }} />{info.repCost}
                                    {/* Good Standing's half-price Reputation - already baked into info.repCost above, but
                                        flagged the same way the cash discount is, so it isn't invisible here either. Kept
                                        inside the same inline-flex row and bolded like the rest of the cost. */}
                                    {PrestigeManager.owns('goodStanding') && <span style={{ color: 'var(--ui-accent-on-light, var(--ui-accent, #f5a623))', fontSize: '0.78rem', fontWeight: 'bold', marginLeft: '2px' }}>(-50%)</span>}</span></strong></>}</p>
                                {!canAfford && <p style={{ color: '#c0392b', fontSize: '0.8rem' }}>Not enough funds or reputation.</p>}
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '12px' }}>
                                    <button className="closeButton" style={{ opacity: canAfford ? 1 : 0.5 }} aria-disabled={!canAfford} onMouseEnter={() => { if (canAfford) playHoverSound() }} onClick={() => {
                                        if (!canAfford || !onUpgradeCityLine(selectedCity)) { refuseForReputation(constructionManager.progressionManager.reputation < info.repCost); return; }
                                        info.nextLevel === 10 ? playBigMomentSound() : playFarewellAcceptSound();
                                        setShowLineUpgradeModal(false);
                                    }}>
                                        Upgrade
                                    </button>
                                    <button className="closeButton" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowLineUpgradeModal(false) }}>Cancel</button>
                                </div>
                            </div>
                        </div>
=======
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
                                if (!canAfford || !onUpgradeCityLine(selectedCity)) { playNotEnoughFundsSound(); return }
                                info.nextLevel === 10 ? playBigMomentSound() : playFarewellAcceptSound()
                                setShowLineUpgradeModal(false)
                            }}
                        />
>>>>>>> 6a988a9240ad9cc7ef34db28d01e54a76c947fa4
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
                        <div className="cg-grid">{(showAllReady ? filteredAvailable : filteredAvailable.slice(0, gridColumns * 2)).map(city => renderCityCard(city, true))}</div>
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