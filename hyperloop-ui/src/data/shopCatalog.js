// The Shop's catalogue. Everything for sale lives in this file.
//
// ─── TIERS ────────────────────────────────────────────────────────────────────────────────────────────────────
// Every item has a `tier`, and the Shop groups each category's items under three headings in this order:
//
//   'standard'  - cheap, Reputation-only. Usually a recolour: new colours on the same shapes/sounds everything
//                 already has (a new accent colour, a single alternate click sample, a cursor recolour).
//   'special'   - pricier, still Reputation-only. The thing that makes it special should be a NEW asset, not
//                 just a different colour: a custom background image, a sound that cycles between several
//                 samples, a redrawn cursor shape, a 3-colour gradient instead of 2. This is what should make
//                 players feel it was worth saving up for.
//   'supporter' - real-money only, as part of a future Steam "Supporter's Set" DLC. These are NOT ownable or
//                 equippable yet (see isOwned() in utils/cosmetics.js, which refuses tier:'supporter' even
//                 though its cost is 0) - they exist here so the Shop can show them locked, with a "Part of the
//                 Supporter's Set" note, to build anticipation without being purchasable or Reputation-priced.
//                 When the DLC ships, ownership will be granted some other way (a Steam entitlement check) -
//                 nothing here needs to change for that except isOwned()'s rule.
//
// ─── ADDING A THEME ───────────────────────────────────────────────────────────────────────────────────────────
// Copy a line in the right list below and change it. A theme is: id, name, cost (Reputation), a few colours, an
// optional one-line description, and a tier. Only list the colours you want to change: anything left out keeps
// the default.
//
//     boardTheme('sunset', 'Sunset', 40, { accent: '#ff7a59' }, 'Warm orange-red lettering.'),
//     hyperLinkTheme('mint', 'Mint', 40, { accent: '#3ec9a7', accentDark: '#2aa588' }),
//     generalTheme('dusk', 'Dusk', 75, { barBg: 'rgb(235, 228, 245)', accent: '#8b5cf6', tickerText: '#c4b5fd' }),
//     cursorTheme('lime', 'Lime', 20, { cursorDefault: '...', cursorPointer: '...', cursorGrab: '...', cursorGrabbing: '...', cursorHelp: '...' }),
//     workSound('chime', 'Chime', 25, chimeSound, 'A little bell.'),
//
//     A generalTheme with a dark barBg MUST also set barText (and usually barTextMuted) - the top bar/bottom tabs'
//     text otherwise stays the default dark colour and becomes unreadable on a dark bar (see prestige/
//     poltergeist/starlight/jazz below for examples):
//     generalTheme('midnight', 'Midnight', 75, { barBg: 'rgb(16, 16, 24)', barText: '#eee8ff', barTextMuted: '#a79fc0', accent: '#8b5cf6' }),
//
// A theme item defaults to tier: 'standard' - pass 'special' or 'supporter' as the last argument to change it
// (see the examples further down). A workSound can take an array of files instead of one, for a click that
// cycles between several samples each time (a 'special'-tier thing - see 'medley' below).
//
// A boardTheme can also set `bgImage` (a CSS background-image value, usually another data: URI SVG like the
// cursors below) and two sounds - `hoverSound` / `clickSource` - which only the Terminal Board's own buttons use
// (ScheduleModal, the board tabs, Automate, Farewell, Delay). Leave them out and the board uses the same sounds
// as everything else, same as today.
//
// The colours each kind of theme can set are listed in THEME_PROPS just below. A misspelled property name is
// reported in the browser console while developing (so 'acent' can't silently do nothing).
//
//   - id:   short and unique within its list. It is saved in players' saves, so never rename one that has shipped.
//   - cost: Reputation. 0 means free and owned from the start (true for every 'default' item - each list needs
//           exactly one, at tier 'standard'). A tier:'supporter' item's cost is ignored (see TIERS above).
//   - The Shop draws a live preview of each theme from its colours, so there is nothing else to make. Cursor
//     themes preview as a little "hover to try it" swatch instead, since there's no colour swatch that shows a
//     cursor shape.
//
// Everything marked PLACEHOLDER is just there so the Shop has something to show: edit, replace or delete it.
//
// ─── BUNDLES ──────────────────────────────────────────────────────────────────────────────────────────────────
// A bundle groups one item from each of the five categories under a single theme, in the Shop's own "Bundles"
// tab. Every bundle below is a TEMPLATE: real structure, but placeholder content (recolours and reused sound
// files instead of real art/audio), so you can come back later and swap in the real thing piece by piece
// without having to touch the bundle mechanism itself. To finish a bundle: replace its pieces' colours/sounds
// in the five lists below (search for the bundle's id, e.g. "kitty"), or give a boardTheme piece a real bgImage
// and its own sounds the same way 'starlight' does above.
//
// A bundle is: export const SHOP_BUNDLES = [ { id, name, tier, blurb, items: { <category>: '<item id>', ... } } ]
//   - items: one item id per category, pointing at a real entry in the lists below (or an existing one - the
//     'starlight' bundle below reuses the Board theme already built earlier in this file rather than making a
//     second item with the same name).
//   - tier: 'special' (Reputation, like everything else here) or 'premium' (locked until the Supporter's Set
//     DLC - its pieces should then be tier:'supporter' themselves, the same locking TIERS already does). The one
//     'standard' bundle is Classic: every piece is the free default, so it is owned and equipped from the start.
//   - Each piece keeps its own Standard/Special/Supporter tag in its home category's tab; the bundle's own
//     tier badge ("Special"/"Premium") is a separate, bundle-level label shown only in the Bundles tab.
//   - Price: the sum of whichever pieces the player doesn't already own, minus 20% - see bundlePrice() in
//     utils/cosmetics.js. A fully-owned bundle has nothing left to buy, so the Shop shows "Equip all" instead.
// ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
import workClickSound from '../assets/sounds/workClickSound.mp3'
import clickSound3 from '../assets/sounds/click_sound_3.mp3'
import hoverSoundAsset from '../assets/sounds/hoverSound.mp3'
import poltergeist1 from '../assets/work-click-sounds/poltergeist1.mp3'
import poltergeist2 from '../assets/work-click-sounds/poltergeist2.mp3'
import poltergeist3 from '../assets/work-click-sounds/poltergeist3.mp3'
import poltergeist4 from '../assets/work-click-sounds/poltergeist4.mp3'
import poltergeist5 from '../assets/work-click-sounds/poltergeist5.mp3'
import kitty1 from '../assets/work-click-sounds/kitty1.mp3'
import kitty2 from '../assets/work-click-sounds/kitty2.mp3'
import kitty3 from '../assets/work-click-sounds/kitty3.mp3'
import kitty4 from '../assets/work-click-sounds/kitty4.mp3'
import kitty5 from '../assets/work-click-sounds/kitty5.mp3'
import fairy1 from '../assets/work-click-sounds/fairy1.mp3'
import fairy2 from '../assets/work-click-sounds/fairy2.mp3'
import fairy3 from '../assets/work-click-sounds/fairy3.mp3'
import fairy4 from '../assets/work-click-sounds/fairy4.mp3'
import pirate1 from '../assets/work-click-sounds/pirate1.mp3'
import pirate2 from '../assets/work-click-sounds/pirate2.mp3'
import pirate3 from '../assets/work-click-sounds/pirate3.mp3'
import pirate4 from '../assets/work-click-sounds/pirate4.mp3'
import classicOpeningAudio from '../assets/sounds/openingAudio.mp3'
import kittyOpening from '../assets/opening-intros/kitty.mp3'
import fairyOpening from '../assets/opening-intros/fairy.mp3'
import poltergeistOpening from '../assets/opening-intros/poltergeist.mp3'
import pirateOpening from '../assets/opening-intros/pirate.mp3'
import princessOpening from '../assets/opening-intros/princess.mp3'
import jazzOpening from '../assets/opening-intros/jazz.mp3'
import playroomOpening from '../assets/opening-intros/playtime.mp3'
import starlightOpening from '../assets/opening-intros/starlight.mp3'
import duckOpening from '../assets/opening-intros/duck.mp3'
import woofOpening from '../assets/opening-intros/woof.mp3'
import oceanOpening from '../assets/opening-intros/ocean.mp3'
import rockstarOpening from '../assets/opening-intros/rockstar.mp3'
import westernOpening from '../assets/opening-intros/western.mp3'
import paradiseOpening from '../assets/opening-intros/paradise.mp3'
import wartimeOpening from '../assets/opening-intros/wartime.mp3'
import gingerbreadOpening from '../assets/opening-intros/gingerbread.mp3'
import dystopiaOpening from '../assets/opening-intros/dystopia.mp3'
import auroraOpening from '../assets/opening-intros/aurora.mp3'
import circusOpening from '../assets/opening-intros/circus.mp3'
import cloverOpening from '../assets/opening-intros/clover.mp3'
import greenhouseOpening from '../assets/opening-intros/greenhouse.mp3'
import princess1 from '../assets/work-click-sounds/princess1.mp3'
import princess2 from '../assets/work-click-sounds/princess2.mp3'
import princess3 from '../assets/work-click-sounds/princess3.mp3'
import princess4 from '../assets/work-click-sounds/princess4.mp3'
import playroom1 from '../assets/work-click-sounds/playroom1.mp3'
import playroom2 from '../assets/work-click-sounds/playroom2.mp3'
import playroom3 from '../assets/work-click-sounds/playroom3.mp3'
import playroom4 from '../assets/work-click-sounds/playroom4.mp3'
import playroom5 from '../assets/work-click-sounds/playroom5.mp3'
import duck1 from '../assets/work-click-sounds/duck1.mp3'
import duck2 from '../assets/work-click-sounds/duck2.mp3'
import duck3 from '../assets/work-click-sounds/duck3.mp3'
import jazz1 from '../assets/work-click-sounds/jazz1.mp3'
import jazz2 from '../assets/work-click-sounds/jazz2.mp3'
import jazz3 from '../assets/work-click-sounds/jazz3.mp3'
import jazz4 from '../assets/work-click-sounds/jazz4.mp3'
import jazz5 from '../assets/work-click-sounds/jazz5.mp3'
import starlight1 from '../assets/work-click-sounds/starlight1.mp3'
import starlight2 from '../assets/work-click-sounds/starlight2.mp3'
import starlight3 from '../assets/work-click-sounds/starlight3.mp3'
import starlight4 from '../assets/work-click-sounds/starlight4.mp3'
import starlight5 from '../assets/work-click-sounds/starlight5.mp3'
import ocean1 from '../assets/work-click-sounds/ocean1.mp3'
import ocean2 from '../assets/work-click-sounds/ocean2.mp3'
import ocean3 from '../assets/work-click-sounds/ocean3.mp3'
import ocean4 from '../assets/work-click-sounds/ocean4.mp3'
import ocean5 from '../assets/work-click-sounds/ocean5.mp3'
import woof1 from '../assets/work-click-sounds/woof1.mp3'
import woof2 from '../assets/work-click-sounds/woof2.mp3'
import woof3 from '../assets/work-click-sounds/woof3.mp3'
import woof4 from '../assets/work-click-sounds/woof4.mp3'
import woof5 from '../assets/work-click-sounds/woof5.mp3'
import rockstar1 from '../assets/work-click-sounds/rockstar1.mp3'
import rockstar2 from '../assets/work-click-sounds/rockstar2.mp3'
import rockstar3 from '../assets/work-click-sounds/rockstar3.mp3'
import rockstar4 from '../assets/work-click-sounds/rockstar4.mp3'
import rockstar5 from '../assets/work-click-sounds/rockstar5.mp3'
import rockstar6 from '../assets/work-click-sounds/rockstar6.mp3'
import western1 from '../assets/work-click-sounds/western1.mp3'
import western2 from '../assets/work-click-sounds/western2.mp3'
import western3 from '../assets/work-click-sounds/western3.mp3'
import western4 from '../assets/work-click-sounds/western4.mp3'
import western5 from '../assets/work-click-sounds/western5.mp3'
import paradise1 from '../assets/work-click-sounds/paradise1.mp3'
import paradise2 from '../assets/work-click-sounds/paradise2.mp3'
import paradise3 from '../assets/work-click-sounds/paradise3.mp3'
import paradise4 from '../assets/work-click-sounds/paradise4.mp3'
import paradise5 from '../assets/work-click-sounds/paradise5.mp3'
import wartime1 from '../assets/work-click-sounds/wartime1.mp3'
import wartime2 from '../assets/work-click-sounds/wartime2.mp3'
import wartime3 from '../assets/work-click-sounds/wartime3.mp3'
import wartime4 from '../assets/work-click-sounds/wartime4.mp3'
import wartime5 from '../assets/work-click-sounds/wartime5.mp3'
import wartime7 from '../assets/work-click-sounds/wartime7.mp3'
import gingerbread1 from '../assets/work-click-sounds/gingerbread1.mp3'
import gingerbread2 from '../assets/work-click-sounds/gingerbread2.mp3'
import gingerbread3 from '../assets/work-click-sounds/gingerbread3.mp3'
import gingerbread4 from '../assets/work-click-sounds/gingerbread4.mp3'
import gingerbread5 from '../assets/work-click-sounds/gingerbread5.mp3'
import dystopia1 from '../assets/work-click-sounds/dystopia1.mp3'
import dystopia2 from '../assets/work-click-sounds/dystopia2.mp3'
import dystopia3 from '../assets/work-click-sounds/dystopia3.mp3'
import dystopia4 from '../assets/work-click-sounds/dystopia4.mp3'
import dystopia5 from '../assets/work-click-sounds/dystopia5.mp3'
import aurora1 from '../assets/work-click-sounds/aurora1.mp3'
import aurora2 from '../assets/work-click-sounds/aurora2.mp3'
import aurora3 from '../assets/work-click-sounds/aurora3.mp3'
import aurora4 from '../assets/work-click-sounds/aurora4.mp3'
import aurora5 from '../assets/work-click-sounds/aurora5.mp3'
import circus1 from '../assets/work-click-sounds/circus1.mp3'
import circus2 from '../assets/work-click-sounds/circus2.mp3'
import circus3 from '../assets/work-click-sounds/circus3.mp3'
import circus4 from '../assets/work-click-sounds/circus4.mp3'
import circus5 from '../assets/work-click-sounds/circus5.mp3'
import clover1 from '../assets/work-click-sounds/clover1.mp3'
import clover2 from '../assets/work-click-sounds/clover2.mp3'
import clover3 from '../assets/work-click-sounds/clover3.mp3'
import greenhouse1 from '../assets/work-click-sounds/greenhouse1.mp3'
import greenhouse2 from '../assets/work-click-sounds/greenhouse2.mp3'
import greenhouse3 from '../assets/work-click-sounds/greenhouse3.mp3'
import greenhouse4 from '../assets/work-click-sounds/greenhouse4.mp3'
// Each theme photo ships as two pre-resized files rather than one full-resolution original scaled down by the
// browser: a small one for the Shop's own little cards (shop/, ~480px wide) and a bigger one for the Terminal
// Board's full-bleed, heavily-dimmed background (board/, ~1600px wide) - both already sharp at the size they're
// actually shown at, so the Shop no longer has to download a multi-megabyte photo just to paint a 200px-wide card.
import fairyThemePicShop from '../assets/theme-pics/shop/fairy.jpg'
import fairyThemePicBoard from '../assets/theme-pics/board/fairy.jpg'
import poltergeistThemePicShop from '../assets/theme-pics/shop/poltergeist.jpg'
import poltergeistThemePicBoard from '../assets/theme-pics/board/poltergeist.jpg'
import kittyThemePicShop from '../assets/theme-pics/shop/kitty.jpg'
import kittyThemePicBoard from '../assets/theme-pics/board/kitty.jpg'
import playroomThemePicShop from '../assets/theme-pics/shop/playroom.jpg'
import playroomThemePicBoard from '../assets/theme-pics/board/playroom.jpg'
import starlightThemePicShop from '../assets/theme-pics/shop/starlight.jpg'
import starlightThemePicBoard from '../assets/theme-pics/board/starlight.jpg'
import buccaneerThemePicShop from '../assets/theme-pics/shop/buccaneer.jpg'
import buccaneerThemePicBoard from '../assets/theme-pics/board/buccaneer.jpg'
import jazzThemePicShop from '../assets/theme-pics/shop/jazz.jpg'
import jazzThemePicBoard from '../assets/theme-pics/board/jazz.jpg'
import duckThemePicShop from '../assets/theme-pics/shop/duck.jpg'
import duckThemePicBoard from '../assets/theme-pics/board/duck.jpg'
import princessThemePicShop from '../assets/theme-pics/shop/princess.jpg'
import princessThemePicBoard from '../assets/theme-pics/board/princess.jpg'
import woofThemePicShop from '../assets/theme-pics/shop/woof.jpg'
import woofThemePicBoard from '../assets/theme-pics/board/woof.jpg'
import oceanThemePicShop from '../assets/theme-pics/shop/ocean.jpg'
import oceanThemePicBoard from '../assets/theme-pics/board/ocean.jpg'
import rockstarThemePicShop from '../assets/theme-pics/shop/rockstar.jpg'
import rockstarThemePicBoard from '../assets/theme-pics/board/rockstar.jpg'
import westernThemePicShop from '../assets/theme-pics/shop/western.jpg'
import westernThemePicBoard from '../assets/theme-pics/board/western.jpg'
import paradiseThemePicShop from '../assets/theme-pics/shop/paradise.jpg'
import paradiseThemePicBoard from '../assets/theme-pics/board/paradise.jpg'
import wartimeThemePicShop from '../assets/theme-pics/shop/wartime.jpg'
import wartimeThemePicBoard from '../assets/theme-pics/board/wartime.jpg'
import gingerbreadThemePicShop from '../assets/theme-pics/shop/gingerbread.jpg'
import gingerbreadThemePicBoard from '../assets/theme-pics/board/gingerbread.jpg'
import dystopiaThemePicShop from '../assets/theme-pics/shop/dystopia.jpg'
import dystopiaThemePicBoard from '../assets/theme-pics/board/dystopia.jpg'
import auroraThemePicShop from '../assets/theme-pics/shop/aurora.jpg'
import auroraThemePicBoard from '../assets/theme-pics/board/aurora.jpg'
import circusThemePicShop from '../assets/theme-pics/shop/circus.jpg'
import circusThemePicBoard from '../assets/theme-pics/board/circus.jpg'
import cloverThemePicShop from '../assets/theme-pics/shop/clover.jpg'
import cloverThemePicBoard from '../assets/theme-pics/board/clover.jpg'
import greenhouseThemePicShop from '../assets/theme-pics/shop/greenhouse.jpg'
import greenhouseThemePicBoard from '../assets/theme-pics/board/greenhouse.jpg'

// THEMES MADE BEFORE THEIR FILES. Zen, Arcade, Disco, Safari, Hieroglyph, Dino, Midnight, Patriot, Varsity, Prix,
// Catwalk, Stucco, Parlour, Scholar, Harvest, Locomotive, Prosperity and Utopia are built in full below, but their
// sounds and photo come later. Their files are looked for rather than imported (an import of a missing file stops the
// game building), and each theme stays out of the Shop - every piece, and its bundle - until it has all three: a work
// click or more (work-click-sounds/zen1.mp3, zen2.mp3...), its opening (opening-intros/zen.mp3) and its photo
// (theme-pics/board/zen.jpg; the small theme-pics/shop/zen.jpg is optional and falls back to the big one). It then
// shows up by itself, with nothing here to change.
const UPCOMING_THEME_FILES = import.meta.glob([
    '../assets/work-click-sounds/{zen,arcade,disco,safari,hieroglyph,dino,midnight,patriot,varsity,prix,catwalk,stucco,parlour,scholar,harvest,locomotive,prosperity,utopia}*.mp3',
    '../assets/opening-intros/{zen,arcade,disco,safari,hieroglyph,dino,midnight,patriot,varsity,prix,catwalk,stucco,parlour,scholar,harvest,locomotive,prosperity,utopia}.mp3',
    '../assets/theme-pics/{board,shop}/{zen,arcade,disco,safari,hieroglyph,dino,midnight,patriot,varsity,prix,catwalk,stucco,parlour,scholar,harvest,locomotive,prosperity,utopia}.jpg',
], { eager: true, import: 'default' })
const UPCOMING_THEME_IDS = ['zen', 'arcade', 'disco', 'safari', 'hieroglyph', 'dino', 'midnight', 'patriot', 'varsity', 'prix', 'catwalk', 'stucco', 'parlour', 'scholar', 'harvest', 'locomotive', 'prosperity', 'utopia']
// One theme's files, from those found (or a list given, for the tests), and whether it has all it needs to go on sale
export function upcomingThemeFiles(id, files = UPCOMING_THEME_FILES) {
    const paths = Object.keys(files)
    const at = end => files[paths.find(k => k.endsWith(end))]
    const clicks = paths.filter(k => new RegExp(`/work-click-sounds/${id}\\d*\\.mp3$`).test(k))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map(k => files[k])
    const opening = at(`/opening-intros/${id}.mp3`)
    const board = at(`/theme-pics/board/${id}.jpg`)
    const shop = at(`/theme-pics/shop/${id}.jpg`) || board
    return { clicks, opening, board, shop, ready: clicks.length > 0 && !!opening && !!board }
}
const READY_UPCOMING = UPCOMING_THEME_IDS.filter(id => upcomingThemeFiles(id).ready)
const upcomingPics = size => Object.fromEntries(READY_UPCOMING.map(id => [id, upcomingThemeFiles(id)[size]]))

// A theme's photo, shown dimmed in the background of every Shop card for that theme (work click, opening audio,
// board/Hyper-Link/general theme, cursor...) and, once its General theme is equipped, as the Terminal Board's own
// background image too (see applyCosmetics() in utils/cosmetics.js) - in front of whatever Board theme the
// player has equipped, since it's the General theme that owns the photo. Keyed by the same id every piece of
// that bundle shares. Add an entry here (both sizes - see the import comment above) as each theme's photo comes
// in - nothing else needs to change.
export const THEME_PICS = {
    fairy: fairyThemePicShop,
    poltergeist: poltergeistThemePicShop,
    kitty: kittyThemePicShop,
    playroom: playroomThemePicShop,
    starlight: starlightThemePicShop,
    buccaneer: buccaneerThemePicShop,
    jazz: jazzThemePicShop,
    duck: duckThemePicShop,
    princess: princessThemePicShop,
    woof: woofThemePicShop,
    ocean: oceanThemePicShop,
    rockstar: rockstarThemePicShop,
    western: westernThemePicShop,
    paradise: paradiseThemePicShop,
    wartime: wartimeThemePicShop,
    gingerbread: gingerbreadThemePicShop,
    dystopia: dystopiaThemePicShop,
    aurora: auroraThemePicShop,
    circus: circusThemePicShop,
    clover: cloverThemePicShop,
    greenhouse: greenhouseThemePicShop,
    ...upcomingPics('shop'),
}

// The bigger variant of the same photos, used only for the Terminal Board's own background (see applyCosmetics()
// in utils/cosmetics.js) - same keys as THEME_PICS above.
export const THEME_PICS_BOARD = {
    fairy: fairyThemePicBoard,
    poltergeist: poltergeistThemePicBoard,
    kitty: kittyThemePicBoard,
    playroom: playroomThemePicBoard,
    starlight: starlightThemePicBoard,
    buccaneer: buccaneerThemePicBoard,
    jazz: jazzThemePicBoard,
    duck: duckThemePicBoard,
    princess: princessThemePicBoard,
    woof: woofThemePicBoard,
    ocean: oceanThemePicBoard,
    rockstar: rockstarThemePicBoard,
    western: westernThemePicBoard,
    paradise: paradiseThemePicBoard,
    wartime: wartimeThemePicBoard,
    gingerbread: gingerbreadThemePicBoard,
    dystopia: dystopiaThemePicBoard,
    aurora: auroraThemePicBoard,
    circus: circusThemePicBoard,
    clover: cloverThemePicBoard,
    greenhouse: greenhouseThemePicBoard,
    ...upcomingPics('board'),
}

// The themes the Shop spotlights each month - two each month, the first the main one - in a "Featured" group at the
// top of every category tab and with a Featured tag in Bundles (ShopModal.jsx), each with the short line shown under the
// "★ Featured" heading. They change by themselves at midnight on the 1st, by the player's own clock. A theme that isn't
// finished yet (no bundle of that id in SHOP_BUNDLES below, so nothing to show on every tab: Midnight, Patriot and
// Varsity until their files are in) is left out, and joins its month the moment its bundle exists. One line per month,
// January first.
const FEATURED_BY_MONTH = [
    [{ id: 'aurora', tagline: 'Light up the long winter nights ✨' },             // January: winter
        { id: 'midnight', tagline: 'Ring in the New Year 🥂' }],                   //   and New Year's Eve
    [{ id: 'princess', tagline: 'Fall in love with your terminal 💕' },           // February: Valentine's Day
        { id: 'prosperity', tagline: 'Happy Lunar New Year 🧧' }],                 //   and Lunar New Year
    [{ id: 'clover', tagline: 'Feeling lucky? 🍀' },                              // March: St Patrick's Day
        { id: 'catwalk', tagline: 'Fashion week season 👠' }],                     //   and the spring fashion weeks
    [{ id: 'circus', tagline: 'Roll up, roll up, the fools are in town! 🤡' },    // April: April Fools
        { id: 'duck', tagline: 'Just hatched for Easter 🐣' }],                    //   and Easter
    [{ id: 'greenhouse', tagline: 'Everything is blooming 🌱' },                  // May: spring
        { id: 'fairy', tagline: 'Fairies at the bottom of the garden 🌸' }],       //   and May Day blossom
    [{ id: 'ocean', tagline: 'Summer holidays are on the horizon 🌊' },          // June: warming up to summer
        { id: 'parlour', tagline: 'Ice cream weather 🍦' }],                        //   and ice cream weather
    [{ id: 'paradise', tagline: 'Out of office, into paradise 🌺' },              // July: summer holidays
        { id: 'patriot', tagline: 'Happy 4th of July! 🎆' }],                      //   and Independence Day
    [{ id: 'rockstar', tagline: "It's festival season 🎸" },                      // August: summer concerts
        { id: 'woof', tagline: 'The dog days of summer 🐶' }],                      //   and the dog days (International Dog Day, the 26th)
    [{ id: 'playroom', tagline: 'Back to school! ✏️' },                           // September: back to school
        { id: 'varsity', tagline: 'Game day is back 🏈' }],                        //   and the college football season
    [{ id: 'poltergeist', tagline: 'Spooky season is here 👻' },                  // October: Halloween
        { id: 'harvest', tagline: 'Crunchy leaves and cosy mugs 🍂' }],            //   and autumn
    [{ id: 'scholar', tagline: 'Dark nights and a good book 📚' },                // November: dark nights
        { id: 'jazz', tagline: 'Cosy up for autumn 🎷' }],                         //   and cosy evenings in
    [{ id: 'gingerbread', tagline: 'Deck your terminal for the holidays! 🎄' },   // December: Christmas
        { id: 'starlight', tagline: 'The longest night of the year 🌟' }],          //   and the winter solstice
]

// This month's featured themes, [{ id, tagline }, ...]: those of them ready (empty when none is)
export function getFeaturedThemes(date = new Date()) {
    return (FEATURED_BY_MONTH[date.getMonth()] || []).filter(pick => SHOP_BUNDLES.some(b => b.id === pick.id))
}

// The first of them, or null
export function getFeaturedTheme(date = new Date()) {
    return getFeaturedThemes(date)[0] || null
}

// Listed alphabetically by name, so the sidebar order matches what the player reads top to bottom -
// Bundles is appended separately in ShopModal and stays last, since it isn't really a category of its own.
export const SHOP_CATEGORIES = [
    { id: 'boardTheme', name: 'Board themes', blurb: 'The Terminal Board\'s lettering, and the picture on its button.' },
    { id: 'cursorTheme', name: 'Cursors', blurb: 'The pointer, arrow and drag cursors.' },
    { id: 'generalTheme', name: 'General themes', blurb: 'The top and bottom bars, ticker, Work button and route colours.' },
    { id: 'hyperLinkTheme', name: 'Hyper-Link themes', blurb: 'The look of the Hyper-Link phone.' },
    { id: 'openingAudio', name: 'Opening audios', blurb: "The sound that plays when you step into the terminal." },
    { id: 'workSound', name: 'Work sounds', blurb: 'The sound the Work button makes.' },
]

// The order tiers are grouped and labelled in the Shop.
export const TIERS = [
    { id: 'standard', name: 'Standard' },
    { id: 'special', name: 'Special' },
    { id: 'supporter', name: 'Supporter' },
]

