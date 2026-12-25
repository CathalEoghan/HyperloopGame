import { useEffect } from 'react'
import developmentImages from '../data/developmentImages.js'
import { playClickSound2, playDevelopmentUnlockedSound, playSecretDevelopmentSound, playHoverSound } from '../utils/sound.js'
import { isSecretDevelopment, SECRET_UNLOCKED_BY } from 'DevelopmentManager/SecretDevelopments.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import developmentRevealThumbnails from '../data/developmentRevealThumbnails.js'
import { cloudinaryResize, fallbackTo } from '../utils/cloudinaryImage.js'
import './DevelopmentRevealModal.css'
import './PopupKit.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { EFFECT_DESCRIPTIONS } from '../utils/effectDescriptions.js'
import { perHour } from '../utils/income.js'
import cashIcon from '../assets/misc/cash.png'
import './UpgradeRevealModal.css'

// waiting: how many reveals are queued (this one included). From CLAIM_ALL_FROM up, "Claim all" skips the rest of the queue.
export const CLAIM_ALL_DEVS_FROM = 3

function DevelopmentRevealModal({ development, onContinue, waiting = 0, onClaimAll }) {
    // Escape = Continue (this one only, not Claim all)
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    // A secret development (DevelopmentManager/SecretDevelopments.js) gets its own heading and its own sound
    const secret = isSecretDevelopment(development.name)
    useEffect(() => {
        if (secret) playSecretDevelopmentSound()
        else playDevelopmentUnlockedSound()
    }, [secret])

    // What it does, as the upgrade reveals say: its effect, or what it earns once built (before this it was only a picture)
    const effect = EFFECT_DESCRIPTIONS[development.effectType]?.(development.effectValue, development, false)
    const earns = !effect && development.revenue > 0 ? perHour(development.revenue) : 0

    return (
        // A secret can be found with the Journal open (the Pool Hall is), so its popup sits above the Journal's
        <div className={`modal-overlay${secret ? ' reveal-overlay-secret' : ''}`}>
            <div className="pk-panel reveal-panel" role="dialog" aria-label={`${secret ? 'Secret' : 'New'} development: ${development.name}`}>
                <p className="pk-tag">{secret ? 'SECRET DEVELOPMENT UNLOCKED' : 'NEW DEVELOPMENT'}</p>
                <h2 className="pk-title">{development.name}</h2>
                {secret && SECRET_UNLOCKED_BY[development.name] && <p className="reveal-secret-how">{SECRET_UNLOCKED_BY[development.name]}</p>}
                {secret && <p className="reveal-secret">You found one of the terminal's secrets. No city unlocks it, and it's yours for good: it comes back in every run.</p>}
                <p className="reveal-category">{development.category}</p>
                <img
                    className="reveal-image"
                    src={developmentRevealThumbnails[development.name] || cloudinaryResize(developmentImages[development.name], 600) || developmentThumbnails[development.name]}
                    onError={fallbackTo(developmentThumbnails[development.name])}
                    alt={development.name}
                />
                {effect && <p className="upgrade-reveal-effect">{effect}</p>}
                {earns > 0 && <p className="upgrade-reveal-effect">Earns up to <img src={cashIcon} alt="£" className="reveal-cash-icon" />{earns.toLocaleString('en-GB')}/hr once it's built</p>}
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