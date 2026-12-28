import { tidyLine, cutText } from './textClean.js'
import { validBirthday } from './PrestigeManager/birthday.js'
import { allCities } from '../CityManager/CityRegistry.js'
import { allDevelopments } from '../DevelopmentManager/DevelopmentRegistry.js'
import { secretDevelopments } from '../DevelopmentManager/SecretDevelopments.js'
import { allUpgrades } from '../UpgradeManager/UpgradeRegistry.js'
import { MAX_RANK } from './RankManager/RankManager.js'
import { sanitizeDevelopmentName } from './ProgressionManager/ProgressionManager.js'
import { STARTING_BALANCE } from './ProgressionManager/economyConstants.js'
import { PRESTIGE_VALUES } from './PrestigeManager/prestigeUpgrades.js'
import { GRANT_RANK } from './PrestigeManager/governmentGrants.js'

const SAVE_KEY = 'hyperloop_save'

// Whether this run still has cities listed that an older Government Grants connected for free (see
// hyperloop-ui/src/utils/grantedCities.js). The current grant only unlocks cities, so it never writes to this key; it is
// only ever filled in a game begun under the old rule
function hasGrantedCities() {
    try {
        const list = JSON.parse(localStorage.getItem('hyperloop_granted_cities'))
        return Array.isArray(list) && list.length > 0
    } catch { return false }
}

// Names that changed after saving was added (old name → current name). Saves store names,
// so without this an item that was renamed silently disappears on load (bug #86).
const RENAMES = {
    'Lounge Renovations': 'Credit Card Lounges',
    'Business Lounge Expansions': 'Business Lounge Renovations',
    'Dar Es Salaam': 'Dar es Salaam',
    'Quebec City': 'Québec City',
    'PortOfSpain': 'Port of Spain',
    // Said nothing about what it does (+Work earnings), and read like the line upgrades once those arrived
    'Route Improvements': 'Map Room',
    // Listed by the island everyone knows rather than its capital
    'Denpasar': 'Bali',
    // Misspelt: they are free (complimentary), not something that completes a set (complementary). The photos keep
    // their old file names, the same as Bali's
    'Complementary Onboard Coffee': 'Complimentary Onboard Coffee',
    'Complementary Afternoon Staff Meals': 'Complimentary Afternoon Staff Meals',
    // Porto's development: too close to Lisbon's Ceramics Store, and the game had no vegan food
    'Painted Ceramics Store': 'Vegan Restaurant',
    // Yangon's development: too close to Nairobi's Crafts Shop
    'Arts and Crafts Store': 'Luggage Store',
}
const currentName = name => RENAMES[name] ?? name
// Lists of names stored outside the save itself, brought up to date on load along with it (see loadGame)
// Names of developments and cities stored outside the save itself, brought up to date on load along with it. Without
// this a renamed city lost its loop on the timetable, its claimed Progress card could be claimed again, and so on.
//   lists of names ("dev:"/"city:" in front for the Progress cards)
const SIDE_NAME_LISTS = ['hyperloop_shown_reveals', 'hyperloop_seen_unlocks', 'hyperloop_progress_rewards', 'hyperloop_removed_developments',
    'hyperloop_hyperlink_fired_dev_upgrades', 'hyperloop_granted_cities', 'hyperloop_opening_party_cities']
//   tables keyed by name ({ Rome: 3 })
const SIDE_NAME_MAPS = ['hyperloop_lifetime_city_claims', 'hyperloop_lifetime_city_skips', 'hyperloop_loop_arr_numbers']
//   lists of entries with a name: the timetable, and each day's departures_<date> / arrivals_<date> schedule
const isScheduleKey = key => key === 'hyperloop_timetable' || key.startsWith('departures_') || key.startsWith('arrivals_')

function renameSideData() {
    const renameEntry = entry => {
        if (typeof entry !== 'string') return entry
        const prefix = /^(dev|city):/.exec(entry)?.[0] || ''
        return prefix + currentName(entry.slice(prefix.length))
    }
    const rewrite = (key, update) => {
        try {
            const raw = localStorage.getItem(key)
            if (raw === null) return
            const value = JSON.parse(raw)
            const next = update(value)
            if (next !== undefined && JSON.stringify(next) !== raw) localStorage.setItem(key, JSON.stringify(next))
        } catch { /* unreadable: left for the code that reads it, which already copes */ }
    }
    SIDE_NAME_LISTS.forEach(key => rewrite(key, v => Array.isArray(v) ? v.map(renameEntry) : undefined))
    SIDE_NAME_MAPS.forEach(key => rewrite(key, v => {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
        const out = {}
        // Counts under the old and new name (if both are somehow there) are added together; anything else keeps the newer one
        Object.entries(v).forEach(([name, val]) => {
            const n = currentName(name)
            out[n] = typeof out[n] === 'number' && typeof val === 'number' && key !== 'hyperloop_loop_arr_numbers' ? out[n] + val : (out[n] ?? val)
        })
        return out
    }))
    const scheduleKeys = []
    for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key && isScheduleKey(key)) scheduleKeys.push(key) }
    scheduleKeys.forEach(key => rewrite(key, v => Array.isArray(v)
        ? v.map(e => e && typeof e === 'object' && typeof e.name === 'string' ? { ...e, name: currentName(e.name) } : e) : undefined))
    rewrite('hyperloop_rankup_offer', v => v && Array.isArray(v.names) ? { ...v, names: v.names.map(currentName) } : undefined)
    // The Journal ({ cities: { name: { seen, connected } }, devs: { name: { seen, built } } }, utils/journal.js), kept for
    // good: without this a city or development renamed after a retire lost its entry (the old name was no longer listed,
    // and the new one hadn't been seen or built this run). An entry under both names keeps the earliest time of each
    rewrite('hyperloop_journal', v => {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
        const renameBook = book => {
            if (!book || typeof book !== 'object' || Array.isArray(book)) return book
            const out = {}
            Object.entries(book).forEach(([name, entry]) => {
                const n = currentName(name)
                if (!out[n] || typeof out[n] !== 'object' || !entry || typeof entry !== 'object') { out[n] = out[n] ?? entry; return }
                const merged = { ...out[n] }
                Object.entries(entry).forEach(([field, t]) => {
                    if (typeof t === 'number' && (typeof merged[field] !== 'number' || t < merged[field])) merged[field] = t
                })
                out[n] = merged
            })
            return out
        }
        return { ...v, cities: renameBook(v.cities), devs: renameBook(v.devs) }
    })
}

