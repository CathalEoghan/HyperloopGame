import './PopupKit.css'
import './CityRevealModal.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'
import boardIcon from '../assets/misc/board.png'
import constructionIcon from '../assets/misc/construction.png'
import planetIcon from '../assets/misc/planet-earth.png'
import { formatEventEffect } from '../data/globalEvents.js'
import { formatEventTimeLeft } from '../utils/globalEvents.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'

// "Connect Kraków?" - the one popup for connecting a city, from the globe and from the Cities page alike (they used to
// be two separate copies that had drifted apart). The city's photo with its flag, a one-line summary, what connecting
// it brings, and the Connect button with its cost: in red, with how much more is needed, when it can't be afforded yet.
// `onConnect` is the caller's own connect (each checks the real balance itself); `balance` is only for what's shown.
// Escape is handled by the page that opens it, as before.
// `cityEvent`: the Global Event on in the city right now (EconomyManager.getCityEvent), if any
// `earnsPerHour`: what it earns at most once scheduled, as its card says (the Cities page passes it)
// `rewardStatus`: where the development it brings stands (utils/cityReward.js): a city reconnected after a disconnect can
// have it built, or being built, already
// `repCost` / `reputation`: Reputation on top of the cash - only the Antarctic Peninsula finale has any (economyConstants.js)
export default function ConnectCityModal({ city, cost, balance, onConnect, onClose, cityEvent = null, earnsPerHour = 0, rewardStatus = 'new', repCost = 0, reputation = 0 }) {
    const close = () => { playClickSound2(); onClose() }
    const canAfford = balance >= cost && reputation >= repCost
    const short = Math.max(0, Math.ceil(cost - balance))
    const repShort = Math.max(0, repCost - reputation)
    const reward = city.rewards?.[0]
    const article = reward && /^[AEIOU]/i.test(reward.category) ? 'an' : 'a'
    const kind = reward?.revenue ? 'development' : 'upgrade'
    return (
        <div className="modal-overlay" onClick={onClose}>
            {/* With a Global Event on in the city, a green (boost) or red (cut) outline (PopupKit.css) */}
            <div className={`pk-panel connectcity-panel${cityEvent ? (cityEvent.multiplier >= 1 ? ' pk-event-up' : ' pk-event-down') : ''}`} onClick={e => e.stopPropagation()} role="dialog" aria-label={`Connect ${city.name}`}>
                <p className="pk-tag">CONNECT CITY</p>
                <h2 className="pk-title">{city.name}</h2>
                {/* Written the same way as on the connected city's own popup (ConnectedCityModal): the cards abbreviate, the popups don't */}
                <p className="pk-sub">{[city.country, city.tier === 0 ? 'Secret city' : `Tier ${city.tier}`, city.population > 0 && `${city.population.toLocaleString('en-GB')} people`].filter(Boolean).join(' · ')}</p>
                <div className="cityreveal-photo">
                    <img className="cityreveal-image connectcity-image" src={cityThumbnails[city.name]} alt={city.name} />
                    {countryFlags[city.country] && <img className="cityreveal-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                </div>
                <div className="pk-points">
                    {reward && (
                        <div className="pk-point"><img src={constructionIcon} alt="" /><p>{rewardStatus === 'built' || rewardStatus === 'building' || rewardStatus === 'unlocked'
                            ? <>Its <strong>{reward.category}</strong> {kind} is already {rewardStatus === 'building' ? 'being built' : rewardStatus}.</>
                            : <>Unlocks {article} <strong>{reward.category}</strong> {kind}.</>}</p></div>
                    )}
                    <div className="pk-point"><img src={boardIcon} alt="" /><p>{earnsPerHour > 0
                        ? <>Earns up to <strong><img src={cashIcon} alt="£" className="pk-inline-cash" />{earnsPerHour.toLocaleString('en-GB')}/hr</strong> once a <strong>loop is scheduled</strong> for it.</>
                        : <>Starts earning once a <strong>loop is scheduled</strong> for it.</>}</p></div>
                    {cityEvent && (
                        <div className="pk-point"><img src={globalEventIcon(cityEvent.type) || planetIcon} alt="" /><p><strong>{cityEvent.name}</strong> on now: <strong style={{ color: cityEvent.multiplier >= 1 ? 'var(--good-dark)' : '#c0392b' }}>{formatEventEffect(cityEvent.multiplier)}</strong> income here <span style={{ whiteSpace: 'nowrap' }}>({formatEventTimeLeft(cityEvent.end)})</span>.</p></div>
                    )}
                </div>
                <div className="pk-actions">
                    <button
                        className="pk-btn connectcity-btn"
                        aria-disabled={!canAfford}
                        onMouseEnter={() => { if (canAfford) playHoverSound() }}
                        onClick={onConnect}
                    >
                        Connect (<img src={cashIcon} alt="£" /><AbbreviatedNumber value={cost} exact={false} />{repCost > 0 && <>{'\u00a0+\u00a0'}<img src={reputationIcon} alt="Reputation" />{repCost}</>})
                    </button>
                    {short > 0 && (
                        <p className="connectcity-short">Need <img src={cashIcon} alt="£" /><AbbreviatedNumber value={short} /><span>&nbsp;more</span></p>
                    )}
                    {repShort > 0 && (
                        <p className="connectcity-short">Need <img src={reputationIcon} alt="Reputation" />{repShort}<span>&nbsp;more Reputation</span></p>
                    )}
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={close}>Close</button>
                </div>
            </div>
        </div>
    )
}
