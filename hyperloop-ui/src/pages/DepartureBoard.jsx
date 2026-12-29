import React, { useState, useEffect, useLayoutEffect, useRef } from "react"
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { reduceMotion } from '../utils/reduceMotion.js'
import { createPortal } from 'react-dom'
import BoostTooltip from '../components/BoostTooltip.jsx'
import './DepartureBoard.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { playSplitFlapLong, playSplitFlapShort, stopSplitFlapShort, playBoardClickSound as playClickSound2, playBoardHoverSound as playHoverSound, playAutomatedScheduleSound, playNotEnoughFundsSound } from '../utils/sound.js'
import { minutesUntilDeparture, departureTimestamp } from '../utils/time.js'
import ScheduleModal from '../components/ScheduleModal.jsx'
import { ensureDepartures, departuresForDay, readTimetable, unscheduledCities, automateTimetable, clearTimetable } from '../utils/timetable.js'
import { ensureSchedules, departuresKey, arrivalsKey, readSchedule, getArrivalStatus, farewellWindowMinutes } from '../utils/loops.js'
import { loopCode } from '../utils/loopCodes.js'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { AUTOMATE_SCHEDULE_REP_COST } from 'Managers/ProgressionManager/ProgressionManager.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import reputationIcon from '../assets/misc/reputation.png'
import PageIntroModal from '../components/PageIntroModal.jsx'
import boardIcon from '../assets/misc/board.png'
import clockIcon from '../assets/misc/clock.png'
import helloIcon from '../assets/misc/hello.png'
import closeIcon from '../assets/misc/close.png'
import { useHoverTip } from '../components/useHoverTip.jsx'

const TAB_KEY = 'terminalBoardTab'
const DAYS = [['today', 'TODAY'], ['tomorrow', 'TOMORROW']]
// Midday tomorrow, as a moment on that day (the same as loops.js's shiftDays(now, 1))
const tomorrowNoon = () => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12).getTime()
}

function getOrdinal(n) {
    const s = ['th', 'st', 'nd', 'rd']
    const v = n % 100
    return n + (s[(v - 20) % 10] || s[v] || s[0])
}

const STATUS_WIDTH = 11
// Gates only go up to 30, so two flaps are enough
const GATE_WIDTH = 2
// A 3-letter city code plus a 3-digit number, e.g. "FRA008" - departure and arrival numbers are both
// zero-padded to the same width, even though arrivals are drawn from a much smaller range.
const CODE_WIDTH = 6

// Padded with blank flaps, as on a real board
function padText(text, width, padChar = ' ') {
    return text.length >= width ? text : text + padChar.repeat(width - text.length)
}

// `dayMs` is the day being shown when it isn't today (the Tomorrow view), so tomorrow's 08:00 isn't taken for
// today's and shown as DEPARTED
function getStatus(hour, minute, delayed, lag = 0, dayMs = null) {
    const nowMs = Date.now() - lag * 1000
    const diff = dayMs === null
        ? minutesUntilDeparture({ hour, minute }, nowMs)
        : Math.round(departureTimestamp({ hour, minute }, dayMs) / 60000) - Math.floor(nowMs / 60000)
    if (diff <= 0)  return { label: 'DEPARTED',    color: '#666' }
    if (diff <= 5)  return { label: 'GATE CLOSED', color: '#e74c3c' }
    if (diff <= 10) return { label: 'FINAL CALL',  color: 'red' }
    if (diff <= 30) return { label: 'BOARDING',    color: 'var(--good-bright)' }
    if (diff <= 45) return { label: 'GO TO GATE',  color: 'var(--board-accent, #f5a623)' }
    if (delayed)    return { label: 'DELAYED',      color: '#e74c3c' }
    return              { label: 'SCHEDULED',    color: '#aaa' }
}

const StaticText = React.memo(function StaticText({ text }) {
    return (
        <span className="flap-text">
            {text.split('').map((char, i) => (
                <span
                    key={i}
                    className={`flap-char flap-char-static${char === ' ' ? ' flap-char-space' : ''}`}
                    data-char={char === ' ' ? '' : char}
                />
            ))}
        </span>
    )
})