const AUX_KEYS = [
    'hyperloop_shown_reveals',
    // The year Birthday Gift's Reputation was last paid (Managers/PrestigeManager/birthday.js)
    'hyperloop_birthday_paid',
    // The unlocked cities and developments the player has looked at, for the NEW tags (utils/newUnlocks.js); wiped by a prestige
    'hyperloop_seen_unlocks',
    // Set once the "first new city" nudge has been dealt with (FirstUnlockModal); kept across a retire
    'hyperloop_first_unlock_nudge',
    'hyperloop_claimed_milestones',
    // The highest development-count milestone paid in each category this run ({ Food: 5, ... }); wiped by a prestige
    'hyperloop_dev_milestones',
    'hyperloop_progress_rewards',
    // Claimed Prestige-upgrade reward cards. Kept separate from hyperloop_progress_rewards (and also listed in
    // PRESTIGE_KEEP_KEYS below) because Prestige upgrades themselves are never reset by a prestige, so a claim
    // on one of their cards must not reset either - otherwise every retire would hand back 36 free claims for
    // upgrades already owned.
    'hyperloop_prestige_upgrade_rewards',
    'hyperloop_dev_portrait_bonus',
    // A Food development has started building this run (the Bagel Shop secret, DevelopmentManager/SecretDevelopments.js).
    // Not in PRESTIGE_KEEP_KEYS: each run starts without it
    'hyperloop_run_food_started',
    'hyperloop_hyperlink_feed',
    'hyperloop_hyperlink_unread',
    'hyperloop_hyperlink_used_posts',
    'hyperloop_hyperlink_used_pfps',
    'hyperloop_hyperlink_user_pfps',
    'hyperloop_hyperlink_fired_devposts',
    // Development names a "got upgraded!" HyperLink post has already fired for this run - a development only
    // ever gets one of these, however many levels it's bought (see onUpgrade in App.jsx). Wiped each prestige
    // the same way as hyperloop_hyperlink_fired_devposts above, since it's part of the current run.
    'hyperloop_hyperlink_fired_dev_upgrades',
    'hyperloop_hyperlink_liked',
    // When each Hyper-Link profile picture was last shown (kept for good, so every picture comes round before any repeats)
    'hyperloop_hyperlink_pfp_shown',
    // Emails (requests to the Manager): the list and when the next one may arrive. Both belong to the run, so a prestige cancels open requests with no penalty.
    'hyperloop_emails',
    'hyperloop_email_meta',
    // The recurring email characters: their names and how you last answered each. Kept across a retire (PRESTIGE_KEEP_KEYS)
    'hyperloop_email_cast',
    // The press conference's journalists (utils/pressCorps.js): made once and kept for good, across a retire too
    'hyperloop_press_corps',
    'hyperloop_press_cameo_look',
    // When the Global Events popup was last opened (its "New" tags) and when new events in the player's cities were last checked for
    'hyperloop_global_events_seen',
    // Which events in the player's cities they've seen, for the Global Events button's badge (App.jsx markGlobalEventsSeen)
    'hyperloop_global_events_badge_seen',
    // Which Global Events have been counted towards the Progress page's totals and the achievements (App.jsx
    // globalEventsExperienceTick), and the income they've made and cost (ProgressionManager's own keys)
    'hyperloop_global_events_experienced',
    'hyperloop_lifetime_event_income_gained',
    'hyperloop_lifetime_event_income_lost',
    // Which hand-written emails have been sent, so they aren't repeated until all have been (kept across a retire)
    'hyperloop_email_used',
    'hyperloop_hyperlink_used_month_posts',
    'hyperloop_hyperlink_used_daily_posts',
    // Global Event posts shown while their event is on, so each shows once per time its event runs (App.jsx)
    'hyperloop_hyperlink_used_event_posts',
    'hyperloop_pending_rankups',
    // The cities a rank-up is currently offering (and whether its free re-roll is still unused), so a reload
    // can't hand out a fresh offer without the Reputation re-roll
    'hyperloop_rankup_offer',
    // Cities an older Government Grants connected for free: Amicable Breakups refunds nothing for them
    'hyperloop_granted_cities',
    // The cities that have had their Opening Party this run (each gets one, see App.jsx)
    'hyperloop_opening_party_cities',
    // Developments removed this run: building one of them again isn't a new development for the emails that ask for one
    'hyperloop_removed_developments',
    // Kept with the save so a backup can't re-offer today's daily bonus, and an uncollected
    // reward travels with the balance it belongs to (bug #67).
    'hyperloop_last_login',
    'hyperloop_last_farewell_date',
    'hyperloop_pending_daily',
    // Today's press conference in the Daily Bonus, while it's under way or before the bonus is collected
    'hyperloop_press_meeting',
    'hyperloop_pending_offline',
    // Prestige Points and bought Prestige upgrades
    'hyperloop_prestige',
    // One row per finished prestige run
    'hyperloop_prestige_history',
    // Unlocked achievements and their running totals; Hyper-Link mute
    'hyperloop_achievements',
    'hyperloop_achievement_counters',
    'hyperloop_achievements_unseen',
    // When each achievement was earned
    'hyperloop_achievement_dates',
    // The daily streak (for show: utils/dailyStreak.js)
    'hyperloop_daily_streak',
    // The Journal: every city and development ever come across (utils/journal.js)
    'hyperloop_journal',
    // The secret developments found (DevelopmentManager/SecretDevelopments.js)
    'hyperloop_secret_developments',
    // The Antarctic Peninsula's Aurora reward, claimed once per save (hyperloop-ui/src/utils/antarcticReward.js)
    'hyperloop_antarctic_reward',
    'hyperloop_hyperlink_muted',
    'hyperloop_emails_muted',
    // Lifetime cash/Reputation earned (ProgressionManager's own keys - see its LIFETIME_CASH_KEY/LIFETIME_REP_KEY)
    'hyperloop_lifetime_cash_earned',
    'hyperloop_lifetime_reputation_earned',
    // The terminal's own creation date, kept across every prestige - see getLifetimeCreatedAt below. Founders'
    // Hall and the Progress page's Terminal Age stat both count from this, not from any one run's own createdAt.
    'hyperloop_lifetime_created_at',
    // How many times Experimental Technology has ever been claimed (ProgressionManager's own key - see its
    // LIFETIME_EXPTECH_CLAIMS_KEY), which decides the Prestige Points/cost tier it's currently on.
    'hyperloop_lifetime_exptech_claims',
    // Per-city lifetime claim/skip counts for the Progress page's Most Claimed/Skipped City (ProgressionManager's
    // own keys - see its LIFETIME_CITY_CLAIMS_KEY/LIFETIME_CITY_SKIPS_KEY).
    'hyperloop_lifetime_city_claims',
    'hyperloop_lifetime_city_skips',
    'hyperloop_progress_collapsed',
    // Where the departure and arrival totals had got to, so the same loops aren't counted twice
    'hyperloop_loop_counted',
    // This run's manual Work clicks, for Livestream Everything. Part of the run: a prestige starts it again.
    'hyperloop_livestream_clicks',
    // What the player bought in the Shop and has equipped
    'hyperloop_cosmetics',
    // Which sounds have been previewed in the Shop (Window Shopper: utils/shopPreviews.js)
    'hyperloop_shop_previewed',
    // The departure timetable (city, time, gate), and whether the first-loop prompt has been shown
    'hyperloop_timetable',
    'hyperloop_first_loop_prompt',
    // Set once an older game's cities have been put on the timetable (income needs a scheduled departure)
    'hyperloop_timetable_autofilled',
    // Whether the first-visit Cities/Development/Progress/Prestige/Terminal Board explainer modals have been
    // shown and dismissed
    'hyperloop_cities_intro_seen',
    'hyperloop_development_intro_seen',
    'hyperloop_progress_intro_seen',
    'hyperloop_prestige_intro_seen',
    'hyperloop_board_intro_seen',
    // This run's loop-number assignments (loopCodes.js) - your own departure pool, and each city's own
    // arrival number. A new run gets fresh numbers rather than inheriting the last one's.
    'hyperloop_loop_dep_numbers',
    'hyperloop_loop_arr_numbers',
]

// Today's live state for the current game. Never exported: an imported or new game starts
// without it and builds its own (bug #92).
const DAY_STATE_KEYS = [
    'hyperloop_active_departure',
    'hyperloop_active_event',
    'hyperloop_pending_delay',
    'hyperloop_triggered_departures',
    // The departures whose final call the station announcer has been given today
    'hyperloop_final_calls_announced',
    'hyperloop_departures_date',
    'hyperloop_pending_injections',
    'hyperloop_onboarding_pending',
    // The departure a Celebrity Sighting marked as the celebrity's
    'hyperloop_celebrity_departure',
]

function removeKeys(keys) {
    keys.forEach(key => localStorage.removeItem(key))
}

function clearDayState() {
    removeKeys(DAY_STATE_KEYS)
    Object.keys(localStorage).forEach(key => {
        if (key.startsWith('departures_') || key.startsWith('arrivals_')) localStorage.removeItem(key)
    })
}

// Everything that belongs to the current game apart from the save itself. Used by Delete Save.
export function clearGameState() {
    removeKeys(AUX_KEYS)
    removeKeys(['hyperloop_run_start'])
    clearDayState()
}

