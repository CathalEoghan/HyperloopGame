import { upgradePicture } from '../utils/upgradePicture.js'
import './FarewellModal.css'

// Names what multiplies this greet's or farewell's Reputation (Oral Hygiene, Hyperloop Pod Refurbishments), in green beside
// Personal Styling Retinue's badge, instead of the x2 or x4 being silently folded into the figure on the button.
// boosts: [name, factor] pairs (EconomyManager.getFarewellRepBoosts). Renders nothing when there are none.
function FarewellBoostBadge({ boosts = [] }) {
    if (!boosts.length) return null
    const factor = boosts.reduce((total, [, f]) => total * f, 1)
    const picture = upgradePicture(boosts[0][0])
    return (
        <div className="farewell-retinue farewell-boost" data-testid="farewell-boost">
            {picture && <img className="farewell-retinue-icon" src={picture} alt="" />}
            <span className="farewell-retinue-text">
                <strong>Reputation &times;{factor}</strong>
                <span>{boosts.map(([name, f]) => boosts.length > 1 ? `${name} ×${f}` : name).join(' · ')}</span>
            </span>
        </div>
    )
}

export default FarewellBoostBadge
