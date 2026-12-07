import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { allCities } from '../../../CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { cityZoomPicture } from '../data/cityZoom.js'
import {
    QUESTION_REP, QUESTION_SECONDS, PICTURE_QUESTION_SECONDS, MAP_SECONDS, MAP_CLOSE_KM, MAP_NEAR_KM, MAX_REP,
    quizCities, makeMeeting, startingView, distanceKm, mapReputation, verdict, countryName, loadMeeting, saveMeeting,
} from '../utils/pressMeeting.js'
import {
    playClickSound2, playHoverSound, playRequestDoneSound, playRequestFailedSound, playClockTicking, stopClockTicking, CLOCK_TICKING_SECONDS,
} from '../utils/sound.js'
import MapQuizGlobe from './MapQuizGlobe.jsx'
import { reduceMotion } from '../utils/reduceMotion.js'
import reputationIcon from '../assets/misc/reputation.png'

const formatKm = (km) => `${Math.round(km).toLocaleString()} km`

// The large flags for "What country is represented by this flag?", each its own file, downloaded only when it shows
const LARGE_FLAGS = Object.fromEntries(Object.entries(import.meta.glob('../assets/flags-large/*.png', { eager: true, import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace('.png', ''), url]))

// The clock on a question: how many milliseconds are left, counted from `startedAt` (saved with the meeting, so a reload
// doesn't give the time back). Null until the clock has started.
function useTimeLeft(startedAt, seconds, running) {
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        if (!startedAt || !running) return
        const id = setInterval(() => setNow(Date.now()), 100)
        return () => clearInterval(id)
    }, [startedAt, running])
    return startedAt ? Math.max(0, Math.min(seconds * 1000, seconds * 1000 - (now - startedAt))) : null
}
// The ticking clock over a question's last seconds, stopped the moment it's answered, skipped or runs out
function useClockTicking(running, msLeft) {
    const ticking = useRef(false)
    useEffect(() => {
        const due = running && msLeft != null && msLeft > 0 && msLeft <= CLOCK_TICKING_SECONDS * 1000
        if (due && !ticking.current) { ticking.current = true; playClockTicking(msLeft / 1000) }
        if (!due && ticking.current && (!running || msLeft <= 0)) { ticking.current = false; stopClockTicking() }
    }, [running, msLeft])
    useEffect(() => () => { if (ticking.current) stopClockTicking() }, [])
}
// "0:07"
const clockText = (msLeft, seconds) => `0:${String(msLeft == null ? seconds : Math.ceil(msLeft / 1000)).padStart(2, '0')}`

// "Lima, Cusco and Arequipa", or the first three "and more"
function listCities(names) {
    if (names.length === 1) return names[0]
    if (names.length <= 3) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    return `${names.slice(0, 3).join(', ')} and more`
}