// What each theme property changes. For each kind of theme: property name → the CSS variable the game's stylesheets
// read, and the colour (or, for cursors, the cursor image) it has when no theme changes it - the same as the
// fallback written in the CSS it belongs to, so a theme that doesn't set a property is pixel-identical to today.
export const THEME_PROPS = {
    generalTheme: {
        barBg:        { cssVar: '--ui-bar-bg',    default: 'rgb(255, 240, 224)', note: 'top bar and bottom tabs' },
        barText:      { cssVar: '--ui-bar-text',       default: '#111',  note: 'terminal name and top-bar readouts (time/rank/balance/reputation) and bottom-tab labels - set this alongside a dark barBg so the text stays readable' },
        barTextMuted: { cssVar: '--ui-bar-text-muted', default: '#666',  note: 'the softer home-city line under the terminal name - set alongside barText for a dark barBg' },
        accent:       { cssVar: '--ui-accent',    default: '#f5a623',            note: 'Work button, tab hover, board button, Shop buttons' },
        tickerBg:     { cssVar: '--ticker-bg',    default: '#0a0a0a',            note: 'ticker bar background' },
        tickerText:   { cssVar: '--ticker-text',  default: '#f5a623',            note: 'ticker bar text and top line' },
        departureArc: { cssVar: '--arc-departure', default: '#f5a623',           note: 'globe routes for departures (#rrggbb)' },
        arrivalArc:   { cssVar: '--arc-arrival',   default: '#4fc3f7',           note: 'globe routes for arrivals (#rrggbb)' },
    },
    boardTheme: {
        accent:       { cssVar: '--board-accent',    default: '#f5a623',  note: 'Terminal Board lettering, borders and highlights' },
        bgImage:      { cssVar: '--board-bg-image',  default: 'none',     note: 'background image behind the board (a data: URI, or none). Always shown under a dark scrim, so any image stays readable.' },
    },
    hyperLinkTheme: {
        accent:       { cssVar: '--hl-accent',      default: '#f5a623',          note: 'Hyper-Link header, buttons and highlights' },
        accentDark:   { cssVar: '--hl-accent-dark', default: '#e8941a',          note: 'the darker end of the Hyper-Link header gradient' },
    },
    cursorTheme: {
        cursorDefault:  { cssVar: '--cursor-default',  note: 'the ordinary arrow',
            default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffd86b'/%3E%3Cstop offset='1' stop-color='%23f5a623'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M1.7 1.0 L1.7 1.0 L1.6 1.1 L1.4 1.1 L1.2 1.3 L1.1 1.5 L1.1 1.6 L1.0 1.6 L1.0 1.7 L1.0 1.8 L1.0 18.6 L1.0 18.8 L1.0 18.8 L1.1 19.0 L1.2 19.1 L1.4 19.3 L1.5 19.3 L1.6 19.3 L1.7 19.4 L1.8 19.4 L2.0 19.4 L2.2 19.4 L2.4 19.3 L2.5 19.2 L2.7 19.0 L3.2 18.6 L3.4 18.4 L3.5 18.3 L5.5 16.5 L5.6 16.5 L5.6 16.6 L5.6 16.7 L5.7 16.8 L5.7 16.8 L5.7 16.9 L5.7 16.9 L5.8 17.0 L5.8 17.0 L5.8 17.1 L5.8 17.1 L5.9 17.2 L5.9 17.2 L6.0 17.6 L6.0 17.6 L6.1 17.7 L6.1 17.7 L6.1 17.8 L6.1 17.8 L6.2 17.9 L6.2 17.9 L6.2 18.1 L6.2 18.1 L6.3 18.2 L6.3 18.2 L6.4 18.4 L6.4 18.4 L6.4 18.5 L6.5 18.6 L6.5 18.7 L6.5 18.7 L6.6 18.9 L6.6 19.1 L6.7 19.1 L6.7 19.2 L6.8 19.3 L6.8 19.3 L6.8 19.5 L6.8 19.5 L6.9 19.6 L6.9 19.7 L6.9 19.7 L6.9 19.7 L7.0 19.8 L7.0 19.9 L7.1 20.0 L7.1 20.0 L7.1 20.1 L7.1 20.2 L7.1 20.2 L7.1 20.2 L7.2 20.3 L7.2 20.4 L7.3 20.5 L7.3 20.6 L7.3 20.6 L7.3 20.7 L7.4 20.8 L7.5 21.0 L7.5 21.0 L7.5 21.1 L7.5 21.1 L7.5 21.2 L7.6 21.2 L7.6 21.4 L7.7 21.4 L7.7 21.5 L7.7 21.5 L7.7 21.6 L7.7 21.6 L7.7 21.7 L7.8 21.9 L7.8 21.9 L7.9 22.1 L7.9 22.1 L8.0 22.3 L8.0 22.3 L8.2 22.7 L8.3 22.8 L8.5 23.0 L8.6 23.0 L8.6 23.0 L8.9 23.0 L8.9 23.0 L9.0 23.0 L9.1 22.9 L9.1 22.9 L9.3 22.8 L9.3 22.8 L9.5 22.7 L9.5 22.7 L9.6 22.7 L9.6 22.7 L9.8 22.6 L9.9 22.6 L10.0 22.5 L10.0 22.5 L10.1 22.5 L10.1 22.5 L10.5 22.3 L10.5 22.3 L10.6 22.3 L10.6 22.3 L10.7 22.2 L10.9 22.1 L11.0 22.1 L11.0 22.1 L11.1 22.1 L11.1 22.1 L12.0 21.7 L12.1 21.5 L12.2 21.4 L12.3 21.3 L12.3 21.3 L12.3 21.2 L12.3 21.2 L12.3 21.0 L12.2 20.8 L12.2 20.8 L12.2 20.6 L12.1 20.6 L12.1 20.5 L12.1 20.4 L12.1 20.4 L12.0 20.3 L12.0 20.2 L12.0 20.1 L12.0 20.1 L11.9 20.0 L11.9 20.0 L11.9 20.0 L11.8 19.8 L11.8 19.8 L11.8 19.7 L11.7 19.5 L11.7 19.5 L11.6 19.3 L11.6 19.3 L11.6 19.2 L11.6 19.2 L11.5 19.1 L11.5 19.1 L11.5 19.0 L11.5 19.0 L11.4 18.8 L11.4 18.8 L11.3 18.7 L11.3 18.7 L11.3 18.6 L11.3 18.6 L11.3 18.5 L11.3 18.5 L11.2 18.3 L11.2 18.3 L11.1 18.1 L11.1 18.1 L11.1 18.0 L11.0 18.0 L11.0 17.9 L11.0 17.9 L11.0 17.8 L11.0 17.8 L10.9 17.7 L10.9 17.7 L10.8 17.5 L10.8 17.5 L10.8 17.4 L10.8 17.4 L10.7 17.2 L10.7 17.0 L10.6 17.0 L10.6 16.9 L10.6 16.9 L10.6 16.8 L10.5 16.8 L10.5 16.6 L10.4 16.6 L10.4 16.5 L10.4 16.4 L10.3 16.2 L10.3 16.2 L10.3 16.1 L10.2 16.1 L10.2 16.0 L10.2 16.0 L10.2 15.9 L10.1 15.8 L10.1 15.7 L10.0 15.6 L10.0 15.5 L9.9 15.3 L9.9 15.3 L9.9 15.3 L9.9 15.2 L9.8 15.0 L9.8 14.9 L13.8 14.9 L14.0 14.9 L14.3 14.8 L14.4 14.7 L14.5 14.6 L14.6 14.4 L14.7 14.3 L14.7 14.1 L14.7 13.9 L14.7 13.7 L14.6 13.6 L14.4 13.3 L2.5 1.2 L2.3 1.1 L2.2 1.0 L2.1 1.0 L2.1 1.0Z' fill='url(%23g)'/%3E%3Cpath d='M1.7 1.0 L1.7 1.0 L1.6 1.1 L1.4 1.1 L1.2 1.3 L1.1 1.5 L1.1 1.6 L1.0 1.6 L1.0 1.7 L1.0 1.8 L1.0 18.6 L1.0 18.8 L1.0 18.8 L1.1 19.0 L1.2 19.1 L1.4 19.3 L1.5 19.3 L1.6 19.3 L1.7 19.4 L1.8 19.4 L2.0 19.4 L2.2 19.4 L2.4 19.3 L2.5 19.2 L2.7 19.0 L3.2 18.6 L3.4 18.4 L3.5 18.3 L5.5 16.5 L5.6 16.5 L5.6 16.6 L5.6 16.7 L5.7 16.8 L5.7 16.8 L5.7 16.9 L5.7 16.9 L5.8 17.0 L5.8 17.0 L5.8 17.1 L5.8 17.1 L5.9 17.2 L5.9 17.2 L6.0 17.6 L6.0 17.6 L6.1 17.7 L6.1 17.7 L6.1 17.8 L6.1 17.8 L6.2 17.9 L6.2 17.9 L6.2 18.1 L6.2 18.1 L6.3 18.2 L6.3 18.2 L6.4 18.4 L6.4 18.4 L6.4 18.5 L6.5 18.6 L6.5 18.7 L6.5 18.7 L6.6 18.9 L6.6 19.1 L6.7 19.1 L6.7 19.2 L6.8 19.3 L6.8 19.3 L6.8 19.5 L6.8 19.5 L6.9 19.6 L6.9 19.7 L6.9 19.7 L6.9 19.7 L7.0 19.8 L7.0 19.9 L7.1 20.0 L7.1 20.0 L7.1 20.1 L7.1 20.2 L7.1 20.2 L7.1 20.2 L7.2 20.3 L7.2 20.4 L7.3 20.5 L7.3 20.6 L7.3 20.6 L7.3 20.7 L7.4 20.8 L7.5 21.0 L7.5 21.0 L7.5 21.1 L7.5 21.1 L7.5 21.2 L7.6 21.2 L7.6 21.4 L7.7 21.4 L7.7 21.5 L7.7 21.5 L7.7 21.6 L7.7 21.6 L7.7 21.7 L7.8 21.9 L7.8 21.9 L7.9 22.1 L7.9 22.1 L8.0 22.3 L8.0 22.3 L8.2 22.7 L8.3 22.8 L8.5 23.0 L8.6 23.0 L8.6 23.0 L8.9 23.0 L8.9 23.0 L9.0 23.0 L9.1 22.9 L9.1 22.9 L9.3 22.8 L9.3 22.8 L9.5 22.7 L9.5 22.7 L9.6 22.7 L9.6 22.7 L9.8 22.6 L9.9 22.6 L10.0 22.5 L10.0 22.5 L10.1 22.5 L10.1 22.5 L10.5 22.3 L10.5 22.3 L10.6 22.3 L10.6 22.3 L10.7 22.2 L10.9 22.1 L11.0 22.1 L11.0 22.1 L11.1 22.1 L11.1 22.1 L12.0 21.7 L12.1 21.5 L12.2 21.4 L12.3 21.3 L12.3 21.3 L12.3 21.2 L12.3 21.2 L12.3 21.0 L12.2 20.8 L12.2 20.8 L12.2 20.6 L12.1 20.6 L12.1 20.5 L12.1 20.4 L12.1 20.4 L12.0 20.3 L12.0 20.2 L12.0 20.1 L12.0 20.1 L11.9 20.0 L11.9 20.0 L11.9 20.0 L11.8 19.8 L11.8 19.8 L11.8 19.7 L11.7 19.5 L11.7 19.5 L11.6 19.3 L11.6 19.3 L11.6 19.2 L11.6 19.2 L11.5 19.1 L11.5 19.1 L11.5 19.0 L11.5 19.0 L11.4 18.8 L11.4 18.8 L11.3 18.7 L11.3 18.7 L11.3 18.6 L11.3 18.6 L11.3 18.5 L11.3 18.5 L11.2 18.3 L11.2 18.3 L11.1 18.1 L11.1 18.1 L11.1 18.0 L11.0 18.0 L11.0 17.9 L11.0 17.9 L11.0 17.8 L11.0 17.8 L10.9 17.7 L10.9 17.7 L10.8 17.5 L10.8 17.5 L10.8 17.4 L10.8 17.4 L10.7 17.2 L10.7 17.0 L10.6 17.0 L10.6 16.9 L10.6 16.9 L10.6 16.8 L10.5 16.8 L10.5 16.6 L10.4 16.6 L10.4 16.5 L10.4 16.4 L10.3 16.2 L10.3 16.2 L10.3 16.1 L10.2 16.1 L10.2 16.0 L10.2 16.0 L10.2 15.9 L10.1 15.8 L10.1 15.7 L10.0 15.6 L10.0 15.5 L9.9 15.3 L9.9 15.3 L9.9 15.3 L9.9 15.2 L9.8 15.0 L9.8 14.9 L13.8 14.9 L14.0 14.9 L14.3 14.8 L14.4 14.7 L14.5 14.6 L14.6 14.4 L14.7 14.3 L14.7 14.1 L14.7 13.9 L14.7 13.7 L14.6 13.6 L14.4 13.3 L2.5 1.2 L2.3 1.1 L2.2 1.0 L2.1 1.0 L2.1 1.0ZM2.4 3.1 L12.7 13.5 L12.7 13.6 L8.6 13.6 L8.5 13.6 L8.3 13.7 L8.2 13.8 L8.1 14.0 L8.1 14.1 L8.1 14.3 L8.1 14.5 L8.2 14.8 L8.2 14.8 L8.3 14.9 L8.3 15.0 L8.4 15.1 L8.4 15.1 L8.4 15.3 L8.5 15.4 L8.5 15.5 L8.5 15.5 L8.6 15.6 L8.6 15.6 L8.6 15.7 L8.7 15.8 L8.7 15.9 L8.7 15.9 L8.7 16.0 L8.7 16.1 L8.8 16.1 L8.8 16.1 L8.8 16.2 L8.8 16.3 L8.9 16.3 L8.9 16.4 L9.0 16.5 L9.0 16.5 L9.0 16.7 L9.0 16.7 L9.1 16.8 L9.1 16.9 L9.1 16.9 L9.1 16.9 L9.2 17.0 L9.2 17.1 L9.2 17.2 L9.3 17.3 L9.5 17.7 L9.5 17.8 L9.5 17.8 L9.5 17.9 L9.6 17.9 L9.6 18.0 L9.6 18.0 L9.6 18.1 L9.6 18.1 L9.6 18.2 L9.7 18.2 L9.7 18.3 L9.7 18.3 L9.7 18.4 L9.8 18.6 L9.8 18.6 L10.1 19.2 L10.1 19.2 L10.1 19.3 L10.1 19.3 L10.2 19.5 L10.2 19.5 L10.3 19.6 L10.3 19.8 L10.4 19.9 L10.4 19.9 L10.4 20.0 L10.4 20.0 L10.5 20.1 L10.5 20.1 L10.5 20.3 L10.5 20.3 L10.6 20.4 L10.6 20.4 L10.6 20.5 L10.6 20.5 L10.7 20.6 L10.7 20.6 L10.7 20.7 L10.7 20.7 L10.7 20.7 L10.6 20.8 L10.6 20.8 L10.4 20.9 L10.4 20.9 L10.2 20.9 L10.2 20.9 L10.1 21.0 L10.1 21.0 L10.0 21.1 L9.9 21.1 L9.7 21.2 L9.7 21.2 L9.6 21.2 L9.6 21.2 L9.6 21.2 L9.3 21.3 L9.2 21.4 L9.2 21.4 L9.2 21.4 L9.1 21.4 L9.1 21.3 L9.1 21.3 L9.0 21.1 L8.9 20.9 L8.9 20.9 L8.9 20.9 L8.9 20.8 L8.9 20.8 L8.8 20.7 L8.8 20.7 L8.7 20.5 L8.7 20.5 L8.7 20.4 L8.7 20.3 L8.6 20.3 L8.6 20.2 L8.6 20.2 L8.6 20.1 L8.5 20.0 L8.5 19.9 L8.5 19.9 L8.5 19.8 L8.4 19.8 L8.4 19.7 L8.4 19.7 L8.4 19.6 L8.3 19.5 L8.3 19.4 L8.0 18.9 L8.0 18.8 L8.0 18.8 L8.0 18.6 L7.9 18.6 L7.9 18.5 L7.9 18.4 L7.9 18.4 L7.8 18.4 L7.8 18.2 L7.7 18.1 L7.7 18.1 L7.7 17.9 L7.7 17.9 L7.6 17.7 L7.6 17.7 L7.5 17.5 L7.5 17.5 L7.4 17.3 L7.4 17.3 L7.4 17.3 L7.4 17.2 L7.3 17.1 L7.3 17.1 L7.3 17.0 L7.3 17.0 L7.2 16.9 L7.2 16.9 L7.1 16.7 L7.1 16.7 L7.1 16.6 L7.1 16.6 L7.0 16.4 L7.0 16.3 L6.9 16.2 L6.9 16.2 L6.9 16.1 L6.9 16.1 L6.8 16.0 L6.8 15.9 L6.7 15.8 L6.7 15.8 L6.7 15.6 L6.7 15.6 L6.6 15.4 L6.6 15.4 L6.5 15.3 L6.4 15.1 L6.3 14.9 L6.2 14.8 L6.0 14.7 L5.9 14.7 L5.7 14.7 L5.4 14.8 L2.4 17.4 L2.4 17.5 L2.4 17.4 L2.4 3.1Z' fill='%232b1a00' fill-rule='evenodd'/%3E%3C/svg%3E\") 1 1, default" },
        cursorPointer:  { cssVar: '--cursor-pointer',  note: 'over anything clickable',
            default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffd86b'/%3E%3Cstop offset='1' stop-color='%23f5a623'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M10.1 1.2 L9.7 1.4 L9.6 1.5 L9.5 1.5 L9.1 1.8 L8.8 2.1 L8.8 2.2 L8.7 2.3 L8.7 2.3 L8.5 2.5 L8.4 2.8 L8.4 2.8 L8.4 2.9 L8.2 3.3 L8.2 3.4 L8.2 3.7 L8.2 16.5 L8.1 16.5 L7.5 16.1 L7.4 16.1 L7.3 16.0 L7.2 15.9 L6.6 15.5 L6.5 15.5 L6.4 15.4 L6.2 15.3 L6.1 15.2 L6.1 15.2 L5.9 15.1 L5.9 15.1 L5.6 14.9 L5.6 14.9 L5.4 14.8 L5.4 14.8 L5.3 14.7 L5.1 14.6 L4.5 14.4 L4.4 14.4 L4.2 14.4 L3.7 14.4 L3.5 14.4 L3.3 14.4 L3.2 14.5 L3.1 14.5 L3.0 14.5 L2.9 14.5 L2.8 14.6 L2.8 14.6 L2.7 14.7 L2.5 14.7 L2.1 15.0 L1.7 15.5 L1.4 15.8 L1.4 15.8 L1.4 15.8 L1.3 16.1 L1.1 16.6 L1.1 16.6 L1.0 16.9 L1.0 17.2 L1.0 17.2 L1.0 17.8 L1.1 18.0 L1.1 18.1 L1.1 18.1 L1.1 18.2 L1.2 18.3 L1.2 18.4 L1.3 18.5 L1.3 18.5 L1.3 18.7 L1.6 19.0 L1.6 19.1 L1.6 19.1 L1.7 19.2 L1.7 19.3 L2.2 20.1 L2.3 20.3 L2.3 20.3 L2.7 20.8 L2.7 21.0 L2.8 21.0 L2.8 21.0 L2.8 21.1 L2.9 21.2 L3.3 21.8 L3.3 21.8 L3.4 22.0 L3.4 22.0 L3.4 22.0 L3.4 22.1 L3.5 22.2 L3.8 22.7 L3.8 22.8 L4.0 23.0 L4.0 23.0 L4.4 23.6 L4.4 23.7 L4.4 23.7 L4.5 23.8 L4.5 23.8 L4.6 24.0 L4.6 24.0 L4.6 24.0 L4.9 24.5 L5.0 24.5 L5.0 24.6 L5.1 24.7 L5.1 24.8 L5.4 25.3 L5.4 25.3 L5.5 25.5 L5.5 25.5 L5.6 25.6 L5.6 25.6 L5.7 25.7 L6.0 26.3 L6.0 26.3 L6.2 26.5 L6.2 26.6 L7.3 28.3 L7.7 28.8 L8.2 29.4 L8.7 29.8 L9.2 30.1 L9.3 30.1 L9.4 30.2 L9.8 30.4 L9.8 30.4 L10.0 30.5 L10.2 30.6 L10.3 30.6 L10.4 30.6 L10.5 30.7 L10.6 30.7 L10.7 30.8 L10.8 30.8 L10.9 30.8 L11.1 30.8 L11.2 30.9 L11.3 30.9 L11.5 30.9 L11.8 31.0 L11.8 31.0 L11.9 31.0 L20.1 31.0 L20.2 31.0 L20.5 30.9 L20.7 30.9 L20.8 30.9 L21.0 30.8 L21.2 30.8 L21.2 30.8 L21.3 30.8 L21.4 30.7 L21.5 30.7 L21.6 30.7 L21.7 30.6 L21.9 30.5 L22.0 30.5 L22.5 30.3 L22.9 30.0 L22.9 30.0 L23.0 30.0 L23.1 29.9 L23.1 29.9 L23.7 29.4 L24.3 28.8 L24.7 28.3 L24.9 28.1 L24.9 27.9 L25.0 27.8 L25.0 27.8 L25.0 27.7 L25.2 27.4 L25.3 27.3 L25.3 27.2 L25.4 27.0 L25.6 26.2 L25.8 25.5 L25.8 25.0 L25.8 25.0 L25.8 14.3 L25.7 13.8 L25.7 13.7 L25.7 13.6 L25.6 13.4 L25.6 13.4 L25.6 13.2 L25.4 12.9 L25.2 12.6 L24.8 12.2 L24.6 12.0 L24.3 11.8 L23.9 11.6 L23.5 11.5 L23.3 11.5 L23.2 11.4 L22.7 11.4 L22.7 11.4 L22.5 11.4 L22.4 11.5 L22.3 11.5 L22.1 11.5 L22.0 11.6 L21.9 11.6 L21.8 11.6 L21.8 11.7 L21.7 11.7 L21.6 11.7 L21.6 11.7 L21.2 11.2 L20.8 10.8 L20.6 10.7 L20.4 10.5 L20.1 10.4 L20.1 10.4 L20.0 10.3 L19.6 10.2 L19.4 10.2 L19.3 10.1 L18.6 10.1 L18.4 10.2 L18.3 10.2 L18.1 10.3 L18.1 10.3 L17.8 10.4 L17.7 10.4 L17.6 10.4 L17.4 10.0 L17.0 9.6 L16.6 9.3 L16.1 9.0 L16.1 9.0 L16.0 9.0 L15.9 9.0 L15.7 8.9 L15.7 8.9 L15.5 8.9 L15.3 8.9 L15.3 8.8 L14.6 8.9 L14.1 9.0 L14.0 8.9 L14.0 3.6 L14.0 3.4 L14.0 3.3 L13.9 3.1 L13.9 3.1 L13.9 3.0 L13.8 2.7 L13.7 2.5 L13.4 2.1 L13.0 1.7 L12.7 1.5 L12.7 1.5 L12.6 1.4 L12.3 1.2 L12.2 1.2 L12.1 1.2 L12.0 1.2 L12.0 1.1 L11.9 1.1 L11.7 1.1 L11.5 1.0 L11.5 1.0 L11.5 1.0 L10.7 1.0 L10.7 1.0 L10.5 1.1Z' fill='%23ffb81c'/%3E%3Cpath d='M10.1 1.2 L9.7 1.4 L9.6 1.5 L9.5 1.5 L9.1 1.8 L8.8 2.1 L8.8 2.2 L8.7 2.3 L8.7 2.3 L8.5 2.5 L8.4 2.8 L8.4 2.8 L8.4 2.9 L8.2 3.3 L8.2 3.4 L8.2 3.7 L8.2 16.5 L8.1 16.5 L7.5 16.1 L7.4 16.1 L7.3 16.0 L7.2 15.9 L6.6 15.5 L6.5 15.5 L6.4 15.4 L6.2 15.3 L6.1 15.2 L6.1 15.2 L5.9 15.1 L5.9 15.1 L5.6 14.9 L5.6 14.9 L5.4 14.8 L5.4 14.8 L5.3 14.7 L5.1 14.6 L4.5 14.4 L4.4 14.4 L4.2 14.4 L3.7 14.4 L3.5 14.4 L3.3 14.4 L3.2 14.5 L3.1 14.5 L3.0 14.5 L2.9 14.5 L2.8 14.6 L2.8 14.6 L2.7 14.7 L2.5 14.7 L2.1 15.0 L1.7 15.5 L1.4 15.8 L1.4 15.8 L1.4 15.8 L1.3 16.1 L1.1 16.6 L1.1 16.6 L1.0 16.9 L1.0 17.2 L1.0 17.2 L1.0 17.8 L1.1 18.0 L1.1 18.1 L1.1 18.1 L1.1 18.2 L1.2 18.3 L1.2 18.4 L1.3 18.5 L1.3 18.5 L1.3 18.7 L1.6 19.0 L1.6 19.1 L1.6 19.1 L1.7 19.2 L1.7 19.3 L2.2 20.1 L2.3 20.3 L2.3 20.3 L2.7 20.8 L2.7 21.0 L2.8 21.0 L2.8 21.0 L2.8 21.1 L2.9 21.2 L3.3 21.8 L3.3 21.8 L3.4 22.0 L3.4 22.0 L3.4 22.0 L3.4 22.1 L3.5 22.2 L3.8 22.7 L3.8 22.8 L4.0 23.0 L4.0 23.0 L4.4 23.6 L4.4 23.7 L4.4 23.7 L4.5 23.8 L4.5 23.8 L4.6 24.0 L4.6 24.0 L4.6 24.0 L4.9 24.5 L5.0 24.5 L5.0 24.6 L5.1 24.7 L5.1 24.8 L5.4 25.3 L5.4 25.3 L5.5 25.5 L5.5 25.5 L5.6 25.6 L5.6 25.6 L5.7 25.7 L6.0 26.3 L6.0 26.3 L6.2 26.5 L6.2 26.6 L7.3 28.3 L7.7 28.8 L8.2 29.4 L8.7 29.8 L9.2 30.1 L9.3 30.1 L9.4 30.2 L9.8 30.4 L9.8 30.4 L10.0 30.5 L10.2 30.6 L10.3 30.6 L10.4 30.6 L10.5 30.7 L10.6 30.7 L10.7 30.8 L10.8 30.8 L10.9 30.8 L11.1 30.8 L11.2 30.9 L11.3 30.9 L11.5 30.9 L11.8 31.0 L11.8 31.0 L11.9 31.0 L20.1 31.0 L20.2 31.0 L20.5 30.9 L20.7 30.9 L20.8 30.9 L21.0 30.8 L21.2 30.8 L21.2 30.8 L21.3 30.8 L21.4 30.7 L21.5 30.7 L21.6 30.7 L21.7 30.6 L21.9 30.5 L22.0 30.5 L22.5 30.3 L22.9 30.0 L22.9 30.0 L23.0 30.0 L23.1 29.9 L23.1 29.9 L23.7 29.4 L24.3 28.8 L24.7 28.3 L24.9 28.1 L24.9 27.9 L25.0 27.8 L25.0 27.8 L25.0 27.7 L25.2 27.4 L25.3 27.3 L25.3 27.2 L25.4 27.0 L25.6 26.2 L25.8 25.5 L25.8 25.0 L25.8 25.0 L25.8 14.3 L25.7 13.8 L25.7 13.7 L25.7 13.6 L25.6 13.4 L25.6 13.4 L25.6 13.2 L25.4 12.9 L25.2 12.6 L24.8 12.2 L24.6 12.0 L24.3 11.8 L23.9 11.6 L23.5 11.5 L23.3 11.5 L23.2 11.4 L22.7 11.4 L22.7 11.4 L22.5 11.4 L22.4 11.5 L22.3 11.5 L22.1 11.5 L22.0 11.6 L21.9 11.6 L21.8 11.6 L21.8 11.7 L21.7 11.7 L21.6 11.7 L21.6 11.7 L21.2 11.2 L20.8 10.8 L20.6 10.7 L20.4 10.5 L20.1 10.4 L20.1 10.4 L20.0 10.3 L19.6 10.2 L19.4 10.2 L19.3 10.1 L18.6 10.1 L18.4 10.2 L18.3 10.2 L18.1 10.3 L18.1 10.3 L17.8 10.4 L17.7 10.4 L17.6 10.4 L17.4 10.0 L17.0 9.6 L16.6 9.3 L16.1 9.0 L16.1 9.0 L16.0 9.0 L15.9 9.0 L15.7 8.9 L15.7 8.9 L15.5 8.9 L15.3 8.9 L15.3 8.8 L14.6 8.9 L14.1 9.0 L14.0 8.9 L14.0 3.6 L14.0 3.4 L14.0 3.3 L13.9 3.1 L13.9 3.1 L13.9 3.0 L13.8 2.7 L13.7 2.5 L13.4 2.1 L13.0 1.7 L12.7 1.5 L12.7 1.5 L12.6 1.4 L12.3 1.2 L12.2 1.2 L12.1 1.2 L12.0 1.2 L12.0 1.1 L11.9 1.1 L11.7 1.1 L11.5 1.0 L11.5 1.0 L11.5 1.0 L10.7 1.0 L10.7 1.0 L10.5 1.1ZM10.7 3.0 L10.8 3.0 L11.1 2.9 L11.4 3.0 L11.6 3.1 L11.8 3.2 L11.9 3.4 L12.0 3.6 L12.1 3.8 L12.1 11.7 L12.1 11.7 L12.1 11.8 L12.1 17.1 L12.1 17.2 L12.2 17.3 L12.2 17.4 L12.2 17.5 L12.4 17.7 L12.5 17.8 L12.8 17.9 L12.9 17.9 L13.3 17.9 L13.4 17.9 L13.5 17.9 L13.7 17.8 L13.8 17.6 L14.0 17.4 L14.0 17.2 L14.0 11.8 L14.0 11.8 L14.0 11.6 L14.1 11.4 L14.1 11.3 L14.1 11.3 L14.3 11.1 L14.5 11.0 L14.7 10.8 L14.9 10.8 L15.2 10.8 L15.4 10.8 L15.6 11.0 L15.8 11.2 L15.9 11.3 L15.9 11.4 L16.0 11.5 L16.0 11.6 L16.0 11.7 L16.0 12.8 L16.0 12.8 L16.0 17.0 L16.0 17.2 L16.1 17.4 L16.3 17.6 L16.4 17.8 L16.7 17.9 L17.1 17.9 L17.2 17.9 L17.4 17.9 L17.7 17.7 L17.8 17.5 L17.9 17.3 L18.0 17.1 L18.0 12.9 L18.0 12.7 L18.1 12.5 L18.3 12.3 L18.5 12.2 L18.6 12.1 L18.8 12.1 L19.1 12.1 L19.1 12.1 L19.3 12.1 L19.4 12.2 L19.6 12.3 L19.7 12.5 L19.8 12.7 L19.8 12.7 L19.9 12.8 L19.9 13.0 L19.9 14.0 L19.9 14.1 L19.9 17.1 L20.0 17.3 L20.0 17.4 L20.0 17.4 L20.2 17.6 L20.4 17.8 L20.6 17.9 L20.8 17.9 L21.0 17.9 L21.1 17.9 L21.3 17.9 L21.5 17.8 L21.6 17.6 L21.8 17.4 L21.8 17.3 L21.8 17.2 L21.9 17.1 L21.9 14.1 L21.9 14.0 L21.9 14.0 L22.1 13.8 L22.2 13.7 L22.4 13.5 L22.5 13.5 L22.6 13.4 L22.7 13.4 L22.7 13.4 L23.0 13.4 L23.0 13.4 L23.1 13.4 L23.4 13.5 L23.7 13.8 L23.8 14.0 L23.8 14.2 L23.8 25.2 L23.8 25.5 L23.8 25.6 L23.7 25.8 L23.7 25.9 L23.7 26.0 L23.7 26.1 L23.6 26.2 L23.6 26.2 L23.6 26.3 L23.5 26.4 L23.5 26.5 L23.5 26.5 L23.2 27.1 L22.9 27.4 L22.6 27.8 L22.1 28.2 L21.6 28.5 L21.2 28.7 L21.2 28.7 L21.1 28.8 L20.5 29.0 L20.4 29.0 L20.2 29.0 L19.7 29.1 L19.6 29.1 L12.4 29.1 L12.3 29.1 L11.8 29.0 L11.2 28.9 L10.7 28.7 L10.3 28.5 L9.9 28.3 L9.5 27.9 L9.2 27.7 L8.9 27.3 L8.7 26.9 L8.7 26.9 L8.3 26.3 L8.3 26.3 L8.3 26.2 L8.2 26.2 L8.2 26.1 L8.1 26.0 L8.1 25.9 L7.8 25.4 L7.8 25.4 L7.6 25.2 L7.6 25.2 L7.5 25.0 L7.5 25.0 L7.4 24.8 L6.6 23.6 L6.5 23.4 L6.5 23.4 L6.2 22.8 L6.1 22.8 L6.1 22.7 L6.1 22.6 L6.1 22.6 L5.9 22.5 L5.9 22.4 L5.6 21.9 L5.6 21.9 L5.5 21.7 L5.5 21.7 L5.4 21.5 L5.4 21.5 L5.2 21.3 L4.5 20.1 L4.4 19.9 L4.4 19.9 L4.0 19.3 L4.0 19.2 L3.9 19.2 L3.9 19.1 L3.9 19.1 L3.8 18.9 L3.8 18.9 L3.7 18.9 L3.0 17.7 L2.9 17.5 L2.9 17.1 L3.0 16.9 L3.1 16.7 L3.4 16.5 L3.6 16.4 L3.8 16.3 L4.2 16.3 L4.4 16.4 L4.7 16.6 L4.7 16.6 L4.9 16.7 L5.5 17.1 L5.6 17.2 L5.7 17.2 L5.8 17.3 L5.9 17.3 L6.0 17.4 L6.6 17.8 L6.7 17.9 L6.8 17.9 L6.9 18.0 L7.0 18.0 L7.1 18.1 L7.2 18.2 L8.0 18.7 L8.2 18.8 L8.3 18.9 L8.4 18.9 L8.7 19.2 L8.7 19.2 L8.8 19.2 L8.9 19.2 L9.0 19.3 L9.2 19.3 L9.4 19.2 L9.5 19.2 L9.8 19.1 L9.9 18.9 L10.0 18.7 L10.0 18.7 L10.1 18.6 L10.1 18.5 L10.1 18.4 L10.1 18.1 L10.1 18.1 L10.1 3.9 L10.2 3.7 L10.2 3.6 L10.3 3.4 L10.5 3.1Z' fill='%232b1a00' fill-rule='evenodd'/%3E%3C/svg%3E\") 11 2, pointer" },
        cursorGrab:     { cssVar: '--cursor-grab',     note: 'hovering a draggable (the Home globe)',
            default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffd86b'/%3E%3Cstop offset='1' stop-color='%23f5a623'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M15.9 1.0 L15.9 1.0 L15.7 1.1 L15.6 1.1 L15.5 1.1 L15.4 1.2 L15.3 1.2 L14.9 1.4 L14.8 1.4 L14.7 1.5 L14.5 1.6 L14.1 2.0 L13.9 2.3 L13.8 2.5 L13.7 2.6 L13.5 2.5 L13.5 2.5 L13.4 2.5 L13.3 2.5 L13.2 2.4 L13.1 2.4 L13.0 2.3 L12.8 2.3 L12.7 2.3 L12.6 2.3 L12.6 2.3 L12.2 2.3 L12.2 2.3 L12.1 2.3 L12.0 2.3 L11.9 2.3 L11.7 2.4 L11.6 2.4 L11.4 2.5 L11.3 2.5 L11.0 2.7 L10.9 2.8 L10.8 2.8 L10.5 3.1 L10.1 3.4 L9.8 3.8 L9.7 4.1 L9.7 4.2 L9.6 4.5 L9.6 4.5 L9.5 4.7 L9.5 5.2 L9.5 5.2 L9.5 13.6 L9.5 13.7 L9.4 13.7 L9.2 13.7 L8.8 13.8 L8.7 13.8 L8.5 13.8 L8.4 13.9 L8.3 13.9 L8.2 13.9 L8.1 13.9 L8.0 14.0 L7.9 14.0 L7.9 14.0 L7.8 14.1 L7.7 14.1 L7.3 14.3 L7.2 14.4 L7.2 14.4 L6.7 14.7 L6.4 15.0 L6.1 15.2 L5.9 15.5 L5.5 16.1 L5.2 16.6 L5.2 16.7 L5.2 16.7 L5.2 16.8 L5.1 17.1 L4.9 17.7 L4.9 18.1 L4.9 18.2 L4.9 19.0 L4.9 19.3 L4.9 19.7 L5.0 20.1 L5.0 20.4 L5.1 21.0 L5.1 21.2 L5.2 21.7 L5.3 21.8 L5.4 22.2 L5.4 22.3 L5.4 22.4 L5.4 22.6 L5.5 22.9 L5.5 22.9 L5.6 23.1 L5.6 23.2 L5.6 23.2 L5.7 23.3 L5.7 23.4 L5.8 23.7 L5.8 23.8 L5.8 23.8 L5.9 23.9 L5.9 24.0 L5.9 24.0 L6.0 24.2 L6.1 24.4 L6.1 24.4 L6.1 24.5 L6.1 24.6 L6.3 24.9 L6.5 25.4 L6.6 25.6 L6.7 25.8 L6.8 25.8 L6.8 25.9 L6.8 25.9 L6.8 26.0 L7.1 26.4 L7.4 26.9 L7.8 27.5 L8.3 28.1 L8.7 28.5 L9.2 28.9 L9.6 29.3 L10.1 29.7 L10.5 29.9 L11.1 30.3 L11.3 30.4 L11.4 30.4 L11.6 30.5 L11.6 30.5 L11.7 30.6 L11.8 30.6 L11.9 30.6 L11.9 30.7 L12.2 30.8 L12.3 30.8 L12.4 30.8 L12.4 30.8 L12.8 30.9 L13.2 31.0 L13.2 31.0 L21.4 31.0 L21.5 31.0 L21.8 30.9 L22.0 30.9 L22.1 30.9 L22.3 30.8 L22.4 30.8 L23.0 30.6 L23.0 30.6 L23.1 30.6 L23.3 30.5 L23.4 30.5 L23.5 30.4 L23.5 30.4 L23.7 30.3 L23.8 30.3 L23.8 30.2 L23.9 30.2 L24.2 30.0 L24.3 29.9 L24.4 29.9 L24.8 29.6 L25.4 29.1 L25.7 28.8 L25.9 28.4 L26.1 28.1 L26.3 27.8 L26.3 27.8 L26.5 27.4 L26.6 27.3 L26.6 27.2 L26.6 27.1 L26.7 26.9 L26.7 26.8 L26.8 26.6 L26.9 26.4 L26.9 26.3 L26.9 26.2 L27.0 26.0 L27.0 25.9 L27.0 25.7 L27.0 25.5 L27.1 25.4 L27.1 25.1 L27.1 25.0 L27.1 7.7 L27.1 7.7 L27.1 7.5 L27.0 7.4 L27.0 7.2 L27.0 7.1 L27.0 7.0 L26.9 6.9 L26.9 6.7 L26.7 6.4 L26.6 6.3 L26.6 6.2 L26.4 5.9 L26.1 5.6 L25.9 5.5 L25.6 5.3 L25.0 5.0 L24.5 4.9 L24.2 4.9 L24.2 4.9 L23.8 4.9 L23.3 5.0 L23.2 5.1 L23.1 5.1 L23.0 5.1 L23.0 5.0 L23.0 4.9 L23.0 4.8 L22.8 4.4 L22.6 4.1 L22.2 3.7 L21.9 3.5 L21.8 3.4 L21.7 3.3 L21.7 3.3 L21.5 3.2 L21.4 3.2 L21.4 3.2 L21.3 3.2 L21.2 3.1 L20.8 3.0 L20.5 3.0 L20.2 2.9 L20.2 3.0 L20.0 3.0 L19.9 3.0 L19.7 3.0 L19.6 3.1 L19.4 3.1 L19.2 3.2 L19.2 3.2 L19.1 3.1 L19.1 3.0 L19.1 2.9 L19.1 2.9 L18.9 2.6 L18.7 2.3 L18.5 2.0 L18.3 1.7 L18.0 1.5 L17.6 1.3 L17.6 1.3 L17.3 1.2 L17.0 1.1 L16.8 1.0 L16.7 1.0 L16.7 1.0Z' fill='%23ffb81c'/%3E%3Cpath d='M15.9 1.0 L15.9 1.0 L15.7 1.1 L15.6 1.1 L15.5 1.1 L15.4 1.2 L15.3 1.2 L14.9 1.4 L14.8 1.4 L14.7 1.5 L14.5 1.6 L14.1 2.0 L13.9 2.3 L13.8 2.5 L13.7 2.6 L13.5 2.5 L13.5 2.5 L13.4 2.5 L13.3 2.5 L13.2 2.4 L13.1 2.4 L13.0 2.3 L12.8 2.3 L12.7 2.3 L12.6 2.3 L12.6 2.3 L12.2 2.3 L12.2 2.3 L12.1 2.3 L12.0 2.3 L11.9 2.3 L11.7 2.4 L11.6 2.4 L11.4 2.5 L11.3 2.5 L11.0 2.7 L10.9 2.8 L10.8 2.8 L10.5 3.1 L10.1 3.4 L9.8 3.8 L9.7 4.1 L9.7 4.2 L9.6 4.5 L9.6 4.5 L9.5 4.7 L9.5 5.2 L9.5 5.2 L9.5 13.6 L9.5 13.7 L9.4 13.7 L9.2 13.7 L8.8 13.8 L8.7 13.8 L8.5 13.8 L8.4 13.9 L8.3 13.9 L8.2 13.9 L8.1 13.9 L8.0 14.0 L7.9 14.0 L7.9 14.0 L7.8 14.1 L7.7 14.1 L7.3 14.3 L7.2 14.4 L7.2 14.4 L6.7 14.7 L6.4 15.0 L6.1 15.2 L5.9 15.5 L5.5 16.1 L5.2 16.6 L5.2 16.7 L5.2 16.7 L5.2 16.8 L5.1 17.1 L4.9 17.7 L4.9 18.1 L4.9 18.2 L4.9 19.0 L4.9 19.3 L4.9 19.7 L5.0 20.1 L5.0 20.4 L5.1 21.0 L5.1 21.2 L5.2 21.7 L5.3 21.8 L5.4 22.2 L5.4 22.3 L5.4 22.4 L5.4 22.6 L5.5 22.9 L5.5 22.9 L5.6 23.1 L5.6 23.2 L5.6 23.2 L5.7 23.3 L5.7 23.4 L5.8 23.7 L5.8 23.8 L5.8 23.8 L5.9 23.9 L5.9 24.0 L5.9 24.0 L6.0 24.2 L6.1 24.4 L6.1 24.4 L6.1 24.5 L6.1 24.6 L6.3 24.9 L6.5 25.4 L6.6 25.6 L6.7 25.8 L6.8 25.8 L6.8 25.9 L6.8 25.9 L6.8 26.0 L7.1 26.4 L7.4 26.9 L7.8 27.5 L8.3 28.1 L8.7 28.5 L9.2 28.9 L9.6 29.3 L10.1 29.7 L10.5 29.9 L11.1 30.3 L11.3 30.4 L11.4 30.4 L11.6 30.5 L11.6 30.5 L11.7 30.6 L11.8 30.6 L11.9 30.6 L11.9 30.7 L12.2 30.8 L12.3 30.8 L12.4 30.8 L12.4 30.8 L12.8 30.9 L13.2 31.0 L13.2 31.0 L21.4 31.0 L21.5 31.0 L21.8 30.9 L22.0 30.9 L22.1 30.9 L22.3 30.8 L22.4 30.8 L23.0 30.6 L23.0 30.6 L23.1 30.6 L23.3 30.5 L23.4 30.5 L23.5 30.4 L23.5 30.4 L23.7 30.3 L23.8 30.3 L23.8 30.2 L23.9 30.2 L24.2 30.0 L24.3 29.9 L24.4 29.9 L24.8 29.6 L25.4 29.1 L25.7 28.8 L25.9 28.4 L26.1 28.1 L26.3 27.8 L26.3 27.8 L26.5 27.4 L26.6 27.3 L26.6 27.2 L26.6 27.1 L26.7 26.9 L26.7 26.8 L26.8 26.6 L26.9 26.4 L26.9 26.3 L26.9 26.2 L27.0 26.0 L27.0 25.9 L27.0 25.7 L27.0 25.5 L27.1 25.4 L27.1 25.1 L27.1 25.0 L27.1 7.7 L27.1 7.7 L27.1 7.5 L27.0 7.4 L27.0 7.2 L27.0 7.1 L27.0 7.0 L26.9 6.9 L26.9 6.7 L26.7 6.4 L26.6 6.3 L26.6 6.2 L26.4 5.9 L26.1 5.6 L25.9 5.5 L25.6 5.3 L25.0 5.0 L24.5 4.9 L24.2 4.9 L24.2 4.9 L23.8 4.9 L23.3 5.0 L23.2 5.1 L23.1 5.1 L23.0 5.1 L23.0 5.0 L23.0 4.9 L23.0 4.8 L22.8 4.4 L22.6 4.1 L22.2 3.7 L21.9 3.5 L21.8 3.4 L21.7 3.3 L21.7 3.3 L21.5 3.2 L21.4 3.2 L21.4 3.2 L21.3 3.2 L21.2 3.1 L20.8 3.0 L20.5 3.0 L20.2 2.9 L20.2 3.0 L20.0 3.0 L19.9 3.0 L19.7 3.0 L19.6 3.1 L19.4 3.1 L19.2 3.2 L19.2 3.2 L19.1 3.1 L19.1 3.0 L19.1 2.9 L19.1 2.9 L18.9 2.6 L18.7 2.3 L18.5 2.0 L18.3 1.7 L18.0 1.5 L17.6 1.3 L17.6 1.3 L17.3 1.2 L17.0 1.1 L16.8 1.0 L16.7 1.0 L16.7 1.0ZM16.0 3.0 L16.3 2.9 L16.5 2.9 L16.7 3.0 L16.9 3.1 L17.1 3.3 L17.3 3.6 L17.3 3.8 L17.3 17.1 L17.4 17.3 L17.4 17.5 L17.5 17.6 L17.7 17.7 L17.9 17.9 L18.1 17.9 L18.4 17.9 L18.5 17.9 L18.7 17.9 L18.9 17.7 L19.1 17.5 L19.2 17.4 L19.2 17.2 L19.2 17.1 L19.3 5.9 L19.3 5.6 L19.4 5.4 L19.6 5.1 L19.8 5.0 L20.0 4.9 L20.2 4.9 L20.2 4.9 L20.4 4.9 L20.6 5.0 L20.8 5.1 L21.0 5.3 L21.1 5.4 L21.2 5.6 L21.2 5.8 L21.2 7.8 L21.2 7.8 L21.2 7.9 L21.2 17.0 L21.2 17.2 L21.3 17.3 L21.3 17.4 L21.5 17.6 L21.7 17.8 L22.0 17.9 L22.1 17.9 L22.4 17.9 L22.7 17.8 L23.0 17.6 L23.1 17.4 L23.2 17.2 L23.2 7.9 L23.2 7.9 L23.2 7.7 L23.2 7.5 L23.4 7.2 L23.5 7.1 L23.7 7.0 L23.8 6.9 L24.0 6.9 L24.3 6.9 L24.5 6.9 L24.6 7.0 L24.8 7.1 L25.0 7.3 L25.1 7.6 L25.1 7.7 L25.1 25.0 L25.1 25.0 L25.1 25.4 L25.0 25.9 L24.9 26.2 L24.9 26.3 L24.9 26.3 L24.8 26.4 L24.8 26.5 L24.8 26.5 L24.7 26.6 L24.6 26.9 L24.6 26.9 L24.4 27.2 L24.1 27.6 L23.6 28.1 L23.3 28.3 L23.0 28.5 L23.0 28.5 L22.9 28.6 L22.5 28.7 L22.5 28.7 L22.4 28.8 L21.8 29.0 L21.7 29.0 L21.5 29.0 L21.0 29.1 L21.0 29.1 L13.6 29.1 L13.2 29.0 L13.0 29.0 L12.9 28.9 L12.8 28.9 L12.6 28.8 L12.1 28.7 L11.6 28.4 L11.3 28.1 L10.5 27.5 L10.1 27.1 L9.7 26.6 L9.0 25.8 L8.7 25.3 L8.7 25.2 L8.6 25.2 L8.5 24.9 L8.4 24.9 L8.4 24.8 L8.3 24.7 L8.3 24.6 L8.1 24.2 L7.8 23.5 L7.8 23.5 L7.7 23.3 L7.7 23.2 L7.6 23.0 L7.6 22.9 L7.4 22.6 L7.4 22.5 L7.3 22.2 L7.3 22.1 L7.3 22.0 L7.3 21.9 L7.2 21.5 L7.2 21.4 L7.1 21.2 L7.1 21.1 L7.1 20.9 L7.0 20.8 L7.0 20.5 L7.0 20.4 L6.9 20.0 L6.9 19.8 L6.9 19.5 L6.9 19.3 L6.9 19.2 L6.9 18.1 L6.9 18.0 L6.9 17.9 L6.9 17.7 L7.1 17.3 L7.2 17.0 L7.3 16.9 L7.3 16.9 L7.5 16.6 L7.8 16.3 L8.1 16.1 L8.4 15.9 L8.6 15.8 L8.7 15.8 L9.0 15.7 L9.4 15.7 L9.5 15.7 L9.5 15.7 L9.5 15.8 L9.5 18.3 L9.5 18.4 L9.5 18.5 L9.5 18.6 L9.6 18.8 L9.9 19.1 L10.1 19.2 L10.4 19.3 L10.5 19.3 L10.7 19.2 L10.9 19.1 L11.1 19.0 L11.3 18.8 L11.4 18.6 L11.4 18.5 L11.4 18.4 L11.4 15.0 L11.4 15.0 L11.4 14.4 L11.4 14.4 L11.4 5.2 L11.4 5.0 L11.6 4.6 L11.9 4.4 L12.0 4.3 L12.1 4.3 L12.2 4.3 L12.3 4.3 L12.6 4.3 L12.8 4.3 L12.8 4.3 L12.9 4.4 L13.2 4.6 L13.3 4.7 L13.4 5.0 L13.4 6.5 L13.4 6.5 L13.4 6.6 L13.4 17.0 L13.4 17.0 L13.4 17.1 L13.4 17.2 L13.4 17.3 L13.6 17.6 L13.8 17.8 L13.9 17.8 L14.1 17.9 L14.5 17.9 L14.6 17.9 L14.7 17.9 L14.8 17.9 L15.0 17.7 L15.1 17.6 L15.2 17.4 L15.3 17.3 L15.3 17.1 L15.3 6.5 L15.4 6.2 L15.3 3.9 L15.4 3.7 L15.5 3.4 L15.6 3.3 L15.9 3.1Z' fill='%232b1a00' fill-rule='evenodd'/%3E%3C/svg%3E\") 16 16, grab" },
        cursorGrabbing: { cssVar: '--cursor-grabbing', note: 'dragging the Home globe',
            default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffd86b'/%3E%3Cstop offset='1' stop-color='%23f5a623'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M14.5 1.1 L14.4 1.1 L14.0 1.2 L13.6 1.4 L13.6 1.4 L13.1 1.6 L12.7 2.0 L12.3 2.4 L12.0 2.8 L12.0 2.9 L12.0 3.0 L11.9 3.1 L11.9 3.1 L11.8 3.2 L11.8 3.3 L11.8 3.3 L11.7 3.3 L11.7 3.3 L11.4 3.1 L11.2 3.1 L11.2 3.1 L11.1 3.0 L11.0 3.0 L11.0 2.9 L10.7 2.9 L10.6 2.9 L10.4 2.8 L9.8 2.8 L9.7 2.8 L9.5 2.8 L9.3 2.8 L9.1 2.8 L9.0 2.9 L8.9 2.9 L8.7 2.9 L8.4 3.1 L7.9 3.3 L7.4 3.7 L7.1 4.0 L6.9 4.3 L6.7 4.7 L6.5 5.2 L6.3 5.7 L6.3 5.9 L6.3 6.0 L6.3 6.2 L6.3 6.2 L6.3 10.3 L4.6 12.1 L4.1 12.6 L3.8 13.1 L3.8 13.1 L3.5 13.5 L3.4 13.7 L3.3 13.9 L3.3 14.0 L3.2 14.1 L3.2 14.1 L3.2 14.2 L3.2 14.3 L3.1 14.3 L3.1 14.4 L3.0 14.7 L3.0 14.8 L2.9 15.0 L2.9 15.1 L2.9 15.2 L2.9 15.4 L2.8 15.6 L2.8 16.1 L2.8 16.1 L2.8 16.3 L2.8 16.4 L2.8 19.2 L2.8 19.2 L2.8 19.7 L2.8 19.8 L2.8 19.9 L2.9 20.2 L2.9 20.3 L2.9 20.5 L2.9 20.6 L3.1 21.0 L3.1 21.1 L3.2 21.4 L3.2 21.4 L3.2 21.5 L3.3 21.6 L3.5 22.0 L3.8 22.6 L4.1 23.0 L4.4 23.3 L6.3 25.2 L8.6 27.5 L9.1 27.9 L9.7 28.3 L10.1 28.7 L10.2 28.7 L10.2 28.7 L10.7 29.1 L10.9 29.1 L11.3 29.4 L11.9 29.7 L12.0 29.7 L12.1 29.8 L12.1 29.8 L12.2 29.8 L12.2 29.8 L12.3 29.9 L12.4 29.9 L12.5 29.9 L12.5 29.9 L12.8 30.1 L13.0 30.1 L13.1 30.2 L13.1 30.2 L13.2 30.2 L13.3 30.2 L13.4 30.3 L13.7 30.4 L13.8 30.4 L13.8 30.4 L14.2 30.5 L14.2 30.5 L14.3 30.6 L14.5 30.6 L14.6 30.6 L14.7 30.6 L14.9 30.7 L15.0 30.7 L15.1 30.8 L15.3 30.8 L15.5 30.8 L15.6 30.8 L15.9 30.9 L16.1 30.9 L16.4 30.9 L16.9 31.0 L16.9 31.0 L17.0 31.0 L18.5 31.0 L18.5 31.0 L18.6 31.0 L19.0 30.9 L19.3 30.9 L19.5 30.9 L19.6 30.8 L19.8 30.8 L19.9 30.8 L20.1 30.8 L20.2 30.7 L20.3 30.7 L20.5 30.6 L20.6 30.6 L20.7 30.6 L20.8 30.6 L20.9 30.5 L21.3 30.5 L21.3 30.4 L21.6 30.3 L21.6 30.3 L21.8 30.3 L21.8 30.3 L21.9 30.2 L22.0 30.2 L22.0 30.2 L22.1 30.1 L22.2 30.1 L23.1 29.7 L23.2 29.7 L23.7 29.3 L23.7 29.3 L23.8 29.3 L24.0 29.1 L24.2 29.1 L25.1 28.4 L25.9 27.7 L26.4 27.1 L26.7 26.7 L26.8 26.6 L27.2 26.0 L27.9 24.9 L28.0 24.6 L28.4 23.9 L28.4 23.8 L28.4 23.8 L28.4 23.7 L28.5 23.6 L28.6 23.4 L28.6 23.3 L28.6 23.2 L28.6 23.2 L28.7 23.1 L28.7 23.0 L28.7 22.9 L28.8 22.8 L28.8 22.7 L28.8 22.6 L28.8 22.4 L28.9 22.3 L28.9 22.2 L29.0 21.9 L29.0 21.7 L29.1 21.6 L29.1 21.4 L29.2 20.7 L29.2 20.5 L29.2 20.1 L29.2 19.7 L29.2 19.7 L29.2 8.0 L29.2 7.4 L29.1 7.2 L29.1 7.2 L29.1 7.0 L29.1 7.0 L28.9 6.7 L28.9 6.6 L28.8 6.4 L28.7 6.2 L28.7 6.2 L28.5 5.9 L28.2 5.5 L27.7 5.2 L27.5 5.0 L27.4 5.0 L27.4 4.9 L27.2 4.9 L27.1 4.8 L27.1 4.8 L26.8 4.7 L26.7 4.7 L26.4 4.6 L25.9 4.5 L25.6 4.5 L25.4 4.6 L25.1 4.6 L24.9 4.6 L24.9 4.6 L24.6 4.7 L24.4 4.8 L24.3 4.8 L24.2 4.9 L24.2 4.9 L23.8 5.1 L23.7 5.1 L23.7 5.0 L23.7 4.9 L23.6 4.7 L23.6 4.7 L23.3 4.2 L23.3 4.2 L22.9 3.8 L22.4 3.4 L21.9 3.1 L21.9 3.1 L21.5 2.9 L21.4 2.9 L21.0 2.8 L20.4 2.8 L19.8 2.8 L19.7 2.9 L19.3 2.9 L19.2 3.0 L19.2 3.0 L19.1 3.1 L18.9 3.1 L18.8 3.2 L18.6 3.3 L18.5 3.3 L18.5 3.3 L18.4 3.3 L18.4 3.2 L18.4 3.2 L18.3 3.1 L18.3 3.0 L18.3 3.0 L18.2 2.8 L18.2 2.8 L18.0 2.5 L17.6 2.0 L17.2 1.6 L16.8 1.5 L16.8 1.4 L16.2 1.2 L16.1 1.2 L16.0 1.1 L15.9 1.1 L15.8 1.1 L15.5 1.0 L15.4 1.0 L14.8 1.0 L14.8 1.0Z' fill='%23ffb81c'/%3E%3Cpath d='M14.5 1.1 L14.4 1.1 L14.0 1.2 L13.6 1.4 L13.6 1.4 L13.1 1.6 L12.7 2.0 L12.3 2.4 L12.0 2.8 L12.0 2.9 L12.0 3.0 L11.9 3.1 L11.9 3.1 L11.8 3.2 L11.8 3.3 L11.8 3.3 L11.7 3.3 L11.7 3.3 L11.4 3.1 L11.2 3.1 L11.2 3.1 L11.1 3.0 L11.0 3.0 L11.0 2.9 L10.7 2.9 L10.6 2.9 L10.4 2.8 L9.8 2.8 L9.7 2.8 L9.5 2.8 L9.3 2.8 L9.1 2.8 L9.0 2.9 L8.9 2.9 L8.7 2.9 L8.4 3.1 L7.9 3.3 L7.4 3.7 L7.1 4.0 L6.9 4.3 L6.7 4.7 L6.5 5.2 L6.3 5.7 L6.3 5.9 L6.3 6.0 L6.3 6.2 L6.3 6.2 L6.3 10.3 L4.6 12.1 L4.1 12.6 L3.8 13.1 L3.8 13.1 L3.5 13.5 L3.4 13.7 L3.3 13.9 L3.3 14.0 L3.2 14.1 L3.2 14.1 L3.2 14.2 L3.2 14.3 L3.1 14.3 L3.1 14.4 L3.0 14.7 L3.0 14.8 L2.9 15.0 L2.9 15.1 L2.9 15.2 L2.9 15.4 L2.8 15.6 L2.8 16.1 L2.8 16.1 L2.8 16.3 L2.8 16.4 L2.8 19.2 L2.8 19.2 L2.8 19.7 L2.8 19.8 L2.8 19.9 L2.9 20.2 L2.9 20.3 L2.9 20.5 L2.9 20.6 L3.1 21.0 L3.1 21.1 L3.2 21.4 L3.2 21.4 L3.2 21.5 L3.3 21.6 L3.5 22.0 L3.8 22.6 L4.1 23.0 L4.4 23.3 L6.3 25.2 L8.6 27.5 L9.1 27.9 L9.7 28.3 L10.1 28.7 L10.2 28.7 L10.2 28.7 L10.7 29.1 L10.9 29.1 L11.3 29.4 L11.9 29.7 L12.0 29.7 L12.1 29.8 L12.1 29.8 L12.2 29.8 L12.2 29.8 L12.3 29.9 L12.4 29.9 L12.5 29.9 L12.5 29.9 L12.8 30.1 L13.0 30.1 L13.1 30.2 L13.1 30.2 L13.2 30.2 L13.3 30.2 L13.4 30.3 L13.7 30.4 L13.8 30.4 L13.8 30.4 L14.2 30.5 L14.2 30.5 L14.3 30.6 L14.5 30.6 L14.6 30.6 L14.7 30.6 L14.9 30.7 L15.0 30.7 L15.1 30.8 L15.3 30.8 L15.5 30.8 L15.6 30.8 L15.9 30.9 L16.1 30.9 L16.4 30.9 L16.9 31.0 L16.9 31.0 L17.0 31.0 L18.5 31.0 L18.5 31.0 L18.6 31.0 L19.0 30.9 L19.3 30.9 L19.5 30.9 L19.6 30.8 L19.8 30.8 L19.9 30.8 L20.1 30.8 L20.2 30.7 L20.3 30.7 L20.5 30.6 L20.6 30.6 L20.7 30.6 L20.8 30.6 L20.9 30.5 L21.3 30.5 L21.3 30.4 L21.6 30.3 L21.6 30.3 L21.8 30.3 L21.8 30.3 L21.9 30.2 L22.0 30.2 L22.0 30.2 L22.1 30.1 L22.2 30.1 L23.1 29.7 L23.2 29.7 L23.7 29.3 L23.7 29.3 L23.8 29.3 L24.0 29.1 L24.2 29.1 L25.1 28.4 L25.9 27.7 L26.4 27.1 L26.7 26.7 L26.8 26.6 L27.2 26.0 L27.9 24.9 L28.0 24.6 L28.4 23.9 L28.4 23.8 L28.4 23.8 L28.4 23.7 L28.5 23.6 L28.6 23.4 L28.6 23.3 L28.6 23.2 L28.6 23.2 L28.7 23.1 L28.7 23.0 L28.7 22.9 L28.8 22.8 L28.8 22.7 L28.8 22.6 L28.8 22.4 L28.9 22.3 L28.9 22.2 L29.0 21.9 L29.0 21.7 L29.1 21.6 L29.1 21.4 L29.2 20.7 L29.2 20.5 L29.2 20.1 L29.2 19.7 L29.2 19.7 L29.2 8.0 L29.2 7.4 L29.1 7.2 L29.1 7.2 L29.1 7.0 L29.1 7.0 L28.9 6.7 L28.9 6.6 L28.8 6.4 L28.7 6.2 L28.7 6.2 L28.5 5.9 L28.2 5.5 L27.7 5.2 L27.5 5.0 L27.4 5.0 L27.4 4.9 L27.2 4.9 L27.1 4.8 L27.1 4.8 L26.8 4.7 L26.7 4.7 L26.4 4.6 L25.9 4.5 L25.6 4.5 L25.4 4.6 L25.1 4.6 L24.9 4.6 L24.9 4.6 L24.6 4.7 L24.4 4.8 L24.3 4.8 L24.2 4.9 L24.2 4.9 L23.8 5.1 L23.7 5.1 L23.7 5.0 L23.7 4.9 L23.6 4.7 L23.6 4.7 L23.3 4.2 L23.3 4.2 L22.9 3.8 L22.4 3.4 L21.9 3.1 L21.9 3.1 L21.5 2.9 L21.4 2.9 L21.0 2.8 L20.4 2.8 L19.8 2.8 L19.7 2.9 L19.3 2.9 L19.2 3.0 L19.2 3.0 L19.1 3.1 L18.9 3.1 L18.8 3.2 L18.6 3.3 L18.5 3.3 L18.5 3.3 L18.4 3.3 L18.4 3.2 L18.4 3.2 L18.3 3.1 L18.3 3.0 L18.3 3.0 L18.2 2.8 L18.2 2.8 L18.0 2.5 L17.6 2.0 L17.2 1.6 L16.8 1.5 L16.8 1.4 L16.2 1.2 L16.1 1.2 L16.0 1.1 L15.9 1.1 L15.8 1.1 L15.5 1.0 L15.4 1.0 L14.8 1.0 L14.8 1.0ZM14.7 2.8 L15.1 2.7 L15.6 2.8 L15.9 2.9 L15.9 3.0 L16.1 3.1 L16.4 3.3 L16.6 3.6 L16.8 3.9 L16.8 3.9 L16.9 4.2 L16.9 4.4 L16.9 9.0 L16.9 9.3 L17.0 9.4 L17.2 9.6 L17.5 9.8 L17.7 9.8 L17.9 9.8 L18.1 9.8 L18.3 9.6 L18.5 9.4 L18.6 9.3 L18.6 9.3 L18.6 9.1 L18.6 8.9 L18.6 8.9 L18.6 6.3 L18.6 6.3 L18.7 5.9 L18.7 5.7 L18.8 5.6 L18.9 5.4 L18.9 5.4 L18.9 5.3 L19.1 5.1 L19.5 4.8 L19.8 4.6 L19.9 4.6 L20.0 4.6 L20.2 4.5 L20.3 4.5 L20.5 4.5 L20.6 4.5 L20.8 4.6 L21.0 4.6 L21.1 4.6 L21.4 4.8 L21.6 5.0 L21.9 5.3 L22.0 5.6 L22.2 6.0 L22.2 6.2 L22.2 6.3 L22.2 6.3 L22.2 8.9 L22.2 9.2 L22.3 9.3 L22.4 9.5 L22.5 9.6 L22.8 9.8 L23.0 9.8 L23.2 9.8 L23.3 9.8 L23.6 9.7 L23.7 9.6 L23.8 9.5 L23.8 9.3 L23.9 9.1 L23.9 9.0 L23.9 8.0 L24.0 7.9 L24.0 7.7 L24.1 7.3 L24.2 7.2 L24.2 7.1 L24.4 6.9 L24.7 6.6 L25.0 6.4 L25.0 6.4 L25.1 6.4 L25.3 6.3 L25.3 6.3 L25.4 6.3 L25.7 6.3 L26.1 6.3 L26.4 6.4 L26.8 6.7 L27.1 7.0 L27.3 7.2 L27.4 7.4 L27.4 7.5 L27.4 7.6 L27.5 7.8 L27.5 8.0 L27.5 19.7 L27.5 19.7 L27.5 20.2 L27.4 20.2 L27.4 20.6 L27.4 20.8 L27.4 20.9 L27.3 21.2 L27.3 21.4 L27.3 21.5 L27.3 21.6 L27.2 21.8 L27.2 21.8 L27.2 21.9 L27.1 22.1 L27.1 22.2 L27.1 22.4 L27.0 22.4 L27.0 22.5 L27.0 22.6 L27.0 22.7 L26.9 22.7 L26.9 22.8 L26.9 22.9 L26.9 23.0 L26.7 23.2 L26.7 23.3 L26.6 23.5 L26.3 24.2 L26.3 24.2 L26.1 24.4 L25.9 24.9 L25.9 24.9 L25.2 25.8 L24.8 26.2 L24.5 26.6 L24.0 27.0 L23.2 27.6 L23.1 27.6 L23.1 27.7 L22.4 28.1 L22.1 28.2 L22.0 28.3 L21.7 28.4 L20.6 28.8 L20.5 28.8 L20.3 28.9 L20.3 28.9 L20.1 29.0 L20.0 29.0 L19.9 29.0 L19.8 29.0 L19.6 29.1 L19.5 29.1 L19.3 29.1 L19.1 29.1 L18.8 29.2 L18.6 29.2 L18.6 29.2 L17.7 29.3 L17.7 29.2 L17.4 29.2 L17.4 29.2 L16.9 29.2 L16.9 29.2 L16.5 29.2 L16.3 29.1 L16.1 29.1 L15.9 29.1 L15.8 29.1 L15.6 29.0 L15.4 29.0 L15.3 29.0 L15.2 29.0 L15.0 28.9 L14.9 28.9 L14.8 28.8 L14.7 28.8 L14.5 28.8 L14.5 28.8 L14.3 28.7 L14.2 28.7 L14.0 28.6 L13.9 28.6 L13.8 28.6 L13.7 28.5 L13.7 28.5 L13.2 28.4 L12.9 28.2 L12.9 28.2 L12.7 28.1 L12.6 28.1 L12.4 28.0 L12.1 27.8 L11.3 27.3 L10.2 26.6 L9.4 25.8 L5.6 22.0 L5.2 21.5 L4.9 20.9 L4.9 20.9 L4.9 20.8 L4.7 20.3 L4.7 20.2 L4.6 19.9 L4.5 19.3 L4.5 16.2 L4.5 16.2 L4.5 16.0 L4.6 15.9 L4.6 15.8 L4.6 15.5 L4.6 15.5 L4.7 15.3 L4.7 15.2 L4.7 15.1 L4.8 14.9 L4.9 14.7 L4.9 14.6 L5.2 14.0 L5.6 13.6 L6.2 12.9 L6.3 12.9 L6.3 12.9 L6.3 14.3 L6.3 14.6 L6.5 14.8 L6.6 14.9 L6.8 15.1 L7.1 15.1 L7.3 15.1 L7.4 15.1 L7.5 15.1 L7.6 15.0 L7.8 14.8 L7.9 14.7 L8.0 14.5 L8.0 14.3 L8.0 6.2 L8.1 6.1 L8.1 5.9 L8.1 5.8 L8.1 5.7 L8.2 5.6 L8.3 5.3 L8.5 5.1 L8.8 4.8 L9.2 4.6 L9.5 4.5 L9.9 4.5 L10.0 4.5 L10.2 4.6 L10.6 4.7 L10.6 4.7 L10.8 4.8 L11.0 4.9 L11.2 5.1 L11.3 5.3 L11.5 5.7 L11.5 5.8 L11.6 5.9 L11.6 6.1 L11.6 6.2 L11.6 9.0 L11.6 9.0 L11.6 9.1 L11.7 9.3 L11.8 9.5 L11.9 9.6 L12.2 9.8 L12.4 9.8 L12.6 9.8 L12.8 9.8 L13.0 9.7 L13.1 9.5 L13.3 9.3 L13.3 9.2 L13.3 9.1 L13.3 8.9 L13.4 8.9 L13.4 4.6 L13.3 4.5 L13.4 4.5 L13.4 4.2 L13.4 4.1 L13.4 4.0 L13.5 3.9 L13.5 3.8 L13.5 3.8 L13.6 3.6 L13.8 3.3 L13.9 3.2 L14.1 3.0 L14.2 3.0 L14.5 2.9 L14.6 2.9Z' fill='%232b1a00' fill-rule='evenodd'/%3E%3C/svg%3E\") 16 16, grabbing" },
        cursorHelp:     { cssVar: '--cursor-help',     note: 'hovering a number explained by a tooltip (e.g. the busy-footfall readouts)',
            default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffd86b'/%3E%3Cstop offset='1' stop-color='%23f5a623'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M26.1 29.7 L25.9 29.8 L25.7 30.0 L25.6 30.2 L25.6 30.5 L25.7 30.7 L25.8 30.8 L26.0 30.9 L26.1 31.0 L26.1 31.0 L26.4 31.0 L26.4 31.0 L26.5 30.9 L26.6 30.8 L26.8 30.7 L26.8 30.6 L26.9 30.4 L26.9 30.4 L26.8 30.1 L26.7 29.9 L26.5 29.7 L26.4 29.7 L26.3 29.7ZM25.6 20.1 L25.0 20.2 L24.7 20.3 L24.5 20.4 L24.0 20.7 L23.7 21.0 L23.5 21.2 L23.3 21.5 L23.0 22.0 L23.0 22.1 L22.9 22.2 L22.9 22.3 L22.9 22.4 L22.9 22.5 L22.8 22.6 L22.8 22.8 L22.9 23.0 L23.0 23.1 L23.2 23.3 L23.5 23.4 L23.7 23.3 L23.9 23.2 L24.1 23.0 L24.2 22.6 L24.2 22.5 L24.3 22.3 L24.6 22.0 L24.8 21.8 L25.2 21.6 L25.7 21.5 L25.8 21.5 L26.0 21.5 L26.2 21.4 L26.8 21.5 L27.0 21.6 L27.0 21.6 L27.1 21.6 L27.3 21.7 L27.7 21.9 L27.9 22.1 L28.1 22.3 L28.3 22.6 L28.3 22.8 L28.3 23.0 L28.2 23.1 L28.2 23.2 L28.1 23.3 L27.9 23.6 L27.7 23.7 L27.2 23.9 L27.2 23.9 L27.1 24.0 L27.0 24.0 L26.9 24.0 L26.7 24.1 L26.3 24.3 L26.2 24.5 L25.9 24.7 L25.8 24.9 L25.6 25.3 L25.6 25.4 L25.6 25.5 L25.6 25.7 L25.6 25.8 L25.6 27.5 L25.6 27.7 L25.6 27.8 L25.6 27.9 L25.7 28.0 L25.7 28.0 L25.8 28.1 L25.9 28.2 L26.0 28.2 L26.3 28.3 L26.5 28.2 L26.6 28.1 L26.7 28.0 L26.8 27.8 L26.9 27.6 L26.9 25.7 L27.0 25.6 L27.1 25.4 L27.3 25.3 L27.4 25.3 L27.5 25.3 L27.5 25.3 L27.6 25.2 L27.7 25.2 L27.8 25.1 L28.0 25.1 L28.3 24.9 L28.5 24.8 L28.8 24.5 L29.0 24.4 L29.2 24.1 L29.4 23.8 L29.4 23.7 L29.5 23.5 L29.6 23.3 L29.6 23.2 L29.6 22.8 L29.5 22.3 L29.4 22.1 L29.4 22.0 L29.2 21.7 L28.9 21.2 L28.4 20.7 L28.3 20.7 L28.0 20.5 L27.4 20.2 L27.4 20.2 L27.2 20.2 L27.1 20.2 L26.9 20.1ZM1.5 1.0 L1.5 1.0 L1.4 1.1 L1.2 1.2 L1.0 1.5 L1.0 1.7 L1.0 26.2 L1.0 26.2 L1.0 26.4 L1.1 26.6 L1.4 26.8 L1.6 26.9 L1.8 26.9 L2.1 26.8 L4.4 25.0 L4.4 25.0 L4.5 24.9 L4.6 24.8 L4.8 24.7 L4.8 24.7 L6.3 23.6 L6.8 23.2 L6.9 23.2 L6.9 23.2 L10.6 30.6 L10.7 30.7 L10.8 30.9 L10.9 30.9 L11.0 30.9 L11.1 31.0 L11.4 31.0 L11.4 31.0 L11.5 30.9 L15.9 28.8 L16.0 28.7 L16.9 28.2 L17.2 28.0 L17.3 27.8 L17.3 27.5 L17.3 27.5 L17.3 27.3 L14.5 21.7 L14.4 21.4 L13.7 20.2 L13.7 20.1 L13.8 20.1 L13.8 20.1 L19.4 20.1 L19.5 20.0 L19.7 20.0 L19.8 20.0 L19.9 19.8 L20.0 19.7 L20.0 19.6 L20.1 19.5 L20.0 19.2 L20.0 19.1 L19.8 18.9 L2.1 1.2 L1.9 1.1 L1.8 1.0 L1.8 1.0Z' fill='url(%23g)'/%3E%3Cpath d='M26.1 29.7 L25.9 29.8 L25.7 30.0 L25.6 30.2 L25.6 30.5 L25.7 30.7 L25.8 30.8 L26.0 30.9 L26.1 31.0 L26.1 31.0 L26.4 31.0 L26.4 31.0 L26.5 30.9 L26.6 30.8 L26.8 30.7 L26.8 30.6 L26.9 30.4 L26.9 30.4 L26.8 30.1 L26.7 29.9 L26.5 29.7 L26.4 29.7 L26.3 29.7ZM25.6 20.1 L25.0 20.2 L24.7 20.3 L24.5 20.4 L24.0 20.7 L23.7 21.0 L23.5 21.2 L23.3 21.5 L23.0 22.0 L23.0 22.1 L22.9 22.2 L22.9 22.3 L22.9 22.4 L22.9 22.5 L22.8 22.6 L22.8 22.8 L22.9 23.0 L23.0 23.1 L23.2 23.3 L23.5 23.4 L23.7 23.3 L23.9 23.2 L24.1 23.0 L24.2 22.6 L24.2 22.5 L24.3 22.3 L24.6 22.0 L24.8 21.8 L25.2 21.6 L25.7 21.5 L25.8 21.5 L26.0 21.5 L26.2 21.4 L26.8 21.5 L27.0 21.6 L27.0 21.6 L27.1 21.6 L27.3 21.7 L27.7 21.9 L27.9 22.1 L28.1 22.3 L28.3 22.6 L28.3 22.8 L28.3 23.0 L28.2 23.1 L28.2 23.2 L28.1 23.3 L27.9 23.6 L27.7 23.7 L27.2 23.9 L27.2 23.9 L27.1 24.0 L27.0 24.0 L26.9 24.0 L26.7 24.1 L26.3 24.3 L26.2 24.5 L25.9 24.7 L25.8 24.9 L25.6 25.3 L25.6 25.4 L25.6 25.5 L25.6 25.7 L25.6 25.8 L25.6 27.5 L25.6 27.7 L25.6 27.8 L25.6 27.9 L25.7 28.0 L25.7 28.0 L25.8 28.1 L25.9 28.2 L26.0 28.2 L26.3 28.3 L26.5 28.2 L26.6 28.1 L26.7 28.0 L26.8 27.8 L26.9 27.6 L26.9 25.7 L27.0 25.6 L27.1 25.4 L27.3 25.3 L27.4 25.3 L27.5 25.3 L27.5 25.3 L27.6 25.2 L27.7 25.2 L27.8 25.1 L28.0 25.1 L28.3 24.9 L28.5 24.8 L28.8 24.5 L29.0 24.4 L29.2 24.1 L29.4 23.8 L29.4 23.7 L29.5 23.5 L29.6 23.3 L29.6 23.2 L29.6 22.8 L29.5 22.3 L29.4 22.1 L29.4 22.0 L29.2 21.7 L28.9 21.2 L28.4 20.7 L28.3 20.7 L28.0 20.5 L27.4 20.2 L27.4 20.2 L27.2 20.2 L27.1 20.2 L26.9 20.1ZM1.5 1.0 L1.5 1.0 L1.4 1.1 L1.2 1.2 L1.0 1.5 L1.0 1.7 L1.0 26.2 L1.0 26.2 L1.0 26.4 L1.1 26.6 L1.4 26.8 L1.6 26.9 L1.8 26.9 L2.1 26.8 L4.4 25.0 L4.4 25.0 L4.5 24.9 L4.6 24.8 L4.8 24.7 L4.8 24.7 L6.3 23.6 L6.8 23.2 L6.9 23.2 L6.9 23.2 L10.6 30.6 L10.7 30.7 L10.8 30.9 L10.9 30.9 L11.0 30.9 L11.1 31.0 L11.4 31.0 L11.4 31.0 L11.5 30.9 L15.9 28.8 L16.0 28.7 L16.9 28.2 L17.2 28.0 L17.3 27.8 L17.3 27.5 L17.3 27.5 L17.3 27.3 L14.5 21.7 L14.4 21.4 L13.7 20.2 L13.7 20.1 L13.8 20.1 L13.8 20.1 L19.4 20.1 L19.5 20.0 L19.7 20.0 L19.8 20.0 L19.9 19.8 L20.0 19.7 L20.0 19.6 L20.1 19.5 L20.0 19.2 L20.0 19.1 L19.8 18.9 L2.1 1.2 L1.9 1.1 L1.8 1.0 L1.8 1.0ZM2.4 3.4 L2.4 3.4 L17.7 18.7 L17.7 18.7 L13.0 18.7 L13.0 18.8 L12.5 18.8 L12.4 18.8 L12.2 18.8 L12.1 18.9 L12.0 19.0 L12.0 19.2 L11.9 19.4 L12.0 19.7 L14.6 25.0 L15.3 26.2 L15.3 26.4 L15.7 27.2 L15.7 27.3 L15.6 27.4 L15.1 27.6 L11.6 29.4 L11.5 29.4 L11.5 29.3 L7.7 21.9 L7.6 21.7 L7.5 21.6 L7.4 21.5 L7.2 21.5 L7.1 21.5 L6.9 21.5 L6.8 21.6 L4.9 22.9 L2.6 24.7 L2.4 24.8 L2.3 24.8 L2.3 3.4Z' fill='%232b1a00' fill-rule='evenodd'/%3E%3C/svg%3E\") 1 1, help" },
    },
}

