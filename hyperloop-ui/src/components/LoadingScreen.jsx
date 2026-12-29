import { useState, useEffect, useRef } from 'react'
import cityThumbnails from '../data/cityThumbnails.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import { getGlobeQuality } from '../utils/globeQuality.js'
import earthDay2k from '../assets/misc/2k_earth_daymap.jpg'
import earthNight2k from '../assets/misc/2k_earth_nightmap.jpg'
import earthDay8k from '../assets/misc/8k_earth_daymap.jpg'
import earthNight8k from '../assets/misc/8k_earth_nightmap.jpg'
import earthDay16k from '../assets/misc/16k_earth_daymap.jpg'
import earthNight16k from '../assets/misc/16k_earth_nightmap.jpg'
import cashIcon from '../assets/misc/cash.png'
import clockIcon from '../assets/misc/clock.png'
import reputationIcon from '../assets/misc/reputation.png'
import starIcon from '../assets/misc/star.png'
import departureBoardImg from '../assets/misc/DepartureBoard.jpg'
import click_sound_2 from '../assets/sounds/click_sound_2.mp3'
import click_sound_3 from '../assets/sounds/click_sound_3.mp3'
import rankUpSound from '../assets/sounds/rankUpSound.mp3'
import leavingSound from '../assets/sounds/leavingSound.mp3'
import farewellAcceptSound from '../assets/sounds/farewellAccept.mp3'
import constructionSound from '../assets/sounds/constructionSound.mp3'
import workClickSound from '../assets/sounds/workClickSound.mp3'
import hoverSound from '../assets/sounds/hoverSound.mp3'
import reputationWorkBonus from '../assets/sounds/reputationBonusWork.mp3'
import bottomNavbarHover from '../assets/sounds/bottomNavbarHover.mp3'
import { playOpeningAudio, warmOpeningAudio, setEntered } from '../utils/sound.js'
import { preloadImages, preloadInBackground } from '../utils/imageCache.js'
import { ONBOARDING_IMAGES } from '../data/onboardingImages.js'
import { MALE_PFPS, FEMALE_PFPS } from '../assets/hyperLinkAssets.js'
import developmentRevealThumbnails from '../data/developmentRevealThumbnails.js'
import { SplashBackdrop, Wordmark, SplashProgress, EnterButton } from './Splash.jsx'
import { flagSrc } from '../utils/flagSrc.js'
import countryFlags from '../data/countryFlags.js'
import { VERSION_LOG } from '../utils/versionLog.js'
import { THEME_PICS, THEME_PICS_BOARD } from '../data/shopCatalog.js'
import './LoadingScreen.css'
import { TIPS } from '../utils/tips.js'
import { withCashIcon } from '../utils/cashText.js'

// Below, "Ready" means every one of those images has actually finished loading (or failed - a
// broken image shouldn't be able to hang the whole screen), not just that a fixed clock ran out.
const MIN_VISIBLE_MS = 500   // avoids a jarring instant flash past the status text when everything's already cached
// The bar's share for downloading the globe's pictures; the rest is the globe being built from them, which can't be
// measured, so the bar eases towards GLOBE_CREEP_TO meanwhile and jumps to the end once it's done
const IMAGES_SHARE = 60
const GLOBE_CREEP_TO = 95

const SOUNDS = [
    click_sound_2, click_sound_3, rankUpSound, leavingSound,
    farewellAcceptSound, constructionSound,
    workClickSound, hoverSound, reputationWorkBonus, bottomNavbarHover,
]