// The daily press conference, in the Daily Bonus popup (see utils/pressMeeting.js). The meeting is saved after every answer,
// so a reload carries on where it was. onEarnRep adds Reputation as each answer is given; onDone goes back to the bonus.
export default function PressMeeting({ onEarnRep, onDone }) {
    const cities = useMemo(() => quizCities(allCities, cityCoordinates, { photos: cityThumbnails, flags: countryFlags }), [])
    const byName = useMemo(() => Object.fromEntries(cities.map(c => [c.name, c])), [cities])
    const [meeting, setMeeting] = useState(() => {
        const saved = loadMeeting()
        // A saved meeting carries on, unless one of its cities has since gone from the game
        if (saved?.questions?.length === 5 && saved.questions.every(q => !q.city || byName[q.city]) && saved.questions.every(q => q.kind !== 'flag' || LARGE_FLAGS[q.flag])) return saved
        const fresh = makeMeeting(cities)
        saveMeeting(fresh)
        return fresh
    })
    const update = (next) => { saveMeeting(next); setMeeting(next) }

    // The question on screen: the first unanswered one, or the last answered one while its result shows
    const showing = meeting.reviewing ?? (meeting.answers.length >= 5 ? 5 : meeting.answers.length)
    const earned = meeting.answers.reduce((sum, a) => sum + (a?.rep || 0), 0)

    if (showing >= 5) {
        return (
            <div className="pm pm-summary">
                <p className="daily-login-heading">DAILY PRESS CONFERENCE</p>
                <div className="pm-summary-total">
                    <img src={reputationIcon} alt="" />
                    <span>+{earned} Reputation</span>
                </div>
                <p className="pm-summary-of">out of {MAX_REP}</p>
                <p className="pm-verdict">{verdict(earned)}</p>
                <button className="daily-login-collect" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); update({ ...meeting, done: true }); onDone(earned) }}>
                    Back to your bonus
                </button>
            </div>
        )
    }

    const question = meeting.questions[showing]
    const answer = meeting.answers[showing]
    const next = () => { playClickSound2(); update({ ...meeting, reviewing: undefined }) }

    if (question.kind === 'map') {
        return <MapQuestion key={showing} question={question} answer={answer} target={byName[question.city]} meeting={meeting} update={update} onEarnRep={onEarnRep} onNext={next} />
    }

    return <ChoiceQuestion key={showing} index={showing} question={question} answer={answer} city={byName[question.city]} cities={cities} meeting={meeting} update={update} onEarnRep={onEarnRep} onNext={next} />
}

// One of the four questions: pick an answer (or skip) within 10 seconds (15 for a photo or flag). The clock starts when the
// question shows, or once its picture has loaded.
function ChoiceQuestion({ index, question, answer, city, cities, meeting, update, onEarnRep, onNext }) {
    const hasPicture = question.kind === 'photo' || question.kind === 'flag'
    const startedAt = meeting.clock?.index === index ? meeting.clock.at : null
    const startClock = () => { if (!startedAt && !answer) update({ ...meeting, clock: { index, at: Date.now() } }) }
    useEffect(() => { if (!hasPicture) startClock() }, [])   // eslint-disable-line react-hooks/exhaustive-deps
    const seconds = hasPicture ? PICTURE_QUESTION_SECONDS : QUESTION_SECONDS
    const msLeft = useTimeLeft(startedAt, seconds, !answer)
    useClockTicking(!answer, msLeft)

    const settle = (result) => {
        const answers = [...meeting.answers]
        answers[index] = result
        update({ ...meeting, answers, reviewing: index })
    }
    const choose = (option) => {
        if (answer) return
        const correct = option === question.answer
        const rep = correct ? QUESTION_REP : 0
        if (correct) { playRequestDoneSound(); onEarnRep(rep) } else playRequestFailedSound()
        settle({ choice: option, correct, rep })
    }
    const skip = () => {
        playClickSound2()
        settle({ choice: null, correct: false, rep: 0, skipped: true })
    }
    // Out of time: no answer, and no Reputation
    const settleRef = useRef(settle)
    useEffect(() => { settleRef.current = settle })
    useEffect(() => {
        if (answer || msLeft !== 0) return
        playRequestFailedSound()
        settleRef.current({ choice: null, correct: false, rep: 0, timedOut: true })
    }, [msLeft, answer])

    // Where the city in question really is, said after the answer (for a flag, the country's cities in the game)
    let fact = ''
    if (question.kind === 'flag') {
        const home = cities.filter(c => c.country === question.country).map(c => c.name)
        fact = `This is the flag of ${countryName(question.country)}${home.length ? `, home to ${listCities(home)}` : ''}.`
    } else if (city) {
        fact = `${city.name} is in ${countryName(city.country)}, in ${city.continent}, in the ${city.lat >= 0 ? 'Northern' : 'Southern'} Hemisphere.`
    }
    const timer = <div className={`pm-timer pm-timer-small${msLeft != null && msLeft <= 3000 ? ' pm-timer-low' : ''}`}>{clockText(msLeft, seconds)}</div>

    return (
        <div className="pm">
            <p className="daily-login-heading">DAILY PRESS CONFERENCE</p>
            <div className="pm-head-row">
                <p className="pm-progress">Question {index + 1} of 5</p>
                {!answer && timer}
            </div>
            <h2 className="pm-question">{question.text}</h2>
            {question.kind === 'photo' && (
                <ZoomablePicture className="pm-photo" src={cityThumbnails[question.city]} zoomSrc={cityZoomPicture(question.city)} onLoad={startClock} timer={!answer && timer} title={question.text} />
            )}
            {question.kind === 'flag' && (
                <ZoomablePicture className="pm-flag" src={LARGE_FLAGS[question.flag]} zoomSrc={LARGE_FLAGS[question.flag]} onLoad={startClock} timer={!answer && timer} title={question.text} />
            )}
            <div className={`pm-options${question.options.length === 2 ? ' pm-options-two' : ''}`}>
                {question.options.map(option => {
                    const state = !answer ? '' : option === question.answer ? ' pm-option-right' : option === answer.choice ? ' pm-option-wrong' : ' pm-option-faded'
                    return (
                        <button
                            key={option}
                            className={`pm-option${state}`}
                            disabled={!!answer}
                            onMouseEnter={() => { if (!answer) playHoverSound() }}
                            onClick={() => choose(option)}
                        >
                            {option}
                        </button>
                    )
                })}
            </div>
            {answer ? (
                <>
                    <p className={`pm-result${answer.correct ? ' pm-result-right' : ''}`}>
                        {answer.correct ? <>Correct! <span className="pm-rep pm-rep-after">+{QUESTION_REP} <img src={reputationIcon} alt="Reputation" /></span></>
                            : answer.skipped ? 'Skipped.'
                            : answer.timedOut ? `Out of time: the answer is ${question.answer}.`
                            : `Not quite: the answer is ${question.answer}.`}
                    </p>
                    <p className="pm-fact">{fact}</p>
                    <button className="daily-login-collect" onMouseEnter={() => playHoverSound()} onClick={onNext}>
                        {index === 3 ? 'Bonus question' : 'Next question'}
                    </button>
                </>
            ) : (
                <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={skip}>Skip this question</button>
            )}
        </div>
    )
}