// The colours a theme sets, as CSS variables ({ '--board-accent': '#4fc3f7' }). Unknown property names are reported.
export function varsFor(kind, props) {
    const known = THEME_PROPS[kind]
    const vars = {}
    Object.entries(props || {}).forEach(([name, value]) => {
        if (!known[name]) {
            if (import.meta.env?.DEV) console.warn(`[shopCatalog] ${kind}: unknown property "${name}". Use one of: ${Object.keys(known).join(', ')}`)
            return
        }
        vars[known[name].cssVar] = value
    })
    return vars
}

// A theme's CSS variables with every property filled in (what it sets, else the default). The Shop's previews use
// this so a preview never picks up colours from whatever theme is currently equipped.
export function fullVarsFor(kind, item) {
    const vars = {}
    Object.values(THEME_PROPS[kind] || {}).forEach(p => { vars[p.cssVar] = p.default })
    return { ...vars, ...(item.vars || {}) }
}

const makeTheme = kind => (id, name, cost, props = {}, description = '', tier = 'standard') =>
    ({ id, name, description, cost, tier, vars: varsFor(kind, props) })
const hyperLinkTheme = makeTheme('hyperLinkTheme')
const generalTheme = makeTheme('generalTheme')
const cursorTheme = makeTheme('cursorTheme')