// welcome: { terminalName, managerName, city, country, rank } for the "Welcome back" panel (left out when unknown)
// prepare(onProgress): something else the game needs before it's entered (today's press conference, App.jsx), returning a
// promise; null when there's nothing
function LoadingScreen({ onComplete, globeReady = true, welcome = null, prepare = null }) {
    const [progress, setProgress] = useState(0)
    const [fading, setFading] = useState(false)
    const [statusText, setStatusText] = useState('Loading terminal systems...')
    const [buildingGlobe, setBuildingGlobe] = useState(false)
    const [ready, setReady] = useState(false)
    const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * TIPS.length))
    const [tipVisible, setTipVisible] = useState(true)
    const done = useRef(false)
    // "Ready" now waits on two independent things finishing: this screen's own image preload below, and - now
    // that App.jsx builds the real globe behind this screen instead of only after it - the globe itself having
    // decoded its texture and rendered. Whichever finishes last is what actually flips the bar to 100%, so
    // there's nothing left to build by the time this screen is clicked through.
    const imagesDoneRef = useRef(false)
    const globeReadyRef = useRef(globeReady)
    const markReadyRef = useRef(() => {})
    // Read once, when loading starts
    const prepareRef = useRef(prepare)

    useEffect(() => {
        const quality = getGlobeQuality()
        const globeTextures = quality === '16k'
            ? [earthDay16k, earthNight16k]
            : quality === '8k'
                ? [earthDay8k, earthNight8k]
                : [earthDay2k, earthNight2k]

        // Only what the first screen needs blocks "Ready": the globe textures and the small UI icons. Everything
        // else (thumbnails, profile pictures, shop photos, sounds) loads quietly in the background once the game
        // is on screen, so a slow or filtered network (a school PC, say) no longer holds the player here.
        const imageSrcs = [
            ...globeTextures,
            cashIcon, clockIcon, reputationIcon, starIcon, departureBoardImg,
            // A new game reloaded before its welcome was closed opens on the welcome again: its pictures too, so they're there
            ...(localStorage.getItem('hyperloop_onboarding_pending') === '1' ? ONBOARDING_IMAGES : []),
        ]
        // Skipped entirely on a data-saver or slow connection: those images then load when first shown instead.
        const conn = navigator.connection
        const slowConnection = !!conn && (conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''))
        const backgroundImageSrcs = [
            ...Object.values(cityThumbnails),
            ...Object.values(developmentThumbnails),
            ...MALE_PFPS,
            ...FEMALE_PFPS,
            // Every Shop theme's preview photo, not just the equipped one. THEME_PICS_BOARD doubles as the
            // "TERMINAL BOARD" banner background for whatever General theme is equipped (see applyCosmetics in
            // utils/cosmetics.js), so this also covers that, not just the Shop's own previews.
            ...Object.values(THEME_PICS),
            ...Object.values(THEME_PICS_BOARD),
            ...Object.values(developmentRevealThumbnails),
        ]
        const total = imageSrcs.length

        const startBackground = () => {
            preloadInBackground(backgroundImageSrcs, 4)
            // The Opening audio options (the largest sounds, only the equipped one plays) are no longer warmed here.
            SOUNDS.forEach(src => { const audio = new Audio(src); audio.preload = 'auto' })
        }
        warmOpeningAudio()
        const startTime = Date.now()
        let cancelled = false

        const markReady = () => {
            if (done.current || cancelled) return
            if (!imagesDoneRef.current || !globeReadyRef.current) return
            done.current = true
            setProgress(100)
            setStatusText('Your terminal is ready')
            setReady(true)
        }
        markReadyRef.current = markReady

        // Only what's shown straight away: the lists and reveals use the local thumbnails above.
        // The Cloudinary photos (city and development details) load when first opened.
        // Flags are inside the game's script itself (src/data/flagImages.js), so there is nothing to wait for.
        let lastPct = -1
        // Today's press conference (if a Daily Bonus is due): its pictures, map and sounds, alongside the globe's
        let preparing = null
        try { preparing = prepareRef.current ? Promise.resolve(prepareRef.current()).catch(() => {}) : null } catch { preparing = null }
        preloadImages(imageSrcs, (loaded) => {
            if (cancelled || done.current) return
            const pct = total ? loaded / total : 1
            // Only re-render on whole-percent changes - a setState per image (up to ~1,500 of them) is wasted work.
            const pctWhole = Math.floor(pct * 100)
            if (pctWhole === lastPct) return
            lastPct = pctWhole
            // Capped below 100 until the globe (tracked separately) is also done, so the bar doesn't sit at a
            // false 100% while still waiting on it.
            setProgress(pct * IMAGES_SHARE)
            setStatusText(`Loading the globe... (${loaded}/${total})`)
        }).then(async () => {
            if (cancelled) return
            if (preparing) {
                setStatusText("Getting today's press conference ready...")
                await preparing
                if (cancelled) return
            }
            imagesDoneRef.current = true
            if (!done.current && !globeReadyRef.current) { setStatusText('Building the globe...'); setBuildingGlobe(true) }
            if (!slowConnection) startBackground()
            // A near-instant load (everything already cached from last time) would otherwise skip straight past
            // the status text - hold for a small minimum so it reads as "finished", not as the screen glitching.
            const elapsed = Date.now() - startTime
            setTimeout(markReady, Math.max(0, MIN_VISIBLE_MS - elapsed))
        })

        // No time limit: everything the first screen needs is loaded and built here, however long it takes, so nothing
        // is left to do once the player is in. (There used to be an 8-second cap, which on a slow first load let the
        // player in before the globe was built - the game then froze for a moment as it finished. Nothing here can
        // hang: a picture that fails counts as done, and so does a globe that can't be drawn at all.)
        return () => { cancelled = true }
    }, [])

    useEffect(() => {
        globeReadyRef.current = globeReady
        if (globeReady) markReadyRef.current()
    }, [globeReady])

    // While the globe is being built: the bar keeps moving, more slowly the nearer it gets, so it never looks stuck
    useEffect(() => {
        if (!buildingGlobe || ready) return
        const id = setInterval(() => setProgress(p => Math.max(p, IMAGES_SHARE) + (GLOBE_CREEP_TO - Math.max(p, IMAGES_SHARE)) * 0.08), 200)
        return () => clearInterval(id)
    }, [buildingGlobe, ready])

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

    // A double-click must not play the opening sound twice (bug #173)
    const enteredRef = useRef(false)
    const handleEnter = () => {
        if (!ready || enteredRef.current) return
        enteredRef.current = true
        // Unsilences sound.js right now, on the click itself - not 500ms from now when onComplete fires below,
        // once the fade-out finishes - so the very next line isn't blocked by the thing it's meant to allow.
        setEntered(true)
        playOpeningAudio()
        // Fades this screen's contents down to plain black; onComplete then swaps it for App's own black screen,
        // which fades up to show the terminal (see enterFade in App.jsx)
        setFading(true)
        setTimeout(onComplete, 500)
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

    return (
        <div
            className={`loading-screen ${fading ? 'loading-fading' : ''} ${ready ? 'loading-clickable' : ''}`}
            onClick={handleEnter}
        >
            <SplashBackdrop />
            <div className="loading-content">
                <Wordmark tagline="The world's first hyperloop network" />
                <div className="splash-panel loading-panel">
                    {welcome?.terminalName && (
                        <>
                            <p className="loading-welcome">Welcome back{welcome.managerName ? `, ${welcome.managerName.split(' ')[0]}` : ''}</p>
                            <h1 className="loading-terminal">{welcome.terminalName}</h1>
                            {welcome.city && (
                                <p className="loading-meta">
                                    {countryFlags[welcome.country] && <img className="loading-flag" src={flagSrc(countryFlags[welcome.country])} alt="" />}
                                    {welcome.city}{welcome.country ? `, ${welcome.country}` : ''}
                                    {welcome.rank ? <><span className="loading-dot">·</span>Rank {welcome.rank}</> : null}
                                </p>
                            )}
                        </>
                    )}
                    <SplashProgress progress={progress} status={statusText} done={ready} />
                    {ready && <EnterButton />}
                </div>
            </div>
            {/* A fixed-height slot, as tall as the longest tip: the pill sits in its middle, so the logo and panel above
                (centred in the space the tip leaves) don't jump up and down as the tips change length */}
            <div className="loading-tip-slot">
                <div className={`loading-tip ${tipVisible ? 'tip-visible' : 'tip-hidden'}`}>
                    <span className="loading-tip-label">TIP</span>
                    <span className="loading-tip-text">{withCashIcon(TIPS[tipIndex])}</span>
                </div>
            </div>
            {/* Pulled from the same VERSION_LOG Settings' Update History reads, so this can't fall out of
                sync with it. Absolutely positioned (not a flow sibling) so it can't add to the content
                height that bug #185 already had to fix overflow for, and pointer-events: none so it can
                never swallow the "click anywhere to enter" tap. */}
            <span className="loading-version-tag">{VERSION_LOG[0].version}</span>
        </div>
    )
}

export default LoadingScreen