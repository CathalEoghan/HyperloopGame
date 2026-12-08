import { useCallback, useRef } from 'react'

// The second click of a quick double-click lands on whatever has just taken the first click's place: the confirmation
// where the button asking for it was ("Retire…", then "Yes, retire and reset"), or the next question where "Next
// question" was. That click belongs to the first one, so a button that shows up that way ignores clicks for this long.
export const DOUBLE_CLICK_MS = 400

// Whether a click now comes too soon after `since` (a Date.now() time) to be a click of its own
export const tooSoonAfter = (since) => Date.now() - since < DOUBLE_CLICK_MS

// `shown()` when the button appears (in the click that asks, or as the screen it's on opens), and `tooSoon()` first
// thing in its own click: true for the rest of a double-click that started on whatever was there before
export function useDoubleClickGuard() {
    const at = useRef(0)
    const shown = useCallback(() => { at.current = Date.now() }, [])
    const tooSoon = useCallback(() => tooSoonAfter(at.current), [])
    return { shown, tooSoon }
}