// The player's settings and view preferences: how the game looks and behaves for them (Settings page toggles, the globe's
// view, the Terminal Board's tab, the Shop's last category). They are not part of any one game, so clearGameState leaves
// them alone and a prestige keeps them (a retire is the same save). Delete Save is the only thing that puts them back to
// the defaults, by calling clearSettings below: a brand-new game then starts with every setting at its default.
// The sound settings (soundEnabled, soundVolumes, soundMuted) are reset separately by resetSoundSettings in sound.js.
// Not listed on purpose: hyperloop_save_backup (a copy of a save that would not load - nothing the game does is meant to
// delete that) and the tab-lock keys (they only stop two tabs running the game at once).
const SETTINGS_KEYS = [
    'hyperloop_event_tint',
    // Best P.A. Ever's On/Off. A retire keeps it, so a player who switched it off stays switched off in every new run
    // (Couch Potato needs a run with no Work presses at all, which auto-clicks would spoil)
    'hyperloop_auto_work',
    // Crisis Avoidance Specialists and Government Grants can be switched off in Settings; a retire keeps the choice
    'hyperloop_perk_crisis_avoidance',
    'hyperloop_perk_government_grants',
    // Auto-claim rank-ups: kept across a retire like the other settings
    'hyperloop_auto_claim_rankups',
    // Which "You've unlocked ...!" popups have been shown (utils/featureUnlocks.js): a retire keeps it, Delete Save clears it
    'hyperloop_features_announced',
    'hyperloop_video_message_popups',
    // How many times the globe has been dragged: the "Drag to rotate & scroll to zoom" hint goes after a few, and a new game
    // shows it again
    'hyperloop_globe_drags',
    'globeNightMode',
    'globeClouds',
    'globeLiveClouds',
    // Settings -> Global Event Rings (utils/globeEventRings.js)
    'globeEventRings',
    'globeQuality',
    // Idle Globe Spin: 'off', absent when on (utils/globeSpin.js)
    'globeIdleSpin',
    'globeView',
    'globeShowOwned',
    'globeCityFilter',
    'globeLoopsPanelOpen',
    'distanceUnit',
    'timeFormat',
    'splitFlap',
    // Reduce Motion: 'on' / 'off'; absent while it follows the computer's own setting
    'reduceMotion',
    // The press conference's camera flashes (utils/cameraFlashes.js)
    'cameraFlashes',
    // Colour-Blind Friendly: 'on', absent when off (utils/colourBlind.js)
    'colourBlind',
    // Text Size: 'small' / 'large', absent at Normal (utils/textSize.js)
    'textSize',
    // Sounds in Background, and the pop-ups switched off in Settings > Sound & Alerts: 'off', absent when on
    'hyperloop_background_sound',
    'hyperloop_popups_achievements',
    'hyperloop_popups_global_events',
    'hyperloop_popups_emails',
    'hyperloop_notifications',
    'terminalBoardTab',
    // The Cities and Development pages' sort order and filter tab, and the Achievements panel's
    'citiesContinent',
    'citiesSort',
    'developmentsCategory',
    'developmentsSort',
    'achievementsStatus',
    'achievementsSort',
    // The name emails address the player by
    'hyperloop_player_name',
    // The title (Mr., Dr., ...) emails put before the player's last name
    'hyperloop_player_title',
    // How the player's email replies are signed off ("Best regards", or their own words), and the line under their name
    'hyperloop_email_sign_off',
    'hyperloop_email_job_title',
    // The picture beside the player's email replies (one of the Hyper-Link collection, or their own)
    'hyperloop_email_pfp',
    'hyperloop_email_pfp_upload',
    // The Manager's Hyper-Link account: name, @handle, picture (one of the game's or their own upload) and when they last posted
    'hyperloop_hl_username',
    'hyperloop_hl_handle',
    'hyperloop_hl_pfp',
    'hyperloop_hl_pfp_upload',
    'hyperloop_hl_last_post',
    // Birthday Gift's birthday (Managers/PrestigeManager/birthday.js): a day and month, set by the player
    'hyperloop_birthday',
]

export function clearSettings() {
    removeKeys(SETTINGS_KEYS)
}

// The settings that change how the game plays, not just how it looks: they travel with an exported save, so an import on
// another browser or device doesn't quietly switch a perk back on. Each is the string 'true' or 'false'. They stay in
// SETTINGS_KEYS (not AUX_KEYS) so a retire keeps them, and they are written back apart from the other extras, which
// the file's own `_aux` list covers.
const EXPORTED_SETTING_KEYS = [
    'hyperloop_auto_work',
    'hyperloop_auto_claim_rankups',
    'hyperloop_perk_crisis_avoidance',
    'hyperloop_perk_government_grants',
]

// What the player is called (the emails and Hyper-Link use it): exported too, so a save moved to another browser keeps
// it. A brand-new game asks for it, but an imported save skips that screen, so without this it would quietly become "Manager".
const PLAYER_NAME_KEY = 'hyperloop_player_name'
const PLAYER_TITLE_KEY = 'hyperloop_player_title'
const PLAYER_TITLES = ['Mr.', 'Mrs.', 'Miss', 'Master', 'Mx.', 'Dr.']
const SIGN_OFF_KEY = 'hyperloop_email_sign_off'
// The player's own words that travel with an exported save, each with the tidying the game applies when it is typed in
const cleanLine = (raw, max) => (typeof raw === 'string' ? raw.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim() : '')
const EXPORTED_TEXT_SETTINGS = {
    hyperloop_email_job_title: (v) => cleanLine(v, 40),
    hyperloop_email_pfp: (v) => (typeof v === 'string' && /^[a-z]{2,20}$/.test(v) ? v : ''),
    hyperloop_email_pfp_upload: (v) => (typeof v === 'string' && v.length <= 120000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''),
    hyperloop_hl_username: (v) => cleanLine(v, 24),
    hyperloop_hl_handle: (v) => (typeof v === 'string' ? v.replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) : ''),
    hyperloop_hl_pfp: (v) => (typeof v === 'string' && /^[a-z]{2,20}$/.test(v) ? v : ''),
    // An uploaded picture: only a small image written as data (never an address to fetch from)
    hyperloop_hl_pfp_upload: (v) => (typeof v === 'string' && v.length <= 120000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''),
    // Birthday Gift's birthday, with when it was last changed (so the six-month lock comes too)
    hyperloop_birthday: (v) => {
        try {
            const b = JSON.parse(v)
            return validBirthday(b) ? JSON.stringify({ day: b.day, month: b.month, setAt: Number.isFinite(b.setAt) ? b.setAt : 0, changes: Number.isInteger(b.changes) && b.changes > 0 ? b.changes : 0 }) : ''
        } catch { return '' }
    },
}
const cleanSignOff = (raw) => (typeof raw === 'string' ? raw.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim().replace(/[\s,.;:]+$/, '').slice(0, 30).trim() : '')

function bundleSettings() {
    const state = {}
    EXPORTED_SETTING_KEYS.forEach(key => {
        const val = localStorage.getItem(key)
        if (val === 'true' || val === 'false') state[key] = val
    })
    const name = localStorage.getItem(PLAYER_NAME_KEY)
    if (name && name.trim()) state[PLAYER_NAME_KEY] = name.trim().slice(0, 32)
    const title = localStorage.getItem(PLAYER_TITLE_KEY)
    if (PLAYER_TITLES.includes(title)) state[PLAYER_TITLE_KEY] = title
    const signOff = cleanSignOff(localStorage.getItem(SIGN_OFF_KEY))
    if (signOff) state[SIGN_OFF_KEY] = signOff
    Object.entries(EXPORTED_TEXT_SETTINGS).forEach(([key, clean]) => {
        const value = clean(localStorage.getItem(key))
        if (value) state[key] = value
    })
    return state
}

