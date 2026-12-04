import { useEffect } from 'react'
import { playClickSound2, playHoverSound, playBigMomentSound } from '../utils/sound.js'
import './PopupKit.css'
import './SecretCityModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

function SecretCityModal({ onContinue }) {
    // A notice, so Escape does what its button does
    useEscapeToClose(() => { playClickSound2(); onContinue() })

    useEffect(() => {
        playBigMomentSound()
    }, [])

    return (
        <div className="modal-overlay">
            <div className="pk-panel secret-city-panel" role="dialog" aria-label="You've connected every city">
                <p className="pk-tag">ALL CITIES CONNECTED</p>
                <h2 className="pk-title">You've connected every city!</h2>
                <p className="secret-city-subtitle">Or have you...</p>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onContinue() }}>
                        Interesting...
                    </button>
                </div>
            </div>
        </div>
    )
}

export default SecretCityModal