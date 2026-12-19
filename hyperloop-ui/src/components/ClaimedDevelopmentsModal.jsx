import developmentThumbnails from '../data/developmentThumbnails.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import './PopupKit.css'
import './ClaimedCitiesModal.css'
import { useScrollFade } from './useScrollFade.js'
import { useHoverTip } from './useHoverTip.jsx'

// Shown after "Claim all developments": everything that was unlocked, in one list instead of a reveal for each.
// Shares its layout with the cities summary; the thumbnail takes the place of the flag and the category the place of country and tier.
function ClaimedDevelopmentsModal({ developments, onClose }) {
    const [listFade] = useScrollFade()
    // A name cut short shows in full in a tooltip on hover
    const tip = useHoverTip()
    useEscapeToClose(() => { playClickSound2(); onClose() })
    return (
        <div className="modal-overlay">
            <div className="pk-panel claimed-panel" role="dialog" aria-label="Developments unlocked">
                <p className="pk-tag">NEW DEVELOPMENTS</p>
                <h2 className="pk-title">You've unlocked {developments.length} {developments.length === 1 ? 'development' : 'developments'}!</h2>
                <div className="claimed-list" ref={listFade}>
                    {developments.map(dev => (
                        <div className="claimed-box" key={dev.name}>
                            <div className="claimed-top">
                                <img className="claimed-flag claimed-thumb" src={developmentThumbnails[dev.name]} alt="" />
                                <strong className="claimed-name" onMouseEnter={e => tip.enterIfCut(e, dev.name)} onMouseLeave={tip.leave}>{dev.name}{tip.show(dev.name, dev.name)}</strong>
                            </div>
                            <div className="claimed-sub">{dev.category}</div>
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

export default ClaimedDevelopmentsModal
