import './PopupKit.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import ArrowIcon from './ArrowIcon.jsx'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import fireworksIcon from '../assets/misc/fireworks.png'

// "Upgrade Bakery" / "Upgrade the line to Rome": one more level of a 10-level upgrade. The level it's at as pips with
// the next one lit, what that level adds, the running total after it, and Upgrade with its cost - greyed, with what's
// missing under it, when it can't be afforded yet (like Connect and Build).
//   info            the cost info the managers already work out: { nextLevel, boostPct, totalPct, cashCost, repCost }
//   cashDiscountPct a cash discount already baked into cashCost, flagged on the button (Star Architect Recruitment)
//   repDiscount     Good Standing's half-price Reputation, already baked into repCost, flagged the same way
//   balance / reputation   for what's shown only: onUpgrade checks the real figures itself
// Escape is handled by the page that opens it, as before.
export default function LevelUpModal({ tag, title, info, cashDiscountPct = 0, repDiscount = false, balance, reputation, onUpgrade, onClose }) {
    const { nextLevel, boostPct, totalPct, cashCost, repCost = 0 } = info
    const level = nextLevel - 1
    const shortCash = Math.max(0, Math.ceil(cashCost - balance))
    const shortRep = Math.max(0, repCost - reputation)
    const canAfford = shortCash === 0 && shortRep === 0
    const isMax = nextLevel === 10
    // A level multiplies the income on top of every other boost (the income breakdown lists it as its own ×), so it's shown
    // as a multiplier: "+40% income" read as one more boost to add to the others, which it isn't
    const times = pct => `×${Number((1 + pct / 100).toFixed(2))}`
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="pk-panel levelup-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Upgrade ${title}`}>
                <p className="pk-tag">{tag}</p>
                <h2 className="pk-title">{title}</h2>
                <p className="pk-sub">Level {level} <ArrowIcon size="0.8em" style={{ margin: '0 4px' }} /> <strong>Level {nextLevel}</strong></p>
                <div className="levelup-pips" aria-hidden="true">
                    {Array.from({ length: 10 }, (_, i) => <span key={i} className={i < level ? 'on' : i === level ? 'next' : ''} />)}
                </div>
                <div className="pk-pills">
                    <span className="pk-pill">{times(totalPct - boostPct)} <ArrowIcon size="0.8em" style={{ margin: '0 3px' }} /> {times(totalPct)} income</span>
                </div>
                <p className="levelup-total">
                    {isMax
                        ? <><img src={fireworksIcon} alt="" /> The last level: <strong>{times(totalPct)}</strong>, on top of your other boosts</>
                        : <>Multiplies its income on top of your other boosts</>}
                </p>
                <div className="pk-actions">
                    <button
                        className="pk-btn connectcity-btn"
                        aria-disabled={!canAfford}
                        onMouseEnter={() => { if (canAfford) playHoverSound() }}
                        onClick={onUpgrade}
                    >
                        Upgrade (<img src={cashIcon} alt="£" /><AbbreviatedNumber value={cashCost} exact={false} />
                        {cashDiscountPct > 0 && <span className="devbuild-discount">&nbsp;(-{cashDiscountPct}%)</span>}
                        {repCost > 0 && <>&nbsp;+&nbsp;<img src={reputationIcon} alt="rep" />{repCost}{repDiscount && <span className="devbuild-discount">&nbsp;(-50%)</span>}</>})
                    </button>
                    {!canAfford && (
                        <p className="connectcity-short">
                            Need {shortCash > 0 && <><img src={cashIcon} alt="£" /><AbbreviatedNumber value={shortCash} /></>}
                            {shortCash > 0 && shortRep > 0 && <span>&nbsp;and</span>}
                            {shortRep > 0 && <><img src={reputationIcon} alt="rep" />{shortRep}</>}
                            <span>&nbsp;more</span>
                        </p>
                    )}
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Cancel</button>
                </div>
            </div>
        </div>
    )
}
