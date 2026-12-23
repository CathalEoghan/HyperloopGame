import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import cityThumbnails from '../data/cityThumbnails.js'
import COUNTRY_OUTLINES from '../data/countryOutlines.json'
import { cityZoomPicture } from '../data/cityZoom.js'
import {
    QUESTION_REP, QUESTION_SECONDS, MAP_SECONDS, MAP_REP_BEST, MAX_REP, questionSeconds,
    startingView, distanceKm, mapReputation, mapBands, inUnit, distanceText, bandLabel, reactionFor, countryName, saveMeeting, meetingStarted,
} from '../utils/pressMeeting.js'
import {
    playClickSound2, playHoverSound, playRequestDoneSound, playRequestFailedSound, playClockTicking, stopClockTicking, CLOCK_TICKING_SECONDS,
    playPressPhotosSound, playPressReactionSound,
} from '../utils/sound.js'
import MapQuizGlobe from './MapQuizGlobe.jsx'
import { reduceMotion } from '../utils/reduceMotion.js'
import { cameraFlashesOn } from '../utils/cameraFlashes.js'
import { avatarSrc } from '../utils/pressAvatars.js'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { getDistanceUnit } from '../utils/units.js'
import reputationIcon from '../assets/misc/reputation.png'
import pressIcon from '../assets/achievement-logos-thumb/pressChampion.webp'

// The journalists' faces on the summary, from best to worst (see reactionFor in utils/pressMeeting.js)
import overjoyedFace from '../assets/misc/overjoyed.png'
import happyFace from '../assets/misc/happy.png'
import pleasedFace from '../assets/misc/smile.png'
import mehFace from '../assets/misc/meh.png'
import unhappyFace from '../assets/misc/unhappy.png'
const FACES = {
    overjoyed: [overjoyedFace, 'Overjoyed'],
    happy: [happyFace, 'Happy'],
    pleased: [pleasedFace, 'Pleased'],
    meh: [mehFace, 'Unimpressed'],
    unhappy: [unhappyFace, 'Unhappy'],
}


// The large flags for the flag questions (utils/pressPreload.js downloads the ones a press conference uses beforehand)
import { LARGE_FLAGS, pressCities, prepareMeeting } from '../utils/pressPreload.js'

