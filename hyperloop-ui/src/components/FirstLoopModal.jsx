import { useEffect, useRef, useState } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import './FirstLoopModal.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { timeString } from '../utils/loops.js'
import { automateTimetable } from '../utils/timetable.js'
import { AUTOMATE_SCHEDULE_REP_COST } from 'Managers/ProgressionManager/ProgressionManager.js'
import reputationIcon from '../assets/misc/reputation.png'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useHoverTip } from '../components/useHoverTip.jsx'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'

// Shown after the first city is connected: nothing runs until a departure is scheduled, so this points the player at
// both ways of doing it. `onSchedule` opens the board on the Schedule loop screen; `onViewBoard` opens it as it is.
// Automate here costs the same Reputation as the Departure Board's own button (see AUTOMATE_SCHEDULE_REP_COST) -
// kept in step so a first-time player isn't taught a different price to the one they'll see from then on.
export default function FirstLoopModal({ purchasedCities, reputation = 0, progressionManager = null, onSchedule, onViewBoard, onAutomated = () => {}, onSave = () => {}, onClose }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // Escape is Close / Later: the prompt is only a reminder, and scheduling stays the player's choice
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const [result, setResult] = useState(null)

    // The real Reputation, not the prop, which can be a second old (bug #170) - same convention as the board.
    const canAffordAutomate = () => !progressionManager || progressionManager.reputation >= AUTOMATE_SCHEDULE_REP_COST

    const automate = () => {
        if (!canAffordAutomate()) { refuseForReputation(); return }
        playClickSound2()
        const outcome = automateTimetable(purchasedCities)
        if (outcome.added.length > 0) {
            // Only actually scheduling something costs Reputation - a click that does nothing isn't charged for.
            progressionManager?.addReputation(-AUTOMATE_SCHEDULE_REP_COST)
            onSave()
            onAutomated()
        }
        setResult(outcome)
    }

    const tooPoor = reputation < AUTOMATE_SCHEDULE_REP_COST
    // The city just connected (the newest one; the first in the list is the home terminal)
    const city = purchasedCities.length > 1 ? purchasedCities[purchasedCities.length - 1] : null
    // Several connected together (Connect all affordable, say): they're counted rather than one of them named
    const connectedCount = Math.max(0, purchasedCities.length - 1)
    const several = connectedCount > 1
    const flag = city && !several ? flagSrc(countryFlags[city.country]) : null

    // Enter does the main button (Schedule a loop; View the board once automated), unless a button has focus
    const mainRef = useRef(null)
    useEffect(() => { mainRef.current = result ? onViewBoard : onSchedule })
    useEffect(() => {
        const onKey = (e) => {
            if (e.key !== 'Enter' || (e.target instanceof HTMLElement && e.target.closest('button'))) return
            playClickSound2(); mainRef.current?.()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    return (
        <div className="firstloop-overlay">
            <div className="firstloop-panel" role="dialog" aria-label="Schedule your first loop">
                <p className="firstloop-tag">{result ? 'ALL SET' : 'NEXT STEP'}</p>
                {flag && !result && <img src={flag} alt="" className="firstloop-flag" style={{ width: '40px', height: 'auto', border: '1px solid rgba(0,0,0,0.15)', borderRadius: '3px' }} />}
                <h2 className="firstloop-title">
                    {result ? (result.added.length > 1 ? 'Loops scheduled!' : 'Loop scheduled!') : several ? `${connectedCount} cities are connected!` : city ? `${city.name} is connected!` : 'Your first city is connected!'}
                </h2>
                {result ? (
                    <>
                        <ul className="firstloop-result">
                            {result.added.map(s => (
                                <li key={s.name}><b>{s.name}</b> leaves at {timeString(s.minuteOfDay)} from Gate {s.gate}</li>
                            ))}
                        </ul>
                        <p className="firstloop-text">You can change the time and gate any time from the Terminal Board.</p>
                        <div className="firstloop-actions">
                            <div className="firstloop-choice">
                                <button className="firstloop-btn firstloop-btn-primary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onViewBoard() }}>View the board</button>
                            </div>
                        </div>
                        <button className="firstloop-later" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Close</button>
                    </>
                ) : (
                    <>
                        <p className="firstloop-text">
                            {several
                                ? <>They earn nothing until loops are scheduled for them. <strong>Automate</strong> sets them all up at once, or schedule them one by one.</>
                                : <>It earns nothing until a loop is scheduled for it. <strong>Schedule one</strong> to get passengers moving!</>}
                        </p>
                        <div className="firstloop-actions">
                            <div className="firstloop-choice">
                                <button className="firstloop-btn firstloop-btn-primary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onSchedule() }}>{several ? 'Schedule loops' : 'Schedule a loop'}</button>
                                <span className="firstloop-caption">Free: you pick the time and gate</span>
                            </div>
                            <div className="firstloop-choice">
                                <button
                                    className="firstloop-btn firstloop-btn-secondary"
                                    aria-disabled={tooPoor}
                                    onMouseEnter={e => { if (!tooPoor) playHoverSound(); tip.enter(e, 'automate') }}
                                    onMouseLeave={tip.leave}
                                    onClick={automate}
                                >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                        {several ? 'Automate all' : 'Automate it'}
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '0.8rem' }}>
                                            (<img src={reputationIcon} alt="Reputation" style={{ width: '12px', height: '12px', border: 'none', verticalAlign: 'middle' }} />{AUTOMATE_SCHEDULE_REP_COST})
                                        </span>
                                    </span>
                                    {tooPoor && tip.show('automate', `Needs ${AUTOMATE_SCHEDULE_REP_COST} Reputation (you have ${reputation})`)}
                                </button>
                                <span className="firstloop-caption">{AUTOMATE_SCHEDULE_REP_COST} Reputation: the game picks the time and gate</span>
                            </div>
                        </div>
                        <p className="firstloop-tip">
                            When a loop is about to leave or has just arrived, a pop-up lets you give a <strong>farewell</strong> or
                            <strong> greeting</strong> to earn Reputation.
                        </p>
                        <button className="firstloop-later" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Later</button>
                        <p className="firstloop-later-note">You can schedule loops any time from the Terminal Board (top right).</p>
                    </>
                )}
            </div>
        </div>
    )
}
