import { useEffect } from 'react'
import './FeatureUnlockModal.css'
import { playClickSound2, playHoverSound, playDailyLoginSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useHoverTip } from './useHoverTip.jsx'
import sparkleIcon from '../assets/misc/sparkle.png'

// "You've unlocked Hyper-Link!" when a rank-up opens a feature (utils/featureUnlocks.js). When one rank-up opens several
// at once (a big jump, or auto-claimed rank-ups), they're listed by name in one popup, each with its description on hover.
// showMe: for a feature that lives somewhere (Hyper-Link, Emails, the Shop...), takes the player there as it closes
export default function FeatureUnlockModal({ features, onClose, showMe }) {
    const tip = useHoverTip()
    const close = () => { playClickSound2(); onClose() }
    useEscapeToClose(close)
    useEffect(() => { playDailyLoginSound() }, [])
    const one = features.length === 1 ? features[0] : null

    return (
        <div className="feature-unlock-overlay">
            <div className="feature-unlock-panel" role="dialog" aria-label={one ? one.title : "You've unlocked several new features!"}>
                <img src={sparkleIcon} alt="" className="feature-unlock-icon" style={{ width: '44px', height: '44px', border: 'none', borderRadius: 0 }} />
                <p className="feature-unlock-heading">NEW FEATURE{one ? '' : 'S'}</p>
                <h2 className="feature-unlock-title">{one ? one.title : "You've unlocked several new features!"}</h2>
                {one ? (
                    <p className="feature-unlock-text">{one.text}</p>
                ) : (
                    <ul className="feature-unlock-list">
                        {features.map(f => (
                            <li key={f.id}>
                                <span
                                    className="feature-unlock-chip"
                                    tabIndex={0}
                                    onMouseEnter={e => { playHoverSound(); tip.enter(e, f.id) }}
                                    onMouseLeave={tip.leave}
                                    onFocus={e => tip.enter(e, f.id)}
                                    onBlur={tip.leave}
                                >
                                    {f.name}
                                    {tip.show(f.id, f.text)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                {showMe ? (
                    <>
                        <button className="feature-unlock-btn" autoFocus onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose(); showMe() }}>
                            Show me
                        </button>
                        <button className="feature-unlock-later" onMouseEnter={() => playHoverSound()} onClick={close}>
                            Got it
                        </button>
                    </>
                ) : (
                    <button className="feature-unlock-btn" onMouseEnter={() => playHoverSound()} onClick={close}>
                        Got it
                    </button>
                )}
            </div>
        </div>
    )
}
