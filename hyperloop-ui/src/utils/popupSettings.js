// Settings > Sound & Alerts: which pop-ups (the toasts that slide in at the top of the screen) are shown. Each is on until
// switched off. Switching one off only hides the pop-up: the achievement still unlocks (with its red count on the medal
// button), the Global Event campaign still pays its Reputation, and the email still arrives (with its sound and count).
export const POPUP_KEYS = {
    achievements: 'hyperloop_popups_achievements',     // "Achievement unlocked"
    globalEvents: 'hyperloop_popups_global_events',    // a Global Event campaign starting in one of your cities
    emails: 'hyperloop_popups_emails',                 // "New email!", and a request fulfilled, failed or settled
}

export function popupsOn(kind) {
    try { return localStorage.getItem(POPUP_KEYS[kind]) !== 'off' } catch { return true }
}

export function setPopupsOn(kind, on) {
    try { if (on) localStorage.removeItem(POPUP_KEYS[kind]); else localStorage.setItem(POPUP_KEYS[kind], 'off') } catch { /* storage unavailable */ }
}
