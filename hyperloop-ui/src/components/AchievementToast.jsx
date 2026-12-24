import { useEffect, useState } from 'react'
import { playSpecialChime, playHoverSound, playClickSound2 } from '../utils/sound.js'
import { achievementLogo } from '../utils/achievementLogos.js'
import { toastShowMs, TOAST_AFTER_HOVER_MS } from '../utils/toastTiming.js'
import medalIcon from '../assets/misc/medal.png'
import './AchievementToast.css'

// How long a toast stays: long enough to read. A short achievement ("Globetrotter" and a line) keeps the old 4.5 seconds;
// a long announcement ("People travelling to the Grand Prix in Monaco are flocking to your loops!" and its income line)
// gets more, about a second for every 20 characters past the first 60, up to 10 seconds. It used to be 4.5 seconds for
// everything, which a long one was gone before you'd read.
// (utils/toastTiming.js)

// Shows the first announcement in the queue for a few seconds, then asks for the next. Never blocks a click.
// onView(id): an achievement's "View" was clicked, to open the Achievements page on it
function AchievementToast({ queue, onShift, onView }) {
    const current = queue[0]
    // Keyed to the toast, so the next one never inherits the last one's hover (it wouldn't get a mouseleave)
    const [hoveredKey, setHoveredKey] = useState(null)     // the toast the mouse is over now
    const [hoveredOnce, setHoveredOnce] = useState(null)   // the toast the mouse has been over at some point
    const hovered = !!current && hoveredKey === current.key
    useEffect(() => {
        if (!current) return
        // Once per toast; the unlock itself makes no sound, so the two never play together. Another announcement may bring its own (`sound`)
        if (typeof current.sound === 'function') current.sound()
        else playSpecialChime()
    }, [current?.key])
    useEffect(() => {
        if (!current || hovered) return
        const timer = setTimeout(onShift, hoveredOnce === current.key ? TOAST_AFTER_HOVER_MS : toastShowMs(current))
        return () => clearTimeout(timer)
        // Only a new toast or a change of hover restarts the clock: onShift is a new function on every App render, which
        // would keep pushing the timer back
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current?.key, hovered])
    if (!current) return null
    // An announcement may bring its own picture (`icon`); an achievement shows its logo
    const logo = current.icon || (current.id ? achievementLogo(current.id) : null)
    return (
        <div className="achievement-toast" key={current.key} role="status" aria-live="polite"
            onMouseEnter={() => { setHoveredKey(current.key); setHoveredOnce(current.key) }} onMouseLeave={() => setHoveredKey(null)}>
            {logo
                ? <img className="achievement-toast-logo" src={logo} alt="" />
                : <img className="achievement-toast-icon" src={medalIcon} alt="" />}
            <div className="achievement-toast-text">
                {/* Other announcements use the same toast: `label: null` leaves the small heading off (an email request fulfilled) */}
                {current.label !== null && <span className="achievement-toast-label">{current.label ?? 'Achievement unlocked'}</span>}
                <span className="achievement-toast-title">{current.title}</span>
                {current.subtitle && <span className={`achievement-toast-sub${current.boosted ? ' achievement-toast-boosted' : ''}`}>{current.subtitle}</span>}
            </div>
            {/* Only on a real achievement: other announcements borrow an achievement's id just for its picture (a request fulfilled) */}
            {current.achievement && current.id && onView && (
                <button type="button" className="achievement-toast-view" onMouseEnter={() => playHoverSound()} onClick={() => onView(current.id)}>View</button>
            )}
            {/* Dismisses it straight away (on a narrow window it can sit over the top bar's buttons) */}
            <button type="button" className="achievement-toast-close" aria-label="Dismiss" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onShift() }}>×</button>
        </div>
    )
}

export default AchievementToast
