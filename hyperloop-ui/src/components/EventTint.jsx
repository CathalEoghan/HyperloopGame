import { useEffect, useState } from 'react'

// The faint wash over the screen while an event is on: gold (in the equipped theme's accent) for a positive one, red for
// a negative one. It leaves the globe's view of space alone - with the theme's accent mixed in, space would turn pink,
// green and so on with whichever theme was equipped - so a hole over space (the globe and the dark bar above it) is cut out of it while Home shows.
export default function EventTint({ positive }) {
    const [hole, setHole] = useState(null)

    useEffect(() => {
        let frame = 0
        const measure = () => {
            // Space runs from the dark bar above the globe (the hint and chips) to the bottom of the globe
            const bar = document.querySelector('.globe-top-info')?.getBoundingClientRect()
            const r = document.querySelector('.globe-container')?.getBoundingClientRect()
            const next = r && r.width > 0 && r.height > 0
                ? { left: r.left, top: bar && bar.height > 0 ? bar.top : r.top, right: r.right, bottom: r.bottom }
                : null
            setHole(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
        }
        // Checked a few times a second: switching tabs, resizing and the bars above the globe changing height all move it
        const loop = () => { measure(); frame = window.setTimeout(loop, 250) }
        loop()
        return () => window.clearTimeout(frame)
    }, [])

    // The whole screen, minus the globe's rectangle (evenodd: the inner shape is cut out of the outer one)
    const clipPath = hole
        ? `polygon(evenodd, 0 0, 100vw 0, 100vw 100vh, 0 100vh, 0 0, ${hole.left}px ${hole.top}px, ${hole.right}px ${hole.top}px, ${hole.right}px ${hole.bottom}px, ${hole.left}px ${hole.bottom}px, ${hole.left}px ${hole.top}px)`
        : undefined

    return (
        <div style={{
            position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 15,
            background: positive ? 'color-mix(in srgb, var(--ui-accent, #f5a623) 10%, transparent)' : 'rgba(192,57,43,0.18)',
            transition: 'background 0.5s ease',
            clipPath,
        }} />
    )
}