// A file from before settings were exported has none, and leaves the current ones alone
function restoreSettings(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)) return
    EXPORTED_SETTING_KEYS.forEach(key => {
        if (state[key] !== 'true' && state[key] !== 'false') return
        try { localStorage.setItem(key, state[key]) } catch { /* skip this setting */ }
    })
    // The name and title come as a pair: a file with a name sets both (no title in it means none), so the title of
    // whoever played here before isn't left in front of the imported name. A file without a name leaves both alone.
    // The sign-off travels on its own: a save may have one without a name
    const signOff = cleanSignOff(state[SIGN_OFF_KEY])
    try { if (signOff) localStorage.setItem(SIGN_OFF_KEY, signOff); else localStorage.removeItem(SIGN_OFF_KEY) } catch { /* storage full */ }
    Object.entries(EXPORTED_TEXT_SETTINGS).forEach(([key, clean]) => {
        const value = clean(state[key])
        try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key) } catch { /* storage full */ }
    })
    const name = typeof state[PLAYER_NAME_KEY] === 'string' ? cutText(tidyLine(state[PLAYER_NAME_KEY]), 32) : ''
    if (!name) return
    try {
        localStorage.setItem(PLAYER_NAME_KEY, name)
        if (PLAYER_TITLES.includes(state[PLAYER_TITLE_KEY])) localStorage.setItem(PLAYER_TITLE_KEY, state[PLAYER_TITLE_KEY])
        else localStorage.removeItem(PLAYER_TITLE_KEY)
    } catch { /* storage full */ }
}

// What a prestige keeps. Everything else about the run is cleared. The two date stamps stay so that the
// fresh run can't be handed today's daily bonus or today's first-farewell bonus a second time.
const PRESTIGE_KEEP_KEYS = [
    'hyperloop_prestige',
    // The year Birthday Gift's Reputation was last paid: kept, so a retire on the birthday doesn't pay it twice
    'hyperloop_birthday_paid',
    'hyperloop_prestige_history',
    'hyperloop_achievements',
    'hyperloop_achievement_counters',
    'hyperloop_achievements_unseen',
    'hyperloop_achievement_dates',
    'hyperloop_daily_streak',
    // The Journal is for the life of the save, not one run
    'hyperloop_journal',
    // The secret developments found: found once, found for good (DevelopmentManager/SecretDevelopments.js)
    'hyperloop_secret_developments',
    // The Antarctic Peninsula's Aurora reward: once per save, not once per run
    'hyperloop_antarctic_reward',
    'hyperloop_hyperlink_muted',
    'hyperloop_emails_muted',
    'hyperloop_progress_collapsed',
    'hyperloop_loop_counted',
    'hyperloop_hyperlink_liked',
    // When each Hyper-Link profile picture was last shown (kept for good, so every picture comes round before any repeats)
    'hyperloop_hyperlink_pfp_shown',
    'hyperloop_email_cast',
    'hyperloop_first_unlock_nudge',
    'hyperloop_press_corps',
    'hyperloop_press_cameo_look',
    'hyperloop_global_events_seen',
    // Which events in the player's cities they've seen, for the Global Events button's badge (App.jsx markGlobalEventsSeen)
    'hyperloop_global_events_badge_seen',
    // Which Global Events have been counted towards the Progress page's totals and the achievements (App.jsx
    // globalEventsExperienceTick), and the income they've made and cost (ProgressionManager's own keys)
    'hyperloop_global_events_experienced',
    'hyperloop_lifetime_event_income_gained',
    'hyperloop_lifetime_event_income_lost',
    'hyperloop_email_used',
    'hyperloop_lifetime_cash_earned',
    'hyperloop_lifetime_reputation_earned',
    'hyperloop_lifetime_created_at',
    'hyperloop_lifetime_exptech_claims',
    'hyperloop_lifetime_city_claims',
    'hyperloop_lifetime_city_skips',
    'hyperloop_last_login',
    'hyperloop_last_farewell_date',
    // The credits portrait pays its Reputation once ever, not once per run
    'hyperloop_dev_portrait_bonus',
    // Shop purchases are for keeps
    'hyperloop_cosmetics',
    'hyperloop_shop_previewed',
    // Claimed Prestige-upgrade reward cards - the upgrades they belong to are kept too, so the claims stay kept
    'hyperloop_prestige_upgrade_rewards',
    // Seen it once, don't show "Your first city is connected!" again after a prestige
    'hyperloop_first_loop_prompt',
]

// Wipes the current run and leaves a note for the next start-up: keep the terminal name, and the starter
// city that was drawn for it (the player only gets to choose with Personal Favours).
export function startPrestigeRun(terminalName, starterCityName) {
    const kept = {}
    PRESTIGE_KEEP_KEYS.forEach(key => {
        const val = localStorage.getItem(key)
        if (val !== null) kept[key] = val
    })
    deleteSave()
    clearGameState()
    Object.entries(kept).forEach(([key, val]) => localStorage.setItem(key, val))
    localStorage.setItem('hyperloop_run_start', JSON.stringify({ terminalName, city: starterCityName }))
}

// The note left by startPrestigeRun, until the new run's starter city is picked.
export function readRunStart() {
    try {
        const note = JSON.parse(localStorage.getItem('hyperloop_run_start'))
        return note && typeof note.terminalName === 'string' ? note : null
    } catch { return null }
}

// The terminal's own creation date (ms since epoch), kept for good - unlike a save's own createdAt (the CURRENT
// RUN's start, reset by every prestige), this is written once, the very first time a terminal exists, and never
// again: Founders' Hall and the Progress page's Terminal Age stat both read it so neither is reset by retiring.
// `fallbackCreatedAt` seeds it the first time there's nothing saved yet - normally the save's own createdAt, so
// a game that already has a save (one from before this existed) starts its lifetime clock from that run's start
// rather than from right now.
export function getLifetimeCreatedAt(fallbackCreatedAt) {
    try {
        const v = Number(localStorage.getItem('hyperloop_lifetime_created_at'))
        if (Number.isFinite(v) && v > 0) return v
    } catch { /* storage unavailable */ }
    try { localStorage.setItem('hyperloop_lifetime_created_at', String(fallbackCreatedAt)) } catch { /* storage full */ }
    return fallbackCreatedAt
}

function bundleAuxState() {
    const state = {}
    AUX_KEYS.forEach(key => {
        const val = localStorage.getItem(key)
        if (val !== null) state[key] = val
    })
    return state
}

