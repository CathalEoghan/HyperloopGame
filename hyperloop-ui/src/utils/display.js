// Fullscreen for the browser build. A desktop wrapper (Steam) would replace these functions with its own window
// controls; the Settings page only talks to this file.
//
// There are two kinds of full screen in a browser: the game's own (the Fullscreen API: the Settings toggle, and F11
// where the browser lets the game have it), which Esc leaves; and the browser's own (F11 in Chrome), which only F11
// leaves and which a page can't switch off. The toggle shows On for either.

export const fullscreenSupported = () =>
    typeof document !== 'undefined' && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen

const browserFullscreenQuery = () => {
    try { return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(display-mode: fullscreen)') : null } catch { return null }
}

// The game's own fullscreen
const gameFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenElement

// The browser's own full screen (Chrome's F11) with the game's not on: the page can see it but can't leave it
export const isBrowserFullscreen = () => !gameFullscreen() && !!browserFullscreenQuery()?.matches

export const isFullscreen = () => gameFullscreen() || isBrowserFullscreen()

// Needs a click or key press to start (a browser rule), so it is never switched on automatically. The browser's own
// full screen can't be left from the page, so switching off then does nothing (Settings says to press F11).
export async function setFullscreen(on) {
    try {
        if (on && !isFullscreen()) await document.documentElement.requestFullscreen()
        else if (!on && gameFullscreen()) await document.exitFullscreen()
    } catch { /* refused (no user gesture, or blocked by the browser): the state simply stays as it was */ }
}

// Calls `listener` with the new state whenever it changes, including when the player leaves with Esc or F11, and when
// the browser's own full screen comes or goes. Returns a function that stops listening.
export function onFullscreenChange(listener) {
    const handler = () => listener(isFullscreen())
    document.addEventListener('fullscreenchange', handler)
    const query = browserFullscreenQuery()
    query?.addEventListener?.('change', handler)
    return () => {
        document.removeEventListener('fullscreenchange', handler)
        query?.removeEventListener?.('change', handler)
    }
}

// F11 switches the game's own fullscreen on and off, the same as the Settings toggle, where the browser allows it.
// Chrome doesn't: it doesn't count F11 as a key press that may start fullscreen, so the game's request would be refused,
// and blocking the browser's own F11 as well left the key doing nothing at all. So the game only takes F11 over when the
// press counts (navigator.userActivation says so); otherwise it's left to the browser, whose full screen the toggle
// still shows. Leaving the game's fullscreen needs no permission, so F11 always does that (Chrome does it itself anyway).
// F11 types nothing, so it works in text boxes too; with Ctrl, Alt or Cmd held it's left alone.
export function handleFullscreenKey(e) {
    if (e.key !== 'F11' || e.ctrlKey || e.altKey || e.metaKey || e.repeat || !fullscreenSupported()) return false
    if (isBrowserFullscreen()) return false
    if (!gameFullscreen()) {
        const activation = typeof navigator !== 'undefined' ? navigator.userActivation : undefined
        if (!activation || !activation.isActive) return false
    }
    e.preventDefault()
    setFullscreen(!gameFullscreen())
    return true
}

if (typeof window !== 'undefined') window.addEventListener('keydown', handleFullscreenKey)
