import { useState, useMemo } from 'react'
import countryFlags from '../data/countryFlags.js'
import { matchesPlace } from '../utils/search.js'
import { playHoverSound, playClickSound2 } from '../utils/sound.js'
import './PopupKit.css'
import './CityPickerModal.css'
import checkIcon from '../assets/misc/check.png'
import { flagSrc } from '../utils/flagSrc.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useScrollFade } from './useScrollFade.js'

const TIERS = [3, 2, 1]

// Used by Lobbying Suavity (any city to unlock on a rank-up) and Personal Favours (any home city for a new run).
// Lobbying Suavity: instead of a random city, the player picks any city that isn't unlocked yet.
// Choosing is a two-step (pick, then confirm) because the choice is final: there is no re-roll.
function CityPickerModal({ hidden = false, cities, onPick, onCancel, title = 'Lobbying Suavity', subtitle = 'Choose any city to unlock. Your choice is final.', confirmLabel = name => `Unlock ${name}`, waiting = 0, onClaimAll }) {
    const [listFade] = useScrollFade()
    const [query, setQuery] = useState('')
    const [tier, setTier] = useState(0)          // 0 = every tier
    const [selected, setSelected] = useState(null)
    // Escape must not pick a city (the choice is final), but it must not reach a dialog underneath either, so it is
    // held here and does nothing. Not while hidden: then the popup on top of this one gets Escape.
    useEscapeToClose(() => {}, !hidden)

    // The best earners first, then alphabetical
    const sorted = useMemo(
        () => [...cities].sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name)),
        [cities]
    )
    const shown = sorted.filter(c =>
        (tier === 0 || c.tier === tier) &&
        (query === '' || matchesPlace(c.name, c.country, query))
    )

    return (
        <div className="citypicker-overlay" style={hidden ? { display: 'none' } : undefined}>
            <div className="citypicker-panel" role="dialog" aria-label="Choose a city">
                <p className="pk-tag">{title}</p>
                <h2 className="pk-title">Choose a city</h2>
                <p className="pk-sub">{subtitle}</p>
                <input
                    className="citypicker-search"
                    type="text"
                    placeholder="Search by city or country"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    // Escape with something typed clears it, as every other search in the game does (and nothing else here)
                    onKeyDown={e => { if (e.key === 'Escape' && query) { e.preventDefault(); e.stopPropagation(); setQuery('') } }}
                    autoFocus
                />
                <div className="citypicker-tiers">
                    {[0, ...TIERS].map(t => (
                        <button
                            key={t}
                            className={`citypicker-tier${tier === t ? ' citypicker-tier-on' : ''}`}
                            onMouseEnter={() => playHoverSound()}
                            onClick={() => { playClickSound2(); setTier(t) }}
                        >{t === 0 ? 'All' : `Tier ${t}`}</button>
                    ))}
                    <span className="citypicker-count">{shown.length} of {cities.length}</span>
                </div>
                <div className="citypicker-list" ref={listFade}>
                    {shown.length === 0 && <p className="citypicker-empty">No city matches that search.</p>}
                    {shown.map(city => {
                        const flag = countryFlags[city.country]
                        return (
                            <button
                                key={city.name}
                                className={`citypicker-row${selected === city ? ' citypicker-row-on' : ''}`}
                                onMouseEnter={() => playHoverSound()}
                                onClick={() => { playClickSound2(); setSelected(city) }}
                            >
                                {flag
                                    ? <img className="citypicker-flag" src={flagSrc(flag)} alt="" loading="lazy" />
                                    : <span className="citypicker-flag" />}
                                <span className="citypicker-name">{city.name}</span>
                                <span className="citypicker-country">{city.country}</span>
                                <span className="citypicker-badge">Tier {city.tier}</span>
                                {selected === city && <img className="citypicker-check" src={checkIcon} alt="Picked" />}
                            </button>
                        )
                    })}
                </div>
                {/* The filled main button (greyed until a city is picked), then Back and Claim all as white ones */}
                <div className="pk-actions citypicker-actions">
                    <button
                        className="pk-btn connectcity-btn citypicker-confirm"
                        aria-disabled={!selected}
                        onMouseEnter={() => { if (selected) playHoverSound() }}
                        onClick={() => { if (!selected) return; playClickSound2(); onPick(selected) }}
                    >{selected ? confirmLabel(selected.name) : 'Pick a city'}</button>
                    <div className="info-btn-row">
                        <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onCancel() }}>Back</button>
                        {onClaimAll && waiting >= 3 && (
                            <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClaimAll() }}>
                                Claim all {waiting} at random
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default CityPickerModal
