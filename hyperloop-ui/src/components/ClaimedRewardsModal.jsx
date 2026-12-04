import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './PopupKit.css'

// Shown after "Claim all" on the Progress page: what the whole batch paid, in one popup instead of a "+£" floating up
// from every card. summary: { cash, rep, count, label } - the totals, how many rewards, and which section they were from.
function ClaimedRewardsModal({ summary, onClose }) {
    // Escape = Accept: the rewards are already paid, this only reports them
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const { cash, rep, count, label } = summary
    return (
        <div className="modal-overlay">
            <div className="pk-panel" role="dialog" aria-label="Rewards collected">
                <p className="pk-tag">REWARDS COLLECTED</p>
                <h2 className="pk-title">You've collected {count} {count === 1 ? 'reward' : 'rewards'}!</h2>
                <p className="pk-sub">From your {label}</p>
                <div className="pk-pills">
                    {cash > 0 && (
                        <span className="pk-pill"><img src={cashIcon} alt="£" /><AbbreviatedNumber value={cash} prefix="+" /></span>
                    )}
                    {rep > 0 && (
                        <span className="pk-pill"><img src={reputationIcon} alt="" />+{rep.toLocaleString('en-GB')} Reputation</span>
                    )}
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Accept</button>
                </div>
            </div>
        </div>
    )
}

export default ClaimedRewardsModal
