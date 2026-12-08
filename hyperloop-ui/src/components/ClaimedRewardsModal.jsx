import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './PopupKit.css'

// Shown after "Claim all" on the Progress page: what the whole batch paid, in one popup instead of a "+£" floating up
// from every card. summary: { cash, rep, count, label, boosts } - the totals, how many rewards, which section they were
// from, and what multiplied them ([name, factor] pairs: Viral Superstar x3, Expanded Duty-Free x2), said in green.
function ClaimedRewardsModal({ summary, onClose }) {
    // Escape = Accept: the rewards are already paid, this only reports them
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const { cash, rep, count, label, boosts = [] } = summary
    const factor = boosts.reduce((total, [, f]) => total * f, 1)
    const pill = `pk-pill${factor > 1 ? ' pk-pill-boosted' : ''}`
    return (
        <div className="modal-overlay">
            <div className="pk-panel" role="dialog" aria-label="Rewards collected">
                <p className="pk-tag">REWARDS COLLECTED</p>
                <h2 className="pk-title">You've collected {count} {count === 1 ? 'reward' : 'rewards'}!</h2>
                <p className="pk-sub">From your {label}</p>
                <div className="pk-pills">
                    {cash > 0 && (
                        <span className={pill}><img src={cashIcon} alt="£" /><AbbreviatedNumber value={cash} prefix="+" /></span>
                    )}
                    {rep > 0 && (
                        <span className={pill}><img src={reputationIcon} alt="" />+{rep.toLocaleString('en-GB')} Reputation</span>
                    )}
                </div>
                {factor > 1 && (
                    <p className="pk-boost">
                        <strong>×{factor}</strong> from {boosts.length === 1
                            ? boosts[0][0]
                            : boosts.map(([name, f]) => `${name} (×${f})`).join(' and ')}
                    </p>
                )}
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Accept</button>
                </div>
            </div>
        </div>
    )
}

export default ClaimedRewardsModal