// The clock on a question: how many milliseconds are left, counted from `startedAt` (saved with the meeting, so a reload
// doesn't give the time back). Null until the clock has started.
// Intimidating Aura (a Layer 4 Prestige upgrade): the press wait longer for the Manager, so every question's time is doubled
const timeFactor = () => (PrestigeManager.owns('intimidatingAura') ? PRESTIGE_VALUES.intimidatingAuraTime : 1)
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
// "0:07", or "1:00" for a minute (Intimidating Aura's doubled map question)
const clockText = (msLeft, seconds) => {
    const s = msLeft == null ? seconds : Math.ceil(msLeft / 1000)
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// "Lima, Cusco and Arequipa", or the first three "and more"
function listCities(names) {
    if (names.length === 1) return names[0]
    if (names.length <= 3) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    return `${names.slice(0, 3).join(', ')} and more`
}

// The daily press conference, in the Daily Bonus popup (see utils/pressMeeting.js). The meeting is saved after every answer,
// so a reload carries on where it was. onEarnRep adds Reputation as each answer is given; onDone goes back to the bonus once
// it's over, onLeave goes back from its intro without starting.
// live: the player is in the game (not still on the Loading screen, behind which this can already be showing after a reload),
// so a question's clock doesn't start, nor its ticking play, until they can see it
export default function PressMeeting({ onEarnRep, onDone, onLeave, live = true, stats = null }) {
    const cities = pressCities()
    const byName = useMemo(() => Object.fromEntries(cities.map(c => [c.name, c])), [cities])
    // Usually picked (and its pictures downloaded) already, while the game was loading: utils/pressPreload.js. A saved
    // meeting carries on, unless one of its cities has since gone from the game
    const [meeting, setMeeting] = useState(prepareMeeting)
    const update = (next) => { saveMeeting(next); setMeeting(next) }
    // Counts up each time the player moves on from a question, setting off the camera flashes once for it. Kept here, not
    // in the question, so they carry on over the next question (or the front page) rather than vanishing with this one
    const [flashKey, setFlashKey] = useState(0)
    const flashes = flashKey > 0 && <CameraFlashes key={flashKey} />

    // The question on screen: the first unanswered one, or the last answered one while its result shows
    const showing = meeting.reviewing ?? (meeting.answers.length >= 5 ? 5 : meeting.answers.length)

    // First the intro, which says what's coming; nothing is timed until Start
    if (!meetingStarted(meeting)) {
        return <Intro live={live} onStart={() => { playClickSound2(); update({ ...meeting, started: true }) }} onLeave={onLeave && (() => { playClickSound2(); onLeave() })} />
    }

    if (showing >= 5) return <>{flashes}<Summary meeting={meeting} live={live} stats={stats} onReacted={() => update({ ...meeting, reacted: true })} onBack={(earned) => { playClickSound2(); update({ ...meeting, done: true }); onDone(earned, meeting.answers[4] || null) }} /></>

    const question = meeting.questions[showing]
    const answer = meeting.answers[showing]
    // The press take their photos after every answer, as the player moves on
    const next = () => {
        playClickSound2(); playPressPhotosSound()
        if (cameraFlashesOn()) setFlashKey(k => k + 1)
        update({ ...meeting, reviewing: undefined })
    }

    if (question.kind === 'map') {
        return <>{flashes}<MapQuestion key={showing} question={question} answer={answer} target={byName[question.city]} meeting={meeting} update={update} onEarnRep={onEarnRep} onNext={next} live={live} /></>
    }

    return <>{flashes}<ChoiceQuestion key={showing} index={showing} question={question} answer={answer} city={byName[question.city]} cities={cities} meeting={meeting} update={update} onEarnRep={onEarnRep} onNext={next} live={live} /></>
}

const earnedSoFar = (meeting) => meeting.answers.reduce((sum, a) => sum + (a?.rep || 0), 0)

// Each screen shows up where the last one's button was clicked: the rest of a double-click on Start, "Next question" or
// "See how you did" mustn't land on this screen's buttons too and skip or answer a question before it's been seen
function useArrivalGuard() {
    const { shown, tooSoon } = useDoubleClickGuard()
    useEffect(() => { shown() }, [shown])
    return tooSoon
}

// Before the first question: what's coming, and Start (or Enter) when ready. The clocks wait for it.
function Intro({ live, onStart, onLeave }) {
    // Once only: Enter and a click together mustn't start it twice
    const startedRef = useRef(false)
    const start = () => { if (startedRef.current) return; startedRef.current = true; onStart() }
    // Escape is the same as "Not yet: back to your bonus" (nothing has started, so there's nothing to lose)
    useQuizKeys((key) => { if (key === 'Enter') { start(); return true } if (key === 'Escape' && onLeave) { onLeave(); return true } return false }, live)
    const tooSoon = useArrivalGuard()
    return (
        <div className="pm pm-intro">
            <Studio />
            <img className="pm-intro-icon" src={pressIcon} alt="" />
            <h2 className="pm-intro-title">Is your geography up to it?</h2>
            {/* The questions aren't the journalists' own: they test the world knowledge the press conference calls for */}
            <p className="pm-intro-sub">Running a worldwide network means knowing the world! Can you convince the press?</p>
            <ul className="pm-intro-rules">
                <li><b>4 quick questions</b><span>{QUESTION_SECONDS * timeFactor()} seconds each, longer with a picture or a fact to read{timeFactor() > 1 ? ' (doubled by Intimidating Aura)' : ''} · +{QUESTION_REP} <img src={reputationIcon} alt="Reputation" /> for each right answer</span></li>
                <li><b>A bonus map question</b><span>{MAP_SECONDS * timeFactor()} seconds to find a city · up to +{MAP_REP_BEST} <img src={reputationIcon} alt="Reputation" /></span></li>
            </ul>
            <p className="pm-intro-max">Up to <b>{MAX_REP}</b> <img src={reputationIcon} alt="Reputation" /> to win today</p>
            <button className="daily-login-collect pm-next" onMouseEnter={() => playHoverSound()} onClick={() => { if (!tooSoon()) start() }}>
                Start the press conference <Kbd>Enter</Kbd>
            </button>
            {onLeave && <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={() => { if (!tooSoon()) onLeave() }}>Not yet: back to your bonus</button>}
        </div>
    )
}

// The strip along the top of every question: five segments for the five questions (green for Reputation won, red for a
// wrong answer or running out of time, grey for a skip, outlined for the one on screen), what's been won so far, and the
// clock (stopped where it was once the question is answered)
// `gain`: Reputation the answer on screen has just won, shown rising off the total (and the total gives a little bump)
function QuizHead({ meeting, index, clock, gain = 0 }) {
    const earned = earnedSoFar(meeting)
    return (
        <div className="pm-head-row">
            <div className="pm-progress-wrap">
                <div className="pm-dots" aria-hidden="true">
                    {meeting.questions.map((q, i) => {
                        const a = meeting.answers[i]
                        const state = a ? (a.rep > 0 ? ' pm-dot-right' : a.skipped ? ' pm-dot-skipped' : ' pm-dot-wrong') : i === index ? ' pm-dot-current' : ''
                        return <span key={i} className={`pm-dot${q.kind === 'map' ? ' pm-dot-bonus' : ''}${state}`} />
                    })}
                </div>
                <span className="pm-progress">{index === 4 ? 'Bonus question' : `Question ${index + 1} of 5`}</span>
            </div>
            <div className="pm-head-right">
                <span key={earned} className={`pm-sofar${earned > 0 ? '' : ' pm-sofar-none'}${gain > 0 ? ' pm-sofar-bump' : ''}`} title="Reputation won so far">
                    +{earned} <img src={reputationIcon} alt="Reputation so far" />
                    {gain > 0 && <span className="pm-sofar-gain" aria-hidden="true">+{gain}</span>}
                </span>
                {clock}
            </div>
        </div>
    )
}

// The band across the top of the press conference, like a TV news lower-third: a red LIVE badge and the title, with today's date
const todayLine = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
function Studio() {
    return (
        <div className="pm-studio">
            <span className="pm-live"><span className="pm-live-dot" aria-hidden="true" />LIVE</span>
            <span className="pm-studio-title">Daily Press Conference</span>
            <span className="pm-studio-date">{todayLine()}</span>
        </div>
    )
}

// The journalist asking: their own question about the network, in a speech bubble (data/pressReporters.js). The quiz question
// under it is the knowledge needed to answer them, not what they said. A press conference saved before reporters were added
// has none, and shows just the question as before. Their face comes from utils/pressAvatars.js.
function Reporter({ reporter, compact = false }) {
    if (!reporter) return null
    return (
        <div className={`pm-reporter${compact ? ' pm-reporter-compact' : ''}`}>
            <img className="pm-reporter-avatar" src={avatarSrc(reporter)} alt="" aria-hidden="true" draggable="false" />
            <div className="pm-reporter-bubble">
                <span className="pm-reporter-who"><b>{reporter.name}</b> · {reporter.outlet}</span>
                <p className="pm-reporter-line">“{reporter.line}”</p>
            </div>
        </div>
    )
}
// Over the quiz question, when a reporter asked: says the question is what you need to know, not what they said
const NeedToKnow = ({ reporter }) => (reporter ? <span className="pm-need">To answer, you need to know</span> : null)

// A country's outline (data/countryOutlines.json), in the theme's colour with a dark edge, for the "Which country is this?"
// question and its row on the front page
function CountryOutline({ country, className }) {
    const d = COUNTRY_OUTLINES[country]
    if (!d) return null
    return (
        <div className={className} role="img" aria-label="A country's outline">
            <svg viewBox="-2 -2 104 104" aria-hidden="true">
                <path d={d} fillRule="evenodd" />
            </svg>
        </div>
    )
}

// The press's cameras going off as the player moves on from a question, with the shutters heard then (Next question, or See
// how you did). Kept safe for photosensitive players whatever the setting: five small, soft glints on the dark backdrop
// (never the whole screen), each fading out in about a third of a second, FLASH_GAP_MS apart, so never more than three in
// any one second, the limit in the accessibility guidelines (WCAG 2.3.1). None at all with Reduce Motion or with Camera
// Flashes switched off in Settings (utils/cameraFlashes.js).
const FLASH_COUNT = 5
const FLASH_GAP_MS = 360
function CameraFlashes() {
    // Either side of the popup, where the photographers stand, left and right in turn, somewhere between a fifth and three
    // quarters of the way down. (Drawn inside the popup they were white on cream and hardly showed.)
    const [spots] = useState(() => Array.from({ length: FLASH_COUNT }, (_, i) => ({
        left: `${i % 2 === 0 ? 4 + Math.random() * 13 : 83 + Math.random() * 13}vw`,
        top: `${20 + Math.random() * 55}vh`,
        delay: `${i * FLASH_GAP_MS}ms`,
    })))
    return createPortal(
        <div className="pm-flashes" aria-hidden="true">
            {spots.map((s, i) => <span key={i} className="pm-flash" style={{ left: s.left, top: s.top, animationDelay: s.delay }} />)}
        </div>,
        document.body,
    )
}

// The clock as a number, and as a bar along the top edge of the popup that drains as time runs out. Near the end they warn
// in two steps: from `warnMs` the numbers and the bar turn red, and from `lowMs` the clock fills red and pulses each second
// (a question: 5 and 3 seconds left; the map: 10 and 5). Both stop where they were once the question is answered.
function Clock({ msLeft, seconds, warnMs, lowMs, stoppedAt }) {
    const stopped = stoppedAt !== undefined
    const left = stopped ? stoppedAt : msLeft
    const low = left != null && left <= lowMs
    const warn = !low && left != null && left <= warnMs
    return (
        <div className={`pm-timer pm-timer-small${low ? ' pm-timer-low' : ''}${warn ? ' pm-timer-warn' : ''}${stopped ? ' pm-timer-stopped' : ''}`}>
            {stopped && stoppedAt == null ? '–:––' : clockText(left, seconds)}
        </div>
    )
}
function TimeBar({ msLeft, seconds, warnMs, stoppedAt }) {
    const stopped = stoppedAt !== undefined
    const left = stopped ? (stoppedAt ?? 0) : msLeft
    const share = left == null ? 1 : Math.max(0, Math.min(1, left / (seconds * 1000)))
    return (
        <div className={`pm-timebar${left != null && left <= warnMs ? ' pm-timebar-low' : ''}${stopped ? ' pm-timebar-stopped' : ''}`} aria-hidden="true">
            <div className="pm-timebar-fill" style={{ transform: `scaleX(${share})` }} />
        </div>
    )
}

// The keyboard: keys for a question's options ("1" to "4", or "T" and "F" for true or false; "1" and "2" work there too),
// and the keys from `extra` ({ key: action }). Not while typing somewhere, and a held key doesn't repeat. Enter is left to a
// focused button, which already clicks itself. Not while `live` is false: the quiz can be waiting behind the Loading screen
// after a reload, and the Enter that leaves that screen mustn't also answer a question or close the summary.
function useQuizKeys(handler, live = true) {
    const ref = useRef(handler)
    const liveRef = useRef(live)
    useEffect(() => { ref.current = handler; liveRef.current = live })
    useEffect(() => {
        const onKey = (e) => {
            if (!liveRef.current || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
            if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable="true"]')) return
            if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.closest('button')) return
            if (ref.current(e.key.length === 1 ? e.key.toLowerCase() : e.key)) e.preventDefault()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])
}
// The key shown on each option: 1 to 4, or T and F
const optionKeys = (options) => (options.length === 2 && options[0] === 'True' ? ['t', 'f'] : options.map((_, i) => String(i + 1)))
const Kbd = ({ children }) => <kbd className="pm-kbd" aria-hidden="true">{children}</kbd>

// One of the four questions: pick an answer (or skip) within 15 seconds (20 for a photo, flag or map of pins, 25 for a fact
// to read). The clock starts when the question shows, or once its picture or map has loaded.
function ChoiceQuestion({ index, question, answer, city, cities, meeting, update, onEarnRep, onNext, live }) {
    const hasPicture = question.kind === 'photo' || question.kind === 'flag'
    const isPins = question.kind === 'pins'
    const startedAt = meeting.clock?.index === index ? meeting.clock.at : null
    // The clock starts once the question can be seen: the player is in the game and, for a photo, flag or map, it has loaded
    const [pictureShown, setPictureShown] = useState(!hasPicture && !isPins)
    // The map of pins couldn't be drawn here: the question can only be skipped
    const [mapFailed, setMapFailed] = useState(false)
    useEffect(() => {
        if (live && pictureShown && !startedAt && !answer) update({ ...meeting, clock: { index, at: Date.now() } })
    }, [live, pictureShown])   // eslint-disable-line react-hooks/exhaustive-deps
    const seconds = questionSeconds(question) * timeFactor()
    const msLeft = useTimeLeft(startedAt, seconds, !answer)
    useClockTicking(!answer && live, msLeft)

    // The picture opened large: while the question was on ('before', closed again by an answer) or after ('after')
    const [zoomFor, setZoomFor] = useState(null)
    const zoomOpen = zoomFor === 'after' || (zoomFor === 'before' && !answer)
    const setZoom = (on) => { if (on) playClickSound2(); setZoomFor(on ? (answer ? 'after' : 'before') : null) }


    // Answered already: a second key or click in the same moment (before the screen has caught up) mustn't count again,
    // which would pay the Reputation twice
    const settledRef = useRef(!!answer)
    const settle = (result) => {
        settledRef.current = true
        const answers = [...meeting.answers]
        answers[index] = { ...result, msLeft: result.timedOut ? 0 : msLeft }
        update({ ...meeting, answers, reviewing: index })
    }
    const choose = (option) => {
        if (answer || settledRef.current) return
        const correct = option === question.answer
        const rep = correct ? QUESTION_REP : 0
        if (correct) { playRequestDoneSound(); onEarnRep(rep) } else playRequestFailedSound()
        settle({ choice: option, correct, rep })
    }
    const skip = () => {
        if (answer || settledRef.current) return
        playClickSound2()
        settle({ choice: null, correct: false, rep: 0, skipped: true })
    }
    // Out of time: no answer, and no Reputation
    const settleRef = useRef(settle)
    useEffect(() => { settleRef.current = settle })
    useEffect(() => {
        if (answer || settledRef.current || msLeft !== 0) return
        playRequestFailedSound()
        settleRef.current({ choice: null, correct: false, rep: 0, timedOut: true })
    }, [msLeft, answer])

    const tooSoon = useArrivalGuard()
    const keys = optionKeys(question.options)
    useQuizKeys((key) => {
        if (key === 'z' && hasPicture) { setZoom(!zoomOpen); return true }
        if (answer) {
            if (key === 'Enter') { onNext(); return true }
            return false
        }
        if (mapFailed) return false
        const i = keys.indexOf(key)
        const n = keys[0] === 't' ? ['1', '2'].indexOf(key) : -1
        if (i >= 0 || n >= 0) { choose(question.options[i >= 0 ? i : n]); return true }
        if (key === 's') { skip(); return true }
        return false
    }, live)

    // Where the city in question really is, said after the answer (for a flag, the country's cities in the game)
    let fact = ''
    if (question.fact) {
        fact = question.fact   // made with the question: the latitudes, distances or populations behind the answer
    } else if (question.kind === 'flag' || question.kind === 'outline') {
        const home = cities.filter(c => c.country === question.country).map(c => c.name)
        fact = `This is ${question.kind === 'flag' ? 'the flag' : 'the outline'} of ${countryName(question.country)}${home.length ? `, home to ${listCities(home)}` : ''}.`
    } else if (city) {
        fact = `${city.name} is in ${countryName(city.country)}, in ${city.continent}, in the ${city.lat >= 0 ? 'Northern' : 'Southern'} Hemisphere.`
    }
    const timing = { msLeft, seconds, warnMs: 5000, lowMs: 3000, stoppedAt: answer ? (answer.msLeft ?? null) : undefined }
    const clock = <Clock {...timing} />
    const tone = !answer ? '' : answer.correct ? 'right' : answer.skipped ? 'skipped' : 'wrong'

    return (
        <div className="pm">
            <TimeBar {...timing} />
            <Studio />
            <QuizHead meeting={meeting} index={index} clock={clock} gain={answer?.rep || 0} />
            <Reporter reporter={question.reporter} />
            <NeedToKnow reporter={question.reporter} />
            <h2 className={`pm-question${question.reporter ? ' pm-question-asked' : ''}`}>{question.text}</h2>
            {question.kind === 'photo' && (
                <ZoomablePicture className="pm-photo" src={cityThumbnails[question.city]} zoomSrc={cityZoomPicture(question.city)} onLoad={() => setPictureShown(true)} clock={!answer && clock} title={question.text} open={zoomOpen} onOpen={() => { if (!tooSoon()) setZoom(true) }} onClose={() => setZoom(false)} />
            )}
            {question.kind === 'flag' && (
                <ZoomablePicture className="pm-flag" src={LARGE_FLAGS[question.flag]} zoomSrc={LARGE_FLAGS[question.flag]} onLoad={() => setPictureShown(true)} clock={!answer && clock} title={question.text} open={zoomOpen} onOpen={() => { if (!tooSoon()) setZoom(true) }} onClose={() => setZoom(false)} />
            )}
            {question.kind === 'outline' && <CountryOutline country={question.outline} className="pm-outline" />}
            {question.quote && <blockquote className="pm-quote">{question.quote}</blockquote>}
            {isPins && (
                <div className="pm-pins-map">
                    <MapQuizGlobe
                        start={question.start}
                        markers={question.pins.map((p, i) => ({
                            ...p,
                            text: answer ? `${i + 1} · ${p.name}` : String(i + 1),
                            tone: !answer ? 'number' : p.name === question.answer ? 'right' : p.name === answer.choice ? 'wrong' : 'faded',
                        }))}
                        disabled
                        hint={answer ? null : 'Drag to turn · scroll to zoom'}
                        onReady={() => setPictureShown(true)}
                        // No clock when the map can't be drawn (as for the map question): the question can only be skipped,
                        // so it waits for that instead of running out of time
                        onFail={() => setMapFailed(true)}
                    />
                </div>
            )}
            <div className={`pm-options${question.options.length === 2 ? ' pm-options-two' : ''}${question.optionFlags ? ' pm-options-flags' : ''}`}>
                {question.options.map((option, i) => {
                    const state = !answer ? '' : option === question.answer ? ' pm-option-right' : option === answer.choice ? ' pm-option-wrong' : ' pm-option-faded'
                    return (
                        <button
                            key={option}
                            className={`pm-option${question.optionFlags ? ' pm-option-flag' : ''}${state}`}
                            disabled={!!answer || mapFailed}
                            onMouseEnter={() => { if (!answer) playHoverSound() }}
                            onClick={() => { if (!tooSoon()) choose(option) }}
                        >
                            {!answer && <Kbd>{keys[i].toUpperCase()}</Kbd>}
                            {/* After the answer, a mark as well as the colour: a tick on the right one, a cross on a wrong pick */}
                            {answer && option === question.answer && <span className="pm-option-mark" aria-label="Right answer">✓</span>}
                            {answer && option !== question.answer && option === answer.choice && <span className="pm-option-mark" aria-label="Your answer, wrong">✗</span>}
                            {/* "Which flag matches this city?": the options are flags, named once the question is answered */}
                            {question.optionFlags ? (
                                <>
                                    <img className="pm-option-flag-img" src={LARGE_FLAGS[question.optionFlags[option]]} alt={answer ? '' : option} draggable={false} />
                                    {answer && <span className="pm-option-flag-name">{option}</span>}
                                </>
                            ) : isPins ? (answer ? `Pin ${i + 1} · ${option}` : `Pin ${i + 1}`) : option}
                        </button>
                    )
                })}
            </div>
            {answer ? (
                <>
                    <div className={`pm-feedback pm-feedback-${tone}`}>
                        <p className="pm-result">
                            {answer.correct ? <>Correct! <span className="pm-rep pm-rep-after">+{QUESTION_REP} <img src={reputationIcon} alt="Reputation" /></span></>
                                : answer.skipped ? `Skipped. The answer is ${question.answer}.`
                                : answer.timedOut ? `Out of time! The answer is ${question.answer}.`
                                : `Not quite. The answer is ${question.answer}.`}
                        </p>
                        <p className="pm-fact">{fact}</p>
                    </div>
                    <button className="daily-login-collect pm-next" onMouseEnter={() => playHoverSound()} onClick={onNext}>
                        {index === 3 ? 'Bonus question' : 'Next question'} <Kbd>Enter</Kbd>
                    </button>
                </>
            ) : (
                <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={() => { if (!tooSoon()) skip() }}>Skip this question <Kbd>S</Kbd></button>
            )}
        </div>
    )
}

// A question's picture (a city's photo or a flag). Clicking it (or Z) opens it large over the whole screen, where the
// wheel, a pinch or a double-click zooms in and dragging looks around; the clock keeps running (shown there too).
// `zoomSrc` is a sharper copy, swapped in once it has loaded.
function ZoomablePicture({ className, src, zoomSrc, onLoad, clock, title, open, onOpen, onClose }) {
    return (
        <>
            <button
                type="button"
                className={`pm-picture ${className}-frame`}
                onMouseEnter={() => playHoverSound()}
                onClick={onOpen}
                aria-label="Zoom in on the picture"
            >
                <img className={className} src={src} alt="" onLoad={onLoad} onError={onLoad} draggable={false} />
                <span className="pm-picture-zoom" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
                    Zoom <Kbd>Z</Kbd>
                </span>
            </button>
            {open && createPortal(<PictureZoom src={src} zoomSrc={zoomSrc} timer={clock} title={title} onClose={onClose} />, document.body)}
        </>
    )
}

// The end: the total, what the journalists made of it, and how each question went
// The press conference's place in the player's record, for the summary's last line: "Your 3rd press conference · 1 perfect
// score". `stats` are the lifetime counts before this one (it's counted once the player leaves the summary).
const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]) }
function recordLine(stats, earned) {
    if (!stats) return null
    const nth = (stats.attended || 0) + 1
    const perfect = (stats.perfect || 0) + (earned >= MAX_REP ? 1 : 0)
    return `Your ${ordinal(nth)} press conference${perfect > 0 ? ` · ${perfect} perfect score${perfect === 1 ? '' : 's'} so far` : ''}`
}