// boardTheme takes two extra, optional sounds (hoverSound/clickSource) that only the Terminal Board's own
// buttons play - see playBoardHoverSound()/playBoardClickSound() in utils/sound.js. Leave them out and the
// board keeps using the game's usual click/hover sounds, exactly as it does today.
const boardTheme = (id, name, cost, props = {}, description = '', tier = 'standard', sounds = {}) =>
    ({ id, name, description, cost, tier, vars: varsFor('boardTheme', props), hoverSound: sounds.hoverSound, clickSource: sounds.clickSource })

// A workSound can take one file (src) or an array (srcs) for a click that picks a different sample each time.
const workSound = (id, name, cost, fileOrFiles, description = '', tier = 'standard') =>
    ({ id, name, description, cost, tier, ...(Array.isArray(fileOrFiles) ? { srcs: fileOrFiles } : { src: fileOrFiles }) })

// Same shape as workSound (one file, or several to pick a different one from) - reused for Opening audios, the
// sound that plays when you first click through the loading screen and when you finish building your first city.
const openingSound = workSound

// Builds a complete cursor set (default/pointer/grab/grabbing) by recolouring the same shapes the Ocean cursor
// above uses - give it five hex colours and get a full, working cursor theme with no SVG-writing. Every
// bundle's cursor piece below is built this way: a real recolour to start from, not a redrawn shape. Swap in a
// genuinely new shape instead for something more special, or just tweak these five colours.
const CURSOR_TEMPLATE = {
    default: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='{{A}}'/%3E%3Cstop offset='1' stop-color='{{B}}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M1.7 1.0 L1.7 1.0 L1.6 1.1 L1.4 1.1 L1.2 1.3 L1.1 1.5 L1.1 1.6 L1.0 1.6 L1.0 1.7 L1.0 1.8 L1.0 18.6 L1.0 18.8 L1.0 18.8 L1.1 19.0 L1.2 19.1 L1.4 19.3 L1.5 19.3 L1.6 19.3 L1.7 19.4 L1.8 19.4 L2.0 19.4 L2.2 19.4 L2.4 19.3 L2.5 19.2 L2.7 19.0 L3.2 18.6 L3.4 18.4 L3.5 18.3 L5.5 16.5 L5.6 16.5 L5.6 16.6 L5.6 16.7 L5.7 16.8 L5.7 16.8 L5.7 16.9 L5.7 16.9 L5.8 17.0 L5.8 17.0 L5.8 17.1 L5.8 17.1 L5.9 17.2 L5.9 17.2 L6.0 17.6 L6.0 17.6 L6.1 17.7 L6.1 17.7 L6.1 17.8 L6.1 17.8 L6.2 17.9 L6.2 17.9 L6.2 18.1 L6.2 18.1 L6.3 18.2 L6.3 18.2 L6.4 18.4 L6.4 18.4 L6.4 18.5 L6.5 18.6 L6.5 18.7 L6.5 18.7 L6.6 18.9 L6.6 19.1 L6.7 19.1 L6.7 19.2 L6.8 19.3 L6.8 19.3 L6.8 19.5 L6.8 19.5 L6.9 19.6 L6.9 19.7 L6.9 19.7 L6.9 19.7 L7.0 19.8 L7.0 19.9 L7.1 20.0 L7.1 20.0 L7.1 20.1 L7.1 20.2 L7.1 20.2 L7.1 20.2 L7.2 20.3 L7.2 20.4 L7.3 20.5 L7.3 20.6 L7.3 20.6 L7.3 20.7 L7.4 20.8 L7.5 21.0 L7.5 21.0 L7.5 21.1 L7.5 21.1 L7.5 21.2 L7.6 21.2 L7.6 21.4 L7.7 21.4 L7.7 21.5 L7.7 21.5 L7.7 21.6 L7.7 21.6 L7.7 21.7 L7.8 21.9 L7.8 21.9 L7.9 22.1 L7.9 22.1 L8.0 22.3 L8.0 22.3 L8.2 22.7 L8.3 22.8 L8.5 23.0 L8.6 23.0 L8.6 23.0 L8.9 23.0 L8.9 23.0 L9.0 23.0 L9.1 22.9 L9.1 22.9 L9.3 22.8 L9.3 22.8 L9.5 22.7 L9.5 22.7 L9.6 22.7 L9.6 22.7 L9.8 22.6 L9.9 22.6 L10.0 22.5 L10.0 22.5 L10.1 22.5 L10.1 22.5 L10.5 22.3 L10.5 22.3 L10.6 22.3 L10.6 22.3 L10.7 22.2 L10.9 22.1 L11.0 22.1 L11.0 22.1 L11.1 22.1 L11.1 22.1 L12.0 21.7 L12.1 21.5 L12.2 21.4 L12.3 21.3 L12.3 21.3 L12.3 21.2 L12.3 21.2 L12.3 21.0 L12.2 20.8 L12.2 20.8 L12.2 20.6 L12.1 20.6 L12.1 20.5 L12.1 20.4 L12.1 20.4 L12.0 20.3 L12.0 20.2 L12.0 20.1 L12.0 20.1 L11.9 20.0 L11.9 20.0 L11.9 20.0 L11.8 19.8 L11.8 19.8 L11.8 19.7 L11.7 19.5 L11.7 19.5 L11.6 19.3 L11.6 19.3 L11.6 19.2 L11.6 19.2 L11.5 19.1 L11.5 19.1 L11.5 19.0 L11.5 19.0 L11.4 18.8 L11.4 18.8 L11.3 18.7 L11.3 18.7 L11.3 18.6 L11.3 18.6 L11.3 18.5 L11.3 18.5 L11.2 18.3 L11.2 18.3 L11.1 18.1 L11.1 18.1 L11.1 18.0 L11.0 18.0 L11.0 17.9 L11.0 17.9 L11.0 17.8 L11.0 17.8 L10.9 17.7 L10.9 17.7 L10.8 17.5 L10.8 17.5 L10.8 17.4 L10.8 17.4 L10.7 17.2 L10.7 17.0 L10.6 17.0 L10.6 16.9 L10.6 16.9 L10.6 16.8 L10.5 16.8 L10.5 16.6 L10.4 16.6 L10.4 16.5 L10.4 16.4 L10.3 16.2 L10.3 16.2 L10.3 16.1 L10.2 16.1 L10.2 16.0 L10.2 16.0 L10.2 15.9 L10.1 15.8 L10.1 15.7 L10.0 15.6 L10.0 15.5 L9.9 15.3 L9.9 15.3 L9.9 15.3 L9.9 15.2 L9.8 15.0 L9.8 14.9 L13.8 14.9 L14.0 14.9 L14.3 14.8 L14.4 14.7 L14.5 14.6 L14.6 14.4 L14.7 14.3 L14.7 14.1 L14.7 13.9 L14.7 13.7 L14.6 13.6 L14.4 13.3 L2.5 1.2 L2.3 1.1 L2.2 1.0 L2.1 1.0 L2.1 1.0Z' fill='url(%23g)'/%3E%3Cpath d='M1.7 1.0 L1.7 1.0 L1.6 1.1 L1.4 1.1 L1.2 1.3 L1.1 1.5 L1.1 1.6 L1.0 1.6 L1.0 1.7 L1.0 1.8 L1.0 18.6 L1.0 18.8 L1.0 18.8 L1.1 19.0 L1.2 19.1 L1.4 19.3 L1.5 19.3 L1.6 19.3 L1.7 19.4 L1.8 19.4 L2.0 19.4 L2.2 19.4 L2.4 19.3 L2.5 19.2 L2.7 19.0 L3.2 18.6 L3.4 18.4 L3.5 18.3 L5.5 16.5 L5.6 16.5 L5.6 16.6 L5.6 16.7 L5.7 16.8 L5.7 16.8 L5.7 16.9 L5.7 16.9 L5.8 17.0 L5.8 17.0 L5.8 17.1 L5.8 17.1 L5.9 17.2 L5.9 17.2 L6.0 17.6 L6.0 17.6 L6.1 17.7 L6.1 17.7 L6.1 17.8 L6.1 17.8 L6.2 17.9 L6.2 17.9 L6.2 18.1 L6.2 18.1 L6.3 18.2 L6.3 18.2 L6.4 18.4 L6.4 18.4 L6.4 18.5 L6.5 18.6 L6.5 18.7 L6.5 18.7 L6.6 18.9 L6.6 19.1 L6.7 19.1 L6.7 19.2 L6.8 19.3 L6.8 19.3 L6.8 19.5 L6.8 19.5 L6.9 19.6 L6.9 19.7 L6.9 19.7 L6.9 19.7 L7.0 19.8 L7.0 19.9 L7.1 20.0 L7.1 20.0 L7.1 20.1 L7.1 20.2 L7.1 20.2 L7.1 20.2 L7.2 20.3 L7.2 20.4 L7.3 20.5 L7.3 20.6 L7.3 20.6 L7.3 20.7 L7.4 20.8 L7.5 21.0 L7.5 21.0 L7.5 21.1 L7.5 21.1 L7.5 21.2 L7.6 21.2 L7.6 21.4 L7.7 21.4 L7.7 21.5 L7.7 21.5 L7.7 21.6 L7.7 21.6 L7.7 21.7 L7.8 21.9 L7.8 21.9 L7.9 22.1 L7.9 22.1 L8.0 22.3 L8.0 22.3 L8.2 22.7 L8.3 22.8 L8.5 23.0 L8.6 23.0 L8.6 23.0 L8.9 23.0 L8.9 23.0 L9.0 23.0 L9.1 22.9 L9.1 22.9 L9.3 22.8 L9.3 22.8 L9.5 22.7 L9.5 22.7 L9.6 22.7 L9.6 22.7 L9.8 22.6 L9.9 22.6 L10.0 22.5 L10.0 22.5 L10.1 22.5 L10.1 22.5 L10.5 22.3 L10.5 22.3 L10.6 22.3 L10.6 22.3 L10.7 22.2 L10.9 22.1 L11.0 22.1 L11.0 22.1 L11.1 22.1 L11.1 22.1 L12.0 21.7 L12.1 21.5 L12.2 21.4 L12.3 21.3 L12.3 21.3 L12.3 21.2 L12.3 21.2 L12.3 21.0 L12.2 20.8 L12.2 20.8 L12.2 20.6 L12.1 20.6 L12.1 20.5 L12.1 20.4 L12.1 20.4 L12.0 20.3 L12.0 20.2 L12.0 20.1 L12.0 20.1 L11.9 20.0 L11.9 20.0 L11.9 20.0 L11.8 19.8 L11.8 19.8 L11.8 19.7 L11.7 19.5 L11.7 19.5 L11.6 19.3 L11.6 19.3 L11.6 19.2 L11.6 19.2 L11.5 19.1 L11.5 19.1 L11.5 19.0 L11.5 19.0 L11.4 18.8 L11.4 18.8 L11.3 18.7 L11.3 18.7 L11.3 18.6 L11.3 18.6 L11.3 18.5 L11.3 18.5 L11.2 18.3 L11.2 18.3 L11.1 18.1 L11.1 18.1 L11.1 18.0 L11.0 18.0 L11.0 17.9 L11.0 17.9 L11.0 17.8 L11.0 17.8 L10.9 17.7 L10.9 17.7 L10.8 17.5 L10.8 17.5 L10.8 17.4 L10.8 17.4 L10.7 17.2 L10.7 17.0 L10.6 17.0 L10.6 16.9 L10.6 16.9 L10.6 16.8 L10.5 16.8 L10.5 16.6 L10.4 16.6 L10.4 16.5 L10.4 16.4 L10.3 16.2 L10.3 16.2 L10.3 16.1 L10.2 16.1 L10.2 16.0 L10.2 16.0 L10.2 15.9 L10.1 15.8 L10.1 15.7 L10.0 15.6 L10.0 15.5 L9.9 15.3 L9.9 15.3 L9.9 15.3 L9.9 15.2 L9.8 15.0 L9.8 14.9 L13.8 14.9 L14.0 14.9 L14.3 14.8 L14.4 14.7 L14.5 14.6 L14.6 14.4 L14.7 14.3 L14.7 14.1 L14.7 13.9 L14.7 13.7 L14.6 13.6 L14.4 13.3 L2.5 1.2 L2.3 1.1 L2.2 1.0 L2.1 1.0 L2.1 1.0ZM2.4 3.1 L12.7 13.5 L12.7 13.6 L8.6 13.6 L8.5 13.6 L8.3 13.7 L8.2 13.8 L8.1 14.0 L8.1 14.1 L8.1 14.3 L8.1 14.5 L8.2 14.8 L8.2 14.8 L8.3 14.9 L8.3 15.0 L8.4 15.1 L8.4 15.1 L8.4 15.3 L8.5 15.4 L8.5 15.5 L8.5 15.5 L8.6 15.6 L8.6 15.6 L8.6 15.7 L8.7 15.8 L8.7 15.9 L8.7 15.9 L8.7 16.0 L8.7 16.1 L8.8 16.1 L8.8 16.1 L8.8 16.2 L8.8 16.3 L8.9 16.3 L8.9 16.4 L9.0 16.5 L9.0 16.5 L9.0 16.7 L9.0 16.7 L9.1 16.8 L9.1 16.9 L9.1 16.9 L9.1 16.9 L9.2 17.0 L9.2 17.1 L9.2 17.2 L9.3 17.3 L9.5 17.7 L9.5 17.8 L9.5 17.8 L9.5 17.9 L9.6 17.9 L9.6 18.0 L9.6 18.0 L9.6 18.1 L9.6 18.1 L9.6 18.2 L9.7 18.2 L9.7 18.3 L9.7 18.3 L9.7 18.4 L9.8 18.6 L9.8 18.6 L10.1 19.2 L10.1 19.2 L10.1 19.3 L10.1 19.3 L10.2 19.5 L10.2 19.5 L10.3 19.6 L10.3 19.8 L10.4 19.9 L10.4 19.9 L10.4 20.0 L10.4 20.0 L10.5 20.1 L10.5 20.1 L10.5 20.3 L10.5 20.3 L10.6 20.4 L10.6 20.4 L10.6 20.5 L10.6 20.5 L10.7 20.6 L10.7 20.6 L10.7 20.7 L10.7 20.7 L10.7 20.7 L10.6 20.8 L10.6 20.8 L10.4 20.9 L10.4 20.9 L10.2 20.9 L10.2 20.9 L10.1 21.0 L10.1 21.0 L10.0 21.1 L9.9 21.1 L9.7 21.2 L9.7 21.2 L9.6 21.2 L9.6 21.2 L9.6 21.2 L9.3 21.3 L9.2 21.4 L9.2 21.4 L9.2 21.4 L9.1 21.4 L9.1 21.3 L9.1 21.3 L9.0 21.1 L8.9 20.9 L8.9 20.9 L8.9 20.9 L8.9 20.8 L8.9 20.8 L8.8 20.7 L8.8 20.7 L8.7 20.5 L8.7 20.5 L8.7 20.4 L8.7 20.3 L8.6 20.3 L8.6 20.2 L8.6 20.2 L8.6 20.1 L8.5 20.0 L8.5 19.9 L8.5 19.9 L8.5 19.8 L8.4 19.8 L8.4 19.7 L8.4 19.7 L8.4 19.6 L8.3 19.5 L8.3 19.4 L8.0 18.9 L8.0 18.8 L8.0 18.8 L8.0 18.6 L7.9 18.6 L7.9 18.5 L7.9 18.4 L7.9 18.4 L7.8 18.4 L7.8 18.2 L7.7 18.1 L7.7 18.1 L7.7 17.9 L7.7 17.9 L7.6 17.7 L7.6 17.7 L7.5 17.5 L7.5 17.5 L7.4 17.3 L7.4 17.3 L7.4 17.3 L7.4 17.2 L7.3 17.1 L7.3 17.1 L7.3 17.0 L7.3 17.0 L7.2 16.9 L7.2 16.9 L7.1 16.7 L7.1 16.7 L7.1 16.6 L7.1 16.6 L7.0 16.4 L7.0 16.3 L6.9 16.2 L6.9 16.2 L6.9 16.1 L6.9 16.1 L6.8 16.0 L6.8 15.9 L6.7 15.8 L6.7 15.8 L6.7 15.6 L6.7 15.6 L6.6 15.4 L6.6 15.4 L6.5 15.3 L6.4 15.1 L6.3 14.9 L6.2 14.8 L6.0 14.7 L5.9 14.7 L5.7 14.7 L5.4 14.8 L2.4 17.4 L2.4 17.5 L2.4 17.4 L2.4 3.1Z' fill='{{STROKE}}' fill-rule='evenodd'/%3E%3C/svg%3E\") 1 1, default",
    pointer: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='{{A}}'/%3E%3Cstop offset='1' stop-color='{{B}}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M10.1 1.2 L9.7 1.4 L9.6 1.5 L9.5 1.5 L9.1 1.8 L8.8 2.1 L8.8 2.2 L8.7 2.3 L8.7 2.3 L8.5 2.5 L8.4 2.8 L8.4 2.8 L8.4 2.9 L8.2 3.3 L8.2 3.4 L8.2 3.7 L8.2 16.5 L8.1 16.5 L7.5 16.1 L7.4 16.1 L7.3 16.0 L7.2 15.9 L6.6 15.5 L6.5 15.5 L6.4 15.4 L6.2 15.3 L6.1 15.2 L6.1 15.2 L5.9 15.1 L5.9 15.1 L5.6 14.9 L5.6 14.9 L5.4 14.8 L5.4 14.8 L5.3 14.7 L5.1 14.6 L4.5 14.4 L4.4 14.4 L4.2 14.4 L3.7 14.4 L3.5 14.4 L3.3 14.4 L3.2 14.5 L3.1 14.5 L3.0 14.5 L2.9 14.5 L2.8 14.6 L2.8 14.6 L2.7 14.7 L2.5 14.7 L2.1 15.0 L1.7 15.5 L1.4 15.8 L1.4 15.8 L1.4 15.8 L1.3 16.1 L1.1 16.6 L1.1 16.6 L1.0 16.9 L1.0 17.2 L1.0 17.2 L1.0 17.8 L1.1 18.0 L1.1 18.1 L1.1 18.1 L1.1 18.2 L1.2 18.3 L1.2 18.4 L1.3 18.5 L1.3 18.5 L1.3 18.7 L1.6 19.0 L1.6 19.1 L1.6 19.1 L1.7 19.2 L1.7 19.3 L2.2 20.1 L2.3 20.3 L2.3 20.3 L2.7 20.8 L2.7 21.0 L2.8 21.0 L2.8 21.0 L2.8 21.1 L2.9 21.2 L3.3 21.8 L3.3 21.8 L3.4 22.0 L3.4 22.0 L3.4 22.0 L3.4 22.1 L3.5 22.2 L3.8 22.7 L3.8 22.8 L4.0 23.0 L4.0 23.0 L4.4 23.6 L4.4 23.7 L4.4 23.7 L4.5 23.8 L4.5 23.8 L4.6 24.0 L4.6 24.0 L4.6 24.0 L4.9 24.5 L5.0 24.5 L5.0 24.6 L5.1 24.7 L5.1 24.8 L5.4 25.3 L5.4 25.3 L5.5 25.5 L5.5 25.5 L5.6 25.6 L5.6 25.6 L5.7 25.7 L6.0 26.3 L6.0 26.3 L6.2 26.5 L6.2 26.6 L7.3 28.3 L7.7 28.8 L8.2 29.4 L8.7 29.8 L9.2 30.1 L9.3 30.1 L9.4 30.2 L9.8 30.4 L9.8 30.4 L10.0 30.5 L10.2 30.6 L10.3 30.6 L10.4 30.6 L10.5 30.7 L10.6 30.7 L10.7 30.8 L10.8 30.8 L10.9 30.8 L11.1 30.8 L11.2 30.9 L11.3 30.9 L11.5 30.9 L11.8 31.0 L11.8 31.0 L11.9 31.0 L20.1 31.0 L20.2 31.0 L20.5 30.9 L20.7 30.9 L20.8 30.9 L21.0 30.8 L21.2 30.8 L21.2 30.8 L21.3 30.8 L21.4 30.7 L21.5 30.7 L21.6 30.7 L21.7 30.6 L21.9 30.5 L22.0 30.5 L22.5 30.3 L22.9 30.0 L22.9 30.0 L23.0 30.0 L23.1 29.9 L23.1 29.9 L23.7 29.4 L24.3 28.8 L24.7 28.3 L24.9 28.1 L24.9 27.9 L25.0 27.8 L25.0 27.8 L25.0 27.7 L25.2 27.4 L25.3 27.3 L25.3 27.2 L25.4 27.0 L25.6 26.2 L25.8 25.5 L25.8 25.0 L25.8 25.0 L25.8 14.3 L25.7 13.8 L25.7 13.7 L25.7 13.6 L25.6 13.4 L25.6 13.4 L25.6 13.2 L25.4 12.9 L25.2 12.6 L24.8 12.2 L24.6 12.0 L24.3 11.8 L23.9 11.6 L23.5 11.5 L23.3 11.5 L23.2 11.4 L22.7 11.4 L22.7 11.4 L22.5 11.4 L22.4 11.5 L22.3 11.5 L22.1 11.5 L22.0 11.6 L21.9 11.6 L21.8 11.6 L21.8 11.7 L21.7 11.7 L21.6 11.7 L21.6 11.7 L21.2 11.2 L20.8 10.8 L20.6 10.7 L20.4 10.5 L20.1 10.4 L20.1 10.4 L20.0 10.3 L19.6 10.2 L19.4 10.2 L19.3 10.1 L18.6 10.1 L18.4 10.2 L18.3 10.2 L18.1 10.3 L18.1 10.3 L17.8 10.4 L17.7 10.4 L17.6 10.4 L17.4 10.0 L17.0 9.6 L16.6 9.3 L16.1 9.0 L16.1 9.0 L16.0 9.0 L15.9 9.0 L15.7 8.9 L15.7 8.9 L15.5 8.9 L15.3 8.9 L15.3 8.8 L14.6 8.9 L14.1 9.0 L14.0 8.9 L14.0 3.6 L14.0 3.4 L14.0 3.3 L13.9 3.1 L13.9 3.1 L13.9 3.0 L13.8 2.7 L13.7 2.5 L13.4 2.1 L13.0 1.7 L12.7 1.5 L12.7 1.5 L12.6 1.4 L12.3 1.2 L12.2 1.2 L12.1 1.2 L12.0 1.2 L12.0 1.1 L11.9 1.1 L11.7 1.1 L11.5 1.0 L11.5 1.0 L11.5 1.0 L10.7 1.0 L10.7 1.0 L10.5 1.1Z' fill='{{FILL}}'/%3E%3Cpath d='M10.1 1.2 L9.7 1.4 L9.6 1.5 L9.5 1.5 L9.1 1.8 L8.8 2.1 L8.8 2.2 L8.7 2.3 L8.7 2.3 L8.5 2.5 L8.4 2.8 L8.4 2.8 L8.4 2.9 L8.2 3.3 L8.2 3.4 L8.2 3.7 L8.2 16.5 L8.1 16.5 L7.5 16.1 L7.4 16.1 L7.3 16.0 L7.2 15.9 L6.6 15.5 L6.5 15.5 L6.4 15.4 L6.2 15.3 L6.1 15.2 L6.1 15.2 L5.9 15.1 L5.9 15.1 L5.6 14.9 L5.6 14.9 L5.4 14.8 L5.4 14.8 L5.3 14.7 L5.1 14.6 L4.5 14.4 L4.4 14.4 L4.2 14.4 L3.7 14.4 L3.5 14.4 L3.3 14.4 L3.2 14.5 L3.1 14.5 L3.0 14.5 L2.9 14.5 L2.8 14.6 L2.8 14.6 L2.7 14.7 L2.5 14.7 L2.1 15.0 L1.7 15.5 L1.4 15.8 L1.4 15.8 L1.4 15.8 L1.3 16.1 L1.1 16.6 L1.1 16.6 L1.0 16.9 L1.0 17.2 L1.0 17.2 L1.0 17.8 L1.1 18.0 L1.1 18.1 L1.1 18.1 L1.1 18.2 L1.2 18.3 L1.2 18.4 L1.3 18.5 L1.3 18.5 L1.3 18.7 L1.6 19.0 L1.6 19.1 L1.6 19.1 L1.7 19.2 L1.7 19.3 L2.2 20.1 L2.3 20.3 L2.3 20.3 L2.7 20.8 L2.7 21.0 L2.8 21.0 L2.8 21.0 L2.8 21.1 L2.9 21.2 L3.3 21.8 L3.3 21.8 L3.4 22.0 L3.4 22.0 L3.4 22.0 L3.4 22.1 L3.5 22.2 L3.8 22.7 L3.8 22.8 L4.0 23.0 L4.0 23.0 L4.4 23.6 L4.4 23.7 L4.4 23.7 L4.5 23.8 L4.5 23.8 L4.6 24.0 L4.6 24.0 L4.6 24.0 L4.9 24.5 L5.0 24.5 L5.0 24.6 L5.1 24.7 L5.1 24.8 L5.4 25.3 L5.4 25.3 L5.5 25.5 L5.5 25.5 L5.6 25.6 L5.6 25.6 L5.7 25.7 L6.0 26.3 L6.0 26.3 L6.2 26.5 L6.2 26.6 L7.3 28.3 L7.7 28.8 L8.2 29.4 L8.7 29.8 L9.2 30.1 L9.3 30.1 L9.4 30.2 L9.8 30.4 L9.8 30.4 L10.0 30.5 L10.2 30.6 L10.3 30.6 L10.4 30.6 L10.5 30.7 L10.6 30.7 L10.7 30.8 L10.8 30.8 L10.9 30.8 L11.1 30.8 L11.2 30.9 L11.3 30.9 L11.5 30.9 L11.8 31.0 L11.8 31.0 L11.9 31.0 L20.1 31.0 L20.2 31.0 L20.5 30.9 L20.7 30.9 L20.8 30.9 L21.0 30.8 L21.2 30.8 L21.2 30.8 L21.3 30.8 L21.4 30.7 L21.5 30.7 L21.6 30.7 L21.7 30.6 L21.9 30.5 L22.0 30.5 L22.5 30.3 L22.9 30.0 L22.9 30.0 L23.0 30.0 L23.1 29.9 L23.1 29.9 L23.7 29.4 L24.3 28.8 L24.7 28.3 L24.9 28.1 L24.9 27.9 L25.0 27.8 L25.0 27.8 L25.0 27.7 L25.2 27.4 L25.3 27.3 L25.3 27.2 L25.4 27.0 L25.6 26.2 L25.8 25.5 L25.8 25.0 L25.8 25.0 L25.8 14.3 L25.7 13.8 L25.7 13.7 L25.7 13.6 L25.6 13.4 L25.6 13.4 L25.6 13.2 L25.4 12.9 L25.2 12.6 L24.8 12.2 L24.6 12.0 L24.3 11.8 L23.9 11.6 L23.5 11.5 L23.3 11.5 L23.2 11.4 L22.7 11.4 L22.7 11.4 L22.5 11.4 L22.4 11.5 L22.3 11.5 L22.1 11.5 L22.0 11.6 L21.9 11.6 L21.8 11.6 L21.8 11.7 L21.7 11.7 L21.6 11.7 L21.6 11.7 L21.2 11.2 L20.8 10.8 L20.6 10.7 L20.4 10.5 L20.1 10.4 L20.1 10.4 L20.0 10.3 L19.6 10.2 L19.4 10.2 L19.3 10.1 L18.6 10.1 L18.4 10.2 L18.3 10.2 L18.1 10.3 L18.1 10.3 L17.8 10.4 L17.7 10.4 L17.6 10.4 L17.4 10.0 L17.0 9.6 L16.6 9.3 L16.1 9.0 L16.1 9.0 L16.0 9.0 L15.9 9.0 L15.7 8.9 L15.7 8.9 L15.5 8.9 L15.3 8.9 L15.3 8.8 L14.6 8.9 L14.1 9.0 L14.0 8.9 L14.0 3.6 L14.0 3.4 L14.0 3.3 L13.9 3.1 L13.9 3.1 L13.9 3.0 L13.8 2.7 L13.7 2.5 L13.4 2.1 L13.0 1.7 L12.7 1.5 L12.7 1.5 L12.6 1.4 L12.3 1.2 L12.2 1.2 L12.1 1.2 L12.0 1.2 L12.0 1.1 L11.9 1.1 L11.7 1.1 L11.5 1.0 L11.5 1.0 L11.5 1.0 L10.7 1.0 L10.7 1.0 L10.5 1.1ZM10.7 3.0 L10.8 3.0 L11.1 2.9 L11.4 3.0 L11.6 3.1 L11.8 3.2 L11.9 3.4 L12.0 3.6 L12.1 3.8 L12.1 11.7 L12.1 11.7 L12.1 11.8 L12.1 17.1 L12.1 17.2 L12.2 17.3 L12.2 17.4 L12.2 17.5 L12.4 17.7 L12.5 17.8 L12.8 17.9 L12.9 17.9 L13.3 17.9 L13.4 17.9 L13.5 17.9 L13.7 17.8 L13.8 17.6 L14.0 17.4 L14.0 17.2 L14.0 11.8 L14.0 11.8 L14.0 11.6 L14.1 11.4 L14.1 11.3 L14.1 11.3 L14.3 11.1 L14.5 11.0 L14.7 10.8 L14.9 10.8 L15.2 10.8 L15.4 10.8 L15.6 11.0 L15.8 11.2 L15.9 11.3 L15.9 11.4 L16.0 11.5 L16.0 11.6 L16.0 11.7 L16.0 12.8 L16.0 12.8 L16.0 17.0 L16.0 17.2 L16.1 17.4 L16.3 17.6 L16.4 17.8 L16.7 17.9 L17.1 17.9 L17.2 17.9 L17.4 17.9 L17.7 17.7 L17.8 17.5 L17.9 17.3 L18.0 17.1 L18.0 12.9 L18.0 12.7 L18.1 12.5 L18.3 12.3 L18.5 12.2 L18.6 12.1 L18.8 12.1 L19.1 12.1 L19.1 12.1 L19.3 12.1 L19.4 12.2 L19.6 12.3 L19.7 12.5 L19.8 12.7 L19.8 12.7 L19.9 12.8 L19.9 13.0 L19.9 14.0 L19.9 14.1 L19.9 17.1 L20.0 17.3 L20.0 17.4 L20.0 17.4 L20.2 17.6 L20.4 17.8 L20.6 17.9 L20.8 17.9 L21.0 17.9 L21.1 17.9 L21.3 17.9 L21.5 17.8 L21.6 17.6 L21.8 17.4 L21.8 17.3 L21.8 17.2 L21.9 17.1 L21.9 14.1 L21.9 14.0 L21.9 14.0 L22.1 13.8 L22.2 13.7 L22.4 13.5 L22.5 13.5 L22.6 13.4 L22.7 13.4 L22.7 13.4 L23.0 13.4 L23.0 13.4 L23.1 13.4 L23.4 13.5 L23.7 13.8 L23.8 14.0 L23.8 14.2 L23.8 25.2 L23.8 25.5 L23.8 25.6 L23.7 25.8 L23.7 25.9 L23.7 26.0 L23.7 26.1 L23.6 26.2 L23.6 26.2 L23.6 26.3 L23.5 26.4 L23.5 26.5 L23.5 26.5 L23.2 27.1 L22.9 27.4 L22.6 27.8 L22.1 28.2 L21.6 28.5 L21.2 28.7 L21.2 28.7 L21.1 28.8 L20.5 29.0 L20.4 29.0 L20.2 29.0 L19.7 29.1 L19.6 29.1 L12.4 29.1 L12.3 29.1 L11.8 29.0 L11.2 28.9 L10.7 28.7 L10.3 28.5 L9.9 28.3 L9.5 27.9 L9.2 27.7 L8.9 27.3 L8.7 26.9 L8.7 26.9 L8.3 26.3 L8.3 26.3 L8.3 26.2 L8.2 26.2 L8.2 26.1 L8.1 26.0 L8.1 25.9 L7.8 25.4 L7.8 25.4 L7.6 25.2 L7.6 25.2 L7.5 25.0 L7.5 25.0 L7.4 24.8 L6.6 23.6 L6.5 23.4 L6.5 23.4 L6.2 22.8 L6.1 22.8 L6.1 22.7 L6.1 22.6 L6.1 22.6 L5.9 22.5 L5.9 22.4 L5.6 21.9 L5.6 21.9 L5.5 21.7 L5.5 21.7 L5.4 21.5 L5.4 21.5 L5.2 21.3 L4.5 20.1 L4.4 19.9 L4.4 19.9 L4.0 19.3 L4.0 19.2 L3.9 19.2 L3.9 19.1 L3.9 19.1 L3.8 18.9 L3.8 18.9 L3.7 18.9 L3.0 17.7 L2.9 17.5 L2.9 17.1 L3.0 16.9 L3.1 16.7 L3.4 16.5 L3.6 16.4 L3.8 16.3 L4.2 16.3 L4.4 16.4 L4.7 16.6 L4.7 16.6 L4.9 16.7 L5.5 17.1 L5.6 17.2 L5.7 17.2 L5.8 17.3 L5.9 17.3 L6.0 17.4 L6.6 17.8 L6.7 17.9 L6.8 17.9 L6.9 18.0 L7.0 18.0 L7.1 18.1 L7.2 18.2 L8.0 18.7 L8.2 18.8 L8.3 18.9 L8.4 18.9 L8.7 19.2 L8.7 19.2 L8.8 19.2 L8.9 19.2 L9.0 19.3 L9.2 19.3 L9.4 19.2 L9.5 19.2 L9.8 19.1 L9.9 18.9 L10.0 18.7 L10.0 18.7 L10.1 18.6 L10.1 18.5 L10.1 18.4 L10.1 18.1 L10.1 18.1 L10.1 3.9 L10.2 3.7 L10.2 3.6 L10.3 3.4 L10.5 3.1Z' fill='{{STROKE}}' fill-rule='evenodd'/%3E%3C/svg%3E\") 11 2, pointer",
    grab: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='{{A}}'/%3E%3Cstop offset='1' stop-color='{{B}}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M15.9 1.0 L15.9 1.0 L15.7 1.1 L15.6 1.1 L15.5 1.1 L15.4 1.2 L15.3 1.2 L14.9 1.4 L14.8 1.4 L14.7 1.5 L14.5 1.6 L14.1 2.0 L13.9 2.3 L13.8 2.5 L13.7 2.6 L13.5 2.5 L13.5 2.5 L13.4 2.5 L13.3 2.5 L13.2 2.4 L13.1 2.4 L13.0 2.3 L12.8 2.3 L12.7 2.3 L12.6 2.3 L12.6 2.3 L12.2 2.3 L12.2 2.3 L12.1 2.3 L12.0 2.3 L11.9 2.3 L11.7 2.4 L11.6 2.4 L11.4 2.5 L11.3 2.5 L11.0 2.7 L10.9 2.8 L10.8 2.8 L10.5 3.1 L10.1 3.4 L9.8 3.8 L9.7 4.1 L9.7 4.2 L9.6 4.5 L9.6 4.5 L9.5 4.7 L9.5 5.2 L9.5 5.2 L9.5 13.6 L9.5 13.7 L9.4 13.7 L9.2 13.7 L8.8 13.8 L8.7 13.8 L8.5 13.8 L8.4 13.9 L8.3 13.9 L8.2 13.9 L8.1 13.9 L8.0 14.0 L7.9 14.0 L7.9 14.0 L7.8 14.1 L7.7 14.1 L7.3 14.3 L7.2 14.4 L7.2 14.4 L6.7 14.7 L6.4 15.0 L6.1 15.2 L5.9 15.5 L5.5 16.1 L5.2 16.6 L5.2 16.7 L5.2 16.7 L5.2 16.8 L5.1 17.1 L4.9 17.7 L4.9 18.1 L4.9 18.2 L4.9 19.0 L4.9 19.3 L4.9 19.7 L5.0 20.1 L5.0 20.4 L5.1 21.0 L5.1 21.2 L5.2 21.7 L5.3 21.8 L5.4 22.2 L5.4 22.3 L5.4 22.4 L5.4 22.6 L5.5 22.9 L5.5 22.9 L5.6 23.1 L5.6 23.2 L5.6 23.2 L5.7 23.3 L5.7 23.4 L5.8 23.7 L5.8 23.8 L5.8 23.8 L5.9 23.9 L5.9 24.0 L5.9 24.0 L6.0 24.2 L6.1 24.4 L6.1 24.4 L6.1 24.5 L6.1 24.6 L6.3 24.9 L6.5 25.4 L6.6 25.6 L6.7 25.8 L6.8 25.8 L6.8 25.9 L6.8 25.9 L6.8 26.0 L7.1 26.4 L7.4 26.9 L7.8 27.5 L8.3 28.1 L8.7 28.5 L9.2 28.9 L9.6 29.3 L10.1 29.7 L10.5 29.9 L11.1 30.3 L11.3 30.4 L11.4 30.4 L11.6 30.5 L11.6 30.5 L11.7 30.6 L11.8 30.6 L11.9 30.6 L11.9 30.7 L12.2 30.8 L12.3 30.8 L12.4 30.8 L12.4 30.8 L12.8 30.9 L13.2 31.0 L13.2 31.0 L21.4 31.0 L21.5 31.0 L21.8 30.9 L22.0 30.9 L22.1 30.9 L22.3 30.8 L22.4 30.8 L23.0 30.6 L23.0 30.6 L23.1 30.6 L23.3 30.5 L23.4 30.5 L23.5 30.4 L23.5 30.4 L23.7 30.3 L23.8 30.3 L23.8 30.2 L23.9 30.2 L24.2 30.0 L24.3 29.9 L24.4 29.9 L24.8 29.6 L25.4 29.1 L25.7 28.8 L25.9 28.4 L26.1 28.1 L26.3 27.8 L26.3 27.8 L26.5 27.4 L26.6 27.3 L26.6 27.2 L26.6 27.1 L26.7 26.9 L26.7 26.8 L26.8 26.6 L26.9 26.4 L26.9 26.3 L26.9 26.2 L27.0 26.0 L27.0 25.9 L27.0 25.7 L27.0 25.5 L27.1 25.4 L27.1 25.1 L27.1 25.0 L27.1 7.7 L27.1 7.7 L27.1 7.5 L27.0 7.4 L27.0 7.2 L27.0 7.1 L27.0 7.0 L26.9 6.9 L26.9 6.7 L26.7 6.4 L26.6 6.3 L26.6 6.2 L26.4 5.9 L26.1 5.6 L25.9 5.5 L25.6 5.3 L25.0 5.0 L24.5 4.9 L24.2 4.9 L24.2 4.9 L23.8 4.9 L23.3 5.0 L23.2 5.1 L23.1 5.1 L23.0 5.1 L23.0 5.0 L23.0 4.9 L23.0 4.8 L22.8 4.4 L22.6 4.1 L22.2 3.7 L21.9 3.5 L21.8 3.4 L21.7 3.3 L21.7 3.3 L21.5 3.2 L21.4 3.2 L21.4 3.2 L21.3 3.2 L21.2 3.1 L20.8 3.0 L20.5 3.0 L20.2 2.9 L20.2 3.0 L20.0 3.0 L19.9 3.0 L19.7 3.0 L19.6 3.1 L19.4 3.1 L19.2 3.2 L19.2 3.2 L19.1 3.1 L19.1 3.0 L19.1 2.9 L19.1 2.9 L18.9 2.6 L18.7 2.3 L18.5 2.0 L18.3 1.7 L18.0 1.5 L17.6 1.3 L17.6 1.3 L17.3 1.2 L17.0 1.1 L16.8 1.0 L16.7 1.0 L16.7 1.0Z' fill='{{FILL}}'/%3E%3Cpath d='M15.9 1.0 L15.9 1.0 L15.7 1.1 L15.6 1.1 L15.5 1.1 L15.4 1.2 L15.3 1.2 L14.9 1.4 L14.8 1.4 L14.7 1.5 L14.5 1.6 L14.1 2.0 L13.9 2.3 L13.8 2.5 L13.7 2.6 L13.5 2.5 L13.5 2.5 L13.4 2.5 L13.3 2.5 L13.2 2.4 L13.1 2.4 L13.0 2.3 L12.8 2.3 L12.7 2.3 L12.6 2.3 L12.6 2.3 L12.2 2.3 L12.2 2.3 L12.1 2.3 L12.0 2.3 L11.9 2.3 L11.7 2.4 L11.6 2.4 L11.4 2.5 L11.3 2.5 L11.0 2.7 L10.9 2.8 L10.8 2.8 L10.5 3.1 L10.1 3.4 L9.8 3.8 L9.7 4.1 L9.7 4.2 L9.6 4.5 L9.6 4.5 L9.5 4.7 L9.5 5.2 L9.5 5.2 L9.5 13.6 L9.5 13.7 L9.4 13.7 L9.2 13.7 L8.8 13.8 L8.7 13.8 L8.5 13.8 L8.4 13.9 L8.3 13.9 L8.2 13.9 L8.1 13.9 L8.0 14.0 L7.9 14.0 L7.9 14.0 L7.8 14.1 L7.7 14.1 L7.3 14.3 L7.2 14.4 L7.2 14.4 L6.7 14.7 L6.4 15.0 L6.1 15.2 L5.9 15.5 L5.5 16.1 L5.2 16.6 L5.2 16.7 L5.2 16.7 L5.2 16.8 L5.1 17.1 L4.9 17.7 L4.9 18.1 L4.9 18.2 L4.9 19.0 L4.9 19.3 L4.9 19.7 L5.0 20.1 L5.0 20.4 L5.1 21.0 L5.1 21.2 L5.2 21.7 L5.3 21.8 L5.4 22.2 L5.4 22.3 L5.4 22.4 L5.4 22.6 L5.5 22.9 L5.5 22.9 L5.6 23.1 L5.6 23.2 L5.6 23.2 L5.7 23.3 L5.7 23.4 L5.8 23.7 L5.8 23.8 L5.8 23.8 L5.9 23.9 L5.9 24.0 L5.9 24.0 L6.0 24.2 L6.1 24.4 L6.1 24.4 L6.1 24.5 L6.1 24.6 L6.3 24.9 L6.5 25.4 L6.6 25.6 L6.7 25.8 L6.8 25.8 L6.8 25.9 L6.8 25.9 L6.8 26.0 L7.1 26.4 L7.4 26.9 L7.8 27.5 L8.3 28.1 L8.7 28.5 L9.2 28.9 L9.6 29.3 L10.1 29.7 L10.5 29.9 L11.1 30.3 L11.3 30.4 L11.4 30.4 L11.6 30.5 L11.6 30.5 L11.7 30.6 L11.8 30.6 L11.9 30.6 L11.9 30.7 L12.2 30.8 L12.3 30.8 L12.4 30.8 L12.4 30.8 L12.8 30.9 L13.2 31.0 L13.2 31.0 L21.4 31.0 L21.5 31.0 L21.8 30.9 L22.0 30.9 L22.1 30.9 L22.3 30.8 L22.4 30.8 L23.0 30.6 L23.0 30.6 L23.1 30.6 L23.3 30.5 L23.4 30.5 L23.5 30.4 L23.5 30.4 L23.7 30.3 L23.8 30.3 L23.8 30.2 L23.9 30.2 L24.2 30.0 L24.3 29.9 L24.4 29.9 L24.8 29.6 L25.4 29.1 L25.7 28.8 L25.9 28.4 L26.1 28.1 L26.3 27.8 L26.3 27.8 L26.5 27.4 L26.6 27.3 L26.6 27.2 L26.6 27.1 L26.7 26.9 L26.7 26.8 L26.8 26.6 L26.9 26.4 L26.9 26.3 L26.9 26.2 L27.0 26.0 L27.0 25.9 L27.0 25.7 L27.0 25.5 L27.1 25.4 L27.1 25.1 L27.1 25.0 L27.1 7.7 L27.1 7.7 L27.1 7.5 L27.0 7.4 L27.0 7.2 L27.0 7.1 L27.0 7.0 L26.9 6.9 L26.9 6.7 L26.7 6.4 L26.6 6.3 L26.6 6.2 L26.4 5.9 L26.1 5.6 L25.9 5.5 L25.6 5.3 L25.0 5.0 L24.5 4.9 L24.2 4.9 L24.2 4.9 L23.8 4.9 L23.3 5.0 L23.2 5.1 L23.1 5.1 L23.0 5.1 L23.0 5.0 L23.0 4.9 L23.0 4.8 L22.8 4.4 L22.6 4.1 L22.2 3.7 L21.9 3.5 L21.8 3.4 L21.7 3.3 L21.7 3.3 L21.5 3.2 L21.4 3.2 L21.4 3.2 L21.3 3.2 L21.2 3.1 L20.8 3.0 L20.5 3.0 L20.2 2.9 L20.2 3.0 L20.0 3.0 L19.9 3.0 L19.7 3.0 L19.6 3.1 L19.4 3.1 L19.2 3.2 L19.2 3.2 L19.1 3.1 L19.1 3.0 L19.1 2.9 L19.1 2.9 L18.9 2.6 L18.7 2.3 L18.5 2.0 L18.3 1.7 L18.0 1.5 L17.6 1.3 L17.6 1.3 L17.3 1.2 L17.0 1.1 L16.8 1.0 L16.7 1.0 L16.7 1.0ZM16.0 3.0 L16.3 2.9 L16.5 2.9 L16.7 3.0 L16.9 3.1 L17.1 3.3 L17.3 3.6 L17.3 3.8 L17.3 17.1 L17.4 17.3 L17.4 17.5 L17.5 17.6 L17.7 17.7 L17.9 17.9 L18.1 17.9 L18.4 17.9 L18.5 17.9 L18.7 17.9 L18.9 17.7 L19.1 17.5 L19.2 17.4 L19.2 17.2 L19.2 17.1 L19.3 5.9 L19.3 5.6 L19.4 5.4 L19.6 5.1 L19.8 5.0 L20.0 4.9 L20.2 4.9 L20.2 4.9 L20.4 4.9 L20.6 5.0 L20.8 5.1 L21.0 5.3 L21.1 5.4 L21.2 5.6 L21.2 5.8 L21.2 7.8 L21.2 7.8 L21.2 7.9 L21.2 17.0 L21.2 17.2 L21.3 17.3 L21.3 17.4 L21.5 17.6 L21.7 17.8 L22.0 17.9 L22.1 17.9 L22.4 17.9 L22.7 17.8 L23.0 17.6 L23.1 17.4 L23.2 17.2 L23.2 7.9 L23.2 7.9 L23.2 7.7 L23.2 7.5 L23.4 7.2 L23.5 7.1 L23.7 7.0 L23.8 6.9 L24.0 6.9 L24.3 6.9 L24.5 6.9 L24.6 7.0 L24.8 7.1 L25.0 7.3 L25.1 7.6 L25.1 7.7 L25.1 25.0 L25.1 25.0 L25.1 25.4 L25.0 25.9 L24.9 26.2 L24.9 26.3 L24.9 26.3 L24.8 26.4 L24.8 26.5 L24.8 26.5 L24.7 26.6 L24.6 26.9 L24.6 26.9 L24.4 27.2 L24.1 27.6 L23.6 28.1 L23.3 28.3 L23.0 28.5 L23.0 28.5 L22.9 28.6 L22.5 28.7 L22.5 28.7 L22.4 28.8 L21.8 29.0 L21.7 29.0 L21.5 29.0 L21.0 29.1 L21.0 29.1 L13.6 29.1 L13.2 29.0 L13.0 29.0 L12.9 28.9 L12.8 28.9 L12.6 28.8 L12.1 28.7 L11.6 28.4 L11.3 28.1 L10.5 27.5 L10.1 27.1 L9.7 26.6 L9.0 25.8 L8.7 25.3 L8.7 25.2 L8.6 25.2 L8.5 24.9 L8.4 24.9 L8.4 24.8 L8.3 24.7 L8.3 24.6 L8.1 24.2 L7.8 23.5 L7.8 23.5 L7.7 23.3 L7.7 23.2 L7.6 23.0 L7.6 22.9 L7.4 22.6 L7.4 22.5 L7.3 22.2 L7.3 22.1 L7.3 22.0 L7.3 21.9 L7.2 21.5 L7.2 21.4 L7.1 21.2 L7.1 21.1 L7.1 20.9 L7.0 20.8 L7.0 20.5 L7.0 20.4 L6.9 20.0 L6.9 19.8 L6.9 19.5 L6.9 19.3 L6.9 19.2 L6.9 18.1 L6.9 18.0 L6.9 17.9 L6.9 17.7 L7.1 17.3 L7.2 17.0 L7.3 16.9 L7.3 16.9 L7.5 16.6 L7.8 16.3 L8.1 16.1 L8.4 15.9 L8.6 15.8 L8.7 15.8 L9.0 15.7 L9.4 15.7 L9.5 15.7 L9.5 15.7 L9.5 15.8 L9.5 18.3 L9.5 18.4 L9.5 18.5 L9.5 18.6 L9.6 18.8 L9.9 19.1 L10.1 19.2 L10.4 19.3 L10.5 19.3 L10.7 19.2 L10.9 19.1 L11.1 19.0 L11.3 18.8 L11.4 18.6 L11.4 18.5 L11.4 18.4 L11.4 15.0 L11.4 15.0 L11.4 14.4 L11.4 14.4 L11.4 5.2 L11.4 5.0 L11.6 4.6 L11.9 4.4 L12.0 4.3 L12.1 4.3 L12.2 4.3 L12.3 4.3 L12.6 4.3 L12.8 4.3 L12.8 4.3 L12.9 4.4 L13.2 4.6 L13.3 4.7 L13.4 5.0 L13.4 6.5 L13.4 6.5 L13.4 6.6 L13.4 17.0 L13.4 17.0 L13.4 17.1 L13.4 17.2 L13.4 17.3 L13.6 17.6 L13.8 17.8 L13.9 17.8 L14.1 17.9 L14.5 17.9 L14.6 17.9 L14.7 17.9 L14.8 17.9 L15.0 17.7 L15.1 17.6 L15.2 17.4 L15.3 17.3 L15.3 17.1 L15.3 6.5 L15.4 6.2 L15.3 3.9 L15.4 3.7 L15.5 3.4 L15.6 3.3 L15.9 3.1Z' fill='{{STROKE}}' fill-rule='evenodd'/%3E%3C/svg%3E\") 16 16, grab",
    grabbing: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='{{A}}'/%3E%3Cstop offset='1' stop-color='{{B}}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M14.5 1.1 L14.4 1.1 L14.0 1.2 L13.6 1.4 L13.6 1.4 L13.1 1.6 L12.7 2.0 L12.3 2.4 L12.0 2.8 L12.0 2.9 L12.0 3.0 L11.9 3.1 L11.9 3.1 L11.8 3.2 L11.8 3.3 L11.8 3.3 L11.7 3.3 L11.7 3.3 L11.4 3.1 L11.2 3.1 L11.2 3.1 L11.1 3.0 L11.0 3.0 L11.0 2.9 L10.7 2.9 L10.6 2.9 L10.4 2.8 L9.8 2.8 L9.7 2.8 L9.5 2.8 L9.3 2.8 L9.1 2.8 L9.0 2.9 L8.9 2.9 L8.7 2.9 L8.4 3.1 L7.9 3.3 L7.4 3.7 L7.1 4.0 L6.9 4.3 L6.7 4.7 L6.5 5.2 L6.3 5.7 L6.3 5.9 L6.3 6.0 L6.3 6.2 L6.3 6.2 L6.3 10.3 L4.6 12.1 L4.1 12.6 L3.8 13.1 L3.8 13.1 L3.5 13.5 L3.4 13.7 L3.3 13.9 L3.3 14.0 L3.2 14.1 L3.2 14.1 L3.2 14.2 L3.2 14.3 L3.1 14.3 L3.1 14.4 L3.0 14.7 L3.0 14.8 L2.9 15.0 L2.9 15.1 L2.9 15.2 L2.9 15.4 L2.8 15.6 L2.8 16.1 L2.8 16.1 L2.8 16.3 L2.8 16.4 L2.8 19.2 L2.8 19.2 L2.8 19.7 L2.8 19.8 L2.8 19.9 L2.9 20.2 L2.9 20.3 L2.9 20.5 L2.9 20.6 L3.1 21.0 L3.1 21.1 L3.2 21.4 L3.2 21.4 L3.2 21.5 L3.3 21.6 L3.5 22.0 L3.8 22.6 L4.1 23.0 L4.4 23.3 L6.3 25.2 L8.6 27.5 L9.1 27.9 L9.7 28.3 L10.1 28.7 L10.2 28.7 L10.2 28.7 L10.7 29.1 L10.9 29.1 L11.3 29.4 L11.9 29.7 L12.0 29.7 L12.1 29.8 L12.1 29.8 L12.2 29.8 L12.2 29.8 L12.3 29.9 L12.4 29.9 L12.5 29.9 L12.5 29.9 L12.8 30.1 L13.0 30.1 L13.1 30.2 L13.1 30.2 L13.2 30.2 L13.3 30.2 L13.4 30.3 L13.7 30.4 L13.8 30.4 L13.8 30.4 L14.2 30.5 L14.2 30.5 L14.3 30.6 L14.5 30.6 L14.6 30.6 L14.7 30.6 L14.9 30.7 L15.0 30.7 L15.1 30.8 L15.3 30.8 L15.5 30.8 L15.6 30.8 L15.9 30.9 L16.1 30.9 L16.4 30.9 L16.9 31.0 L16.9 31.0 L17.0 31.0 L18.5 31.0 L18.5 31.0 L18.6 31.0 L19.0 30.9 L19.3 30.9 L19.5 30.9 L19.6 30.8 L19.8 30.8 L19.9 30.8 L20.1 30.8 L20.2 30.7 L20.3 30.7 L20.5 30.6 L20.6 30.6 L20.7 30.6 L20.8 30.6 L20.9 30.5 L21.3 30.5 L21.3 30.4 L21.6 30.3 L21.6 30.3 L21.8 30.3 L21.8 30.3 L21.9 30.2 L22.0 30.2 L22.0 30.2 L22.1 30.1 L22.2 30.1 L23.1 29.7 L23.2 29.7 L23.7 29.3 L23.7 29.3 L23.8 29.3 L24.0 29.1 L24.2 29.1 L25.1 28.4 L25.9 27.7 L26.4 27.1 L26.7 26.7 L26.8 26.6 L27.2 26.0 L27.9 24.9 L28.0 24.6 L28.4 23.9 L28.4 23.8 L28.4 23.8 L28.4 23.7 L28.5 23.6 L28.6 23.4 L28.6 23.3 L28.6 23.2 L28.6 23.2 L28.7 23.1 L28.7 23.0 L28.7 22.9 L28.8 22.8 L28.8 22.7 L28.8 22.6 L28.8 22.4 L28.9 22.3 L28.9 22.2 L29.0 21.9 L29.0 21.7 L29.1 21.6 L29.1 21.4 L29.2 20.7 L29.2 20.5 L29.2 20.1 L29.2 19.7 L29.2 19.7 L29.2 8.0 L29.2 7.4 L29.1 7.2 L29.1 7.2 L29.1 7.0 L29.1 7.0 L28.9 6.7 L28.9 6.6 L28.8 6.4 L28.7 6.2 L28.7 6.2 L28.5 5.9 L28.2 5.5 L27.7 5.2 L27.5 5.0 L27.4 5.0 L27.4 4.9 L27.2 4.9 L27.1 4.8 L27.1 4.8 L26.8 4.7 L26.7 4.7 L26.4 4.6 L25.9 4.5 L25.6 4.5 L25.4 4.6 L25.1 4.6 L24.9 4.6 L24.9 4.6 L24.6 4.7 L24.4 4.8 L24.3 4.8 L24.2 4.9 L24.2 4.9 L23.8 5.1 L23.7 5.1 L23.7 5.0 L23.7 4.9 L23.6 4.7 L23.6 4.7 L23.3 4.2 L23.3 4.2 L22.9 3.8 L22.4 3.4 L21.9 3.1 L21.9 3.1 L21.5 2.9 L21.4 2.9 L21.0 2.8 L20.4 2.8 L19.8 2.8 L19.7 2.9 L19.3 2.9 L19.2 3.0 L19.2 3.0 L19.1 3.1 L18.9 3.1 L18.8 3.2 L18.6 3.3 L18.5 3.3 L18.5 3.3 L18.4 3.3 L18.4 3.2 L18.4 3.2 L18.3 3.1 L18.3 3.0 L18.3 3.0 L18.2 2.8 L18.2 2.8 L18.0 2.5 L17.6 2.0 L17.2 1.6 L16.8 1.5 L16.8 1.4 L16.2 1.2 L16.1 1.2 L16.0 1.1 L15.9 1.1 L15.8 1.1 L15.5 1.0 L15.4 1.0 L14.8 1.0 L14.8 1.0Z' fill='{{FILL}}'/%3E%3Cpath d='M14.5 1.1 L14.4 1.1 L14.0 1.2 L13.6 1.4 L13.6 1.4 L13.1 1.6 L12.7 2.0 L12.3 2.4 L12.0 2.8 L12.0 2.9 L12.0 3.0 L11.9 3.1 L11.9 3.1 L11.8 3.2 L11.8 3.3 L11.8 3.3 L11.7 3.3 L11.7 3.3 L11.4 3.1 L11.2 3.1 L11.2 3.1 L11.1 3.0 L11.0 3.0 L11.0 2.9 L10.7 2.9 L10.6 2.9 L10.4 2.8 L9.8 2.8 L9.7 2.8 L9.5 2.8 L9.3 2.8 L9.1 2.8 L9.0 2.9 L8.9 2.9 L8.7 2.9 L8.4 3.1 L7.9 3.3 L7.4 3.7 L7.1 4.0 L6.9 4.3 L6.7 4.7 L6.5 5.2 L6.3 5.7 L6.3 5.9 L6.3 6.0 L6.3 6.2 L6.3 6.2 L6.3 10.3 L4.6 12.1 L4.1 12.6 L3.8 13.1 L3.8 13.1 L3.5 13.5 L3.4 13.7 L3.3 13.9 L3.3 14.0 L3.2 14.1 L3.2 14.1 L3.2 14.2 L3.2 14.3 L3.1 14.3 L3.1 14.4 L3.0 14.7 L3.0 14.8 L2.9 15.0 L2.9 15.1 L2.9 15.2 L2.9 15.4 L2.8 15.6 L2.8 16.1 L2.8 16.1 L2.8 16.3 L2.8 16.4 L2.8 19.2 L2.8 19.2 L2.8 19.7 L2.8 19.8 L2.8 19.9 L2.9 20.2 L2.9 20.3 L2.9 20.5 L2.9 20.6 L3.1 21.0 L3.1 21.1 L3.2 21.4 L3.2 21.4 L3.2 21.5 L3.3 21.6 L3.5 22.0 L3.8 22.6 L4.1 23.0 L4.4 23.3 L6.3 25.2 L8.6 27.5 L9.1 27.9 L9.7 28.3 L10.1 28.7 L10.2 28.7 L10.2 28.7 L10.7 29.1 L10.9 29.1 L11.3 29.4 L11.9 29.7 L12.0 29.7 L12.1 29.8 L12.1 29.8 L12.2 29.8 L12.2 29.8 L12.3 29.9 L12.4 29.9 L12.5 29.9 L12.5 29.9 L12.8 30.1 L13.0 30.1 L13.1 30.2 L13.1 30.2 L13.2 30.2 L13.3 30.2 L13.4 30.3 L13.7 30.4 L13.8 30.4 L13.8 30.4 L14.2 30.5 L14.2 30.5 L14.3 30.6 L14.5 30.6 L14.6 30.6 L14.7 30.6 L14.9 30.7 L15.0 30.7 L15.1 30.8 L15.3 30.8 L15.5 30.8 L15.6 30.8 L15.9 30.9 L16.1 30.9 L16.4 30.9 L16.9 31.0 L16.9 31.0 L17.0 31.0 L18.5 31.0 L18.5 31.0 L18.6 31.0 L19.0 30.9 L19.3 30.9 L19.5 30.9 L19.6 30.8 L19.8 30.8 L19.9 30.8 L20.1 30.8 L20.2 30.7 L20.3 30.7 L20.5 30.6 L20.6 30.6 L20.7 30.6 L20.8 30.6 L20.9 30.5 L21.3 30.5 L21.3 30.4 L21.6 30.3 L21.6 30.3 L21.8 30.3 L21.8 30.3 L21.9 30.2 L22.0 30.2 L22.0 30.2 L22.1 30.1 L22.2 30.1 L23.1 29.7 L23.2 29.7 L23.7 29.3 L23.7 29.3 L23.8 29.3 L24.0 29.1 L24.2 29.1 L25.1 28.4 L25.9 27.7 L26.4 27.1 L26.7 26.7 L26.8 26.6 L27.2 26.0 L27.9 24.9 L28.0 24.6 L28.4 23.9 L28.4 23.8 L28.4 23.8 L28.4 23.7 L28.5 23.6 L28.6 23.4 L28.6 23.3 L28.6 23.2 L28.6 23.2 L28.7 23.1 L28.7 23.0 L28.7 22.9 L28.8 22.8 L28.8 22.7 L28.8 22.6 L28.8 22.4 L28.9 22.3 L28.9 22.2 L29.0 21.9 L29.0 21.7 L29.1 21.6 L29.1 21.4 L29.2 20.7 L29.2 20.5 L29.2 20.1 L29.2 19.7 L29.2 19.7 L29.2 8.0 L29.2 7.4 L29.1 7.2 L29.1 7.2 L29.1 7.0 L29.1 7.0 L28.9 6.7 L28.9 6.6 L28.8 6.4 L28.7 6.2 L28.7 6.2 L28.5 5.9 L28.2 5.5 L27.7 5.2 L27.5 5.0 L27.4 5.0 L27.4 4.9 L27.2 4.9 L27.1 4.8 L27.1 4.8 L26.8 4.7 L26.7 4.7 L26.4 4.6 L25.9 4.5 L25.6 4.5 L25.4 4.6 L25.1 4.6 L24.9 4.6 L24.9 4.6 L24.6 4.7 L24.4 4.8 L24.3 4.8 L24.2 4.9 L24.2 4.9 L23.8 5.1 L23.7 5.1 L23.7 5.0 L23.7 4.9 L23.6 4.7 L23.6 4.7 L23.3 4.2 L23.3 4.2 L22.9 3.8 L22.4 3.4 L21.9 3.1 L21.9 3.1 L21.5 2.9 L21.4 2.9 L21.0 2.8 L20.4 2.8 L19.8 2.8 L19.7 2.9 L19.3 2.9 L19.2 3.0 L19.2 3.0 L19.1 3.1 L18.9 3.1 L18.8 3.2 L18.6 3.3 L18.5 3.3 L18.5 3.3 L18.4 3.3 L18.4 3.2 L18.4 3.2 L18.3 3.1 L18.3 3.0 L18.3 3.0 L18.2 2.8 L18.2 2.8 L18.0 2.5 L17.6 2.0 L17.2 1.6 L16.8 1.5 L16.8 1.4 L16.2 1.2 L16.1 1.2 L16.0 1.1 L15.9 1.1 L15.8 1.1 L15.5 1.0 L15.4 1.0 L14.8 1.0 L14.8 1.0ZM14.7 2.8 L15.1 2.7 L15.6 2.8 L15.9 2.9 L15.9 3.0 L16.1 3.1 L16.4 3.3 L16.6 3.6 L16.8 3.9 L16.8 3.9 L16.9 4.2 L16.9 4.4 L16.9 9.0 L16.9 9.3 L17.0 9.4 L17.2 9.6 L17.5 9.8 L17.7 9.8 L17.9 9.8 L18.1 9.8 L18.3 9.6 L18.5 9.4 L18.6 9.3 L18.6 9.3 L18.6 9.1 L18.6 8.9 L18.6 8.9 L18.6 6.3 L18.6 6.3 L18.7 5.9 L18.7 5.7 L18.8 5.6 L18.9 5.4 L18.9 5.4 L18.9 5.3 L19.1 5.1 L19.5 4.8 L19.8 4.6 L19.9 4.6 L20.0 4.6 L20.2 4.5 L20.3 4.5 L20.5 4.5 L20.6 4.5 L20.8 4.6 L21.0 4.6 L21.1 4.6 L21.4 4.8 L21.6 5.0 L21.9 5.3 L22.0 5.6 L22.2 6.0 L22.2 6.2 L22.2 6.3 L22.2 6.3 L22.2 8.9 L22.2 9.2 L22.3 9.3 L22.4 9.5 L22.5 9.6 L22.8 9.8 L23.0 9.8 L23.2 9.8 L23.3 9.8 L23.6 9.7 L23.7 9.6 L23.8 9.5 L23.8 9.3 L23.9 9.1 L23.9 9.0 L23.9 8.0 L24.0 7.9 L24.0 7.7 L24.1 7.3 L24.2 7.2 L24.2 7.1 L24.4 6.9 L24.7 6.6 L25.0 6.4 L25.0 6.4 L25.1 6.4 L25.3 6.3 L25.3 6.3 L25.4 6.3 L25.7 6.3 L26.1 6.3 L26.4 6.4 L26.8 6.7 L27.1 7.0 L27.3 7.2 L27.4 7.4 L27.4 7.5 L27.4 7.6 L27.5 7.8 L27.5 8.0 L27.5 19.7 L27.5 19.7 L27.5 20.2 L27.4 20.2 L27.4 20.6 L27.4 20.8 L27.4 20.9 L27.3 21.2 L27.3 21.4 L27.3 21.5 L27.3 21.6 L27.2 21.8 L27.2 21.8 L27.2 21.9 L27.1 22.1 L27.1 22.2 L27.1 22.4 L27.0 22.4 L27.0 22.5 L27.0 22.6 L27.0 22.7 L26.9 22.7 L26.9 22.8 L26.9 22.9 L26.9 23.0 L26.7 23.2 L26.7 23.3 L26.6 23.5 L26.3 24.2 L26.3 24.2 L26.1 24.4 L25.9 24.9 L25.9 24.9 L25.2 25.8 L24.8 26.2 L24.5 26.6 L24.0 27.0 L23.2 27.6 L23.1 27.6 L23.1 27.7 L22.4 28.1 L22.1 28.2 L22.0 28.3 L21.7 28.4 L20.6 28.8 L20.5 28.8 L20.3 28.9 L20.3 28.9 L20.1 29.0 L20.0 29.0 L19.9 29.0 L19.8 29.0 L19.6 29.1 L19.5 29.1 L19.3 29.1 L19.1 29.1 L18.8 29.2 L18.6 29.2 L18.6 29.2 L17.7 29.3 L17.7 29.2 L17.4 29.2 L17.4 29.2 L16.9 29.2 L16.9 29.2 L16.5 29.2 L16.3 29.1 L16.1 29.1 L15.9 29.1 L15.8 29.1 L15.6 29.0 L15.4 29.0 L15.3 29.0 L15.2 29.0 L15.0 28.9 L14.9 28.9 L14.8 28.8 L14.7 28.8 L14.5 28.8 L14.5 28.8 L14.3 28.7 L14.2 28.7 L14.0 28.6 L13.9 28.6 L13.8 28.6 L13.7 28.5 L13.7 28.5 L13.2 28.4 L12.9 28.2 L12.9 28.2 L12.7 28.1 L12.6 28.1 L12.4 28.0 L12.1 27.8 L11.3 27.3 L10.2 26.6 L9.4 25.8 L5.6 22.0 L5.2 21.5 L4.9 20.9 L4.9 20.9 L4.9 20.8 L4.7 20.3 L4.7 20.2 L4.6 19.9 L4.5 19.3 L4.5 16.2 L4.5 16.2 L4.5 16.0 L4.6 15.9 L4.6 15.8 L4.6 15.5 L4.6 15.5 L4.7 15.3 L4.7 15.2 L4.7 15.1 L4.8 14.9 L4.9 14.7 L4.9 14.6 L5.2 14.0 L5.6 13.6 L6.2 12.9 L6.3 12.9 L6.3 12.9 L6.3 14.3 L6.3 14.6 L6.5 14.8 L6.6 14.9 L6.8 15.1 L7.1 15.1 L7.3 15.1 L7.4 15.1 L7.5 15.1 L7.6 15.0 L7.8 14.8 L7.9 14.7 L8.0 14.5 L8.0 14.3 L8.0 6.2 L8.1 6.1 L8.1 5.9 L8.1 5.8 L8.1 5.7 L8.2 5.6 L8.3 5.3 L8.5 5.1 L8.8 4.8 L9.2 4.6 L9.5 4.5 L9.9 4.5 L10.0 4.5 L10.2 4.6 L10.6 4.7 L10.6 4.7 L10.8 4.8 L11.0 4.9 L11.2 5.1 L11.3 5.3 L11.5 5.7 L11.5 5.8 L11.6 5.9 L11.6 6.1 L11.6 6.2 L11.6 9.0 L11.6 9.0 L11.6 9.1 L11.7 9.3 L11.8 9.5 L11.9 9.6 L12.2 9.8 L12.4 9.8 L12.6 9.8 L12.8 9.8 L13.0 9.7 L13.1 9.5 L13.3 9.3 L13.3 9.2 L13.3 9.1 L13.3 8.9 L13.4 8.9 L13.4 4.6 L13.3 4.5 L13.4 4.5 L13.4 4.2 L13.4 4.1 L13.4 4.0 L13.5 3.9 L13.5 3.8 L13.5 3.8 L13.6 3.6 L13.8 3.3 L13.9 3.2 L14.1 3.0 L14.2 3.0 L14.5 2.9 L14.6 2.9Z' fill='{{STROKE}}' fill-rule='evenodd'/%3E%3C/svg%3E\") 16 16, grabbing",
    help: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='{{A}}'/%3E%3Cstop offset='1' stop-color='{{B}}'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M26.1 29.7 L25.9 29.8 L25.7 30.0 L25.6 30.2 L25.6 30.5 L25.7 30.7 L25.8 30.8 L26.0 30.9 L26.1 31.0 L26.1 31.0 L26.4 31.0 L26.4 31.0 L26.5 30.9 L26.6 30.8 L26.8 30.7 L26.8 30.6 L26.9 30.4 L26.9 30.4 L26.8 30.1 L26.7 29.9 L26.5 29.7 L26.4 29.7 L26.3 29.7ZM25.6 20.1 L25.0 20.2 L24.7 20.3 L24.5 20.4 L24.0 20.7 L23.7 21.0 L23.5 21.2 L23.3 21.5 L23.0 22.0 L23.0 22.1 L22.9 22.2 L22.9 22.3 L22.9 22.4 L22.9 22.5 L22.8 22.6 L22.8 22.8 L22.9 23.0 L23.0 23.1 L23.2 23.3 L23.5 23.4 L23.7 23.3 L23.9 23.2 L24.1 23.0 L24.2 22.6 L24.2 22.5 L24.3 22.3 L24.6 22.0 L24.8 21.8 L25.2 21.6 L25.7 21.5 L25.8 21.5 L26.0 21.5 L26.2 21.4 L26.8 21.5 L27.0 21.6 L27.0 21.6 L27.1 21.6 L27.3 21.7 L27.7 21.9 L27.9 22.1 L28.1 22.3 L28.3 22.6 L28.3 22.8 L28.3 23.0 L28.2 23.1 L28.2 23.2 L28.1 23.3 L27.9 23.6 L27.7 23.7 L27.2 23.9 L27.2 23.9 L27.1 24.0 L27.0 24.0 L26.9 24.0 L26.7 24.1 L26.3 24.3 L26.2 24.5 L25.9 24.7 L25.8 24.9 L25.6 25.3 L25.6 25.4 L25.6 25.5 L25.6 25.7 L25.6 25.8 L25.6 27.5 L25.6 27.7 L25.6 27.8 L25.6 27.9 L25.7 28.0 L25.7 28.0 L25.8 28.1 L25.9 28.2 L26.0 28.2 L26.3 28.3 L26.5 28.2 L26.6 28.1 L26.7 28.0 L26.8 27.8 L26.9 27.6 L26.9 25.7 L27.0 25.6 L27.1 25.4 L27.3 25.3 L27.4 25.3 L27.5 25.3 L27.5 25.3 L27.6 25.2 L27.7 25.2 L27.8 25.1 L28.0 25.1 L28.3 24.9 L28.5 24.8 L28.8 24.5 L29.0 24.4 L29.2 24.1 L29.4 23.8 L29.4 23.7 L29.5 23.5 L29.6 23.3 L29.6 23.2 L29.6 22.8 L29.5 22.3 L29.4 22.1 L29.4 22.0 L29.2 21.7 L28.9 21.2 L28.4 20.7 L28.3 20.7 L28.0 20.5 L27.4 20.2 L27.4 20.2 L27.2 20.2 L27.1 20.2 L26.9 20.1ZM1.5 1.0 L1.5 1.0 L1.4 1.1 L1.2 1.2 L1.0 1.5 L1.0 1.7 L1.0 26.2 L1.0 26.2 L1.0 26.4 L1.1 26.6 L1.4 26.8 L1.6 26.9 L1.8 26.9 L2.1 26.8 L4.4 25.0 L4.4 25.0 L4.5 24.9 L4.6 24.8 L4.8 24.7 L4.8 24.7 L6.3 23.6 L6.8 23.2 L6.9 23.2 L6.9 23.2 L10.6 30.6 L10.7 30.7 L10.8 30.9 L10.9 30.9 L11.0 30.9 L11.1 31.0 L11.4 31.0 L11.4 31.0 L11.5 30.9 L15.9 28.8 L16.0 28.7 L16.9 28.2 L17.2 28.0 L17.3 27.8 L17.3 27.5 L17.3 27.5 L17.3 27.3 L14.5 21.7 L14.4 21.4 L13.7 20.2 L13.7 20.1 L13.8 20.1 L13.8 20.1 L19.4 20.1 L19.5 20.0 L19.7 20.0 L19.8 20.0 L19.9 19.8 L20.0 19.7 L20.0 19.6 L20.1 19.5 L20.0 19.2 L20.0 19.1 L19.8 18.9 L2.1 1.2 L1.9 1.1 L1.8 1.0 L1.8 1.0Z' fill='url(%23g)'/%3E%3Cpath d='M26.1 29.7 L25.9 29.8 L25.7 30.0 L25.6 30.2 L25.6 30.5 L25.7 30.7 L25.8 30.8 L26.0 30.9 L26.1 31.0 L26.1 31.0 L26.4 31.0 L26.4 31.0 L26.5 30.9 L26.6 30.8 L26.8 30.7 L26.8 30.6 L26.9 30.4 L26.9 30.4 L26.8 30.1 L26.7 29.9 L26.5 29.7 L26.4 29.7 L26.3 29.7ZM25.6 20.1 L25.0 20.2 L24.7 20.3 L24.5 20.4 L24.0 20.7 L23.7 21.0 L23.5 21.2 L23.3 21.5 L23.0 22.0 L23.0 22.1 L22.9 22.2 L22.9 22.3 L22.9 22.4 L22.9 22.5 L22.8 22.6 L22.8 22.8 L22.9 23.0 L23.0 23.1 L23.2 23.3 L23.5 23.4 L23.7 23.3 L23.9 23.2 L24.1 23.0 L24.2 22.6 L24.2 22.5 L24.3 22.3 L24.6 22.0 L24.8 21.8 L25.2 21.6 L25.7 21.5 L25.8 21.5 L26.0 21.5 L26.2 21.4 L26.8 21.5 L27.0 21.6 L27.0 21.6 L27.1 21.6 L27.3 21.7 L27.7 21.9 L27.9 22.1 L28.1 22.3 L28.3 22.6 L28.3 22.8 L28.3 23.0 L28.2 23.1 L28.2 23.2 L28.1 23.3 L27.9 23.6 L27.7 23.7 L27.2 23.9 L27.2 23.9 L27.1 24.0 L27.0 24.0 L26.9 24.0 L26.7 24.1 L26.3 24.3 L26.2 24.5 L25.9 24.7 L25.8 24.9 L25.6 25.3 L25.6 25.4 L25.6 25.5 L25.6 25.7 L25.6 25.8 L25.6 27.5 L25.6 27.7 L25.6 27.8 L25.6 27.9 L25.7 28.0 L25.7 28.0 L25.8 28.1 L25.9 28.2 L26.0 28.2 L26.3 28.3 L26.5 28.2 L26.6 28.1 L26.7 28.0 L26.8 27.8 L26.9 27.6 L26.9 25.7 L27.0 25.6 L27.1 25.4 L27.3 25.3 L27.4 25.3 L27.5 25.3 L27.5 25.3 L27.6 25.2 L27.7 25.2 L27.8 25.1 L28.0 25.1 L28.3 24.9 L28.5 24.8 L28.8 24.5 L29.0 24.4 L29.2 24.1 L29.4 23.8 L29.4 23.7 L29.5 23.5 L29.6 23.3 L29.6 23.2 L29.6 22.8 L29.5 22.3 L29.4 22.1 L29.4 22.0 L29.2 21.7 L28.9 21.2 L28.4 20.7 L28.3 20.7 L28.0 20.5 L27.4 20.2 L27.4 20.2 L27.2 20.2 L27.1 20.2 L26.9 20.1ZM1.5 1.0 L1.5 1.0 L1.4 1.1 L1.2 1.2 L1.0 1.5 L1.0 1.7 L1.0 26.2 L1.0 26.2 L1.0 26.4 L1.1 26.6 L1.4 26.8 L1.6 26.9 L1.8 26.9 L2.1 26.8 L4.4 25.0 L4.4 25.0 L4.5 24.9 L4.6 24.8 L4.8 24.7 L4.8 24.7 L6.3 23.6 L6.8 23.2 L6.9 23.2 L6.9 23.2 L10.6 30.6 L10.7 30.7 L10.8 30.9 L10.9 30.9 L11.0 30.9 L11.1 31.0 L11.4 31.0 L11.4 31.0 L11.5 30.9 L15.9 28.8 L16.0 28.7 L16.9 28.2 L17.2 28.0 L17.3 27.8 L17.3 27.5 L17.3 27.5 L17.3 27.3 L14.5 21.7 L14.4 21.4 L13.7 20.2 L13.7 20.1 L13.8 20.1 L13.8 20.1 L19.4 20.1 L19.5 20.0 L19.7 20.0 L19.8 20.0 L19.9 19.8 L20.0 19.7 L20.0 19.6 L20.1 19.5 L20.0 19.2 L20.0 19.1 L19.8 18.9 L2.1 1.2 L1.9 1.1 L1.8 1.0 L1.8 1.0ZM2.4 3.4 L2.4 3.4 L17.7 18.7 L17.7 18.7 L13.0 18.7 L13.0 18.8 L12.5 18.8 L12.4 18.8 L12.2 18.8 L12.1 18.9 L12.0 19.0 L12.0 19.2 L11.9 19.4 L12.0 19.7 L14.6 25.0 L15.3 26.2 L15.3 26.4 L15.7 27.2 L15.7 27.3 L15.6 27.4 L15.1 27.6 L11.6 29.4 L11.5 29.4 L11.5 29.3 L7.7 21.9 L7.6 21.7 L7.5 21.6 L7.4 21.5 L7.2 21.5 L7.1 21.5 L6.9 21.5 L6.8 21.6 L4.9 22.9 L2.6 24.7 L2.4 24.8 L2.3 24.8 L2.3 3.4Z' fill='{{STROKE}}' fill-rule='evenodd'/%3E%3C/svg%3E\") 1 1, help",
}
// A thin white rim just outside each cursor's dark outline, the way system cursors do it: on a dark background it's
// the rim that shows the shape, on a light one the dark outline. Without it a cursor in its own theme's colours could
// all but vanish over that theme's own buttons (Gingerbread's brown hand, outlined in dark red, over a brown button) or
// a dark card (Wartime's and Dystopia's dark hands). It's the outline shape drawn once more underneath, stroked white:
// the half of the stroke inside the shape is covered by the fill and outline drawn over it, so only the outer edge shows.
const withHalo = svg => {
    const outline = /%3Cpath d='([^']*)' fill='\{\{STROKE\}\}' fill-rule='evenodd'\/%3E/.exec(svg)
    if (!outline) return svg
    const halo = `%3Cpath d='${outline[1]}' fill='none' stroke='%23ffffff' stroke-width='2.4' stroke-linejoin='round'/%3E`
    return svg.replace('%3C/defs%3E', '%3C/defs%3E' + halo)
}
const recolorCursor = ({ a, b, stroke, fill, hilite }) => {
    const hex = c => '%23' + c.replace('#', '')
    const sub = s => withHalo(s).replaceAll('{{A}}', hex(a)).replaceAll('{{B}}', hex(b)).replaceAll('{{STROKE}}', hex(stroke)).replaceAll('{{FILL}}', hex(fill)).replaceAll('{{HILITE}}', hex(hilite))
    return { cursorDefault: sub(CURSOR_TEMPLATE.default), cursorPointer: sub(CURSOR_TEMPLATE.pointer), cursorGrab: sub(CURSOR_TEMPLATE.grab), cursorGrabbing: sub(CURSOR_TEMPLATE.grabbing), cursorHelp: sub(CURSOR_TEMPLATE.help) }
}

