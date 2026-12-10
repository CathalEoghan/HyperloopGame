import { useEffect } from 'react'

// The game's own popups make everything behind them inert (popupIsCoveringApp in App.jsx), so Tab stays inside them.
// A popup opened from a page (a city's or a development's card, the Settings guides, the retire dialog...) sits inside
// that page and can't do the same, and Tab from its last button carried on to the cards and buttons behind it, where
// Enter would act on them. Focus that lands behind the top page popup is brought back into it instead: to its first
// button, or its last one for Shift+Tab, so Tab goes round and round the popup as it does in the game's own.
const PAGE_POPUPS = '.behind-popups .modal-overlay, .behind-popups .prestige-modal-overlay'
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'

// The page popup on top: the highest z-index, and of two at the same height the later one
function topPagePopup() {
    let top = null, topZ = -Infinity
    document.querySelectorAll(PAGE_POPUPS).forEach(el => {
        if (!shown(el) || el.closest('[inert]')) return
        const z = Number(getComputedStyle(el).zIndex) || 0
        if (z >= topZ) { top = el; topZ = z }
    })
    return top
}

export function useKeepFocusInPagePopups() {
    useEffect(() => {
        let backwards = false
        const onKeyDown = (e) => { if (e.key === 'Tab') backwards = e.shiftKey }
        const onFocusIn = (e) => {
            const popup = topPagePopup()
            if (!popup || popup.contains(e.target)) return
            const inside = [...popup.querySelectorAll(FOCUSABLE)].filter(el => !el.disabled && shown(el))
            const target = backwards ? inside[inside.length - 1] : inside[0]
            if (target) target.focus()
        }
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('focusin', onFocusIn)
        return () => {
            document.removeEventListener('keydown', onKeyDown, true)
            document.removeEventListener('focusin', onFocusIn)
        }
    }, [])
}
