import { useEffect, useState } from 'react'
import './PopupKit.css'
import './GlobalEventsModal.css'
import { allCities } from '../../../CityManager/CityRegistry.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import { formatEventEffect } from '../data/globalEvents.js'
import { currentGlobalEvents, formatEventTimeLeft as timeLeft } from '../utils/globalEvents.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import cityCoordinates from '../data/cityCoordinates.js'
import worldLandStrip from '../assets/misc/worldLandStrip.png'

const CITY_BY_NAME = Object.fromEntries(allCities.map(c => [c.name, c]))
// The map strip (assets/misc/worldLandStrip.png) is the world from 75°N to 58°S, flat (longitude and latitude straight
// across and down), so a city's dot is placed by its coordinates as percentages of the picture
const MAP_NORTH = 75, MAP_SOUTH = -58
const mapPosition = (name) => {
    const c = cityCoordinates[name]
    if (!c) return null
    return { x: ((c.lng + 180) / 360) * 100, y: ((MAP_NORTH - c.lat) / (MAP_NORTH - MAP_SOUTH)) * 100 }
}
// Where a dot's hover label goes, so it isn't cut off: below the dot near the top of the map (Tromsø, Reykjavik), and
// lined up from the dot's side near the left and right edges (Honolulu, Apia; Suva, Auckland)
const labelPlace = ({ x, y }) => `${y < 22 ? ' global-events-dot-label-below' : ''}${x < 14 ? ' global-events-dot-label-start' : x > 86 ? ' global-events-dot-label-end' : ''}`
// Under this long left, an event is "Ending soon"
const ENDING_SOON_MS = 3 * 3600000
// When the popup was last opened: an event that started since then is "New"
const SEEN_KEY = 'hyperloop_global_events_seen'
function readSeen() {
    try { const v = Number(localStorage.getItem(SEEN_KEY)); return Number.isFinite(v) && v > 0 ? v : null } catch { return null }
}

