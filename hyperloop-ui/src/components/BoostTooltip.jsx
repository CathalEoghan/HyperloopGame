import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// The income boost breakdown. Drawn on the page itself (not inside the popup) and placed from the badge's position, so
// a long list - 18 lines late in a run - always fits: above the badge if there is room, otherwise below, otherwise
// beside it, and scrollable only if it is taller than the whole window.
// text: plain sentences instead of a breakdown, so they wrap (at most 260px wide) and none is bold (an upgrade's effect).
// liftTo: how many px higher than its resting place the anchor ends up (a card that lifts on hover), so the tooltip goes where
// the anchor is about to be rather than where it is as the mouse arrives, and never has to move afterwards.
const EDGE = 8

function BoostTooltip({ anchor, lines, text = false, liftTo = 0 }) {
    const ref = useRef(null)
    const [pos, setPos] = useState(null)
    // A card lifts on hover (a transition), so where it is when the mouse arrives is not where it ends up: measure again
    // when its transition finishes, instead of leaving the tooltip where it first went until something else redraws it.
    const [settled, setSettled] = useState(0)
    useEffect(() => {
        if (!anchor) return
        const remeasure = () => setSettled(n => n + 1)
        anchor.addEventListener('transitionend', remeasure)
        return () => anchor.removeEventListener('transitionend', remeasure)
    }, [anchor])

    useLayoutEffect(() => {
        const el = ref.current
        if (!el || !anchor) return
        let r = anchor.getBoundingClientRect()
        const t = getComputedStyle(anchor).transform
        const m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : null
        let dy = 0
        if (liftTo) {
            dy = -liftTo - (m ? m.m42 : 0)   // how much further it still has to move
        } else if (m && m.m11 > 0 && m.m22 > 0) {
            // Anything else that grows or pulses under the mouse (the Hyper-Link and trophy buttons scale up on hover, and
            // pulse while there's something new): placed against its usual size, not its size at that moment, or the
            // tooltip went once where the mouse arrived and then crept up when the hover's growth finished
            const cx = (r.left + r.right) / 2 - m.m41, cy = (r.top + r.bottom) / 2 - m.m42
            const w0 = r.width / m.m11, h0 = r.height / m.m22
            r = { left: cx - w0 / 2, right: cx + w0 / 2, top: cy - h0 / 2, bottom: cy + h0 / 2, width: w0, height: h0 }
        }
        const a = { top: r.top + dy, bottom: r.bottom + dy, left: r.left, right: r.right, width: r.width, height: r.height }
        const vw = window.innerWidth, vh = window.innerHeight
        const maxH = vh - EDGE * 2
        const h = Math.min(el.scrollHeight, maxH), w = el.offsetWidth
        const clampLeft = x => Math.min(Math.max(EDGE, x), Math.max(EDGE, vw - w - EDGE))
        const clampTop = y => Math.min(Math.max(EDGE, y), Math.max(EDGE, vh - h - EDGE))
        let top, left
        if (a.top - h - 6 >= EDGE) { top = a.top - h - 6; left = clampLeft(a.left + a.width / 2 - w / 2) }            // above
        else if (a.bottom + 6 + h <= vh - EDGE) { top = a.bottom + 6; left = clampLeft(a.left + a.width / 2 - w / 2) } // below
        else if (a.right + 8 + w <= vw - EDGE) { top = clampTop(a.top + a.height / 2 - h / 2); left = a.right + 8 }    // beside, right
        else if (a.left - 8 - w >= EDGE) { top = clampTop(a.top + a.height / 2 - h / 2); left = a.left - 8 - w }       // beside, left
        else { top = clampTop(a.bottom + 6); left = clampLeft(a.left + a.width / 2 - w / 2) }                          // tiny window: best effort
        setPos({ top, left, maxH })
    }, [anchor, lines, settled, liftTo])

    // A badge from a popup that has since closed is gone from the page: show nothing for it
    if (!anchor || !anchor.isConnected || !lines || lines.length === 0) return null
    return createPortal(
        <div
            ref={ref}
            role="tooltip"
            style={{
                position: 'fixed', top: pos ? pos.top : 0, left: pos ? pos.left : 0,
                visibility: pos ? 'visible' : 'hidden',
                maxHeight: pos ? pos.maxH : undefined, overflowY: 'auto',
                background: '#222', color: 'white', borderRadius: '6px', padding: '6px 10px',
                fontFamily: 'Inter, sans-serif', fontSize: '0.75rem', whiteSpace: text ? 'normal' : 'nowrap', maxWidth: text ? '260px' : undefined, fontWeight: 'normal', textAlign: 'left',
                zIndex: 100000, pointerEvents: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}
        >
            {lines.map((line, i) => (
                <div key={i} style={{
                    ...(i === 0 && !text ? { fontWeight: 'bold', marginBottom: '2px' } : {}),
                    ...(line.startsWith('Total:') ? { fontWeight: 'bold', borderTop: '1px solid #666', marginTop: '3px', paddingTop: '3px' } : {}),
                    // A parenthesised aside - right now just the "ignoring the current filter" note on the two
                    // "all affordable" buttons - reads as a caption on the line above it, not another list item.
                    ...(line.startsWith('(') && line.endsWith(')') ? { fontStyle: 'italic', color: '#aaa', marginBottom: '2px' } : {}),
                }}>{line}</div>
            ))}
        </div>,
        document.body
    )
}

export default BoostTooltip
