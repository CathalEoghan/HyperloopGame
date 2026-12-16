// What the player owns and has equipped from the Shop. Kept in localStorage under one key, which is part of the
// save file (SaveManager's AUX_KEYS) and survives a prestige. Shape: { owned: ['workSound:soft', ...], equipped: { workSound: 'soft' } }
// The free 'default' item of each category is always owned, so it is never listed.
import { SHOP_CATEGORIES, SHOP_ITEMS, SHOP_BUNDLES, THEME_PICS_BOARD, getFeaturedThemes } from '../data/shopCatalog.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'

export const COSMETICS_KEY = 'hyperloop_cosmetics'
export const COSMETICS_EVENT = 'hyperloop-cosmetics-changed'

const emptyState = () => ({ owned: [], equipped: {} })
const ownedKey = (category, id) => `${category}:${id}`

export function getItem(category, id) {
    return (SHOP_ITEMS[category] || []).find(item => item.id === id) || null
}

export function readCosmetics() {
    try {
        const raw = JSON.parse(localStorage.getItem(COSMETICS_KEY))
        if (!raw || typeof raw !== 'object') return emptyState()
        const owned = Array.isArray(raw.owned) ? raw.owned.filter(v => typeof v === 'string') : []
        const equipped = raw.equipped && typeof raw.equipped === 'object' && !Array.isArray(raw.equipped) ? raw.equipped : {}
        return { owned, equipped }
    } catch { return emptyState() }
}

export function writeCosmetics(state) {
    try { localStorage.setItem(COSMETICS_KEY, JSON.stringify(state)) } catch { /* storage full */ }
    window.dispatchEvent(new Event(COSMETICS_EVENT))
}

// A tier:'supporter' item is never free-owned even though its cost is 0 - it's locked until the Supporter's Set
// DLC exists and grants it some other way (see the TIERS note at the top of shopCatalog.js).
export function isOwned(state, category, id) {
    const item = getItem(category, id)
    if (!item) return false
    if (item.tier === 'supporter') return state.owned.includes(ownedKey(category, id))
    return item.cost === 0 || state.owned.includes(ownedKey(category, id))
}

export function withPurchase(state, category, id) {
    const key = ownedKey(category, id)
    return state.owned.includes(key) ? state : { ...state, owned: [...state.owned, key] }
}

export function withEquipped(state, category, id) {
    return { ...state, equipped: { ...state.equipped, [category]: id } }
}

// ── Bundles ──────────────────────────────────────────────────────────────────────────────────────────────────
// A bundle (SHOP_BUNDLES in shopCatalog.js) just references one item id per category - these three helpers are
// the only bundle-specific logic: which pieces it actually has, whether all of them are owned, and what's left
// to pay for the ones that aren't (20% off the sum of their normal costs). Buying/equipping a whole bundle is
// just calling withPurchase/withEquipped once per not-yet-owned piece - see handleBundleBuy in App.jsx.
export function bundlePieces(bundle) {
    return Object.entries(bundle.items)
        .map(([category, id]) => ({ category, id, item: getItem(category, id) }))
        .filter(p => p.item)
}

export function isBundleOwned(state, bundle) {
    return bundlePieces(bundle).every(p => isOwned(state, p.category, p.id))
}

// What the Shop achievements (Managers/AchievementManager) need to know: how many of the Shop's bundles are owned, out
// of those on sale for Reputation (a 'premium' one, for the future Supporter's Set, can't be bought here, so it doesn't
// count) for Cart Blanche; whether every piece of one bundle is equipped (not Classic, which a new game starts in) for
// Matching Set; and whether that's one of this month's featured bundles for In Season.
export function bundleCounts(state = readCosmetics(), date = new Date()) {
    const forSale = SHOP_BUNDLES.filter(b => b.tier !== 'premium')
    const equipped = SHOP_BUNDLES.find(b => b.id !== 'default' && isBundleOwned(state, b) && isBundleEquipped(state, b))
    const featured = getFeaturedThemes(date)
    return {
        bundlesOwned: forSale.filter(b => isBundleOwned(state, b)).length,
        bundlesTotal: forSale.length,
        bundleEquipped: !!equipped,
        featuredEquipped: !!equipped && featured.some(f => f.id === equipped.id),
    }
}

