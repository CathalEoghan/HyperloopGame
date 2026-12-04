import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import reputationIcon from '../assets/misc/reputation.png'
import welcomeIcon from '../assets/misc/welcome.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import giftIcon from '../assets/misc/gift.png'
import './PopupKit.css'

// emails / posting: whether the player has reached the ranks that open Emails and Hyper-Link posting (featureUnlocks.js),
// so a new terminal isn't sent to features it doesn't have yet
function NotEnoughRepModal({ onClose, emails = true, posting = true }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    // Opens the first time in a session that anything priced in Reputation is refused (refuseForReputation,
    // utils/notEnoughRep.js), so it has to sit above every popup it can be opened from: the city choice's overlay is
    // z-index 300 - at 200 this rendered completely hidden behind it, so the button looked like it did nothing.
    return (
            <div className="modal-overlay" style={{ zIndex: 310 }} onClick={onClose}>
            <div className="pk-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Not enough Reputation">
                <img src={reputationIcon} alt="" className="notenoughrep-icon" />
                <h2 className="pk-title">Not enough Reputation!</h2>
                <p className="pk-sub">Here's how to earn more:</p>
                <div className="pk-points">
                    <div className="pk-point"><img src={welcomeIcon} alt="" /><p>Give <strong>farewells and greetings</strong> as loops leave and arrive.</p></div>
                    <div className="pk-point"><img src={portfolioIcon} alt="" /><p>Keep pressing <strong>Work</strong>: now and then it earns Reputation too.</p></div>
                    <div className="pk-point"><img src={giftIcon} alt="" /><p>{(() => {
                        const others = [<strong key="p">Progress rewards</strong>, emails && <strong key="e">emails</strong>, posting && <strong key="h">Hyper‑Link posts</strong>].filter(Boolean)
                        return <>{others.map((o, i) => <span key={i}>{i === 0 ? '' : i === others.length - 1 ? ' and ' : ', '}{o}</span>)} earn it as well.</>
                    })()}</p></div>
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Got it</button>
                </div>
            </div>
        </div>
    )
}

export default NotEnoughRepModal