// What each extra value must hold once parsed. Anything else in an imported file is skipped,
// because the game reads these on startup and a wrong type crashed it on every load.
// Keys not listed here hold a list of strings (names or ids); the entries are checked too, since a list holding
// null broke the game loop (bug #178).
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const listOf = ok => v => Array.isArray(v) && v.every(ok)
const AUX_SHAPES = {
    hyperloop_hyperlink_user_pfps: v => v !== null && typeof v === 'object' && !Array.isArray(v),
    hyperloop_hyperlink_unread: v => Number.isFinite(v),
    hyperloop_hyperlink_muted: v => typeof v === 'boolean',
    hyperloop_emails_muted: v => typeof v === 'boolean',
    hyperloop_progress_collapsed: v => v !== null && typeof v === 'object' && !Array.isArray(v),
    hyperloop_achievement_counters: v => v !== null && typeof v === 'object' && !Array.isArray(v),
    hyperloop_achievement_dates: v => v !== null && typeof v === 'object' && !Array.isArray(v),
    hyperloop_shop_previewed: listOf(k => typeof k === 'string'),
    hyperloop_daily_streak: v => v !== null && typeof v === 'object' && !Array.isArray(v) && Number.isFinite(v.count) && Number.isFinite(v.best) && typeof v.last === 'string',
    // { departure: { t, left }, arrival: { t, left } }: the moment each total was last counted
    hyperloop_loop_counted: v => v !== null && typeof v === 'object' && !Array.isArray(v)
        && ['departure', 'arrival'].every(k => v[k] === undefined || (v[k] !== null && typeof v[k] === 'object' && Number.isFinite(v[k].t))),
    hyperloop_pending_rankups: v => Number.isFinite(v),
    hyperloop_rankup_offer: v => isObj(v) && listOfStrings(v.names) && typeof v.freeReroll === 'boolean',
    hyperloop_dev_portrait_bonus: v => v === 1,
    hyperloop_run_food_started: v => v === 1,
    hyperloop_livestream_clicks: v => Number.isFinite(v) && v >= 0,
    hyperloop_prestige: v => v !== null && typeof v === 'object' && !Array.isArray(v) && Number.isFinite(v.points) && Array.isArray(v.owned),
    hyperloop_pending_daily: v => v !== null && typeof v === 'object' && Number.isFinite(v.cashBonus) && Number.isFinite(v.repBonus),
    hyperloop_press_meeting: v => isObj(v) && Array.isArray(v.questions) && v.questions.length === 5 && Array.isArray(v.answers)
        && v.questions.every(q => isObj(q) && typeof q.text === 'string' && typeof q.city === 'string'),
    hyperloop_pending_offline: v => v !== null && typeof v === 'object' && Number.isFinite(v.offlineSeconds) && Number.isFinite(v.offlineIncome),
    hyperloop_hyperlink_feed: listOf(p => isObj(p) && typeof p.id === 'string' && typeof p.text === 'string' && Number.isFinite(p.timestamp)),
    hyperloop_hyperlink_used_month_posts: listOf(e => isObj(e) && typeof e.id === 'string' && Number.isFinite(e.year)),
    hyperloop_hyperlink_used_daily_posts: listOf(e => isObj(e) && typeof e.id === 'string' && typeof e.day === 'string'),
    hyperloop_hyperlink_used_event_posts: listOf(e => isObj(e) && typeof e.id === 'string' && typeof e.key === 'string'),
    hyperloop_prestige_history: listOf(isObj),
    // { owned: ['workSound:soft', ...], equipped: { workSound: 'soft', ... } }
    hyperloop_timetable: listOf(e => isObj(e) && typeof e.name === 'string' && Number.isFinite(e.minuteOfDay) && Number.isFinite(e.gate)),
    hyperloop_first_loop_prompt: v => v === 1,
    hyperloop_timetable_autofilled: v => v === 1,
    hyperloop_cosmetics: v => isObj(v) && listOfStrings(v.owned) && isObj(v.equipped) && Object.values(v.equipped).every(x => typeof x === 'string'),
    hyperloop_emails: listOf(e => isObj(e) && typeof e.id === 'string' && typeof e.type === 'string' && typeof e.state === 'string' && Number.isFinite(e.target) && Number.isFinite(e.createdAt) && isObj(e.sender) && typeof e.sender.name === 'string' && typeof e.body === 'string'),
    hyperloop_email_cast: v => isObj(v) && Object.values(v).every(c => isObj(c) && typeof c.name === 'string' && c.name.length <= 60),
    hyperloop_email_used: v => Array.isArray(v) && v.length <= 400 && v.every(k => typeof k === 'string'),
    hyperloop_email_meta: v => isObj(v),
    hyperloop_global_events_seen: v => Number.isFinite(v) && v > 0,
    hyperloop_global_events_badge_seen: v => Array.isArray(v) && v.every(k => typeof k === 'string'),
    // { since: ms, counted: ['city@start', ...] } - App.jsx globalEventsExperienceTick
    hyperloop_global_events_experienced: v => isObj(v) && Number.isFinite(v.since) && Array.isArray(v.counted) && v.counted.every(k => typeof k === 'string'),
    hyperloop_lifetime_event_income_gained: v => Number.isFinite(v) && v >= 0,
    hyperloop_lifetime_event_income_lost: v => Number.isFinite(v) && v >= 0,
    hyperloop_cities_intro_seen: v => typeof v === 'boolean',
    hyperloop_development_intro_seen: v => typeof v === 'boolean',
    hyperloop_progress_intro_seen: v => typeof v === 'boolean',
    hyperloop_prestige_intro_seen: v => typeof v === 'boolean',
    hyperloop_board_intro_seen: v => typeof v === 'boolean',
    // [number, ...] - the terminal's shared departure-number pool (loopCodes.js); which city's departure
    // currently holds which pool number lives on the timetable entries themselves (hyperloop_timetable)
    hyperloop_loop_dep_numbers: listOf(Number.isFinite),
    // { cityName: number, ... } - this run's arrival-number assignments (loopCodes.js)
    hyperloop_loop_arr_numbers: v => isObj(v) && Object.values(v).every(Number.isFinite),
    // Lifetime cash/Reputation earned (ProgressionManager's LIFETIME_CASH_KEY/LIFETIME_REP_KEY): a plain number each.
    // Without these two lines they fell through to the list-of-names check below, failed it, and were dropped - after
    // the import had already cleared them - so every import reset the Progress page's lifetime totals to 0.
    hyperloop_lifetime_cash_earned: v => Number.isFinite(v) && v >= 0,
    hyperloop_lifetime_reputation_earned: v => Number.isFinite(v) && v >= 0,
    // The terminal's own creation date (ms since epoch) and Experimental Technology's lifetime claim count - see
    // getLifetimeCreatedAt below and ProgressionManager's LIFETIME_EXPTECH_CLAIMS_KEY.
    hyperloop_lifetime_created_at: v => Number.isFinite(v) && v > 0,
    hyperloop_lifetime_exptech_claims: v => Number.isFinite(v) && v >= 0,
    // { cityName: number, ... } each - ProgressionManager's LIFETIME_CITY_CLAIMS_KEY/LIFETIME_CITY_SKIPS_KEY
    hyperloop_lifetime_city_claims: v => isObj(v) && Object.values(v).every(Number.isFinite),
    hyperloop_lifetime_city_skips: v => isObj(v) && Object.values(v).every(Number.isFinite),
    // { Food: 5, Cities: 15, 'continent:Oceania': 1, ... }: the highest development, city and continent milestone already
    // paid this run (App.jsx checkDevelopmentMilestones). Without this line it fell through to the list-of-names check,
    // failed it and was dropped, so an import paid every milestone the save had reached a second time.
    hyperloop_dev_milestones: v => isObj(v) && Object.values(v).every(n => Number.isFinite(n) && n >= 0),
    hyperloop_birthday_paid: v => Number.isInteger(v) && v > 2000 && v < 3000,
    // { cities: { name: { seen, connected } }, devs: { name: { seen, built } } } - utils/journal.js
    hyperloop_journal: v => isObj(v) && [v.cities || {}, v.devs || {}].every(book => isObj(book) && Object.values(book).every(e => isObj(e) && Object.values(e).every(Number.isFinite))),
    // These four fell through to the list-of-names check too, failed it and were dropped from every import: the press
    // corps (a list of reporters) was made afresh with new names and faces, the Journalist's cameo face was picked again,
    // the Hyper-Link profile pictures started their rotation over, and "Your first unlock!" could show a second time.
    hyperloop_first_unlock_nudge: v => v === 1,
    hyperloop_press_corps: listOf(m => isObj(m) && typeof m.name === 'string' && typeof m.gender === 'string'),
    hyperloop_press_cameo_look: v => Number.isInteger(v) && v >= 0,
    // { "male_12": <ms>, ... } - utils/storedList.js readPfpShown
    hyperloop_hyperlink_pfp_shown: v => isObj(v) && Object.values(v).every(Number.isFinite),
}
const listOfStrings = listOf(x => typeof x === 'string')
// These two hold a plain date string ("Tue Sep 29 2026"), not JSON.
const AUX_DATE_KEYS = ['hyperloop_last_login', 'hyperloop_last_farewell_date']

function auxValueOk(key, value) {
    if (typeof value !== 'string') return false
    if (AUX_DATE_KEYS.includes(key)) return !Number.isNaN(Date.parse(value))
    let parsed
    try { parsed = JSON.parse(value) } catch { return false }
    return (AUX_SHAPES[key] ?? listOfStrings)(parsed)
}

function restoreAuxState(state) {
    if (!state || typeof state !== 'object') return
    AUX_KEYS.forEach(key => {
        if (state[key] === undefined || !auxValueOk(key, state[key])) return
        // One extra failing (storage full, say) must not undo an import that has already been written
        try { localStorage.setItem(key, state[key]) } catch { /* skip this extra */ }
    })
}

