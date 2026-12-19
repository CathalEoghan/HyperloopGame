import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './PopupKit.css'
import './GlobalEventsModal.css'
import { allCities } from '../../../CityManager/CityRegistry.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import { formatEventEffect } from '../data/globalEvents.js'
import { currentGlobalEvents, upcomingGlobalEvents, formatEventTimeLeft as timeLeft } from '../utils/globalEvents.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useHoverTip } from './useHoverTip.jsx'
import { useScrollFade } from './useScrollFade.js'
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
// A dot's hover label: centred over the dot, or below it near the top of the map (Tromsø, Reykjavik). However long it is
// ("Philadelphia (×0.5) · Washington, D.C. (×0.75) · +2 more"), it's measured once shown and slid sideways to stay
// inside the map, so a dot near either edge (Honolulu, Auckland, or a crowd on the US east coast) isn't cut off.
const EDGE_GAP = 4
function DotLabel({ text, below, mapRef }) {
    const ref = useRef(null)
    useLayoutEffect(() => {
        // Placed again every frame while the dot grows to its hover size (a 0.15s transition, with the label inside
        // it), so it ends up placed for the size it settles at
        let frame
        const until = performance.now() + 400
        const place = () => {
            const label = ref.current, map = mapRef.current
            if (!label || !map) return
            const own = new DOMMatrixReadOnly(getComputedStyle(label).transform).a || 1
            const r = label.getBoundingClientRect(), box = map.getBoundingClientRect()
            // Screen pixels for each pixel it's slid by: everything scaling it but its own scale (the dot's hover size,
            // the popup's)
            const k = r.width / (label.offsetWidth * own) || 1
            const now = parseFloat(label.style.getPropertyValue('--label-shift')) || 0
            const left = r.left - now * k, right = r.right - now * k      // where it would sit unslid
            let move = 0
            if (left < box.left + EDGE_GAP) move = box.left + EDGE_GAP - left
            else if (right > box.right - EDGE_GAP) move = box.right - EDGE_GAP - right
            label.style.setProperty('--label-shift', `${move / k}px`)
            if (performance.now() < until) frame = requestAnimationFrame(place)
        }
        place()
        return () => cancelAnimationFrame(frame)
    }, [text, below, mapRef])
    return <span ref={ref} className={`global-events-dot-label${below ? ' global-events-dot-label-below' : ''}`}>{text}</span>
}
// Events whose dots would sit closer than this on the map (Bath and Bristol, London and Paris) share one dot with a
// count in it, rather than piling up on top of each other
const CLOSE_PX = 16
// Groups the events into the dots drawn on a map `width` pixels wide: each { events, x, y } (x and y in % of the map),
// any two events closer than CLOSE_PX ending up in the same dot, and the dot in the middle of them
const groupDots = (events, width) => {
    const height = width * 236 / 640
    const placed = events.map(e => ({ e, pos: mapPosition(e.city) })).filter(d => d.pos)
    const group = placed.map((_, i) => i)
    const root = i => (group[i] === i ? i : (group[i] = root(group[i])))
    placed.forEach((a, i) => placed.forEach((b, j) => {
        if (j <= i) return
        const dx = (a.pos.x - b.pos.x) * width / 100, dy = (a.pos.y - b.pos.y) * height / 100
        if (dx * dx + dy * dy < CLOSE_PX * CLOSE_PX) group[root(j)] = root(i)
    }))
    const dots = new Map()
    placed.forEach((d, i) => {
        const r = root(i)
        if (!dots.has(r)) dots.set(r, [])
        dots.get(r).push(d)
    })
    return [...dots.values()].map(ds => ({
        events: ds.map(d => d.e),
        x: ds.reduce((t, d) => t + d.pos.x, 0) / ds.length,
        y: ds.reduce((t, d) => t + d.pos.y, 0) / ds.length,
    }))
}
// Under this long left, an event is "Ending soon"
const ENDING_SOON_MS = 3 * 3600000
// When the popup was last opened: an event that started since then is "New"
const SEEN_KEY = 'hyperloop_global_events_seen'
function readSeen() {
    try { const v = Number(localStorage.getItem(SEEN_KEY)); return Number.isFinite(v) && v > 0 ? v : null } catch { return null }
}

