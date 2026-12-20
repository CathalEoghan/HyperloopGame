import MaskIcon from './MaskIcon.jsx'
import caretIcon from '../assets/misc/caret.png'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './ScheduleModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { playBoardClickSound as playClickSound2, playBoardHoverSound as playHoverSound, playSplitFlapShort } from '../utils/sound.js'
import { NUM_GATES, timeString, entryTimestamp, formatDuration, formatClock, departuresKey, readSchedule, entryDuration, entryPassengers, shiftDays } from '../utils/loops.js'
import { formatPerHour } from '../utils/income.js'
import { readTimetable, saveSlot, removeSlot, unscheduledCities, slotProblem, busyGates, busyLoopNumbers, availableLoopNumbers, previewLoop, departuresForDay, MIN_LEAD } from '../utils/timetable.js'
import { getDeparturePool, loopCode } from '../utils/loopCodes.js'
import { mechanicalLoopCode } from '../data/cityLoopCodes.js'
import cashIcon from '../assets/misc/cash.png'
import closeIcon from '../assets/misc/close.png'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { useScrollFade } from './useScrollFade.js'

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)
const GATES = Array.from({ length: NUM_GATES }, (_, i) => i + 1)

const SELECT_LIST_EDGE = 8

// A dropdown that always scrolls, however long its list is and whatever the player's screen size - a plain
// <select>'s popup is drawn by the OS, not the page, so it can't be given a guaranteed scrollbar or a height
// that fits every display. This one is an ordinary scrollable list in the page's own DOM instead, portalled onto
// <body> and placed from the closed box's own position (the same approach as BoostTooltip) rather than left as
// a child of it, so it's never clipped by the Schedule panel's rounded corners or its scrolling body.
// `open`/`onToggle` are lifted to the parent (see openSelect in ScheduleModal) so opening one closes any other.
function ScrollSelect({ value, options, onChange, open, onToggle, ariaLabel, disabled, className = '' }) {
    const btnRef = useRef(null)
    const [listFade, listRef] = useScrollFade({ top: 16, bottom: 24 })
    // A short list, so shorter fades than a popup's
    const [pos, setPos] = useState(null)
    const current = options.find(o => String(o.value) === String(value))

    useLayoutEffect(() => {
        if (!open) return
        const btn = btnRef.current, list = listRef.current
        if (!btn || !list) return
        const place = () => {
            const r = btn.getBoundingClientRect()
            const vh = window.innerHeight
            const spaceBelow = vh - r.bottom - SELECT_LIST_EDGE, spaceAbove = r.top - SELECT_LIST_EDGE
            const below = spaceBelow >= Math.min(220, list.scrollHeight) || spaceBelow >= spaceAbove
            setPos({
                left: r.left, width: r.width,
                top: below ? r.bottom + 4 : undefined,
                bottom: below ? undefined : vh - r.top + 4,
                maxHeight: Math.max(80, (below ? spaceBelow : spaceAbove) - 4),
            })
        }
        place()
        // Repositions if the page is resized, and closes if the anchor scrolls away underneath it (the portal
        // can't follow a scrolling ancestor like the Schedule panel's body without this) - simplest is treating
        // any OTHER scroll as "close", which is what a native select's popup does too. Scrolling the open list
        // itself must not count, or the list would slam shut the moment you tried to scroll it.
        window.addEventListener('resize', place)
        const onScroll = e => { if (listRef.current?.contains(e.target)) return; onToggle() }
        window.addEventListener('scroll', onScroll, true)
        return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', onScroll, true) }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    return (
        <div className={`sched-select ${className}`}>
            <button
                ref={btnRef}
                type="button"
                className="sched-select-btn"
                disabled={disabled}
                onMouseEnter={() => playHoverSound()}
                onClick={() => { if (disabled) return; playClickSound2(); onToggle() }}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
            >
                <span className="sched-select-value">{current ? current.label : ''}</span>
                <MaskIcon src={caretIcon} size="0.7rem" className="sched-select-caret" />
            </button>
            {open && createPortal(
                <ul
                    ref={listFade}
                    className="sched-select-list"
                    role="listbox"
                    style={{
                        visibility: pos ? 'visible' : 'hidden',
                        left: pos?.left, minWidth: pos?.width, top: pos?.top, bottom: pos?.bottom, maxHeight: pos?.maxHeight,
                    }}
                >
                    {options.map(o => (
                        <li
                            key={o.value}
                            role="option"
                            aria-selected={String(o.value) === String(value)}
                            aria-disabled={!!o.disabled}
                            onMouseEnter={() => !o.disabled && playHoverSound()}
                            onClick={() => { if (o.disabled) return; playClickSound2(); onChange(o.value); onToggle() }}
                            className={`sched-select-option${o.disabled ? ' sched-select-option-disabled' : ''}${String(o.value) === String(value) ? ' sched-select-option-selected' : ''}`}
                        >
                            {o.label}
                        </li>
                    ))}
                </ul>,
                document.body
            )}
        </div>
    )
}

// A time and gate for a city that the timetable has room for, starting about half an hour from now
function suggestSlot(timetable, name, nowMs = Date.now()) {
    const now = new Date(nowMs)
    const start = Math.ceil((now.getHours() * 60 + now.getMinutes() + 30) / 5) * 5
    for (let step = 0; step < 288; step++) {
        const minuteOfDay = ((start + step * 5 - 5) % 1435) + 5
        const busy = busyGates(timetable, name, minuteOfDay)
        const gate = GATES.find(g => !busy[g])
        if (gate && !slotProblem(timetable, { name, minuteOfDay, gate }, nowMs)) return { minuteOfDay, gate }
    }
    return { minuteOfDay: 12 * 60, gate: 1 }
}

// The Schedule loop screen: add a city to the departure timetable, and move or remove the ones already on it.
// `onChange` is called after every change so the board can redraw.
// initialCity (optional): open straight onto that city - to add its departure, or to move it if it already has one. Used by
// the city card; the Terminal Board opens the modal without it.
export default function ScheduleModal({ purchasedCities, terminalName, incomeMultiplier = () => 1, onChange = () => {}, onClose, initialCity }) {
    const [bodyFade] = useScrollFade()
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const home = purchasedCities[0]
    const [version, setVersion] = useState(0)
    const timetable = readTimetable().filter(e => purchasedCities.some(c => c.name === e.name))
    const open = unscheduledCities(purchasedCities, timetable).sort((x, y) => x.name.localeCompare(y.name))
    const startEntry = initialCity ? timetable.find(e => e.name === initialCity) : null   // already scheduled: start by moving it
    const startCity = startEntry ? startEntry.name : (initialCity && open.some(c => c.name === initialCity) ? initialCity : (open[0]?.name || ''))
    const [editing, setEditing] = useState(() => startEntry ? startEntry.name : null)   // the city being moved, or null when adding
    const [cityPick, setCity] = useState(() => startCity)
    const [slot, setSlot] = useState(() => startEntry ? { minuteOfDay: startEntry.minuteOfDay, gate: startEntry.gate } : suggestSlot(timetable, startCity))
    // This city's loop number, picked from your shared pool (see loopCodes.js) - prefilled with the first
    // one that's free at the suggested time (editable, as a pick-from-the-list, not a free-text number,
    // before it's saved - and it stays reactive to the Departs time, since a number busy at one time of
    // day can be free at another, see setMinuteOfDay below).
    const [loopNumber, setLoopNumber] = useState(() => {
        if (startEntry) return Number.isFinite(startEntry.loopNumber) ? startEntry.loopNumber : (availableLoopNumbers(timetable, startEntry.name, startEntry.minuteOfDay, purchasedCities)[0] ?? null)
        if (!startCity) return null
        const initialSlot = suggestSlot(timetable, startCity)
        return availableLoopNumbers(timetable, startCity, initialSlot.minuteOfDay, purchasedCities)[0] ?? null
    })
    // The city being added. When the one picked is no longer on offer (the form was hidden because every city was
    // scheduled, then one was removed), the first city on offer is the one the form shows, so it is the one used.
    const city = editing ? editing : (open.some(c => c.name === cityPick) ? cityPick : (open[0]?.name || ''))
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    // Which of the five ScrollSelect dropdowns above is open, if any - lifted here so opening one closes any
    // other, and so one Escape closes just the dropdown rather than the whole Schedule panel.
    const [openSelect, setOpenSelect] = useState(null)
    useEscapeToClose(() => setOpenSelect(null), openSelect !== null)
    void version

    const hour = Math.floor(slot.minuteOfDay / 60), minute = slot.minuteOfDay % 60
    const busy = busyGates(timetable, city, slot.minuteOfDay)
    const problem = city ? slotProblem(timetable, { name: city, ...slot }) : null
    const preview = city ? previewLoop(home.name, city, slot.minuteOfDay) : null
    // The estimate with the player's boosts on it (upgrades, line levels, the only-city-in-its-country bonus, Global Events, Founders' Hall), so it
    // agrees with what the city's card says once it's scheduled; before this it was always the unboosted figure
    const cityObj = city ? purchasedCities.find(c => c.name === city) : null
    const boost = cityObj ? incomeMultiplier(cityObj) : 1
    const tooSoonToday = city && entryTimestamp({ hour, minute }, Date.now()) - Date.now() < MIN_LEAD * 60000
    const formVisible = editing !== null || open.length > 0
    const loopPool = getDeparturePool(purchasedCities)
    const loopBusy = city ? busyLoopNumbers(timetable, city, slot.minuteOfDay, home.name) : {}
    const loopError = !city ? null
        : loopPool.length === 0 ? 'No loop numbers are free yet.'
        : (!loopPool.includes(loopNumber) || loopBusy[loopNumber]) ? 'Pick a free loop number from your list.'
        : null

    // Today's real departures, which the timetable rows below report on. They can differ from the timetable: a delay
    // moves a loop later, and a loop added or moved too late for today only starts tomorrow (today's board is written
    // at midnight, so for a moment after it the board is worked out from the timetable instead, as it will be written).
    const nowMs = Date.now()
    const boardKey = departuresKey(nowMs)
    const todaysBoard = localStorage.getItem(boardKey) !== null ? readSchedule(boardKey) : departuresForDay(purchasedCities, nowMs)

    const refresh = () => { setVersion(v => v + 1); onChange() }
    // Changing the time may land on a gate that is busy then: move to one that is free. A loop number is
    // busy only while its trip overlaps another one's (see busyLoopNumbers), so it can free up or clash
    // differently at a different time of day too - the same move-to-a-free-one applies to it.
    const setMinuteOfDay = minuteOfDay => {
        const takenGates = busyGates(timetable, city, minuteOfDay)
        setSlot(s => ({ minuteOfDay, gate: takenGates[s.gate] ? (GATES.find(g => !takenGates[g]) ?? s.gate) : s.gate }))
        const freeNumbers = availableLoopNumbers(timetable, city, minuteOfDay, purchasedCities)
        setLoopNumber(n => (freeNumbers.includes(n) ? n : (freeNumbers[0] ?? n)))
        setError(''); setNotice('')
    }
    const chooseCity = name => {
        setCity(name)
        const newSlot = suggestSlot(timetable, name)
        setSlot(newSlot)
        setLoopNumber(availableLoopNumbers(timetable, name, newSlot.minuteOfDay, purchasedCities)[0] ?? null)
        setError(''); setNotice('')
    }
    const resetForm = () => {
        const nextTimetable = readTimetable()
        const next = unscheduledCities(purchasedCities, nextTimetable).sort((x, y) => x.name.localeCompare(y.name))
        setEditing(null)
        setCity(next[0]?.name || '')
        const newSlot = suggestSlot(nextTimetable, next[0]?.name || '')
        setSlot(newSlot)
        setLoopNumber(next[0] ? (availableLoopNumbers(nextTimetable, next[0].name, newSlot.minuteOfDay, purchasedCities)[0] ?? null) : null)
    }
    // Adding, moving or taking off a loop moves things under the pointer: the next city comes into the form, and the rows
    // below one taken off move up. The rest of a double-click mustn't add that city too, or take off the next row.
    const changeGuard = useDoubleClickGuard()
    const submit = () => {
        if (changeGuard.tooSoon()) return
        playClickSound2()
        const wasAdd = !editing
        const result = saveSlot({ name: city, ...slot, loopNumber }, purchasedCities)
        if (!result.ok) { setError(result.error); return }
        const verb = editing ? 'Moved' : 'Scheduled'
        // A move that can't start today leaves today's loop where it was, if it's still to leave: said, so it isn't a surprise
        const stillToday = !result.today && readSchedule(departuresKey(Date.now())).find(e => e.name === city && entryTimestamp(e, Date.now()) > Date.now())
        setNotice(`${verb} ${city} to ${timeString(slot.minuteOfDay)}, Gate ${slot.gate}. ${result.today ? 'It leaves today.' : stillToday ? `It starts tomorrow; today's ${stillToday.time} loop still runs.` : 'It starts tomorrow.'}`)
        setError('')
        // A newly added loop gets its own little flap, like the board's columns flipping to show it -
        // whichever column (SCHEDULED, or the gate if it's leaving soon enough to show one already).
        if (wasAdd && localStorage.getItem('splitFlap') !== 'false') playSplitFlapShort()
        changeGuard.shown()
        resetForm()
        refresh()
    }
    const startEdit = entry => {
        if (changeGuard.tooSoon()) return
        playClickSound2()
        setEditing(entry.name); setCity(entry.name)
        setSlot({ minuteOfDay: entry.minuteOfDay, gate: entry.gate })
        // Its own current number stays on offer to it (availableLoopNumbers never excludes a city's own pick)
        setLoopNumber(Number.isFinite(entry.loopNumber) ? entry.loopNumber : (availableLoopNumbers(timetable, entry.name, entry.minuteOfDay, purchasedCities)[0] ?? null))
        setError(''); setNotice('')
    }
    const remove = entry => {
        if (changeGuard.tooSoon()) return
        playClickSound2()
        removeSlot(entry.name, purchasedCities)
        changeGuard.shown()
        // The form starts over when it was moving this city, and also when it had nothing to offer (every city was on the
        // timetable, so it was hidden with no loop number): otherwise the city just taken off came back into a form with
        // an empty Loop No. and Add to timetable greyed out
        if (editing === entry.name || !formVisible || loopNumber === null) resetForm()
        setNotice(`${entry.name} is off the timetable.`)
        refresh()
    }

    return (
        <div className="sched-overlay" onClick={onClose}>
            {/* --sched-city-ch: the longest city name this panel can ever list, so the City box is one width however the list shrinks */}
            <div
                className="sched-panel"
                style={{ '--sched-city-ch': Math.max(8, ...purchasedCities.map(c => c.name.length)) }}
                onClick={e => e.stopPropagation()}
                // The open list is portalled onto <body>, so it isn't a DOM descendant of its own .sched-select -
                // without checking for it too, a mousedown on an option closed the dropdown before its click could
                // ever land, and nothing was selectable.
                onMouseDown={e => { if (openSelect && !e.target.closest('.sched-select') && !e.target.closest('.sched-select-list')) setOpenSelect(null) }}
                role="dialog"
                aria-label="Schedule loop"
            >
                <div className="sched-header">
                    <span className="sched-title">Schedule departures</span>
                    <button className="sched-close" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }} aria-label="Close"><img src={closeIcon} alt="" className="modal-close-icon" /></button>
                </div>
                <div className="sched-body" ref={bodyFade}>
                    <p className="sched-intro">
                        Each city can depart once a day. Different gates can share a time, but a gate needs 30 minutes between loops, and a loop
                        number is free again only once that loop has arrived, come back and been serviced. The timetable repeats daily at no
                        extra cost, though passenger numbers and income vary.
                    </p>

                    {formVisible ? (
                        <div className="sched-form">
                            <div className="sched-form-title">{editing ? `Move ${editing}` : 'Add a loop'}</div>
                            <div className="sched-fields">
                                <label className="sched-field sched-field-city">
                                    <span>City</span>
                                    <ScrollSelect
                                        className="sched-select-city"
                                        value={city}
                                        disabled={editing !== null}
                                        options={(editing ? [{ name: editing }] : open).map(c => ({ value: c.name, label: c.name }))}
                                        onChange={chooseCity}
                                        open={openSelect === 'city'}
                                        onToggle={() => setOpenSelect(s => (s === 'city' ? null : 'city'))}
                                        ariaLabel="City"
                                    />
                                </label>
                                <label className="sched-field sched-field-time">
                                    <span>Departs</span>
                                    <span className="sched-time">
                                        <ScrollSelect
                                            className="sched-select-time"
                                            value={hour}
                                            options={HOURS.map(h => ({ value: h, label: String(h).padStart(2, '0') }))}
                                            onChange={h => setMinuteOfDay(Number(h) * 60 + minute)}
                                            open={openSelect === 'hour'}
                                            onToggle={() => setOpenSelect(s => (s === 'hour' ? null : 'hour'))}
                                            ariaLabel="Hour"
                                        />
                                        :
                                        <ScrollSelect
                                            className="sched-select-time"
                                            value={minute}
                                            options={MINUTES.map(m => ({ value: m, label: String(m).padStart(2, '0') }))}
                                            onChange={m => setMinuteOfDay(hour * 60 + Number(m))}
                                            open={openSelect === 'minute'}
                                            onToggle={() => setOpenSelect(s => (s === 'minute' ? null : 'minute'))}
                                            ariaLabel="Minute"
                                        />
                                    </span>
                                </label>
                                <label className="sched-field sched-field-gate">
                                    <span>Gate</span>
                                    <ScrollSelect
                                        className="sched-select-gate"
                                        value={slot.gate}
                                        options={GATES.map(g => ({ value: g, label: `Gate ${g}${busy[g] ? ` (busy: ${busy[g]})` : ''}`, disabled: !!busy[g] }))}
                                        onChange={g => { setSlot(s => ({ ...s, gate: Number(g) })); setError(''); setNotice('') }}
                                        open={openSelect === 'gate'}
                                        onToggle={() => setOpenSelect(s => (s === 'gate' ? null : 'gate'))}
                                        ariaLabel="Gate"
                                    />
                                </label>
                                <label className="sched-field sched-field-loop">
                                    <span>Loop No.</span>
                                    <span className="sched-loopno">
                                        <span className="sched-loopno-prefix">{mechanicalLoopCode(terminalName)}</span>
                                        <ScrollSelect
                                            className="sched-select-loop"
                                            value={loopNumber ?? ''}
                                            options={loopPool.map(n => ({ value: n, label: `${String(n).padStart(3, '0')}${loopBusy[n] ? ` (busy: ${loopBusy[n]})` : ''}`, disabled: !!loopBusy[n] }))}
                                            onChange={n => { setLoopNumber(Number(n)); setError(''); setNotice('') }}
                                            open={openSelect === 'loop'}
                                            onToggle={() => setOpenSelect(s => (s === 'loop' ? null : 'loop'))}
                                            ariaLabel="Loop number"
                                        />
                                    </span>
                                </label>
                            </div>

                            {preview && (
                                <div className="sched-preview">
                                    <div><span>Should arrive</span><b>{preview.arriveClock}{preview.nextDay ? ' (next day)' : ''}</b><em>{formatDuration(preview.durationMin * 60000)} trip, not counting delays</em></div>
                                    <div><span>Expected passengers</span><b>about {preview.passengers.toLocaleString('en-GB')}{preview.capacity ? ` / ${preview.capacity.toLocaleString('en-GB')}` : ''}</b><em>{preview.band} · {Math.round(preview.capacityPercent)}% capacity</em></div>
                                    {Number.isFinite(preview.estimatedDailyIncome) && (
                                        <div><span>Estimated income</span><b style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><span>about</span><span style={{ display: 'inline-flex', alignItems: 'center' }}><img src={cashIcon} alt="£" className="cash-icon" style={{ width: '14px', height: '14px', border: 'none', borderRadius: '0', marginRight: '2px' }} />{formatPerHour(preview.estimatedDailyIncome * boost)}/hr</span></b><em>{boost > 1.001 ? 'with its current boosts' : boost < 0.999 ? 'with its Global Event' : 'no boosts yet'}</em></div>
                                    )}
                                </div>
                            )}

                            <div className="sched-actions">
                                <button className="sched-btn sched-btn-primary" disabled={!!problem || !!loopError} onMouseEnter={() => playHoverSound()} onClick={submit}>
                                    {editing ? 'Save move' : 'Add to timetable'}
                                </button>
                                {editing && (
                                    <button className="sched-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); resetForm(); setError('') }}>Cancel</button>
                                )}
                                {/* The one message slot: an error, else the "too soon" hint, else the confirmation of what was just
                                    done. It lives in the button row, which is the same height whether there is a message or not, so
                                    nothing below it ever moves when one appears or goes. */}
                                {(() => {
                                    const isError = !!(error || problem || loopError)
                                    const text = error || problem || loopError || (tooSoonToday ? "That's too soon for today, so this loop starts tomorrow." : '') || notice
                                    const kind = isError ? 'sched-error' : (tooSoonToday ? 'sched-hint' : 'sched-notice')
                                    return text ? <span className={`sched-msg ${kind}`} onMouseEnter={e => tip.enterIfCut(e, 'msg')} onMouseLeave={tip.leave}>{text}{tip.show('msg', text)}</span> : null
                                })()}
                            </div>
                        </div>
                    ) : (
                        <p className="sched-done">Every connected city has a departure. No more departures may be added.</p>
                    )}
                    {!formVisible && notice && <p className="sched-notice">{notice}</p>}

                    <div className="sched-list-title">Timetable ({timetable.length})</div>
                    {timetable.length === 0 ? (
                        <p className="sched-empty">Nothing is scheduled yet, so no loops will leave.</p>
                    ) : (
                        <ul className="sched-list">
                            {timetable.map(e => {
                                // This slot's loop on today's board (a delayed one keeps the time it was timetabled for as
                                // originalTime). Without one, the slot only starts tomorrow, so the row is about tomorrow's
                                // loop - it never says a loop left today, or when it landed, from the timetable alone.
                                const today = todaysBoard.find(t => t.name === e.name && (t.originalTime || t.time) === timeString(e.minuteOfDay))
                                const p = previewLoop(home.name, e.name, e.minuteOfDay, today ? nowMs : shiftDays(nowMs, 1))
                                const departTs = today ? entryTimestamp(today, nowMs) : null
                                const arriveTs = today ? departTs + entryDuration(today, 'departure', home.name, nowMs) * 60000 : p.arriveTs
                                const left = !!today && departTs <= nowMs
                                const arrived = arriveTs <= nowMs
                                const passengers = today ? entryPassengers('departure', nowMs, today) : p.passengers
                                // Moved to a time already gone today: today's loop still leaves at its old time
                                const oldToday = !today && todaysBoard.find(t => t.name === e.name && entryTimestamp(t, nowMs) > nowMs)
                                const status = !today ? (oldToday ? `starts tomorrow; today's leaves at ${oldToday.time}` : 'starts tomorrow')
                                    : left ? (today.delayed ? `left today at ${today.time}` : 'left today')
                                    : today.delayed ? `delayed to ${today.time}` : null
                                return (
                                    <li key={e.name} className={`sched-row${editing === e.name ? ' sched-row-editing' : ''}`}>
                                        <span className="sched-row-time">{timeString(e.minuteOfDay)}</span>
                                        <span className="sched-row-city">{e.name}{status && <small> · {status}</small>}</span>
                                        <span className="sched-row-detail">{loopCode(e.name, 'departure', purchasedCities, terminalName, e.loopNumber)} · Gate {e.gate} · {arrived ? 'arrived' : 'arrives'} {formatClock(arriveTs)} · {Number.isFinite(passengers) ? passengers.toLocaleString('en-GB') : passengers} passengers {left ? (arrived ? 'carried' : 'onboard') : 'expected'}</span>
                                        <span className="sched-row-actions">
                                            <button className="sched-btn sched-btn-small" onMouseEnter={() => playHoverSound()} onClick={() => startEdit(e)}>Move</button>
                                            <button className="sched-btn sched-btn-small sched-btn-danger" onMouseEnter={() => playHoverSound()} onClick={() => remove(e)}>Remove</button>
                                        </span>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    )
}