// The map row's band, e.g. "within 500 km" or "within 300 miles"
const bandText = (km, unit) => {
    const bands = mapBands(unit)
    const band = bands.find(([within]) => inUnit(km, unit) <= within)
    return band ? `within ${bandLabel(band[0], unit)}` : `over ${bandLabel(bands[bands.length - 1][0], unit)}`
}

function Summary({ meeting, onBack, onReacted, live, stats }) {
    const earned = earnedSoFar(meeting)
    // Seeded by the day's questions, so the headline differs from day to day but stays put when the page is reopened
    const reaction = reactionFor(earned, meeting.questions.map(q => q.text).join('|'))
    // The room reacts once, as the front page comes up: applause down to sniggering (and not again after a reload)
    const reactedRef = useRef(!!meeting.reacted)
    useEffect(() => {
        if (!live || reactedRef.current) return
        reactedRef.current = true
        playPressReactionSound(reaction.face)
        onReacted?.()
    }, [live]) // eslint-disable-line react-hooks/exhaustive-deps
    const [faceSrc, faceName] = FACES[reaction.face]
    // Once only: a double click (or Enter as well as a click) mustn't count the press conference twice for the achievements
    const leftRef = useRef(false)
    const back = () => { if (leftRef.current) return; leftRef.current = true; onBack(earned) }
    useQuizKeys((key) => { if (key === 'Enter') { back(); return true } return false }, live)
    const tooSoon = useArrivalGuard()
    return (
        <div className="pm pm-summary pm-paper">
            {/* Tomorrow's front page: the masthead, a headline and subheading that depend on the score */}
            <div className="pm-paper-masthead">
                <span className="pm-paper-name">The Daily Loop</span>
                <span className="pm-paper-meta"><span>{todayLine()}</span><span>Morning edition</span><span>Free to passengers</span></span>
            </div>
            <h2 className="pm-paper-headline">{reaction.headline}</h2>
            <div className="pm-paper-lead">
                <img className="pm-face" src={faceSrc} alt={`The journalists: ${faceName}`} title={`The journalists: ${faceName}`} />
                <div className="pm-paper-lead-text">
                    <p className="pm-verdict">{reaction.verdict}</p>
                    <div className="pm-summary-total">
                        <img src={reputationIcon} alt="" />
                        <span>+{earned} Reputation</span>
                        <span className="pm-summary-of">out of {MAX_REP}</span>
                    </div>
                </div>
                {earned >= MAX_REP && <span className="pm-perfect">Perfect!</span>}
            </div>
            <p className="pm-paper-section">How the Manager answered</p>
            <ol className="pm-breakdown">
                {meeting.questions.map((q, i) => {
                    const a = meeting.answers[i] || {}
                    const tone = a.rep > 0 ? 'right' : a.skipped ? 'skipped' : 'wrong'
                    let detail
                    if (q.kind === 'map') {
                        // In the unit it was scored in (an answer from before miles were offered was scored in km)
                        const unit = a.unit === 'mi' ? 'mi' : 'km'
                        detail = a.skipped ? 'Skipped' : a.km == null ? 'Out of time, no pin' : `${distanceText(a.km, unit)} away (${bandText(a.km, unit)})`
                    } else {
                        // A right answer on its own; otherwise what was said, then the answer, labelled
                        const said = a.skipped ? 'Skipped' : a.timedOut ? 'Out of time' : a.correct ? null : `Manager said ${a.choice}`
                        detail = said ? <>{said} · Answer: <b>{q.answer}</b></> : <b>{q.answer}</b>
                    }
                    // The photo or flag the question showed, small, to jog the memory
                    const thumb = q.kind === 'photo' ? cityThumbnails[q.city] : q.kind === 'flag' ? LARGE_FLAGS[q.flag] : null
                    const outline = q.kind === 'outline' && COUNTRY_OUTLINES[q.outline]
                    return (
                        <li key={i} className={`pm-breakdown-row pm-breakdown-${tone}`}>
                            <span className="pm-breakdown-mark" aria-label={tone === 'right' ? 'Right' : tone === 'skipped' ? 'Skipped' : 'Wrong'}>
                                {tone === 'right' ? '✓' : tone === 'skipped' ? '–' : '✗'}
                            </span>
                            {thumb && <img className={`pm-breakdown-thumb${q.kind === 'flag' ? ' pm-breakdown-thumb-flag' : ''}`} src={thumb} alt="" />}
                            {outline && <CountryOutline country={q.outline} className="pm-breakdown-thumb pm-breakdown-thumb-outline" />}
                            <span className="pm-breakdown-text">
                                {/* A fact question names a little of its fact, to tell it apart */}
                                <span className="pm-breakdown-q">{q.quote ? `${q.text} “${q.quote.length > 60 ? `${q.quote.slice(0, 57).trimEnd()}…` : q.quote}”` : q.text}</span>
                                <span className="pm-breakdown-a">{detail}</span>
                            </span>
                            <span className="pm-breakdown-rep">{a.rep > 0 ? `+${a.rep}` : '0'}</span>
                        </li>
                    )
                })}
            </ol>
            <button className="daily-login-collect pm-next" onMouseEnter={() => playHoverSound()} onClick={() => { if (!tooSoon()) back() }}>
                Back to your bonus <Kbd>Enter</Kbd>
            </button>
            {recordLine(stats, earned) && <p className="pm-record">{recordLine(stats, earned)}</p>}
        </div>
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
                <button type="button" className="pm-zoom-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); step(1 / 1.6) }} disabled={view.scale <= 1} aria-label="Zoom out">−</button>
                <span className="pm-zoom-level">{Math.round(view.scale * 100)}%</span>
                <button type="button" className="pm-zoom-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); step(1.6) }} disabled={view.scale >= MAX_ZOOM} aria-label="Zoom in">+</button>
                <button type="button" className="pm-zoom-back" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Back to the question</button>
            </div>
            <p className="pm-zoom-hint">Scroll, pinch or double-click to zoom; drag to look around. Esc goes back.</p>
        </div>
    )
}