// Global Events (utils/globalEvents.js), opened from the button beside Emails: the 25 events on around the world right
// now. Kept plain: the player's own cities first, then a few of the rest (the ones they can connect first, then the
// biggest boosts) with the others behind "Show all". Each row is one button: it turns the globe to the city and opens
// a connected city's popup, or Connect for an unlocked one (a locked one is just shown). The time left is on hover, and
// written out only when an event is ending soon.
//   events      the stored events (globalEventsNow in App.jsx)
//   connected / unlocked   the names of the player's connected and unlocked cities; homeCity, the home terminal's
//   onShow(city)   go to the city on the globe
//   adjust(event)  the event as it works for the player (Local Promoters: App.jsx forPlayer); unchanged without it
//   insider        Insider Knowledge: also list the events starting in the next day ("Coming up")
//   scheduled      the names of the connected cities on the timetable: an event in one that isn't changes nothing yet,
//                  and its row says so (leave it out to say nothing)
export default function GlobalEventsModal({ events, connected, unlocked, homeCity, onShow, onClose, adjust = e => e, insider = false, scheduled = null }) {
    const [now, setNow] = useState(() => Date.now())
    const [showAll, setShowAll] = useState(false)
    const [showAllUpcoming, setShowAllUpcoming] = useState(false)
    // The events being pointed at (their cities), on the map or in the list: dots and rows light up together. A shared
    // dot lights up all its rows
    const [hovered, setHovered] = useState(null)
    const isHovered = city => !!hovered && hovered.includes(city)
    const unhover = cities => setHovered(h => (h && h.some(c => cities.includes(c)) ? null : h))
    const tip = useHoverTip()
    // The map's width on screen, for telling which dots would overlap (narrower on a phone)
    const mapRef = useRef(null)
    const [scrollFade, scrollRef] = useScrollFade({ top: 28, bottom: 56 })
    const [mapWidth, setMapWidth] = useState(464)
    useEffect(() => {
        const el = mapRef.current
        if (!el || typeof ResizeObserver === 'undefined') return undefined
        const ro = new ResizeObserver(() => { if (el.offsetWidth > 0) setMapWidth(el.offsetWidth) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    // The list's edges fade where there's more to scroll to, like every scrolling list in the game (components/useScrollFade.js)
    // When it was last opened, for the "New" tags; this opening is remembered for next time
    const [seenBefore] = useState(readSeen)
    useEffect(() => {
        try { localStorage.setItem(SEEN_KEY, String(Date.now())) } catch { /* storage full: everything stays un-new */ }
        const id = setInterval(() => setNow(Date.now()), 30000)
        return () => clearInterval(id)
    }, [])
    const close = () => { playClickSound2(); onClose() }
    useEscapeToClose(close)

    const list = currentGlobalEvents(events, now).map(adjust)
    const mine = e => connected.has(e.city) && e.city !== homeCity
    const canConnect = e => !mine(e) && e.city !== homeCity && unlocked.has(e.city)
    const yours = list.filter(mine)
    // Elsewhere: the cities that can be connected now first, then the biggest boosts, then the rest
    const elsewhere = list.filter(e => !mine(e))
        .sort((a, b) => (canConnect(b) - canConnect(a)) || (b.multiplier - a.multiplier) || (a.end - b.end))
    const shownCount = yours.length === 0 ? 5 : 3
    const shown = showAll ? elsewhere : elsewhere.slice(0, shownCount)
    const hidden = elsewhere.length - shown.length
    // Insider Knowledge: what starts in the next day - the player's own cities first, then the ones they can connect, then
    // the rest, each soonest first
    const upcoming = insider
        ? upcomingGlobalEvents(events, now, PRESTIGE_VALUES.insiderKnowledgeHours * 3600000).map(adjust)
            .sort((a, b) => ((mine(b) || b.city === homeCity) - (mine(a) || a.city === homeCity)) || (canConnect(b) - canConnect(a)) || (a.start - b.start))
        : []
    const upcomingShown = showAllUpcoming ? upcoming : upcoming.slice(0, 3)
    const upcomingHidden = upcoming.length - upcomingShown.length

    // `upcoming`: a Coming up row (Insider Knowledge), for an event that hasn't started: when it starts in place of the
    // time left, and no tags or progress line
    const row = (e, upcoming = false) => {
        const city = CITY_BY_NAME[e.city]
        const good = e.multiplier >= 1
        // In the home terminal's city the event changes nothing (it earns no income), so it's shown in grey
        const isHome = e.city === homeCity
        const isMine = mine(e) || isHome
        const isUnlocked = canConnect(e)
        // Connected but not on the timetable: it earns nothing, so the event does nothing for the player until it's scheduled
        const offTimetable = mine(e) && !!scheduled && !scheduled.has(e.city)
        const action = isMine ? 'View' : isUnlocked ? 'Connect' : 'Show'
        const left = e.end - now
        const soon = !upcoming && left < ENDING_SOON_MS
        const isNew = !upcoming && seenBefore && e.start > seenBefore
        const elapsed = Math.max(0, Math.min(1, 1 - left / (e.end - e.start)))
        const startsIn = timeLeft(e.start, now).replace(' left', '')
        const tipKey = `row-${upcoming ? 'next-' : ''}${e.city}`
        const icon = globalEventIcon(e.type)
        return (
            <li key={`${e.city}-${e.start}`}>
                <button className={`global-event ${isHome ? 'global-event-none' : good ? 'global-event-up' : 'global-event-down'}${isMine ? ' global-event-mine' : ''}${upcoming ? ' global-event-upcoming' : ''}${isHovered(e.city) ? ' global-event-hovered' : ''}`}
                    data-city={e.city}
                    onMouseEnter={ev => { playHoverSound(); setHovered([e.city]); tip.enter(ev, tipKey) }}
                    onMouseLeave={() => { unhover([e.city]); tip.leave() }}
                    onFocus={() => setHovered([e.city])} onBlur={() => unhover([e.city])}
                    onClick={() => { playClickSound2(); tip.leave(); onShow(e.city) }}
                    aria-label={`${e.name} in ${e.city}, ${isHome ? 'no effect in your home terminal' : `${formatEventEffect(e.multiplier)} income${offTimetable ? ' once it is scheduled' : ''}`}, ${upcoming ? `starts in ${startsIn}` : timeLeft(e.end, now)}. ${action}`}>
                    {tip.show(tipKey, [
                        ...(upcoming ? [`Starts in ${startsIn}, for ${timeLeft(e.end, e.start).replace(' left', '')}`] : []),
                        ...(offTimetable ? ['Not on the timetable: it does nothing for you until this city has a scheduled departure'] : []),
                        isHome ? 'No effect here: your home terminal earns no income of its own'
                            : action === 'View' ? 'Click to see it on the globe'
                            : action === 'Connect' ? 'Click to connect this city'
                            : 'Click to see where it is on the globe',
                    ])}
                    {/* The event's icon leads (the event is what the row is about); a city's flag stands in if it has none */}
                    <span className={`global-event-badge ${good ? 'global-event-badge-up' : 'global-event-badge-down'}`}>
                        {icon ? <img src={icon} alt="" /> : city && <img src={flagSrc(countryFlags[city.country])} alt="" className="global-event-badge-flag" />}
                    </span>
                    <span className="global-event-text">
                        <span className="global-event-name">
                            {e.name}
                            {isNew && <span className="global-event-tag global-event-tag-new">New</span>}
                            {soon && <span className="global-event-tag global-event-tag-soon">Ending soon</span>}
                        </span>
                        {/* The place gives way ("Kinshasa, Democratic Re…") so a tag after it is always seen in full */}
                        <span className="global-event-place">
                            {icon && city && <img src={flagSrc(countryFlags[city.country])} alt="" className="global-event-flag" />}
                            <span className="global-event-place-name">{e.city}{city ? `, ${city.country}` : ''}</span>
                            {isHome && <span className="global-event-place-tag global-event-home">· Home terminal</span>}
                            {isUnlocked && <span className="global-event-place-tag global-event-unlocked">· Unlocked</span>}
                            {offTimetable && <span className="global-event-place-tag global-event-unscheduled">· Not scheduled</span>}
                        </span>
                    </span>
                    {/* The effect, and under it how long is left ("1d 4h") */}
                    <span className="global-event-side">
                        <span className={`global-event-effect ${isHome ? 'global-event-effect-none' : good ? 'global-event-effect-up' : 'global-event-effect-down'}`}>{isHome ? 'No effect' : formatEventEffect(e.multiplier)}</span>
                        <span className="global-event-left">{upcoming ? `in ${startsIn}` : timeLeft(e.end, now).replace(' left', '')}</span>
                    </span>
                    <span className="global-event-chevron" aria-hidden="true">›</span>
                    {/* How far through the event is: a thin line along the bottom that fills left to right (like the XP and loop
                        bars) and is full when it ends */}
                    {!upcoming && <span className="global-event-bar" aria-hidden="true"><span className={`global-event-bar-fill ${isHome ? 'global-event-bar-none' : good ? 'global-event-bar-up' : 'global-event-bar-down'}`} style={{ width: `${elapsed * 100}%` }} /></span>}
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
                <div className="global-events-map" ref={mapRef} style={{ backgroundImage: `url(${worldLandStrip})` }}>
                    {groupDots(list, mapWidth).map(dot => {
                        const cities = dot.events.map(e => e.city)
                        const pos = { x: dot.x, y: dot.y }
                        const single = dot.events.length === 1
                        // Colour by what the events do (the home city's counts for nothing): green, red, or half and half
                        const counted = dot.events.filter(e => e.city !== homeCity)
                        const ups = counted.filter(e => e.multiplier >= 1).length
                        const tone = counted.length === 0 ? 'none' : ups === counted.length ? 'up' : ups === 0 ? 'down' : 'mixed'
                        const effect = e => (e.city === homeCity ? 'No effect' : formatEventEffect(e.multiplier))
                        // The label: "Bath (×2)" for one; "Bath (×2) · Bristol (×0.75)" for a shared dot (the first two, then "+N more")
                        const label = dot.events.slice(0, 2).map(e => `${e.city} (${effect(e)})`).join(' · ')
                            + (dot.events.length > 2 ? ` · +${dot.events.length - 2} more` : '')
                        // A shared dot can't go to one city, so it brings their rows into view instead
                        const pick = () => {
                            playClickSound2()
                            if (single) { onShow(cities[0]); return }
                            setShowAll(true)
                            setHovered(cities)
                            // Scrolls only the list (scrollIntoView would also shift the popup itself under the pointer)
                            setTimeout(() => {
                                const box = scrollRef.current
                                const rows = cities.map(c => box?.querySelector(`[data-city="${CSS.escape(c)}"]`)).filter(Boolean)
                                if (!box || rows.length === 0) return
                                const from = box.getBoundingClientRect().top - box.scrollTop
                                const top = Math.min(...rows.map(r => r.getBoundingClientRect().top - from))
                                const bottom = Math.max(...rows.map(r => r.getBoundingClientRect().bottom - from))
                                if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
                                    box.scrollTo({ top: Math.max(0, top - 30), behavior: 'smooth' })
                                }
                            }, 0)
                        }
                        return (
                            <button key={cities.join('|')} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                                className={`global-events-dot global-events-dot-${tone}${single ? '' : ' global-events-dot-group'}${dot.events.some(mine) ? ' global-events-dot-mine' : ''}${cities.some(isHovered) ? ' global-events-dot-hovered' : ''}`}
                                onMouseEnter={() => { playHoverSound(); setHovered(cities) }} onMouseLeave={() => unhover(cities)}
                                onClick={pick}
                                aria-label={dot.events.map(e => `${e.name} in ${e.city}`).join(', ')}>
                                {!single && <span className="global-events-dot-count">{dot.events.length}</span>}
                                {cities.some(isHovered) && <DotLabel text={label} below={pos.y < 22} mapRef={mapRef} />}
                            </button>
                        )
                    })}
                </div>
                {/* The lists scroll on their own, so Close stays in view however many are shown */}
                <div className="global-events-scroll" ref={scrollFade}>
                    <p className="global-events-heading">In your cities</p>
                    {yours.length > 0
                        ? <ul className="global-events-list">{yours.map(e => row(e))}</ul>
                        : <p className="global-events-none">Nothing in your cities right now. An event only changes its own city's income, so a boost elsewhere is a good reason to connect it!</p>}
                    {insider && (
                        <>
                            {/* Insider Knowledge (a Layer 2 Prestige upgrade) */}
                            <p className="global-events-heading">Coming up in the next {PRESTIGE_VALUES.insiderKnowledgeHours} hours</p>
                            {upcoming.length > 0
                                ? <ul className="global-events-list">{upcomingShown.map(e => row(e, true))}</ul>
                                : <p className="global-events-none">Nothing new starts in the next {PRESTIGE_VALUES.insiderKnowledgeHours} hours.</p>}
                            {upcomingHidden > 0 && (
                                <button className="global-events-more" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowAllUpcoming(true) }}>
                                    Show all ({upcomingHidden} more)
                                </button>
                            )}
                        </>
                    )}
                    <p className="global-events-heading">Elsewhere</p>
                    {/* Only empty with the computer's clock set before the events began (1 December 2026) */}
                    {elsewhere.length > 0
                        ? <ul className="global-events-list">{shown.map(e => row(e))}</ul>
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
