import { useState, useEffect } from 'react'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import increaseIcon from '../assets/misc/increase.png'
import decreaseIcon from '../assets/misc/decrease.png'
import rightArrow from '../assets/misc/rightArrow.png'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './EventModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { upgradePicture } from '../utils/upgradePicture.js'

// "Tokyo", "Tokyo and Lima", "Tokyo, Lima and Perth"
const listNames = (names) => names.length <= 1 ? (names[0] || '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

function EventModal({ event, onContinue, terminalName }) {
    // Escape = Continue: an event popup is only a notice, the event carries on either way
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    // Count down to the event's real end time, not from the full length when the popup happens to appear (bug #122)
    const remaining = () => event.expiresAt ? Math.max(0, Math.ceil((event.expiresAt - Date.now()) / 1000)) : (event.durationSeconds || 0)
    const [secondsLeft, setSecondsLeft] = useState(remaining)

    useEffect(() => {
        if (!event.durationSeconds) return
        const timer = setInterval(() => {
            const next = event.expiresAt ? remaining() : null
            setSecondsLeft(prev => {
                const value = next !== null ? next : prev - 1
                if (value <= 0) { clearInterval(timer); return 0 }
                return value
            })
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    const isPositive = event.type === 'positive'

    // Shown as their own small tags under the main effect line, rather than folded into that sentence - with
    // both a duration change and Pizza Parties active, the sentence ran long enough to wrap mid-phrase inside
    // the fixed-width effect box, which read as cramped rather than just long.
    const durationTag = event.durationModifier
        ? `${event.durationModifier.direction === 'longer' ? '+' : ''}${event.durationModifier.percent}% ${event.durationModifier.direction}`
        : null
    // Pizza Parties doubles a boost's extra, not the whole multiple (6× becomes 11×, see fireEvent), so a multiple shows
    // what it was before; a lump sum is doubled outright
    const times = (m) => `${Math.round(m * 10) / 10}×`
    const boosted = event.effect?.multiplier
    // The arrow is rightArrow.png used as a mask over the tag's text colour (as on the opening screen's Back button)
    const pizzaTag = !event.pizzaBoosted ? null
        : Number.isFinite(boosted) && (event.effectType === 'passiveBoost' || event.effectType === 'workBoost')
            ? <>{times(1 + (boosted - 1) / PRESTIGE_VALUES.pizzaParties)}<span className="event-tag-arrow" style={{ WebkitMaskImage: `url(${rightArrow})`, maskImage: `url(${rightArrow})` }} role="img" aria-label="to" />{times(boosted)} (Pizza Parties)</>
            : '×2 (Pizza Parties)'
    const modifierTags = [['duration', durationTag], ['pizza', pizzaTag]].filter(([, tag]) => tag)

    // Home cities don't all use £, so the amount is shown next to the generic cash icon rather than a £ sign (bug #211)
    const cashIconEl = <img src={cashIcon} alt="cash" className="cash-icon" style={{ width: '14px', height: '14px', verticalAlign: 'middle' }} />

    // In place of the plain green ▲ / red ▼ triangle, used both in the small type label and the effect box below it
    const trendIconEl = <img src={isPositive ? increaseIcon : decreaseIcon} alt="" className="event-trend-icon" />

    // "for 2m 17s" rather than "for 137s" once it's over a minute
    const forTime = (sec) => sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`

    const getEffectText = () => {
        if (event.effectType === 'instantCash') return <>{cashIconEl}{Number.isFinite(event.instantCashAmount) && <AbbreviatedNumber value={event.instantCashAmount} />} added to your balance</>
        // The loss is capped at the balance, so with an empty treasury there is nothing to take
        if (event.effectType === 'instantCashLoss' && event.instantCashAmount === 0) return <>Nothing taken: your balance is already {cashIconEl}<AbbreviatedNumber value={0} /></>
        if (event.effectType === 'instantCashLoss') return <>{cashIconEl}{Number.isFinite(event.instantCashAmount) && <AbbreviatedNumber value={Math.abs(event.instantCashAmount)} />} taken from your balance</>
        // A boost reads as a plain multiple (6× is quicker to take in than +500%); a cut stays a percentage (-50%)
        if (event.effectType === 'passiveBoost') return `${times(event.effect.multiplier)} passive income for ${forTime(secondsLeft)}`
        if (event.effectType === 'passivePenalty') return `-${Math.round((1 - event.effect.multiplier) * 100)}% passive income for ${forTime(secondsLeft)}`
        if (event.effectType === 'workBoost') return `${times(event.effect.multiplier)} work earnings for ${forTime(secondsLeft)}`
        if (event.effectType === 'workPenalty') return `-${Math.round((1 - event.effect.multiplier) * 100)}% work earnings for ${forTime(secondsLeft)}`
        return ''
    }

    const description = typeof event.description === 'function'
        ? event.description(terminalName || 'your terminal', event)
        : event.description

    return (
        <div className="modal-overlay">
            <div className={`event-modal ${isPositive ? 'event-positive' : 'event-negative'}`}>
                <p className="event-type-label">{trendIconEl} {isPositive ? 'POSITIVE EVENT' : 'NEGATIVE EVENT'}</p>
                <h2 className="event-title">{event.title}</h2>
                <p className="event-description">{description}</p>
                {event.celebrityHint && <p className="event-hint">Keep an eye on the Terminal Board...</p>}
                {/* Opening Party started this one (a Tier 3 city just connected), and may have ended a bad one to do it */}
                {event.openingParty && (
                    <div className="event-party" data-testid="event-opening-party">
                        {upgradePicture('Opening Party') && <img className="event-party-icon" src={upgradePicture('Opening Party')} alt="" />}
                        <span className="event-party-text">
                            <strong>Opening Party{event.openingParty.cities?.length ? ` for ${listNames(event.openingParty.cities)}` : ''}</strong>
                            {event.openingParty.cutShort && <span>Ended “{event.openingParty.cutShort}” early</span>}
                        </span>
                    </div>
                )}
                {/* The effects as matching rows - the event's own, then any Reputation it brings or takes (a positive event's
                    bonus from Improved Accessibility Services / News Column; a negative passive event's loss, which Legal
                    Loopholes stops) - so the Reputation isn't only a sound. */}
                <div className="event-effects">
                    {/* The event's own effect with its modifier tags kept together, a little apart from the Reputation below -
                        so "×2 (Pizza Parties)" reads as belonging to the effect, not to the Reputation */}
                    <div className="event-effect-group">
                        <div className="event-effect-row">
                            {trendIconEl}
                            <span className="event-effect-text">{getEffectText()}</span>
                        </div>
                        {modifierTags.length > 0 && (
                            <div className="event-modifier-tags">
                                {modifierTags.map(([key, tag]) => <span key={key} className="event-modifier-tag">{tag}</span>)}
                            </div>
                        )}
                    </div>
                    {event.eventRepBonus > 0 && (
                        <div className="event-effect-group">
                            <div className="event-effect-row">
                                <img src={reputationIcon} alt="" className="event-rep-icon" />
                                <span className="event-effect-text">+{event.eventRepBonus} Reputation</span>
                            </div>
                            {/* News Column doubled it (see App.jsx): tagged like Pizza Parties, so the bigger figure has a reason */}
                            {isPositive && PrestigeManager.owns('newsColumn') && (
                                <div className="event-modifier-tags"><span className="event-modifier-tag">×2 (News Column)</span></div>
                            )}
                        </div>
                    )}
                    {/* Legal Loopholes: a negative passive event would have taken Reputation, and didn't */}
                    {event.effectType === 'passivePenalty' && !(event.eventRepLoss > 0) && PrestigeManager.owns('legalLoopholes') && (
                        <div className="event-effect-group">
                            <div className="event-effect-row">
                                <img src={reputationIcon} alt="" className="event-rep-icon" />
                                <span className="event-effect-text event-saved-text">No Reputation lost</span>
                            </div>
                            <div className="event-modifier-tags"><span className="event-modifier-tag event-modifier-tag-saved">Legal Loopholes</span></div>
                        </div>
                    )}
                    {event.eventRepLoss > 0 && (
                        <div className="event-effect-row">
                            <img src={reputationIcon} alt="" className="event-rep-icon" />
                            <span className="event-effect-text event-negative-text">-{event.eventRepLoss} Reputation</span>
                        </div>
                    )}
                </div>
                <button
                    className="event-continue-btn"
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); onContinue() }}
                >
                    Continue
                </button>
            </div>
        </div>
    )
}

export default EventModal