// True when every piece of the bundle is the one equipped in its category right now (a new game has the Classic
// bundle equipped, since every category starts on its default piece).
export function isBundleEquipped(state, bundle) {
    return bundlePieces(bundle).every(p => getEquippedItem(p.category, state)?.id === p.id)
}

export function bundleUnownedTotal(state, bundle) {
    return bundlePieces(bundle)
        .filter(p => !isOwned(state, p.category, p.id))
        .reduce((sum, p) => sum + (p.item.cost || 0), 0)
}

// A bundle is 20% off its pieces; Manager's Discount (a Layer 3 Prestige upgrade) takes another 40% off (60% in all)
export const BUNDLE_DISCOUNT = 0.2
export const bundleDiscount = () => BUNDLE_DISCOUNT + (PrestigeManager.owns('managersDiscount') ? PRESTIGE_VALUES.managersDiscount : 0)
export function bundlePrice(state, bundle) {
    return Math.round(bundleUnownedTotal(state, bundle) * (1 - bundleDiscount()))
}

// The item currently equipped in a category: the saved choice if it still exists and is owned, otherwise the default
export function getEquippedItem(category, state = readCosmetics()) {
    const id = state.equipped[category]
    if (id && isOwned(state, category, id)) return getItem(category, id)
    return getItem(category, 'default')
}

// Every CSS variable any theme can set, so equipping a theme can clear the ones the previous theme set
const THEME_CATEGORIES = SHOP_CATEGORIES.map(c => c.id).filter(id => (SHOP_ITEMS[id] || []).some(item => item.vars))
const ALL_THEME_VARS = [...new Set(THEME_CATEGORIES.flatMap(id => SHOP_ITEMS[id].flatMap(item => Object.keys(item.vars || {}))))]

// Relative luminance (WCAG definition) of a "#rrggbb" colour, used below to pick readable text for whatever
// an equipped theme's accent happens to be.
function relativeLuminance(hex) {
    const match = /^#([0-9a-f]{6})$/i.exec(hex)
    if (!match) return null
    const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16) / 255)
    const chan = c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b)
}
const contrastRatio = (l1, l2) => { const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]; return (hi + 0.05) / (lo + 0.05) }
// Whichever of a near-black or near-white reads better on top of a given accent colour (near-black when it can't tell).
// The same choice applyCosmetics puts on the page as --ui-accent-contrast; exported so the Shop's previews can make it
// for the theme they are showing rather than the one equipped.
export function accentContrastText(accent) {
    const lum = relativeLuminance(accent)
    const DARK = '#222222', LIGHT = '#fff'
    return lum === null ? DARK : contrastRatio(1, lum) > contrastRatio(relativeLuminance(DARK), lum) ? LIGHT : DARK
}
// The accent a filled button turns to on hover/press: moved the way that helps its text read - lighter under dark text,
// darker under light text - instead of one direction for every theme (which dimmed light text on its own fill).
export function accentHoverFill(accent) {
    const match = /^#([0-9a-f]{6})$/i.exec(accent)
    if (!match) return accent
    const lightText = accentContrastText(accent) === '#fff'
    const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16))
    const mix = c => Math.round(lightText ? c * 0.85 : c + (255 - c) * 0.18)
    return '#' + [mix(r), mix(g), mix(b)].map(c => c.toString(16).padStart(2, '0')).join('')
}
// Nudges a "#rrggbb" colour toward white by the given fraction (0-1), keeping its hue - used below to lighten
// an accent that's too dark to read as text on a dark card, without changing its colour family.
function blendTowardWhite(hex, pct) {
    const match = /^#([0-9a-f]{6})$/i.exec(hex)
    if (!match) return hex
    const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16))
    const mix = c => Math.round(c + (255 - c) * pct)
    return '#' + [mix(r), mix(g), mix(b)].map(c => c.toString(16).padStart(2, '0')).join('')
}

// Classic's orange is the yardstick for the light themes: wherever the game puts the accent on a light popup or page,
// or white text on the accent, no theme should read worse than Classic does. A pale accent (Poltergeist's mint, Duck's
// yellow, Starlight's lavender, Princess's pink) used to fall well short of it.
const CLASSIC_ACCENT = '#f5a623'
// Classic's Hyper-Link gradient ends in this (THEME_PROPS.hyperLinkTheme.accentDark's default)
const CLASSIC_ACCENT_DARK = '#e8941a'
// The cream behind the popups and pages, rgb(255, 239, 224): the near-white surfaces are lighter still, so a colour that
// reads on the cream reads on them too.
const CREAM = relativeLuminance('#ffefe0')