const FlapText = React.memo(function FlapText({ text, maxDelay = 800 }) {
    const [delays] = useState(() => text.split('').map(() => Math.floor(Math.random() * maxDelay)))
    return (
        <span className="flap-text">
            {text.split('').map((char, i) => (
                <span
                    key={i}
                    className={`flap-char${char === ' ' ? ' flap-char-space' : ''}`}
                    data-char={char === ' ' ? '' : char}
                    style={{ '--delay': `${(delays[i] ?? 0)}ms` }}
                />
            ))}
        </span>
    )
})

// The board's own clock, beside CLOSE: the time now (24-hour, like the board's times), as flaps that don't flip
function BoardClock() {
    const fmt = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
    const [time, setTime] = useState(fmt)
    useEffect(() => {
        const id = setInterval(() => setTime(fmt()), 1000)
        return () => clearInterval(id)
    }, [])
    return (
        <div className="board-clock" role="timer" aria-label={`The time is ${time}`}>
            <StaticText text={time} />
        </div>
    )
}

function DepartureBoard({ purchasedCities, homeCity, terminalName, purchasedUpgrades, openScheduleOnMount = false, reputation = 0, progressionManager = null, incomeMultiplier = () => 1, onSave = () => {}, onAutomated = () => {}, onClose }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // Escape leaves the board (the Schedule and the page intro, being opened later, close first)
    useEscapeToClose(() => { playClickSound2(); onClose?.() }, !!onClose)
    // How long an arrival stays lit as ARRIVED on the board — matches how long its greeting window actually
    // stays open, rather than assuming every farewell-window upgrade is owned (bug #183)
    const litMinutes = farewellWindowMinutes(purchasedUpgrades)
    const [schedule, setSchedule] = useState([])
    const [arrivals, setArrivals] = useState([])
    // Arrivals or Departures, remembered for next time
    const [tab, setTab] = useState(() => {
        try { return localStorage.getItem(TAB_KEY) === 'arrivals' ? 'arrivals' : 'departures' } catch { return 'departures' }
    })
    const tabRef = useRef(tab)
    // Today's board, or tomorrow's (the timetable repeats, so tomorrow's departures can be shown before that day's
    // board exists). Not remembered: the board always opens on today.
    const [day, setDay] = useState('today')
    const dayRef = useRef(day)
    // The day being shown, as a moment on it, or null for today (what the status helpers expect)
    const viewDayMs = () => dayRef.current === 'tomorrow' ? tomorrowNoon() : null
    const [renderTick, setRenderTick] = useState(0)
    const [lagMap, setLagMap] = useState({})
    const prevStatusRef = useRef({})
    const hasPlayedLongRef = useRef(false)
    const longFlapRef = useRef(null)
    // Once the player has switched tab or day, the board is already open: from then on only the short clack plays
    const switchedRef = useRef(false)
    const lagMapRef = useRef({})
    const [boardInitialized, setBoardInitialized] = useState(false)
    // A full board is thousands of tiles. Only the rows that fit on the screen flip (more than ever fit, with a few
    // spare): the rest are drawn already settled, as they would be by the time anyone scrolled down to them. And when the
    // board opens, it first draws just those rows, then the rest straight after, so it appears without the wait
    const flapRows = Math.ceil(window.innerHeight / 36) + 4
    const [allRowsDrawn, setAllRowsDrawn] = useState(false)
    useEffect(() => {
        let id2
        const id = requestAnimationFrame(() => { id2 = setTimeout(() => setAllRowsDrawn(true), 0) })
        return () => { cancelAnimationFrame(id); clearTimeout(id2) }
    }, [])
    // The Schedule loop screen, how many connected cities are on the departure timetable, and the last Automate result
    // Asked to open on Schedule loop (the "schedule a loop" nudge) on the very first visit: the board's intro comes first, and
    // the Schedule screen opens as it's closed, so the two never sit one on top of the other
    const [introFirst] = useState(() => PrestigeManager.getHistory().length === 0 && localStorage.getItem('hyperloop_board_intro_seen') !== 'true')
    const [showSchedule, setShowSchedule] = useState(openScheduleOnMount && !introFirst)
    // A departure clicked on the board: the Schedule screen opens on it, to move it or take it off
    const [editCity, setEditCity] = useState(null)
    const [hoverRow, setHoverRow] = useState(null)
    const editDeparture = (name) => { playClickSound2(); setEditCity(name); setShowSchedule(true) }
    const [scheduledCount, setScheduledCount] = useState(0)
    const [notice, setNotice] = useState('')
    const [confirmClear, setConfirmClear] = useState(false)
    // "Yes, clear" shows where "Clear timetable" was: a double-click on that mustn't clear everything
    const clearGuard = useDoubleClickGuard()
    // Escape on "Clear all?" backs out of it (it used to close the whole board), as Escape does on every other confirm step
    useEscapeToClose(() => { playClickSound2(); setConfirmClear(false) }, confirmClear)
    // Shown once, the first time a player opens the board - skipped entirely once they've retired, since by
    // then they already know how scheduling and the board itself work.
    const [showIntro, setShowIntro] = useState(introFirst)
    const closeIntro = () => {
        localStorage.setItem('hyperloop_board_intro_seen', 'true')
        setShowIntro(false)
        if (openScheduleOnMount) setShowSchedule(true)
    }

    // Off with Reduce Motion as well as with its own setting
    const splitFlapEnabled = () => localStorage.getItem('splitFlap') !== 'false' && !reduceMotion()
    const homeName = homeCity?.name

    const chooseTab = (next) => {
        if (next === tab) return
        switchedRef.current = true
        playClickSound2()
        // Nothing to flip to: a board with no rows (e.g. only one city connected) just shows its empty message
        const nextHasRows = (next === 'arrivals' ? arrivals : schedule).length > 0
        if (nextHasRows && splitFlapEnabled()) playSplitFlapShort()
        setTab(next)
        tabRef.current = next
        try { localStorage.setItem(TAB_KEY, next) } catch { /* storage blocked, ignore */ }
    }

    // Each row flips a moment after the others, like a real board. Keyed by list as well as city: a city can be on both.
    const rowCount = schedule.length + arrivals.length
    // Identity of the current row set, not just its size: a city swapped in at the same row count still needs its
    // own randomized lag rather than silently reusing (or missing from) the previous set's map.
    const rowKeysSignature = [...schedule.map(e => `dep|${e.name}`), ...arrivals.map(e => `arr|${e.name}`)].join(',')
    useEffect(() => {
        if (rowCount === 0) return
        const keys = rowKeysSignature.split(',')
        const lags = keys.map(() => 2 + Math.random() * 3.9)
        lags[Math.floor(Math.random() * lags.length)] = 6
        const newMap = {}
        keys.forEach((k, i) => { newMap[k] = lags[i] })
        lagMapRef.current = newMap
        setLagMap(newMap)
    }, [rowKeysSignature])

    // The long flap plays once, when the list being shown first has rows. It used to follow both lists, so a board with no
    // departures still played it for the arrivals on the other tab, or when Today/Tomorrow brought some in
    const shownRowCount = (tab === 'arrivals' ? arrivals : schedule).length
    useEffect(() => {
        if (shownRowCount > 0 && !hasPlayedLongRef.current) {
            hasPlayedLongRef.current = true
            if (switchedRef.current) { setBoardInitialized(true); return }
            if (splitFlapEnabled()) longFlapRef.current = playSplitFlapLong()
            setTimeout(() => setBoardInitialized(true), 6500)
        }
    }, [shownRowCount])

    // Closing the board stops the long flap sound, so opening it again can't layer a second one over it (bug #135)
    useEffect(() => () => {
        const audio = longFlapRef.current
        if (audio) { audio.pause(); audio.currentTime = 0 }
        longFlapRef.current = null
        hasPlayedLongRef.current = false
        stopSplitFlapShort()
    }, [])

    // The shown day's lists, for the cities still connected, in time order. Tomorrow's departures come from the
    // timetable until that day's board is written.
    const readLists = () => {
        const names = new Set(purchasedCities.map(c => c.name))
        const byTime = (a, b) => (a.hour * 60 + a.minute) - (b.hour * 60 + b.minute)
        const dayMs = viewDayMs() ?? new Date().getTime()
        const depKey = departuresKey(dayMs)
        const deps = dayRef.current === 'tomorrow' && localStorage.getItem(depKey) === null
            ? departuresForDay(purchasedCities, dayMs)
            : readSchedule(depKey)
        return {
            deps: deps.filter(e => names.has(e.name)).sort(byTime),
            arrs: readSchedule(arrivalsKey(dayMs)).filter(e => names.has(e.name)).sort(byTime),
        }
    }

    const chooseDay = (next) => {
        if (next === dayRef.current) return
        switchedRef.current = true
        playClickSound2()
        dayRef.current = next
        setDay(next)
        // The rows' last statuses were for the other day: forget them, so the next tick doesn't take the new day for a change
        // and clack a second time (or clack at all when nothing is shown)
        prevStatusRef.current = {}
        const { deps, arrs } = readLists()
        if ((tabRef.current === 'arrivals' ? arrs : deps).length > 0 && splitFlapEnabled()) playSplitFlapShort()
        setSchedule(deps)
        setArrivals(arrs)
    }

    const countScheduled = () => {
        const names = new Set(purchasedCities.map(c => c.name))
        return readTimetable().filter(e => names.has(e.name) && e.name !== homeName).length
    }

    useEffect(() => {
        if (!purchasedCities || purchasedCities.length === 0) return
        ensureSchedules(purchasedCities)
        ensureDepartures(purchasedCities)
        const { deps, arrs } = readLists()
        setSchedule(deps)
        setArrivals(arrs)
        setScheduledCount(countScheduled())
    }, [purchasedCities])

    // After the timetable changes, today's departures are redrawn at once
    const afterScheduleChange = () => {
        setSchedule(readLists().deps)
        setScheduledCount(countScheduled())
    }

    // The real Reputation, not the prop, which can be a second old (bug #170) - matches the convention the rest of
    // the game uses for every other spend.
    // The hover tip on the Automate Schedule button (why it can't be used, or what it costs): the game's own tooltip, not the browser's
    const [automateTip, setAutomateTip] = useState(null)
    const canAffordAutomate = () => !progressionManager || progressionManager.reputation >= AUTOMATE_SCHEDULE_REP_COST

    const automate = () => {
        // Nothing to automate: the button is greyed out, and says so with the "not enough" sound
        if (purchasedCities.length > 1 && scheduledCount >= purchasedCities.length - 1) { playNotEnoughFundsSound(); return }
        if (!canAffordAutomate()) { refuseForReputation(); return }
        playAutomatedScheduleSound()
        const waiting = unscheduledCities(purchasedCities).length
        const { added, skipped } = automateTimetable(purchasedCities)
        afterScheduleChange()
        let costNote = ''
        if (added.length > 0) {
            // Only actually scheduling something costs Reputation - a click that does nothing isn't charged for.
            progressionManager?.addReputation(-AUTOMATE_SCHEDULE_REP_COST)
            onSave()
            onAutomated()
            costNote = ` (−${AUTOMATE_SCHEDULE_REP_COST} Reputation)`
        }
        if (waiting === 0) setNotice('Every city already has a departure.')
        else if (added.length === 0) setNotice('There was no room left on the timetable.')
        else setNotice(`Scheduled ${added.length} loop${added.length === 1 ? '' : 's'}.${skipped > 0 ? ` ${skipped} could not be fitted in.` : ''}${costNote}`)
    }

    const clearAll = () => {
        if (clearGuard.tooSoon()) return
        playClickSound2()
        const count = clearTimetable(purchasedCities)
        afterScheduleChange()
        if (count > 0) onSave()
        setNotice(count > 0 ? `Cleared ${count} departure${count === 1 ? '' : 's'} from the timetable.` : 'There was nothing scheduled to clear.')
        setConfirmClear(false)
    }

    useEffect(() => {
        const sameList = (next, prev) => next.length === prev.length && next.every((e, i) =>
            e.name === prev[i].name && e.time === prev[i].time && !!e.delayed === !!prev[i].delayed)
        const interval = setInterval(() => {
            // Read the names now: the cities list is added to in place, so a set made when the board opened would
            // leave out a city connected since (bug #166)
            const { deps, arrs } = readLists()
            const lm = lagMapRef.current
            // A change on the tab being shown flips (and clacks); one on the other tab only redraws
            let anyChanged = false, shownChanged = false
            const note = (key, state, shown) => {
                const prevStatus = prevStatusRef.current[key]
                if (prevStatus !== undefined && prevStatus !== state) { anyChanged = true; if (shown) shownChanged = true }
                prevStatusRef.current[key] = state
            }
            const onArrivals = tabRef.current === 'arrivals'
            const dayMs = viewDayMs()
            deps.forEach(e => note(`dep|${e.name}`, getStatus(e.hour, e.minute, e.delayed, lm[`dep|${e.name}`] || 0, dayMs).label, !onArrivals))
            arrs.forEach(e => {
                // Fading out counts as a change too, though the label stays ARRIVED
                const st = getArrivalStatus(e, homeName, Date.now(), lm[`arr|${e.name}`] || 0, litMinutes, dayMs)
                note(`arr|${e.name}`, st.label + (st.gone ? '|gone' : ''), onArrivals)
            })
            if (shownChanged && splitFlapEnabled()) playSplitFlapShort()
            // The stored schedule is the truth: a delay, a city connected or disconnected, or a new day all show straight away (bug #166)
            setSchedule(prev => sameList(deps, prev) ? prev : deps)
            setArrivals(prev => sameList(arrs, prev) ? prev : arrs)
            setScheduledCount(countScheduled())
            if (anyChanged) setRenderTick(t => t + 1)
        }, 1000)
        return () => clearInterval(interval)
    }, [purchasedCities, litMinutes])

    const isTomorrow = day === 'tomorrow'
    const now = isTomorrow ? new Date(tomorrowNoon()) : new Date()
    const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' })
    const dayOrdinal = getOrdinal(now.getDate())
    const month = now.toLocaleDateString('en-GB', { month: 'long' })
    const year = now.getFullYear()
    const today = `${weekday}, ${dayOrdinal} ${month} ${year}`
    const isArrivals = tab === 'arrivals'
    const totalCities = Math.max(0, purchasedCities.length - 1)
    const canSchedule = totalCities > 0
    const nothingScheduled = canSchedule && scheduledCount === 0
    const everyCityScheduled = canSchedule && scheduledCount >= totalCities
    const list = isArrivals ? arrivals : schedule

    const { pairs, destWidth } = React.useMemo(() => {
        const half = Math.ceil(list.length / 2)
        const left = list.slice(0, half)
        const right = list.slice(half)
        const pairs = Array.from({ length: half }, (_, i) => [left[i], right[i]])
        // The same width on both tabs, so switching doesn't make the board jump
        const all = [...schedule, ...arrivals]
        const destWidth = Math.max(...(all.length > 0 ? all.map(e => e.name.length) : [8]), 8)
        return { pairs, destWidth }
    }, [list, schedule, arrivals, renderTick])

    // The tiles shrink until both halves of the board fit the screen. The CSS sizes (14px, or 10px below 1440px wide)
    // assumed a shorter longest destination, so a big network still pushed the Status column off the right edge at
    // 1440px and 1024px (bug #174 again). Measured at the CSS size first, then narrowed just enough, never below 6px.
    const boardRef = useRef(null)
    useLayoutEffect(() => {
        const board = boardRef.current
        if (!board) return
        const fit = () => {
            board.style.removeProperty('--flap-w')
            board.style.removeProperty('--flap-font')
            const table = board.querySelector('.board-table')
            const row = table?.querySelector('tbody tr')
            const tile = row?.querySelector('.flap-char')
            if (!table || !tile) return
            const style = getComputedStyle(board)
            const room = board.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            const excess = table.scrollWidth - room
            if (excess <= 0) return
            const tiles = row.querySelectorAll('.flap-char').length
            const width = parseFloat(getComputedStyle(tile).width)
            const next = Math.max(6, Math.floor(width - excess / tiles - 0.5))
            board.style.setProperty('--flap-w', `${next}px`)
            board.style.setProperty('--flap-font', `${Math.min(parseFloat(getComputedStyle(tile).fontSize), next * 1.05).toFixed(1)}px`)
        }
        fit()
        // Again only when the board gets wider or narrower. Each fit lays the whole table out more than once, which with
        // hundreds of departures takes a moment, and the observer also fires as it starts watching and whenever the
        // fit itself changes the board's height: with 400 cities that was three needless second-long freezes on opening.
        let width = board.clientWidth
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
            if (board.clientWidth === width) return
            width = board.clientWidth
            fit()
        }) : null
        ro?.observe(board)
        return () => ro?.disconnect()
    }, [tab, destWidth, pairs.length])

    const renderCells = (entry, flaps = true) => {
        const enabled = flaps && splitFlapEnabled()
        if (!entry) return (
            <>
                <td className="flip-cell"><div className="flip-card"><StaticText text={' '.repeat(destWidth)} /></div></td>
                <td className="flip-cell board-col-inner"><div className="flip-card"><StaticText text={' '.repeat(CODE_WIDTH)} /></div></td>
                <td className="flip-cell board-col-inner"><div className="flip-card"><StaticText text={'     '} /></div></td>
                <td className="flip-cell board-col-inner"><div className="flip-card"><StaticText text={' '.repeat(GATE_WIDTH)} /></div></td>
                <td className="flip-cell board-col-inner"><div className="flip-card"><StaticText text={' '.repeat(STATUS_WIDTH)} /></div></td>
            </>
        )
        const lag = lagMap[`${isArrivals ? 'arr' : 'dep'}|${entry.name}`] || 0
        const dayMs = isTomorrow ? now.getTime() : null
        const status = isArrivals
            ? getArrivalStatus(entry, homeName, undefined, lag, litMinutes, dayMs)
            : getStatus(entry.hour, entry.minute, entry.delayed, lag, dayMs)
        const isGone = isArrivals ? !!status.gone : status.label === 'DEPARTED'
        // An arrival's gate goes up as it gets close, like a departure's when it's time to go to the gate
        const showGate = isArrivals
            ? status.label === 'ARRIVING' || status.label === 'ARRIVED'
            : status.label !== 'SCHEDULED' && status.label !== 'DELAYED'
        const gateText = padText(showGate ? String(entry.gate).padStart(GATE_WIDTH, '0') : '', GATE_WIDTH)
        const code = loopCode(entry.name, isArrivals ? 'arrival' : 'departure', purchasedCities, terminalName, entry.loopNumber)
        // A departure can be clicked to change it (arrivals are set by the other terminals). The five cells light up
        // together, as one row.
        const editable = !isArrivals
        const rowProps = editable ? {
            className: `flip-cell board-cell-edit${hoverRow === entry.name ? ' board-cell-hover' : ''}`,
            onMouseEnter: () => { setHoverRow(entry.name); playHoverSound() },
            onMouseLeave: () => setHoverRow(h => (h === entry.name ? null : h)),
            onClick: () => editDeparture(entry.name),
        } : { className: 'flip-cell' }
        const cell = (inner) => ({ ...rowProps, className: `${rowProps.className}${inner ? ' board-col-inner' : ''}` })
        return (
            <>
                <td {...cell(false)} style={{ opacity: isGone ? 0.4 : 1 }}
                    {...(editable ? {
                        tabIndex: 0, role: 'button', 'aria-label': `Change the ${entry.name} departure`,
                        onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); editDeparture(entry.name) } },
                        onFocus: () => setHoverRow(entry.name), onBlur: () => setHoverRow(h => (h === entry.name ? null : h)),
                    } : {})}>
                    <div className="flip-card">
                        <StaticText text={padText(entry.name.toUpperCase(), destWidth)} />
                    </div>
                </td>
                <td {...cell(true)} style={{ opacity: isGone ? 0.4 : 1 }}>
                    <div className="flip-card"><StaticText text={padText(code, CODE_WIDTH)} /></div>
                </td>
                <td {...cell(true)} style={{ opacity: isGone ? 0.4 : 1 }}>
                    <div className="flip-card"><StaticText text={entry.time} /></div>
                </td>
                <td {...cell(true)} style={{ opacity: isGone ? 0.4 : 1 }}>
                    <div className="flip-card board-gate" key={showGate ? `gate-${entry.gate}` : 'gate-hidden'}>
                        {enabled
                            ? <FlapText text={gateText} maxDelay={boardInitialized ? 800 : 5500} />
                            : <StaticText text={gateText} />}
                    </div>
                </td>
                <td {...cell(true)} style={{ opacity: isGone ? 0.4 : 1 }}>
                    <div className="flip-card" key={status.label}>
                        {enabled
                            ? <FlapText text={padText(status.label, STATUS_WIDTH)} maxDelay={boardInitialized ? 800 : 5500} />
                            : <StaticText text={padText(status.label, STATUS_WIDTH)} />}
                    </div>
                </td>
            </>
        )
    }

    return (
        <div className="departure-board" ref={boardRef}>
            {showIntro && (
                <PageIntroModal title="Terminal Board" onClose={closeIntro} points={[
                    { icon: boardIcon, text: <>Every connected city needs a <strong>scheduled loop</strong> before it earns.</> },
                    { icon: clockIcon, text: <><strong>Schedule</strong> loops yourself for free, or <strong>Automate</strong> them for Reputation.</> },
                    { icon: helloIcon, text: <>Give <strong>farewells and greetings</strong> as loops leave and arrive to earn Reputation.</> },
                ]} />
            )}
            {/* No wrapping here: on a narrower window the tabs and buttons wrap inside the heading, and CLOSE stays top right
                rather than dropping onto a line of its own at the left */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px', gap: '12px' }}>
                <div className="board-heading">
                  <div className="board-tabrow">
                    <div className="board-tabgroup">
                    <div className="board-tabs" role="tablist" aria-label="Terminal Board">
                        {[['arrivals', 'ARRIVALS'], ['departures', 'DEPARTURES']].map(([id, label]) => (
                            <button
                                key={id}
                                role="tab"
                                aria-selected={tab === id}
                                className={`board-tab${tab === id ? ' board-tab-active' : ''}`}
                                onMouseEnter={() => { if (tab !== id) playHoverSound() }}
                                onClick={() => chooseTab(id)}
                            >{label}{id === 'departures' && nothingScheduled && <span className="board-tab-dot" onMouseEnter={e => tip.enter(e, 'dot')} onMouseLeave={tip.leave}>{tip.show('dot', 'Nothing is scheduled for departure')}</span>}</button>
                        ))}
                    </div>
                    <div className="board-days" role="group" aria-label="Day shown">
                        {DAYS.map(([id, label]) => (
                            <button
                                key={id}
                                aria-pressed={day === id}
                                className={`board-day${day === id ? ' board-day-active' : ''}`}
                                onMouseEnter={() => { if (day !== id) playHoverSound() }}
                                onClick={() => chooseDay(id)}
                            >{label}</button>
                        ))}
                    </div>
                    </div>
                  </div>
                </div>
                <div className="board-side">
                <div className="board-side-top">
                {/* What you can do sits on the right, by the clock; what you're looking at (the tabs) on the left */}
                    {canSchedule && !isArrivals && (() => {
                    const tooPoor = reputation < AUTOMATE_SCHEDULE_REP_COST
                    const automateDisabled = everyCityScheduled || tooPoor
                    // What it does, then what's stopping it (or what it costs)
                    const automateLines = [
                        'Gives every connected city without a departure one, at a free time and gate',
                        everyCityScheduled
                            ? 'Every city already has a departure, so there is nothing to do'
                            : tooPoor
                                ? `Costs ${AUTOMATE_SCHEDULE_REP_COST} Reputation: you have ${Math.floor(reputation)}`
                                : `Costs ${AUTOMATE_SCHEDULE_REP_COST} Reputation (only charged if it schedules something)`,
                    ]
                    return (
                        <div className="board-actions">
                            <button className="board-action" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowSchedule(true) }}>SCHEDULE LOOP</button>
                            <button
                                className="board-action"
                                aria-disabled={automateDisabled}
                                onMouseEnter={(e) => { setAutomateTip(e.currentTarget); if (!automateDisabled) playHoverSound() }}
                                onMouseLeave={() => setAutomateTip(null)}
                                onFocus={(e) => setAutomateTip(e.currentTarget)}
                                onBlur={() => setAutomateTip(null)}
                                onClick={automate}
                            >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    AUTOMATE SCHEDULE
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '0.78rem', opacity: 0.85 }}>
                                        (<img src={reputationIcon} alt="rep" style={{ width: '11px', height: '11px', border: 'none', verticalAlign: 'middle' }} />{AUTOMATE_SCHEDULE_REP_COST})
                                    </span>
                                </span>
                            </button>
                            {automateTip && <BoostTooltip anchor={automateTip} lines={automateLines} text />}
                        </div>
                    )
                })()}
                <BoardClock />
                {onClose && (
                    <button onClick={() => { playClickSound2(); onClose() }} style={{
                        background: 'none', border: '1px solid #444', color: '#888',
                        fontFamily: "'B612 Mono', 'Courier New', monospace", fontSize: '0.75rem',
                        padding: '4px 12px', borderRadius: '4px', cursor: 'var(--cursor-pointer, pointer)',
                        letterSpacing: '1px', transition: 'color 0.2s, border-color 0.2s', flexShrink: 0, whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={e => { playHoverSound(); e.target.style.color = 'var(--board-accent-readable, var(--board-accent, #f5a623))'; e.target.style.borderColor = 'var(--board-accent-readable, var(--board-accent, #f5a623))' }}
                    onMouseLeave={e => { e.target.style.color = '#888'; e.target.style.borderColor = '#444' }}
                    ><img src={closeIcon} alt="" className="modal-close-icon" /> CLOSE</button>
                )}
                </div>
                </div>
            </div>
            {/* The day shown, and how the timetable stands (the tabs above already say Arrivals or Departures, and which day) */}
            <div className="board-subline board-subline-row">
                <span className="board-date">{today}</span>
                {canSchedule && (isArrivals ? (
                    <span className="board-sched-status">Arrival times are set by the other terminals</span>
                ) : (
                    <span className={`board-sched-status${scheduledCount < totalCities ? ' board-sched-status-low' : ''}`}>
                        {scheduledCount} of {totalCities} {totalCities === 1 ? 'city' : 'cities'} scheduled{notice ? ` · ${notice}` : ''}
                    </span>
                ))}
            </div>
            {list.length === 0 ? (
                purchasedCities.length <= 1 ? (
                    <p className="board-empty" style={{ marginTop: '24px' }}>
                        Connect more cities to unlock {isArrivals ? 'arrivals' : 'departures'}!
                    </p>
                ) : (
                    <p className="board-empty">
                        {isArrivals
                            ? (isTomorrow ? "Tomorrow's arrivals aren't on the board yet." : 'No arrivals today. New loops will arrive tomorrow.')
                            : nothingScheduled
                                ? 'No departures are scheduled, so no loops will leave. Use Schedule loop or Automate schedule to start serving passengers.'
                                : (isTomorrow ? 'No departures are scheduled for tomorrow.' : 'No departures left today. Your timetable runs again tomorrow.')}
                    </p>
                )
            ) : (
                <table className="board-table" key={tab}>
                    <thead>
                        <tr>
                            <td className="board-header">{isArrivals ? 'FROM' : 'DESTINATION'}</td>
                            <td className="board-header board-col-inner">LOOP</td>
                            <td className="board-header board-col-inner">{isArrivals ? 'ARRIVES' : 'DEPARTS'}</td>
                            <td className="board-header board-col-inner">GATE</td>
                            <td className="board-header board-col-inner">STATUS</td>
                            <td className="board-col-divider board-header"></td>
                            <td className="board-header">{isArrivals ? 'FROM' : 'DESTINATION'}</td>
                            <td className="board-header board-col-inner">LOOP</td>
                            <td className="board-header board-col-inner">{isArrivals ? 'ARRIVES' : 'DEPARTS'}</td>
                            <td className="board-header board-col-inner">GATE</td>
                            <td className="board-header board-col-inner">STATUS</td>
                        </tr>
                    </thead>
                    <tbody>
                        {(allRowsDrawn ? pairs : pairs.slice(0, flapRows)).map(([l, r], i) => (
                            <tr key={i}>
                                {renderCells(l, i < flapRows)}
                                <td className="board-col-divider"></td>
                                {renderCells(r, i < flapRows)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {/* How to change a departure: under the timetable, out of the way of the date line */}
            {canSchedule && !isArrivals && list.length > 0 && (
                <div className="board-edit-row">
                    <p className="board-edit-hint">Click a departure to change or remove it.</p>
                    {/* Clearing the whole timetable: a quiet link by the editing hint, out of the way of the everyday buttons, and asked twice */}
                    {canSchedule && !isArrivals && scheduledCount > 0 && (confirmClear ? (
                        <div className="board-clear board-clear-confirm">
                            <span>Clear all {scheduledCount} departure{scheduledCount === 1 ? '' : 's'}?</span>
                            <button className="board-clear-link board-clear-yes" onMouseEnter={() => playHoverSound()} onClick={clearAll}>Yes, clear</button>
                            <button className="board-clear-link" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setConfirmClear(false) }}>Cancel</button>
                        </div>
                    ) : (
                        <button className="board-clear board-clear-link" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); clearGuard.shown(); setConfirmClear(true) }}>
                            Clear timetable
                        </button>
                    ))}
                </div>
            )}
            {/* In the page itself, not the board: the board's pop-in animation would otherwise pin a fixed overlay to it */}
            {showSchedule && createPortal(
                <ScheduleModal
                    key={editCity || 'new'}
                    purchasedCities={purchasedCities}
                    terminalName={terminalName}
                    incomeMultiplier={incomeMultiplier}
                    initialCity={editCity || undefined}
                    onChange={afterScheduleChange}
                    onClose={() => { setShowSchedule(false); setEditCity(null) }}
                />,
                document.body
            )}
        </div>
    )
}

export default React.memo(DepartureBoard)