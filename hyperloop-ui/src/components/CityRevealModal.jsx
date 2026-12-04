import cityThumbnails from '../data/cityThumbnails.js'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import countryFlags from '../data/countryFlags.js'
import reputationIcon from '../assets/misc/reputation.png'
import { playClickSound2, playHoverSound, playDiceRollSound } from '../utils/sound.js'
import './CityRevealModal.css'
import './PopupKit.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { flagSrc } from '../utils/flagSrc.js'

// rerollCost is what the game will actually charge: 0 with a free re-roll, less with the
// re-roll discount (bug #64).
function CityRevealModal({ city, onClose, onReroll, reputation, rerollCost = 15 }) {
    // Escape = Accept. The city is already unlocked, and re-rolling costs Reputation so it is never what Escape does
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const canReroll = reputation >= rerollCost
    const isSecret = city.name === 'Antarctic Peninsula'

    return (
        <div className="modal-overlay">
            <div className="pk-panel cityreveal-panel" role="dialog" aria-label={`You've unlocked ${city.name}`}>
                <p className="pk-tag">NEW CITY</p>
                <h2 className="pk-title">You've unlocked {city.name}!</h2>
                <div className="cityreveal-photo">
                    <img className="cityreveal-image" src={cityThumbnails[city.name]} alt={city.name} />
                    {countryFlags[city.country] && <img className="cityreveal-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                </div>
                <p className="cityreveal-meta">{city.country} · Tier {city.tier}</p>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose(); }}>
                        Accept
                    </button>
                    {onReroll && !isSecret && (
                        <button
                            className="pk-btn-secondary cityreveal-reroll"
                            aria-disabled={!canReroll}
                            onMouseEnter={() => { if (canReroll) playHoverSound() }}
                            onClick={() => {
                                if (canReroll) { playClickSound2(); playDiceRollSound(); onReroll() }
                                else refuseForReputation()
                            }}
                        >
                            {rerollCost === 0
                                ? 'Free re-roll'
                                : canReroll
                                ? <>Re-roll (<img src={reputationIcon} alt="rep" />{rerollCost})</>
                                : <>Need <img src={reputationIcon} alt="rep" />{rerollCost} to re-roll (you have {reputation})</>}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CityRevealModal