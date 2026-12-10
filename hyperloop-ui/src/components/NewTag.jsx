import { useEffect, useRef, useState } from 'react'
import { markUnlockSeen } from '../utils/newUnlocks.js'

// The NEW tag on a city or development card the player hasn't looked at yet (utils/newUnlocks.js). It fades away, and the
// card counts as seen, once the card is hovered, focused or tapped, or, on a touch screen with no hover, once the card has
// been well in view for a few seconds. Goes inside the card's .cg-photo.
const SEEN_AFTER_IN_VIEW_MS = 4000
const FADE_MS = 450

export default function NewTag({ seenKey }) {
    const ref = useRef(null)
    const [leaving, setLeaving] = useState(false)

    useEffect(() => {
        const card = ref.current?.closest('.cg-card')
        if (!card) return undefined
        const leave = () => setLeaving(true)
        card.addEventListener('pointerenter', leave)
        card.addEventListener('focus', leave)
        card.addEventListener('click', leave)
        let observer = null
        let timer = null
        const noHover = typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches
        if (noHover && typeof IntersectionObserver === 'function') {
            observer = new IntersectionObserver(([entry]) => {
                clearTimeout(timer)
                if (entry.isIntersecting) timer = setTimeout(leave, SEEN_AFTER_IN_VIEW_MS)
            }, { threshold: 0.6 })
            observer.observe(card)
        }
        return () => {
            card.removeEventListener('pointerenter', leave)
            card.removeEventListener('focus', leave)
            card.removeEventListener('click', leave)
            observer?.disconnect()
            clearTimeout(timer)
        }
    }, [])

    // Seen once the fade is over, or straight away if the page is left mid-fade
    useEffect(() => {
        if (!leaving) return undefined
        const timer = setTimeout(() => markUnlockSeen(seenKey), FADE_MS)
        return () => { clearTimeout(timer); markUnlockSeen(seenKey) }
    }, [leaving, seenKey])

    return <span ref={ref} className={`cg-new${leaving ? ' cg-new-leaving' : ''}`}>NEW</span>
}