// The upcoming themes' looks (see THEMES MADE BEFORE THEIR FILES above): every piece but the two sounds and the photo.
// Each goes on sale with the usual prices once its files are in.
const UPCOMING_THEMES = [
    // Calm and natural: moss and ink, raked-sand pale, a vermilion torii-gate red
    { id: 'zen', name: 'Zen',
        general: { barBg: 'rgb(46, 58, 50)', barText: '#f3efe6', barTextMuted: '#b9c2b4', accent: '#e2553f', tickerBg: '#1c231e', tickerText: '#e9d9b8', departureArc: '#8fbf8a', arrivalArc: '#e2553f' },
        generalText: 'Moss and raked sand.',
        board: { accent: '#e9d9b8' }, boardText: 'Rice-paper lettering.',
        link: { accent: '#8fbf8a', accentDark: '#3f6b4a' }, linkText: 'Moss into deep forest green.',
        cursor: { a: '#f6c9b8', b: '#e2553f', stroke: '#1c231e', fill: '#e0573b', hilite: '#f3efe6' }, cursorText: 'Torii-gate vermilion.',
        click: 'Calm and centred.', opening: 'Find your inner peace.' },
    // Cabinet blue with coin yellow and pixel green (Dystopia is the dark neon one)
    { id: 'arcade', name: 'Arcade',
        general: { barBg: 'rgb(18, 34, 120)', barText: '#f5f7ff', barTextMuted: '#a9b6ff', accent: '#ffe14d', tickerBg: '#070d33', tickerText: '#39ff88', departureArc: '#39ff88', arrivalArc: '#ff3d8b' },
        generalText: 'Cabinet blue and coin yellow.',
        board: { accent: '#39ff88' }, boardText: 'High-score green lettering.',
        link: { accent: '#ff3d8b', accentDark: '#3a2bd1' }, linkText: 'Pixel pink into cabinet blue.',
        cursor: { a: '#ffe14d', b: '#ff3d8b', stroke: '#070d33', fill: '#ffdf4d', hilite: '#39ff88' }, cursorText: 'Insert coin.',
        click: 'Bleep bloop!', opening: 'Player one, ready?' },
    // Purple dancefloor, hot pink and glitter gold, with a mirror-ball silver cursor
    { id: 'disco', name: 'Disco',
        general: { barBg: 'rgb(74, 20, 96)', barText: '#fff4ff', barTextMuted: '#e0b3f0', accent: '#ff4fb8', tickerBg: '#22072b', tickerText: '#ffd23f', departureArc: '#ffd23f', arrivalArc: '#5ee7ff' },
        generalText: 'Purple, pink and glitter gold.',
        board: { accent: '#ff7ad9' }, boardText: 'Neon-pink lettering.',
        link: { accent: '#f7c948', accentDark: '#7a1fa2' }, linkText: 'Mirrorball gold and groovy purple.',
        cursor: { a: '#ffd6f0', b: '#b9b9d6', stroke: '#22072b', fill: '#ff4fb8', hilite: '#ffffff' }, cursorText: 'Hot pink and mirror-ball silver.',
        click: 'Feel the groove.', opening: 'Get down tonight!' },
    // Savanna khaki in the daylight, with a sunset orange and acacia olive (Western is the leather-and-parchment one)
    { id: 'safari', name: 'Safari',
        general: { barBg: 'rgb(198, 168, 108)', barText: '#2b1d0e', barTextMuted: '#5e4626', accent: '#d9661f', tickerBg: '#2b1d0e', tickerText: '#f2c14e', departureArc: '#e0892e', arrivalArc: '#7a8f3a' },
        generalText: 'Savanna khaki and sunset orange.',
        board: { accent: '#f08a24' }, boardText: 'Sunset-orange lettering.',
        link: { accent: '#f08a24', accentDark: '#5a2d5e' }, linkText: 'Sunset orange into dusk purple.',
        cursor: { a: '#f2d9a0', b: '#c48a3a', stroke: '#2b1d0e', fill: '#f08a24', hilite: '#f2d9a0' }, cursorText: 'Sunset orange and khaki.',
        click: 'Into the wild.', opening: 'The plains are calling.' },
    // Tutankhamun's mask: pharaoh gold with lapis lazuli, and a turquoise like the tomb paintings
    { id: 'hieroglyph', name: 'Hieroglyph',
        general: { barBg: 'rgb(212, 163, 58)', barText: '#2a1a05', barTextMuted: '#5c4512', accent: '#1f4fa0', tickerBg: '#0c1f45', tickerText: '#e8b84a', departureArc: '#3fc1c9', arrivalArc: '#f2c94c' },
        generalText: 'Pharaoh gold and lapis lazuli.',
        board: { accent: '#3fc1c9' }, boardText: 'Turquoise lettering.',
        link: { accent: '#3fc1c9', accentDark: '#163470' }, linkText: 'Turquoise into lapis blue.',
        cursor: { a: '#f7dc8a', b: '#d19a2a', stroke: '#0c1f45', fill: '#1f4fa0', hilite: '#e8b84a' }, cursorText: 'Lapis and gold.',
        click: 'Sounds of the desert.', opening: 'Enter the tomb.' },
    // Prehistoric fern green, lime and a lava orange (Clover is emerald and gold, Greenhouse soft sage)
    { id: 'dino', name: 'Dino',
        general: { barBg: 'rgb(48, 88, 42)', barText: '#f3f8e8', barTextMuted: '#c3d9a8', accent: '#ff8a2a', tickerBg: '#1a2e16', tickerText: '#d9f06a', departureArc: '#d9f06a', arrivalArc: '#ff8a2a' },
        generalText: 'Fern green, lime and lava orange.',
        board: { accent: '#d9f06a' }, boardText: 'Lime lettering.',
        link: { accent: '#8bc34a', accentDark: '#2e5a26' }, linkText: 'Fern green into jungle shade.',
        cursor: { a: '#d9f06a', b: '#5f9e3a', stroke: '#1a2e16', fill: '#a8d36a', hilite: '#ff8a2a' }, cursorText: 'Scaly green.',
        click: 'Stomp stomp!', opening: 'Welcome to the Jurassic.' },
    // Understated and grown-up: charcoal, brushed silver and one cool blue (Starlight is the violet night sky)
    { id: 'midnight', name: 'Midnight',
        general: { barBg: 'rgb(22, 24, 30)', barText: '#eef1f6', barTextMuted: '#9aa3b2', accent: '#6ea8ff', tickerBg: '#0d0f14', tickerText: '#c9d2e0', departureArc: '#6ea8ff', arrivalArc: '#c9d2e0' },
        generalText: 'Charcoal, silver and a cool blue.',
        board: { accent: '#c9d2e0' }, boardText: 'Silver lettering.',
        link: { accent: '#6ea8ff', accentDark: '#2b3a55' }, linkText: 'Cool blue into slate.',
        cursor: { a: '#f2f4f8', b: '#9aa3b2', stroke: '#0d0f14', fill: '#d7dde7', hilite: '#6ea8ff' }, cursorText: 'Brushed silver.',
        click: 'Hoot hoot.', opening: 'After hours.' },
    // Stars and stripes: navy, red and cream
    { id: 'patriot', name: 'Patriot',
        general: { barBg: 'rgb(24, 44, 92)', barText: '#fbf7ee', barTextMuted: '#c2cbe0', accent: '#d7263d', tickerBg: '#0f1d40', tickerText: '#fbf7ee', departureArc: '#d7263d', arrivalArc: '#fbf7ee' },
        generalText: 'Navy, red and cream.',
        board: { accent: '#7aa7ff' }, boardText: 'Star-blue lettering.',
        link: { accent: '#d7263d', accentDark: '#1c3370' }, linkText: 'Old Glory red into navy.',
        cursor: { a: '#c9d6ff', b: '#d7263d', stroke: '#0f1d40', fill: '#3b5bdb', hilite: '#ffffff' }, cursorText: 'Red, white and blue.',
        click: 'Celebrate with fireworks!', opening: 'Stars and stripes forever!' },
    // A letterman jacket: maroon, with gold lettering and black (Jazz is black and gold, with no maroon)
    { id: 'varsity', name: 'Varsity',
        general: { barBg: 'rgb(110, 22, 38)', barText: '#fff6e0', barTextMuted: '#e6c9a0', accent: '#f2b51c', tickerBg: '#111111', tickerText: '#f2b51c', departureArc: '#f2b51c', arrivalArc: '#ffffff' },
        generalText: 'Maroon, gold and black.',
        board: { accent: '#f5ab1b' }, boardText: 'Gold varsity lettering.',
        link: { accent: '#f2b51c', accentDark: '#6e1626' }, linkText: 'Team gold into maroon.',
        cursor: { a: '#f2b51c', b: '#f2b51c', stroke: '#111111', fill: '#7a1a2c', hilite: '#f2b51c' }, cursorText: 'Maroon and gold.',
        click: 'Go team!', opening: "It's game day!" },
    // The chequered flag: a white bar with black and racing red (Rockstar is the dark one with red)
    { id: 'prix', name: 'Prix',
        general: { barBg: 'rgb(244, 244, 242)', barText: '#111111', barTextMuted: '#555555', accent: '#e10600', tickerBg: '#111111', tickerText: '#ffffff', departureArc: '#e10600', arrivalArc: '#b066ff' },
        generalText: 'Chequered colours with racing red.',
        board: { accent: '#b066ff' }, boardText: 'Fastest-lap purple lettering.',
        link: { accent: '#e10600', accentDark: '#111111' }, linkText: 'Racing red into black.',
        cursor: { a: '#ffffff', b: '#e10600', stroke: '#c40500', fill: '#ffffff', hilite: '#e10600' }, cursorText: 'Racing red and white.',
        click: 'Vroom!', opening: 'Lights out and away we go!' },
    // Haute couture: black and white with a soft champagne (paler than Jazz's deep old gold)
    { id: 'catwalk', name: 'Catwalk',
        general: { barBg: 'rgb(0, 0, 0)', barText: '#ffffff', barTextMuted: '#a6a6a6', accent: '#e3cba0', tickerBg: '#000000', tickerText: '#ffffff', departureArc: '#e3cba0', arrivalArc: '#ffffff' },
        generalText: 'Black, white and champagne.',
        board: { accent: '#e8a598' }, boardText: 'Rose-gold lettering.',
        link: { accent: '#e3cba0', accentDark: '#2a2a2a' }, linkText: 'Champagne on black.',
        cursor: { a: '#fff8ec', b: '#c9a96e', stroke: '#000000', fill: '#e3cba0', hilite: '#ffffff' }, cursorText: 'Champagne and ivory.',
        click: 'Strike a pose.', opening: 'Lights, camera, runway.' },
    // Calm and light: cool greige plaster, warm stone and taupe (Western is the warmer parchment with sienna)
    { id: 'stucco', name: 'Stucco',
        general: { barBg: 'rgb(228, 222, 212)', barText: '#3a3128', barTextMuted: '#7a6d5e', accent: '#a39383', tickerBg: '#3a3128', tickerText: '#efe4d0', departureArc: '#d98c5f', arrivalArc: '#6f8fa8' },
        generalText: 'Warm plaster and sunlit stone.',
        board: { accent: '#d98c5f' }, boardText: 'Terracotta lettering.',
        link: { accent: '#a9825f', accentDark: '#6b5a4a' }, linkText: 'Warm stone into taupe.',
        cursor: { a: '#f5e2d0', b: '#d98c5f', stroke: '#3a3128', fill: '#d98c5f', hilite: '#f5eee2' }, cursorText: 'Terracotta and plaster.',
        click: 'Sounds ceramic.', opening: 'Sun on the terrace.' },
    // Sweet and bright: Neapolitan ice cream on mint. A deep parlour mint (Paradise is the pale aqua), chocolate text,
    // strawberry-sauce lettering (a deep raspberry, well away from Kitty's pastel pink) and vanilla
    { id: 'parlour', name: 'Parlour',
        general: { barBg: 'rgb(160, 226, 207)', barText: '#4a2c22', barTextMuted: '#6e4a3c', accent: '#c4446a', tickerBg: '#4a2c22', tickerText: '#fbe9c8', departureArc: '#ff7f9a', arrivalArc: '#8fe8cf' },
        generalText: 'The classic flavours.',
        board: { accent: '#f25576' }, boardText: 'Strawberry-sauce lettering.',
        link: { accent: '#d4577a', accentDark: '#6b3b2e' }, linkText: 'Strawberry into chocolate.',
        cursor: { a: '#fbe9c8', b: '#f25576', stroke: '#4a2c22', fill: '#f25576', hilite: '#fff6e8' }, cursorText: 'Strawberry, vanilla and chocolate.',
        click: 'Sweetness on every slurp.', opening: 'Ragtime from the ice cream van.' },
    // Dark academia: an oxblood leather bar, parchment text, brass, and plum-velvet lettering (Varsity is the brighter
    // maroon with gold; Jazz the black with gold. The board's plum is the one dark academia colour no other board is close
    // to: gold, parchment, burgundy, ink blue, copper and a green all sat on top of Buccaneer, Zen, Parlour, Woof, Stucco
    // and Clover)
    { id: 'scholar', name: 'Scholar',
        general: { barBg: 'rgb(66, 16, 30)', barText: '#efe2c4', barTextMuted: '#c2a98a', accent: '#c9a24a', tickerBg: '#1a1210', tickerText: '#efe2c4', departureArc: '#d8b25a', arrivalArc: '#7fb59a' },
        generalText: 'Oxblood leather and brass.',
        board: { accent: '#b07ab8' }, boardText: 'Plum velvet lettering.',
        link: { accent: '#8c2f45', accentDark: '#1f3a2e' }, linkText: 'Burgundy into bottle green.',
        cursor: { a: '#efe2c4', b: '#8c2f45', stroke: '#1a1210', fill: '#8c2f45', hilite: '#c9a24a' }, cursorText: 'Parchment and burgundy.',
        click: 'Turn the page.', opening: 'The library after dark.' },
    // Autumn: a pumpkin bar with coffee-brown text, mustard and maple red (Safari is the orange savanna, so the lettering
    // here is a redder pumpkin; Western and Stucco are the rust browns)
    { id: 'harvest', name: 'Harvest',
        general: { barBg: 'rgb(226, 128, 52)', barText: '#2e1a0e', barTextMuted: '#4a2810', accent: '#6a2416', tickerBg: '#3b2414', tickerText: '#f6c76a', departureArc: '#ff8a3d', arrivalArc: '#ffd45e' },
        generalText: 'Pumpkin, mustard and coffee.',
        board: { accent: '#ee6f2d' }, boardText: 'Pumpkin-orange lettering.',
        link: { accent: '#d2502e', accentDark: '#4a2a16' }, linkText: 'Maple red into coffee brown.',
        cursor: { a: '#f6c76a', b: '#e2803a', stroke: '#2e1a0e', fill: '#d2502e', hilite: '#fbe3a8' }, cursorText: 'Mustard, pumpkin and maple.',
        click: 'Crunch through the leaves.', opening: 'Wind through the orchard.' },
    // A railway poster: deep engine green, brass and cream, with a signal-lamp red (Dino and Zen are the other dark greens;
    // the green here is richer and the brass brighter)
    { id: 'locomotive', name: 'Locomotive',
        general: { barBg: 'rgb(20, 70, 48)', barText: '#f3ead2', barTextMuted: '#b9c4a8', accent: '#d4a843', tickerBg: '#0e1a14', tickerText: '#d4a843', departureArc: '#e0b44c', arrivalArc: '#f3ead2' },
        generalText: 'Engine green, brass and cream.',
        board: { accent: '#ff5a47' }, boardText: 'Signal-lamp red lettering.',
        link: { accent: '#2f7a55', accentDark: '#123524' }, linkText: 'Engine green into deep forest.',
        cursor: { a: '#e0b44c', b: '#2f7a55', stroke: '#0e1a14', fill: '#1d5a3e', hilite: '#f3ead2' }, cursorText: 'Brass and engine green.',
        click: 'All aboard!', opening: 'Full steam ahead.' },
    // Lunar New Year: a gold bar with lantern-red text, a red ticker and red-and-gold route lines. The red bar and the gold
    // lettering a lantern theme wants are Circus's, so the bar is gold and the lettering lantern red, which sits near
    // Rockstar's and Locomotive's reds: the gold bar, the lanterns and the sounds set it apart
    { id: 'prosperity', name: 'Prosperity',
        general: { barBg: 'rgb(255, 214, 102)', barText: '#8a0c18', barTextMuted: '#7a3a12', accent: '#c8102e', tickerBg: '#a50f1c', tickerText: '#ffd56a', departureArc: '#ffcc33', arrivalArc: '#ff5a5a' },
        generalText: 'Lantern red and lucky gold.',
        board: { accent: '#ff3b3b' }, boardText: 'Lantern-red lettering.',
        link: { accent: '#b5121b', accentDark: '#4a0508' }, linkText: 'Lantern red into deep crimson.',
        cursor: { a: '#ffcc33', b: '#c8102e', stroke: '#4a0508', fill: '#c8102e', hilite: '#ffe9a8' }, cursorText: 'Red and gold.',
        click: 'Firecrackers!', opening: 'A happy and prosperous New Year.' },
    // The hopeful future, opposite Dystopia: 1950s space age in turquoise, cream and coral with jet-age blue (Parlour is
    // the softer mint; Hieroglyph and Paradise the other turquoises, so the board is a paler robin's-egg blue)
    { id: 'utopia', name: 'Utopia',
        general: { barBg: 'rgb(64, 200, 200)', barText: '#12263a', barTextMuted: '#1d4656', accent: '#0e4f6e', tickerBg: '#12263a', tickerText: '#fbf3e0', departureArc: '#ff7f6e', arrivalArc: '#5fe0d8' },
        generalText: 'Turquoise, cream and coral.',
        board: { accent: '#8fd8e8' }, boardText: "Robin's-egg blue lettering.",
        link: { accent: '#5a6cff', accentDark: '#1b2466' }, linkText: 'Jet-age blue into midnight.',
        cursor: { a: '#fbf3e0', b: '#3fc6c0', stroke: '#12263a', fill: '#ff6f61', hilite: '#ffffff' }, cursorText: 'Turquoise, cream and coral.',
        click: 'Beep boop.', opening: 'The world of tomorrow.' },
]
const upcomingReady = () => UPCOMING_THEMES.filter(t => READY_UPCOMING.includes(t.id))
// One category's pieces from the upcoming themes that are ready, at the usual prices
const upcomingPieces = category => upcomingReady().map(t => {
    const files = upcomingThemeFiles(t.id)
    const part = `Part of the ${t.name} bundle.`
    switch (category) {
        case 'workSound': return workSound(t.id, `${t.name} click`, 25, files.clicks, `${t.click} ${part}`)
        case 'openingAudio': return openingSound(t.id, `${t.name} opening`, 25, files.opening, `${t.opening} ${part}`)
        case 'boardTheme': return boardTheme(t.id, `${t.name} board`, 40, t.board, `${t.boardText} ${part}`)
        case 'hyperLinkTheme': return hyperLinkTheme(t.id, `${t.name} Hyper-Link`, 40, t.link, `${t.linkText} ${part}`)
        case 'generalTheme': return generalTheme(t.id, t.name, 75, t.general, `${t.generalText} ${part}`)
        default: return cursorTheme(t.id, `${t.name} cursor`, 20, recolorCursor(t.cursor), `${t.cursorText} ${part}`)
    }
})