// How the map question pays (within 50, 100, 500 and 1,000 km, or 30, 60, 300 and 600 miles, or over the last of those). Before the pin is
// dropped, all of them; after it, the one it landed in lit up (`km`: how far off it was, or null for no pin at all, which
// counts as further).
function MapBands({ km, unit }) {
    const bands = mapBands(unit)
    const after = km !== undefined
    const hit = !after ? -1 : km == null ? bands.length : bands.findIndex(([within]) => inUnit(km, unit) <= within)
    const landed = hit === -1 && after ? bands.length : hit
    const chip = (i, label, rep) => (
        <span key={i} className={`pm-chip${landed === i ? ` pm-chip-hit pm-chip-hit-${i < bands.length ? 'close' : 'far'}` : after ? ' pm-chip-dim' : ''}`}>{label} <b>({rep})</b></span>
    )
    return (
        <span className="pm-chips">
            {bands.map(([within, rep], i) => chip(i, bandLabel(within, unit), `+${rep}`))}
            {/* "600+ miles (0)" rather than "Further (0)", which didn't say further than what ("Over 600 miles" wrapped the row) */}
            {chip(bands.length, bandLabel(bands[bands.length - 1][0], unit).replace(' ', '+ '), '0')}
        </span>
    )
}

// "Find <city> on the map!": drop a pin within 30 seconds, then see how close it was
function MapQuestion({ question, answer, target, meeting, update, onEarnRep, onNext, live }) {
    const [guess, setGuess] = useState(null)
    // Miles or km, as Settings shows distances: decided as the question opens, and kept with the answer
    const [unit] = useState(() => (answer?.unit === 'mi' || answer?.unit === 'km' ? answer.unit : getDistanceUnit()))
    const startedAt = meeting.mapStartedAt
    const mapSeconds = MAP_SECONDS * timeFactor()
    const msLeft = useTimeLeft(startedAt, mapSeconds, !answer)
    useClockTicking(!answer && live, msLeft)
    const start = useMemo(() => question.start || startingView(target), [question, target])

    // The clock starts once the globe has its picture and the player is in the game, not while either is still loading.
    // If the globe can't be drawn at all (no WebGL, or the picture won't load), there's no clock: the question can only be skipped.
    const [globe, setGlobe] = useState('loading')   // 'loading', 'ready' or 'failed'
    useEffect(() => {
        if (live && globe === 'ready' && !meeting.mapStartedAt && !answer) update({ ...meeting, mapStartedAt: Date.now() })
    }, [live, globe])   // eslint-disable-line react-hooks/exhaustive-deps
    // As with the other questions, only the first answer counts, however quickly a second one follows
    const finishedRef = useRef(!!answer)
    const finish = (pin, skipped = false) => {
        if (answer || finishedRef.current) return
        finishedRef.current = true
        const km = pin ? distanceKm(pin, target) : null
        const rep = skipped ? 0 : mapReputation(km, unit)
        if (rep > 0) { playRequestDoneSound(); onEarnRep(rep) } else if (!skipped) playRequestFailedSound()
        const answers = [...meeting.answers]
        answers[4] = { guess: pin, km, unit, rep, skipped, timedOut: !skipped && !pin, msLeft: msLeft ?? null }
        update({ ...meeting, answers, reviewing: 4 })
    }
    const confirm = () => { if (guess && !answer) { playClickSound2(); finish(guess) } }
    const skip = () => { if (!answer) { playClickSound2(); finish(null, true) } }
    const tooSoon = useArrivalGuard()
    // Enter drops nothing: it confirms the pin (or, after, goes on); S skips
    useQuizKeys((key) => {
        if (key === 'Enter') { if (answer) onNext(); else confirm(); return true }
        if (key === 's' && !answer) { skip(); return true }
        return false
    }, live)
    // Out of time: the pin where it is counts, or no answer
    const finishRef = useRef(finish)
    useEffect(() => { finishRef.current = finish })
    useEffect(() => {
        if (!answer && msLeft === 0) finishRef.current(guess)
    }, [msLeft, answer, guess])

    // With Reduce Motion the globe jumps to show the answer instead of gliding there
    // The scoring bands, drawn as rings round the answer, with the one the pin landed in picked out
    const reveal = useMemo(() => {
        if (!answer) return null
        const bands = mapBands(unit)
        const rings = bands.map(([within, rep]) => ({ km: unit === 'mi' ? within * 1.609344 : within, label: `+${rep}` }))
        const ringHit = answer.km == null ? -1 : bands.findIndex(([within]) => inUnit(answer.km, unit) <= within)
        return { target, guess: answer.guess, instant: reduceMotion(), rings, ringHit }
    }, [answer, target, unit])

    let result = null
    if (answer) {
        result = answer.skipped ? 'Skipped.'
            : answer.km == null ? "Out of time, and no pin on the map."
            : `${distanceText(answer.km, unit)} away${answer.rep > 0 ? '' : ': no Reputation this time'}`
    }

    const timing = { msLeft, seconds: mapSeconds, warnMs: 10000, lowMs: 5000, stoppedAt: answer ? (answer.msLeft ?? null) : undefined }

    return (
        <div className="pm pm-map">
            <TimeBar {...timing} />
            <Studio />
            <QuizHead meeting={meeting} index={4} clock={<Clock {...timing} />} gain={answer?.rep || 0} />
            <Reporter reporter={question.reporter} compact />
            <h2 className={`pm-question${question.reporter ? ' pm-question-asked' : ''}`}>{question.text}</h2>
            <MapQuizGlobe start={start} guess={answer ? answer.guess : guess} reveal={reveal} onGuess={(pin) => { if (!tooSoon()) setGuess(pin) }} onReady={() => setGlobe('ready')} onFail={() => setGlobe('failed')} disabled={!!answer}
                hint={!answer && !guess ? 'Drag to turn · Scroll to zoom · Click to drop your pin' : null} />
            {answer ? (
                <div className="pm-map-foot">
                    <div className={`pm-feedback pm-feedback-${answer.rep > 0 ? 'right' : answer.skipped ? 'skipped' : 'wrong'}`}>
                        <p className="pm-result">
                            {result}
                            {answer.rep > 0 && <span className="pm-rep pm-rep-after">+{answer.rep} <img src={reputationIcon} alt="Reputation" /></span>}
                        </p>
                        <p className="pm-fact"><span className="pm-key pm-key-green" /> {target.name} <span className="pm-key pm-key-red" /> Your pin</p>
                        {/* Which band the pin landed in */}
                        {!answer.skipped && <MapBands km={answer.km} unit={unit} />}
                    </div>
                    <button className="daily-login-collect pm-map-next" onMouseEnter={() => playHoverSound()} onClick={onNext}>See how you did <Kbd>Enter</Kbd></button>
                </div>
            ) : (
                <div className="pm-map-foot">
                    {/* How it pays (the how-to is on the map itself until the first pin goes down) */}
                    <div className="pm-hint pm-hint-scoring">
                        <span className="pm-scoring-label">Scoring</span>
                        <MapBands unit={unit} />
                    </div>
                    <div className="pm-map-buttons">
                        <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={() => { if (!tooSoon()) skip() }}>Skip <Kbd>S</Kbd></button>
                        <button
                            className={`daily-login-collect pm-map-confirm${guess ? '' : ' pm-map-confirm-off'}`}
                            disabled={!guess}
                            onMouseEnter={() => { if (guess) playHoverSound() }}
                            onClick={() => { if (!tooSoon()) confirm() }}
                        >
                            Confirm pin <Kbd>Enter</Kbd>
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