// Simple checksum — hash key fields into a reproducible string
function computeChecksum(save) {
    const str = [
        save.version,
        save.createdAt,
        save.totalCashEarned,
        save.rank,
        save.balance,
        save.purchasedCities?.length ?? 0,
        save.purchasedDevelopments?.length ?? 0,
        save.purchasedUpgrades?.length ?? 0,
    ].join('|')
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i)
        hash = (hash << 5) - hash + char
        hash |= 0
    }
    return Math.abs(hash).toString(36)
}

const SAVE_NAME_LISTS = ['purchasedCities', 'unlockedCities', 'purchasedDevelopments', 'purchasedUpgrades', 'unlockedDevelopments', 'unlockedUpgrades']
const SAVE_BUILD_LISTS = ['citiesUnderConstruction', 'developmentsUnderConstruction']
const SAVE_NUMBERS = ['balance', 'reputation', 'rank', 'totalCashEarned']

function validateSave(save) {
    if (!save || typeof save !== 'object') return false
    if (!save.version || !save.purchasedCities) return false
    // Every value must have the right type, or the game can crash when it loads.
    if (SAVE_NUMBERS.some(key => !Number.isFinite(save[key]))) return false
    if (SAVE_NAME_LISTS.some(key => save[key] !== undefined && !(Array.isArray(save[key]) && save[key].every(n => typeof n === 'string')))) return false
    if (SAVE_BUILD_LISTS.some(key => save[key] !== undefined && !(Array.isArray(save[key]) && save[key].every(item => item && typeof item.name === 'string' && Number.isFinite(item.finishTime))))) return false
    // Values the game shows or calculates with straight away: a name that isn't text crashed every load, and a creation
    // date that isn't a number wiped the balance through the Founders' Hall bonus (bug #178)
    if (save.terminalName !== undefined && typeof save.terminalName !== 'string') return false
    if (save.createdAt !== undefined && !(Number.isFinite(save.createdAt) && save.createdAt > 0)) return false
    if (save.farewellsGiven !== undefined && !(Number.isFinite(save.farewellsGiven) && save.farewellsGiven >= 0)) return false
    if (save.greetingsGiven !== undefined && !(Number.isFinite(save.greetingsGiven) && save.greetingsGiven >= 0)) return false
    if (save.bonusXp !== undefined && !(Number.isFinite(save.bonusXp) && save.bonusXp >= 0)) return false
    if (save.developmentUpgradeLevels !== undefined && (save.developmentUpgradeLevels === null || typeof save.developmentUpgradeLevels !== 'object' || Array.isArray(save.developmentUpgradeLevels))) return false
    if (save.cityLineLevels !== undefined && (save.cityLineLevels === null || typeof save.cityLineLevels !== 'object' || Array.isArray(save.cityLineLevels))) return false
    // No upper limit on balance or reputation: the game has none, so a long-running save must import (bug #114).
    // Custom development names must be text. Which developments they belong to isn't checked here: a development renamed
    // in an update has its old name in the save (mapped on load), and names for anything not built are dropped on load.
    if (save.developmentNames !== undefined) {
        const names = save.developmentNames
        if (names === null || typeof names !== 'object' || Array.isArray(names)) return false
        if (Object.values(names).some(value => typeof value !== 'string')) return false
    }
    // Connected/built dates are ISO date strings, same shape check as developmentNames above.
    if (save.cityConnectedDates !== undefined) {
        const dates = save.cityConnectedDates
        if (dates === null || typeof dates !== 'object' || Array.isArray(dates)) return false
        if (Object.values(dates).some(value => typeof value !== 'string')) return false
    }
    if (save.developmentBuiltDates !== undefined) {
        const dates = save.developmentBuiltDates
        if (dates === null || typeof dates !== 'object' || Array.isArray(dates)) return false
        if (Object.values(dates).some(value => typeof value !== 'string')) return false
    }
    // Every development upgrade level, and every city line-upgrade level, must be a whole number from 0 to 10
    // (bug #82; raised from a max of 3 when levels 4-10 were added)
    if (save.developmentUpgradeLevels && Object.values(save.developmentUpgradeLevels).some(v => !Number.isInteger(v) || v < 0 || v > 10)) return false
    if (save.cityLineLevels && Object.values(save.cityLineLevels).some(v => !Number.isInteger(v) || v < 0 || v > 10)) return false
    if (save.balance < 0) return false
    if (save.reputation < 0) return false
    if (save.rank < 1 || save.rank > MAX_RANK) return false
    // Every game starts with STARTING_BALANCE and £0 earned, and a Sign-On Bonus adds its amount on top of that
    // straight into the balance (not as earned cash), so the balance can be up to that much above the total earned
    // (bug #56). The bonus is allowed for everyone: a save doesn't say whether the player owns it.
    // The lump sums handed over (the daily bonus, Progress rewards, cash events: bonusCashEarned) also go straight into the
    // balance without counting as earned, so they are allowed for too: a save that had collected more of them than it had
    // spent was refused. (Refunds can't push it over: each gives back part of something already paid for.)
    // The two totals round differently, so allow a pound of slack
    const bonusCash = Number.isFinite(save.bonusCashEarned) && save.bonusCashEarned > 0 ? save.bonusCashEarned : 0
    if (save.balance > save.totalCashEarned + bonusCash + STARTING_BALANCE + PRESTIGE_VALUES.signOnBonus + 1) return false
    if (save.purchasedCities.length > allCities.length) return false
    if (save.purchasedDevelopments.length > allDevelopments.length + secretDevelopments.length) return false
    if (save.purchasedUpgrades.length > allUpgrades.length) return false

    // There is deliberately no limit on how fast a save may have earned (bug #140): the late game, with Prestige
    // upgrades, can honestly average more than any fixed ceiling, and a hand-edited save
    // harms nobody else (bug #114).

    return true
}

// A save already in storage that cannot be read. loadGame throws this instead of starting a new game, because the
// first autosave of that new game would write over the only copy of the old one (R2-L1). The error screen
// (components/ErrorBoundary.jsx) then offers "Download my save" and a reset.
export class SaveLoadError extends Error {
    constructor(message) {
        super(message)
        this.name = 'SaveLoadError'
    }
}

// Where a copy of an unreadable save is kept, untouched by anything the game does afterwards.
const SAVE_BACKUP_KEY = 'hyperloop_save_backup'

// The part of validateSave that decides whether the game can load a save at all: every value the loader reads must
// have the right type. A value that is missing is fine (older saves lack some, and the loader has a default for each).
// The plausibility checks in validateSave (balance against total earned, rank limits and so on) are left out on
// purpose: they are there to catch hand-edited imports, and a real save must never be refused because of one.
function hasLoadableShape(save) {
    if (!save || typeof save !== 'object' || Array.isArray(save)) return false
    const isMap = value => value === undefined || (value !== null && typeof value === 'object' && !Array.isArray(value))
    if (SAVE_NUMBERS.some(key => save[key] != null && !Number.isFinite(save[key]))) return false
    if (SAVE_NAME_LISTS.some(key => save[key] != null && !(Array.isArray(save[key]) && save[key].every(n => typeof n === 'string')))) return false
    if (SAVE_BUILD_LISTS.some(key => save[key] != null && !(Array.isArray(save[key]) && save[key].every(item => item && typeof item.name === 'string' && Number.isFinite(item.finishTime))))) return false
    if (save.terminalName != null && typeof save.terminalName !== 'string') return false
    if (!isMap(save.developmentUpgradeLevels) || !isMap(save.cityLineLevels)) return false
    return true
}

export function saveGame(progressionManager, rankManager, terminalName, farewellsGiven) {
    const save = buildSave(progressionManager, rankManager, terminalName, farewellsGiven)
    if (!save) return
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
    // The new run exists now, so the start-up note from a prestige has done its job
    localStorage.removeItem('hyperloop_run_start')
}

