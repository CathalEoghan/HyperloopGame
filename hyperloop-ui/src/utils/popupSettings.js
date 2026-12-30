// Settings > Sound & Alerts: which pop-ups (the toasts that slide in at the top of the screen) are shown. Each is on until
// switched off. Switching one off only hides the pop-up: the achievement still unlocks (with its red count on the medal
// button), the Global Event campaign still pays its Reputation, and the email still arrives (with its sound and count).
export const POPUP_KEYS = {
    achievements: 'hyperloop_popups_achievements',     // "Achievement unlocked"
    globalEvents: 'hyperloop_popups_global_events',    // a Global Event campaign starting in one of your cities
    emails: 'hyperloop_popups_emails',                 // "New email!", and a request fulfilled, failed or settled
    hyperLink: 'hyperloop_popups_hyperlink',           // how your own Hyper-Link post did ("Solid", "Viral!")
    terminalEvents: 'hyperloop_popups_terminal_events', // a terminal event's popup as it starts, and what a timed one earned or cost as it ends
    // The master switch: off hides every pop-up above (terminal events' own popup included) and the rest too (Video
    // Message, the Reputation bonus banners, Prestige Points, the Birthday Gift), leaving each one's own switch as it was
    // for when it's turned back on
    all: 'hyperloop_popups_all',
}

const stored = kind => localStorage.getItem(POPUP_KEYS[kind]) !== 'off'

// Whether this kind of pop-up shows: its own switch and the master switch both on
export function popupsOn(kind) {
    try { return stored('all') && stored(kind) } catch { return true }
}

// A switch's own setting, as Settings shows it (popupsOn also asks the master switch)
export function popupSwitchOn(kind) {
    try { return stored(kind) } catch { return true }
}

export function setPopupsOn(kind, on) {
    try { if (on) localStorage.removeItem(POPUP_KEYS[kind]); else localStorage.setItem(POPUP_KEYS[kind], 'off') } catch { /* storage unavailable */ }
}
