import './PopupKit.css'
import './CityRevealModal.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import cashIcon from '../assets/misc/cash.png'
import boardIcon from '../assets/misc/board.png'
import constructionIcon from '../assets/misc/construction.png'

// "Connect Kraków?" - the one popup for connecting a city, from the globe and from the Cities page alike (they used to
// be two separate copies that had drifted apart). The city's photo with its flag, a one-line summary, what connecting
// it brings, and the Connect button with its cost: in red, with how much more is needed, when it can't be afforded yet.
// `onConnect` is the caller's own connect (each checks the real balance itself); `balance` is only for what's shown.
// Escape is handled by the page that opens it, as before.
const shortPopulation = (pop) => {
    const trim = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('en-GB')
    if (pop >= 1e9) return trim(pop / 1e9) + 'B'
    if (pop >= 1e6) return trim(pop / 1e6) + 'M'
    if (pop >= 1e3) return trim(pop / 1e3) + 'k'
    return pop.toLocaleString('en-GB')
}

export default function ConnectCityModal({ city, cost, balance, onConnect, onClose }) {
    const close = () => { playClickSound2(); onClose() }
    const canAfford = balance >= cost
    const short = Math.max(0, Math.ceil(cost - balance))
    const reward = city.rewards?.[0]
    const article = reward && /^[AEIOU]/i.test(reward.category) ? 'an' : 'a'
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="pk-panel connectcity-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Connect ${city.name}`}>
                <p className="pk-tag">CONNECT CITY</p>
                <h2 className="pk-title">{city.name}</h2>
                <p className="pk-sub">{city.country} · Tier {city.tier} · {shortPopulation(city.population)} people</p>
                <div className="cityreveal-photo">
                    <img className="cityreveal-image connectcity-image" src={cityThumbnails[city.name]} alt={city.name} />
                    {countryFlags[city.country] && <img className="cityreveal-flag" src={flagSrc(countryFlags[city.country])} alt="" />}
                </div>
                <div className="pk-points">
                    {reward && (
                        <div className="pk-point"><img src={constructionIcon} alt="" /><p>Unlocks {article} <strong>{reward.category}</strong> {reward.revenue ? 'development' : 'upgrade'}.</p></div>
                    )}
                    <div className="pk-point"><img src={boardIcon} alt="" /><p>Starts earning once a <strong>loop is scheduled</strong> for it.</p></div>
                </div>
                <div className="pk-actions">
                    <button
                        className="pk-btn connectcity-btn"
                        aria-disabled={!canAfford}
                        onMouseEnter={() => { if (canAfford) playHoverSound() }}
                        onClick={onConnect}
                    >
                        Connect (<img src={cashIcon} alt="£" /><AbbreviatedNumber value={cost} exact={false} />)
                    </button>
                    {!canAfford && (
                        <p className="connectcity-short">Need <img src={cashIcon} alt="£" /><AbbreviatedNumber value={short} /><span>&nbsp;more</span></p>
                    )}
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={close}>Close</button>
                </div>
            </div>
        </div>
    )
}
