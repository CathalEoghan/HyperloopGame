import { useEffect, useRef, useState } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { playClickSound2, playHoverSound, playDailyLoginSound, playCollectSound, fadeOutOpeningAudio } from '../utils/sound.js'
import { reduceMotion } from '../utils/reduceMotion.js'
import { getPlayerName } from '../utils/emailEngine.js'
import reputationIcon from '../assets/misc/reputation.png'
import cashIcon from '../assets/misc/cash.png'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import PressMeeting from './PressMeeting.jsx'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { loadMeeting, meetingStarted, MAX_REP as PRESS_MAX_REP } from '../utils/pressMeeting.js'
import { setQuizMusic } from '../utils/ambient.js'
import { readStreak } from '../utils/dailyStreak.js'
import flameIcon from '../assets/misc/flame.png'
// The press conference's own picture, the same as its achievements' (Press Champion)
import pressIcon from '../assets/achievement-logos-thumb/pressChampion.webp'
import './DailyLoginModal.css'

const DOUBLE_COST = 20

// "Good morning, Cathal": the time of day, and the Manager Name when there is one
function greeting(now = new Date()) {
    const h = now.getHours()
    // Midnight to noon is morning (2 am included), noon to 6 pm afternoon, then evening
    const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
    const name = getPlayerName()
    return name ? `${part}, ${name.split(' ')[0]}` : part
}

// What the cash is (decided when the bonus was rolled, and kept with it): a share of a day's income, or the minimum a new
// terminal gets while its income is still small. Shown small under the figure.
const BASIS_LINES = {
    quarter: "A quarter of a day's income",
    half: "Half a day's income (Commemorative Displays)",
    minimum: 'The minimum Daily Bonus',
}

// A bonus still owed from an earlier day (it waits until it's collected) says whose it is: "YESTERDAY'S BONUS", or the date
// for an older one. Today's comes straight after it, so its footer says that rather than counting down to midnight.
function owedFrom(day, now = new Date()) {
    const at = Date.parse(day)
    if (!day || !Number.isFinite(at) || day === now.toDateString()) return null
    const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1)
    if (day === yesterday.toDateString()) return "YESTERDAY'S BONUS"
    return `DAILY BONUS · ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }).toUpperCase()}`   // "19 DECEMBER": there's always room for the full month
}

// "13h 22m" until midnight, when the next bonus is ready
function untilMidnight(now = new Date()) {
    const midnight = new Date(now); midnight.setHours(24, 0, 0, 0)
    const mins = Math.max(1, Math.ceil((midnight - now) / 60000))
    const h = Math.floor(mins / 60), m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
}