// The save as it stands right now, without writing it anywhere: what saveGame stores, and what Export hands over
// when the browser is refusing to store it. Null before the home city exists.
export function buildSave(progressionManager, rankManager, terminalName, farewellsGiven) {
    // Nothing is saved until the home city exists. A save written during the naming screen
    // or the tutorial build made a reload skip onboarding, or let the player pick a second
    // free starter city (bug #87).
    if (progressionManager.purchasedCities.length === 0) return null
    const existing = getSaveRaw()
    // A creation date that isn't a number is replaced rather than written back (bug #178)
    const createdAt = Number.isFinite(existing?.createdAt) && existing.createdAt > 0 ? Math.min(existing.createdAt, Date.now()) : Date.now()

    const save = {
        version: 1,
        createdAt,
        timestamp: Date.now(),
        terminalName,
        farewellsGiven: farewellsGiven ?? 0,
        greetingsGiven: progressionManager.greetingsGiven ?? 0,
        balance: progressionManager.balance,
        reputation: progressionManager.reputation,
        totalCashEarned: progressionManager.totalCashEarned,
        // Lump sums handed over this run (Progress rewards, cash events, the daily bonus): not XP, but they count for emails
        bonusCashEarned: progressionManager.bonusCashEarned ?? 0,
        // The Progress page's "Reputation earned" for this run (the lifetime total has its own key)
        reputationEarnedThisRun: progressionManager.reputationEarnedThisRun ?? 0,
        // Government Grants' XP head start, kept apart from the cash earned (see RankManager.bonusXp)
        bonusXp: rankManager.bonusXp,
        rank: rankManager.rank,
        purchasedCities: progressionManager.purchasedCities.map(c => c.name),
        unlockedCities: progressionManager.unlockedCities.map(c => c.name),
        purchasedDevelopments: progressionManager.purchasedDevelopments.map(d => d.name),
        purchasedUpgrades: progressionManager.purchasedUpgrades.map(u => u.name),
        unlockedDevelopments: progressionManager.unlockedDevelopments.map(d => d.name),
        unlockedUpgrades: progressionManager.unlockedUpgrades.map(u => u.name),
        developmentUpgradeLevels: progressionManager.developmentUpgradeLevels,
        cityLineLevels: progressionManager.cityLineLevels,
        developmentNames: progressionManager.developmentNames,
        cityConnectedDates: progressionManager.cityConnectedDates,
        developmentBuiltDates: progressionManager.developmentBuiltDates,
        citiesUnderConstruction: progressionManager.citiesUnderConstruction.map(c => ({
            name: c.name,
            finishTime: c.finishTime
        })),
        developmentsUnderConstruction: progressionManager.developmentsUnderConstruction.map(d => ({
            name: d.name,
            finishTime: d.finishTime
        })),
    }

    save.checksum = computeChecksum(save)
    return save
}

const plainObject = value => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {})

export function loadGame(progressionManager, rankManager) {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null

    try {
        const save = JSON.parse(raw)
        if (!hasLoadableShape(save)) throw new SaveLoadError('The saved game has values the game cannot read')

        // Bring old names up to date before looking anything up.
        ;['purchasedCities', 'unlockedCities', 'purchasedDevelopments', 'purchasedUpgrades', 'unlockedDevelopments', 'unlockedUpgrades']
            .forEach(key => { save[key] = (save[key] || []).map(currentName) })
        ;['citiesUnderConstruction', 'developmentsUnderConstruction']
            .forEach(key => { save[key] = (save[key] || []).map(item => ({ ...item, name: currentName(item.name) })) })
        if (save.developmentUpgradeLevels) {
            save.developmentUpgradeLevels = Object.fromEntries(
                Object.entries(save.developmentUpgradeLevels).map(([name, level]) => [currentName(name), level])
            )
        }
        if (save.cityLineLevels) {
            save.cityLineLevels = Object.fromEntries(
                Object.entries(save.cityLineLevels).map(([name, level]) => [currentName(name), level])
            )
        }
        if (save.developmentNames && typeof save.developmentNames === 'object' && !Array.isArray(save.developmentNames)) {
            save.developmentNames = Object.fromEntries(
                Object.entries(save.developmentNames).map(([name, custom]) => [currentName(name), custom])
            )
        }
        if (save.cityConnectedDates && typeof save.cityConnectedDates === 'object' && !Array.isArray(save.cityConnectedDates)) {
            save.cityConnectedDates = Object.fromEntries(
                Object.entries(save.cityConnectedDates).map(([name, date]) => [currentName(name), date])
            )
        }
        if (save.developmentBuiltDates && typeof save.developmentBuiltDates === 'object' && !Array.isArray(save.developmentBuiltDates)) {
            save.developmentBuiltDates = Object.fromEntries(
                Object.entries(save.developmentBuiltDates).map(([name, date]) => [currentName(name), date])
            )
        }
        // The names kept beside the save too (see renameSideData): a renamed item's claimed Progress card stays claimed,
        // a renamed city keeps its timetable slot, and so on
        renameSideData()

        // Never below zero: the game itself can't go there, but an edited or imported file can, and a negative Reputation
        // turned its income bonus into a cut (every 2 below zero took 1% off all income)
        progressionManager.balance = Math.max(0, save.balance ?? STARTING_BALANCE)
        progressionManager.reputation = Math.max(0, save.reputation ?? 50)
        let totalCashEarned = Math.max(0, save.totalCashEarned ?? 0)
        let bonusXp = Number.isFinite(save.bonusXp) && save.bonusXp > 0 ? Math.floor(save.bonusXp) : 0
        // A run that took Government Grants before bonusXp existed has the grant's XP folded into its cash earned. Moved
        // back out, once: a save with no bonusXp field, from a run with granted cities, whose total covers the grant.
        if (save.bonusXp === undefined && hasGrantedCities()) {
            const grantXp = rankManager.getCumulativeXP(GRANT_RANK - 1)
            if (totalCashEarned >= grantXp) { totalCashEarned -= grantXp; bonusXp = grantXp }
        }
        progressionManager.totalCashEarned = totalCashEarned
        progressionManager.bonusCashEarned = Number.isFinite(save.bonusCashEarned) && save.bonusCashEarned > 0 ? save.bonusCashEarned : 0
        // A save from before this was kept starts counting from now
        progressionManager.reputationEarnedThisRun = Number.isFinite(save.reputationEarnedThisRun) && save.reputationEarnedThisRun > 0 ? save.reputationEarnedThisRun : 0
        // Kept to the game's own range: a rank of 0 or above the top rank (only possible in an edited save) is put back
        // inside it, so the XP bar and rank checks have a real rank to work from
        rankManager.rank = Math.min(MAX_RANK, Math.max(1, Math.floor(save.rank ?? 1)))
        rankManager.bonusXp = bonusXp
        rankManager.convertCashToXP(totalCashEarned)

        save.purchasedCities.forEach(name => {
            const city = allCities.find(c => c.name === name)
            if (city && !progressionManager.purchasedCities.includes(city)) {
                progressionManager.purchasedCities.push(city)
            }
        })

        save.unlockedCities.forEach(name => {
            const city = allCities.find(c => c.name === name)
            if (city && !progressionManager.unlockedCities.includes(city)) {
                progressionManager.unlockedCities.push(city)
            }
        })

        // Secret developments too (SecretDevelopments.js): no city unlocks them, so they aren't in allDevelopments
        const everyDevelopment = [...allDevelopments, ...secretDevelopments]
        save.purchasedDevelopments.forEach(name => {
            const dev = everyDevelopment.find(d => d.name === name)
            if (dev && !progressionManager.purchasedDevelopments.includes(dev)) {
                progressionManager.purchasedDevelopments.push(dev)
            }
        })

        save.purchasedUpgrades.forEach(name => {
            const upgrade = allUpgrades.find(u => u.name === name)
            if (upgrade && !progressionManager.purchasedUpgrades.includes(upgrade)) {
                progressionManager.purchasedUpgrades.push(upgrade)
            }
        })

        save.unlockedDevelopments.forEach(name => {
            const dev = everyDevelopment.find(d => d.name === name)
            if (dev && !progressionManager.unlockedDevelopments.includes(dev)) {
                progressionManager.unlockedDevelopments.push(dev)
            }
        })

        save.unlockedUpgrades.forEach(name => {
            const upgrade = allUpgrades.find(u => u.name === name)
            if (upgrade && !progressionManager.unlockedUpgrades.includes(upgrade)) {
                progressionManager.unlockedUpgrades.push(upgrade)
            }
        })

        ;(save.citiesUnderConstruction || []).forEach(({ name, finishTime }) => {
            const city = allCities.find(c => c.name === name)
            if (city && !progressionManager.purchasedCities.includes(city)) {
                city.finishTime = finishTime
                city.underConstruction = true
                progressionManager.citiesUnderConstruction.push(city)
            }
        })

        const allItems = [...everyDevelopment, ...allUpgrades]
        ;(save.developmentsUnderConstruction || []).forEach(({ name, finishTime }) => {
            const dev = allItems.find(d => d.name === name)
            if (dev && !progressionManager.purchasedDevelopments.includes(dev) && !progressionManager.purchasedUpgrades.includes(dev)) {
                dev.finishTime = finishTime
                dev.underConstruction = true
                progressionManager.developmentsUnderConstruction.push(dev)
            }
        })

        // Only levels the game can use (whole numbers 0-10) and dates that are text, kept in plain objects. Imports are
        // checked for these already (validateSave), but the game's own stored save wasn't: a level stored as text or
        // null went into the income sums, and dates stored as a list or text were never saved again (a list) or
        // stopped a city connecting (text, which can't take a new entry)
        const levels = map => Object.fromEntries(Object.entries(plainObject(map)).filter(([, v]) => Number.isInteger(v) && v >= 0 && v <= 10))
        const dates = map => Object.fromEntries(Object.entries(plainObject(map)).filter(([, v]) => typeof v === 'string'))
        progressionManager.developmentUpgradeLevels = levels(save.developmentUpgradeLevels)
        progressionManager.cityLineLevels = levels(save.cityLineLevels)
        // The home city's line can't be upgraded (the Cities page and the globe never offer it), so a level on it can only
        // be the free one older versions of Colour Theory handed out - dropped, so its card stops showing LVL 1
        const homeCity = progressionManager.purchasedCities[0]
        if (homeCity) delete progressionManager.cityLineLevels[homeCity.name]
        progressionManager.cityConnectedDates = dates(save.cityConnectedDates)
        progressionManager.developmentBuiltDates = dates(save.developmentBuiltDates)
        progressionManager.greetingsGiven = Number.isFinite(save.greetingsGiven) && save.greetingsGiven >= 0 ? Math.floor(save.greetingsGiven) : 0

        // Custom names only count for developments that are built, and are cleaned the same way as when typed
        const customNames = {}
        Object.entries(save.developmentNames || {}).forEach(([name, custom]) => {
            const clean = sanitizeDevelopmentName(custom)
            if (clean && clean !== name && progressionManager.purchasedDevelopments.some(d => d.name === name)) customNames[name] = clean
        })
        progressionManager.developmentNames = customNames

        // Unlock any reward of a connected city that isn't built, unlocked or being built —
        // e.g. when a city's reward has changed since the player connected it (bug #86).
        const owned = new Set([
            ...progressionManager.purchasedDevelopments,
            ...progressionManager.purchasedUpgrades,
            ...progressionManager.developmentsUnderConstruction,
        ])
        progressionManager.purchasedCities.forEach(city => {
            city.rewards.forEach(reward => { if (!owned.has(reward)) progressionManager.unlockReward(reward) })
        })

        // The same checks as an import, for a save already in storage (bug #178); a creation date in the future
        // (the clock was ahead) is brought back to now
        const createdAt = Number.isFinite(save.createdAt) && save.createdAt > 0 ? Math.min(save.createdAt, Date.now()) : Date.now()
        return {
            // Tidied as a typed name is (an imported or hand-edited file can hold anything), cut to the input's 32
            terminalName: cutText(tidyLine(save.terminalName), 32) || 'Hyperloop Central',
            createdAt,
            farewellsGiven: Number.isFinite(save.farewellsGiven) && save.farewellsGiven >= 0 ? save.farewellsGiven : 0,
            lastSaved: save.timestamp ?? null,
        }

    } catch (e) {
        console.error('Failed to load save:', e)
        // Keep a copy, then stop: carrying on as a new game would let the first autosave replace this one
        try { if (localStorage.getItem(SAVE_BACKUP_KEY) === null) localStorage.setItem(SAVE_BACKUP_KEY, raw) } catch { /* storage full: the save itself is still there */ }
        throw e instanceof SaveLoadError ? e : new SaveLoadError(e?.message || 'The saved game could not be read')
    }
}

