// Soft edges for a scrolling list: where there's more to scroll to, that edge fades out rather than cutting a row in
// half (the bottom until the end is reached, the top once the list has been scrolled). A fade rather than a blur: a
// blur over a moving list is costly to draw with the globe running, and still leaves the cut-off row half there.
//
//   const [fadeRef, listRef] = useScrollFade()
//   <div className="my-list" ref={fadeRef}>...</div>
//
// listRef.current is the list itself, for code that scrolls it (leave it out when nothing does).
//
// The list keeps its own overflow and styles; this only marks it (data-scroll-fade, and data-fade-top / data-fade-bottom
// while there's more that way) for the mask in index.css. Data attributes rather than classes, so React re-rendering the
// list's className never wipes them. Checked on scroll, when the list or its contents change size (rows added, pictures
// loading) and when rows are added or removed.
//
// Options:
//   top / bottom   how far each fade reaches, in pixels (28 and 48 unless given)
//   noBottom(el)   true while the bottom mustn't fade (a sticky bar along it, say)
import { useCallback, useEffect, useRef } from 'react'

export function useScrollFade({ top = 28, bottom = 48, noBottom = null } = {}) {
    const cleanup = useRef(null)
    const element = useRef(null)
    const noBottomRef = useRef(noBottom)
    useEffect(() => { noBottomRef.current = noBottom })
    const fadeRef = useCallback((el) => {
        cleanup.current?.()
        cleanup.current = null
        element.current = el
        if (!el) return
        el.setAttribute('data-scroll-fade', '')
        el.style.setProperty('--scroll-fade-top', `${top}px`)
        el.style.setProperty('--scroll-fade-bottom', `${bottom}px`)
        let frame = 0
        const update = () => {
            frame = 0
            const more = el.scrollHeight - el.clientHeight
            const atTop = el.scrollTop <= 2
            const atBottom = el.scrollTop >= more - 2
            el.toggleAttribute('data-fade-top', more > 2 && !atTop)
            el.toggleAttribute('data-fade-bottom', more > 2 && !atBottom && !noBottomRef.current?.(el))
            // The scrollbar's own width (none where scrollbars float over the page), so the bar itself never fades
            el.style.setProperty('--scrollbar-width', `${Math.max(0, el.offsetWidth - el.clientWidth)}px`)
        }
        const soon = () => { if (!frame) frame = requestAnimationFrame(update) }
        update()
        el.addEventListener('scroll', soon, { passive: true })
        el.addEventListener('load', soon, true)   // a picture inside finishing loading
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(soon) : null
        ro?.observe(el)
        for (const child of el.children) ro?.observe(child)
        const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => {
            for (const child of el.children) ro?.observe(child)
            soon()
        }) : null
        mo?.observe(el, { childList: true, subtree: true })
        cleanup.current = () => {
            if (frame) cancelAnimationFrame(frame)
            el.removeEventListener('scroll', soon)
            el.removeEventListener('load', soon, true)
            ro?.disconnect()
            mo?.disconnect()
            el.removeAttribute('data-scroll-fade')
            el.removeAttribute('data-fade-top')
            el.removeAttribute('data-fade-bottom')
        }
    }, [top, bottom])
    return [fadeRef, element]
}
