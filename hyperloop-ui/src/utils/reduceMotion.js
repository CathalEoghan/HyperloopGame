// The "Reduce Motion" setting. Until the player picks On or Off in Settings it follows the computer's own setting (the
// "reduce motion" / "show animations" option in Windows, macOS and phones), so someone who already has that switched on
// gets it here straight away. While it is on, the page carries the class "reduce-motion" (see index.css): looping pulses
// and glows stop, popups appear without sliding or bouncing, floating "+£" numbers fade where they are instead of rising,
// and the ticker scrolls more slowly. The bits of motion done in code check reduceMotion() themselves: the cash and
// Reputation counters jump to their new value, smooth scrolling becomes a jump, and the Terminal Board's split-flap
// animation is skipped. Short colour fades and hover feedback stay: they are gentle and show what can be clicked.
const KEY = 'reduceMotion'

// 'on', 'off', or null while it follows the computer's setting
export function savedReduceMotion() {
    try {
        const v = localStorage.getItem(KEY)
        return v === 'on' || v === 'off' ? v : null
    } catch { return null }
}

const systemQuery = () => {
    try { return window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null } catch { return null }
}

export function reduceMotion() {
    const saved = savedReduceMotion()
    if (saved) return saved === 'on'
    return !!systemQuery()?.matches
}

// Puts the class on the page (or takes it off) to match the setting
export function applyReduceMotion() {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('reduce-motion', reduceMotion())
}

export function setReduceMotion(on) {
    try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* storage unavailable */ }
    applyReduceMotion()
}

// Smooth scrolling, unless motion is reduced
export const scrollBehavior = () => (reduceMotion() ? 'auto' : 'smooth')

// Set on load, and kept in step if the computer's setting changes while the game is open (when it hasn't been chosen here)
if (typeof window !== 'undefined') {
    applyReduceMotion()
    systemQuery()?.addEventListener?.('change', applyReduceMotion)
}
