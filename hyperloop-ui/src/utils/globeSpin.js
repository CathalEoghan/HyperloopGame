// "Idle Globe Spin" (Settings > Graphics): when nobody has touched the mouse or keyboard for a while, the Home screen's
// globe turns slowly on its own, the way the Earth does (west to east), so a game left open on a second screen looks
// alive. It stops the moment the player moves, clicks, scrolls or types, never runs with Reduce Motion on, and the
// globe stays wherever it was turned to. On until switched off.
export const GLOBE_SPIN_KEY = 'globeIdleSpin'
export const GLOBE_SPIN_IDLE_MS = 30000          // how long without input before it starts
export const GLOBE_SPIN_DEG_PER_SEC = 3          // one turn every two minutes

export function globeSpinOn() {
    try { return localStorage.getItem(GLOBE_SPIN_KEY) !== 'off' } catch { return true }
}

// Sent whenever either spin setting changes, so the Home screen's Spin button and the Settings switch stay in step
export const GLOBE_SPIN_EVENT = 'hyperloop-globe-spin-changed'
const announce = () => { try { window.dispatchEvent(new Event(GLOBE_SPIN_EVENT)) } catch { /* no window (tests) */ } }

export function setGlobeSpinOn(on) {
    try { if (on) localStorage.removeItem(GLOBE_SPIN_KEY); else localStorage.setItem(GLOBE_SPIN_KEY, 'off') } catch { /* storage unavailable */ }
    announce()
}

// "Spin" (the button beside the globe's city filter, on the Home screen): the same slow turn, but while the player is
// using the game, not only once they've left it alone. It holds still while the globe is being dragged or scrolled,
// while it turns to a city or loop, and while the pointer is over a city or a loop (so nothing slides out from under
// it), then carries on this long after. Never with Reduce Motion on. Off until switched on.
export const GLOBE_LIVE_SPIN_KEY = 'globeLiveSpin'
export const GLOBE_LIVE_SPIN_RESUME_MS = 1500

export function liveSpinOn() {
    try { return localStorage.getItem(GLOBE_LIVE_SPIN_KEY) === 'on' } catch { return false }
}

export function setLiveSpinOn(on) {
    try { if (on) localStorage.setItem(GLOBE_LIVE_SPIN_KEY, 'on'); else localStorage.removeItem(GLOBE_LIVE_SPIN_KEY) } catch { /* storage unavailable */ }
    announce()
}

// The Spin button's three settings, made from the two above: 'on' (turning all the time), 'idle' (only after
// GLOBE_SPIN_IDLE_MS untouched - the Settings switch) or 'off' (never). 'idle' is how a new game starts.
export const SPIN_MODES = ['idle', 'on', 'off']   // the order a click steps through them
export function spinMode() {
    return liveSpinOn() ? 'on' : globeSpinOn() ? 'idle' : 'off'
}
export function setSpinMode(mode) {
    try {
        if (mode === 'on') localStorage.setItem(GLOBE_LIVE_SPIN_KEY, 'on')
        else localStorage.removeItem(GLOBE_LIVE_SPIN_KEY)
        if (mode === 'off') localStorage.setItem(GLOBE_SPIN_KEY, 'off')
        else if (mode === 'idle') localStorage.removeItem(GLOBE_SPIN_KEY)
    } catch { /* storage unavailable */ }
    announce()
}
export const nextSpinMode = (mode) => SPIN_MODES[(SPIN_MODES.indexOf(mode) + 1) % SPIN_MODES.length]
