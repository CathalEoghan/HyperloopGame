import MaskIcon from './MaskIcon.jsx'
import playIcon from '../assets/misc/play.png'
import { matchesText } from '../utils/search.js'
import stopIcon from '../assets/misc/stop.png'
import openEyeIcon from '../assets/misc/open-eye.png'
import departureBoardImg from '../assets/misc/DepartureBoard.jpg'
import { Fragment, useState, useEffect } from 'react'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { createPortal } from 'react-dom'
import { SHOP_CATEGORIES, SHOP_ITEMS, SHOP_BUNDLES, TIERS, fullVarsFor, THEME_PICS, THEME_PICS_BOARD, getFeaturedThemes } from '../data/shopCatalog.js'
import { isOwned, isBundleOwned, isBundleEquipped, bundlePieces, bundlePrice, bundleUnownedTotal, bundleDiscount, BUNDLE_DISCOUNT, getEquippedItem, readableAccentVars } from '../utils/cosmetics.js'
import { playClickSound2, playHoverSound, playPreviewSound, playWorkPreviewSound, stopPreviewSound } from '../utils/sound.js'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { scrollBehavior } from '../utils/reduceMotion.js'
import reputationIcon from '../assets/misc/reputation.png'
import paletteIcon from '../assets/misc/palette.png'
import boardIcon from '../assets/misc/board.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import chatIcon from '../assets/misc/chat.png'
import musicIcon from '../assets/misc/music.png'
import clickIcon from '../assets/misc/click.png'
import giftIcon from '../assets/misc/gift.png'
import closeIcon from '../assets/misc/close.png'
import padlockIcon from '../assets/misc/padlock.png'
import checkIcon from '../assets/misc/check.png'
import './ShopModal.css'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { useScrollFade } from './useScrollFade.js'

// One icon per sidebar entry, shown in its own square to the left of the category name.
const NAV_ICONS = {
    generalTheme: paletteIcon,
    boardTheme: boardIcon,
    workSound: portfolioIcon,
    hyperLinkTheme: chatIcon,
    openingAudio: musicIcon,
    cursorTheme: clickIcon,
    bundles: giftIcon,
}