// A question's picture (a city's photo or a flag). Clicking it opens it large over the whole screen, where the wheel, a
// pinch or a double-click zooms in and dragging looks around; the clock keeps running (shown there too). `zoomSrc` is a
// sharper copy, swapped in once it has loaded.
function ZoomablePicture({ className, src, zoomSrc, onLoad, timer, title }) {
    // Opened while the question was on ('before') or after it was answered ('after'). One opened before closes by itself
    // when the question is answered or runs out, so the result shows.
    const [openFor, setOpenFor] = useState(null)
    const answered = !timer
    const open = openFor === 'after' || (openFor === 'before' && !answered)
    const setOpen = (on) => setOpenFor(on ? (answered ? 'after' : 'before') : null)
    return (
        <>
            <button
                type="button"
                className={`pm-picture ${className}-frame`}
                onMouseEnter={() => playHoverSound()}
                onClick={() => { playClickSound2(); setOpen(true) }}
                aria-label="Zoom in on the picture"
            >
                <img className={className} src={src} alt="" onLoad={onLoad} onError={onLoad} draggable={false} />
                <span className="pm-picture-zoom" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
                    Zoom
                </span>
            </button>
            {open && createPortal(<PictureZoom src={src} zoomSrc={zoomSrc} timer={timer} title={title} onClose={() => setOpen(false)} />, document.body)}
        </>
    )
}

