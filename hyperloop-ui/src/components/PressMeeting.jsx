import { useEffect, useMemo, useRef, useState } from 'react'
import { allCities } from '../../../CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import {
    QUESTION_REP, MAP_SECONDS, MAP_CLOSE_KM, MAP_NEAR_KM, MAX_REP,
    quizCities, makeMeeting, startingView, distanceKm, mapReputation, verdict, countryName, loadMeeting, saveMeeting,
} from '../utils/pressMeeting.js'
import { playClickSound2, playHoverSound, playRequestDoneSound, playRequestFailedSound } from '../utils/sound.js'
import MapQuizGlobe from './MapQuizGlobe.jsx'
import { reduceMotion } from '../utils/reduceMotion.js'
import reputationIcon from '../assets/misc/reputation.png'

const formatKm = (km) => `${Math.round(km).toLocaleString()} km`

// The large flags for "What country is represented by this flag?", each its own file, downloaded only when it shows
const LARGE_FLAGS = Object.fromEntries(Object.entries(import.meta.glob('../assets/flags-large/*.png', { eager: true, import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace('.png', ''), url]))

// "Lima, Cusco and Arequipa", or the first three "and more"
function listCities(names) {
    if (names.length === 1) return names[0]
    if (names.length <= 3) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    return `${names.slice(0, 3).join(', ')} and more`
}

// The daily press meeting, in the Daily Bonus popup (see utils/pressMeeting.js). The meeting is saved after every answer,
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
                <p className="daily-login-heading">DAILY PRESS MEETING</p>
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

    const city = byName[question.city]
    const choose = (option) => {
        if (answer) return
        const correct = option === question.answer
        const rep = correct ? QUESTION_REP : 0
        if (correct) { playRequestDoneSound(); onEarnRep(rep) } else playRequestFailedSound()
        const answers = [...meeting.answers]
        answers[showing] = { choice: option, correct, rep }
        update({ ...meeting, answers, reviewing: showing })
    }
    const skip = () => {
        playClickSound2()
        const answers = [...meeting.answers]
        answers[showing] = { choice: null, correct: false, rep: 0, skipped: true }
        update({ ...meeting, answers, reviewing: showing })
    }
    // Where the city in question really is, said after the answer (for a flag, the country's cities in the game)
    let fact = ''
    if (question.kind === 'flag') {
        const home = cities.filter(c => c.country === question.country).map(c => c.name)
        fact = `This is the flag of ${countryName(question.country)}${home.length ? `, home to ${listCities(home)}` : ''}.`
    } else if (city) {
        fact = `${city.name} is in ${countryName(city.country)}, in ${city.continent}, in the ${city.lat >= 0 ? 'Northern' : 'Southern'} Hemisphere.`
    }

    return (
        <div className="pm">
            <p className="daily-login-heading">DAILY PRESS MEETING</p>
            <p className="pm-progress">Question {showing + 1} of 5</p>
            <h2 className="pm-question">{question.text}</h2>
            {question.kind === 'photo' && <img className="pm-photo" src={cityThumbnails[question.city]} alt="" />}
            {question.kind === 'flag' && <img className="pm-flag" src={LARGE_FLAGS[question.flag]} alt="" />}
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
                            : answer.skipped ? 'Skipped.' : `Not quite: the answer is ${question.answer}.`}
                    </p>
                    <p className="pm-fact">{fact}</p>
                    <button className="daily-login-collect" onMouseEnter={() => playHoverSound()} onClick={next}>
                        {showing === 3 ? 'Bonus question' : 'Next question'}
                    </button>
                </>
            ) : (
                <button className="pm-skip" onMouseEnter={() => playHoverSound()} onClick={skip}>Skip this question</button>
            )}
        </div>
    )
}

// "Find <city> on the map!": drop a pin within 30 seconds, then see how close it was
function MapQuestion({ question, answer, target, meeting, update, onEarnRep, onNext }) {
    const [guess, setGuess] = useState(null)
    const [now, setNow] = useState(() => Date.now())
    const startedAt = meeting.mapStartedAt
    const left = startedAt ? Math.max(0, MAP_SECONDS - Math.floor((now - startedAt) / 1000)) : MAP_SECONDS
    const start = useMemo(() => question.start || startingView(target), [question, target])

    // The clock starts once the globe has its picture, not while it loads
    const onReady = () => {
        if (!meeting.mapStartedAt) update({ ...meeting, mapStartedAt: Date.now() })
    }
    useEffect(() => {
        if (!startedAt || answer) return
        const id = setInterval(() => setNow(Date.now()), 250)
        return () => clearInterval(id)
    }, [startedAt, answer])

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
        if (startedAt && !answer && left === 0) finishRef.current(guess)
    }, [left, startedAt, answer, guess])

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
                    <p className="daily-login-heading pm-map-heading">DAILY PRESS MEETING · BONUS QUESTION</p>
                    <h2 className="pm-question">{question.text}</h2>
                </div>
                {!answer && <div className={`pm-timer${left <= 10 ? ' pm-timer-low' : ''}`}>{startedAt ? `0:${String(left).padStart(2, '0')}` : '0:30'}</div>}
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
