import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import reputationIcon from '../assets/misc/reputation.png'
import welcomeIcon from '../assets/misc/welcome.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import giftIcon from '../assets/misc/gift.png'
import './PopupKit.css'

function NotEnoughRepModal({ onClose }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    // The only place this opens from (App.jsx's reroll handler) is on top of CityChoiceModal, whose
    // overlay is z-index 300 - at 200 this rendered completely hidden behind it, so the Reroll button
    // looked like it did nothing instead of explaining why it was refused.
    return (
            <div className="modal-overlay" style={{ zIndex: 310 }} onClick={onClose}>
            <div className="pk-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Not enough Reputation">
                <img src={reputationIcon} alt="" className="notenoughrep-icon" />
                <h2 className="pk-title">Not enough Reputation!</h2>
                <p className="pk-sub">Here's how to earn more:</p>
                <div className="pk-points">
                    <div className="pk-point"><img src={welcomeIcon} alt="" /><p>Give <strong>farewells and greetings</strong> as loops leave and arrive.</p></div>
                    <div className="pk-point"><img src={portfolioIcon} alt="" /><p>Keep pressing <strong>Work</strong>: now and then it earns Reputation too.</p></div>
                    <div className="pk-point"><img src={giftIcon} alt="" /><p><strong>Progress rewards</strong>, <strong>emails</strong> and <strong>Hyper‑Link posts</strong> earn it as well.</p></div>
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Got it</button>
                </div>
            </div>
        </div>
    )
}

export default NotEnoughRepModal