import { useState, useEffect, useRef } from 'react'
import cityThumbnails from '../data/cityThumbnails.js'
import cityImages from '../data/cityImages.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import { SplashBackdrop, Wordmark, SplashProgress, EnterButton } from './Splash.jsx'
import './ConstructionScreen.css'
import { EARLY_TIPS } from '../utils/tips.js'
import { withCashIcon } from '../utils/cashText.js'
import { warmOpeningAudio } from '../utils/sound.js'
import { preloadImages } from '../utils/imageCache.js'
import cashIcon from '../assets/misc/cash.png'
import clockIcon from '../assets/misc/clock.png'
import reputationIcon from '../assets/misc/reputation.png'
import starIcon from '../assets/misc/star.png'
import departureBoardImg from '../assets/misc/DepartureBoard.jpg'
import hyperloopLogo from '../assets/misc/hyperloop.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import growthIcon from '../assets/misc/growth.png'
import planetEarthIcon from '../assets/misc/planet-earth.png'
import constructionIcon from '../assets/misc/construction.png'

// The beginner tips, from the same list as the tips bar and the loading screen
const TIPS = EARLY_TIPS
// How long the first city takes to build (ConstructionManager.startTutorialConstruction), for the bar when the city
// doesn't carry its own finish time
const BUILD_MS = 10 * 1000
// What's being done, in order: the first four are ticked off as the build's bar passes their share; the last is the
// game itself being prepared behind this screen (the globe built, the first screen's pictures loaded)
const STEPS = [
    (city) => `Surveying the route to ${city}`,
    () => 'Laying the track',
    () => 'Pressurising the tube',
    () => 'Opening the gates',
    () => 'Preparing the globe',
]
const BUILD_STEPS = STEPS.length - 1
// The bar's share for the build; the rest is the preparing, which can't be measured, so the bar eases towards the end
const BUILD_SHARE = 0.85
// The pictures the first screen and the welcome walkthrough show straight away (like the Loading screen's)
const FIRST_SCREEN_IMAGES = [
    cashIcon, clockIcon, reputationIcon, starIcon, departureBoardImg,
    hyperloopLogo, portfolioIcon, growthIcon, planetEarthIcon, constructionIcon,
]

// A new terminal being built in its first city. terminalName is what the player has just called it. Once the city is
// built (isComplete), the game is built behind this screen; globeReady says the globe is done, and only then (and with
// the first screen's pictures loaded, however long that all takes) can it be clicked through, so nothing is left to
// load or build once the player is in.
function ConstructionScreen({ city, terminalName, isComplete, globeReady = true, onEnter }) {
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

    // The first screen's pictures and the opening sound, fetched while the city is built
    const [imagesDone, setImagesDone] = useState(false)
    useEffect(() => {
        let cancelled = false
        warmOpeningAudio()
        preloadImages(FIRST_SCREEN_IMAGES).then(() => { if (!cancelled) setImagesDone(true) })
        return () => { cancelled = true }
    }, [])
    const ready = isComplete && globeReady && imagesDone
    const step = ready ? STEPS.length : isComplete ? BUILD_STEPS : Math.min(BUILD_STEPS - 1, Math.floor(share * BUILD_STEPS))

    // While preparing: the bar keeps moving, more slowly the nearer it gets to the end, so it never looks stuck
    const [prepared, setPrepared] = useState(0)
    useEffect(() => {
        if (!isComplete || ready) return
        const id = setInterval(() => setPrepared(p => p + (0.9 - p) * 0.06), 200)
        return () => clearInterval(id)
    }, [isComplete, ready])
    const barShare = ready ? 1 : isComplete ? BUILD_SHARE + (1 - BUILD_SHARE) * prepared : share * BUILD_SHARE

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
        if (!ready || enteredRef.current) return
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
            className={`construction-screen ${fading ? 'construction-fading' : ''} ${ready ? 'construction-clickable' : ''}`}
            onClick={handleEnter}
        >
            <SplashBackdrop />
            <div className="construction-main">
                <Wordmark small />
                <div className="splash-panel construction-panel">
                    {/* The city: its photo, name and flag, and something to read about it while it's built */}
                    <figure className="construction-city">
                        <img
                            className={`construction-city-img ${ready ? 'construction-img-ready' : ''}`}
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
                        {ready ? (
                            <>
                                <h2 className="construction-title">{city.name} is ready!</h2>
                                <p className="construction-subtitle">{name === 'your terminal' ? 'Your terminal' : name} is open for business.</p>
                            </>
                        ) : (
                            <>
                                <h2 className="construction-title">
                                    {isComplete ? `Getting ${name} ready` : `Building ${name} in ${city.name}`}
                                    <span className="construction-dots"><span>.</span><span>.</span><span>.</span></span>
                                </h2>
                                <p className="construction-subtitle">{isComplete ? `${city.name} is built: preparing the globe` : `Connecting ${city.name} to the hyperloop network`}</p>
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
                        <SplashProgress progress={barShare * 100} status={ready ? 'Construction complete' : isComplete ? 'Preparing the globe...' : `${Math.round(share * 100)}%`} done={ready} />
                        {ready && <EnterButton />}
                    </div>
                </div>
            </div>
            {/* In normal document flow (not absolutely positioned over the text above), so the ready state's
                extra button can never land underneath it (bug #185). */}
            <div className={`construction-tip ${tipVisible ? 'tip-visible' : 'tip-hidden'}`}>
                <span className="construction-tip-label">TIP</span>
                <span className="construction-tip-text"><span>{withCashIcon(TIPS[tipIndex])}</span></span>
            </div>
        </div>
    )
}

export default ConstructionScreen
