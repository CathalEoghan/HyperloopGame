// The "Colour-Blind Friendly" setting (Settings > Accessibility). The game shows good and bad with green and red (event
// rings, boosts, BOARDING and ARRIVED, right answers, owned pieces), the pair the most common kinds of colour blindness
// can't tell apart. While it's on, the page carries the class "colour-blind" and every green that means "good" turns blue
// (App.css: the --good colours); red stays red, since red and blue are easy to tell apart for almost everyone, and orange
// is the game's accent, so it can't stand for "bad". Shop themes are left alone: they only colour decoration.
// The parts drawn in code (the globe's event rings, the map quiz pins) ask goodColour() for theirs.
const KEY = 'colourBlind'
export const COLOUR_BLIND_EVENT = 'colourBlindChange'

export function colourBlind() {
    try { return localStorage.getItem(KEY) === 'on' } catch { return false }
}

export function applyColourBlind() {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('colour-blind', colourBlind())
}

export function setColourBlind(on) {
    try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY) } catch { /* storage unavailable */ }
    applyColourBlind()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(COLOUR_BLIND_EVENT))
}

// "Good" as a number for three.js (bright, for the globe's event rings and the quiz's right-answer pin): green, or blue
export const goodColour = () => (colourBlind() ? 0x4da3ff : 0x5fd35a)
// The quiz's ring around a close guess: a paler version of the same
export const goodColourPale = () => (colourBlind() ? 0xa8d1ff : 0x7dffa8)

if (typeof window !== 'undefined') applyColourBlind()
