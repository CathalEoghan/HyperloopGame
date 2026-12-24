// Fullscreen for the browser build. A desktop wrapper (Steam) would replace these functions with its own window
// controls; the Settings page only talks to this file.

export const fullscreenSupported = () =>
    typeof document !== 'undefined' && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen

export const isFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenElement

// Needs a click or key press to start (a browser rule), so it is never switched on automatically.
export async function setFullscreen(on) {
    try {
        if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen()
        else if (!on && document.fullscreenElement) await document.exitFullscreen()
    } catch { /* refused (no user gesture, or blocked by the browser): the state simply stays as it was */ }
}

// Calls `listener` with the new state whenever it changes, including when the player leaves with Esc or F11.
// Returns a function that stops listening.
export function onFullscreenChange(listener) {
    const handler = () => listener(isFullscreen())
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
}

// F11 switches the game's own fullscreen on and off, the same as the Settings toggle. Left to the browser, F11 puts
// the browser window full screen instead: the page can't see that (so the toggle stayed Off) and Esc doesn't leave
// it. A key press counts as the gesture requestFullscreen needs. A browser that won't hand F11 over just does its own
// full screen as before. F11 types nothing, so it works in text boxes too; with Ctrl, Alt or Cmd held it's left alone.
export function handleFullscreenKey(e) {
    if (e.key !== 'F11' || e.ctrlKey || e.altKey || e.metaKey || e.repeat || !fullscreenSupported()) return false
    e.preventDefault()
    setFullscreen(!isFullscreen())
    return true
}

if (typeof window !== 'undefined') window.addEventListener('keydown', handleFullscreenKey)
