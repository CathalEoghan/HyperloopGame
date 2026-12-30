import { useEffect } from 'react'
import { playBoardClickSound as playClickSound2, playBoardHoverSound as playHoverSound, playDelaySound, playNotEnoughFundsSound } from '../utils/sound.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './DelayModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { delayRefusalRepCost } from '../utils/delayCosts.js'

// rank: what refusing costs climbs with it (utils/delayCosts.js). firstDelay: the terminal's first one ever, which says
// delays are a thing now - there's no "unlocked" popup for them any more.
function DelayModal({ delay, onCompensate, onDismiss, economyManager, balance, rank, firstDelay = false }) {
    // Reputation lost for refusing outright, before any delayRepCostReduction upgrade
    const baseRepCost = delayRefusalRepCost(rank)
    // Escape does nothing here (a delay has to be answered), but it is caught so it doesn't close a panel hidden underneath
    useEscapeToClose(() => {})
    const adjustedCompensation = economyManager
        ? economyManager.calculateDelayCompensation(delay.compensation)
        : delay.compensation
    const adjustedRepCost = economyManager
        ? economyManager.calculateDelayRepCost(baseRepCost)
        : baseRepCost

    // What owned upgrades have taken off, so the buttons can say so: a percentage off the compensation (Quiet Room, Prayer
    // Room...), and a share off the Reputation lost for refusing (Service Delivery Training)
    const compensationCutPct = Math.round((economyManager?.getDelayCompensationReduction?.() ?? 0) * 100)
    const repCostCutPct = Math.round((economyManager?.getDelayRepCostReduction?.() ?? 0) * 100)

    const canAffordCompensation = balance >= adjustedCompensation

    useEffect(() => {
        playDelaySound()
    }, [])

    return (
        <div className="delay-overlay">
            <div className="delay-modal">
                <p className="delay-header">LOOP DELAYED</p>
                <div className="delay-divider" aria-hidden="true" />
                <p className="delay-message">
                    {delay.kind === 'arrival'
                        ? <>The <strong>{delay.originalTime}</strong> loop from <strong>{delay.name}</strong> is running late due to {delay.reason || 'unforeseen circumstances'}.</>
                        : <>The <strong>{delay.originalTime}</strong> loop to <strong>{delay.name}</strong> has been delayed due to {delay.reason || 'unforeseen circumstances'}.</>}
                </p>
                <p className="delay-newtime">
                    {delay.kind === 'arrival' ? 'New arrival time' : 'New departure time'}: <strong>{delay.newTime}</strong>
                </p>
                <p className="delay-subtext">
                    Passengers are angry and some are demanding compensation.
                </p>
                {firstDelay && <p className="delay-first-note">Your terminal is busy enough now that loops can be delayed from time to time.</p>}
                <div className="delay-buttons">
                    {/* Can't afford it: a greyed button that says why, rather than the accent button at half opacity, whose
                        hover fill showed through as a muddy brown */}
                    <button className={`delay-btn-compensate${canAffordCompensation ? '' : ' delay-btn-locked'}`}
                        onMouseEnter={() => { if (canAffordCompensation) playHoverSound() }}
                        onClick={() => {
                            if (!canAffordCompensation) { playNotEnoughFundsSound(); return; }
                            playClickSound2();
                            onCompensate(adjustedCompensation);
                        }}>
                        <span className="delay-btn-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            Issue compensation <span className="delay-btn-cost">(<AbbreviatedNumber value={adjustedCompensation} icon={cashIcon} iconAlt="£" iconSize={14} exact={false} />)</span>
                        </span>
                        {!canAffordCompensation && <span className="delay-btn-note">Not enough cash</span>}
                        {canAffordCompensation && compensationCutPct > 0 && <span className="delay-btn-note">-{compensationCutPct}% reduced cost</span>}
                    </button>
                    <button className="delay-btn-dismiss"
                        onMouseEnter={() => playHoverSound()}
                        onClick={() => { playClickSound2(); onDismiss(adjustedRepCost) }}>
                        <span className="delay-btn-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            Refuse compensation <span className="delay-btn-cost">(-<img src={reputationIcon} alt="rep" style={{ width: '14px', height: '14px', verticalAlign: 'middle', border: 'none', borderRadius: '0' }} />{adjustedRepCost})</span>
                        </span>
                        {repCostCutPct > 0 && <span className="delay-btn-note">-{repCostCutPct}% reduced cost</span>}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default DelayModal