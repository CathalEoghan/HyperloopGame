import { useState, useEffect, useRef } from 'react'
import cityThumbnails from '../data/cityThumbnails.js'
import cityImages from '../data/cityImages.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import { SplashBackdrop, Wordmark, SplashProgress, EnterButton } from './Splash.jsx'
import './ConstructionScreen.css'
import { EARLY_TIPS } from '../utils/tips.js'
import { withCashIcon } from '../utils/cashText.js'

// The beginner tips, from the same list as the tips bar and the loading screen
const TIPS = EARLY_TIPS
// How long the first city takes to build (ConstructionManager.startTutorialConstruction), for the bar when the city
// doesn't carry its own finish time
const BUILD_MS = 10 * 1000
// What's being done, in order: each step is ticked off as the bar passes its share
const STEPS = [
    (city) => `Surveying the route to ${city}`,
    () => 'Laying the track',
    () => 'Pressurising the tube',
    () => 'Opening the gates',
]

// A new terminal being built in its first city. terminalName is what the player has just called it.
function ConstructionScreen({ city, terminalName, isComplete, onEnter }) {
    const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * TIPS.length))
    const [tipVisible, setTipVisible] = useState(true)
    const [fading, setFading] = useState(false)
    // The building's progress, from the city's own finish time (or from when this screen opened)
    const [openedAt] = useState(() => Date.now())
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        if (isComplete) return
        const id = setInterval(() => setNow(Date.now()), 150)
        return () => clearInterval(id)
    }, [isComplete])
    const finishAt = city.finishTime || openedAt + BUILD_MS
    const share = isComplete ? 1 : Math.max(0, Math.min(0.98, 1 - (finishAt - now) / BUILD_MS))
    const step = isComplete ? STEPS.length : Math.min(STEPS.length - 1, Math.floor(share * STEPS.length))

    useEffect(() => {
        let fadeTimer = null
        const interval = setInterval(() => {
            setTipVisible(false)
            fadeTimer = setTimeout(() => {
                setTipIndex(i => (i + 1) % TIPS.length)
                setTipVisible(true)
            }, 600)
        }, 4000)
        return () => { clearInterval(interval); clearTimeout(fadeTimer) }
    }, [])

    // A double-click must not enter twice, which played the opening sound twice (bug #173)
    const enteredRef = useRef(false)
    const handleEnter = () => {
        if (!isComplete || enteredRef.current) return
        enteredRef.current = true
        setFading(true)
        setTimeout(onEnter, 500)
    }

    // Space or Enter enters too, once the prompt is showing (a held key repeating, or a browser shortcut, doesn't count)
    const enterRef = useRef(null)
    useEffect(() => { enterRef.current = handleEnter })
    useEffect(() => {
        const onKey = (e) => {
            if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
            e.preventDefault()
            enterRef.current?.()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    const name = terminalName && terminalName !== 'Hyperloop Empire' ? terminalName : 'your terminal'
    const flag = countryFlags[city.country]

    return (
        <div
            className={`construction-screen ${fading ? 'construction-fading' : ''} ${isComplete ? 'construction-clickable' : ''}`}
            onClick={handleEnter}
        >
            <SplashBackdrop />
            <div className="construction-main">
                <Wordmark small />
                <div className="splash-panel construction-panel">
                    {/* The city: its photo, name and flag, and something to read about it while it's built */}
                    <figure className="construction-city">
                        <img
                            className={`construction-city-img ${isComplete ? 'construction-img-ready' : ''}`}
                            src={cityThumbnails[city.name] || cityImages[city.name]}
                            alt={city.name}
                        />
                        <figcaption className="construction-caption">
                            {flag && <img className="construction-flag" src={flagSrc(flag)} alt="" />}
                            <span>{city.name}, {city.country}</span>
                        </figcaption>
                        {city.fact && (
                            <p className="construction-fact"><b>Did you know?</b> {city.fact}</p>
                        )}
                    </figure>
                    <div className="construction-side">
                        {isComplete ? (
                            <>
                                <h2 className="construction-title">{city.name} is ready!</h2>
                                <p className="construction-subtitle">{name === 'your terminal' ? 'Your terminal' : name} is open for business.</p>
                            </>
                        ) : (
                            <>
                                <h2 className="construction-title">
                                    Building {name} in {city.name}
                                    <span className="construction-dots"><span>.</span><span>.</span><span>.</span></span>
                                </h2>
                                <p className="construction-subtitle">Connecting {city.name} to the hyperloop network</p>
                            </>
                        )}
                        <ol className="construction-steps">
                            {STEPS.map((text, i) => (
                                <li key={i} className={i < step ? 'construction-step-done' : i === step ? 'construction-step-now' : ''}>
                                    <span className="construction-step-mark" aria-hidden="true">{i < step ? '✓' : ''}</span>
                                    {text(city.name)}
                                </li>
                            ))}
                        </ol>
                        <SplashProgress progress={share * 100} status={isComplete ? 'Construction complete' : `${Math.round(share * 100)}%`} done={isComplete} />
                        {isComplete && <EnterButton />}
                    </div>
                </div>
            </div>
            {/* In normal document flow (not absolutely positioned over the text above), so the ready state's
                extra button can never land underneath it (bug #185). */}
            <div className={`construction-tip ${tipVisible ? 'tip-visible' : 'tip-hidden'}`}>
                <span className="construction-tip-label">TIP</span>
                <span className="construction-tip-text">{withCashIcon(TIPS[tipIndex])}</span>
            </div>
        </div>
    )
}

export default ConstructionScreen
