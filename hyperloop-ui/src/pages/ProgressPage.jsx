import ArrowIcon from '../components/ArrowIcon.jsx'
import React, { useState, useEffect, useRef } from 'react'
import { allCities } from '../../../CityManager/CityRegistry'
import { allDevelopments } from '../../../DevelopmentManager/DevelopmentRegistry'
import { foundSecretDevelopments } from '../../../DevelopmentManager/SecretDevelopments.js'
import { allUpgrades } from '../../../UpgradeManager/UpgradeRegistry.js'
import cityThumbnails from '../data/cityThumbnails.js'
import cityImages from '../data/cityImages.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import developmentImages from '../data/developmentImages.js'
import countryFlags from '../data/countryFlags.js'
import cashIcon from '../assets/misc/cash.png'
import { playHoverSound, playClickSound2, playFarewellAcceptSound, playReputationWorkBonusSound } from '../utils/sound.js'
import reputationIcon from '../assets/misc/reputation.png'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_VALUES, PRESTIGE_UPGRADES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { livestreamSettings } from 'Managers/PrestigeManager/livestream.js'
import { ACHIEVEMENT_IDS } from 'Managers/AchievementManager/achievements.js'
import { INCOME_SCALE } from 'Managers/EconomyManager/incomeScale.js'
import PageIntroModal from '../components/PageIntroModal.jsx'
import ClaimedRewardsModal from '../components/ClaimedRewardsModal.jsx'
import ShareCardModal from '../components/ShareCardModal.jsx'
import { scaleToTier, BIG_NUMBER_TIERS } from '../utils/bigNumbers.js'
import cityCoordinates from '../data/cityCoordinates.js'
import shareIcon from '../assets/misc/image.png'
import { journalComplete, JOURNAL_ENTRY_TOTAL } from 'Managers/AchievementManager/AchievementManager.js'
import { isFeatureUnlocked } from '../utils/featureUnlocks.js'
import { PLAYER_NAME_KEY, PLAYER_TITLE_KEY } from '../utils/emailEngine.js'
import giftIcon from '../assets/misc/gift.png'
import growthIcon from '../assets/misc/growth.png'
import checkIcon from '../assets/misc/check.png'
import clockIcon from '../assets/misc/clock.png'
import decreaseIcon from '../assets/misc/decrease.png'
import eventIcon from '../assets/misc/event.png'
import foodCategoryIcon from '../assets/misc/foodCategory.png'
import shoppingCategoryIcon from '../assets/misc/shoppingCategory.png'
import serviceCategoryIcon from '../assets/misc/serviceCategory.png'
import recreationCategoryIcon from '../assets/misc/recreationCategory.png'
import enterpriseCategoryIcon from '../assets/misc/enterpriseCategory.png'
import infrastructureCategoryIcon from '../assets/misc/infrastructureCategory.png'
import cityIcon from '../assets/misc/city.png'
import globeIcon from '../assets/misc/globe.png'
import clickIcon from '../assets/misc/click.png'
import helloIcon from '../assets/misc/hello.png'
import wifiIcon from '../assets/misc/wifi.png'
import starIcon from '../assets/misc/star.png'
import sparkleIcon from '../assets/misc/sparkle.png'
import phoneIcon from '../assets/misc/phone.png'
import crowdIcon from '../assets/misc/crowd.png'
import rocketIcon from '../assets/misc/rocket.png'
import increaseIcon from '../assets/misc/increase.png'
import constructionIcon from '../assets/misc/construction.png'
import './ProgressPage.css'

// Shown after a stat's value when the bonus is active right now, in place of a plain ✓ tick
// The icon on an Active Bonuses card, from what the bonus is about (first match wins, so the specific ones come first)
const BONUS_ICONS = [
    [/Food Category/, foodCategoryIcon], [/Shopping Category/, shoppingCategoryIcon], [/Service/, serviceCategoryIcon],
    [/Recreation/, recreationCategoryIcon], [/Enterprise/, enterpriseCategoryIcon], [/Infrastructure/, infrastructureCategoryIcon],
    [/Hyper-Link|Livestream/, phoneIcon], [/Prestige/, sparkleIcon], [/VIP/, starIcon], [/Wi-Fi/, wifiIcon],
    [/Farewell/, helloIcon], [/Footfall/, crowdIcon], [/Work/, clickIcon],
    [/Discount|Cut$|Re-roll/, decreaseIcon], [/Reputation|Free Rep\b/, reputationIcon], [/Progress Reward|Daily Bonus/, giftIcon],
    [/Event/, eventIcon],
    [/Morning|Afternoon|Evening|Night|Weekend|Week|Month|Season|Special Day|Age|Offline|Window/, clockIcon],
    [/Continent|Hemisphere|Equator|Arctic|Country/, globeIcon], [/City|Cities|Connection|Rank Up/, cityIcon],
]
const bonusIcon = label => (BONUS_ICONS.find(([re]) => re.test(label)) || [null, growthIcon])[1]

const activeCheckEl = <img src={checkIcon} alt="" style={{ width: '11px', height: '11px', verticalAlign: 'middle', margin: '0 3px', border: 'none' }} />

// Same thumbnail artwork and name-matching PrestigePage.jsx uses ("Cult of Celebrity" -> CultOfCelebrity.jpg),
// so a Prestige upgrade's card here shows the real thumbnail rather than just its emoji.
const PRESTIGE_IMAGES = import.meta.glob('../assets/prestige-upgrades-thumb/*.jpg', { eager: true, import: 'default' })
const PRESTIGE_IMAGES_BY_NAME = Object.fromEntries(Object.entries(PRESTIGE_IMAGES).map(([path, src]) => [path.split('/').pop().replace('.jpg', '').toLowerCase(), src]))
const prestigeImageFor = u => PRESTIGE_IMAGES_BY_NAME[u.name.replace(/[^A-Za-z0-9]/g, '').toLowerCase()]
import { flagSrc } from '../utils/flagSrc.js'
import { readStoredList } from '../utils/storedList.js'
import { waitingRewards } from '../utils/progressRewards.js'
import { readStreak } from '../utils/dailyStreak.js'
import { distanceMiles } from '../utils/loops.js'
import { formatDistance, convertDistance, getDistanceUnit } from '../utils/units.js'
import AbbreviatedNumber from '../components/AbbreviatedNumber.jsx'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { useScrollFade } from '../components/useScrollFade.js'

// The Lifetime Stats and Current Run sections start folded until the player opens them (the choice is then remembered)
const STATS_FOLDED = { lifetime: true, currentRun: true }

// Shows the abbreviated figure ("43.81 million") by default; hovering the stat card (or the number itself -
// see AbbreviatedNumber.css) swaps in the exact one, in place - not a tooltip appearing over it. This page's
// per-stat cash figures ("43,812,592/day" for Most profitable development) are already long well below a
// billion, unlike the top bar's running balance, so the threshold here starts a tier earlier, at a million.
const CashValue = ({ amount, suffix = '' }) => (
    <AbbreviatedNumber value={amount} icon={cashIcon} iconAlt="£" suffix={suffix} threshold={1_000_000} />
)


// Each section bar's icon, beside its title (Cities and Developments match their tabs in the bottom bar, and the
// current run the Prestige tab's rocket)
const SECTION_ICONS = { lifetime: clockIcon, currentRun: rocketIcon, bonuses: increaseIcon, countries: globeIcon, cities: cityIcon, developments: constructionIcon }