// The text on a button or tab filled with an accent, wherever the game's design puts light text there (the bottom
// tabs, the Shop's buttons, Settings' selected options, the popups' buttons under the mouse): near-black, or white on
// an accent dark enough that white reads better - whichever reads better, which is what --ui-accent-contrast is.
// (It used to be white everywhere, which read at only 2:1 on Classic's orange.)
export function accentFillText(accent) {
    return accentContrastText(accent)
}

// The accent as TEXT on the light popups and pages (the popups' headings and amounts, the Shop's title, the Settings
// labels): the accent itself, unless it is too pale to read there - then darkened in its own hue until it reads at
// least as well as Classic's orange does (1.8:1 on the cream). A washed-out pastel reads fainter than a vivid colour at
// the same contrast, so the less colour an accent has, the higher it is held, up to 2.2:1 for the palest. Classic,
// and every theme already at least that readable, are left exactly as they are.
export function accentOnLight(accent) {
    const match = /^#([0-9a-f]{6})$/i.exec(accent)
    if (!match) return accent
    const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16))
    const colourfulness = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
    const target = contrastRatio(relativeLuminance(CLASSIC_ACCENT), CREAM) + 0.4 * Math.min(1, Math.max(0, (0.8 - colourfulness) / 0.4))
    let out = accent
    for (let pct = 0.02; pct <= 0.9 && contrastRatio(relativeLuminance(out), CREAM) < target; pct += 0.02) {
        out = '#' + [r, g, b].map(c => Math.round(c * (1 - pct)).toString(16).padStart(2, '0')).join('')
    }
    return out
}

// A colour as SMALL text on the cream page (a card's "Hover to view upgrade" line): darkened in its own hue until it
// reads at 4:1 - stricter than accentOnLight, which is for headings and big amounts.
export function smallTextOnLight(colour) {
    const match = /^#([0-9a-f]{6})$/i.exec(colour)
    if (!match) return colour
    const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16))
    let out = colour
    for (let pct = 0.02; pct <= 0.9 && contrastRatio(relativeLuminance(out), CREAM) < 4; pct += 0.02) {
        out = '#' + [r, g, b].map(c => Math.round(c * (1 - pct)).toString(16).padStart(2, '0')).join('')
    }
    return out
}

// Pure black or pure white, whichever has the higher contrast on a given fill. For small text that sits straight on a
// fill with no button around it (the XP bar's number over its filled part), where every bit of contrast counts: Woof's
// blue, for one, reads better under black than under accentContrastText's softer near-black or white.
export function blackOrWhiteOn(fill) {
    const lum = relativeLuminance(fill)
    if (lum === null) return '#000'
    return contrastRatio(1, lum) > contrastRatio(0, lum) ? '#fff' : '#000'
}

// The readable colours worked out from a set of theme colours, as CSS variables. applyCosmetics puts them on the page
// for the equipped themes, and the Shop puts them on each theme's preview, so a preview reads the way the theme will.
//   --ui-accent-contrast   near-black or white, whichever reads better on an accent fill (buttons that use dark text)
//   --ui-accent-fill-text  the label on a filled tab or button: near-black, or white on a dark accent (see accentFillText)
//   --ui-accent-on-light   the accent as text on a light popup or page (see accentOnLight)
//   --hl-accent-text       the Hyper-Link phone's header text: near-black, or white on a dark Hyper-Link theme
//   --hl-icon-filter       turns the header's white close icon near-black to match
//   --hl-status-icon-filter  the same for the signal, wifi and battery icons, which sit at the far (accentDark) end of
//                          the gradient: chosen against that end, so a theme fading into near-black (Catwalk's
//                          champagne on black) gets white ones there rather than dark ones that vanish
//   --hl-dark-icon-filter  turns the black icons on the theme colour (the profile button, the new-post button) white on a dark theme
//   --hl-accent-on-light   the Hyper-Link accent as text on the feed's light posts
//   --xp-fill-text         the XP bar's number where it's over the filled part (see blackOrWhiteOn)
export function readableAccentVars(vars = {}) {
    const accent = vars['--ui-accent'] || CLASSIC_ACCENT
    const hlAccent = vars['--hl-accent'] || CLASSIC_ACCENT
    const hlAccentDark = vars['--hl-accent-dark'] || CLASSIC_ACCENT_DARK
    const hlText = accentFillText(hlAccent)
    return {
        '--ui-accent-contrast': accentContrastText(accent),
        '--ui-accent-fill-text': accentFillText(accent),
        '--ui-accent-on-light': accentOnLight(accent),
        '--hl-accent-text': hlText,
        // brightness(1) rather than none for the white icons, as the close icon adds its own drop-shadow after it
        '--hl-icon-filter': hlText === '#fff' ? 'brightness(1)' : 'brightness(0.133)',
        '--hl-status-icon-filter': blackOrWhiteOn(hlAccentDark) === '#fff' ? 'brightness(1)' : 'brightness(0.133)',
        '--hl-dark-icon-filter': hlText === '#fff' ? 'invert(1)' : 'none',
        '--hl-accent-on-light': accentOnLight(hlAccent),
        '--xp-fill-text': blackOrWhiteOn(accent),
    }
}

