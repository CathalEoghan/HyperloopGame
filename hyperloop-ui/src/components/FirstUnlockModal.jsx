import { useEffect } from 'react'
import './FeatureUnlockModal.css'
import { playClickSound2, playHoverSound, playDailyLoginSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import cityIcon from '../assets/misc/city.png'

// Once a game, after the first city is unlocked and before it's connected: where to go next. Players watched pressing Work
// with a city waiting had no idea it earned nothing until it was connected. "Take me there!" opens the Cities page, where
// the city waits with its NEW tag; "Later" (or Escape) just closes it. Either way it never comes back (see App.jsx).
export default function FirstUnlockModal({ onGo, onLater }) {
    const later = () => { playClickSound2(); onLater() }
    useEscapeToClose(later)
    useEffect(() => { playDailyLoginSound() }, [])

    return (
        <div className="feature-unlock-overlay">
            <div className="feature-unlock-panel" role="dialog" aria-label="Congratulations on your first new city!">
                <img src={cityIcon} alt="" className="feature-unlock-icon" style={{ width: '48px', height: '48px', border: 'none', borderRadius: 0 }} />
                <p className="feature-unlock-heading">NEXT STEP</p>
                <h2 className="feature-unlock-title">Congratulations on your first new city!</h2>
                <p className="feature-unlock-text">
                    Head to the Cities screen to connect it to your network. Cities don't earn anything until they're
                    connected and have loops scheduled.
                </p>
                <button className="feature-unlock-btn" autoFocus onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onGo() }}>
                    Take me there!
                </button>
                <button className="feature-unlock-later" onMouseEnter={() => playHoverSound()} onClick={later}>
                    Later
                </button>
            </div>
        </div>
    )
}