const MAX_ZOOM = 3   // past this the pictures are only blurrier, not more detailed
function PictureZoom({ src, zoomSrc, timer, title, onClose }) {
    const [sharp, setSharp] = useState(false)
    const [view, setView] = useState({ scale: 1, x: 0, y: 0 })
    const imgRef = useRef(null)
    const pointers = useRef(new Map())
    const pinch = useRef(null)

    useEffect(() => {
        if (!zoomSrc || zoomSrc === src) return
        const img = new Image()
        img.onload = () => setSharp(true)
        img.src = zoomSrc
    }, [zoomSrc, src])
    // Escape goes back to the question (and nothing else: it's caught before anything behind can act on it)
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose() } }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
    }, [onClose])

    // Keeps the picture covering its frame: it can't be dragged off past its edges
    const clamp = (next) => {
        const img = imgRef.current
        if (!img) return next
        const scale = Math.min(MAX_ZOOM, Math.max(1, next.scale))
        const maxX = (img.offsetWidth * (scale - 1)) / 2
        const maxY = (img.offsetHeight * (scale - 1)) / 2
        return { scale, x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) }
    }
    // Zooms by `factor` about a point on screen, so what's under the cursor (or between the fingers) stays put
    const zoomAt = (factor, clientX, clientY) => setView(v => {
        const rect = imgRef.current.parentElement.getBoundingClientRect()
        const cx = clientX - (rect.left + rect.width / 2)
        const cy = clientY - (rect.top + rect.height / 2)
        const scale = Math.min(MAX_ZOOM, Math.max(1, v.scale * factor))
        const k = scale / v.scale
        return clamp({ scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k })
    })

    const onWheel = (e) => { zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY) }
    const onPointerDown = (e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId)
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()]
            pinch.current = Math.hypot(a.x - b.x, a.y - b.y)
        }
    }
    const onPointerMove = (e) => {
        const last = pointers.current.get(e.pointerId)
        if (!last) return
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = [...pointers.current.values()]
            const gap = Math.hypot(a.x - b.x, a.y - b.y)
            zoomAt(gap / pinch.current, (a.x + b.x) / 2, (a.y + b.y) / 2)
            pinch.current = gap
            return
        }
        const dx = e.clientX - last.x, dy = e.clientY - last.y
        setView(v => clamp({ ...v, x: v.x + dx, y: v.y + dy }))
    }
    const onPointerUp = (e) => {
        pointers.current.delete(e.pointerId)
        if (pointers.current.size < 2) pinch.current = null
    }
    const onDoubleClick = (e) => {
        if (view.scale > 1.05) setView({ scale: 1, x: 0, y: 0 })
        else zoomAt(2.5, e.clientX, e.clientY)
    }
    const step = (factor) => {
        const rect = imgRef.current.parentElement.getBoundingClientRect()
        zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2)
    }

    return (
        <div className="pm-zoom" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
            <div className="pm-zoom-bar">
                <p className="pm-zoom-title">{title}</p>
                {timer}
            </div>
            <div
                className={`pm-zoom-stage${view.scale > 1 ? ' pm-zoom-stage-zoomed' : ''}`}
                onWheel={onWheel}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onDoubleClick={onDoubleClick}
            >
                <img
                    ref={imgRef}
                    src={sharp ? zoomSrc : src}
                    alt=""
                    draggable={false}
                    style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
                />
            </div>
            <div className="pm-zoom-controls">
                <button type="button" className="pm-zoom-btn" onClick={() => step(1 / 1.6)} disabled={view.scale <= 1} aria-label="Zoom out">−</button>
                <span className="pm-zoom-level">{Math.round(view.scale * 100)}%</span>
                <button type="button" className="pm-zoom-btn" onClick={() => step(1.6)} disabled={view.scale >= MAX_ZOOM} aria-label="Zoom in">+</button>
                <button type="button" className="pm-zoom-back" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Back to the question</button>
            </div>
            <p className="pm-zoom-hint">Scroll, pinch or double-click to zoom; drag to look around. Esc goes back.</p>
        </div>
    )
}