// Global Events (utils/globalEvents.js), opened from the button beside Emails: the ten events on around the world right
// now. Kept plain: the player's own cities first, then a few of the rest (the ones they can connect first, then the
// biggest boosts) with the others behind "Show all". Each row is one button: it turns the globe to the city and opens
// a connected city's popup, or Connect for an unlocked one (a locked one is just shown). The time left is on hover, and
// written out only when an event is ending soon.
//   events      the stored events (globalEventsNow in App.jsx)
//   connected / unlocked   the names of the player's connected and unlocked cities; homeCity, the home terminal's
//   onShow(city)   go to the city on the globe
export default function GlobalEventsModal({ events, connected, unlocked, homeCity, onShow, onClose }) {
    const [now, setNow] = useState(() => Date.now())
    const [showAll, setShowAll] = useState(false)
    // The event being pointed at, on the map or in the list: its dot and its row light up together
    const [hovered, setHovered] = useState(null)
    // When it was last opened, for the "New" tags; this opening is remembered for next time
    const [seenBefore] = useState(readSeen)
    useEffect(() => {
        try { localStorage.setItem(SEEN_KEY, String(Date.now())) } catch { /* storage full: everything stays un-new */ }
        const id = setInterval(() => setNow(Date.now()), 30000)
        return () => clearInterval(id)
    }, [])
    const close = () => { playClickSound2(); onClose() }
    useEscapeToClose(close)

    const list = currentGlobalEvents(events, now)
    const mine = e => connected.has(e.city) && e.city !== homeCity
    const canConnect = e => !mine(e) && e.city !== homeCity && unlocked.has(e.city)
    const yours = list.filter(mine)
    // Elsewhere: the cities that can be connected now first, then the biggest boosts, then the rest
    const elsewhere = list.filter(e => !mine(e))
        .sort((a, b) => (canConnect(b) - canConnect(a)) || (b.multiplier - a.multiplier) || (a.end - b.end))
    const shownCount = yours.length === 0 ? 5 : 3
    const shown = showAll ? elsewhere : elsewhere.slice(0, shownCount)
    const hidden = elsewhere.length - shown.length

    const row = (e) => {
        const city = CITY_BY_NAME[e.city]
        const good = e.multiplier >= 1
        const isMine = mine(e) || e.city === homeCity
        const isUnlocked = canConnect(e)
        const action = isMine ? 'View' : isUnlocked ? 'Connect' : 'Show'
        const left = e.end - now
        const soon = left < ENDING_SOON_MS
        const isNew = seenBefore && e.start > seenBefore
        const remaining = Math.max(0, Math.min(1, left / (e.end - e.start)))
        const icon = globalEventIcon(e.type)
        return (
            <li key={`${e.city}-${e.start}`}>
                <button className={`global-event${isMine ? ' global-event-mine' : ''}${hovered === e.city ? ' global-event-hovered' : ''}`}
                    onMouseEnter={() => { playHoverSound(); setHovered(e.city) }} onMouseLeave={() => setHovered(h => (h === e.city ? null : h))}
                    onFocus={() => setHovered(e.city)} onBlur={() => setHovered(h => (h === e.city ? null : h))}
                    onClick={() => { playClickSound2(); onShow(e.city) }}
                    title={`${timeLeft(e.end, now)} · ${action === 'Show' ? 'Show on the globe' : action}`}
                    aria-label={`${e.name} in ${e.city}, ${formatEventEffect(e.multiplier)} income, ${timeLeft(e.end, now)}. ${action}`}>
                    {/* The event's icon leads (the event is what the row is about); a city's flag stands in if it has none */}
                    <span className={`global-event-badge ${good ? 'global-event-badge-up' : 'global-event-badge-down'}`}>
                        {icon ? <img src={icon} alt="" /> : city && <img src={flagSrc(countryFlags[city.country])} alt="" className="global-event-badge-flag" />}
                    </span>
                    <span className="global-event-text">
                        <span className="global-event-name">
                            {e.name}
                            {isNew && <span className="global-event-tag global-event-tag-new">New</span>}
                        </span>
                        <span className="global-event-place">
                            {icon && city && <img src={flagSrc(countryFlags[city.country])} alt="" className="global-event-flag" />}
                            {e.city}{city ? `, ${city.country}` : ''}
                            {isUnlocked && <span className="global-event-unlocked"> · Unlocked</span>}
                            {soon && <span className="global-event-soon"> · Ending soon ({timeLeft(e.end, now).replace(' left', '')})</span>}
                        </span>
                    </span>
                    <span className={`global-event-effect ${good ? 'global-event-effect-up' : 'global-event-effect-down'}`}>{formatEventEffect(e.multiplier)}</span>
                    <span className="global-event-chevron" aria-hidden="true">›</span>
                    {/* How much of the event is left: a thin line along the bottom of the row that empties as it runs out */}
                    <span className="global-event-bar" aria-hidden="true"><span className={`global-event-bar-fill ${good ? 'global-event-bar-up' : 'global-event-bar-down'}`} style={{ width: `${remaining * 100}%` }} /></span>
                </button>
            </li>
        )
    }

    return (
        <div className="global-events-overlay" onClick={close}>
            <div className="pk-panel global-events-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Global Events">
                <p className="pk-tag">Around the world</p>
                <h2 className="pk-title">Global Events</h2>
                {/* Where they all are: a dot per event, green for a boost and red for a cut, ringed for the player's own
                    cities. Pointing at a dot lights up its row (and the other way round); clicking it goes there */}
                <div className="global-events-map" style={{ backgroundImage: `url(${worldLandStrip})` }}>
                    {list.map(e => {
                        const pos = mapPosition(e.city)
                        if (!pos) return null
                        return (
                            <button key={`${e.city}-${e.start}`} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                                className={`global-events-dot ${e.multiplier >= 1 ? 'global-events-dot-up' : 'global-events-dot-down'}${mine(e) ? ' global-events-dot-mine' : ''}${hovered === e.city ? ' global-events-dot-hovered' : ''}`}
                                onMouseEnter={() => { playHoverSound(); setHovered(e.city) }} onMouseLeave={() => setHovered(h => (h === e.city ? null : h))}
                                onClick={() => { playClickSound2(); onShow(e.city) }}
                                aria-label={`${e.name} in ${e.city}`}>
                                {hovered === e.city && <span className={`global-events-dot-label${labelPlace(pos)}`}>{e.city} {formatEventEffect(e.multiplier)}</span>}
                            </button>
                        )
                    })}
                </div>
                {/* The lists scroll on their own, so Close stays in view however many are shown */}
                <div className="global-events-scroll">
                    <p className="global-events-heading">In your cities</p>
                    {yours.length > 0
                        ? <ul className="global-events-list">{yours.map(row)}</ul>
                        : <p className="global-events-none">Nothing in your cities right now. An event only changes its own city's income, so a boost elsewhere is a good reason to connect it!</p>}
                    <p className="global-events-heading">Elsewhere</p>
                    {/* Only empty with the computer's clock set before the events began (1 December 2026) */}
                    {elsewhere.length > 0
                        ? <ul className="global-events-list">{shown.map(row)}</ul>
                        : <p className="global-events-none">No events on right now.</p>}
                    {hidden > 0 && (
                        <button className="global-events-more" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowAll(true) }}>
                            Show all ({hidden} more)
                        </button>
                    )}
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={close}>Close</button>
                </div>
            </div>
        </div>
    )
}
