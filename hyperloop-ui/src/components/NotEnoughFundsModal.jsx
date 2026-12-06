import './PopupKit.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import poorIcon from '../assets/misc/poor.png'
import cashIcon from '../assets/misc/cash.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import boardIcon from '../assets/misc/board.png'
import constructionIcon from '../assets/misc/construction.png'

// "Not enough funds!" when a city can't be connected or a development built: how much more is needed (the cost and
// what the player has, at the moment they clicked), then a few quick ways to earn it. Same frame as the other
// popups (PopupKit.css). `action` finishes "...to {action}": 'connect this city', or 'build Bakery' / 'launch October
// Ticket Deals' (the development's own name). No colon after it, as a name can have one of its own ("Advertising Campaign: Ireland").
export default function NotEnoughFundsModal({ cost = 0, balance = 0, action, onClose }) {
    const short = Math.max(0, Math.ceil(cost - balance))
    const close = () => { playClickSound2(); onClose() }
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="pk-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Not enough funds">
                <img src={poorIcon} alt="" className="notenoughrep-icon" />
                <h2 className="pk-title">Not enough funds!</h2>
                {short > 0 ? (
                    <>
                        <p className="pk-sub">You need this much more to {action}</p>
                        <div className="pk-pills">
                            <span className="pk-pill"><img src={cashIcon} alt="£" /><AbbreviatedNumber value={short} /></span>
                        </div>
                        <p className="pk-sub nef-split">
                            It costs <img src={cashIcon} alt="£" /><AbbreviatedNumber value={cost} />, and you have <img src={cashIcon} alt="£" /><AbbreviatedNumber value={Math.floor(balance)} />.
                        </p>
                    </>
                ) : (
                    <p className="pk-sub">You need more money to {action}.</p>
                )}
                <div className="pk-points">
                    <div className="pk-point"><img src={portfolioIcon} alt="" /><p>Keep pressing <strong>Work</strong> for quick cash.</p></div>
                    <div className="pk-point"><img src={boardIcon} alt="" /><p>Make sure every connected city has a <strong>scheduled loop</strong>.</p></div>
                    <div className="pk-point"><img src={constructionIcon} alt="" /><p>Build <strong>developments</strong> for more income.</p></div>
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={close}>Got it</button>
                </div>
            </div>
        </div>
    )
}
