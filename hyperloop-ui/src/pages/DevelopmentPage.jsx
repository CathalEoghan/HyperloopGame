import NotEnoughFundsModal from '../components/NotEnoughFundsModal.jsx'
import '../components/PopupKit.css'
import { useState, useEffect, useRef, Fragment } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import BoostTooltip from '../components/BoostTooltip.jsx'
import IncomeRow from '../components/IncomeRow.jsx'
import LevelRow from '../components/LevelRow.jsx'
import LevelUpModal from '../components/LevelUpModal.jsx'
import UnderConstructionModal from '../components/UnderConstructionModal.jsx'
import PageIntroModal from '../components/PageIntroModal.jsx'
import AbbreviatedNumber from '../components/AbbreviatedNumber.jsx'
import { formatCompact } from '../utils/formatCompact.js'
import crowdIcon from '../assets/misc/crowd.png'
import growthIcon from '../assets/misc/growth.png'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { allDevelopments } from '../../../DevelopmentManager/DevelopmentRegistry.js'
import { foundSecretDevelopments, isSecretDevelopment } from '../../../DevelopmentManager/SecretDevelopments.js'
import { allCities } from '../../../CityManager/CityRegistry.js'
import { matchesSearch, matchesDevelopment } from '../utils/search.js'
import './DevelopmentPage.css'
import './CardGrid.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import developmentImages from '../data/developmentImages.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import { allUpgrades } from '../../../UpgradeManager/UpgradeRegistry.js'
import { formatTime, formatDate } from '../utils/time.js'
import { perHour } from '../utils/income.js'
import { EFFECT_DESCRIPTIONS, stackingNote } from '../utils/effectDescriptions.js'
import { playClickSound2, playHoverSound, playConstructionSound, playNotEnoughFundsSound, playFarewellAcceptSound, playBigMomentSound } from '../utils/sound.js'
import cashIcon from '../assets/misc/cash.png'
import { usePersistedChoice } from '../utils/usePersistedChoice.js'
import { DEV_NAME_MAX_LENGTH, MAX_DEV_LEVEL, getRenameRepCost, resolveDevelopmentName } from 'Managers/ProgressionManager/ProgressionManager.js'
import reputationIcon from '../assets/misc/reputation.png'
import constructionIcon from '../assets/misc/construction.png'
import { developmentVerb, developmentVerbPast } from '../data/developmentVerbs.js'
import { DEVELOPMENT_MILESTONES, readClaimedMilestones, builtCount } from '../data/developmentMilestones.js'
import MilestoneChip from '../components/MilestoneChip.jsx'
import foodCategoryIcon from '../assets/misc/foodCategory.png'
import shoppingCategoryIcon from '../assets/misc/shoppingCategory.png'
import recreationCategoryIcon from '../assets/misc/recreationCategory.png'
import serviceCategoryIcon from '../assets/misc/serviceCategory.png'
import infrastructureCategoryIcon from '../assets/misc/infrastructureCategory.png'
import enterpriseCategoryIcon from '../assets/misc/enterpriseCategory.png'
const CATEGORY_ICONS = { Food: foodCategoryIcon, Shopping: shoppingCategoryIcon, Recreation: recreationCategoryIcon, Service: serviceCategoryIcon, Infrastructure: infrastructureCategoryIcon, Enterprise: enterpriseCategoryIcon }
import { planBulkBuy } from '../utils/bulkBuy.js'
import { fallbackTo, thumbnailOf } from '../utils/cloudinaryImage.js'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import NewTag from '../components/NewTag.jsx'
import { useSeenUnlocks, isNewUnlock, devKey } from '../utils/newUnlocks.js'

// Experimental Technology doubles in price every claim, so its cost climbs into the billions and beyond: costs from a
// billion up are shown as "1.28 billion" etc. instead of a row of digits that overflows the button. Everything
// cheaper keeps its full figure.
const fmtCash = (n) => formatCompact(n, 1e9)

const CATEGORIES = ['All', 'Upgrades', 'Food', 'Shopping', 'Recreation', 'Service', 'Infrastructure', 'Enterprise']