// The cash figure counts up to its value when the popup opens, and again from there when the bonus is doubled
function useCountUp(target, ms = 700) {
    const [shown, setShown] = useState(0)
    const fromRef = useRef(0)
    useEffect(() => {
        // Reduce Motion: straight to the amount, no counting up (returned as it is, below)
        if (reduceMotion()) { fromRef.current = target; return }
        const from = fromRef.current, start = performance.now()
        let frame
        const step = (t) => {
            const k = Math.min(1, (t - start) / ms)
            const eased = 1 - Math.pow(1 - k, 3)
            const v = Math.round(from + (target - from) * eased)
            setShown(v)
            fromRef.current = v
            if (k < 1) frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
        return () => cancelAnimationFrame(frame)
    }, [target, ms])
    return reduceMotion() ? target : shown
}

// repSources: the names of the owned upgrades that pay the daily Reputation (bug #154)
// onEarnRep: Reputation won at the press conference, saved as each answer is given (App keeps it off the counter until
// Collect, then lands it with the Reputation sound); reputation includes it, so it can pay for Double; onFinishMeeting(earned, mapAnswer): the
// press conference is over (counted for the achievements); onQuizChange(on): it has started or stopped, so the game can
// hold its notifications until it's over; live: the player is in the game, past the Loading screen (the quiz's clocks wait for it);
// pressStats: { attended, perfect }, the lifetime press conference counts, for the summary's last line; day: the date the
// bonus is for (as toDateString gives it), so one still owed from an earlier day says so
function DailyLoginModal({ cashBonus, repBonus, onCollect, reputation, onSpendRep, onEarnRep, onFinishMeeting, onQuizChange, live = true, pressStats = null, repSources = [], interestFactor = 1, basis = null, day = null }) {
    // The press conference (components/PressMeeting.jsx): 'bonus' is this popup's own page, 'meeting' the quiz. A meeting already
    // under way (saved, e.g. before a reload) carries on straight away; one that is over shows what it earned.
    const [view, setView] = useState(() => { const m = loadMeeting(); return m && !m.done && meetingStarted(m) ? 'meeting' : 'bonus' })
    const [meetingRep, setMeetingRep] = useState(() => { const m = loadMeeting(); return m?.done ? m.answers.reduce((sum, a) => sum + (a?.rep || 0), 0) : null })
    const [doubled, setDoubled] = useState(false)
    // The daily streak, for show (utils/dailyStreak.js); today has been counted by the time this opens
    const [streak] = useState(() => readStreak())
    const canDouble = reputation >= DOUBLE_COST && !doubled
    const displayBonus = doubled ? cashBonus * 2 : cashBonus
    const counted = useCountUp(displayBonus)
    const [title] = useState(() => greeting())
    // Both kept up to date while the popup is open: one left up over midnight becomes yesterday's bonus, with today's
    // straight after it, rather than still saying "Next bonus in 23h 59m"
    const [owed, setOwed] = useState(() => owedFrom(day))
    const [countdown, setCountdown] = useState(() => untilMidnight())

    useEffect(() => { playDailyLoginSound() }, [])
    useEffect(() => {
        const id = setInterval(() => { setCountdown(untilMidnight()); setOwed(owedFrom(day)) }, 30000)
        return () => clearInterval(id)
    }, [day])

    const collect = () => { playClickSound2(); playCollectSound(); onCollect(displayBonus) }
    // Collecting ends today's press conference too, so while it hasn't been attended, Collect asks first
    const [confirmSkip, setConfirmSkip] = useState(false)
    // "Collect anyway" can show where Collect was, and Collect and Double where the press conference's last button was:
    // the rest of a double-click on those mustn't skip the press conference, collect or spend Reputation
    const bonusGuard = useDoubleClickGuard()
    const collectOrAsk = () => {
        if (meetingRep === null && !confirmSkip) { playClickSound2(); bonusGuard.shown(); setConfirmSkip(true); return }
        collect()
    }
    const attend = () => { playClickSound2(); setConfirmSkip(false); setView('meeting') }
    // Enter collects (or asks, as above; once asking, Enter takes the main choice, Attend first), unless a button has focus
    // (then Enter already does that button's own job)
    const collectRef = useRef(null)
    useEffect(() => { collectRef.current = confirmSkip && meetingRep === null ? attend : collectOrAsk })
    // Not while the press conference is on, nor while this waits behind the Loading screen: the Enter that leaves that screen
    // used to collect the bonus too, before the player had even seen it
    useEffect(() => {
        if (view !== 'bonus' || !live) return
        const onKey = (e) => { if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLElement && e.target.closest('button'))) collectRef.current() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [view, live])

    // While the press conference is on: its own music instead of the soundtrack, and the game told, so its notifications wait
    const onQuizChangeRef = useRef(onQuizChange)
    useEffect(() => { onQuizChangeRef.current = onQuizChange })
    useEffect(() => {
        const on = view === 'meeting'
        // The Opening audio from entering the game can still be playing: it fades away and stays stopped
        if (on) fadeOutOpeningAudio()
        setQuizMusic(on)
        onQuizChangeRef.current?.(on)
        return () => { if (on) { setQuizMusic(false); onQuizChangeRef.current?.(false) } }
    }, [view])

    if (view === 'meeting') {
        return (
            // The game behind goes dark, so nothing distracts from the questions
            <div className="modal-overlay pm-overlay">
                <div className="daily-login-modal daily-login-modal-meeting">
                    <PressMeeting
                        onEarnRep={onEarnRep}
                        live={live}
                        stats={pressStats}
                        onDone={(earned, mapAnswer) => { bonusGuard.shown(); setMeetingRep(earned); setView('bonus'); onFinishMeeting?.(earned, mapAnswer) }}
                        onLeave={() => { bonusGuard.shown(); setView('bonus') }}
                    />
                </div>
            </div>
        )
    }

    // What the headline figure is made of, so the multipliers read as a breakdown rather than as part of the number
    const multipliers = [interestFactor > 1 && `${interestFactor} (Better Interest Rates)`, doubled && '2 (Double bonus)'].filter(Boolean)
    const trophy = <img src={reputationIcon} alt="Reputation" className="daily-login-inline-icon" />

    return (
        <div className="modal-overlay">
            <div className="daily-login-modal">
                <p className="daily-login-heading">{owed || 'DAILY BONUS'}</p>
                {/* A long name gets a smaller heading, and a single very long word may break rather than overflow */}
                <h2 className={`daily-login-title${title.length > 28 ? ' daily-login-title-long' : ''}`}>{title}</h2>
                <StreakRow streak={streak} />
                <div className="daily-login-rewards">
                    <div className="daily-login-reward-row">
                        <img src={cashIcon} alt="cash" className="daily-login-icon" />
                        <span className="daily-login-reward-text">
                            <AbbreviatedNumber value={counted} exact={false} />
                        </span>
                    </div>
                    {BASIS_LINES[basis] && <p className="daily-login-breakdown">{BASIS_LINES[basis]}</p>}
                    {multipliers.length > 0 && (
                        <p className="daily-login-breakdown">
                            <AbbreviatedNumber value={cashBonus / (interestFactor || 1)} exact={false} />
                            {multipliers.map(m => <span key={m}> × {m}</span>)}
                        </p>
                    )}
                    {/* Like other lump sums, the bonus goes straight to the balance (addBonusCash): no XP */}
                    <p className="daily-login-breakdown daily-login-rank-note">Daily Bonus cash doesn't count towards ranking up</p>
                    {repBonus > 0 && (
                        <div className="daily-login-rep">
                            <div className="daily-login-reward-row">
                                <img src={reputationIcon} alt="reputation" className="daily-login-icon" />
                                <span className="daily-login-reward-text">+{repBonus} Reputation</span>
                            </div>
                            <p className="daily-login-breakdown">{repSources.length > 0 ? `from ${repSources.join(' and ')}` : 'Daily Reputation bonus'}</p>
                        </div>
                    )}
                </div>
                {!doubled && (
                    <button
                        className={`daily-login-double daily-login-wide${canDouble ? '' : ' daily-login-double-off'}`}
                        aria-disabled={!canDouble}
                        onMouseEnter={() => { if (canDouble) playHoverSound() }}
                        onClick={() => {
                            if (bonusGuard.tooSoon()) return
                            if (!canDouble) { refuseForReputation(true); return }
                            playClickSound2()
                            onSpendRep(DOUBLE_COST)
                            setDoubled(true)
                        }}
                    >
                        {canDouble
                            ? <span>Double to <AbbreviatedNumber value={cashBonus * 2} exact={false} /> for {trophy}{DOUBLE_COST} Reputation</span>
                            : <span>Double to <AbbreviatedNumber value={cashBonus * 2} exact={false} />: needs {trophy}{DOUBLE_COST} (you have {reputation})</span>}
                    </button>
                )}
                {meetingRep === null ? (
                    <button
                        className="daily-login-double daily-login-meeting"
                        onMouseEnter={() => playHoverSound()}
                        onClick={attend}
                    >
                        <img src={pressIcon} alt="" className="daily-login-meeting-icon" />
                        <span className="daily-login-meeting-text">
                            <span className="daily-login-meeting-title">{owed ? 'Press conference' : "Today's press conference"}</span>
                            <span className="daily-login-meeting-sub">
                                5 geography questions · up to +{PRESS_MAX_REP}
                                <img src={reputationIcon} alt=" Reputation" className="daily-login-inline-icon" />
                            </span>
                        </span>
                        <span className="daily-login-meeting-go" aria-hidden="true">Attend ›</span>
                    </button>
                ) : (
                    // Done: the same card, quietened, with what it earned
                    <div className="daily-login-meeting daily-login-meeting-done">
                        <img src={pressIcon} alt="" className="daily-login-meeting-icon" />
                        <span className="daily-login-meeting-text">
                            <span className="daily-login-meeting-title">Press conference attended</span>
                            <span className="daily-login-meeting-sub">Come back tomorrow for the next one</span>
                        </span>
                        <span className="daily-login-meeting-earned">
                            +{meetingRep}<img src={reputationIcon} alt=" Reputation" className="daily-login-inline-icon" />
                        </span>
                    </div>
                )}
                {confirmSkip && meetingRep === null ? (
                    // Collect clicked before the press conference: it would be gone for today, so make sure
                    <div className="daily-login-skip">
                        <p className="daily-login-skip-text">{owed
                            ? "Collect without attending this press conference? Today's bonus comes with one of its own."
                            : "Collect without attending today's press conference? It won't come back until tomorrow."}</p>
                        <div className="daily-login-skip-buttons">
                            <button className="daily-login-collect daily-login-skip-attend" onMouseEnter={() => playHoverSound()}
                                onClick={() => { if (!bonusGuard.tooSoon()) attend() }}>
                                Attend first
                            </button>
                            <button className="daily-login-skip-yes" onMouseEnter={() => playHoverSound()} onClick={() => { if (!bonusGuard.tooSoon()) collect() }}>
                                Collect anyway
                            </button>
                        </div>
                    </div>
                ) : (
                    <button className="daily-login-collect" onMouseEnter={() => playHoverSound()} onClick={() => { if (!bonusGuard.tooSoon()) collectOrAsk() }}>
                        Collect
                    </button>
                )}
                <p className="daily-login-next">{owed ? "Today's bonus comes next" : `Next bonus in ${countdown}`}</p>
            </div>
        </div>
    )
}

export default DailyLoginModal

// The streak's flame (assets/misc/flame.png)
const Flame = () => <img className="daily-streak-flame" src={flameIcon} alt="" />

// The streak in the popup: how many days in a row, the week so far as dots, and the best ever when it's longer
function StreakRow({ streak }) {
    const { count, best } = streak
    if (count < 1) return null
    const dots = Math.min(count, 7)
    let note = null
    // A very first day needs no note: "Day 1" says it
    if (count === 1) note = best > 1 ? `New streak · your best is ${best} days` : null
    else if (best > count) note = `Your best is ${best} days`
    else if (count > 1) note = 'Your best yet!'
    return (
        <div className="daily-streak" title="Days in a row you've checked in for the Daily Bonus">
            <div className="daily-streak-main">
                <Flame />
                <span className="daily-streak-count">{count === 1 ? 'Day 1' : `${count}-day streak`}</span>
                <span className="daily-streak-dots" aria-hidden="true">
                    {Array.from({ length: 7 }, (_, i) => <span key={i} className={`daily-streak-dot${i < dots ? ' daily-streak-dot-on' : ''}`} />)}
                </span>
            </div>
            {note && <p className="daily-streak-note">{note}</p>}
        </div>
    )
}