export function hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null
}

export function deleteSave() {
    localStorage.removeItem(SAVE_KEY)
}

// liveSave (from buildSave) is used instead of the stored save when given, so an export still has everything up to
// this moment even while the browser is refusing to store saves
export function exportSave(liveSave = null) {
    const raw = liveSave ? JSON.stringify(liveSave) : localStorage.getItem(SAVE_KEY)
    if (!raw) return
    // A save that is not valid JSON is handed over exactly as stored, so a damaged one can still be rescued
    let text = raw
    try {
        const save = JSON.parse(raw)
        if (save && typeof save === 'object' && !Array.isArray(save)) text = JSON.stringify({ ...save, _aux: bundleAuxState(), _settings: bundleSettings() })
    } catch { /* keep the raw text */ }
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hyperloop-save-${new Date().toISOString().slice(0, 10)}.json`
    // In the page for the click, and the link kept alive a moment after it: some browsers cancel a download
    // whose link isn't attached or is revoked straight away
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function importSave(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = (e) => {
            try {
                const bundle = JSON.parse(e.target.result)

                // Extract and strip aux state before validation
                const auxState = bundle._aux || null
                const settingsState = bundle._settings || null
                const data = { ...bundle }
                delete data._aux
                delete data._settings

                // Validate structure
                if (!validateSave(data)) throw new Error('Invalid save file')

                // Verify checksum if present
                if (data.checksum) {
                    const storedChecksum = data.checksum
                    const { checksum: _, ...saveWithoutChecksum } = data
                    const computed = computeChecksum(saveWithoutChecksum)
                    if (computed !== storedChecksum) {
                        console.warn('Save checksum mismatch — save may have been modified')
                    }
                }

                localStorage.setItem(SAVE_KEY, JSON.stringify(data))

                // The previous game's departures, event and so on don't carry over (bug #92).
                clearDayState()
                // The file's extras replace the current ones rather than merging with them (bug #67).
                // A file from before extras were exported leaves the current ones alone.
                if (auxState) {
                    removeKeys(AUX_KEYS)
                    restoreAuxState(auxState)
                } else {
                    // The departure timetable always belongs to the game it was made for: the current one's would
                    // leave the imported game's cities off it, earning nothing. Without it, the imported cities are
                    // all put on a fresh timetable when the game starts.
                    removeKeys(['hyperloop_timetable', 'hyperloop_timetable_autofilled', 'hyperloop_first_loop_prompt'])
                }
                restoreSettings(settingsState)
                // Which "You've unlocked ...!" popups have been shown belongs to the game played here before. Left in
                // place, a Rank 60 save imported over a Rank 10 game announced Delays, Emails, the Shop and the rest
                // all over again; without it the imported game counts everything it has reached as announced
                // (utils/featureUnlocks.js)
                removeKeys(['hyperloop_features_announced'])

                resolve()
            } catch {
                reject(new Error('Invalid save file'))
            }
        }
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsText(file)
    })
}

function getSaveRaw() {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    try { return JSON.parse(raw) } catch { return null }
}