function DevelopmentPage({ purchasedDevelopments, unlockedDevelopments, unlockedUpgrades, developmentsUnderConstruction, constructionManager, reputation, purchasedCities, purchasedUpgrades, economyManager, onUpgrade, onSave, onRename, onRemove, topOffset = 113, openRetirementOnMount = false, onRetirementOpened = () => {} }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // Opened from the Prestige page's "Go to Early Retirement": straight onto Early Retirement's popup, if it's there to buy
    const [selectedDevelopment, setSelectedDevelopment] = useState(() => (openRetirementOnMount
        ? (unlockedUpgrades || []).find(u => u.effectType === 'earlyRetirement' && !purchasedUpgrades.some(p => p.name === u.name)) || null
        : null))
    useEffect(() => { if (openRetirementOnMount) onRetirementOpened() }, [])   // eslint-disable-line react-hooks/exhaustive-deps
    const [showNoFunds, setShowNoFunds] = useState(false)
    const [activeCategory, setActiveCategory] = usePersistedChoice('developmentsCategory', CATEGORIES, 'All')
    const [sortBy, setSortBy] = usePersistedChoice('developmentsSort', ['alphabetical', 'revenue-high', 'revenue-low', 'category', 'upgrades-first'], 'alphabetical')
    const [search, setSearch] = useState('')
    const [enlargedImage, setEnlargedImage] = useState(null)
    const [showUpgradeModal, setShowUpgradeModal] = useState(false)
    const [showBoostTooltip, setShowBoostTooltip] = useState(null) // the badge being hovered
    const [showBusyTooltip, setShowBusyTooltip] = useState(null) // the busy-status badge being hovered (banner or modal)
    // The two "Develop all" buttons, while hovered - same idea as Cities' "Connect all affordable" preview
    const [showDevelopAllTip, setShowDevelopAllTip] = useState(null)
    const [showDevelopAllExclTip, setShowDevelopAllExclTip] = useState(null)
    // The upgrade card being hovered and what it does, so the player does not have to open it to find out
    const [upgradeTip, setUpgradeTip] = useState(null)
    const [categoryTip, setCategoryTip] = useState(null) // the category button being hovered ({ anchor, cat }); its milestone hint is worked out on each draw
    const showUpgradeTip = (e, development) => {
        const describe = !development.revenue && EFFECT_DESCRIPTIONS[development.effectType]
        setUpgradeTip(describe ? { anchor: e.currentTarget, text: describe(development.effectValue, development, progressionManager.purchasedUpgrades.includes(development)) } : null)
    }
    const [showIncomeTip, setShowIncomeTip] = useState(null) // the toolbar's income total, while hovered (what's boosting it)
    // Ready to develop shows two rows until "Show all", as on Cities: the width decides how many cards that is
    const [showAllReady, setShowAllReady] = useState(false)
    const [gridColumns, setGridColumns] = useState(8)
    const contentRef = useRef(null)
    useEffect(() => {
        const el = contentRef.current
        if (!el || typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(([entry]) => setGridColumns(Math.max(1, Math.floor((entry.contentRect.width - 31 + 12) / 192))))
        observer.observe(el)
        return () => observer.disconnect()
    }, [])
    const [showRenameModal, setShowRenameModal] = useState(false)
    const [renameText, setRenameText] = useState('')
    const [confirmRemove, setConfirmRemove] = useState(false)
    // The red Remove can show where "Remove development" was: a double-click on that is one click, not the confirmation
    const removeGuard = useDoubleClickGuard()
    // Build ignores the rest of a double-click: a card's Build takes it out of Ready to develop and the next card moves up
    // under the pointer, and a card opens its popup with the popup's own Build where the card was
    const buildGuard = useDoubleClickGuard()
    // Shown once, the first time a player opens this page - skipped entirely once they've retired, since by
    // then they already know how developments and the busy meter work.
    const [showIntro, setShowIntro] = useState(() =>
        PrestigeManager.getHistory().length === 0 && localStorage.getItem('hyperloop_development_intro_seen') !== 'true'
    )
    const closeIntro = () => { localStorage.setItem('hyperloop_development_intro_seen', 'true'); setShowIntro(false) }

    const progressionManager = constructionManager.progressionManager
    // Secret developments only once found (DevelopmentManager/SecretDevelopments.js): until then they aren't counted or shown
    const allItems = [...allDevelopments, ...foundSecretDevelopments(), ...allUpgrades]
    // What a development is called on screen: the player's name for it, or its own
    const nameOf = (d) => progressionManager.getDevelopmentName(d)
    const isRenamed = (d) => progressionManager.hasCustomDevelopmentName(d)

    // Same grouping the category filter pills use ("Upgrades" is really everything with no revenue line,
    // not its own `category`), reused for both the pill counts and the "completed / total" progress badge
    // so a category's number always means the same thing in both places.
    const inScope = (d, cat) => cat === 'Upgrades' ? !d.revenue : cat === 'All' ? true : d.category === cat
    const categoryTotal = (cat) => allItems.filter(d => inScope(d, cat)).length
    const categoryCompleted = (cat) => allItems.filter(d => inScope(d, cat) && (purchasedDevelopments.some(p => p.name === d.name) || purchasedUpgrades.some(p => p.name === d.name))).length

    // The hover text on a category pill: how many of it are built and what the next milestone pays. The milestones count
    // everything in the category, rank-milestone items included, so the number matches the pill's. Categories without milestones (All, Upgrades) have none. A tier already paid this run is skipped even if
    // removing items has put the count back under it, since it won't pay again.
    const milestoneHint = (cat) => {
        const tiers = DEVELOPMENT_MILESTONES[cat]
        if (!tiers) return undefined
        const built = builtCount(cat, purchasedDevelopments, purchasedUpgrades)
        const paid = Number(readClaimedMilestones()[cat]) || 0
        // The last tier is paid: nothing left to show, so no tooltip
        if (paid >= tiers[tiers.length - 1].count) return undefined
        const next = tiers.find(t => t.count > Math.max(built, paid))
        // "in the terminal", not "built": the count includes what rank milestones handed over
        const builtText = `${built} ${cat} development${built === 1 ? '' : 's'} in the terminal.`
        return next
            ? `${builtText} Next milestone at ${next.count}: +${next.reputation} Reputation`
            : undefined
    }

    // The toolbar's "Next milestone" chip while a category is picked (none for All or Upgrades, which have no milestones).
    // Same counting and same "already paid" rule as the pill's hover text above
    const milestoneChip = (() => {
        const tiers = DEVELOPMENT_MILESTONES[activeCategory]
        if (!tiers) return null
        const built = builtCount(activeCategory, purchasedDevelopments, purchasedUpgrades)
        const paid = Number(readClaimedMilestones()[activeCategory]) || 0
        const next = tiers.find(t => t.count > Math.max(built, paid))
        const list = tiers.map(t => ({ text: `${t.count} ${activeCategory}: +${t.reputation} Reputation`, done: paid >= t.count }))
        return next
            ? <MilestoneChip icon={CATEGORY_ICONS[activeCategory]} label={`${next.count} ${activeCategory}`} have={built} target={next.count} reputation={next.reputation} tiers={list} />
            : <MilestoneChip icon={CATEGORY_ICONS[activeCategory]} doneLabel={`All ${activeCategory} milestones reached`} tiers={list} />
    })()

    const underConstruction = allItems.filter(item =>
        developmentsUnderConstruction.some(d => d.name === item.name)
    )
    const purchased = allItems.filter(item =>
        purchasedDevelopments.some(p => p.name === item.name) ||
        purchasedUpgrades.some(p => p.name === item.name)
    )
    const available = allItems.filter(item =>
        (unlockedDevelopments.includes(item) || (unlockedUpgrades || []).includes(item)) &&
        !purchasedDevelopments.some(p => p.name === item.name) &&
        !purchasedUpgrades.some(p => p.name === item.name) &&
        !developmentsUnderConstruction.some(d => d.name === item.name)
    )

        // incomeOf: the number each card shows, so the Revenue sort matches what is on screen
    const filterAndSort = (items, incomeOf = d => d.revenue || 0) => {
        let result = [...items]
        if (activeCategory === 'Upgrades') result = result.filter(d => !d.revenue)
        else if (activeCategory !== 'All') result = result.filter(d => d.category === activeCategory)
        // A renamed development is found by either of its names
        if (search.trim()) result = result.filter(d => matchesSearch(nameOf(d), search) || matchesDevelopment(d.name, search))
        // Ties (every upgrade earns nothing, say) are A–Z rather than in whatever order the lists happen to hold them
        if (sortBy === 'revenue-high') result.sort((a, b) => incomeOf(b) - incomeOf(a) || nameOf(a).localeCompare(nameOf(b)))
        else if (sortBy === 'revenue-low') result.sort((a, b) => incomeOf(a) - incomeOf(b) || nameOf(a).localeCompare(nameOf(b)))
        else if (sortBy === 'category') result.sort((a, b) => a.category.localeCompare(b.category) || nameOf(a).localeCompare(nameOf(b)))
        else if (sortBy === 'upgrades-first') result.sort((a, b) => (a.revenue ? 1 : 0) - (b.revenue ? 1 : 0) || nameOf(a).localeCompare(nameOf(b)))
        else result.sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
        return result
    }

    const sortedPurchased = filterAndSort([...purchased, ...underConstruction], d => economyManager.getEffectiveDevIncomeWithBoosts(d))
    const sortedAvailable = filterAndSort([...available])
    // New since the player last looked (utils/newUnlocks.js): a NEW tag, and first in the grid for this visit (see Cities)
    const seenUnlocks = useSeenUnlocks()
    const [newWhenOpened] = useState(() => new Set(available.filter(d => isNewUnlock(seenUnlocks, devKey(d.name))).map(d => d.name)))
    const shownAvailable = newWhenOpened.size === 0 ? sortedAvailable
        : [...sortedAvailable.filter(d => newWhenOpened.has(d.name)), ...sortedAvailable.filter(d => !newWhenOpened.has(d.name))]

    // What a cost looks like right now - cash for almost everything, Reputation only for Early Retirement (the
    // one upgrade bought with it instead). Used to plan both "Develop all" buttons; see utils/bulkBuy.js.
    const costOfDevelopment = (item, state) => item.effectType === 'earlyRetirement'
        ? { cash: 0, rep: item.effectValue }
        : { cash: economyManager.isBuildDiscountExempt(item) ? Math.floor(item.cost) : Math.floor(item.cost * (1 - state.discount) + 1e-6) }
    // Every item in a batch is priced at today's discount. Bank (-% development cost) bought in the same batch doesn't
    // count yet: it only joins purchasedUpgrades once its own construction finishes, so the items after it are still
    // charged full price. Planning them at the lower price used to show a total smaller than what was taken, and
    // could leave some of the "affordable" items silently unbought once the real prices ran the money out.
    const developmentStartState = { cash: progressionManager.balance, rep: reputation, discount: economyManager.getUpgradeSum('developmentDiscount') }
    // "available" regardless of the search box or category filter - those only narrow what's shown.
    const developAllPlan = planBulkBuy(available, costOfDevelopment, developmentStartState)
    const developAllExcludingUpgradesPlan = planBulkBuy(available.filter(item => item.revenue), costOfDevelopment, developmentStartState)

    // One item's cost, written out for the hover preview below - cash, Reputation, or (Early Retirement
    // alongside a Bank-style cash cost, in theory) both.
    const costLineFor = (item) => {
        const cost = costOfDevelopment(item, developmentStartState)
        const parts = []
        if (cost.cash) parts.push(`${fmtCash(cost.cash)}`)
        if (cost.rep) parts.push(`${cost.rep.toLocaleString('en-GB', { maximumFractionDigits: 0 })} Rep`)
        return parts.join(' + ') || '0'
    }
    // Both buttons act on "available" (every category, ignoring the search box too - see the comment above), so
    // whenever a category or search filter is actually narrowing the visible list, the hover preview says so up
    // front - otherwise the list of what's about to be bought looks like it's scoped to what's on screen.
    const bulkBuyFilterNote = (activeCategory !== 'All' || search.trim() !== '')
        ? ['(every category, ignoring the current filter)']
        : []
    // What each "Develop all" button's hover preview lists: which developments it would actually buy, cheapest
    // first (planBulkBuy's own order), the same idea as Cities' "Connect all affordable" preview - the button
    // itself only ever shows the total.
    const developAllLines = developAllPlan.toBuy.length > 0
        ? [
            `${developAllPlan.toBuy.length} ${developAllPlan.toBuy.length === 1 ? 'development' : 'developments'}`,
            ...bulkBuyFilterNote,
            ...developAllPlan.toBuy.map(item => `${nameOf(item)} — ${costLineFor(item)}`),
            `Total: ${fmtCash(developAllPlan.totalCash)}${developAllPlan.totalRep > 0 ? ` + ${developAllPlan.totalRep.toLocaleString('en-GB', { maximumFractionDigits: 0 })} Rep` : ''}`,
        ]
        : []
    const developAllExcludingUpgradesLines = developAllExcludingUpgradesPlan.toBuy.length > 0
        ? [
            `${developAllExcludingUpgradesPlan.toBuy.length} ${developAllExcludingUpgradesPlan.toBuy.length === 1 ? 'development' : 'developments'}`,
            ...bulkBuyFilterNote,
            ...developAllExcludingUpgradesPlan.toBuy.map(item => `${nameOf(item)} — ${costLineFor(item)}`),
            `Total: ${fmtCash(developAllExcludingUpgradesPlan.totalCash)}`,
        ]
        : []

    const buyPlannedItem = (item) => {
        if (item.effectType === 'earlyRetirement') return progressionManager.buyEarlyRetirement(item)
        const cost = economyManager.calculateBuildCost(item)
        if (progressionManager.balance < cost) return false
        constructionManager.startDevelopmentConstruction(item, cost)
        return true
    }
    const developAll = (restrictToRevenue) => {
        // Re-plan against the real balance/reputation at the moment of the click (bug #122), then build each
        // one - buyPlannedItem re-checks affordability itself, so nothing is lost even if something else spent
        // cash in between.
        const pool = restrictToRevenue ? available.filter(item => item.revenue) : available
        const plan = planBulkBuy(pool, costOfDevelopment, { cash: progressionManager.balance, rep: progressionManager.reputation, discount: economyManager.getUpgradeSum('developmentDiscount') })
        let boughtAny = false
        plan.toBuy.forEach(item => { if (buyPlannedItem(item)) boughtAny = true })
        // Nothing affordable: only the cannot-afford sound, not a click as well
        if (boughtAny) { playClickSound2(); playConstructionSound(); onSave() } else playNotEnoughFundsSound()
    }

    // What the category picked earns, like its "x / y developed" beside it and the Cities page's total: the search doesn't
    // narrow it (searching for one development used to leave "3 / 405 developed" beside 0/hr). Ones still being built
    // aren't earning yet, so they don't count.
    const totalRevenue = economyManager.withFoundersHall(purchased
        .filter(d => d.revenue && inScope(d, activeCategory))
        .reduce((sum, d) => sum + economyManager.getEffectiveDevIncomeWithBoosts(d), 0))

    const getUpgradeInfo = (dev) => progressionManager.getDevelopmentUpgradeCostInfo(dev, 1.0 - economyManager.getUpgradeSum('developmentUpgradeDiscount'))
    const getLevel = (dev) => progressionManager.getDevelopmentUpgradeLevel(dev)
    const closeModal = () => { setSelectedDevelopment(null); setShowUpgradeModal(false); setShowRenameModal(false); setConfirmRemove(false) }

    // Escape peels back whatever is open on this page one layer at a time (full-size picture, then a dialog opened from the
    // card, then the card), and only then does the page-level Escape (back to Home) get a turn. Registered lowest layer
    // first on purpose: the later a hook is registered, the higher it ranks.
    useEscapeToClose(() => { playClickSound2(); closeModal() }, !!selectedDevelopment)
    useEscapeToClose(() => { playClickSound2(); setConfirmRemove(false) }, confirmRemove)
    useEscapeToClose(() => { playClickSound2(); setShowUpgradeModal(false) }, showUpgradeModal)
    useEscapeToClose(() => { playClickSound2(); setShowRenameModal(false) }, showRenameModal)
    useEscapeToClose(() => { playClickSound2(); setShowNoFunds(false) }, showNoFunds)
    useEscapeToClose(() => { playClickSound2(); setEnlargedImage(null) }, !!enlargedImage)
    const openRename = (dev) => { setRenameText(nameOf(dev)); setShowRenameModal(true) }

    // Build straight from a card's Build button, as the development's own popup does (the real balance: bug #170)
    const buildNow = (development) => {
        if (buildGuard.tooSoon()) return
        const cost = economyManager.calculateBuildCost(development)
        if (progressionManager.balance >= cost) constructionManager.startDevelopmentConstruction(development, cost)
        if (!progressionManager.developmentsUnderConstruction.includes(development)) { playNotEnoughFundsSound(); setShowNoFunds({ cost, balance: progressionManager.balance, name: development.name, label: nameOf(development) }); return }
        playClickSound2(); playConstructionSound(); onSave()
        buildGuard.shown()
    }

    // One card in the grid, as on Cities: the photo (category or UPGRADE badge, level), the name, then what it earns -
    // or, for one still to build, its cost and a Build button. Hovering an upgrade shows what it does (upgradeTip).
    const renderDevCard = (development, isAvailable = false) => {
        const isUnderConstruction = underConstruction.some(d => d.name === development.name)
        const isUpgrade = !development.revenue
        const level = isAvailable || isUpgrade ? 0 : getLevel(development)
        // A gold frame marks a development fully upgraded (level 10, the cap - see MAX_DEV_LEVEL in ProgressionManager.js)
        const isMaxed = !isUnderConstruction && level === 10
        const isRetirement = development.effectType === 'earlyRetirement'
        // Build or Launch, as on the development's own popup (an upgrade like Anniversary Sales is launched, not built)
        const launches = developmentVerb(development.name) === 'Launch'
        const cost = isAvailable && !isRetirement ? economyManager.calculateBuildCost(development) : 0
        const canAfford = isRetirement ? reputation >= development.effectValue : progressionManager.balance >= cost
        return (
            <button className={`cg-card${isAvailable ? ' cg-card-avail' : ''}${isMaxed ? ' cg-card-maxed' : ''}`} key={development.name}
                onClick={() => { playClickSound2(); setUpgradeTip(null); buildGuard.shown(); setSelectedDevelopment(development) }}
                onMouseEnter={(e) => { playHoverSound(); showUpgradeTip(e, development) }}
                onMouseLeave={() => setUpgradeTip(null)}>
                <div className="cg-photo">
                    <img src={developmentThumbnails[development.name] || developmentImages[development.name]} alt="" loading="lazy" />
                    <span className={`cg-tier${isUpgrade ? ' cg-tier-upgrade' : ''}`}>{isUpgrade ? 'UPGRADE' : development.category.toUpperCase()}</span>
                    {/* Out of 10, as a city's line level is on its card (MAX once it's all the way) */}
                    {level > 0 && !isUnderConstruction && <span className="cg-lvl">{level >= MAX_DEV_LEVEL ? 'LVL MAX' : `LVL ${level}/${MAX_DEV_LEVEL}`}</span>}
                    {isAvailable && isNewUnlock(seenUnlocks, devKey(development.name)) && <NewTag seenKey={devKey(development.name)} />}
                    {isUnderConstruction && (
                        <div className="cg-building">
                            <b>{launches ? 'LAUNCHING' : 'BUILDING'}</b>
                            <span>{formatTime(constructionManager.timeManager.getTimeRemaining(development.finishTime))}</span>
                        </div>
                    )}
                </div>
                <div className="cg-body">
                    <div className="cg-name" onMouseEnter={e => { if (isRenamed(development)) tip.enter(e, `name-${development.name}`) }} onMouseLeave={tip.leave}>
                        <span>{nameOf(development)}</span>
                        {tip.show(`name-${development.name}`, `${nameOf(development)} (${development.name})`)}
                    </div>
                    {isAvailable ? (
                        <>
                        <div className="cg-line">
                            {isRetirement
                                ? <span className={`cg-cash${canAfford ? '' : ' cg-cash-short'}`}><img src={reputationIcon} alt="rep" />{development.effectValue}</span>
                                : <span className={`cg-cash${canAfford ? '' : ' cg-cash-short'}`}><img src={cashIcon} alt="£" />{fmtCash(cost)}</span>}
                            {/* Mouse shortcut to the popup's Build (Early Retirement, bought with Reputation, opens its popup instead) */}
                            <span className="cg-connect" aria-hidden="true" onClick={e => { e.stopPropagation(); if (isRetirement) { playClickSound2(); setUpgradeTip(null); setSelectedDevelopment(development) } else buildNow(development) }}>
                                {isRetirement ? 'Buy' : developmentVerb(development.name)}
                            </span>
                        </div>
                        {/* What it earns once built, under the cost as on the Cities page (it was a badge over the photo) */}
                        {!isUpgrade && development.revenue > 0 && (
                            <div className="cg-line cg-would-earn">
                                <AbbreviatedNumber value={perHour(development.revenue)} prefix="+" suffix="/hr" />
                            </div>
                        )}
                        </>
                    ) : isUnderConstruction ? (
                        <div className="cg-line cg-muted">{launches ? 'Launching soon' : 'Opening soon'}</div>
                    ) : isUpgrade ? (
                        <div className="cg-line cg-upgrade-hint">Hover to view upgrade</div>
                    ) : (
                        <div className="cg-line">
                            <span className="cg-cash"><AbbreviatedNumber value={perHour(economyManager.withFoundersHall(economyManager.getEffectiveDevIncomeWithBoosts(development)))} icon={cashIcon} iconAlt="£" iconSize={13} suffix="/hr" /></span>
                        </div>
                    )}
                </div>
            </button>
        )
    }

    // The page runs right down to the ticker (+122: it used to stop 55px short, leaving a blank band that cut a row off mid-word)
    return (
        <div className="background" style={{ height: `calc(100vh - ${topOffset + 122}px)` }}>
            {showIntro && (
                <PageIntroModal title="Developments" onClose={closeIntro} points={[
                    { icon: constructionIcon, text: <>Develop your terminal for <strong>extra income</strong> or <strong>handy boosts</strong>.</> },
                    { icon: crowdIcon, text: <>They earn more <strong>when the terminal is busy</strong> (around departures and arrivals).</> },
                    { icon: growthIcon, text: <>Upgrade income developments to <strong>earn even more</strong>.</> },
                ]} />
            )}
            {/* One toolbar, as on Cities: search, categories, sort - and, on the right, the totals and how busy the terminal is */}
            {(() => {
                const busy = economyManager.getDevelopmentBusyStatus()
                const busyPct = economyManager.getDevelopmentBusyPercent()
                return (
                    <div className="cg-toolbar">
                        <input className="dev-search" type="text" placeholder="Search developments..." value={search} onChange={e => setSearch(e.target.value)}
                            // Escape with something typed clears it, as every other search in the game does
                            onKeyDown={e => { if (e.key === 'Escape' && search) { e.preventDefault(); e.stopPropagation(); setSearch('') } }} />
                        <div className="cg-chips">
                            {CATEGORIES.map(cat => (
                                <button key={cat} className={`cg-chip${activeCategory === cat ? ' cg-chip-on cg-chip-dark' : ''}`}
                                    onClick={() => { playClickSound2(); setActiveCategory(cat) }}
                                    onMouseEnter={(e) => { playHoverSound(); setCategoryTip({ anchor: e.currentTarget, cat }) }}
                                    onMouseLeave={() => setCategoryTip(null)}>
                                    {cat}
                                </button>
                            ))}
                        </div>
                        <select className="sort-select" aria-label="Sort developments" value={sortBy} onMouseEnter={() => playHoverSound()} onChange={e => { playClickSound2(); setSortBy(e.target.value) }}>
                            <option value="alphabetical">A–Z</option>
                            <option value="revenue-high">Highest income</option>
                            <option value="revenue-low">Lowest income</option>
                            <option value="category">Category</option>
                            <option value="upgrades-first">Upgrades first</option>
                        </select>
                        <div className="cg-summary">
                            <span><b>{categoryCompleted(activeCategory)}</b> / {categoryTotal(activeCategory)} developed</span>
                            {purchased.length > 0 && (
                                <span className="cg-summary-help"
                                    onMouseEnter={(e) => setShowBusyTooltip({ anchor: e.currentTarget, text: `Footfall: how busy the terminal is right now. Every development's income scales with this. ${busy.explanation}` })}
                                    onMouseLeave={() => setShowBusyTooltip(null)}>
                                    <img className="cg-summary-icon" src={crowdIcon} alt="Footfall:" /><b style={{ color: busy.color }}>{busy.label} {busyPct}%</b>
                                </span>
                            )}
                            <span className="cg-summary-income" onMouseEnter={e => setShowIncomeTip(e.currentTarget)} onMouseLeave={() => setShowIncomeTip(null)}>
                                <AbbreviatedNumber value={perHour(totalRevenue)} icon={cashIcon} iconAlt="£" iconSize={14} suffix="/hr" />
                                <BoostTooltip anchor={showIncomeTip} text lines={[
                                    `Reputation bonus: ${economyManager.formatReputationIncomeBonus()} (every 2 Reputation you hold is +1% to development and city income)`,
                                    ...(PrestigeManager.owns('generationalWisdom') ? [`Generational Wisdom bonus: +${formatCompact(Math.round((economyManager.getGenerationalWisdomMultiplier() - 1) * 100), 1e9)}% (every unspent Prestige Point is +5%, on top of every other boost)`] : []),
                                    ...(economyManager.hasUpgradeByName("Founders' Hall") ? [`Founders' Hall bonus: +${+((economyManager.getFoundersHallMultiplier() - 1) * 100).toFixed(1)}% (+${PrestigeManager.owns('foundersHallExpansion') ? 10 : 5}% for each day your terminal has been open)`] : []),
                                ]} />
                            </span>
                        </div>
                        {/* Its own line under the rest, on the right under the totals, so picking a category never squeezes the
                            toolbar onto two uneven lines */}
                        {milestoneChip && <div className="cg-milestone-row">{milestoneChip}</div>}
                        {categoryTip && categoryTip.anchor.isConnected && milestoneHint(categoryTip.cat) && <BoostTooltip anchor={categoryTip.anchor} lines={[milestoneHint(categoryTip.cat)]} text />}
                    </div>
                )
            })()}

            <div className="dev-content" ref={contentRef}>
                {showBusyTooltip && <BoostTooltip anchor={showBusyTooltip.anchor} lines={[showBusyTooltip.text]} text />}

                {enlargedImage && (
                    <div className="modal-overlay" style={{ zIndex: 200 }} onClick={() => setEnlargedImage(null)}>
                        <img src={enlargedImage} alt="enlarged" onError={fallbackTo(thumbnailOf(enlargedImage, developmentImages, developmentThumbnails))} style={{ maxWidth: '90vw', maxHeight: '90vh', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '12px', border: '3px solid black' }} />
                    </div>
                )}

                {/* Upgrade modal: one more level (components/LevelUpModal.jsx, shared with a city's line upgrade) */}
                {showUpgradeModal && selectedDevelopment && (() => {
                    const info = getUpgradeInfo(selectedDevelopment)
                    if (!info) return null
                    const discount = economyManager.getUpgradeSum('developmentUpgradeDiscount')
                    return (
                        <LevelUpModal
                            tag="Upgrade development"
                            title={nameOf(selectedDevelopment)}
                            info={info}
                            cashDiscountPct={Math.round(discount * 100)}
                            repDiscount={PrestigeManager.owns('goodStanding')}
                            balance={progressionManager.balance}
                            reputation={progressionManager.reputation}
                            onClose={() => setShowUpgradeModal(false)}
                            onUpgrade={() => {
                                // The real balance, not the on-screen one, which can be up to a second old (bug #170)
                                const canAfford = progressionManager.balance >= info.cashCost && progressionManager.reputation >= info.repCost
                                if (!canAfford || !onUpgrade(selectedDevelopment, 1.0 - economyManager.getUpgradeSum('developmentUpgradeDiscount'))) { refuseForReputation(progressionManager.reputation < info.repCost); return }
                                info.nextLevel === 10 ? playBigMomentSound() : playFarewellAcceptSound()
                                setShowUpgradeModal(false)
                            }}
                        />
                    )
                })()}

                {/* Rename modal: Reset only puts the original name back in the box; Confirm is what costs Reputation */}
                {showRenameModal && selectedDevelopment && (() => {
                    const dev = selectedDevelopment
                    const clean = resolveDevelopmentName(dev, renameText)
                    const isOriginal = clean === dev.name
                    const unchanged = clean === nameOf(dev)
                    // The real Reputation, not the on-screen figure, which can be a second old (bug #170)
                    const tooPoor = progressionManager.reputation < getRenameRepCost()
                    const canConfirm = clean !== '' && !unchanged && !tooPoor
                    const confirm = () => {
                        // Nothing to confirm (an empty box, or the name it already has): no sound at all, like Reset with
                        // nothing to reset. The cannot-afford sound is kept for not having the Reputation.
                        if (clean === '' || unchanged) return
                        if (!canConfirm || !progressionManager.renameDevelopment(dev, clean)) { refuseForReputation(tooPoor); return }
                        playFarewellAcceptSound()
                        onSave()
                        onRename?.(dev)
                        closeModal()
                    }
                    return (
                        <div className="modal-overlay" onClick={() => { setShowRenameModal(false) }}>
                            <div className="pk-panel rename-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Rename ${dev.name}`}>
                                <p className="pk-tag">Rename</p>
                                <h2 className="pk-title">{dev.name}</h2>
                                <p className="pk-sub">
                                    {isOriginal
                                        ? <>Confirm to give it back its original name.</>
                                        : <>Give it a name of your own. It will show as <em>{clean || '…'}</em>, with <em>{dev.name}</em> beneath it.</>}
                                </p>
                                <div className="rename-field">
                                    <input data-typing-sound
                                        className="rename-input"
                                        type="text"
                                        value={renameText}
                                        maxLength={DEV_NAME_MAX_LENGTH}
                                        autoFocus
                                        spellCheck={false}
                                        aria-label="New name"
                                        onChange={e => setRenameText(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') confirm(); else if (e.key === 'Escape') setShowRenameModal(false) }}
                                    />
                                    <div className="rename-field-foot">
                                        {/* Reset only puts the original name back in the box */}
                                        <button className="rename-reset" aria-disabled={renameText === dev.name} onMouseEnter={() => { if (renameText !== dev.name) playHoverSound() }} onClick={() => { if (renameText === dev.name) return; playClickSound2(); setRenameText(dev.name) }}>Reset to original</button>
                                        <span className="rename-counter">{isOriginal ? 'Original name' : `${renameText.length}/${DEV_NAME_MAX_LENGTH}`}</span>
                                    </div>
                                </div>
                                <div className="pk-actions">
                                    <button className="pk-btn connectcity-btn" aria-disabled={!canConfirm} onMouseEnter={() => { if (canConfirm) playHoverSound() }} onClick={confirm}>
                                        Rename (<img src={reputationIcon} alt="rep" />{getRenameRepCost()}
                                        {/* Legal Loopholes' half-price rename - already baked into getRenameRepCost() above, but flagged
                                            the same way other discounts are, so it isn't invisible once owned */}
                                        {PrestigeManager.owns('legalLoopholes') && <span className="devbuild-discount">&nbsp;(-50%)</span>})
                                    </button>
                                    {tooPoor && <p className="connectcity-short">Need <img src={reputationIcon} alt="rep" />{Math.ceil(getRenameRepCost() - progressionManager.reputation)}<span>&nbsp;more</span></p>}
                                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowRenameModal(false) }}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )
                })()}

                {/* Main development modal */}
                {/* "Build Luxury Hotel?" / "Launch Anniversary Sales?" - in the shared popup style (PopupKit.css), like the Connect popup */}
                {selectedDevelopment && !showUpgradeModal && !showRenameModal && available.some(d => d.name === selectedDevelopment.name)
                    && !underConstruction.some(d => d.name === selectedDevelopment.name) && (() => {
                    const dev = selectedDevelopment
                    const isRetirement = dev.effectType === 'earlyRetirement'
                    const verb = isRetirement ? 'Purchase' : developmentVerb(dev.name)
                    const cost = isRetirement ? dev.effectValue : economyManager.calculateBuildCost(dev)
                    const have = isRetirement ? reputation : progressionManager.balance
                    const canAfford = have >= cost
                    const short = Math.max(0, Math.ceil(cost - have))
                    const costIcon = isRetirement ? reputationIcon : cashIcon
                    const discount = isRetirement || economyManager.isBuildDiscountExempt(dev) ? 0 : economyManager.getUpgradeSum('developmentDiscount')
                    const sourceCity = purchasedCities.find(city => city.rewards.some(r => r.name === dev.name))
                    const photo = developmentImages[dev.name] || developmentThumbnails[dev.name]
                    const build = () => {
                        if (buildGuard.tooSoon()) return
                        if (isRetirement) {
                            // Bought with Reputation, not cash, and not built: it is owned straight away
                            if (!progressionManager.buyEarlyRetirement(dev)) { refuseForReputation(progressionManager.reputation < dev.effectValue); return }
                            playClickSound2(); playFarewellAcceptSound(); onSave(); closeModal(); return
                        }
                        const c = economyManager.calculateBuildCost(dev)
                        // The real balance, and only report a build that really started (bug #170)
                        if (progressionManager.balance >= c) constructionManager.startDevelopmentConstruction(dev, c)
                        // Can't afford it: only the cannot-afford sound, not a click as well
                        if (!progressionManager.developmentsUnderConstruction.includes(dev)) { playNotEnoughFundsSound(); setShowNoFunds({ cost: c, balance: progressionManager.balance, name: dev.name, label: nameOf(dev) }); setSelectedDevelopment(null) }
                        // The popup closes, so the rest of a double-click lands on the grid: not on another card's Build
                        else { playClickSound2(); playConstructionSound(); onSave(); buildGuard.shown(); closeModal() }
                    }
                    return (
                        <div className="modal-overlay" onClick={closeModal}>
                            <div className="pk-panel devbuild-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label={`${verb} ${dev.name}`}>
                                <p className="pk-tag">{isRetirement ? 'PURCHASE' : dev.revenue ? `${verb.toUpperCase()} DEVELOPMENT` : `${verb.toUpperCase()} UPGRADE`}</p>
                                <h2 className="pk-title">{dev.name}</h2>
                                <p className="pk-sub">{dev.revenue ? dev.category : `${dev.category} upgrade`}{sourceCity ? <> · Unlocked with <strong>{sourceCity.name}</strong></> : isSecretDevelopment(dev.name) ? <> · <strong>Secret</strong></> : null}</p>
                                <img className="devbuild-image" src={photo} alt={dev.name}
                                    onError={fallbackTo(developmentThumbnails[dev.name])}
                                    onClick={(e) => { e.stopPropagation(); setEnlargedImage(photo) }} />
                                {dev.revenue ? (
                                    <div className="pk-pills">
                                        {/* Its most: it earns 10-100% of this, with how busy the terminal is (the footfall above) */}
                                        <span className="pk-pill"><img src={cashIcon} alt="£" /><AbbreviatedNumber value={perHour(dev.revenue)} prefix="up to +" suffix="/hr" /></span>
                                    </div>
                                ) : EFFECT_DESCRIPTIONS[dev.effectType] ? (
                                    <div className="devbuild-effect">
                                        {EFFECT_DESCRIPTIONS[dev.effectType](dev.effectValue, dev)}
                                        {stackingNote(dev.effectType) && <span className="devbuild-note">{stackingNote(dev.effectType)}</span>}
                                    </div>
                                ) : null}
                                <div className="pk-actions">
                                    <button className="pk-btn connectcity-btn" aria-disabled={!canAfford} onMouseEnter={() => { if (canAfford) playHoverSound() }} onClick={build}>
                                        {verb} (<img src={costIcon} alt={isRetirement ? 'rep' : '£'} />{isRetirement ? cost : fmtCash(cost)}
                                        {discount > 0 && <span className="devbuild-discount">&nbsp;-{Math.round(discount * 100)}%</span>})
                                    </button>
                                    {!canAfford && (
                                        <p className="connectcity-short">Need <img src={costIcon} alt="" />{isRetirement ? short : fmtCash(short)}<span>&nbsp;more</span></p>
                                    )}
                                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                </div>
                            </div>
                        </div>
                    )
                })()}
                {/* A development still being built - the same popup as a city being connected (components/UnderConstructionModal.jsx) */}
                {selectedDevelopment && !showUpgradeModal && !showRenameModal && underConstruction.some(d => d.name === selectedDevelopment.name) && (
                    <UnderConstructionModal
                        tag={developmentVerb(selectedDevelopment.name) === 'Launch' ? 'Launching' : 'Building'}
                        name={nameOf(selectedDevelopment)}
                        image={developmentImages[selectedDevelopment.name] || developmentThumbnails[selectedDevelopment.name]}
                        fallback={developmentThumbnails[selectedDevelopment.name]}
                        remaining={formatTime(constructionManager.timeManager.getTimeRemaining(selectedDevelopment.finishTime))}
                        skipCost={constructionManager.calculateSkipCost(selectedDevelopment)}
                        skipLabel={`${developmentVerb(selectedDevelopment.name)} instantly`}
                        reputation={progressionManager.reputation}
                        onEnlarge={setEnlargedImage}
                        onClose={closeModal}
                        onSkip={() => {
                            // The real Reputation, not the figure on screen, which can be a second old (bug #170)
                            if (!constructionManager.skipConstruction(selectedDevelopment)) { refuseForReputation(progressionManager.reputation < constructionManager.calculateSkipCost(selectedDevelopment)); return }
                            playClickSound2(); playFarewellAcceptSound(); onSave(); closeModal()
                        }}
                    />
                )}
                {selectedDevelopment && !showUpgradeModal && !showRenameModal
                    && !available.some(d => d.name === selectedDevelopment.name) && !underConstruction.some(d => d.name === selectedDevelopment.name) && (
                    <div className="modal-overlay" onClick={closeModal}>
                        <div className="pk-panel devbuild-panel devinfo-panel" onClick={(e) => e.stopPropagation()}>
                            <>
                                {(() => {
                                    // A developed development: the same frame as the Build popup (PopupKit.css), with what it
                                    // earns (or does) in a white box and Upgrade as the one filled button
                                    const dev = selectedDevelopment
                                    // The city that brought it, connected or not: one disconnected since is said to be
                                    const sourceCity = allCities.find(city => city.rewards.some(r => r.name === dev.name))
                                    const sourceGone = sourceCity && !purchasedCities.some(c => c.name === sourceCity.name)
                                    const date = formatDate(progressionManager.developmentBuiltDates[dev.name])
                                    const builtVerb = dev.effectType === 'earlyRetirement' ? 'Purchased' : developmentVerbPast(dev.name)
                                    const sub = [
                                        sourceCity && <>Unlocked with <strong>{sourceCity.name}</strong>{sourceGone && <> (no longer connected)</>}</>,
                                        !sourceCity && isSecretDevelopment(dev.name) && <>A <strong>secret</strong> development</>,
                                        date && <>{builtVerb} {date}</>,
                                    ].filter(Boolean)
                                    const image = developmentImages[dev.name] || developmentThumbnails[dev.name]
                                    return (
                                        <>
                                            <p className="pk-tag">{dev.category} {dev.revenue ? 'development' : 'upgrade'}</p>
                                            <h2 className="pk-title">{nameOf(dev)}</h2>
                                            {isRenamed(dev) && <p className="devinfo-original">Originally {dev.name}</p>}
                                            {sub.length > 0 && <p className="pk-sub">{sub.map((s, i) => <Fragment key={i}>{i > 0 && ' · '}{s}</Fragment>)}</p>}
                                            {/* Falls back to the (lower-res, but locally bundled) thumbnail for a development that
                                                hasn't made it to the Cloudinary host yet, instead of a broken image. */}
                                            <img className="devbuild-image" src={image} alt={dev.name}
                                                onError={fallbackTo(developmentThumbnails[dev.name])}
                                                onClick={(e) => { e.stopPropagation(); setEnlargedImage(image) }} />
                                        </>
                                    )
                                })()}
                                {selectedDevelopment.revenue ? (
                                    <div className="devinfo-stats">
                                        {(() => {
                                            const busy = economyManager.getDevelopmentBusyStatus()
                                            const busyPct = economyManager.getDevelopmentBusyPercent()
                                            const busyFloor = economyManager.getDevelopmentBusyFloor()
                                            // Delivery Drones raises the floor from 10% to 50% - the tooltip used to say "10% floor" even
                                            // when it's owned, which was actively wrong rather than just silent about it.
                                            const floorNote = PrestigeManager.owns('deliveryDrones') ? ' (Delivery Drones)' : ''
                                            return (
                                                <p
                                                    className="devinfo-status"
                                                    style={{ color: busy.color }}
                                                    onMouseEnter={(e) => setShowBusyTooltip({ anchor: e.currentTarget, text: `How busy the terminal is right now: never below ${busyFloor}%${floorNote}, plus 5% for each loop about to depart or just arrived, up to 100%. It scales every development's income. ${busy.explanation}` })}
                                                    onMouseLeave={() => setShowBusyTooltip(null)}
                                                >
                                                    {busy.label}: {busyPct}% footfall
                                                </p>
                                            )
                                        })()}
                                        {(() => {
                                            // Base revenue (the sticker rate), then boosted (every upgrade modifier, including this
                                            // development's own Level upgrade - the same way a city's own line upgrade is already rolled
                                            // into its "Boosted income" rather than held back for "live"), then what it's actually earning
                                            // right now - which on top of all that only adds how busy the terminal is this moment (busyPct,
                                            // shown above). That's why "live" can land below "boosted": a quiet terminal earns a fraction of
                                            // its full-capacity rate, not because anything is broken, but because the floor-to-100% footfall
                                            // curve always applies.
                                            const { lines: tooltipLines, totalBoost } = economyManager.getDevBoostBreakdown(selectedDevelopment)
                                            const totalBoostPct = Math.round(totalBoost * 100)
                                            const liveRevenue = economyManager.withFoundersHall(economyManager.getEffectiveDevIncomeWithBoosts(selectedDevelopment))
                                            const busyPct = economyManager.getDevelopmentBusyPercent()
                                            return (
                                                <>
                                                    <IncomeRow label="Base revenue" amount={selectedDevelopment.revenue} />
                                                    {totalBoostPct > 0 && (
                                                        <IncomeRow label="Boosted revenue" amount={selectedDevelopment.revenue * (1 + totalBoost)}>
                                                            <span
                                                                style={{ color: 'var(--ui-accent-on-light, var(--ui-accent, #f5a623))', fontSize: '0.78rem', fontWeight: 'bold', cursor: 'var(--cursor-help, help)', position: 'relative' }}
                                                                onMouseEnter={(e) => setShowBoostTooltip(e.currentTarget)}
                                                                onMouseLeave={() => setShowBoostTooltip(null)}
                                                            >
                                                                (+{totalBoostPct.toLocaleString('en-GB')}%)
                                                                <BoostTooltip anchor={showBoostTooltip} lines={tooltipLines} />
                                                            </span>
                                                        </IncomeRow>
                                                    )}
                                                    <IncomeRow label="Live revenue right now" amount={liveRevenue}>
                                                        <span
                                                            style={{ color: 'var(--good)', fontSize: '0.78rem', fontWeight: 'bold', cursor: 'var(--cursor-help, help)', position: 'relative' }}
                                                            onMouseEnter={(e) => setShowBusyTooltip({ anchor: e.currentTarget, text: `What this earns this moment: how busy the terminal is right now (${busyPct}% footfall) applied on top of the figures above.` })}
                                                            onMouseLeave={() => setShowBusyTooltip(null)}
                                                        >
                                                            ({busyPct}% busy)
                                                        </span>
                                                    </IncomeRow>
                                                </>
                                            )
                                        })()}
                                        <LevelRow label="Upgrade level" level={getLevel(selectedDevelopment)} />
                                    </div>
                                ) : (
                                    <div className="devbuild-effect">
                                        {(() => {
                                            const fn = EFFECT_DESCRIPTIONS[selectedDevelopment.effectType]
                                            return fn ? fn(selectedDevelopment.effectValue, selectedDevelopment, true) : 'Special effect'
                                        })()}
                                        {stackingNote(selectedDevelopment.effectType) && <span className="devbuild-note">{stackingNote(selectedDevelopment.effectType)}</span>}
                                    </div>
                                )}
                                {(() => {
                                    const canEdit = progressionManager.canRenameDevelopment(selectedDevelopment)
                                    if (canEdit && confirmRemove) {
                                        // The same two steps as disconnecting a city: ask, then a red Confirm
                                        const removal = economyManager.getDevelopmentRemoval(selectedDevelopment)
                                        const income = selectedDevelopment.revenue ? economyManager.withFoundersHall(economyManager.getEffectiveDevIncomeWithBoosts(selectedDevelopment)) : 0
                                        const level = getLevel(selectedDevelopment)
                                        const canAfford = removal.amicable || progressionManager.reputation >= removal.repCost
                                        // What removing it costs you, listed in plain terms rather than lumping a future rebuild cost in as if it were also "lost"
                                        const losses = []
                                        if (income > 0) losses.push(<><strong><AbbreviatedNumber value={perHour(income)} icon={cashIcon} iconAlt="cash" iconSize={13} suffix="/hr" /></strong> income</>)
                                        if (level > 0) losses.push(<>its upgrade level (<strong>LVL {level}</strong>)</>)
                                        if (isRenamed(selectedDevelopment)) losses.push(<>its name</>)
                                        // It only goes back to Ready to develop while the city that brought it is connected
                                        // (ProgressionManager.removeDevelopment): a development kept after its city was
                                        // disconnected is gone until that city is connected again
                                        const sourceCity = allCities.find(city => city.rewards.some(r => r.name === selectedDevelopment.name))
                                        const returns = !sourceCity || purchasedCities.some(c => c.name === sourceCity.name)
                                        const verbLower = developmentVerb(selectedDevelopment.name).toLowerCase()
                                        return (
                                            <div className="pk-actions">
                                                <div className="info-confirm">
                                                    <p className="info-confirm-title">Remove {nameOf(selectedDevelopment)}?</p>
                                                    <p className="info-confirm-text">
                                                        {returns ? 'It goes back to Ready to develop' : 'It leaves your terminal'}{losses.length > 0 && <>, losing {losses.map((piece, i) => (
                                                            <Fragment key={i}>
                                                                {i > 0 && (i === losses.length - 1 ? ' and ' : ', ')}
                                                                {piece}
                                                            </Fragment>
                                                        ))}</>}. {returns
                                                            ? <>You'll have to pay full price to {verbLower} it again.</>
                                                            : <>{sourceCity.name} isn't connected any more, so it won't be back in Ready to develop until it is.</>}
                                                    </p>
                                                </div>
                                                <button
                                                    className="pk-btn connectcity-btn info-danger-btn"
                                                    onMouseEnter={() => { if (canAfford) playHoverSound() }}
                                                    aria-disabled={!canAfford}
                                                    onClick={() => {
                                                        if (removeGuard.tooSoon()) return
                                                        // Worked out again from the real Reputation: the figure on screen can be a second old (bug #170)
                                                        const now = economyManager.getDevelopmentRemoval(selectedDevelopment)
                                                        if (!progressionManager.removeDevelopment(selectedDevelopment, now.repCost, now.refund)) { refuseForReputation(!now.amicable && progressionManager.reputation < now.repCost); return }
                                                        playClickSound2()
                                                        onSave()
                                                        onRemove?.(selectedDevelopment)
                                                        closeModal()
                                                    }}
                                                >
                                                    {removal.amicable
                                                        ? (removal.refund === 0 ? <>Remove (free)</> : <>Remove (refund <img src={cashIcon} alt="£" />{fmtCash(removal.refund)})</>)
                                                        : <>Remove (<img src={reputationIcon} alt="rep" />{removal.repCost})</>}
                                                </button>
                                                {!canAfford && <p className="connectcity-short">Not enough Reputation</p>}
                                                <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setConfirmRemove(false) }}>Cancel</button>
                                            </div>
                                        )
                                    }
                                    const level = getLevel(selectedDevelopment)
                                    return (
                                        <div className="pk-actions">
                                            {selectedDevelopment.revenue && level < 10 && (
                                                <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowUpgradeModal(true) }}>
                                                    Upgrade to Level {level + 1}
                                                </button>
                                            )}
                                            <div className="info-btn-row">
                                                {canEdit && (
                                                    <button className="pk-btn-secondary connectcity-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); openRename(selectedDevelopment) }}>
                                                        Rename (<img src={reputationIcon} alt="rep" />{getRenameRepCost()})
                                                        {PrestigeManager.owns('legalLoopholes') && <span className="rename-discount-tag info-discount">(-50%)</span>}
                                                    </button>
                                                )}
                                                <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeModal() }}>Close</button>
                                            </div>
                                            {canEdit && (
                                                <button className="info-remove-link" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); removeGuard.shown(); setConfirmRemove(true) }}>
                                                    Remove development
                                                </button>
                                            )}
                                        </div>
                                    )
                                })()}
                            </>
                        </div>
                    </div>
                )}

                {showNoFunds && (
                    <NotEnoughFundsModal cost={showNoFunds.cost} balance={showNoFunds.balance} action={showNoFunds.name ? `${developmentVerb(showNoFunds.name).toLowerCase()} ${showNoFunds.label || showNoFunds.name}` : 'build this development'} onClose={() => setShowNoFunds(false)} />
                )}

                {/* Developments waiting to be developed come first - they're what there is to do next */}
                {sortedAvailable.length > 0 && (
                    <section className="cg-ready">
                        <div className="cg-sechead">
                            <h2>Ready to develop <span className="cg-count">{sortedAvailable.length}</span></h2>
                            <button className="cg-bulk" aria-disabled={developAllPlan.toBuy.length === 0}
                                onMouseEnter={(e) => { if (developAllPlan.toBuy.length !== 0) playHoverSound(); setShowDevelopAllTip(e.currentTarget) }}
                                onMouseLeave={() => setShowDevelopAllTip(null)}
                                onClick={() => developAll(false)}>
                                Develop all affordable
                                {/* Totals shortened ("2.67 million"), as on Cities' Connect all affordable */}
                                {developAllPlan.toBuy.length > 0 && (
                                    <span className="bulk-buy-cost">
                                        (<img src={cashIcon} alt="£" /><AbbreviatedNumber value={developAllPlan.totalCash} exact={false} />
                                        {developAllPlan.totalRep > 0 && <>{'\u00a0+\u00a0'}<img src={reputationIcon} alt="rep" />{developAllPlan.totalRep.toLocaleString('en-GB', { maximumFractionDigits: 0 })}</>})
                                        {economyManager.getUpgradeSum('developmentDiscount') > 0 && <span className="cg-discount">(-{Math.round(economyManager.getUpgradeSum('developmentDiscount') * 100)}%)</span>}
                                    </span>
                                )}
                                {/* The button lifts 1px on hover (not while disabled): place the tooltip where it ends up, so it doesn't shift once the lift finishes */}
                                <BoostTooltip anchor={showDevelopAllTip} lines={developAllLines} liftTo={developAllPlan.toBuy.length > 0 ? 1 : 0} />
                            </button>
                            {/* Only when there's an upgrade ready to develop: without one it would be the same as the button beside it */}
                            {available.some(item => !item.revenue) && (
                            <button className="cg-bulk cg-bulk-secondary" aria-disabled={developAllExcludingUpgradesPlan.toBuy.length === 0}
                                onMouseEnter={(e) => { if (developAllExcludingUpgradesPlan.toBuy.length !== 0) playHoverSound(); setShowDevelopAllExclTip(e.currentTarget) }}
                                onMouseLeave={() => setShowDevelopAllExclTip(null)}
                                onClick={() => developAll(true)}>
                                Excluding upgrades
                                {developAllExcludingUpgradesPlan.toBuy.length > 0 && (
                                    <span className="bulk-buy-cost">(<img src={cashIcon} alt="£" /><AbbreviatedNumber value={developAllExcludingUpgradesPlan.totalCash} exact={false} />)</span>
                                )}
                                <BoostTooltip anchor={showDevelopAllExclTip} lines={developAllExcludingUpgradesLines} liftTo={developAllExcludingUpgradesPlan.toBuy.length > 0 ? 1 : 0} />
                            </button>
                            )}
                        </div>
                        <div className="cg-grid">{(showAllReady ? shownAvailable : shownAvailable.slice(0, gridColumns * 2)).map(d => renderDevCard(d, true))}</div>
                        {sortedAvailable.length > gridColumns * 2 && (
                            <button className="cg-more" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowAllReady(v => !v) }}>
                                {showAllReady ? 'Show less' : `Show all ${sortedAvailable.length}`}
                            </button>
                        )}
                    </section>
                )}

                {sortedPurchased.length > 0 && (
                    <section>
                        <div className="cg-sechead">
                            <h2>Developed <span className="cg-count">{sortedPurchased.filter(d => !underConstruction.includes(d)).length}</span></h2>
                        </div>
                        <div className="cg-grid">{sortedPurchased.map(d => renderDevCard(d))}</div>
                    </section>
                )}

                {/* A search or category that matches nothing left only a "0" under the header, with no word of why */}
                {sortedPurchased.length === 0 && sortedAvailable.length === 0 && (search.trim() || activeCategory !== 'All') && (
                    <p className="dev-no-results" style={{ textAlign: 'center', color: '#888', margin: '32px 16px' }}>
                        No developments match{search.trim() ? <> "{search.trim()}"</> : null}{activeCategory !== 'All' ? <> in {activeCategory}</> : null}.
                    </p>
                )}
                {upgradeTip && <BoostTooltip anchor={upgradeTip.anchor} lines={[upgradeTip.text]} text liftTo={4} />}
            </div>
        </div>
    )
}

export default DevelopmentPage