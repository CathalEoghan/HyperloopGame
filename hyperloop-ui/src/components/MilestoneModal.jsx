import { useEffect } from 'react'
import { playClickSound2, playRankUpSound, playHoverSound } from '../utils/sound.js'
import fireworksIcon from '../assets/misc/fireworks.png'
import './MilestoneModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

// The rank of the milestone after each one. Rank 200 (VIP Pods) is the last, so it shows none.
const NEXT_MILESTONE_RANK = { 10: 25, 25: 50, 50: 100, 100: 200 }

function MilestoneModal({ milestone, onContinue }) {
    // A notice, so Escape does what its button does
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    useEffect(() => {
        playRankUpSound()
    }, [])

    return (
        <div className="modal-overlay">
            <div className="milestone-modal">
                {/* "NEW MILESTONE" here and "NEW FEATURE" on the feature popups, so the two kinds are told apart at a glance */}
                <p className="milestone-new-tag">NEW MILESTONE</p>
                <p className="milestone-rank-label">RANK {milestone.rank}</p>
                <img src={fireworksIcon} alt="milestone" style={{ width: '56px', height: '56px', border: 'none', borderRadius: '0' }} />
                <h2 className="milestone-heading">Milestone reached!</h2>
                <p className="milestone-message">
                    Congratulations on reaching Rank {milestone.rank}! You've unlocked a special development for your terminal.
                </p>
                <div className="milestone-reward-box">
                    <span className="milestone-reward-label">Special Unlock</span>
                    <span className="milestone-reward-name">{milestone.upgradeName}</span>
                </div>
                {NEXT_MILESTONE_RANK[milestone.rank] && (
                    <p className="milestone-next">Next milestone at Rank {NEXT_MILESTONE_RANK[milestone.rank]}</p>
                )}
                <button
                    className="milestone-claim-btn"
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); onContinue(); }}
                >
                    Claim reward
                </button>
            </div>
        </div>
    )
}

export default MilestoneModal