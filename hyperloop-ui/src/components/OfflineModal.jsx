import { useEffect, useRef, useState } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import helloIcon from '../assets/misc/hello.png'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import { playClickSound2, playHoverSound, playWorkClickSound } from '../utils/sound.js'
import { getPlayerName } from '../utils/emailEngine.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './PopupKit.css'
import './OfflineModal.css'

const DOUBLE_COST = 20

function formatDuration(seconds) {
    const d = Math.floor(seconds / 86400)
    const h = Math.floor((seconds % 86400) / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    if (d > 0) return `${d}d ${h}h ${m}m`
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m} ${m === 1 ? 'minute' : 'minutes'}`
    return 'a moment'
}

// "Welcome back, Cathal": the first word of the Manager Name, as on the daily bonus
function welcomeTitle() {
    const name = getPlayerName()
    return name ? `Welcome back, ${name.split(' ')[0]}` : 'Welcome back!'
}

// ranksFor(amount): how many ranks collecting that much cash would gain (offline earnings count towards XP)
function OfflineModal({ offlineSeconds, awaySeconds, offlineIncome, arrived = 0, departed = 0, passengers = 0, onCollect, reputation, onSpendRep, bonusFactor = 2, ranksFor = () => 0 }) {
    const [doubled, setDoubled] = useState(false)
    const canDouble = reputation >= DOUBLE_COST && !doubled
    const displayIncome = doubled ? Math.floor(offlineIncome * bonusFactor) : Math.floor(offlineIncome)
    const bonusWord = bonusFactor >= 4 ? 'Quadruple' : bonusFactor >= 3 ? 'Triple' : 'Double'
    const [title] = useState(welcomeTitle)

    const collect = () => { playClickSound2(); playWorkClickSound(); onCollect(displayIncome) }
    // Enter collects, unless a button has focus (then Enter already does that button's own job)
    const collectRef = useRef(null)
    useEffect(() => { collectRef.current = collect })
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('button'))) collectRef.current() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // offlineSeconds is the time that's paid for, which stops at the offline cap; awaySeconds is how long the player
    // was really gone (older saved payouts don't have it, and then the paid-for time is all there is)
    const away = Math.max(awaySeconds || 0, offlineSeconds)

    // The figure counts up when the modal opens, and again from the old figure when it's doubled
    const shownIncome = useCountUp(displayIncome)
    const ranks = ranksFor(displayIncome)
    const trophy = <img src={reputationIcon} alt="Reputation" className="offline-inline-icon" />

    return (
        <div className="modal-overlay">
            {/* The shared popup frame (PopupKit.css), not the old ".modal", whose page-wide img and button rules fought this one */}
            <div className="pk-panel offline-modal" role="dialog" aria-label="Welcome back">
                <img src={helloIcon} alt="" className="offline-icon" />
                <p className="pk-tag">While you were away</p>
                {/* A long name gets a smaller heading, and a single very long word may break rather than overflow */}
                <h2 className={`pk-title offline-title${title.length > 28 ? ' offline-title-long' : ''}`}>{title}</h2>
                <p className="pk-sub">
                    You were away for <strong>{formatDuration(away)}</strong>
                </p>
                {(arrived > 0 || departed > 0 || passengers > 0) && (
                    <div className="offline-stats">
                        <div className="offline-stat"><strong>{arrived.toLocaleString('en-GB')}</strong><span>{arrived === 1 ? 'arrival' : 'arrivals'}</span></div>
                        <div className="offline-stat"><strong>{departed.toLocaleString('en-GB')}</strong><span>{departed === 1 ? 'departure' : 'departures'}</span></div>
                        {passengers > 0 && <div className="offline-stat"><strong>{passengers.toLocaleString('en-GB')}</strong><span>passengers</span></div>}
                    </div>
                )}
                <div className="offline-earnings-box">
                    <span className="offline-earnings-label">Offline earnings</span>
                    <span className="offline-earnings-amount">
                        <AbbreviatedNumber value={shownIncome} icon={cashIcon} iconAlt="£" iconSize={24} iconStyle={{ objectFit: 'contain' }} exact={false} />
                    </span>
                    {/* What the figure is made of, so a multiplier reads as a breakdown rather than as part of the number */}
                    {doubled && (
                        <span className="offline-earnings-breakdown">
                            <AbbreviatedNumber value={Math.floor(offlineIncome)} exact={false} /> × {bonusFactor} ({bonusWord} bonus)
                        </span>
                    )}
                    {/* Unlike the daily bonus, offline earnings count towards ranking up */}
                    <span className={`offline-rank${ranks > 0 ? ' offline-rank-up' : ''}`}>
                        {ranks > 0 ? `Collecting ranks you up ${ranks === 1 ? 'once' : ranks === 2 ? 'twice' : `${ranks} times`}` : 'Counts towards ranking up'}
                    </span>
                </div>
                {/* Double it (optional) above Collect (the main button), as on the daily bonus */}
<<<<<<< HEAD
                {!doubled && (
                    <button
                        className={`offline-double-btn${canDouble ? '' : ' offline-double-btn-locked'}`}
                        aria-disabled={!canDouble}
                        onMouseEnter={() => { if (canDouble) playHoverSound() }}
                        onClick={() => {
                            if (!canDouble) { refuseForReputation(reputation < DOUBLE_COST); return }
                            playClickSound2()
                            onSpendRep(DOUBLE_COST)
                            setDoubled(true)
                        }}
                    >
                        {/* The reward first, then what it costs, so the figure can't be read as the price */}
                        {canDouble
                            ? <span>{bonusWord} to <AbbreviatedNumber value={Math.floor(offlineIncome * bonusFactor)} exact={false} /> for {trophy}{DOUBLE_COST} Reputation</span>
                            : <span>{bonusWord} to <AbbreviatedNumber value={Math.floor(offlineIncome * bonusFactor)} exact={false} />: needs {trophy}{DOUBLE_COST} (you have {reputation})</span>}
=======
                <div className="pk-actions">
                    {!doubled && (
                        <button
                            className={`pk-btn-secondary offline-double-btn${canDouble ? '' : ' offline-double-btn-locked'}`}
                            aria-disabled={!canDouble}
                            onMouseEnter={() => { if (canDouble) playHoverSound() }}
                            onClick={() => {
                                if (!canDouble) { playNotEnoughFundsSound(); return }
                                playClickSound2()
                                onSpendRep(DOUBLE_COST)
                                setDoubled(true)
                            }}
                        >
                            {/* The reward first, then what it costs, so the figure can't be read as the price */}
                            {canDouble
                                ? <span>{bonusWord} to <AbbreviatedNumber value={Math.floor(offlineIncome * bonusFactor)} exact={false} /> for {trophy}{DOUBLE_COST} Reputation</span>
                                : <span>{bonusWord} to <AbbreviatedNumber value={Math.floor(offlineIncome * bonusFactor)} exact={false} />: needs {trophy}{DOUBLE_COST} (you have {reputation})</span>}
                        </button>
                    )}
                    <button className="pk-btn offline-collect" onMouseEnter={() => playHoverSound()} onClick={collect}>
                        Collect
>>>>>>> 6a988a9240ad9cc7ef34db28d01e54a76c947fa4
                    </button>
                </div>
            </div>
        </div>
    )
}

// Eases a shown number from where it was to the new value over about a second
function useCountUp(target, duration = 900) {
    const [shown, setShown] = useState(0)
    const fromRef = useRef(0)
    const shownRef = useRef(0)
    useEffect(() => {
        fromRef.current = shownRef.current
        const start = performance.now()
        let frame
        const step = (now) => {
            const t = Math.min(1, (now - start) / duration)
            const eased = 1 - Math.pow(1 - t, 3)
            const v = Math.round(fromRef.current + (target - fromRef.current) * eased)
            shownRef.current = v
            setShown(v)
            if (t < 1) frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
        return () => cancelAnimationFrame(frame)
    }, [target, duration])
    return shown
}

export default OfflineModal