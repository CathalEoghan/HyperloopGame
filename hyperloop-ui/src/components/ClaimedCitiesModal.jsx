import countryFlags from '../data/countryFlags.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import './PopupKit.css'
import './ClaimedCitiesModal.css'
import { flagSrc } from '../utils/flagSrc.js'
import { useScrollFade } from './useScrollFade.js'
import { useHoverTip } from './useHoverTip.jsx'

// Shown after "Claim all cities": every city that was unlocked, in one list instead of a reveal for each.
function ClaimedCitiesModal({ cities, onClose }) {
    const [listFade] = useScrollFade()
    // A name cut short shows in full in a tooltip on hover
    const tip = useHoverTip()
    useEscapeToClose(() => { playClickSound2(); onClose() })
    return (
        <div className="modal-overlay">
            <div className="pk-panel claimed-panel" role="dialog" aria-label="Cities unlocked">
                <p className="pk-tag">NEW CITIES</p>
                <h2 className="pk-title">You've unlocked {cities.length} {cities.length === 1 ? 'city' : 'cities'}!</h2>
                <div className="claimed-list" ref={listFade}>
                    {cities.map(city => (
                        <div className="claimed-box" key={city.name}>
                            <div className="claimed-top">
                                <img className="claimed-flag" src={flagSrc(countryFlags[city.country])} alt="" />
                                <strong className="claimed-name" onMouseEnter={e => tip.enterIfCut(e, city.name)} onMouseLeave={tip.leave}>{city.name}{tip.show(city.name, city.name)}</strong>
                            </div>
                            <div className="claimed-sub">{city.country} • Tier {city.tier}</div>
                        </div>
                    ))}
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Accept</button>
                </div>
            </div>
        </div>
    )
}

export default ClaimedCitiesModal
