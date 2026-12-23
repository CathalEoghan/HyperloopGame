// The "Text Size" setting (Settings > Accessibility): Small, Normal or Large. Nearly every font size in the game is in rem
// (relative to the page's own size), so changing the page's size scales the text everywhere at once. The page carries the
// class "text-small" or "text-large" (App.css), which also sets --ts, the same factor, for the few things sized in pixels
// that have to grow with their text (the Terminal Board's flap tiles).
const KEY = 'textSize'
export const TEXT_SIZES = ['small', 'normal', 'large']

export function textSize() {
    try { const v = localStorage.getItem(KEY); return TEXT_SIZES.includes(v) ? v : 'normal' } catch { return 'normal' }
}

export function applyTextSize() {
    if (typeof document === 'undefined') return
    const size = textSize()
    document.documentElement.classList.toggle('text-small', size === 'small')
    document.documentElement.classList.toggle('text-large', size === 'large')
}

export function setTextSize(size) {
    try { if (size === 'normal') localStorage.removeItem(KEY); else localStorage.setItem(KEY, size) } catch { /* storage unavailable */ }
    applyTextSize()
    // Some parts lay themselves out to fit (the Terminal Board's tiles): a resize tells them to measure again
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('resize'))
}

if (typeof window !== 'undefined') applyTextSize()