export const SHOP_ITEMS = {
    workSound: [
        workSound('default', 'Classic click', 0, workClickSound, 'The original.'),

        // ── Bundle template pieces (see "ADDING A BUNDLE" above) - reused existing samples as stand-ins. Swap
        // each src for a real themed sample (a meow, a chime, a parrot squawk...) whenever you get to it.
        workSound('kitty', 'Kitty click', 25, [kitty1, kitty2, kitty3, kitty4, kitty5], 'Meows like a cat. Part of the Kitty bundle.'),
        workSound('fairy', 'Fairy click', 25, [fairy1, fairy2, fairy3, fairy4], 'Whimsy, magical sounds. Part of the Fairy bundle.'),
        workSound('poltergeist', 'Poltergeist click', 25, [poltergeist1, poltergeist2, poltergeist3, poltergeist4, poltergeist5], 'Screams galore! Part of the Poltergeist bundle.'),
        workSound('playroom', 'Playroom click', 25, [playroom1, playroom2, playroom3, playroom4, playroom5], 'Like a child\'s xylophone. Part of the Playroom bundle.'),
        workSound('starlight', 'Starlight click', 25, [starlight1, starlight2, starlight3, starlight4, starlight5], 'Zap zap. Part of the Starlight bundle.'),
        workSound('buccaneer', 'Buccaneer click', 25, [pirate1, pirate2, pirate3, pirate4], 'Pirates have taken over! Part of the Buccaneer bundle.'),
        workSound('princess', 'Princess click', 25, [princess1, princess2, princess3, princess4], 'An elegant harp. Part of the Princess bundle.'),
        workSound('jazz', 'Jazz click', 25, [jazz1, jazz2, jazz3, jazz4, jazz5], 'Smooth saxophone notes. Part of the Jazz bundle.'),
        workSound('duck', 'Duck click', 25, [duck1, duck2, duck3], 'Make it quack like a duck! Part of the Duck bundle.'),
        workSound('woof', 'Woof click', 25, [woof1, woof2, woof3, woof4, woof5], 'Now it barks at you! Part of the Woof bundle.'),
        workSound('ocean', 'Ocean click', 25, [ocean1, ocean2, ocean3, ocean4, ocean5], 'Bubbles! Part of the Ocean bundle.'),
        workSound('rockstar', 'Rockstar click', 25, [rockstar1, rockstar2, rockstar3, rockstar4, rockstar5, rockstar6], 'Powerful chords on every click. Part of the Rockstar bundle.'),
        workSound('western', 'Western click', 25, [western1, western2, western3, western4, western5], 'Yee-haw! Part of the Western bundle.'),
        workSound('paradise', 'Paradise click', 25, [paradise1, paradise2, paradise3, paradise4, paradise5], 'Peaceful ukulele. Part of the Paradise bundle.'),
        workSound('wartime', 'Wartime click', 25, [wartime1, wartime2, wartime3, wartime4, wartime5, wartime7], 'Intense battle sounds. Part of the Wartime bundle.'),
        workSound('gingerbread', 'Gingerbread click', 25, [gingerbread1, gingerbread2, gingerbread3, gingerbread4, gingerbread5], 'Christmas magic! Part of the Gingerbread bundle.'),
        workSound('dystopia', 'Dystopia click', 25, [dystopia1, dystopia2, dystopia3, dystopia4, dystopia5], 'Synthy beats. Part of the Dystopia bundle.'),
        workSound('aurora', 'Aurora click', 25, [aurora1, aurora2, aurora3, aurora4, aurora5], 'Shimmering Arctic chimes. Part of the Aurora bundle.'),
        workSound('circus', 'Circus click', 25, [circus1, circus2, circus3, circus4, circus5], 'Honk honk! Part of the Circus bundle.'),
        workSound('clover', 'Clover click', 25, [clover1, clover2, clover3], 'A wee tune on the tin whistle. Part of the Clover bundle.'),
        workSound('greenhouse', 'Greenhouse click', 25, [greenhouse1, greenhouse2, greenhouse3, greenhouse4], 'Tweet tweet. Part of the Greenhouse bundle.'),
        ...upcomingPieces('workSound'),
    ],
    openingAudio: [
        openingSound('default', 'Classic opening', 0, classicOpeningAudio, 'The original.'),

        // One opening audio per themed bundle, same as the work-click sounds above - added as the real
        // recordings come in, so there's no placeholder list to keep in sync here.
        openingSound('kitty', 'Kitty opening', 25, kittyOpening, 'Cheerful and whimsy. Part of the Kitty bundle.'),
        openingSound('fairy', 'Fairy opening', 25, fairyOpening, 'A fantastical introduction. Part of the Fairy bundle.'),
        openingSound('poltergeist', 'Poltergeist opening', 25, poltergeistOpening, 'Spooky! Part of the Poltergeist bundle.'),
        // id matches every other Buccaneer piece ('buccaneer', not 'pirate') so this card picks up the
        // Buccaneer theme photo (THEME_PICS is keyed by id) the same way its other pieces do.
        openingSound('buccaneer', 'Buccaneer opening', 25, pirateOpening, 'Salty sea shanty. Part of the Buccaneer bundle.'),
        openingSound('princess', 'Princess opening', 25, princessOpening, 'Fit for royalty! Part of the Princess bundle.'),
        openingSound('jazz', 'Jazz opening', 25, jazzOpening, 'Classy & jazzy. Part of the Jazz bundle.'),
        openingSound('playroom', 'Playroom opening', 25, playroomOpening, 'Childhood nostalgia. Part of the Playroom bundle.'),
        openingSound('starlight', 'Starlight opening', 25, starlightOpening, 'Out of this world! Part of the Starlight bundle.'),
        openingSound('duck', 'Duck opening', 25, duckOpening, 'Silly and unserious. Part of the Duck bundle.'),
        openingSound('woof', 'Woof opening', 25, woofOpening, 'Good vibes. Part of the Woof bundle.'),
        openingSound('ocean', 'Ocean opening', 25, oceanOpening, 'Like the deep blue sea. Part of the Ocean bundle.'),
        openingSound('rockstar', 'Rockstar opening', 25, rockstarOpening, 'For the rock music enthusiasts. Part of the Rockstar bundle.'),
        openingSound('western', 'Western opening', 25, westernOpening, 'Wilder than the west. Part of the Western bundle.'),
        openingSound('paradise', 'Paradise opening', 25, paradiseOpening, 'Relaxing ukulele strums. Part of the Paradise bundle.'),
        openingSound('wartime', 'Wartime opening', 25, wartimeOpening, 'It means business. Part of the Wartime bundle.'),
        openingSound('gingerbread', 'Gingerbread opening', 25, gingerbreadOpening, 'Festive cheer! Part of the Gingerbread bundle.'),
        openingSound('dystopia', 'Dystopia opening', 25, dystopiaOpening, 'Straight out of a dystopian future. Part of the Dystopia bundle.'),
        openingSound('aurora', 'Aurora opening', 25, auroraOpening, 'Chill vibes under the northern lights. Part of the Aurora bundle.'),
        openingSound('circus', 'Circus opening', 25, circusOpening, 'Roll up, roll up! Part of the Circus bundle.'),
        openingSound('clover', 'Clover opening', 25, cloverOpening, 'Strike up a jig! Part of the Clover bundle.'),
        openingSound('greenhouse', 'Greenhouse opening', 25, greenhouseOpening, 'A morning chorus among the plants. Part of the Greenhouse bundle.'),
        ...upcomingPieces('openingAudio'),
    ],

    boardTheme: [
        boardTheme('default', 'Classic board', 0, {}, 'The classic amber-on-black board.'),
        // PLACEHOLDER
        boardTheme('ocean', 'Ocean board', 40, { accent: '#4fc3f7' }, 'Cool blue lettering. Part of the Ocean bundle.'),

        // Moved to 'standard' tier at the user's request (used to be 'special' - a custom background image plus
        // its own hover/click sounds, not just a recoloured accent, which is otherwise what makes something 'special').
        boardTheme('starlight', 'Starlight board', 40, {
            accent: '#c4b5fd',
            bgImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23030712'/%3E%3Cg fill='%23ffffff'%3E%3Ccircle cx='14' cy='18' r='1.1' opacity='0.8'/%3E%3Ccircle cx='40' cy='8' r='0.8' opacity='0.5'/%3E%3Ccircle cx='66' cy='26' r='1.3' opacity='0.9'/%3E%3Ccircle cx='92' cy='14' r='0.9' opacity='0.6'/%3E%3Ccircle cx='110' cy='40' r='1.1' opacity='0.7'/%3E%3Ccircle cx='22' cy='52' r='0.9' opacity='0.5'/%3E%3Ccircle cx='54' cy='60' r='1.2' opacity='0.8'/%3E%3Ccircle cx='80' cy='70' r='0.8' opacity='0.5'/%3E%3Ccircle cx='104' cy='84' r='1.3' opacity='0.9'/%3E%3Ccircle cx='10' cy='92' r='1' opacity='0.6'/%3E%3Ccircle cx='36' cy='104' r='0.9' opacity='0.5'/%3E%3Ccircle cx='62' cy='96' r='1.2' opacity='0.8'/%3E%3Ccircle cx='90' cy='110' r='1' opacity='0.6'/%3E%3Ccircle cx='116' cy='100' r='0.9' opacity='0.5'/%3E%3C/g%3E%3C/svg%3E\")",
        }, 'Lilac lettering. Part of the Starlight bundle.', 'standard', { hoverSound: hoverSoundAsset, clickSource: clickSound3 }),

        // ── Bundle template pieces (see "ADDING A BUNDLE" above) - plain accent recolours for now. Give any of
        // these a real bgImage (and hoverSound/clickSource) the same way 'starlight' above does when you're
        // ready. The Starlight BUNDLE itself reuses the 'starlight' item above rather than duplicating it.
        boardTheme('kitty', 'Kitty board', 40, { accent: '#ff8fab' }, 'Pink lettering. Part of the Kitty bundle.'),
        boardTheme('fairy', 'Fairy board', 40, { accent: '#b794f6' }, 'Lavender lettering. Part of the Fairy bundle.'),
        boardTheme('poltergeist', 'Poltergeist board', 40, { accent: '#90fd5f' }, 'Sickly green lettering. Part of the Poltergeist bundle.'),
        boardTheme('playroom', 'Playroom board', 40, { accent: '#ffd681' }, 'Crayon-yellow lettering. Part of the Playroom bundle.'),
        boardTheme('buccaneer', 'Buccaneer board', 40, { accent: '#c9972a' }, 'Old-gold lettering. Part of the Buccaneer bundle.'),
        boardTheme('princess', 'Princess board', 40, { accent: '#f0a8d0' }, 'Rose-gold lettering. Part of the Princess bundle.'),
        boardTheme('jazz', 'Jazz board', 40, { accent: '#ab7d00' }, 'Smoky goldenrod lettering. Part of the Jazz bundle.'),
        boardTheme('duck', 'Duck board', 40, { accent: '#f9f500' }, 'Sunny-yellow lettering. Part of the Duck bundle.'),
        boardTheme('woof', 'Woof board', 40, { accent: '#4a7fc9' }, 'Denim-blue lettering. Part of the Woof bundle.'),
        boardTheme('rockstar', 'Rockstar board', 40, { accent: '#e3122a' }, 'Electric-red lettering. Part of the Rockstar bundle.'),
        boardTheme('western', 'Western board', 40, { accent: '#a0522d' }, 'Saddle-brown lettering. Part of the Western bundle.'),
        boardTheme('paradise', 'Paradise board', 40, { accent: '#00bfa5' }, 'Tropical-teal lettering. Part of the Paradise bundle.'),
        boardTheme('wartime', 'Wartime board', 40, { accent: '#9aab6e' }, 'Khaki lettering. Part of the Wartime bundle.'),
        boardTheme('gingerbread', 'Gingerbread board', 40, { accent: '#efefef' }, 'Snow white lettering. Part of the Gingerbread bundle.'),
        boardTheme('dystopia', 'Dystopia board', 40, { accent: '#ff2fd1' }, 'Neon-pink lettering. Part of the Dystopia bundle.'),
        // Aurora: aurora green on the plain board
        boardTheme('aurora', 'Aurora board', 40, { accent: '#62efba' }, 'Aurora-green lettering. Part of the Aurora bundle.'),
        // Circus: marquee gold on the plain board
        boardTheme('circus', 'Circus board', 40, { accent: '#ffc928' }, 'Marquee-gold lettering. Part of the Circus bundle.'),
        // Clover: shamrocks scattered on a deep Irish green, with a few flecks of gold
        boardTheme('clover', 'Clover board', 40, {
            accent: '#3ddc84',
            bgImage: "url(\"data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27360%27%20height=%27104%27%20viewBox=%270%200%20360%20104%27%3E%3Crect%20width=%27360%27%20height=%27104%27%20fill=%27%23062a17%27/%3E%3Cg%20fill=%27%231fa85a%27%3E%3Cg%20transform=%27translate(24%2026)%20scale(1.2)%27%20opacity=%270.55%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(78%2070)%20scale(0.9)%27%20opacity=%270.4%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(130%2030)%20scale(1.4)%27%20opacity=%270.6%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(190%2074)%20scale(1.1)%27%20opacity=%270.45%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(240%2024)%20scale(0.9)%27%20opacity=%270.4%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(292%2062)%20scale(1.3)%27%20opacity=%270.55%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(340%2022)%20scale(1)%27%20opacity=%270.45%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(52%2090)%20scale(0.7)%27%20opacity=%270.3%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3Cg%20transform=%27translate(318%2096)%20scale(0.7)%27%20opacity=%270.3%27%3E%3Ccircle%20cx=%270%27%20cy=%27-4.6%27%20r=%274.2%27/%3E%3Ccircle%20cx=%27-4.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Ccircle%20cx=%274.4%27%20cy=%271%27%20r=%274.2%27/%3E%3Cpath%20d=%27M0%202%20Q1%208%203.5%2011%27%20stroke=%27%231fa85a%27%20stroke-width=%271.6%27%20fill=%27none%27/%3E%3C/g%3E%3C/g%3E%3Cg%20fill=%27%23ffd24a%27%3E%3Ccircle%20cx=%27160%27%20cy=%2788%27%20r=%271.4%27%20opacity=%270.8%27/%3E%3Ccircle%20cx=%27262%27%20cy=%2744%27%20r=%271.2%27%20opacity=%270.7%27/%3E%3Ccircle%20cx=%27100%27%20cy=%2712%27%20r=%271.1%27%20opacity=%270.6%27/%3E%3C/g%3E%3C/svg%3E\")",
        }, 'Shamrock-green lettering. Part of the Clover bundle.'),
        // Greenhouse: leaves on a deep green, with a couple of terracotta pots along the bottom
        boardTheme('greenhouse', 'Greenhouse board', 40, {
            accent: '#9ccc65',
            bgImage: "url(\"data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27360%27%20height=%27104%27%20viewBox=%270%200%20360%20104%27%3E%3Crect%20width=%27360%27%20height=%27104%27%20fill=%27%231d2a19%27/%3E%3Cg%20transform=%27translate(20%2020)%20rotate(-30)%20scale(1.2)%27%20opacity=%270.6%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%237fb35a%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(64%2072)%20rotate(40)%20scale(1)%27%20opacity=%270.5%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%239ccc65%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(110%2028)%20rotate(15)%20scale(1.4)%27%20opacity=%270.6%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%236a9a4b%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(160%2080)%20rotate(-50)%20scale(1.1)%27%20opacity=%270.5%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%237fb35a%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(206%2026)%20rotate(60)%20scale(1)%27%20opacity=%270.45%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%239ccc65%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(252%2070)%20rotate(-20)%20scale(1.3)%27%20opacity=%270.6%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%236a9a4b%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(300%2030)%20rotate(35)%20scale(1.1)%27%20opacity=%270.5%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%237fb35a%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20transform=%27translate(344%2078)%20rotate(-40)%20scale(1.2)%27%20opacity=%270.5%27%3E%3Cpath%20d=%27M0%20-12%20C7%20-6%207%206%200%2012%20C-7%206%20-7%20-6%200%20-12%20Z%27%20fill=%27%239ccc65%27/%3E%3Cpath%20d=%27M0%20-11%20V11%27%20stroke=%27%2322301d%27%20stroke-width=%270.8%27%20opacity=%270.5%27/%3E%3C/g%3E%3Cg%20fill=%27%23c46f45%27%20opacity=%270.55%27%3E%3Cpath%20d=%27M126%20104%20L130%2090%20H146%20L150%20104%20Z%27/%3E%3Cpath%20d=%27M268%20104%20L271%2093%20H283%20L286%20104%20Z%27/%3E%3C/g%3E%3C/svg%3E\")",
        }, 'Fresh leaf-green lettering. Part of the Greenhouse bundle.'),
        ...upcomingPieces('boardTheme'),
    ],

    hyperLinkTheme: [
        hyperLinkTheme('default', 'Classic Hyper-Link', 0, {}, 'The classic amber Hyper-Link.'),
        // PLACEHOLDER
        hyperLinkTheme('ocean', 'Ocean Hyper-Link', 40, { accent: '#3b82f6', accentDark: '#2563eb' }, 'Bright blue to deep blue. Part of the Ocean bundle.'),

        // ── Bundle template pieces (see "ADDING A BUNDLE" above)
        hyperLinkTheme('kitty', 'Kitty Hyper-Link', 40, { accent: '#ff8fab', accentDark: '#e85d87' }, 'Candy pink. Part of the Kitty bundle.'),
        hyperLinkTheme('fairy', 'Fairy Hyper-Link', 40, { accent: '#b794f6', accentDark: '#9061d9' }, 'Soft lavender. Part of the Fairy bundle.'),
        hyperLinkTheme('poltergeist', 'Poltergeist Hyper-Link', 40, { accent: '#7cff6b', accentDark: '#4fc43f' }, 'Ghoulish green. Part of the Poltergeist bundle.'),
        hyperLinkTheme('playroom', 'Playroom Hyper-Link', 40, { accent: '#ff6b6b', accentDark: '#e85252' }, 'Crayon red. Part of the Playroom bundle.'),
        hyperLinkTheme('starlight', 'Starlight Hyper-Link', 40, { accent: '#c4b5fd', accentDark: '#453b96' }, 'Lilac fading into the night sky. Part of the Starlight bundle.'),
        hyperLinkTheme('buccaneer', 'Buccaneer Hyper-Link', 40, { accent: '#c9972a', accentDark: '#a87a1c' }, 'Old gold. Part of the Buccaneer bundle.'),
        hyperLinkTheme('princess', 'Princess Hyper-Link', 40, { accent: '#f0a8d0', accentDark: '#d4af37' }, 'Rose pink fading to gold. Part of the Princess bundle.'),
        hyperLinkTheme('jazz', 'Jazz Hyper-Link', 40, { accent: '#b8860b', accentDark: '#8b0000' }, 'Goldenrod fading to burgundy. Part of the Jazz bundle.'),
        hyperLinkTheme('duck', 'Duck Hyper-Link', 40, { accent: '#f9f500', accentDark: '#e0a800' }, 'Sunny yellow. Part of the Duck bundle.'),
        hyperLinkTheme('woof', 'Woof Hyper-Link', 40, { accent: '#4a7fc9', accentDark: '#2e5a99' }, 'Denim blue. Part of the Woof bundle.'),
        hyperLinkTheme('rockstar', 'Rockstar Hyper-Link', 40, { accent: '#e3122a', accentDark: '#a10d1e' }, 'Electric red. Part of the Rockstar bundle.'),
        hyperLinkTheme('western', 'Western Hyper-Link', 40, { accent: '#a0522d', accentDark: '#7a3c1e' }, 'Saddle brown. Part of the Western bundle.'),
        hyperLinkTheme('paradise', 'Paradise Hyper-Link', 40, { accent: '#ff5c8a', accentDark: '#ff9f1c' }, 'Hibiscus pink into mango. Part of the Paradise bundle.'),
        hyperLinkTheme('wartime', 'Wartime Hyper-Link', 40, { accent: '#9aab6e', accentDark: '#4b5320' }, 'Khaki fading to olive drab. Part of the Wartime bundle.'),
        hyperLinkTheme('gingerbread', 'Gingerbread Hyper-Link', 40, { accent: '#6b3410', accentDark: '#7a1414' }, 'Gingerbread brown fading to holly red. Part of the Gingerbread bundle.'),
        hyperLinkTheme('dystopia', 'Dystopia Hyper-Link', 40, { accent: '#ff2fd1', accentDark: '#4b2e83' }, 'Neon pink fading to deep violet. Part of the Dystopia bundle.'),
        hyperLinkTheme('aurora', 'Aurora Hyper-Link', 40, { accent: '#3ee6a0', accentDark: '#6b4fd8' }, 'Aurora green shimmering into violet. Part of the Aurora bundle.'),
        hyperLinkTheme('circus', 'Circus Hyper-Link', 40, { accent: '#ffb627', accentDark: '#d42a3a' }, 'Marquee gold into big-top red. Part of the Circus bundle.'),
        hyperLinkTheme('clover', 'Clover Hyper-Link', 40, { accent: '#ffcf40', accentDark: '#0f8a46' }, 'A pot of gold into emerald green. Part of the Clover bundle.'),
        hyperLinkTheme('greenhouse', 'Greenhouse Hyper-Link', 40, { accent: '#8bbf63', accentDark: '#c46f45' }, 'Leaf green into terracotta. Part of the Greenhouse bundle.'),
        ...upcomingPieces('hyperLinkTheme'),
    ],

    generalTheme: [
        generalTheme('default', 'Classic', 0, {}, 'The classic look.'),
        // PLACEHOLDER
        generalTheme('ocean', 'Ocean', 75, {
            barBg: 'rgb(228, 240, 255)', accent: '#0e9fb3',
            tickerBg: '#06101c', tickerText: '#4fc3f7',
            departureArc: '#3b82f6', arrivalArc: '#f5a623',
        }, 'Light blue, sea teal and gold. Part of the Ocean bundle.'),

        // ── Bundle template pieces (see "ADDING A BUNDLE" above)
        generalTheme('kitty', 'Kitty', 75, {
            barBg: 'rgb(255, 240, 246)', accent: '#ff8fab',
            tickerBg: '#2b0f1a', tickerText: '#ffb6c9',
            departureArc: '#ff8fab', arrivalArc: '#ffd86b',
        }, 'Pink and cream. Part of the Kitty bundle.'),
        generalTheme('fairy', 'Fairy', 75, {
            barBg: 'rgb(243, 235, 255)', accent: '#b794f6',
            tickerBg: '#160f26', tickerText: '#6ee7b7',
            departureArc: '#b794f6', arrivalArc: '#6ee7b7',
        }, 'Lavender and mint. Part of the Fairy bundle.'),
        generalTheme('poltergeist', 'Poltergeist', 75, {
            barBg: 'rgb(18, 20, 18)', barText: '#a8d6a0', barTextMuted: '#a8d6a0', accent: '#9fffb0',
            tickerBg: '#000000', tickerText: '#c4b5fd',
            departureArc: '#9fffb0', arrivalArc: '#c4b5fd',
        }, 'Sickly green on near-black. Part of the Poltergeist bundle.'),
        generalTheme('playroom', 'Playroom', 75, {
            barBg: 'rgb(255, 249, 224)', accent: '#ff6b6b',
            tickerBg: '#1a1406', tickerText: '#ffe08a',
            departureArc: '#ffd166', arrivalArc: '#4ecdc4',
        }, 'Crayon-box colours. Part of the Playroom bundle.'),
        generalTheme('starlight', 'Starlight', 75, {
            barBg: 'rgb(10, 10, 20)', barText: '#39ffc9', barTextMuted: '#a79fc9', accent: '#c4b5fd',
            tickerBg: '#000000', tickerText: '#c4b5fd',
            departureArc: '#c4b5fd', arrivalArc: '#39ffc9',
        }, 'Indigo and cyan. Part of the Starlight bundle.'),
        generalTheme('buccaneer', 'Buccaneer', 75, {
            barBg: 'rgb(245, 235, 210)', accent: '#c9972a',
            tickerBg: '#1a1206', tickerText: '#e8c468',
            departureArc: '#c9972a', arrivalArc: '#2e8b8b',
        }, 'Old gold and sea teal. Part of the Buccaneer bundle.'),
        generalTheme('princess', 'Princess', 75, {
            barBg: 'rgb(255, 244, 250)', accent: '#f0a8d0',
            tickerBg: '#1a0514', tickerText: '#d4af37',
            departureArc: '#f0a8d0', arrivalArc: '#d4af37',
        }, 'Rose and gold. Part of the Princess bundle.'),
        generalTheme('jazz', 'Jazz', 75, {
            barBg: 'rgb(30, 20, 22)', barText: '#e0b25c', barTextMuted: '#e0b25c', accent: '#b8860b',
            tickerBg: '#000000', tickerText: '#e0b25c',
            departureArc: '#b8860b', arrivalArc: '#8b0000',
        }, 'Smoky goldenrod and burgundy. Part of the Jazz bundle.'),
        generalTheme('duck', 'Duck', 75, {
            barBg: 'rgb(255, 248, 224)', accent: '#ffcc33',
            tickerBg: '#1a1506', tickerText: '#2e8b8b',
            departureArc: '#f9f500', arrivalArc: '#2e8b8b',
        }, 'Sunny yellow and pond teal. Part of the Duck bundle.'),
        generalTheme('woof', 'Woof', 75, {
            barBg: 'rgb(230, 238, 250)', accent: '#4a7fc9',
            tickerBg: '#0d1a2e', tickerText: '#9acd32',
            departureArc: '#4a7fc9', arrivalArc: '#9acd32',
        }, 'Denim blue and tennis-ball green. Part of the Woof bundle.'),
        generalTheme('rockstar', 'Rockstar', 75, {
            barBg: 'rgb(20, 18, 20)', barText: '#f2f2f2', barTextMuted: '#bdbdbd', accent: '#e3122a',
            tickerBg: '#000000', tickerText: '#ea1a31',
            departureArc: '#e3122a', arrivalArc: '#c0c0c0',
        }, 'Black and electric red. Part of the Rockstar bundle.'),
        generalTheme('western', 'Western', 75, {
            barBg: 'rgb(244, 231, 206)', accent: '#a0522d',
            tickerBg: '#2a1a0e', tickerText: '#d9a566',
            departureArc: '#a0522d', arrivalArc: '#6b8e23',
        }, 'Sun-baked tan and saddle brown. Part of the Western bundle.'),
        generalTheme('paradise', 'Paradise', 75, {
            barBg: 'rgb(224, 248, 245)', accent: '#00bfa5',
            tickerBg: '#07262a', tickerText: '#ff5c8a',
            departureArc: '#00bfa5', arrivalArc: '#ff5c8a',
        }, 'Turquoise and hibiscus pink. Part of the Paradise bundle.'),

        generalTheme('wartime', 'Wartime', 75, {
            barBg: 'rgb(20, 22, 12)', barText: '#eef0e0', barTextMuted: '#9aab6e', accent: '#9aab6e',
            tickerBg: '#0d0f08', tickerText: '#9aab6e',
            departureArc: '#9aab6e', arrivalArc: '#b5651d',
        }, 'Matte khaki on dark olive drab. Part of the Wartime bundle.'),
        generalTheme('gingerbread', 'Gingerbread', 75, {
            barBg: 'rgb(255, 240, 220)', accent: '#6b3410',
            tickerBg: '#6b3410', tickerText: '#f1f1f1',
            departureArc: '#d93a3a', arrivalArc: '#f1f1f1',
        }, 'Warm gingerbread brown, trimmed in holly red and snow white. Part of the Gingerbread bundle.'),
        generalTheme('dystopia', 'Dystopia', 75, {
            barBg: 'rgb(10, 6, 18)', barText: '#e8d9ff', barTextMuted: '#b06ee0', accent: '#ff2fd1',
            tickerBg: '#000000', tickerText: '#ff2fd1',
            departureArc: '#ff2fd1', arrivalArc: '#b06ee0',
        }, 'Deep violet and cool grey. Part of the Dystopia bundle.'),
        // A deep Arctic teal rather than Starlight's near-black indigo, with the aurora's green and violet
        generalTheme('aurora', 'Aurora', 75, {
            barBg: 'rgb(10, 36, 46)', barText: '#e6fff6', barTextMuted: '#8fd9c0', accent: '#3ee6a0',
            tickerBg: '#04111a', tickerText: '#b48cff',
            departureArc: '#3ee6a0', arrivalArc: '#b48cff',
        }, 'Arctic night, aurora green and violet. Part of the Aurora bundle.'),
        // A bold big-top red bar (Rockstar's is black) with marquee-gold buttons
        generalTheme('circus', 'Circus', 75, {
            barBg: 'rgb(178, 24, 38)', barText: '#fff7e6', barTextMuted: '#ffd9a0', accent: '#ffc928',
            tickerBg: '#2a0a10', tickerText: '#ffc928',
            departureArc: '#ffc928', arrivalArc: '#ff6b78',
        }, 'Big-top red and marquee gold. Part of the Circus bundle.'),
        // Bold and festive for St Patrick's Day: an emerald bar with gold buttons (Greenhouse is the soft, light green one)
        generalTheme('clover', 'Clover', 75, {
            barBg: 'rgb(0, 110, 55)', barText: '#f4fff7', barTextMuted: '#bfe8cc', accent: '#ffcf40',
            tickerBg: '#062a17', tickerText: '#ffd24a',
            departureArc: '#3ddc84', arrivalArc: '#ffd24a',
        }, 'Emerald green and a pot of gold. Part of the Clover bundle.'),
        // Soft and natural for spring: a pale sage bar with leaf-green buttons and terracotta touches
        generalTheme('greenhouse', 'Greenhouse', 75, {
            barBg: 'rgb(232, 241, 225)', barText: '#1f2a1c', barTextMuted: '#5d6b55', accent: '#7aa95a',
            tickerBg: '#22301d', tickerText: '#e39a6e',
            departureArc: '#7fb35a', arrivalArc: '#d98b5f',
        }, 'Sage, leaf green and terracotta. Part of the Greenhouse bundle.'),
        ...upcomingPieces('generalTheme'),
    ],

    cursorTheme: [
        cursorTheme('default', 'Classic cursor', 0, {}, 'The original gold hand and arrow.'),

        // PLACEHOLDER - 'standard' tier: a recolour of the same shapes
        cursorTheme('ocean', 'Ocean cursor', 20, recolorCursor({ a: '#99d6ff', b: '#3b82f6', stroke: '#0d1b2e', fill: '#4fc3f7', hilite: '#eaf6ff' }), 'Sky and ocean blue. Part of the Ocean bundle.'),

        // ── Bundle template pieces (see "ADDING A BUNDLE" above) - built with recolorCursor(), so each one is a
        // real working recolour already. Give any of them a genuinely new shape later if you want that bundle's
        // cursor to feel more special.
        cursorTheme('kitty', 'Kitty cursor', 20, recolorCursor({ a: '#ffd6e8', b: '#ff8fab', stroke: '#5a1a2e', fill: '#ff8fab', hilite: '#fff0f5' }), 'Candy pink. Part of the Kitty bundle.'),
        cursorTheme('fairy', 'Fairy cursor', 20, recolorCursor({ a: '#e9d8ff', b: '#b794f6', stroke: '#2e1a4d', fill: '#b794f6', hilite: '#f5f0ff' }), 'Lavender and lilac. Part of the Fairy bundle.'),
        cursorTheme('poltergeist', 'Poltergeist cursor', 20, recolorCursor({ a: '#d4ffd0', b: '#5fdb5a', stroke: '#0d140d', fill: '#5fdb5a', hilite: '#eafff0' }), 'Ghostly green. Part of the Poltergeist bundle.'),
        cursorTheme('playroom', 'Playroom cursor', 20, recolorCursor({ a: '#fff3b0', b: '#ff6b6b', stroke: '#3a2a05', fill: '#ff6b6b', hilite: '#fffdf0' }), 'Crayon yellow and red. Part of the Playroom bundle.'),
        cursorTheme('starlight', 'Starlight cursor', 20, recolorCursor({ a: '#c4b5fd', b: '#39ffc9', stroke: '#05050f', fill: '#8b7cf6', hilite: '#eafff8' }), 'Lilac with a mint glow. Part of the Starlight bundle.'),
        cursorTheme('buccaneer', 'Buccaneer cursor', 20, recolorCursor({ a: '#ffe6a8', b: '#d5a235', stroke: '#2e1c05', fill: '#d5a235', hilite: '#fff6e0' }), 'Old gold. Part of the Buccaneer bundle.'),
        cursorTheme('princess', 'Princess cursor', 20, recolorCursor({ a: '#ffe3f0', b: '#f0a8d0', stroke: '#3a0d22', fill: '#f0a8d0', hilite: '#fff5fb' }), 'Blush pink. Part of the Princess bundle.'),
        cursorTheme('jazz', 'Jazz cursor', 20, recolorCursor({ a: '#f0d890', b: '#b8860b', stroke: '#1a0c0c', fill: '#b8860b', hilite: '#fff6dc' }), 'Smoky goldenrod. Part of the Jazz bundle.'),
        cursorTheme('duck', 'Duck cursor', 20, recolorCursor({ a: '#fff3c4', b: '#f9f500', stroke: '#1a1506', fill: '#f9f500', hilite: '#fffdf0' }), 'Sunny yellow. Part of the Duck bundle.'),
        cursorTheme('woof', 'Woof cursor', 20, recolorCursor({ a: '#cfe0f7', b: '#4a7fc9', stroke: '#0d1a2e', fill: '#4a7fc9', hilite: '#f0f6ff' }), 'Denim blue. Part of the Woof bundle.'),
        cursorTheme('rockstar', 'Rockstar cursor', 20, recolorCursor({ a: '#4a4a4a', b: '#de0011', stroke: '#0a0a0a', fill: '#de0011', hilite: '#f2f2f2' }), 'Charcoal and electric red. Part of the Rockstar bundle.'),
        cursorTheme('western', 'Western cursor', 20, recolorCursor({ a: '#e8c79a', b: '#a0522d', stroke: '#2a1a0e', fill: '#a0522d', hilite: '#fff6e8' }), 'Saddle brown and sand. Part of the Western bundle.'),
        cursorTheme('paradise', 'Paradise cursor', 20, recolorCursor({ a: '#9df0e6', b: '#00bfa5', stroke: '#07262a', fill: '#00bfa5', hilite: '#f0fffd' }), 'Tropical teal. Part of the Paradise bundle.'),

        cursorTheme('wartime', 'Wartime cursor', 20, recolorCursor({ a: '#9aab6e', b: '#4b5320', stroke: '#14160a', fill: '#4b5320', hilite: '#eef0e0' }), 'Khaki and olive drab. Part of the Wartime bundle.'),
        // A lighter, baked-biscuit brown than the theme's own #6b3410, so the hand stands out over Gingerbread's brown buttons
        cursorTheme('gingerbread', 'Gingerbread cursor', 20, recolorCursor({ a: '#f0c891', b: '#b5713a', stroke: '#3d1a06', fill: '#b5713a', hilite: '#fff0dc' }), 'Gingerbread brown. Part of the Gingerbread bundle.'),
        cursorTheme('dystopia', 'Dystopia cursor', 20, recolorCursor({ a: '#b06ee0', b: '#4b2e83', stroke: '#0a0612', fill: '#3a3a42', hilite: '#ff2fd1' }), 'Gunmetal with a neon edge. Part of the Dystopia bundle.'),
        cursorTheme('clover', 'Clover cursor', 20, recolorCursor({ a: '#d9ffe6', b: '#13a052', stroke: '#062a17', fill: '#13a052', hilite: '#ffd24a' }), 'Shamrock green. Part of the Clover bundle.'),
        cursorTheme('greenhouse', 'Greenhouse cursor', 20, recolorCursor({ a: '#e8f3dc', b: '#6a9a4b', stroke: '#22301d', fill: '#6a9a4b', hilite: '#d98b5f' }), 'Leaf green. Part of the Greenhouse bundle.'),
        cursorTheme('circus', 'Circus cursor', 20, recolorCursor({ a: '#fff1d6', b: '#e8323f', stroke: '#3a0a0f', fill: '#e8323f', hilite: '#ffc928' }), 'Big-top red. Part of the Circus bundle.'),
        cursorTheme('aurora', 'Aurora cursor', 20, recolorCursor({ a: '#c9ffe9', b: '#3ee6a0', stroke: '#04111a', fill: '#3ee6a0', hilite: '#e8dcff' }), 'Aurora green. Part of the Aurora bundle.'),
        ...upcomingPieces('cursorTheme'),
    ],
}

