import { useState, useEffect } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import reputationIcon from '../assets/misc/reputation.png'
import journalIcon from '../assets/misc/guide.png'
import checkIcon from '../assets/misc/check.png'
import { flagSrc } from '../utils/flagSrc.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { CLAIM_ALL_FROM } from './RankUpModal.jsx'
import { playClickSound2, playHoverSound, playDiceRollSound, playTier3CitySound } from '../utils/sound.js'
import './CityChoiceModal.css'

// A rank-up offers a few random cities to choose from (3, or more with Skilled Negotiation Teams; fewer when
// few cities are left). Choosing is a two-step (pick, then confirm) because the choice is final.
// onReroll is left out when there is nothing else to offer. rerollCost is what the game will actually charge:
// 0 with a free re-roll, less with the re-roll discount.
function CityChoiceModal({ hidden = false, cities, waiting = 0, reputation, rerollCost = 15, rerollDiscount = 0, onPick, onReroll, onClaimAll, onOpenJournal }) {
    const [selected, setSelected] = useState(null)
    // Escape must not pick a city (the choice is final), but it must not reach a dialog underneath either, so it is
    // held here and does nothing. Not while hidden: then the popup on top of this one gets Escape.
    useEscapeToClose(() => {}, !hidden)
    // A re-roll replaces the cities, so a selection that is no longer on offer is dropped
    const chosen = cities.includes(selected) ? selected : null
    const canReroll = reputation >= rerollCost

    // A Tier 3 city turning up in the roll is rare enough to get its own fanfare, so pulling one feels
    // like a moment rather than just another option in the list. Fires once per roll (initial offer or
    // re-roll both hand down a fresh cities array), not on every render.
    useEffect(() => {
        if (cities.some(city => city.tier === 3)) playTier3CitySound()
    }, [cities])

    return (
        <div className="citychoice-overlay" style={hidden ? { display: 'none' } : undefined}>
            <div className="citychoice-panel" role="dialog" aria-label="Choose a city">
                <p className="citychoice-tag">NEW CITY</p>
                <h2 className="citychoice-title">Choose a city to unlock</h2>
                <p className="citychoice-sub">
                    {cities.length === 1 ? 'Only one city is left to unlock.' : `Pick one of ${cities.length} cities to unlock.`}
                </p>
                <div className="citychoice-cards">
                    {cities.map(city => (
                        <button
                            key={city.name}
                            className={`citychoice-card${city.tier === 3 ? ' citychoice-card-tier3' : ''}${chosen === city ? ' citychoice-card-on' : ''}`}
                            onMouseEnter={() => playHoverSound()}
                            onClick={() => { playClickSound2(); setSelected(city) }}
                            aria-pressed={chosen === city}
                        >
                            {chosen === city && <img src={checkIcon} alt="" className="citychoice-check" />}
                            <img className="citychoice-image" src={cityThumbnails[city.name]} alt={city.name} />
                            <span className="citychoice-name">{city.name}</span>
                            <span className="citychoice-meta">
                                {countryFlags[city.country] && <img className="citychoice-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                                {city.country}
                            </span>
                            <span className="citychoice-tier">Tier {city.tier}</span>
                        </button>
                    ))}
                </div>
                {onReroll && (
                    <button
                        className="citychoice-reroll"
                        aria-disabled={!canReroll}
                        onMouseEnter={() => { if (canReroll) playHoverSound() }}
                        onClick={() => {
                            if (canReroll) { playClickSound2(); playDiceRollSound(); onReroll() }
                            else refuseForReputation()
                        }}
                        style={{ opacity: canReroll ? 1 : 0.5 }}
                    >
                        {rerollCost === 0
                            ? <span>Free re-roll</span>
                            : <span>
                                {canReroll ? 'Re-roll choices' : 'Need'} (<img className="citychoice-rep" src={reputationIcon} alt="rep" />{rerollCost})
                                {/* Flexible Network Contracts' flat Reputation discount - shown the same way the Development
                                    page's Build/Upgrade costs flag their own discounts, so it isn't invisible once owned. */}
                                {rerollDiscount > 0 && <span style={{ color: 'var(--ui-accent-on-light, var(--ui-accent, #f5a623))', fontSize: '0.78rem', marginLeft: '2px' }}>(-{rerollDiscount} Rep)</span>}
                                {!canReroll && ` to re-roll (you have ${reputation})`}
                            </span>}
                    </button>
                )}
                {/* Look the offer up before picking: what each city unlocks, and which countries and cities are still to find */}
                {onOpenJournal && (
                    <button className="citychoice-journal" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onOpenJournal() }}>
                        <img src={journalIcon} alt="" />Check the Journal
                    </button>
                )}
                <div className="citychoice-actions">
                    {waiting >= CLAIM_ALL_FROM && onClaimAll && (
                        <button className="citychoice-back" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClaimAll() }}>
                            Claim all {waiting} at random
                        </button>
                    )}
                    <button
                        className="citychoice-confirm"
                        disabled={!chosen}
                        onMouseEnter={() => playHoverSound()}
                        onClick={() => { if (chosen) { playClickSound2(); onPick(chosen) } }}
                    >
                        {chosen ? `Unlock ${chosen.name}` : 'Pick a city'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default CityChoiceModal
