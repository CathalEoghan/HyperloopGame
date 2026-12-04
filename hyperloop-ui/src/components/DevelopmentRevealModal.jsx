import { useEffect } from 'react'
import developmentImages from '../data/developmentImages.js'
import { playClickSound2, playDevelopmentUnlockedSound, playHoverSound } from '../utils/sound.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import developmentRevealThumbnails from '../data/developmentRevealThumbnails.js'
import { cloudinaryResize, fallbackTo } from '../utils/cloudinaryImage.js'
import './DevelopmentRevealModal.css'
import './PopupKit.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

// waiting: how many reveals are queued (this one included). From CLAIM_ALL_FROM up, "Claim all" skips the rest of the queue.
export const CLAIM_ALL_DEVS_FROM = 3

function DevelopmentRevealModal({ development, onContinue, waiting = 0, onClaimAll }) {
    // Escape = Continue (this one only, not Claim all)
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    useEffect(() => {
        playDevelopmentUnlockedSound()
    }, [])

    return (
        <div className="modal-overlay">
            <div className="pk-panel reveal-panel" role="dialog" aria-label={`New development: ${development.name}`}>
                <p className="pk-tag">NEW DEVELOPMENT</p>
                <h2 className="pk-title">{development.name}</h2>
                <p className="reveal-category">{development.category}</p>
                <img
                    className="reveal-image"
                    src={developmentRevealThumbnails[development.name] || cloudinaryResize(developmentImages[development.name], 600) || developmentThumbnails[development.name]}
                    onError={fallbackTo(developmentThumbnails[development.name])}
                    alt={development.name}
                />
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onContinue() }}>
                        Continue
                    </button>
                    {waiting >= CLAIM_ALL_DEVS_FROM && onClaimAll && (
                        <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClaimAll() }}>
                            Claim all {waiting} developments
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default DevelopmentRevealModal