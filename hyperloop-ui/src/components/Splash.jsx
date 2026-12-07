import { useState } from 'react'
import globeIcon from '../assets/misc/globeIcon.png'
import starsBackdrop from '../assets/misc/stars_backdrop.jpg'
import './Splash.css'

// The pieces the Loading and Construction screens share, so the two look like one game: the night sky behind them, the
// logo, the progress bar and the button that appears once the terminal is ready.

// The Milky Way from the Home screen's sky, drifting very slowly (still with Reduce Motion), faded in once it has loaded.
// Until then, and if it can't be loaded, the screen is plain near-black.
export function SplashBackdrop() {
    const [loaded, setLoaded] = useState(false)
    return (
        <div className="splash-backdrop" aria-hidden="true">
            <img className={`splash-backdrop-img${loaded ? ' splash-backdrop-loaded' : ''}`} src={starsBackdrop} alt="" onLoad={() => setLoaded(true)} />
            <div className="splash-backdrop-shade" />
        </div>
    )
}

// The gold globe with the game's name under it, rather than written across it
export function Wordmark({ small = false, tagline = null }) {
    return (
        <div className={`splash-wordmark${small ? ' splash-wordmark-small' : ''}`}>
            <img className="splash-globe" src={globeIcon} alt="" />
            <p className="splash-name" aria-label="Hyperloop Empire"><span>HYPERLOOP</span> <span className="splash-name-gold">EMPIRE</span></p>
            {tagline && <p className="splash-tagline">{tagline}</p>}
        </div>
    )
}

// How far along it is (0 to 100) and what it's doing, with a tick once it's done
export function SplashProgress({ progress, status, done }) {
    return (
        <div className="splash-progress">
            <div className="splash-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
                <div className={`splash-bar-fill${done ? ' splash-bar-done' : ''}`} style={{ width: `${progress}%` }} />
            </div>
            <p className={`splash-status${done ? ' splash-status-done' : ''}`}>{done && <span className="splash-tick" aria-hidden="true">✓</span>}{status}</p>
        </div>
    )
}

// The way in, once everything's ready. A click anywhere on the screen, Enter or Space all do the same.
export function EnterButton({ label = 'Enter terminal' }) {
    return (
        <button type="button" className="splash-enter">
            {label} <kbd className="splash-kbd">Enter</kbd>
        </button>
    )
}
