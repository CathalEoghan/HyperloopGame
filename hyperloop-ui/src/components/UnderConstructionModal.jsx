import './PopupKit.css'
import './CityRevealModal.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { fallbackTo } from '../utils/cloudinaryImage.js'
import { flagSrc } from '../utils/flagSrc.js'
import countryFlags from '../data/countryFlags.js'
import constructionIcon from '../assets/misc/construction.png'
import reputationIcon from '../assets/misc/reputation.png'

// A city being connected or a development being built: its photo, how long is left, and the Reputation it costs to
// finish it now - greyed, with how much more is needed, when that can't be afforded (like Connect and Build).
//   tag / name          "CONNECTING" + "Kraków", "BUILDING" + "Bakery"...
//   image / fallback    the photo, and the bundled thumbnail to fall back to
//   country             puts its flag in the photo's corner (cities)
//   remaining           the time left, already formatted (the page re-renders every second)
//   skipCost / skipLabel / onSkip   "Build instantly" and what it costs; skipCost 0 hides it. onSkip checks the
//                       real Reputation itself: `reputation` is only for what's shown.
// Escape is handled by the page that opens it, as before.
export default function UnderConstructionModal({ tag, name, image, fallback, country, remaining, skipCost = 0, skipLabel, reputation = 0, onSkip, onEnlarge, onClose }) {
    const canSkip = reputation >= skipCost
    const flag = country && countryFlags[country]
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="pk-panel uc-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label={`${name}: under construction`}>
                <p className="pk-tag">{tag}</p>
                <h2 className="pk-title">{name}</h2>
                <div className="cityreveal-photo uc-photo">
                    <img className="cityreveal-image uc-image" src={image} alt={name}
                        onError={fallback ? fallbackTo(fallback) : undefined}
                        onClick={(e) => { e.stopPropagation(); onEnlarge?.(image) }} />
                    {flag && <img className="cityreveal-flag" src={flagSrc(flag)} alt="" />}
                </div>
                <div className="uc-timer">
                    <img src={constructionIcon} alt="" />
                    <span className="uc-timer-label">Ready in</span>
                    <strong>{remaining}</strong>
                </div>
                <div className="pk-actions">
                    {skipCost > 0 && (
                        <button className="pk-btn connectcity-btn" aria-disabled={!canSkip} onMouseEnter={() => { if (canSkip) playHoverSound() }} onClick={onSkip}>
                            {skipLabel} (<img src={reputationIcon} alt="rep" />{skipCost})
                        </button>
                    )}
                    {skipCost > 0 && !canSkip && (
                        <p className="connectcity-short">Need <img src={reputationIcon} alt="rep" />{Math.ceil(skipCost - reputation)}<span>&nbsp;more</span></p>
                    )}
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Close</button>
                </div>
            </div>
        </div>
    )
}
