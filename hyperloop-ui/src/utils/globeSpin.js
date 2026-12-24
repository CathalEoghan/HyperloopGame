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

export function setGlobeSpinOn(on) {
    try { if (on) localStorage.removeItem(GLOBE_SPIN_KEY); else localStorage.setItem(GLOBE_SPIN_KEY, 'off') } catch { /* storage unavailable */ }
}