// A bundle's blurb is built from what it actually contains, by looking up each piece's real name in SHOP_ITEMS -
// so the text can never list a name that doesn't match what's shown in the Shop. Rename a piece and every
// bundle blurb that uses it updates with it, with nothing to keep in sync by hand. Order follows the same
// category order the piece chips are shown in below (General, Board, Hyper-Link, Work sound, Opening, Cursor).
const BUNDLE_BLURB_ORDER = ['generalTheme', 'boardTheme', 'hyperLinkTheme', 'workSound', 'openingAudio', 'cursorTheme']
function bundleBlurb(items) {
    const names = BUNDLE_BLURB_ORDER
        .map(category => SHOP_ITEMS[category]?.find(item => item.id === items[category])?.name)
        .filter(Boolean)
    return `Includes: ${names.join(', ')}.`
}
const makeBundle = (id, name, items, tier = 'special') => ({ id, name, tier, blurb: bundleBlurb(items), items })

// One bundle per themed set - see "ADDING A BUNDLE" near the top of this file. Prices are computed from these
// (sum of the not-yet-owned pieces, minus 20%) by bundlePrice() in utils/cosmetics.js, so nothing here sets a
// price directly.
export const SHOP_BUNDLES = [
    // Every category's free default piece, so it is owned from the start (nothing to buy) and is what is equipped on a
    // new game. It's here so a player can put the whole original look and sound back in one tap instead of switching
    // six categories one by one. The Shop pins it to the top of the Bundles tab.
    makeBundle('default', 'Classic', { generalTheme: 'default', boardTheme: 'default', hyperLinkTheme: 'default', workSound: 'default', cursorTheme: 'default', openingAudio: 'default' }, 'standard'),
    makeBundle('kitty', 'Kitty', { generalTheme: 'kitty', boardTheme: 'kitty', hyperLinkTheme: 'kitty', workSound: 'kitty', cursorTheme: 'kitty', openingAudio: 'kitty' }),
    makeBundle('fairy', 'Fairy', { generalTheme: 'fairy', boardTheme: 'fairy', hyperLinkTheme: 'fairy', workSound: 'fairy', cursorTheme: 'fairy', openingAudio: 'fairy' }),
    makeBundle('poltergeist', 'Poltergeist', { generalTheme: 'poltergeist', boardTheme: 'poltergeist', hyperLinkTheme: 'poltergeist', workSound: 'poltergeist', cursorTheme: 'poltergeist', openingAudio: 'poltergeist' }),
    makeBundle('playroom', 'Playroom', { generalTheme: 'playroom', boardTheme: 'playroom', hyperLinkTheme: 'playroom', workSound: 'playroom', cursorTheme: 'playroom', openingAudio: 'playroom' }),
    // Reuses the Board theme already built above rather than duplicating it under a second id.
    makeBundle('starlight', 'Starlight', { generalTheme: 'starlight', boardTheme: 'starlight', hyperLinkTheme: 'starlight', workSound: 'starlight', cursorTheme: 'starlight', openingAudio: 'starlight' }),
    makeBundle('buccaneer', 'Buccaneer', { generalTheme: 'buccaneer', boardTheme: 'buccaneer', hyperLinkTheme: 'buccaneer', workSound: 'buccaneer', cursorTheme: 'buccaneer', openingAudio: 'buccaneer' }),
    makeBundle('princess', 'Princess', { generalTheme: 'princess', boardTheme: 'princess', hyperLinkTheme: 'princess', workSound: 'princess', cursorTheme: 'princess', openingAudio: 'princess' }),
    makeBundle('jazz', 'Jazz', { generalTheme: 'jazz', boardTheme: 'jazz', hyperLinkTheme: 'jazz', workSound: 'jazz', cursorTheme: 'jazz', openingAudio: 'jazz' }),
    makeBundle('duck', 'Duck', { generalTheme: 'duck', boardTheme: 'duck', hyperLinkTheme: 'duck', workSound: 'duck', cursorTheme: 'duck', openingAudio: 'duck' }),
    makeBundle('woof', 'Woof', { generalTheme: 'woof', boardTheme: 'woof', hyperLinkTheme: 'woof', workSound: 'woof', cursorTheme: 'woof', openingAudio: 'woof' }),
    makeBundle('ocean', 'Ocean', { generalTheme: 'ocean', boardTheme: 'ocean', hyperLinkTheme: 'ocean', workSound: 'ocean', cursorTheme: 'ocean', openingAudio: 'ocean' }),
    makeBundle('rockstar', 'Rockstar', { generalTheme: 'rockstar', boardTheme: 'rockstar', hyperLinkTheme: 'rockstar', workSound: 'rockstar', cursorTheme: 'rockstar', openingAudio: 'rockstar' }),
    makeBundle('western', 'Western', { generalTheme: 'western', boardTheme: 'western', hyperLinkTheme: 'western', workSound: 'western', cursorTheme: 'western', openingAudio: 'western' }),
    makeBundle('paradise', 'Paradise', { generalTheme: 'paradise', boardTheme: 'paradise', hyperLinkTheme: 'paradise', workSound: 'paradise', cursorTheme: 'paradise', openingAudio: 'paradise' }),
    // The click and opening pieces are still the Classic placeholder sound (see their own comments in SHOP_ITEMS)
    // until real themed recordings exist - swap those two srcs in and this bundle needs no other change.
    makeBundle('wartime', 'Wartime', { generalTheme: 'wartime', boardTheme: 'wartime', hyperLinkTheme: 'wartime', workSound: 'wartime', cursorTheme: 'wartime', openingAudio: 'wartime' }),
    makeBundle('gingerbread', 'Gingerbread', { generalTheme: 'gingerbread', boardTheme: 'gingerbread', hyperLinkTheme: 'gingerbread', workSound: 'gingerbread', cursorTheme: 'gingerbread', openingAudio: 'gingerbread' }),
    makeBundle('dystopia', 'Dystopia', { generalTheme: 'dystopia', boardTheme: 'dystopia', hyperLinkTheme: 'dystopia', workSound: 'dystopia', cursorTheme: 'dystopia', openingAudio: 'dystopia' }),
    makeBundle('aurora', 'Aurora', { generalTheme: 'aurora', boardTheme: 'aurora', hyperLinkTheme: 'aurora', workSound: 'aurora', cursorTheme: 'aurora', openingAudio: 'aurora' }),
    makeBundle('circus', 'Circus', { generalTheme: 'circus', boardTheme: 'circus', hyperLinkTheme: 'circus', workSound: 'circus', cursorTheme: 'circus', openingAudio: 'circus' }),
    makeBundle('clover', 'Clover', { generalTheme: 'clover', boardTheme: 'clover', hyperLinkTheme: 'clover', workSound: 'clover', cursorTheme: 'clover', openingAudio: 'clover' }),
    makeBundle('greenhouse', 'Greenhouse', { generalTheme: 'greenhouse', boardTheme: 'greenhouse', hyperLinkTheme: 'greenhouse', workSound: 'greenhouse', cursorTheme: 'greenhouse', openingAudio: 'greenhouse' }),
    // The upcoming themes, each once its files are in (see THEMES MADE BEFORE THEIR FILES)
    ...upcomingReady().map(t => makeBundle(t.id, t.name, { generalTheme: t.id, boardTheme: t.id, hyperLinkTheme: t.id, workSound: t.id, cursorTheme: t.id, openingAudio: t.id })),
]