// The picture inside a cursor theme's CSS value (url("data:...") 4 2, pointer), to show it as an image
const cursorImage = (value) => String(value || '').match(/url\((["']?).*?\1\)/)?.[0] || 'none'

// The cursors a cursor theme's preview shows, with what each one is for: the main three on a card, all five enlarged
const PREVIEW_CURSORS = [['--cursor-default', 'Arrow'], ['--cursor-pointer', 'Clickable'], ['--cursor-grab', 'Drag']]
const PREVIEW_CURSORS_ALL = [...PREVIEW_CURSORS, ['--cursor-grabbing', 'Dragging'], ['--cursor-help', 'Explained']]

// A small mock of whatever the theme changes, drawn with the theme's own colours. The colours are set as CSS variables on
// the preview itself (every property filled in, see fullVarsFor), and the mock's CSS in ShopModal.css reads the same
// variables as the real game, so a new theme gets a correct preview with nothing extra to make. `full` is the enlarged
// preview, which has room for more (every one of a cursor theme's cursors, not just the main three).
function ThemePreview({ categoryId, item, full = false }) {
    const vars = fullVarsFor(categoryId, item)
    return (
        <div className={`shop-preview shop-preview-${categoryId}`} style={{ ...vars, ...readableAccentVars(vars) }} aria-hidden="true">
            {categoryId === 'boardTheme' && (
                <div className="pv-board">
                    <div className="pv-board-head"><span>DESTINATION</span><span>DEPARTS</span><span>STATUS</span></div>
                    <div className="pv-board-row"><span>LONDON</span><span>14:20</span><span>BOARDING</span></div>
                    <div className="pv-board-row"><span>TOKYO</span><span>14:35</span><span>ON TIME</span></div>
                    <div className="pv-board-row"><span>PARIS</span><span>14:50</span><span>DELAYED</span></div>
                </div>
            )}
            {categoryId === 'hyperLinkTheme' && (
                <div className="pv-hl">
                    <div className="pv-hl-head">Hyper-Link</div>
                    <div className="pv-hl-post"><b>Rin Brady</b><span>I didn't even recognise the cat café!</span></div>
                    <div className="pv-hl-post pv-hl-official"><b>Official</b><span>Passengers have been compensated.</span></div>
                </div>
            )}
            {categoryId === 'generalTheme' && (
                <div className="pv-gen">
                    <div className="pv-gen-top"><span className="pv-gen-name">Your Terminal</span><span className="pv-gen-work">Work</span></div>
                    <svg className="pv-gen-globe" viewBox="0 0 120 46">
                        <circle cx="60" cy="52" r="40" className="pv-gen-planet" />
                        <path d="M22 40 Q 48 -4 78 30" className="pv-gen-arc-dep" />
                        <path d="M46 44 Q 84 2 106 32" className="pv-gen-arc-arr" />
                    </svg>
                    <div className="pv-gen-ticker">Welcome to the terminal. Thank you for travelling…</div>
                    <div className="pv-gen-tabs"><span>Cities</span><span className="pv-gen-tab-on">Development</span><span>Progress</span></div>
                </div>
            )}
            {categoryId === 'cursorTheme' && (
                // The theme's own cursors drawn large, so they can be compared at a glance. Hovering the box still
                // turns the real pointer into this theme's hand, to try it.
                <div className="pv-cursor" style={{ cursor: 'var(--cursor-pointer)' }}>
                    {(full ? PREVIEW_CURSORS_ALL : PREVIEW_CURSORS).map(([cssVar, label]) => (
                        <div key={cssVar} className="pv-cursor-item">
                            <span style={{ backgroundImage: cursorImage(vars[cssVar]) }} />
                            {label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// Category names for a bundle's pieces, shown in the hover tooltip on each piece's icon (the icon is the same one
// that category has in the sidebar), together with that piece's own name.
const PIECE_LABELS = { generalTheme: 'General theme', boardTheme: 'Board theme', hyperLinkTheme: 'Hyper-Link theme', workSound: 'Work sound', openingAudio: 'Opening audio', cursorTheme: 'Cursor' }
// The small tag on a bundle's photo. Only shown when it says something: the Featured theme gets "Featured", a
// Supporter's Set bundle "Supporter", and Classic "Free". Every other bundle is an ordinary Reputation bundle, so
// a tag on each one ("Special") told the player nothing.
function bundleTag(bundle) {
    if (getFeaturedThemes().some(f => f.id === bundle.id)) return { kind: 'featured', label: 'Featured' }
    if (bundle.tier === 'premium') return { kind: 'premium', label: 'Supporter' }
    if (bundle.id === 'default') return { kind: 'free', label: 'Free' }
    return null
}

// Every piece of a themed bundle shares one id (the Fairy work sound, Fairy board, Fairy general theme... are all id
// 'fairy'), so any card's id is also the key into THEME_PICS and into that theme's General-theme accent colour. A card
// gets its border and hover glow (--card-glow-color, see .shop-item:hover) in that accent, and the theme's photo as a
// strip across its top (themePic). Classic stays gold whatever is equipped.
function cardStyle(id) {
    if (id === 'default') return { borderColor: '#f5a623' }
    const accent = SHOP_ITEMS.generalTheme.find(i => i.id === id)?.vars?.['--ui-accent']
    return accent ? { borderColor: accent, '--card-glow-color': accent } : {}
}

// A theme's photo, on its cards and its bundle's preview window: the one that theme puts behind the Terminal Board
// button, so Classic's is the board's own hyperloop photo
const themePic = (id) => (id === 'default' ? departureBoardImg : THEME_PICS[id])
const bundlePic = (bundle) => themePic(bundle.id)
// The bundle window's header is far wider than a Shop card, so it uses the full-size photo (the one behind the
// Terminal Board button) rather than the card thumbnail, which looked soft stretched across it.
const bundleHeroPic = (bundle) => (bundle.id === 'default' ? departureBoardImg : THEME_PICS_BOARD[bundle.id] || THEME_PICS[bundle.id])

// The bundle a piece belongs to (shown as a link on its card, in place of "Part of the X bundle." in its description)
const bundleFor = (categoryId, id) => (id === 'default' ? null : SHOP_BUNDLES.find(b => b.items[categoryId] === id) || null)
const withoutBundleNote = (text) => String(text || '').replace(/\s*Part of the [^.]* bundle\.\s*$/, '').trim()


const BUNDLES_TAB = { id: 'bundles', name: 'Bundles', blurb: 'One item from every category, under a single theme - buy the pieces you don’t have yet for 20% off their combined price.' }

// How many more Reputation points are needed to afford something, for the "Need N more" note next to a Buy
// button that's currently out of reach - null when it's already affordable, so callers can skip the note.
// Reputation with thousands separators, the way the header shows it (20,010 rather than 20010)
const rep = n => Math.floor(n || 0).toLocaleString('en-GB')

function shortfall(reputation, cost) {
    const need = Math.ceil(cost - reputation)
    return need > 0 ? need : null
}

// The Shop. It only shows things and reports clicks: App does the buying (it owns Reputation) and the equipping.
//   cosmetics: { owned, equipped } as read by utils/cosmetics.js
//   onBuy(category, item) -> true when it was bought (and equipped)
//   onEquip(category, item)
//   onBuyBundle(bundle) -> true when every not-yet-owned piece was bought (and all equipped)
//   onEquipBundle(bundle)
function ShopModal({ reputation, cosmetics, onBuy, onEquip, onBuyBundle, onEquipBundle, onPreview, onClose }) {
    const [sidebarFade] = useScrollFade()
    const [groupsFade] = useScrollFade()
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // The Shop always opens on Bundles: the whole themes, this month's featured one among them, come first
    const [categoryId, setCategoryId] = useState('bundles')
    const [shaking, setShaking] = useState(null)
    const [search, setSearch] = useState('')
    const [viewMode, setViewMode] = useState('shop') // 'shop' (everything), 'owned' (collection only) or 'unowned' (what's left to get)
    const [lightbox, setLightbox] = useState(null) // { categoryId, item } for the enlarged preview, { bundle } for a whole bundle's, or null
    // Which card's non-Work-sound Preview is currently audible (its shakeKey) - toggles that one button to a
    // Stop state, and is cleared automatically when the clip ends on its own, not just when Stop is clicked.
    const [previewingKey, setPreviewingKey] = useState(null)
    // Escape closes the enlarged preview first if one is open, and only then the Shop itself
    // A bundle's preview can be playing one of its sounds, which stops with it
    const closeLightbox = () => { if (lightbox?.bundle) { stopPreviewSound(); setPreviewingKey(null) } setLightbox(null) }
    useEscapeToClose(() => { if (lightbox) { closeLightbox() } else { playClickSound2(); onClose() } })
    // A card's bundle link: opens the Bundles tab with the search and Owned filter cleared, so that bundle is sure to be
    // there, then scrolls to its card and flashes it (see the effect below)
    const [focusBundleId, setFocusBundleId] = useState(null)
    const showBundle = (id) => { setSearch(''); setViewMode('shop'); changeCategory('bundles'); setFocusBundleId(id) }
    useEffect(() => {
        if (!focusBundleId || categoryId !== 'bundles') return
        document.querySelector(`[data-bundle-id="${focusBundleId}"]`)?.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
        const t = setTimeout(() => setFocusBundleId(null), 1600)
        return () => clearTimeout(t)
    }, [focusBundleId, categoryId])
    // Hover tooltip for a bundle piece chip - { text, left, top } in viewport coordinates, or null. Rendered
    // through a portal to document.body so it can't be clipped by the scrollable shop-content column it sits in
    // (that column's overflow-y:auto forces overflow-x to clip too, which cut off the tooltip for edge-column chips).
    const [chipTooltip, setChipTooltip] = useState(null)
    const showChipTooltip = (e, text) => {
        const r = e.currentTarget.getBoundingClientRect()
        setChipTooltip({ text, left: Math.min(Math.max(r.left + r.width / 2, 70), window.innerWidth - 70), top: r.top })
    }
    // Whatever Preview sound is playing shouldn't keep going once the Shop is gone, however it closed
    // (the Close button, clicking outside, or switching tabs away from Home).
    useEffect(() => () => stopPreviewSound(), [])
    // The Work sound card whose sample is playing right now, as { key, audio } so an older sample ending doesn't clear a
    // newer one (Work sound previews have no Stop state, see handlePreviewClick, so this only drives the card's look)
    const [workSounding, setWorkSounding] = useState(null)
    const workSoundingKey = workSounding?.key
    // Switching tabs mid-preview would otherwise leave a stale "Stop" button (or playing look) on whichever card in the
    // new tab happens to share that id, so a tab change always stops the clip and resets them too.
    const changeCategory = (id) => { stopPreviewSound(); setPreviewingKey(null); setWorkSounding(null); setScrolled(false); setCategoryId(id) }
    // How long each Opening audio is ("0:12"), read from the files' own details when that tab is opened
    const [durations, setDurations] = useState({})
    useEffect(() => {
        if (categoryId !== 'openingAudio') return
        const loaders = (SHOP_ITEMS.openingAudio || []).filter(item => item.src && durations[item.id] == null).map(item => {
            const audio = new Audio()
            audio.preload = 'metadata'
            const done = () => { if (Number.isFinite(audio.duration)) setDurations(d => ({ ...d, [item.id]: audio.duration })) }
            audio.addEventListener('loadedmetadata', done, { once: true })
            audio.src = item.src
            return () => { audio.removeEventListener('loadedmetadata', done); audio.src = '' }
        })
        return () => loaders.forEach(stop => stop())
    }, [categoryId]) // eslint-disable-line react-hooks/exhaustive-deps -- durations only skips files already read
    // Once the list is scrolled, a soft shadow under the search bar shows where the list now starts
    const [scrolled, setScrolled] = useState(false)
    const onGroupsScroll = (e) => setScrolled(e.currentTarget.scrollTop > 2)
    const isBundlesTab = categoryId === 'bundles'
    const category = isBundlesTab ? BUNDLES_TAB : SHOP_CATEGORIES.find(c => c.id === categoryId)
    const items = SHOP_ITEMS[categoryId] || []
    const equippedId = cosmetics.equipped[categoryId] && isOwned(cosmetics, categoryId, cosmetics.equipped[categoryId]) ? cosmetics.equipped[categoryId] : 'default'
    // The Featured group at the top of each category tab (this month's one or two: getFeaturedThemes in shopCatalog.js),
    // each with its own line - the same items aren't shown again below.
    const featuredThemes = isBundlesTab ? [] : getFeaturedThemes()

    // Search box + Shop/Owned toggle, shared by every tab. A name match is enough for search (the catalogue is
    // small - no need for anything fancier), and the Owned view just hides anything not already owned so this
    // doubles as a quick "what have I actually collected" view.
    const query = search.trim().toLowerCase()
    const matchesSearch = (name) => !query || matchesText(name, query)
    // Whether something owned (or not) shows in the current view
    const inView = (owned) => viewMode === 'shop' || (viewMode === 'owned') === owned
    const visibleItems = items.filter(item => matchesSearch(item.name) && inView(isOwned(cosmetics, categoryId, item.id)))
    const featuredShown = featuredThemes
        .map(theme => ({ theme, item: items.find(item => item.id === theme.id) }))
        .filter(({ item }) => item && matchesSearch(item.name) && inView(isOwned(cosmetics, categoryId, item.id)))
    const featuredVisible = featuredShown.length > 0
    const isFeaturedShown = item => featuredShown.some(f => f.item === item)
    // The tab's items by tier, leaving out the Featured one (it already has its own spot at the top)
    const tierGroups = TIERS
        .map(tier => ({ tier, tierItems: visibleItems.filter(item => (item.tier || 'standard') === tier.id && !isFeaturedShown(item)).sort((a, b) => a.name.localeCompare(b.name)) }))
        .filter(g => g.tierItems.length > 0)
    const visibleBundles = SHOP_BUNDLES.filter(b => matchesSearch(b.name) && inView(isBundleOwned(cosmetics, b)))
        // Classic (the one set everybody owns) stays on top; the rest go alphabetically
        .sort((a, b) => (b.id === 'default') - (a.id === 'default') || a.name.localeCompare(b.name))
    // This month's featured bundles (getFeaturedThemes), at the top of the Bundles tab in their own group
    const featuredBundles = visibleBundles.filter(b => getFeaturedThemes().some(f => f.id === b.id))
    // "Featured this December": the month says why these are here (each card carries its own reason, its tagline)
    const featuredHeading = `Featured this ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][new Date().getMonth()]}`

    // The small second line under each sidebar entry: what's currently equipped in that category, or how many
    // bundle sets are fully owned - so you can see your whole loadout at a glance without clicking through
    // every tab first.
    // Returns { line1, line2 } rather than one combined string - equipped-item names vary a lot in length
    // ("Classic" vs "Classic Hyper-Link"), so concatenating them with the owned-count onto one string and
    // letting it wrap naturally gave some sidebar rows 2 lines and others 3, depending on name length. Two
    // dedicated lines (name, then count) keep every non-Bundles row the same height regardless of name length.
    const navSubtitle = (id) => {
        if (id === 'bundles') {
            const ownedCount = SHOP_BUNDLES.filter(b => isBundleOwned(cosmetics, b)).length
            return { line1: null, line2: `${ownedCount}/${SHOP_BUNDLES.length} sets owned` }
        }
        // Bundles already shows an owned-count ("X/Y sets owned") so you can see collection progress at a
        // glance - every other category only showed what's equipped, with no sense of how many of that
        // category you've actually collected. Pairing the two gives every tab the same at-a-glance info.
        const categoryItems = SHOP_ITEMS[id] || []
        const ownedCount = categoryItems.filter(item => isOwned(cosmetics, id, item.id)).length
        const equippedName = getEquippedItem(id, cosmetics)?.name
        return { line1: equippedName || null, line2: `${ownedCount}/${categoryItems.length} owned` }
    }

    const handleBuy = (item, shakeKey = item.id) => {
        if (onBuy(categoryId, item)) { playClickSound2(); return }
        refuseForReputation(item.tier !== 'supporter' && reputation < (item.cost || 0))
        setShaking(shakeKey)
        setTimeout(() => setShaking(null), 400)
    }
    const handleBundleBuy = (bundle) => {
        if (onBuyBundle(bundle)) { playClickSound2(); return }
        refuseForReputation(bundle.tier !== 'premium' && reputation < bundlePrice(cosmetics, bundle))
        setShaking(bundle.id)
        setTimeout(() => setShaking(null), 400)
    }

    // The Preview button. A Work sound never shows a Stop state - clicking it (on the same card or a different one)
    // always plays another sample, like mashing the real Work button: the clip before it is quietened and rings out
    // underneath rather than being cut off (playWorkPreviewSound in sound.js). Everything else toggles: clicking
    // Preview again, or clicking it on another card, stops the clip; letting it finish on its own does too, via the
    // Audio's 'ended' event.
    const handlePreviewClick = (item, key) => handleSoundPreview(categoryId, item, key)
    const handleSoundPreview = (soundCategory, item, key) => {
        if (soundCategory === 'workSound') {
            const audio = playWorkPreviewSound(item.srcs || item.src)
            if (!audio) return
            onPreview?.(soundCategory, item)
            // Marks the card as playing until this sample ends (or a newer one takes over)
            setWorkSounding({ key, audio })
            audio.addEventListener('ended', () => setWorkSounding(prev => (prev?.audio === audio ? null : prev)), { once: true })
            return
        }
        if (previewingKey === key) { stopPreviewSound(); setPreviewingKey(null); return }
        const audio = playPreviewSound(item.srcs || item.src)
        if (!audio) return
        onPreview?.(soundCategory, item)
        setPreviewingKey(key)
        audio.addEventListener('ended', () => setPreviewingKey(prev => (prev === key ? null : prev)), { once: true })
    }

    // Everything about a bundle that its card and its preview window both show
    const bundleState = (bundle) => {
        const pieces = bundlePieces(bundle)
        const ownedPieces = pieces.filter(pc => isOwned(cosmetics, pc.category, pc.id)).length
        const owned = ownedPieces === pieces.length
        return { pieces, ownedPieces, owned, equipped: owned && isBundleEquipped(cosmetics, bundle), locked: bundle.tier === 'premium' && !owned }
    }
    // A bundle's Buy / Equip all / Equipped, the same on its card and at the foot of its preview window
    const renderBundleAction = (bundle) => {
        const { owned, equipped, locked } = bundleState(bundle)
        if (locked) return <span className="shop-locked-note">Coming with the Supporter's Set</span>
        if (equipped) return <span className="shop-equipped"><img src={checkIcon} alt="" />Equipped</span>
        if (owned) return <button className="shop-btn" onClick={() => { playClickSound2(); onEquipBundle(bundle) }}>Equip all</button>
        const price = bundlePrice(cosmetics, bundle)
        // What the pieces still to buy would cost one by one, crossed out beside the bundle price, so the saving shows at a
        // glance (20% off, or 60% with Manager's Discount)
        const fullPrice = bundleUnownedTotal(cosmetics, bundle)
        const need = shortfall(reputation, price)
        return (
            <>
                {need != null && <span className="shop-need-more">Need <strong>{rep(need)}</strong> more</span>}
                <button className={`shop-btn shop-btn-buy${reputation < price ? ' shop-btn-poor' : ''}`} aria-disabled={reputation < price} onClick={() => handleBundleBuy(bundle)}>
                    {fullPrice > price && <span className="shop-bundle-original-price">{rep(fullPrice)}</span>}
                    <img src={reputationIcon} alt="" /> {rep(price)}
                </button>
            </>
        )
    }

    // One bundle's card, shared by the Featured group and the full list below it (a Featured card is the same card, so its
    // Buy / Equip all state is too)
    const renderBundleCard = (bundle, { featured = false, tagline = null } = {}) => {
        const { pieces, ownedPieces, owned, equipped, locked } = bundleState(bundle)
        // In the Featured group its heading already says so, so a Featured tag on the photo would only repeat it
        const tag = featured ? null : bundleTag(bundle)
        const pic = bundlePic(bundle)
        return (
            <div key={featured ? `featured-${bundle.id}` : bundle.id} data-bundle-id={bundle.id} className={`shop-item shop-bundle-card${focusBundleId === bundle.id ? ' shop-bundle-card-focus' : ''}${equipped ? ' shop-item-equipped' : ''}${locked ? ' shop-item-locked' : ''}${shaking === bundle.id ? ' shop-item-shake' : ''}`} style={cardStyle(bundle.id)} onMouseEnter={() => playHoverSound()}>
                <div className={`shop-bundle-banner${pic ? '' : ' shop-bundle-banner-plain'}`} style={pic ? { backgroundImage: `url(${pic})` } : undefined}>
                    {tag && <span className={`shop-bundle-tag shop-bundle-tag-${tag.kind}`}>{tag.label}</span>}
                </div>
                <div className="shop-bundle-head">
                    <span className="shop-item-name">{bundle.name}{locked && <img src={padlockIcon} alt="" className="shop-item-lock" />}</span>
                    {ownedPieces > 0 && !owned && <span className="shop-bundle-progress">{ownedPieces} of {pieces.length} owned</span>}
                </div>
                {tagline && <div className="shop-card-tagline shop-card-tagline-bundle">{tagline}</div>}
                <div className="shop-bundle-pieces" aria-label={pieces.map(pc => `${PIECE_LABELS[pc.category]}: ${pc.item.name}${isOwned(cosmetics, pc.category, pc.id) ? ' (owned)' : ''}`).join(', ')}>
                    {pieces.map(({ category: pc, id, item: pieceItem }) => {
                        const pieceOwned = isOwned(cosmetics, pc, id)
                        const tooltipText = `${PIECE_LABELS[pc]}: ${pieceItem.name}${pieceOwned ? ' (owned)' : ''}`
                        return (
                            <span
                                key={pc}
                                className={`shop-bundle-chip${pieceOwned ? ' shop-bundle-chip-owned' : ''}`}
                                onMouseEnter={(e) => showChipTooltip(e, tooltipText)}
                                onMouseLeave={() => setChipTooltip(null)}
                            >
                                <img src={NAV_ICONS[pc]} alt="" className="shop-bundle-chip-icon" />
                                {pieceOwned && <img src={checkIcon} alt="" className="shop-bundle-chip-check" />}
                            </span>
                        )
                    })}
                </div>
                <div className="shop-item-actions">
                    <button className="shop-btn shop-btn-ghost" onClick={() => { playClickSound2(); setLightbox({ bundle }) }}>
                        <MaskIcon src={openEyeIcon} size="1em" style={{ marginRight: '5px' }} />Preview
                    </button>
                    {renderBundleAction(bundle)}
                </div>
            </div>
        )
    }

    // One item card, shared by the Featured group and the ordinary Standard/Special/Supporter tier groups below
    // it - a Featured card is the exact same card (buy/equip state and all), just with a key prefix so React
    // doesn't reuse the one DOM node for what are, visually, two separate cards.
    //
    // The hover sound lives on the card itself, not its individual buttons - it used to be attached to just the
    // Preview/Equip/Buy buttons, so hovering a locked card (no buttons at all, just a "Coming with..." note), an
    // equipped one (an "Equipped" span, not a button), or the theme swatch/background played nothing. One
    // listener on the whole card covers every one of those, and (since mouseenter doesn't re-fire moving between
    // child elements already inside it) still only plays once per visit rather than once per button crossed.
    const renderItemCard = (item, { featured = false, tagline = null } = {}) => {
        const tier = item.tier || 'standard'
        const locked = tier === 'supporter' && !isOwned(cosmetics, categoryId, item.id)
        const owned = isOwned(cosmetics, categoryId, item.id)
        const equipped = owned && equippedId === item.id
        const shakeKey = featured ? `featured-${item.id}` : item.id
        const sounding = previewingKey === shakeKey || workSoundingKey === shakeKey
        const duration = categoryId === 'openingAudio' ? durations[item.id] : null
        const pic = themePic(item.id)
        const bundle = bundleFor(categoryId, item.id)
        const description = bundle ? withoutBundleNote(item.description) : item.description
        return (
            <div key={shakeKey} className={`shop-item${equipped ? ' shop-item-equipped' : ''}${locked ? ' shop-item-locked' : ''}${featured ? ' shop-item-featured' : ''}${shaking === shakeKey ? ' shop-item-shake' : ''}${sounding ? ' shop-item-sounding' : ''}`} style={cardStyle(item.id)} onMouseEnter={() => playHoverSound()}>
                {pic && <div className="shop-item-banner" style={{ backgroundImage: `url(${pic})` }} />}
                <div className="shop-item-name">
                    {item.name}{locked && <img src={padlockIcon} alt="" className="shop-item-lock" />}
                    {sounding && <span className="shop-playing-bars" aria-label="Playing"><i /><i /><i /></span>}
                    {/* Rounded to the second first, so 59.6 seconds reads 1:00 rather than 0:60 */}
                    {duration != null && <span className="shop-item-duration">{Math.floor(Math.round(duration) / 60)}:{String(Math.round(duration) % 60).padStart(2, '0')}</span>}
                </div>
                {tagline && <div className="shop-card-tagline">{tagline}</div>}
                {item.vars && (
                    <button type="button" className="shop-preview-trigger" onClick={() => setLightbox({ categoryId, item })} aria-label={`Enlarge ${item.name} preview`}>
                        <ThemePreview categoryId={categoryId} item={item} />
                    </button>
                )}
                {description && <div className="shop-item-desc">{description}</div>}
                {bundle && (
                    <button type="button" className="shop-item-bundle-link" onClick={() => { playClickSound2(); showBundle(bundle.id) }} onMouseEnter={() => playHoverSound()}>
                        <img src={giftIcon} alt="" />{bundle.name} bundle
                    </button>
                )}
                <div className="shop-item-actions">
                    {locked ? (
                        <span className="shop-locked-note">Coming with the Supporter's Set</span>
                    ) : (
                        <>
                            {(item.src || item.srcs) && (
                                <button className="shop-btn shop-btn-ghost" onClick={() => handlePreviewClick(item, shakeKey)}>
                                    {categoryId !== 'workSound' && previewingKey === shakeKey
                                        ? <><MaskIcon src={stopIcon} size="0.95em" style={{ marginRight: '4px', verticalAlign: '-0.17em' }} />Stop</>
                                        : <><MaskIcon src={playIcon} size="0.8em" style={{ marginRight: '5px' }} />Preview</>}
                                </button>
                            )}
                            {equipped ? (
                                <span className="shop-equipped"><img src={checkIcon} alt="" />Equipped</span>
                            ) : owned ? (
                                <button className="shop-btn" onClick={() => { playClickSound2(); onEquip(categoryId, item) }}>Equip</button>
                            ) : (
                                <>
                                    {shortfall(reputation, item.cost) != null && (
                                        <span className="shop-need-more">Need <strong>{rep(shortfall(reputation, item.cost))}</strong> more</span>
                                    )}
                                    <button className={`shop-btn shop-btn-buy${reputation < item.cost ? ' shop-btn-poor' : ''}`} aria-disabled={reputation < item.cost} onClick={() => handleBuy(item, shakeKey)}>
                                        <img src={reputationIcon} alt="" /> {rep(item.cost)}
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
        )
    }

    return (
        <>
        <div className="shop-overlay" onClick={onClose}>
            <div className="shop-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="Shop">
                <div className="shop-header">
                    <h2 className="shop-title">Shop</h2>
                    <div className="shop-balance" onMouseEnter={e => tip.enter(e, 'balance')} onMouseLeave={tip.leave}>{tip.show('balance', 'Your Reputation. Earn more from farewells and greetings, Progress rewards, emails and well-received posts.')}<img src={reputationIcon} alt="Reputation" /> {rep(reputation)}</div>
                    <button className="shop-close" aria-label="Close the Shop" onClick={() => { playClickSound2(); onClose() }} onMouseEnter={(e) => { playHoverSound(); tip.enter(e, 'close') }} onMouseLeave={tip.leave}>{tip.show('close', 'Close')}<img src={closeIcon} alt="" className="modal-close-icon modal-close-icon-dark" /></button>
                </div>

                <div className="shop-body">
                    <nav className="shop-sidebar" ref={sidebarFade} aria-label="Shop categories">
                        {/* Bundles first (whole themes), a thin line, then the six kinds of piece (SHOP_CATEGORIES, alphabetical) */}
                        {[BUNDLES_TAB, ...SHOP_CATEGORIES].map(c => {
                            const subtitle = navSubtitle(c.id)
                            return (
                                <Fragment key={c.id}>
                                <button className={`shop-nav-item${c.id === categoryId ? ' shop-nav-item-active' : ''}`}
                                    onClick={() => { if (c.id !== categoryId) { playClickSound2(); changeCategory(c.id) } }}
                                    onMouseEnter={() => playHoverSound()}>
                                    <span className="shop-nav-item-icon-box"><img src={NAV_ICONS[c.id]} alt="" /></span>
                                    <span className="shop-nav-item-text">
                                        <span className="shop-nav-item-name">{c.name}</span>
                                        {subtitle.line1 && <span className="shop-nav-item-sub">{subtitle.line1}</span>}
                                        {subtitle.line2 && <span className="shop-nav-item-sub">{subtitle.line2}</span>}
                                    </span>
                                </button>
                                {c.id === 'bundles' && <hr className="shop-nav-divider" aria-hidden="true" />}
                                </Fragment>
                            )
                        })}
                    </nav>

                    <div className="shop-content">
                        <h3 className="shop-tab-title">{category.name}</h3>
                        {/* The bundles' discount as it is for this player: 20%, or 60% with Manager's Discount */}
                        <p className="shop-blurb">{isBundlesTab ? category.blurb.replace('20% off', `${Math.round(bundleDiscount() * 100)}% off`) + (bundleDiscount() > BUNDLE_DISCOUNT ? ' (Manager\'s Discount)' : '') : category.blurb}</p>

                        <div className={`shop-filter-bar${scrolled ? ' shop-filter-bar-scrolled' : ''}`}>
                            {/* Escape with something typed clears it, rather than closing the Shop (as in Mail and the Journal) */}
                            <input type="text" className="shop-search" placeholder="Search…" value={search}
                                onChange={e => setSearch(e.target.value)} aria-label="Search this tab"
                                onKeyDown={e => { if (e.key === 'Escape' && search) { e.preventDefault(); e.stopPropagation(); setSearch('') } }} />
                            <div className="shop-view-toggle" role="group" aria-label="Filter by ownership">
                                <button type="button" className={`shop-view-btn${viewMode === 'shop' ? ' shop-view-btn-active' : ''}`}
                                    onClick={() => { if (viewMode !== 'shop') { playClickSound2(); setViewMode('shop') } }} onMouseEnter={() => playHoverSound()}>All</button>
                                <button type="button" className={`shop-view-btn${viewMode === 'owned' ? ' shop-view-btn-active' : ''}`}
                                    onClick={() => { if (viewMode !== 'owned') { playClickSound2(); setViewMode('owned') } }} onMouseEnter={() => playHoverSound()}>Owned</button>
                                <button type="button" className={`shop-view-btn${viewMode === 'unowned' ? ' shop-view-btn-active' : ''}`}
                                    onClick={() => { if (viewMode !== 'unowned') { playClickSound2(); setViewMode('unowned') } }} onMouseEnter={() => playHoverSound()}>Unowned</button>
                            </div>
                        </div>

                        {isBundlesTab ? (
                            <div className="shop-groups" key={categoryId} ref={groupsFade} onScroll={onGroupsScroll}>
                                {visibleBundles.length === 0 && <p className="shop-empty">No bundles match.</p>}
                                {/* This month's themes first, as on every other tab, then every bundle A to Z */}
                                {featuredBundles.length > 0 && (
                                    <div className="shop-tier-group shop-featured-group">
                                        <div className="shop-tier-heading shop-tier-heading-featured">{featuredHeading}</div>
                                        <div className="shop-grid shop-bundle-grid">
                                            {featuredBundles.map(bundle => renderBundleCard(bundle, { featured: true, tagline: getFeaturedThemes().find(f => f.id === bundle.id)?.tagline }))}
                                        </div>
                                    </div>
                                )}
                                {featuredBundles.length > 0 && visibleBundles.length > featuredBundles.length && <div className="shop-tier-heading shop-tier-heading-more">More bundles</div>}
                                <div className="shop-grid shop-bundle-grid">
                                    {visibleBundles.filter(b => !featuredBundles.includes(b)).map(bundle => renderBundleCard(bundle))}
                                </div>
                            </div>
                        ) : (
                        <div className="shop-groups" key={categoryId} ref={groupsFade} onScroll={onGroupsScroll}>
                            {!featuredVisible && visibleItems.length === 0 && <p className="shop-empty">No items match.</p>}
                            {featuredVisible && (
                                <div className="shop-tier-group shop-featured-group">
                                    <div className="shop-tier-heading shop-tier-heading-featured">{featuredHeading}</div>
                                    <div className="shop-grid">
                                        {featuredShown.map(f => renderItemCard(f.item, { featured: true, tagline: f.theme.tagline }))}
                                    </div>
                                </div>
                            )}
                            {tierGroups.map(({ tier, tierItems }) => {
                                // A tier's heading is only worth showing when the tab mixes tiers. With just the one, a
                                // plain "More <category>" heading still separates the list from the Featured card above.
                                const heading = tierGroups.length > 1 ? tier.name : featuredVisible ? `More ${category.name.startsWith('Hyper-Link') ? category.name : category.name.toLowerCase()}` : null
                                return (
                                    <div key={tier.id} className="shop-tier-group">
                                        {heading && <div className={`shop-tier-heading shop-tier-heading-${tierGroups.length > 1 ? tier.id : 'more'}`}>{heading}</div>}
                                        <div className="shop-grid">
                                            {tierItems.map(item => renderItemCard(item))}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
        {lightbox?.bundle && (() => {
            const bundle = lightbox.bundle
            const { pieces, ownedPieces, owned, equipped, locked } = bundleState(bundle)
            const missing = pieces.length - ownedPieces
            // A line beside the Buy / Equip all button: what buying the bundle saves over buying its pieces one by one
            const saving = bundleUnownedTotal(cosmetics, bundle) - bundlePrice(cosmetics, bundle)
            const footerNote = locked || equipped ? null
                : owned ? 'You own every piece'
                : ownedPieces === 0 ? <>Save <img src={reputationIcon} alt="Reputation" className="shop-bundle-preview-note-icon" />{rep(saving)} vs. buying each piece separately</>
                : <>Save <img src={reputationIcon} alt="Reputation" className="shop-bundle-preview-note-icon" />{rep(saving)} on the {missing} {missing === 1 ? 'piece' : 'pieces'} you don’t have yet</>
            const pic = bundleHeroPic(bundle)
            const pieceLabel = (pc) => (
                <div className="shop-bundle-preview-label">
                    <img src={NAV_ICONS[pc.category]} alt="" />
                    <span className="shop-bundle-preview-name">{pc.item.name}</span>
                    <span className="shop-bundle-preview-kind">{PIECE_LABELS[pc.category]}</span>
                    {isOwned(cosmetics, pc.category, pc.id) && <span className="shop-bundle-preview-owned"><img src={checkIcon} alt="" />Owned</span>}
                </div>
            )
            const themePieces = pieces.filter(pc => pc.item.vars)
            const soundPieces = pieces.filter(pc => pc.item.src || pc.item.srcs)
            return (
                <div className="shop-lightbox-overlay" onClick={closeLightbox}>
                    <div className={`shop-lightbox shop-lightbox-bundle${shaking === bundle.id ? ' shop-item-shake' : ''}`} onClick={e => e.stopPropagation()} role="dialog" aria-label={`${bundle.name} bundle preview`}>
                        <div className={`shop-bundle-preview-hero${pic ? '' : ' shop-bundle-banner-plain'}`} style={pic ? { backgroundImage: `url(${pic})` } : undefined}>
                            <div className="shop-bundle-preview-title">{bundle.name} bundle</div>
                            <button className="shop-lightbox-close" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); closeLightbox() }} aria-label="Close preview"><img src={closeIcon} alt="" className="modal-close-icon modal-close-icon-dark" /></button>
                        </div>
                        <div className="shop-bundle-preview-body">
                            <div className="shop-bundle-preview-grid">
                                {themePieces.map(pc => (
                                    <div key={pc.category} className={`shop-bundle-preview-cell shop-bundle-preview-cell-${pc.category}`}>
                                        {pieceLabel(pc)}
                                        <ThemePreview categoryId={pc.category} item={pc.item} />
                                    </div>
                                ))}
                            </div>
                            {soundPieces.length > 0 && (
                                <div className="shop-bundle-preview-sounds">
                                    {soundPieces.map(pc => {
                                        const key = `bundle-${bundle.id}-${pc.category}`
                                        const playing = pc.category !== 'workSound' && previewingKey === key
                                        return (
                                            <div key={pc.category} className="shop-bundle-preview-sound">
                                                {pieceLabel(pc)}
                                                <button className="shop-btn shop-btn-ghost" onMouseEnter={() => playHoverSound()} onClick={() => handleSoundPreview(pc.category, pc.item, key)}>
                                                    {playing
                                                        ? <><MaskIcon src={stopIcon} size="0.95em" style={{ marginRight: '4px', verticalAlign: '-0.17em' }} />Stop</>
                                                        : <><MaskIcon src={playIcon} size="0.8em" style={{ marginRight: '5px' }} />Play</>}
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                            <div className="shop-item-actions shop-bundle-preview-footer">
                                {footerNote && <span className="shop-bundle-preview-note">{footerNote}</span>}
                                {renderBundleAction(bundle)}
                            </div>
                        </div>
                    </div>
                </div>
            )
        })()}
        {lightbox && !lightbox.bundle && (
            <div className="shop-lightbox-overlay" onClick={() => setLightbox(null)}>
                <div className="shop-lightbox" onClick={e => e.stopPropagation()} role="dialog" aria-label={`${lightbox.item.name} preview`}>
                    <button className="shop-lightbox-close" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setLightbox(null) }} aria-label="Close preview"><img src={closeIcon} alt="" className="modal-close-icon modal-close-icon-dark" /></button>
                    <div className="shop-lightbox-name">{lightbox.item.name}</div>
                    <ThemePreview categoryId={lightbox.categoryId} item={lightbox.item} full />
                </div>
            </div>
        )}
        {chipTooltip && createPortal(
            <div className="shop-chip-tooltip" style={{ left: chipTooltip.left, top: chipTooltip.top }}>
                {chipTooltip.text}
            </div>,
            document.body
        )}
        </>
    )
}

export default ShopModal
