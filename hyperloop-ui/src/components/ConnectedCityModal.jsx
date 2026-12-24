import { useState } from 'react'
import './PopupKit.css'
import './CityRevealModal.css'
import IncomeRow from './IncomeRow.jsx'
import LevelRow from './LevelRow.jsx'
import BoostTooltip from './BoostTooltip.jsx'
import cityImages from '../data/cityImages.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import cityCoordinates from '../data/cityCoordinates.js'
import { flagSrc } from '../utils/flagSrc.js'
import { fallbackTo } from '../utils/cloudinaryImage.js'
import { formatDate } from '../utils/time.js'
import { readTimetable } from '../utils/timetable.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import { formatEventEffect } from '../data/globalEvents.js'
import { formatEventTimeLeft } from '../utils/globalEvents.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'

// A connected city (or the home terminal), opened from its card on the Cities page or from the globe - one popup for
// both, as with ConnectCityModal for connecting one. The same frame as the Connect popup: its photo with the flag in
// the corner, what it earns in a white box (with its line upgrade), its fact, then the buttons.
//   onSchedule(name)  opens the Schedule Departures popup for it (not offered for the home terminal)
//   onUpgradeLine()   opens the line upgrade popup; leave it out to hide the Upgrade button
//   onEnlarge(src)    shows the photo full size
//   disconnect        { cost, refund, amicable, canAfford, balance, reputation, onConfirm }, or nothing where it can't be disconnected
//                     (the home terminal, or the globe, which has no Disconnect)
//   confirming / onConfirming   whether the "Disconnect Rome?" step is showing (the page owns it, for its Escape)
// Escape is handled by the page that opens it, as before.
export default function ConnectedCityModal({ city, economyManager, progressionManager, onClose, onSchedule, onUpgradeLine, onEnlarge, disconnect, confirming = false, onConfirming }) {
    const [boostTip, setBoostTip] = useState(null)   // the income-boost badge being hovered
    const close = () => { playClickSound2(); onClose() }
    // The red Disconnect can show where "Disconnect city" was: a double-click on that is one click, not the confirmation
    const disconnectGuard = useDoubleClickGuard()

    const isHome = economyManager.isHomeCity(city)
    const date = formatDate(progressionManager.cityConnectedDates[city.name])
    const image = cityImages[city.name] || cityThumbnails[city.name]
    const sub = [
        city.country,
        city.tier === 0 ? 'Secret city' : `Tier ${city.tier}`,
        // The secret Antarctic city has no permanent population, so there's no figure to show
        city.population > 0 && `${city.population.toLocaleString('en-GB', { maximumFractionDigits: 0 })} people`,
    ].filter(Boolean).join(' · ')

    const coords = cityCoordinates[city.name]
    const coordsMap = coords ? { [city.name]: coords } : null
    const earning = economyManager.isCityEarning(city)
    const capacity = !isHome && earning ? economyManager.getConnectionCapacityInfo(city) : null
    const canLine = !isHome && progressionManager.canUpgradeCityLine(city)
    const lineInfo = canLine ? progressionManager.getCityLineUpgradeCostInfo(city) : null

    const figures = () => {
        if (isHome) {
            // A Global Event can land in the home terminal's city too: said, but it has nothing to multiply there
            const homeEvent = economyManager.getCityEvent(city)
            return (
                <>
                    <p className="devbuild-effect">This is your home terminal. It earns no departure income.</p>
                    {homeEvent && (
                        <p className="devinfo-status" style={{ color: '#777' }}>
                            {globalEventIcon(homeEvent.type) && <img src={globalEventIcon(homeEvent.type)} alt="" style={{ width: 16, height: 16, objectFit: 'contain', verticalAlign: '-3px', marginRight: 5, border: 'none', borderRadius: 0 }} />}
                            <strong>{homeEvent.name}</strong> on now <span style={{ whiteSpace: 'nowrap' }}>({formatEventTimeLeft(homeEvent.end)})</span>. It has no effect here, as your home terminal earns no income of its own.
                        </p>
                    )}
                </>
            )
        }
        const { lines, totalBoost } = economyManager.getCityBoostBreakdown(city, coordsMap)
        const boostPct = Math.round(totalBoost * 100)
        // A Global Event on in the city: said above the figures, and in the breakdown as one of its × lines
        const cityEvent = economyManager.getCityEvent(city)
        return (
            <div className="devinfo-stats">
                {!earning ? (
                    // One short line (it was three lines of bold red): the Schedule departure button below is the fix
                    <p className="devinfo-status" style={{ color: '#c0392b', fontWeight: 600 }}>
                        Earns this once it's on the timetable.
                    </p>
                ) : capacity && (
                    <p className="devinfo-status" style={{ color: '#555', fontWeight: 500 }}>
                        Running at <strong>{Math.round(capacity.percent)}% capacity</strong> ({capacity.band}) · <span style={{ whiteSpace: 'nowrap' }}>about <strong>{capacity.passengers.toLocaleString('en-GB')} / {capacity.capacity.toLocaleString('en-GB')}</strong> passengers</span>
                    </p>
                )}
                {cityEvent && (
                    <p className="devinfo-status" style={{ color: cityEvent.multiplier >= 1 ? 'var(--good-dark)' : '#c0392b' }}>
                        {globalEventIcon(cityEvent.type) && <img src={globalEventIcon(cityEvent.type)} alt="" style={{ width: 16, height: 16, objectFit: 'contain', verticalAlign: '-3px', marginRight: 5, border: 'none', borderRadius: 0 }} />}
                        <strong>{cityEvent.name}</strong> on now: {formatEventEffect(cityEvent.multiplier)} income here <span style={{ whiteSpace: 'nowrap' }}>({formatEventTimeLeft(cityEvent.end)})</span>
                    </p>
                )}
                <IncomeRow label="Base income" amount={economyManager.getCityBaseIncome(city)} />
                {/* Shown for a net cut too (a Global Event can take a city below its base), as "(-25%)" in red */}
                {boostPct !== 0 && (
                    <IncomeRow label={boostPct < 0 ? 'Reduced income' : 'Boosted income'} amount={economyManager.withFoundersHall(economyManager.calculateCityIncome(city, coordsMap))}>
                        <span
                            style={{ color: boostPct < 0 ? '#c0392b' : 'var(--ui-accent-on-light, var(--ui-accent, #f5a623))', fontSize: '0.78rem', fontWeight: 'bold', cursor: 'var(--cursor-help, help)', position: 'relative' }}
                            onMouseEnter={(e) => setBoostTip(e.currentTarget)}
                            onMouseLeave={() => setBoostTip(null)}
                        >
                            ({boostPct < 0 ? '-' : '+'}{Math.abs(boostPct).toLocaleString('en-GB')}%)
                            <BoostTooltip anchor={boostTip} lines={lines} />
                        </span>
                    </IncomeRow>
                )}
                {/* What it's actually earning right now: Boosted income is the full-capacity rate, but a loop is rarely at
                    100% capacity - this scales it by the same running-at-X% figure shown above, so it's clear why "live"
                    lands below the boosted figure rather than looking like a bug. */}
                {capacity && (
                    <IncomeRow label="Live income right now" amount={economyManager.withFoundersHall(economyManager.calculateCityEarning(city, coordsMap))}>
                        <span style={{ color: 'var(--good)', fontSize: '0.78rem', fontWeight: 'bold' }}>
                            ({Math.round(capacity.percent)}% capacity)
                        </span>
                    </IncomeRow>
                )}
                {canLine && (
                    <LevelRow label="Line upgrade" level={progressionManager.getCityLineLevel(city)}>
                        {lineInfo && onUpgradeLine && (
                            <button className="level-row-btn"
                                onMouseEnter={() => playHoverSound()}
                                onClick={(e) => { e.stopPropagation(); playClickSound2(); onUpgradeLine() }}>
                                Upgrade
                            </button>
                        )}
                    </LevelRow>
                )}
            </div>
        )
    }

    const actions = () => {
        if (disconnect && confirming) {
            const { cost, refund, amicable, canAfford, onConfirm } = disconnect
            return (
                <div className="pk-actions">
                    <div className="info-confirm">
                        <p className="info-confirm-title">Disconnect {city.name}?</p>
                        <p className="info-confirm-text">Its developments you haven't built yet will be lost.</p>
                    </div>
                    <button
                        className="pk-btn connectcity-btn info-danger-btn"
                        onMouseEnter={() => { if (canAfford) playHoverSound() }}
                        aria-disabled={!canAfford}
                        onClick={() => { if (!disconnectGuard.tooSoon()) onConfirm() }}
                    >
                        {amicable
                            ? (refund === 0 ? <>Disconnect (free)</> : <>Disconnect (refund <img src={cashIcon} alt="£" />{refund.toLocaleString('en-GB', { maximumFractionDigits: 0 })})</>)
                            : <>Disconnect (<img src={cashIcon} alt="£" />{cost.toLocaleString('en-GB', { maximumFractionDigits: 0 })}&nbsp;+&nbsp;<img src={reputationIcon} alt="rep" />20)</>}
                    </button>
                    {!canAfford && (() => {
                        // What's missing, like the other popups' "Need … more" (balance/reputation: what's shown, not checked)
                        const shortCash = Math.max(0, Math.ceil(cost - (disconnect.balance ?? cost)))
                        const shortRep = Math.max(0, 20 - (disconnect.reputation ?? 20))
                        if (!shortCash && !shortRep) return <p className="connectcity-short">Not enough funds or Reputation</p>
                        return (
                            <p className="connectcity-short">
                                Need {shortCash > 0 && <><img src={cashIcon} alt="£" />{shortCash.toLocaleString('en-GB')}</>}
                                {shortCash > 0 && shortRep > 0 && <span>&nbsp;and</span>}
                                {shortRep > 0 && <><img src={reputationIcon} alt="rep" />{shortRep}</>}
                                <span>&nbsp;more</span>
                            </p>
                        )
                    })()}
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onConfirming(false) }}>Cancel</button>
                </div>
            )
        }
        const scheduled = readTimetable().some(e => e.name === city.name)
        return (
            <div className="pk-actions">
                {/* Schedule (or change) this city's departure without going to the Terminal Board */}
                {!isHome && onSchedule && (
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()}
                        onClick={(e) => { e.stopPropagation(); playClickSound2(); onSchedule(city.name) }}>
                        {scheduled ? 'Edit departure' : 'Schedule departure'}
                    </button>
                )}
                <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={close}>Close</button>
                {disconnect && (
                    <button className="info-remove-link" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); disconnectGuard.shown(); onConfirming(true) }}>
                        Disconnect city
                    </button>
                )}
            </div>
        )
    }

    // A Global Event on in the city: the popup gets a green (boost) or red (cut) outline, like the globe's hover card. Not
    // the home terminal's, which an event doesn't change
    const outlineEvent = !isHome && economyManager.getCityEvent(city)
    const outline = outlineEvent ? (outlineEvent.multiplier >= 1 ? ' pk-event-up' : ' pk-event-down') : ''
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className={`pk-panel connectcity-panel cityinfo-panel${outline}`} onClick={e => e.stopPropagation()} role="dialog" aria-label={city.name}>
                <p className="pk-tag">{isHome ? 'Home terminal' : 'Connected city'}</p>
                <h2 className="pk-title">{city.name}</h2>
                <p className="pk-sub">{sub}</p>
                {date && !isHome && <p className="devinfo-original">Connected {date}</p>}
                <div className="cityreveal-photo">
                    {/* Falls back to the (lower-res, but locally bundled) thumbnail for a city that hasn't made it to the
                        Cloudinary host yet, instead of a broken image (bug #91 follow-up). */}
                    <img className="cityreveal-image connectcity-image cityinfo-image" src={image} alt={city.name}
                        onError={fallbackTo(cityThumbnails[city.name])}
                        onClick={(e) => { e.stopPropagation(); onEnlarge?.(image) }} />
                    {countryFlags[city.country] && <img className="cityreveal-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                </div>
                {figures()}
                {city.fact && <p className="cityinfo-fact">{city.fact}</p>}
                {actions()}
            </div>
        </div>
    )
}