// The photo on the "TERMINAL BOARD" banner button. It belongs to the Board theme, so it can be mixed with any General
// theme: the equipped Board theme's photo; else, with a Classic board (or one with no photo), the General theme's, as
// before; else nothing, leaving whatever pattern the Board theme sets itself (its bgImage) or the default photo.
export function boardTilePic(state = readCosmetics()) {
    const boardId = getEquippedItem('boardTheme', state)?.id
    const generalId = getEquippedItem('generalTheme', state)?.id
    return (boardId !== 'default' && THEME_PICS_BOARD[boardId]) || THEME_PICS_BOARD[generalId] || null
}

// Puts the equipped themes onto the page as CSS variables. Safe to call any time; call it on start-up and after any change.
export function applyCosmetics(state = readCosmetics()) {
    const root = document.documentElement
    ALL_THEME_VARS.forEach(name => root.style.removeProperty(name))
    THEME_CATEGORIES.forEach(category => {
        const item = getEquippedItem(category, state)
        Object.entries(item?.vars || {}).forEach(([name, value]) => root.style.setProperty(name, value))
    })
    // The "TERMINAL BOARD" banner button's picture (boardTilePic below). The Departure Board page itself stays plain
    // black regardless - see DepartureBoard.css.
    const tilePic = boardTilePic(state)
    if (tilePic) root.style.setProperty('--board-bg-image', `url(${tilePic})`)
    // Whichever of a near-black or near-white reads better on top of the equipped accent - most themes' accent
    // is light/mid-tone and want the dark one, but a few (Gingerbread's dark brown among them) are themselves
    // dark, and hardcoding dark text on those made buttons that fill with the accent (e.g. the City "Connect"
    // button's hover state) nearly unreadable. Falls back to the dark text the accent's own default would want.
    const accent = getEquippedItem('generalTheme', state)?.vars?.['--ui-accent'] || '#f5a623'
    const accentLum = relativeLuminance(accent)
    const LIGHT_TEXT = '#fff'   // what accentContrastText gives for an accent that needs light text
    const contrastText = accentContrastText(accent)
    // --ui-accent-contrast, and the light-theme colours: see readableAccentVars
    const hlVars = getEquippedItem('hyperLinkTheme', state)?.vars || {}
    const readable = readableAccentVars({ '--ui-accent': accent, '--hl-accent': hlVars['--hl-accent'], '--hl-accent-dark': hlVars['--hl-accent-dark'] })
    Object.entries(readable).forEach(([name, value]) => root.style.setProperty(name, value))
    root.style.setProperty('--ui-accent-hover', accentHoverFill(accent))
    // A second case: several dark cards (the Progress page's stat cards and section headers among them) use the
    // accent as the TEXT colour on a fixed dark background, not as a background of its own - that reads fine for
    // most themes but a genuinely dark accent (Gingerbread, Western, Rockstar) is then dark text on a dark card.
    // Nudge just those toward white, in the accent's own hue, until it clears a readable contrast; everything
    // else keeps its accent exactly as the theme set it.
    const DARK_CARD_TEXT = relativeLuminance('#222222')
    let onDark = accent
    if (accentLum !== null) {
        let lum = accentLum
        for (let pct = 0; pct <= 0.8 && contrastRatio(lum, DARK_CARD_TEXT) < 4.5; pct += 0.05) {
            onDark = blendTowardWhite(accent, pct)
            lum = relativeLuminance(onDark)
        }
    }
    root.style.setProperty('--ui-accent-on-dark', onDark)
    // Accent-coloured TEXT and outlines on a near-black surface - the globe page's controls (Owned only,
    // Connections / Active Loops, the "N cities connected" line, the loops panel) and the dark stat boxes on the
    // Cities and Development pages (Population served, City income, Total development income). A genuinely dark
    // accent (Gingerbread's brown) is nearly invisible there, so for those themes - and only those - they switch
    // to plain white; every other theme keeps its accent exactly as set. --globe-active-text is the text on the
    // globe's selected tab, which is filled with the accent itself: white on a dark accent, the usual near-black
    // otherwise.
    const DARK_SURFACE = relativeLuminance('#0a0a1a')
    const accentTooDarkForSurface = accentLum !== null && contrastRatio(accentLum, DARK_SURFACE) < 4.5
    root.style.setProperty('--ui-accent-readable', accentTooDarkForSurface ? '#ffffff' : accent)
    root.style.setProperty('--globe-active-text', contrastText === LIGHT_TEXT ? '#ffffff' : '#0a0a1a')
    // The same two ideas for the BOARD accent, which a Board theme sets separately from the general accent. The
    // arrival/departure popups (greeting, farewell, VIP, delay) draw their text and button outlines in it on a
    // near-black card, so a dark one (Gingerbread's brown) goes white there, and --board-accent-contrast is the
    // text for a surface filled with the board accent (the buttons' hover). Any other board accent is left as is.
    const boardAccent = root.style.getPropertyValue('--board-accent').trim() || '#f5a623'
    const boardLum = relativeLuminance(boardAccent)
    const BOARD_CARD = relativeLuminance('#0a0a0a'), BOARD_DARK_TEXT = '#0a0a1a'
    const boardTooDark = boardLum !== null && contrastRatio(boardLum, BOARD_CARD) < 4.5
    root.style.setProperty('--board-accent-readable', boardTooDark ? '#ffffff' : boardAccent)
    const boardWantsLightText = boardLum !== null && contrastRatio(1, boardLum) > contrastRatio(relativeLuminance(BOARD_DARK_TEXT), boardLum)
    root.style.setProperty('--board-accent-contrast', boardWantsLightText ? '#ffffff' : BOARD_DARK_TEXT)
    // The arrival colour is also the Cities / Developments pages' UPGRADE badge and its "Hover to view upgrade" line
    // (CardGrid.css), so it gets the same treatment as the accent: --arc-arrival-text is the label on a badge filled
    // with it (white on a dark one, like Jazz's deep red), and --arc-arrival-on-light is it as text on the cream page.
    const arrival = getEquippedItem('generalTheme', state)?.vars?.['--arc-arrival'] || '#4fc3f7'
    root.style.setProperty('--arc-arrival-text', accentContrastText(arrival))
    root.style.setProperty('--arc-arrival-on-light', smallTextOnLight(arrival))
}

// The globe's route colours as numbers for three.js, from the equipped general theme (gold departures, blue arrivals by default)
const DEFAULT_ARC_COLORS = { departure: 0xf5a623, arrival: 0x4fc3f7 }
const toHex = (value, fallback) => {
    const n = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? parseInt(value.slice(1), 16) : NaN
    return Number.isFinite(n) ? n : fallback
}
export function getArcColors(state = readCosmetics()) {
    const vars = getEquippedItem('generalTheme', state)?.vars || {}
    return {
        departure: toHex(vars['--arc-departure'], DEFAULT_ARC_COLORS.departure),
        arrival: toHex(vars['--arc-arrival'], DEFAULT_ARC_COLORS.arrival),
    }
}

// Shape check used when a save is imported: a wrong type here must never reach the game
export function cosmeticsShapeOk(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v)
        && Array.isArray(v.owned) && v.owned.every(x => typeof x === 'string')
        && v.equipped !== null && typeof v.equipped === 'object' && !Array.isArray(v.equipped)
        && Object.values(v.equipped).every(x => typeof x === 'string')
}