// "Find <city> on the map!": drop a pin within 30 seconds, then see how close it was
function MapQuestion({ question, answer, target, meeting, update, onEarnRep, onNext }) {
    const [guess, setGuess] = useState(null)
    const startedAt = meeting.mapStartedAt
    const msLeft = useTimeLeft(startedAt, MAP_SECONDS, !answer)
    useClockTicking(!answer, msLeft)
    const start = useMemo(() => question.start || startingView(target), [question, target])

    // The clock starts once the globe has its picture, not while it loads
    const onReady = () => {
        if (!meeting.mapStartedAt) update({ ...meeting, mapStartedAt: Date.now() })
    }
    const finish = (pin, skipped = false) => {
        if (answer) return
        const km = pin ? distanceKm(pin, target) : null
        const rep = skipped ? 0 : mapReputation(km)
        if (rep > 0) { playRequestDoneSound(); onEarnRep(rep) } else if (!skipped) playRequestFailedSound()
        const answers = [...meeting.answers]
        answers[4] = { guess: pin, km, rep, skipped, timedOut: !skipped && !pin }
        update({ ...meeting, answers, reviewing: 4 })
    }
    // Out of time: the pin where it is counts, or no answer
    const finishRef = useRef(finish)
    useEffect(() => { finishRef.current = finish })
    useEffect(() => {
        if (!answer && msLeft === 0) finishRef.current(guess)
    }, [msLeft, answer, guess])

    // With Reduce Motion the globe jumps to show the answer instead of gliding there
    const reveal = useMemo(() => (answer ? { target, guess: answer.guess, instant: reduceMotion() } : null), [answer, target])

    let result = null
    if (answer) {
        result = answer.skipped ? 'Skipped.'
            : answer.km == null ? "Out of time, and no pin on the map."
            : `${formatKm(answer.km)} away${answer.rep > 0 ? '' : ': no Reputation this time'}`
    }

    return (
        <div className="pm pm-map">
            <div className="pm-map-head">
                <div>
                    <p className="daily-login-heading pm-map-heading">DAILY PRESS CONFERENCE · BONUS QUESTION</p>
                    <h2 className="pm-question">{question.text}</h2>
                </div>
                {!answer && <div className={`pm-timer${msLeft != null && msLeft <= 10000 ? ' pm-timer-low' : ''}`}>{clockText(msLeft, MAP_SECONDS)}</div>}
            </div>
            <MapQuizGlobe start={start} guess={answer ? answer.guess : guess} reveal={reveal} onGuess={setGuess} onReady={onReady} disabled={!!answer} />
            {answer ? (
                <div className="pm-map-foot">
                    <p className={`pm-result${answer.rep > 0 ? ' pm-result-right' : ''}`}>
                        {result}
                        {answer.rep > 0 && <span className="pm-rep pm-rep-after">+{answer.rep} <img src={reputationIcon} alt="Reputation" /></span>}
                    </p>
                    <p className="pm-fact"><span className="pm-key pm-key-green" /> {target.name} <span className="pm-key pm-key-red" /> your pin</p>
                    <button className="daily-login-collect pm-map-next" onMouseEnter={() => playHoverSound()} onClick={onNext}>See how you did</button>
                </div>
            ) : (
                <div className="pm-map-foot">
                    <p className="pm-hint">Drag to turn the globe, scroll to zoom, and click to drop your pin. Within {MAP_CLOSE_KM} km earns 10 Reputation, within {MAP_NEAR_KM} km earns 5.</p>
                    <div className="pm-map-buttons">
                        <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); finish(null, true) }}>Skip</button>
                        <button
                            className={`daily-login-collect pm-map-confirm${guess ? '' : ' pm-map-confirm-off'}`}
                            disabled={!guess}
                            onMouseEnter={() => { if (guess) playHoverSound() }}
                            onClick={() => { playClickSound2(); finish(guess) }}
                        >
                            Confirm pin
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
