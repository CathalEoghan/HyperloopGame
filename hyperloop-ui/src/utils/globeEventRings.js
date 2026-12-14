// Settings -> Global Event Rings: the green and red rings pulsing under event cities' flags on the Home globe
// (pages/HomePage.jsx). On unless switched off. Read every frame by the globe, so it's kept in memory and only goes to
// storage when changed; the 'globeEventRingsChange' event tells anything else showing it.
const KEY = 'globeEventRings'

let cached = null

export function globeEventRingsOn() {
    if (cached === null) {
        try { cached = localStorage.getItem(KEY) !== 'off' } catch { cached = true }
    }
    return cached
}

export function setGlobeEventRings(on) {
    cached = on
    try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* storage blocked: stays as set for this visit */ }
    try { window.dispatchEvent(new Event('globeEventRingsChange')) } catch { /* no window (tests) */ }
}
