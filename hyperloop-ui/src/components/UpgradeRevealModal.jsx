import { useEffect } from 'react'
import developmentImages from '../data/developmentImages.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import { EFFECT_DESCRIPTIONS } from '../utils/effectDescriptions.js'
import developmentRevealThumbnails from '../data/developmentRevealThumbnails.js'
import { cloudinaryResize, fallbackTo } from '../utils/cloudinaryImage.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { playClickSound2, playDevelopmentUnlockedSound, playHoverSound } from '../utils/sound.js'
import './DevelopmentRevealModal.css'
import './UpgradeRevealModal.css'
import './PopupKit.css'

// waiting: how many upgrade reveals are queued (this one included). From CONTINUE_ALL_UPGRADES_FROM up, "Continue all"
// dismisses the rest of the queue - the upgrades are already owned by the time this popup shows, so it only skips the
// announcements. Same threshold as the development reveals' "Claim all".
export const CONTINUE_ALL_UPGRADES_FROM = 3

function UpgradeRevealModal({ upgrade, onContinue, waiting = 0, onContinueAll, owned = false }) {
    // Escape = Continue (this one only, not Continue all)
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    useEffect(() => {
        playDevelopmentUnlockedSound()
    }, [])

    // Early Retirement is bought, not unlocked: its shop text ("Purchasing this upgrade…") would be wrong here (bug #169)
    const isRetirement = upgrade.effectType === 'earlyRetirement'
    const effectDesc = isRetirement
        ? 'You can now retire from the Prestige tab whenever you are ready.'
        : EFFECT_DESCRIPTIONS[upgrade.effectType]
        ? EFFECT_DESCRIPTIONS[upgrade.effectType](upgrade.effectValue, upgrade, owned)
        : 'Special effect unlocked'

    return (
        <div className="modal-overlay">
            <div className="pk-panel reveal-panel" role="dialog" aria-label={`${isRetirement ? 'Purchased' : 'New upgrade'}: ${upgrade.name}`}>
                <p className="pk-tag">{isRetirement ? 'PURCHASED' : 'NEW UPGRADE'}</p>
                <h2 className="pk-title">{upgrade.name}</h2>
                <p className="reveal-category">{upgrade.category}</p>
                <img
                    className="reveal-image"
                    src={developmentRevealThumbnails[upgrade.name] || cloudinaryResize(developmentImages[upgrade.name], 600) || developmentThumbnails[upgrade.name]}
                    onError={fallbackTo(developmentThumbnails[upgrade.name])}
                    alt={upgrade.name}
                />
                <p className="upgrade-reveal-effect">{effectDesc}</p>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onContinue() }}>
                        Continue
                    </button>
                    {waiting >= CONTINUE_ALL_UPGRADES_FROM && onContinueAll && (
                        <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onContinueAll() }}>
                            Continue all ({waiting})
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default UpgradeRevealModal