function ProgressPage({ terminalName = 'My terminal', purchasedCities, unlockedCities, economyManager, purchasedDevelopments, purchasedUpgrades, unlockedDevelopments, unlockedUpgrades, farewellsGiven, achievementManager, createdAt, lifetimeCreatedAt, onCollectReward, onRefreshCounts, onClaimedSummaryOpen = () => {}, topOffset = 113 }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // The three grids scroll inside their sections, so their edges fade where there's more (components/useScrollFade.js)
    const [countriesFade] = useScrollFade()
    const [citiesFade] = useScrollFade()
    const [developmentsFade] = useScrollFade()
    // Shown once, the first time a player opens this page - skipped entirely once they've retired, since by
    // then they already know how claiming and the stat sections work.
    const [showIntro, setShowIntro] = useState(() =>
        PrestigeManager.getHistory().length === 0 && localStorage.getItem('hyperloop_progress_intro_seen') !== 'true'
    )
    const closeIntro = () => { localStorage.setItem('hyperloop_progress_intro_seen', 'true'); setShowIntro(false) }
    const [, setTick] = useState(0)
    // The "Share my terminal" card's figures while it's open (null when it isn't)
    const [shareData, setShareData] = useState(null)
    // The game only tallies finished departures/arrivals/passengers every 10 seconds, so while this page is open
    // it asks for a fresh tally on opening and every second, to keep those totals from lagging behind.
    const refreshCounts = useRef(onRefreshCounts)
    refreshCounts.current = onRefreshCounts
    useEffect(() => {
        refreshCounts.current?.()
        setTick(t => t + 1)
        const interval = setInterval(() => { refreshCounts.current?.(); setTick(t => t + 1) }, 1000)
        return () => clearInterval(interval)
    }, [])

    // The General Stats and Active Bonuses sections can be folded away; the choice is remembered
    const [collapsed, setCollapsed] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('hyperloop_progress_collapsed'))
            // Until the player chooses, the two stats sections start folded, so a new player lands on what there is to
            // claim rather than a wall of zeros
            return { ...STATS_FOLDED, ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) }
        } catch { return { ...STATS_FOLDED } }
    })
    const toggleSection = (key) => {
        playClickSound2()
        setCollapsed(prev => {
            const next = { ...prev, [key]: !prev[key] }
            try { localStorage.setItem('hyperloop_progress_collapsed', JSON.stringify(next)) } catch { /* storage full */ }
            return next
        })
    }
    // A full-width bar that reads as a button: round chevron badge (which turns to show folded or not), title, optional
    // count, and for a collection, its progress as a slim bar along the bottom edge (it was a separate bar underneath)
    const sectionHeader = (id, title, style, extra, progress = null) => (
        <h2
            className={`progress-section-header progress-section-toggle${collapsed[id] ? ' progress-section-closed' : ''}${progress !== null ? ' progress-section-with-bar' : ''}`}
            key={id}
            style={style}
            role="button"
            tabIndex={0}
            aria-expanded={!collapsed[id]}
            onClick={() => toggleSection(id)}
            onMouseEnter={e => { playHoverSound(); tip.enter(e, `section-${id}`) }}
            onMouseLeave={tip.leave}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSection(id) } }}
        >
            <span className="progress-chevron" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="16" height="16"><path d="M3.5 6 L8 10.5 L12.5 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            {SECTION_ICONS[id] && <img src={SECTION_ICONS[id]} alt="" aria-hidden="true" className="progress-section-icon" draggable={false} />}
            <span className="progress-section-title">{title}</span>
            {tip.show(`section-${id}`, collapsed[id] ? 'Click to show' : 'Click to hide')}
            {extra}
            {claimable?.[id] > 0 && (
                // Whenever a reward is waiting, folded or not - so it also does the old badge's job of reminding you on a
                // folded header. Inside the fold/unfold header, so a click or Enter/Space on it must not also fold the section
                <button
                    type="button"
                    className="progress-claim-all"
                    aria-label={`Claim all ${claimable[id]} waiting ${claimable[id] === 1 ? 'reward' : 'rewards'} in ${id}`}
                    onMouseEnter={e => { e.stopPropagation(); playHoverSound() }}
                    onKeyDown={e => e.stopPropagation()}
                    onClick={e => { e.stopPropagation(); playClickSound2(); claimAll(id, id) }}
                >
                    Claim all ({claimable[id]})
                </button>
            )}
            {progress !== null && (
                <span className="progress-header-bar" aria-hidden="true">
                    <span className="progress-header-bar-fill" style={{ width: `${progress}%` }} />
                </span>
            )}
        </h2>
    )

    // How long ago `fromMs` was, in the same shape for both Run age (this run's own createdAt) and the lifetime
    // Terminal age (lifetimeCreatedAt, which a prestige never resets) below.
    const ageText = (fromMs) => {
        const totalSeconds = Math.floor((Date.now() - fromMs) / 1000)
        const weeks = Math.floor(totalSeconds / 604800)
        const days = Math.floor((totalSeconds % 604800) / 86400)
        const h = Math.floor((totalSeconds % 86400) / 3600)
        const m = Math.floor((totalSeconds % 3600) / 60)
        const parts = []
        if (weeks > 0) parts.push(`${weeks} ${weeks === 1 ? 'week' : 'weeks'}`)
        if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`)
        if (h > 0 && weeks === 0) parts.push(`${h} ${h === 1 ? 'hour' : 'hours'}`)
        if (m > 0 && weeks === 0 && days === 0) parts.push(`${m} ${m === 1 ? 'minute' : 'minutes'}`)
        return parts.join(' ') || 'Just started'
    }

    const playtimeText = (totalSeconds) => {
        const days = Math.floor(totalSeconds / 86400)
        const h = Math.floor((totalSeconds % 86400) / 3600)
        const m = Math.floor((totalSeconds % 3600) / 60)
        const parts = []
        if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`)
        if (h > 0) parts.push(`${h} ${h === 1 ? 'hour' : 'hours'}`)
        if (m > 0 && days === 0) parts.push(`${m} ${m === 1 ? 'minute' : 'minutes'}`)
        return parts.join(' ') || 'Under a minute'
    }

    const formatPopulation = (pop) => {
        if (pop >= 1000000000) return (pop / 1000000000).toFixed(1) + ' billion'
        if (pop >= 1000000) return Math.round(pop / 1000000) + ' million'
        return pop.toLocaleString('en-GB', { maximumFractionDigits: 0 })
    }

    const [claimed, setClaimed] = useState(() => new Set(
        readStoredList('hyperloop_progress_rewards')
    ))
    const claimedRef = React.useRef(new Set(
        readStoredList('hyperloop_progress_rewards')
    ))
    // Prestige-upgrade claims live in their own key, kept through a prestige rather than reset by one (see
    // SaveManager's PRESTIGE_KEEP_KEYS) - the upgrades themselves never go away, so neither should the claim.
    const [claimedPrestige, setClaimedPrestige] = useState(() => new Set(
        readStoredList('hyperloop_prestige_upgrade_rewards')
    ))
    const claimedPrestigeRef = React.useRef(new Set(
        readStoredList('hyperloop_prestige_upgrade_rewards')
    ))
    const [prestige] = useState(() => new PrestigeManager())
    const [floats, setFloats] = useState([])
    const [fading, setFading] = useState(new Set())
    const [claimedSummary, setClaimedSummary] = useState(null)
    // Tells the app while "You've collected N rewards!" is up, so a milestone (or any other popup) waits for it to close
    // rather than landing on top of it
    useEffect(() => { onClaimedSummaryOpen(!!claimedSummary) }, [claimedSummary])   // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => onClaimedSummaryOpen(false), [])   // eslint-disable-line react-hooks/exhaustive-deps

    // Halved again from 1250/2500/5000/12500/25000 (themselves already halved once, see git history) now that
    // Developments and Prestige upgrades have their own claimable cards alongside Cities and Countries: the
    // claimable pool grew by roughly half, so the per-card payout comes back down to keep the total take roughly
    // where it was. Same odds, same shape. Rep tiers rounded to clean numbers rather than left fractional.
    const getRandomReward = () => {
        const roll = Math.random() * 100
        if (roll < 25) return { type: 'cash', amount: 625 * INCOME_SCALE }
        if (roll < 47) return { type: 'cash', amount: 1250 * INCOME_SCALE }
        if (roll < 65) return { type: 'cash', amount: 2500 * INCOME_SCALE }
        if (roll < 75) return { type: 'cash', amount: 6250 * INCOME_SCALE }
        if (roll < 80) return { type: 'cash', amount: 12500 * INCOME_SCALE }
        if (roll < 92) return { type: 'rep', amount: 3 }
        if (roll < 98) return { type: 'rep', amount: 5 }
        return { type: 'rep', amount: 10 }
    }
    // What multiplies a reward, by name: Viral Superstar (x3) and the Expanded Duty-Free upgrade (x2), which multiply each
    // other. Named so a claim can say what boosted it (the float's "(x3)", the Claim all popup's line)
    const getRewardBoosts = () => [
        ...(PrestigeManager.owns('viralSuperstar') ? [['Viral Superstar', PRESTIGE_VALUES.viralSuperstar]] : []),
        ...((purchasedUpgrades || []).some(u => u.effectType === 'progressRewardBoost') ? [['Expanded Duty-Free', 2]] : []),
    ]
    const getRewardFactor = () => getRewardBoosts().reduce((total, [, factor]) => total * factor, 1)
    // Shared by every claimable grid (Cities, Countries, Developments, Prestige upgrades) - only the Set/ref/
    // setState/localStorage key backing "claimed" differs, so that trio is passed in rather than duplicated.
    const makeClaimHandler = (claimedSetRef, setClaimedState, storageKey) => (e, key) => {
        if (claimedSetRef.current.has(key)) return
        claimedSetRef.current.add(key)
        // Save the claim at the same moment the reward is paid, so leaving the page or reloading
        // during the fade-out can't make the card claimable again (bug #59).
        localStorage.setItem(storageKey, JSON.stringify([...claimedSetRef.current]))
        const reward = getRandomReward()
        reward.factor = getRewardFactor()
        reward.amount *= reward.factor
        const rect = e.currentTarget.getBoundingClientRect()
        const id = Date.now() + Math.random()
        setFloats(prev => [...prev, { id, reward, x: rect.left + rect.width / 2, y: rect.top }])
        setTimeout(() => setFloats(prev => prev.filter(f => f.id !== id)), 1500)
        setFading(prev => new Set([...prev, key]))
        if (reward.type === 'rep') playReputationWorkBonusSound()
        else playFarewellAcceptSound()
        onCollectReward(reward)
        setTimeout(() => {
            setClaimedState(prev => new Set([...prev, key]))
            setFading(prev => { const s = new Set(prev); s.delete(key); return s; })
        }, 500)
    }
    const handleCardClick = makeClaimHandler(claimedRef, setClaimed, 'hyperloop_progress_rewards')
    const handlePrestigeCardClick = makeClaimHandler(claimedPrestigeRef, setClaimedPrestige, 'hyperloop_prestige_upgrade_rewards')

    // "Claim all" on a section header: every reward still waiting in that grid, each rolled exactly as if its card had been
    // clicked (same odds, same boosts), but paid as one total and reported in one popup rather than a float per card.
    // As with a single claim, the claimed keys are saved in the same moment the reward is paid (bug #59), and a key
    // already claimed - or fading out after a click a moment ago - is skipped, so a double click can't pay twice.
    const claimAll = (sectionIds, title) => {
        const groups = [].concat(sectionIds).flatMap(sectionId => ({
            countries: [{ ref: claimedRef, set: setClaimed, storageKey: 'hyperloop_progress_rewards',
                keys: [...purchasedCountries].filter(c => sortedCountries.includes(c)).map(c => 'country:' + c) }],
            cities: [{ ref: claimedRef, set: setClaimed, storageKey: 'hyperloop_progress_rewards',
                keys: purchasedCities.filter(c => visibleCities.some(v => v.name === c.name)).map(c => 'city:' + c.name) }],
            developments: [
                { ref: claimedRef, set: setClaimed, storageKey: 'hyperloop_progress_rewards',
                    keys: collectibleDevelopments.filter(d => getDevelopmentState(d) === 'connected').map(d => 'dev:' + d.name) },
                { ref: claimedPrestigeRef, set: setClaimedPrestige, storageKey: 'hyperloop_prestige_upgrade_rewards',
                    keys: PRESTIGE_UPGRADES.filter(u => PrestigeManager.owns(u.id)).map(u => 'prestige:' + u.id) },
            ],
        }[sectionId] || []))
        const factor = getRewardFactor()
        let cash = 0, rep = 0, count = 0
        groups.forEach(({ ref, set, storageKey, keys }) => {
            const fresh = keys.filter(k => !ref.current.has(k) && !fading.has(k))
            if (fresh.length === 0) return
            fresh.forEach(k => ref.current.add(k))
            localStorage.setItem(storageKey, JSON.stringify([...ref.current]))
            fresh.forEach(() => {
                const reward = getRandomReward()
                if (reward.type === 'cash') cash += reward.amount * factor
                else rep += reward.amount * factor
                count++
            })
            setFading(prev => new Set([...prev, ...fresh]))
            setTimeout(() => {
                set(prev => new Set([...prev, ...fresh]))
                setFading(prev => { const s = new Set(prev); fresh.forEach(k => s.delete(k)); return s })
            }, 500)
        })
        if (count === 0) return
        if (cash > 0) { playFarewellAcceptSound(); onCollectReward({ type: 'cash', amount: cash }) }
        if (rep > 0) { playReputationWorkBonusSound(); onCollectReward({ type: 'rep', amount: rep }) }
        setClaimedSummary({ cash, rep, count, label: title, boosts: getRewardBoosts() })
    }

    const antarcticaUnlocked = purchasedCities.some(p => p.continent === 'Antarctica') || (unlockedCities || []).some(p => p.continent === 'Antarctica')
    const visibleCities = allCities.filter(c => c.continent !== 'Antarctica' || antarcticaUnlocked)
    // The collection totals count the Antarctic Peninsula and Antarctica from the start (350 cities, 155 countries
    // reads better than 349/154) even though the city itself stays out of the grid - and out of the normal unlock
    // pool - until it's earned the usual way, as the secret finale after every other city is claimed.
    const totalCitiesCount = allCities.length
    // The share strip's "of 6 continents": 7 once Antarctica is open
    const continentTotal = new Set(visibleCities.map(c => c.continent)).size
    const totalCountriesCount = new Set(allCities.map(c => c.country)).size
    const purchasedNames = new Set(purchasedCities.map(c => c.name))
    // Something being built counts as unlocked (shown in grey), not unknown: it has left the unlocked list and isn't
    // connected or built yet, so it used to show as "Unknown City" (or "Unknown Development") until it was finished
    const underConstructionCities = economyManager.progressionManager.citiesUnderConstruction || []
    const underConstructionDevs = economyManager.progressionManager.developmentsUnderConstruction || []
    const unlockedNames = new Set([...(unlockedCities || []), ...underConstructionCities].map(c => c.name))
    const sortedCities = [...visibleCities].sort((a, b) => a.name.localeCompare(b.name))

    const getCityState = (city) => {
        if (purchasedNames.has(city.name)) return 'connected'
        if (unlockedNames.has(city.name)) return 'unlocked'
        return 'unknown'
    }

    const sortedCountries = [...new Set(visibleCities.map(c => c.country))].sort()
    const purchasedCountries = new Set(purchasedCities.map(c => c.country))
    const unlockedCountriesSet = new Set([...(unlockedCities || []), ...underConstructionCities].map(c => c.country))

    const getCountryState = (country) => {
        if (purchasedCountries.has(country)) return 'connected'
        if (unlockedCountriesSet.has(country)) return 'unlocked'
        return 'unknown'
    }

    // allUpgrades (Bank, Experimental Technology, Advertising Campaigns, seasonal deals, and ~160 more) are bought
    // the same way as any other development - DevelopmentPage.jsx itself treats allDevelopments and allUpgrades as
    // one combined shop ("allItems"), and matches a purchase by name rather than by instance even for Upgrades
    // (`purchasedUpgrades.some(p => p.name === item.name)`) - the Upgrade/Development split is purely an internal
    // code distinction, so every item here is matched by name, same as cities/countries, and every one of them
    // belongs in this collectible pool, not just Experimental Technology on its own.
    // Secret developments once found (DevelopmentManager/SecretDevelopments.js)
    const collectibleDevelopments = [...allDevelopments, ...foundSecretDevelopments(), ...allUpgrades]
    const purchasedDevNames = new Set([...(purchasedDevelopments || []), ...(purchasedUpgrades || [])].map(d => d.name))
    const unlockedDevNames = new Set([...(unlockedDevelopments || []), ...(unlockedUpgrades || []), ...underConstructionDevs].map(d => d.name))

    const getDevelopmentState = (dev) => {
        if (purchasedDevNames.has(dev.name)) return 'connected'
        if (unlockedDevNames.has(dev.name)) return 'unlocked'
        return 'unknown'
    }
    const ownedDevelopmentsCount = collectibleDevelopments.filter(d => getDevelopmentState(d) === 'connected').length

    // Prestige upgrades are layer-locked rather than unlock/connect, but the same three-tier look applies: owned,
    // buyable now, still locked. They're still developments - a special kind that, unlike the rest, is never reset
    // by a prestige - so they belong in the same "Developments collected" grid/total/progress-bar rather than a
    // section of their own; only their claim (via claimedPrestige/hyperloop_prestige_upgrade_rewards, see
    // makeClaimHandler above) stays permanently separate from the others', since the upgrade itself never resets.
    // prestige.layerUnlocked(1) is always true by itself (it only checks the PREVIOUS layer is complete), which is
    // right for the Prestige page's own tree - Layer 1 has no previous layer to require. But the Prestige page
    // wraps that whole tree in its own lock until the player has retired at least once (PrestigeManager.getHistory()
    // .length === 0 shows its "PRESTIGE UPGRADES LOCKED" overlay), and this page must respect that same gate -
    // otherwise Layer 1 upgrades show up named here before the player has ever unlocked the Prestige page at all.
    const prestigeTreeUnlocked = PrestigeManager.getHistory().length > 0
    const getPrestigeUpgradeState = (upgrade) => {
        if (PrestigeManager.owns(upgrade.id)) return 'connected'
        if (prestigeTreeUnlocked && prestige.layerUnlocked(upgrade.layer)) return 'unlocked'
        return 'unknown'
    }
    const ownedPrestigeUpgradesCount = PRESTIGE_UPGRADES.filter(u => PrestigeManager.owns(u.id)).length

    const totalDevelopmentsCount = collectibleDevelopments.length + PRESTIGE_UPGRADES.length
    const combinedOwnedDevelopmentsCount = ownedDevelopmentsCount + ownedPrestigeUpgradesCount
    const sortedDevelopments = [
        ...collectibleDevelopments.map(item => ({ isPrestige: false, item })),
        ...PRESTIGE_UPGRADES.map(item => ({ isPrestige: true, item })),
    ].sort((a, b) => a.item.name.localeCompare(b.item.name))

    // Rewards still waiting on each grid, shown on its header while it's folded away so they aren't missed
    const claimable = waitingRewards({ purchasedCities, purchasedDevelopments, purchasedUpgrades, claimed, claimedPrestige })
    const waitingSections = ['countries', 'cities', 'developments'].filter(id => claimable?.[id] > 0)
    const totalWaiting = waitingSections.reduce((n, id) => n + claimable[id], 0)
    const waitingSectionsLabel = waitingSections.length === 1 ? waitingSections[0]
        : `${waitingSections.slice(0, -1).join(', ')} and ${waitingSections[waitingSections.length - 1]}`

    // Worked out on every render (the page re-renders each second). These lists are added to in place, so a memo
    // keyed on them never noticed a new city or development, and boosts that follow the clock froze too (bug #157).
    // calculateCityEarning, not calculateCityIncome - the latter is what a city could earn at full capacity,
    // ignoring whether it's actually on the timetable (or the home city, which never earns at all). Using it
    // here let a city earning £0 right now still get crowned "Most profitable city" below, contradicting what
    // its own card on the Cities page shows at that same moment.
    const cityIncomes = new Map(purchasedCities.map(c => [c, economyManager.calculateCityEarning(c)]))
    const totalPopulation = purchasedCities.reduce((sum, c) => sum + c.population, 0)
    const totalRevenue = (() => {
        // What the cities earn at the moment: only the ones on the timetable (and the home city) count, so this
        // dips when a loop is taken off and rises when one is added
        const cityIncome = purchasedCities.reduce((sum, c) => sum + economyManager.calculateCityEarning(c), 0)
        const devIncome = (purchasedDevelopments || []).reduce((sum, d) => sum + economyManager.getEffectiveDevIncomeWithBoosts(d), 0)
        return economyManager.withFoundersHall(cityIncome + devIncome)
    })()
    // The home city (always purchasedCities[0]) never earns - isCityEarning hard-codes it to false, so
    // calculateCityEarning is always exactly 0 for it. Left in the pool, it didn't just occasionally tie for
    // "Least profitable": reduce with no initial value starts from purchasedCities[0] (home), and nothing can
    // beat £0 with a strictly-less-than check since no city earns a negative amount, so home won every time
    // there was at least one other connected city, whatever that city actually earned.
    const profitableCities = purchasedCities.slice(1)
    // Only something that earns can be the most profitable, and the least profitable is a different one: with nothing
    // scheduled yet, one city used to be both the most and the least profitable at £0/day
    const bestCity = profitableCities.length
        ? profitableCities.reduce((best, c) => cityIncomes.get(c) > cityIncomes.get(best) ? c : best) : null
    const mostProfitableCity = bestCity && cityIncomes.get(bestCity) > 0 ? bestCity : null
    const worstCity = profitableCities.length
        ? profitableCities.reduce((worst, c) => cityIncomes.get(c) < cityIncomes.get(worst) ? c : worst) : null
    const leastProfitableCity = mostProfitableCity && worstCity !== mostProfitableCity ? worstCity : null

    const revenueDevs = (purchasedDevelopments || []).filter(d => d.revenue > 0)
    // (the same for developments)
    const bestDev = revenueDevs.length ? revenueDevs.reduce((best, d) => economyManager.getEffectiveDevIncomeWithBoosts(d) > economyManager.getEffectiveDevIncomeWithBoosts(best) ? d : best) : null
    const mostProfitableDev = bestDev && economyManager.getEffectiveDevIncomeWithBoosts(bestDev) > 0 ? bestDev : null
    const worstDev = revenueDevs.length ? revenueDevs.reduce((worst, d) => economyManager.getEffectiveDevIncomeWithBoosts(d) < economyManager.getEffectiveDevIncomeWithBoosts(worst) ? d : worst) : null
    const leastProfitableDev = mostProfitableDev && worstDev !== mostProfitableDev ? worstDev : null

    // The furthest and nearest connected cities from the home city, by real distance
    const home = purchasedCities[0]
    const routes = home ? purchasedCities.slice(1).map(c => ({ city: c, miles: distanceMiles(home.name, c.name) })).filter(r => r.miles !== null) : []
    const longestRoute = routes.length ? routes.reduce((a, b) => b.miles > a.miles ? b : a) : null
    const shortestRoute = routes.length ? routes.reduce((a, b) => b.miles < a.miles ? b : a) : null
    const routeValue = r => r ? <span><span style={{ display: 'block' }}>{home.name} <ArrowIcon size="0.8em" style={{ margin: '0 2px' }} /> {r.city.name}</span>{formatDistance(r.miles)}</span> : '—'
    const highestRank = Math.max(economyManager.progressionManager.rankManager?.rank || 1, achievementManager?.counter('highestRank') ?? 0)

    const likedCount = (() => {
        try { return (JSON.parse(localStorage.getItem('hyperloop_hyperlink_liked')) || []).filter(id => !String(id).startsWith('mgr_')).length } catch { return 0 }
    })()

    // The city with the highest count in a claim/skip map ({ cityName: count }) - see recordCityClaim/
    // recordCitySkip in ProgressionManager.js for what actually counts as either. A genuine tie (more than one
    // city sharing the top count) picks one of just those - arbitrarily, but deterministically (a hash of their
    // own names) rather than with Math.random, which this page's render can't call (react-hooks/purity) - so
    // the pick doesn't reroll and flicker between tied candidates on every tick.
    const mostFrequentCity = (counts) => {
        const entries = Object.entries(counts || {}).filter(([, n]) => n > 0)
        if (entries.length === 0) return null
        const max = Math.max(...entries.map(([, n]) => n))
        const tied = entries.filter(([, n]) => n === max).map(([name]) => name).sort()
        let hash = 0
        for (const ch of tied.join('|')) hash = (hash * 31 + ch.charCodeAt(0)) | 0
        return { name: tied[Math.abs(hash) % tied.length], count: max }
    }
    const mostClaimedCity = mostFrequentCity(economyManager.progressionManager.lifetimeCityClaims)
    const mostSkippedCity = mostFrequentCity(economyManager.progressionManager.lifetimeCitySkips)

    // This run only - every one of these starts again from scratch on a new game or a Prestige retirement.
    // Alphabetical by label, same as the Lifetime Stats and Active Bonuses sections below.
    const currentRunStats = [
        { label: 'Farewells given', value: farewellsGiven ?? 0 },
        { label: 'Greetings given', value: economyManager.progressionManager.greetingsGiven ?? 0 },
        { label: 'Income per day (at current rate)', value: <><CashValue amount={totalRevenue} suffix="/day" /></> },
        { label: 'Least profitable city', value: leastProfitableCity ? <span><span style={{ display: 'block' }}>{leastProfitableCity.name}</span><CashValue amount={economyManager.withFoundersHall(economyManager.calculateCityEarning(leastProfitableCity))} suffix="/day" /></span> : '—' },
        { label: 'Least profitable development', value: leastProfitableDev ? <span><span style={{ display: 'block' }}>{economyManager.progressionManager.getDevelopmentName(leastProfitableDev)}</span><CashValue amount={economyManager.withFoundersHall(economyManager.getEffectiveDevIncomeWithBoosts(leastProfitableDev))} suffix="/day" /></span> : '—' },
        { label: 'Longest route', value: routeValue(longestRoute) },
        { label: 'Most profitable city', value: mostProfitableCity ? <span><span style={{ display: 'block' }}>{mostProfitableCity.name}</span><CashValue amount={economyManager.withFoundersHall(economyManager.calculateCityEarning(mostProfitableCity))} suffix="/day" /></span> : '—' },
        { label: 'Most profitable development', value: mostProfitableDev ? <span><span style={{ display: 'block' }}>{economyManager.progressionManager.getDevelopmentName(mostProfitableDev)}</span><CashValue amount={economyManager.withFoundersHall(economyManager.getEffectiveDevIncomeWithBoosts(mostProfitableDev))} suffix="/day" /></span> : '—' },
        { label: 'Reputation earned', value: (Math.round(economyManager.progressionManager.reputationEarnedThisRun) || 0).toLocaleString('en-GB') },
        // How long this run itself has been going - unlike Terminal age in Lifetime Stats below, this starts
        // again from zero on a new game or a Prestige retirement.
        { label: 'Run age', value: ageText(createdAt) },
        { label: 'Shortest route', value: routeValue(shortestRoute) },
        { label: 'Total cash earned', value: <CashValue amount={economyManager.progressionManager.totalCashEarned || 0} /> },
        { label: 'Total population served', value: formatPopulation(totalPopulation) },
        // Straight from the connected cities, so a disconnect shows at once
        { label: 'Unique cities connected', value: new Set(purchasedCities.map(c => c.name)).size },
        { label: 'Unique continents connected', value: new Set(purchasedCities.map(c => c.continent)).size },
        { label: 'Unique countries connected', value: new Set(purchasedCities.map(c => c.country)).size },
    ]

    // Kept for good across every run, via the achievement counters (or their own key, like the Hyper-Link likes) -
    // a Prestige retirement never resets these.
    const dayCount = (n) => `${n.toLocaleString('en-GB')} day${n === 1 ? '' : 's'}`
    const lifetimeStats = [
        { label: 'Achievements unlocked', value: `${achievementManager?.count ?? 0} / ${ACHIEVEMENT_IDS.size}` },
        { label: 'Cities and developments upgraded', value: ((achievementManager?.counter('devUpgrades') ?? 0) + (achievementManager?.counter('cityUpgrades') ?? 0)).toLocaleString('en-GB') },
        // The daily streak (utils/dailyStreak.js): days in a row checked in for the Daily Bonus, now and at best
        { label: 'Current daily streak', value: dayCount(readStreak().count) },
        { label: 'Daily bonuses collected', value: (achievementManager?.counter('dailyBonus') ?? 0).toLocaleString('en-GB') },
        // The daily press conference (the quiz in the Daily Bonus): every one finished, and those with full marks
        { label: 'Daily press conferences attended', value: (achievementManager?.counter('pressConferences') ?? 0).toLocaleString('en-GB') },
        { label: 'Delays compensated', value: (achievementManager?.counter('delaysCompensated') ?? 0).toLocaleString('en-GB') },
        { label: 'Email requests fulfilled', value: (achievementManager?.counter('emailsFulfilled') ?? 0).toLocaleString('en-GB') },
        // How many times Experimental Technology has ever been claimed - every claim doubles the Prestige
        // Points/cost it next offers (see ExperimentalTechnology.js), so this is also a readout of its current tier.
        { label: 'Experimental Technology claims', value: (economyManager.progressionManager.lifetimeExperimentalTechClaims ?? 0).toLocaleString('en-GB') },
        { label: 'Farewells given', value: (achievementManager?.counter('farewells') ?? 0).toLocaleString('en-GB') },
        { label: 'Greetings given', value: (achievementManager?.counter('greetings') ?? 0).toLocaleString('en-GB') },
        { label: 'Highest rank reached', value: highestRank },
        // The Manager's own posts (the + in Hyper-Link), and how many of them flopped or went semi-viral
        { label: 'Hyper-Link post flops', value: (achievementManager?.counter('postFlops') ?? 0).toLocaleString('en-GB') },
        { label: 'Hyper-Link posts', value: (achievementManager?.counter('posts') ?? 0).toLocaleString('en-GB') },
        { label: 'Hyper-Link posts liked', value: likedCount.toLocaleString('en-GB') },
        { label: 'Hyper-Link semi-viral moments', value: (achievementManager?.counter('postVirals') ?? 0).toLocaleString('en-GB') },
        // Global Events (in connected cities, home terminal aside): what they've added to and taken from income, across
        // every run (ProgressionManager.recordGlobalEventIncome), and how many of each the player has had (App.jsx
        // globalEventsExperienceTick)
        { label: 'Income gained through positive Global Events', value: <CashValue amount={economyManager.progressionManager.lifetimeEventIncomeGained || 0} /> },
        { label: 'Income lost through negative Global Events', value: <CashValue amount={economyManager.progressionManager.lifetimeEventIncomeLost || 0} /> },
        // Which city gets picked/passed over most - see recordCityClaim/recordCitySkip in ProgressionManager.js.
        // A rank-up's randomized offer of several cities bumps the one picked and skips the rest; Lobbying
        // Suavity's direct search-picker has nothing to skip from, so it only ever bumps a claim. Neither "Claim
        // all" (a rank-up's own, or Lobbying Suavity's "Claim all cities, randomised") shows any choice at all,
        // so it counts towards neither.
        { label: 'Longest daily streak', value: dayCount(readStreak().best) },
        { label: 'Most claimed city', value: mostClaimedCity ? `${mostClaimedCity.name} (${mostClaimedCity.count.toLocaleString('en-GB')})` : '—' },
        { label: 'Most skipped city', value: mostSkippedCity ? `${mostSkippedCity.name} (${mostSkippedCity.count.toLocaleString('en-GB')})` : '—' },
        { label: 'Negative events experienced', value: (achievementManager?.counter('negativeEvents') ?? 0).toLocaleString('en-GB') },
        { label: 'Negative Global Events experienced', value: (achievementManager?.counter('negativeGlobalEvents') ?? 0).toLocaleString('en-GB') },
        { label: 'Perfect daily press conference scores', value: (achievementManager?.counter('perfectPressConferences') ?? 0).toLocaleString('en-GB') },
        { label: 'Positive events experienced', value: (achievementManager?.counter('positiveEvents') ?? 0).toLocaleString('en-GB') },
        { label: 'Positive Global Events experienced', value: (achievementManager?.counter('positiveGlobalEvents') ?? 0).toLocaleString('en-GB') },
        { label: 'Retirement count', value: PrestigeManager.getHistory().length },
        // How long the terminal itself has existed - unlike Run age in Current Run Stats above, a prestige never
        // resets this (see App.jsx's lifetimeCreatedAt, which this reads).
        { label: 'Terminal age', value: ageText(lifetimeCreatedAt) },
        { label: 'Total cash earned', value: <CashValue amount={economyManager.progressionManager.lifetimeCashEarned || 0} /> },
        { label: 'Total distance travelled', value: <AbbreviatedNumber value={convertDistance(achievementManager?.counter('miles') ?? 0)} suffix={getDistanceUnit() === 'km' ? ' km' : ' miles'} /> },
        // Every departure and arrival that has happened, including the ones while you were away. Kept through a prestige.
        { label: 'Total number of arrivals', value: (achievementManager?.counter('arrivals') ?? 0).toLocaleString('en-GB') },
        { label: 'Total number of departures', value: (achievementManager?.counter('departures') ?? 0).toLocaleString('en-GB') },
        { label: 'Total passenger count', value: (achievementManager?.counter('passengers') ?? 0).toLocaleString('en-GB') },
        // Time the game has actually been open and played, across every run - unlike Terminal age above, which is
        // wall-clock time since the terminal was created and keeps ticking whether or not the game is open.
        { label: 'Total playtime', value: playtimeText(achievementManager?.counter('playtime') ?? 0) },
        { label: 'Total Reputation earned', value: Math.round(economyManager.progressionManager.lifetimeReputationEarned || 0).toLocaleString('en-GB') },
        { label: 'VIPs welcomed', value: (achievementManager?.counter('vips') ?? 0).toLocaleString('en-GB') },
        { label: 'Work button clicks', value: (achievementManager?.counter('work') ?? 0).toLocaleString('en-GB') },
    ]

    const getUpgradeStats = () => {
        const upgrades = purchasedUpgrades || []
        const sum = (type) => upgrades.filter(u => u.effectType === type).reduce((acc, u) => acc + u.effectValue, 0)
        const count = (type) => upgrades.filter(u => u.effectType === type).length
        const has = (type) => upgrades.some(u => u.effectType === type)

        const seasonUpgrade = economyManager.getCurrentSeasonUpgrade()
        const monthUpgrade = economyManager.getCurrentMonthUpgrade()
        const hour = new Date().getHours()
        const isBusinessWeek = economyManager.isBusinessWeek()
        const isWeekend = economyManager.isWeekend()

        const uniqueContinents = new Set(purchasedCities.map(c => c.continent)).size
        const uniqueCountries = new Set(purchasedCities.map(c => c.country)).size
        // "1 continent", "2 continents"
        const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

        const infraCount = (purchasedDevelopments || []).filter(d => d.category === 'Infrastructure').length
            + upgrades.filter(u => u.category === 'Infrastructure').length
        const enterpriseCount = (purchasedDevelopments || []).filter(d => d.category === 'Enterprise').length
            + upgrades.filter(u => u.category === 'Enterprise').length
        const serviceCount = (purchasedDevelopments || []).filter(d => d.category === 'Service').length
            + upgrades.filter(u => u.category === 'Service').length

        // Alphabetical by label, so a bonus is always easy to find rather than in whatever order it was coded in.
        const stats = [
            // Afternoon/Morning/Evening/Night all share the same "currently active" treatment as Business Week/Weekend/
            // Special Day below - an icon + "active" when the window is open right now, nothing extra otherwise - rather
            // than their own plain "(Active)"/"(Inactive)" text, which looked and read differently for no real reason.
            ...(has('afternoonBoost') ? [{ label: 'Afternoon Bonus', value: <>+{Math.round(economyManager.getUpgradeSum('afternoonBoost') * 100)}%{hour >= 12 && hour < 18 && <>{activeCheckEl}active</>}</> }] : []),
            { label: 'All Developments Bonus', value: sum('developmentBoost') > 0 ? `+${Math.round(sum('developmentBoost') * 100)}%` : '—' },
            { label: 'Arctic City Bonus', value: sum('arcticBoost') > 0 ? `+${Math.round(sum('arcticBoost') * 100)}%` : '—' },
            { label: 'Business Week Bonus', value: sum('businessWeekBoost') > 0 ? <>+{Math.round(sum('businessWeekBoost') * 100)}%{isBusinessWeek && <>{activeCheckEl}active</>}</> : '—' },
            { label: 'City Re-roll Discount', value: sum('rerollRepDiscount') > 0 ? `-${sum('rerollRepDiscount')} Reputation` : '—' },
            { label: 'Connection Earnings Bonus', value: sum('connectionBoost') > 0 ? `+${Math.round(sum('connectionBoost') * 100)}%` : '—' },
            { label: 'Continent Expansion Bonus', value: sum('continentExpansionBoost') > 0 ? `+${Math.round(sum('continentExpansionBoost') * uniqueContinents * 100)}% (${plural(uniqueContinents, 'continent', 'continents')})` : '—' },
            {
                label: 'Continent Travel Packages', value: (() => {
                    const owned = upgrades.filter(u => u.effectType === 'continentBoost')
                    return owned.length ? owned.map(u => `${u.name.replace(' Travel Packages', '')} +${Math.round(u.effectValue * 100)}%`).join(', ') : '—'
                })()
            },
            {
                label: 'Country Advertising Campaigns', value: (() => {
                    const owned = upgrades.filter(u => u.effectType === 'countryAdvertisingBoost')
                    if (owned.length === 0) return '—'
                    const same = owned.every(u => u.effectValue === owned[0].effectValue)
                    return `${owned.length} ${owned.length === 1 ? 'country' : 'countries'}${same ? `, +${Math.round(owned[0].effectValue * 100)}% each` : ''}`
                })()
            },
            { label: 'Country Expansion Bonus', value: sum('countryExpansionBoost') > 0 ? `+${(sum('countryExpansionBoost') * uniqueCountries * 100).toFixed(1)}% (${plural(uniqueCountries, 'country', 'countries')})` : '—' },
            { label: 'Current Month Boost', value: monthUpgrade ? `+${Math.round(monthUpgrade.effectValue * 100)}% (${monthUpgrade.name})` : '—' },
            { label: 'Current Season Boost', value: seasonUpgrade ? `+${Math.round(seasonUpgrade.effectValue * 100)}% (${seasonUpgrade.name})` : '—' },
            {
                // The daily bonus is a quarter of a day's income, doubled by Commemorative Displays and multiplied by Better Interest Rates (bug #161)
                label: 'Daily Bonus Cash', value: (() => {
                    const doubled = has('dailyLoginMultiplier')
                    const interest = PrestigeManager.owns('betterInterestRates')
                    if (!doubled && !interest) return '—'
                    const pct = (doubled ? 50 : 25) * (interest ? PRESTIGE_VALUES.betterInterestRates : 1)
                    return `${pct}% of a day's income (${[doubled && 'Commemorative Displays ×2', interest && `Better Interest Rates ×${PRESTIGE_VALUES.betterInterestRates}`].filter(Boolean).join(', ')})`
                })()
            },
            { label: 'Daily Bonus Reputation', value: sum('dailyLoginRep') > 0 ? `+${sum('dailyLoginRep')} Reputation a day` : '—' },
            { label: 'Delay Compensation Cut', value: sum('delayCompensationReduction') > 0 ? `-${Math.round(sum('delayCompensationReduction') * 100)}%` : '—' },
            { label: 'Delay Reputation Cost Cut', value: sum('delayRepCostReduction') > 0 ? `-${Math.round(Math.min(sum('delayRepCostReduction') / 20, 1) * 100)}% Reputation` : '—' },
            { label: 'Development Build Discount', value: sum('developmentDiscount') > 0 ? `-${Math.round(sum('developmentDiscount') * 100)}%` : '—' },
            { label: 'Development Continent Connections', value: sum('devContinentBoost') > 0 ? `+${Math.round(sum('devContinentBoost') * uniqueContinents * 100)}% (${plural(uniqueContinents, 'continent', 'continents')})` : '—' },
            // Legal Loopholes - already baked into getRenameRepCost() wherever a development is renamed, but
            // otherwise invisible: this is the only place that says so.
            { label: 'Development Rename Discount', value: PrestigeManager.owns('legalLoopholes') ? '-50%' : '—' },
            { label: 'Development Upgrade Discount', value: sum('developmentUpgradeDiscount') > 0 ? `-${Math.round(sum('developmentUpgradeDiscount') * 100)}%` : '—' },
            { label: 'Enterprise Count Boost', value: sum('enterpriseDevBoost') > 0 ? `+${Math.round(sum('enterpriseDevBoost') * enterpriseCount * 100)}% (${plural(enterpriseCount, 'item', 'items')})` : '—' },
            { label: 'Equator City Bonus', value: sum('equatorBoost') > 0 ? `+${Math.round(sum('equatorBoost') * 100)}%` : '—' },
            ...(has('eveningBoost') ? [{ label: 'Evening Bonus', value: <>+{Math.round(economyManager.getUpgradeSum('eveningBoost') * 100)}%{hour >= 18 && hour < 22 && <>{activeCheckEl}active</>}</> }] : []),
            { label: 'Event Duration Extension', value: sum('bonusDurationExtension') > 0 ? `+${Math.round(sum('bonusDurationExtension') * 100)}% longer` : '—' },
            { label: 'Extra City Choices on Rank Up', value: sum('skilledNegotiationTeams') > 0 ? `+${sum('skilledNegotiationTeams')} choices` : '—' },
            { label: 'Farewell Cash Bonus', value: has('personalImageBranding') ? "10% of the city's daily income" : '—' },
            // The standing multiplier: getFarewellRepGain also counts Personal Styling Retinue's bonus until the day's first
            // greet or farewell, which made this read ×6 every morning. That once-a-day bonus is named separately.
            {
                label: 'Farewell Reputation Bonus', value: (() => {
                    const each = economyManager.getFarewellRepGain(1) / (economyManager.getFirstLoopBonus() || 1)
                    const firstOfDay = sum('firstLoopTripleRep')
                    if (each <= 1 && firstOfDay <= 0) return '—'
                    return `×${each} per farewell${firstOfDay > 0 ? ` (×${each * firstOfDay} for the first of the day)` : ''}`
                })()
            },
            { label: 'Farewell Window', value: count('farewellWindowExtension') > 0 ? `${5 + count('farewellWindowExtension') * 5} minutes` : '—' },
            // Cult of Celebrity: a like pays Reputation
            { label: 'Hyper-Link Like Reward', value: PrestigeManager.owns('cultOfCelebrity') ? '+1 Reputation per post liked' : '—' },
            { label: 'Food Category Bonus', value: economyManager.getCategoryBoost('Food') > 0 ? `+${Math.round(economyManager.getCategoryBoost('Food') * 100)}%` : '—' },
            // Free Wi-Fi: a liked post may set off a positive event
            { label: 'Free Wi-Fi Event Chance', value: has('likePositiveEventChance') ? `${Math.round(sum('likePositiveEventChance') * 100)}% per post liked` : '—' },
            { label: 'Free Rep on Rank Up', value: sum('freeRepOnRankUp') > 0 ? `+${sum('freeRepOnRankUp')} Reputation` : '—' },
            { label: 'Free Re-roll on Rank Up', value: has('freeRerollOnRankUp') ? 'Active' : '—' },
            // Livestream Everything (and Streaming Mastery): Reputation for every so many Work clicks
            { label: 'Livestream Reputation', value: (() => { const l = livestreamSettings(id => PrestigeManager.owns(id)); return l ? `+${l.rep} Reputation every ${l.every} Work clicks` : '—' })() },
            // Delivery Drones: the lowest the footfall that scales development income can drop to
            { label: 'Footfall Floor', value: PrestigeManager.owns('deliveryDrones') ? `${economyManager.getDevelopmentBusyFloor()}% (Delivery Drones)` : '—' },
            { label: 'Infrastructure Count Boost', value: sum('infrastructureDevBoost') > 0 ? `+${Math.round(sum('infrastructureDevBoost') * infraCount * 100)}% (${plural(infraCount, 'item', 'items')})` : '—' },
            { label: 'Local Country Bonus', value: economyManager.getLocalCountryBoost() > 0 ? `+${Math.round(economyManager.getLocalCountryBoost() * 100)}%` : '—' },
            // Expanded Family Rooms: Reputation on top of each rank milestone's reward
            { label: 'Milestone Reputation Bonus', value: sum('milestoneReputationBonus') > 0 ? `+${sum('milestoneReputationBonus')} Reputation per rank milestone` : '—' },
            ...(has('morningBoost') ? [{ label: 'Morning Bonus', value: <>+{Math.round(economyManager.getUpgradeSum('morningBoost') * 100)}%{hour >= 6 && hour < 12 && <>{activeCheckEl}active</>}</> }] : []),
            { label: 'Negative Event Reduction', value: sum('negativeEventReduction') > 0 ? `${Math.round(economyManager.getNegativeEventReduction() * 100)}% chance to skip` : '—' },
            ...(has('nightBoost') ? [{ label: 'Night Bonus', value: <>+{Math.round(economyManager.getUpgradeSum('nightBoost') * 100)}%{(hour >= 22 || hour < 6) && <>{activeCheckEl}active</>}</> }] : []),
            // Elite Accountants: the optional bonus on offline earnings triples instead of doubles
            { label: 'Offline Earnings Bonus', value: PrestigeManager.owns('eliteAccountants') ? 'Triple instead of double (same Reputation cost)' : '—' },
            {
                label: 'Offline Earnings Cap', value: PrestigeManager.owns('automatedScheduling') ? 'No cap' : count('offlineCapExtension') === 0 ? '—' : (() => {
                    const hours = 48 + count('offlineCapExtension') * 24
                    if (hours >= 168) return '1 week'
                    return `${Math.round(hours / 24)} days`
                })()
            },
            // Improved Accessibility Services, then News Column doubling it: Reputation a positive event pays on top of its effect
            { label: 'Positive Event Reputation', value: (() => { const base = sum('positiveEventReputationBonus'); if (base <= 0) return '—'; const news = PrestigeManager.owns('newsColumn'); return `+${base * (news ? PRESTIGE_VALUES.newsColumnFactor : 1)} Reputation per positive event${news ? ' (News Column ×2)' : ''}` })() },
            // Pizza Parties and Resilience: how strong positive events are and how long negative ones last
            { label: 'Positive Event Strength', value: PrestigeManager.owns('pizzaParties') ? `×${PRESTIGE_VALUES.pizzaParties} (Pizza Parties)` : '—' },
            // Event Hall: said as its upgrade card says it, rather than a bare "Active"
            { label: 'Positive Event Preference', value: has('positiveEventBoost') ? `+${Math.round(sum('positiveEventBoost') * 100)}% chance of positive events` : '—' },
            // The category rows read the same figure the income uses (getCategoryBoost), which adds Lost & Found Office's
            // bonus to Shopping and Recreation
            // The Prestige income multipliers, also listed in every city's and development's boost breakdown
            { label: 'Prestige City Income', value: (() => { const m = economyManager.prestigeMultipliers('city'); return m.length ? `×${+economyManager.getPrestigeCityMultiplier().toFixed(2)} (${m.map(([n]) => n).join(', ')})` : '—' })() },
            { label: 'Prestige Development Income', value: (() => { const m = economyManager.prestigeMultipliers('dev'); return m.length ? `×${+economyManager.getPrestigeDevMultiplier().toFixed(2)} (${m.map(([n]) => n).join(', ')})` : '—' })() },
            // Expanded Duty-Free and Viral Superstar: what claiming a collected card on this page pays
            { label: 'Progress Reward Boost', value: getRewardFactor() > 1 ? `×${getRewardFactor()} cash and Reputation` : '—' },
            { label: 'Recreation Category Bonus', value: economyManager.getCategoryBoost('Recreation') > 0 ? `+${Math.round(economyManager.getCategoryBoost('Recreation') * 100)}%` : '—' },
            { label: 'Service Category Bonus', value: economyManager.getCategoryBoost('Service') > 0 ? `+${Math.round(economyManager.getCategoryBoost('Service') * 100)}%` : '—' },
            { label: 'Service Count Boost', value: sum('serviceDevBoost') > 0 ? `+${Math.round(sum('serviceDevBoost') * serviceCount * 100)}% (${plural(serviceCount, 'item', 'items')})` : '—' },
            { label: 'Shopping Category Bonus', value: economyManager.getCategoryBoost('Shopping') > 0 ? `+${Math.round(economyManager.getCategoryBoost('Shopping') * 100)}%` : '—' },
            // Social Media Managers: a city that is the only one connected in its country
            { label: 'Sole City in Country Bonus', value: sum('soleCityInCountryBoost') > 0 ? `+${Math.round(sum('soleCityInCountryBoost') * 100)}% for a country's only city` : '—' },
            { label: 'Small City Bonus', value: sum('smallCityBoost') > 0 ? `+${Math.round(sum('smallCityBoost') * 100)}%` : '—' },
            { label: 'Southern Hemisphere Bonus', value: sum('southernHemisphereBoost') > 0 ? `+${Math.round(sum('southernHemisphereBoost') * 100)}%` : '—' },
            {
                // Each holiday upgrade carries its own effectValue (currently 5.0/+500% for all six, but this
                // reads it rather than assuming a fixed figure, since a hardcoded "+100%" here previously
                // understated the real bonus every one of these upgrades actually grants).
                label: 'Special Day Bonus', value: (() => {
                    const days = { christmasBoost: 'Christmas Day', valentinesBoost: "Valentine's Day", halloweenBoost: 'Halloween', fourthOfJulyBoost: '4th of July', easterBoost: 'Easter Sunday', newYearsBoost: "New Year's Day" }
                    // Festive Freak doubles every one of these (same factor getSpecialDayBonus() itself applies),
                    // so the figure shown here is what the day would actually pay, not the raw purchased upgrade.
                    const festiveFreak = economyManager.getFestiveFreakFactor()
                    const owned = Object.keys(days).filter(k => has(k)).map(k => `${days[k]} +${Math.round(sum(k) * festiveFreak * 100)}%`)
                    if (owned.length === 0) return '—'
                    return <>{owned.join(', ')}{economyManager.getSpecialDayBonus() > 0 && <>{activeCheckEl}active</>}</>
                })()
            },
            // Resilience: negative events are cut short
            { label: 'Negative Event Duration', value: PrestigeManager.owns('resilience') ? `×${PRESTIGE_VALUES.resilienceDurationFactor} (Resilience)` : '—' },
            { label: 'Terminal Age Bonus', value: has('terminalAgeBoost') ? `+${+((economyManager.getFoundersHallMultiplier(lifetimeCreatedAt) - 1) * 100).toFixed(1)}% on top of all boosts (+${PrestigeManager.owns('foundersHallExpansion') ? 10 : 5}% per day open)` : '—' },
            // Good Standing - already baked into every development/city upgrade's Reputation cost, but
            // otherwise invisible: this is the only place that says so.
            { label: 'Upgrade Reputation Discount', value: PrestigeManager.owns('goodStanding') ? '-50%' : '—' },
            // VIP Pods: how often a departure carries a VIP
            { label: 'VIP Chance', value: has('vipChanceMultiplier') ? `${Math.round(economyManager.getVipChance() * 100)}% per loop (×${sum('vipChanceMultiplier')})` : '—' },
            { label: 'Weekend Bonus', value: sum('weekendBoost') > 0 ? <>+{Math.round(sum('weekendBoost') * 100)}%{isWeekend && <>{activeCheckEl}active</>}</> : '—' },
            { label: 'Work Click Bonus', value: (count('workClickBonus') > 0 || PrestigeManager.owns('speedyConveyorBelts') || economyManager.hasUpgrade('workPerAchievement')) ? `×${economyManager.getWorkMultiplier(count('workClickBonus')).toFixed(2)} to Work earnings` : '—' },
            { label: 'Work Reputation Chance', value: economyManager.getWorkRepChance() > 0.005 ? `${(economyManager.getWorkRepChance() * 100).toFixed(1)}% per click` : '—' },
        ]

        // Sorted here, so a row added anywhere above still lands in alphabetical order
        return stats.filter(s => s.value !== '—').sort((a, b) => a.label.localeCompare(b.label))
    }

    const upgradeStats = getUpgradeStats()
    // "<1%" rather than "0%" once there's anything at all, as the first country of 155 is
    const pctText = pct => (pct > 0 && pct < 1 ? '<1%' : `${Math.floor(pct)}%`)
    const cityProgress = (purchasedCities.length / totalCitiesCount) * 100
    const countryProgress = (purchasedCountries.size / totalCountriesCount) * 100
    const developmentProgress = (combinedOwnedDevelopmentsCount / totalDevelopmentsCount) * 100

    // Cash in the short form the card has room for: "845,210", "3.41B", "812.44Qa" (the game's own tier abbreviations)
    const shortCash = (value) => {
        if (!(value >= 1e6)) return Math.floor(value || 0).toLocaleString('en-GB')
        const { tier, scaled } = scaleToTier(value, 2)
        const short = BIG_NUMBER_TIERS[tier]?.[1]
        if (!short) return value.toExponential(2).replace('e+', 'e')
        return `${scaled.toFixed(2).replace(/\.?0+$/, '')}${short[0].toUpperCase()}${short.slice(1)}`
    }
    // The card's figures, read when it's opened
    const openShare = () => {
        const manager = (() => { try { return [localStorage.getItem(PLAYER_TITLE_KEY), localStorage.getItem(PLAYER_NAME_KEY)].filter(Boolean).join(' ').trim() } catch { return '' } })()
        const home = purchasedCities[0]
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--ui-accent').trim() || '#f5a623'
        setShareData({
            terminalName,
            home: home ? { name: home.name, country: home.country } : null,
            manager,
            rank: economyManager.progressionManager.rankManager?.rank || 1,
            cities: purchasedCities.filter(c => cityCoordinates[c.name]).map(c => ({ name: c.name, ...cityCoordinates[c.name] })),
            countries: purchasedCountries.size,
            continents: new Set(purchasedCities.map(c => c.continent)).size,
            earned: shortCash(economyManager.progressionManager.lifetimeCashEarned || 0),
            retirements: PrestigeManager.getHistory().length,
            journal: { done: journalComplete(), total: JOURNAL_ENTRY_TOTAL },
            achievements: { done: achievementManager?.count ?? 0, total: ACHIEVEMENT_IDS.size },
            accent,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
        })
    }

    return (
        <>
            {shareData && <ShareCardModal data={shareData} onClose={() => setShareData(null)} />}
            {showIntro && (
                <PageIntroModal title="Progress" onClose={closeIntro} points={[
                    { icon: giftIcon, text: <>Click anything you've collected for a <strong>one‑off reward</strong>.</> },
                    { icon: growthIcon, text: <>Track your <strong>stats</strong> and every <strong>boost</strong> on your income.</> },
                ]} />
            )}
            <div className="progress-page" style={{ height: `calc(100vh - ${topOffset + 141}px)` }}>
                <div className="progress-content">
                    {/* Share my terminal: a picture of the terminal to post or paste into a chat (components/ShareCardModal.jsx) */}
                    <div className="progress-share-row">
                        <div className="progress-share-text">
                            <span className="progress-share-title">Your terminal so far</span>
                            <span className="progress-share-sub">
                                {purchasedCities[0] && <>Home: {purchasedCities[0].name} · </>}Rank {economyManager.progressionManager.rankManager?.rank || 1}
                            </span>
                        </div>
                        <div className="progress-share-chips">
                            <span className="progress-share-chip"><strong>{purchasedCountries.size}</strong> {purchasedCountries.size === 1 ? 'country' : 'countries'}</span>
                            <span className="progress-share-chip"><strong>{purchasedCities.length}</strong> {purchasedCities.length === 1 ? 'city' : 'cities'}</span>
                            <span className="progress-share-chip"><strong>{new Set(purchasedCities.map(c => c.continent)).size}</strong> of {continentTotal} continents</span>
                            {isFeatureUnlocked('journal', economyManager.progressionManager.rankManager?.rank || 1) && <span className="progress-share-chip">Journal <strong>{journalComplete().toLocaleString('en-GB')}/{JOURNAL_ENTRY_TOTAL.toLocaleString('en-GB')}</strong></span>}
                        </div>
                        <button type="button" className="progress-share-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); openShare() }}>
                            <img src={shareIcon} alt="" />Share my terminal
                        </button>
                    </div>
                    {/* Everything waiting, across all three collections, in one click - the tab's red count, made easy to act on */}
                    {totalWaiting > 0 && (
                        <div className="progress-claim-banner">
                            <img src={giftIcon} alt="" />
                            <span><strong>{totalWaiting} {totalWaiting === 1 ? 'reward' : 'rewards'}</strong> waiting to be collected</span>
                            <button type="button" className="progress-claim-banner-btn"
                                onMouseEnter={() => playHoverSound()}
                                onClick={() => { playClickSound2(); claimAll(waitingSections, waitingSectionsLabel) }}>
                                Claim all
                            </button>
                        </div>
                    )}
                    {sectionHeader('lifetime', 'Lifetime Stats')}
                    {!collapsed.lifetime && (
                        <div className="progress-stats">
                            {lifetimeStats.map(({ label, value }) => (
                                <div key={label} className="stat-card" onMouseEnter={() => playHoverSound()}>
                                    <span className="stat-label">{label}</span>
                                    <span className="stat-value">{value}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {sectionHeader('currentRun', 'Current Run Stats', { marginTop: '24px' })}
                    {!collapsed.currentRun && (
                        <div className="progress-stats">
                            {currentRunStats.map(({ label, value }) => (
                                <div key={'run-' + label} className="stat-card" onMouseEnter={() => playHoverSound()}>
                                    <span className="stat-label">{label}</span>
                                    <span className="stat-value">{value}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {sectionHeader('bonuses', 'Active Bonuses', { marginTop: '24px' })}
                    {collapsed.bonuses ? null : upgradeStats.length === 0 ? (
                        <p style={{ color: '#888', fontFamily: 'Inter, sans-serif', fontSize: '0.9rem', marginTop: '8px' }}>No upgrades purchased yet.</p>
                    ) : (
                        // Light cards in the game's usual font, each with an icon for what it boosts, like the Development
                        // cards (the stats above keep the dark departure-board style)
                        <div className="progress-bonuses">
                            {upgradeStats.map(({ label, value }) => (
                                <div key={label} className="bonus-card" onMouseEnter={() => playHoverSound()}>
                                    {/* The Wi-Fi icon is white, so it's drawn black here to show up on the light circle */}
                                    <span className="bonus-card-icon"><img src={bonusIcon(label)} alt="" className={bonusIcon(label) === wifiIcon ? 'bonus-card-icon-dark' : undefined} /></span>
                                    {/* A one-line name and a two-line value at most, so every card is the same size; one cut short
                                        (Continent Travel Packages lists every continent) shows in full on hover */}
                                    <span className="bonus-card-text" onMouseLeave={tip.leave} onMouseEnter={e => {
                                        if ([...e.currentTarget.children].some(c => c.scrollWidth > c.clientWidth || c.scrollHeight > c.clientHeight + 1)) tip.enter(e, `bonus-${label}`)
                                    }}>
                                        <span className="bonus-card-label">{label}</span>
                                        <span className="bonus-card-value">{value}</span>
                                        {tip.show(`bonus-${label}`, [label, value])}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {sectionHeader('countries', 'Countries collected', { marginTop: '24px' }, <span className="progress-fraction">{purchasedCountries.size} / {totalCountriesCount} · {pctText(countryProgress)}</span>, countryProgress)}
                    {!collapsed.countries && <div className="progress-country-grid" ref={countriesFade}>
                        {sortedCountries.map(country => {
                            const state = getCountryState(country)
                            const flagCode = countryFlags[country]
                            return (
                                <div key={country} className={`progress-country-card progress-country-${state}${state === 'connected' && !claimed.has('country:' + country) && !fading.has('country:' + country) ? ' progress-card-unclaimed' : ''}${fading.has('country:' + country) ? ' progress-card-fading' : ''}`} onMouseEnter={() => state !== 'unknown' && playHoverSound()} onClick={(e) => state === 'connected' && !claimed.has('country:' + country) && handleCardClick(e, 'country:' + country)}>
                                    {state === 'unknown' ? (
                                        <>
                                            <div className="progress-flag-unknown">?</div>
                                            <div className="progress-country-name unknown-name">Unknown</div>
                                        </>
                                    ) : (
                                        <>
                                            {flagCode ? (
                                                <img className={`progress-country-flag ${state === 'unlocked' ? 'progress-greyscale' : ''}`} src={flagSrc(flagCode, 80)} alt={country} />
                                            ) : (
                                                <div className="progress-flag-unknown">?</div>
                                            )}
                                            <div className={`progress-country-name ${state === 'unlocked' ? 'progress-greyscale-text' : ''}`}>{country}</div>
                                        </>
                                    )}
                                </div>
                            )
                        })}
                    </div>}

                    {sectionHeader('cities', 'Cities collected', { marginTop: '24px' }, <span className="progress-fraction">{purchasedCities.length} / {totalCitiesCount} · {pctText(cityProgress)}</span>, cityProgress)}
                    {!collapsed.cities && <div className="progress-city-grid" ref={citiesFade}>
                        {sortedCities.map(city => {
                            const state = getCityState(city)
                            const flagCode = countryFlags[city.country]
                            return (
                                <div key={city.name} className={`progress-city-card progress-city-${state}${state === 'connected' && !claimed.has('city:' + city.name) && !fading.has('city:' + city.name) ? ' progress-card-unclaimed' : ''}${fading.has('city:' + city.name) ? ' progress-card-fading' : ''}`} onMouseEnter={() => state !== 'unknown' && playHoverSound()} onClick={(e) => state === 'connected' && !claimed.has('city:' + city.name) && handleCardClick(e, 'city:' + city.name)}>
                                    {state === 'unknown' ? (
                                        <>
                                            <div className="progress-city-image-unknown">?</div>
                                            <div className="progress-city-name unknown-name">Unknown City</div>
                                            <div className="progress-city-flag-unknown">?</div>
                                        </>
                                    ) : (
                                        <>
                                            <img className={`progress-city-image ${state === 'unlocked' ? 'progress-greyscale' : ''}`} src={cityThumbnails[city.name] || cityImages[city.name]} alt={city.name} />
                                            <div className={`progress-city-name ${state === 'unlocked' ? 'progress-greyscale-text' : ''}`}>{city.name}</div>
                                            {flagCode ? (
                                                <img className={`progress-city-flag ${state === 'unlocked' ? 'progress-greyscale' : ''}`} src={flagSrc(flagCode, 80)} alt={city.country} />
                                            ) : (
                                                <div className="progress-city-flag-unknown">?</div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )
                        })}
                    </div>}

                    {sectionHeader('developments', 'Developments collected', { marginTop: '24px' }, <span className="progress-fraction">{combinedOwnedDevelopmentsCount} / {totalDevelopmentsCount} · {pctText(developmentProgress)}</span>, developmentProgress)}
                    {!collapsed.developments && <div className="progress-city-grid" ref={developmentsFade}>
                        {sortedDevelopments.map(({ isPrestige, item }) => {
                            const state = isPrestige ? getPrestigeUpgradeState(item) : getDevelopmentState(item)
                            const key = isPrestige ? 'prestige:' + item.id : 'dev:' + item.name
                            const claimedSet = isPrestige ? claimedPrestige : claimed
                            const onCardClick = isPrestige ? handlePrestigeCardClick : handleCardClick
                            return (
                                <div key={isPrestige ? 'p:' + item.id : 'd:' + item.name} className={`progress-city-card progress-city-${state}${state === 'connected' && !claimedSet.has(key) && !fading.has(key) ? ' progress-card-unclaimed' : ''}${fading.has(key) ? ' progress-card-fading' : ''}`} onMouseEnter={() => state !== 'unknown' && playHoverSound()} onClick={(e) => state === 'connected' && !claimedSet.has(key) && onCardClick(e, key)}>
                                    {state === 'unknown' ? (
                                        <>
                                            <div className="progress-city-image-unknown">?</div>
                                            <div className="progress-city-name unknown-name">{isPrestige ? 'Unknown Upgrade' : 'Unknown Development'}</div>
                                        </>
                                    ) : isPrestige ? (
                                        <>
                                            {prestigeImageFor(item) ? (
                                                <img className={`progress-city-image ${state === 'unlocked' ? 'progress-greyscale' : ''}`} src={prestigeImageFor(item)} alt={item.name} />
                                            ) : (
                                                <div className={`progress-city-image progress-dev-icon-box ${state === 'unlocked' ? 'progress-greyscale-text' : ''}`}>{item.icon}</div>
                                            )}
                                            <div className={`progress-city-name ${state === 'unlocked' ? 'progress-greyscale-text' : ''}`}>{item.name}</div>
                                        </>
                                    ) : (
                                        <>
                                            <img className={`progress-city-image ${state === 'unlocked' ? 'progress-greyscale' : ''}`} src={developmentThumbnails[item.name] || developmentImages[item.name]} alt={item.name} />
                                            <div className={`progress-city-name ${state === 'unlocked' ? 'progress-greyscale-text' : ''}`}>{item.name}</div>
                                        </>
                                    )}
                                </div>
                            )
                        })}
                    </div>}
                </div>
            </div>
            {claimedSummary && <ClaimedRewardsModal summary={claimedSummary} onClose={() => setClaimedSummary(null)} />}
            {floats.map(f => (
                <div key={f.id} style={{
                    position: 'fixed', left: f.x, top: f.y,
                    transform: 'translateX(-50%)',
                    pointerEvents: 'none', zIndex: 999,
                    animation: 'progress-float-up 1.5s ease-out forwards',
                    display: 'flex', alignItems: 'center', gap: '4px',
                    fontFamily: 'Courier New, monospace', fontWeight: 'bold',
                    // Green with its multiplier when Viral Superstar or Expanded Duty-Free boosted it
                    fontSize: '1rem', color: f.reward.factor > 1 ? 'var(--good-bright)' : f.reward.type === 'cash' ? 'var(--ui-accent-readable, var(--ui-accent, #f5a623))' : '#e74c3c',
                    background: 'rgba(0,0,0,0.75)', borderRadius: '20px', padding: '4px 12px',
                    whiteSpace: 'nowrap',
                }}>
                    {f.reward.type === 'cash'
                        ? <><img src={cashIcon} alt="£" style={{ width: '14px', height: '14px', border: 'none', borderRadius: '0' }} />+{f.reward.amount.toLocaleString('en-GB', { maximumFractionDigits: 0 })}</>
                        : <><img src={reputationIcon} alt="rep" style={{ width: '14px', height: '14px', border: 'none', borderRadius: '0' }} />+{f.reward.amount}</>
                    }
                    {f.reward.factor > 1 && <span style={{ fontSize: '0.85em', opacity: 0.9 }}>(×{f.reward.factor})</span>}
                </div>
            ))}
        </>
    )
}

export default ProgressPage