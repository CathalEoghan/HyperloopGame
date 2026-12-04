import { useEffect } from 'react'
import { playClickSound2, playDevelopmentMilestoneSound, playHoverSound } from '../utils/sound.js'
import foodIcon from '../assets/misc/foodCategory.png'
import shoppingIcon from '../assets/misc/shoppingCategory.png'
import recreationIcon from '../assets/misc/recreationCategory.png'
import serviceIcon from '../assets/misc/serviceCategory.png'
import infrastructureIcon from '../assets/misc/infrastructureCategory.png'
import enterpriseIcon from '../assets/misc/enterpriseCategory.png'
import reputationIcon from '../assets/misc/reputation.png'
import cityIcon from '../assets/misc/city.png'
import globeIcon from '../assets/misc/globe.png'
import { milestoneTier, nextMilestoneCount, nextCityMilestone, CITY_MILESTONES, CONTINENT_MILESTONES } from '../data/developmentMilestones.js'
import './MilestoneModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

const CATEGORY_ICONS = { Food: foodIcon, Shopping: shoppingIcon, Recreation: recreationIcon, Service: serviceIcon, Infrastructure: infrastructureIcon, Enterprise: enterpriseIcon }

// Shown when the number of developments built in a category reaches one of its milestones. The Reputation is already in
// the save by the time this shows (App.jsx holds it back from the counter); the button is what makes it land.
// `milestone` is { category, count, reputation }: count is the tier reached, and reputation covers every tier passed at
// once (building a dozen in one go can cross several).
function DevelopmentMilestoneModal({ milestone, onContinue }) {
    // A notice, so Escape does what its button does
    useEscapeToClose(() => { playClickSound2(); onContinue() })
    useEffect(() => { playDevelopmentMilestoneSound() }, [])

    const { category, count, reputation, gifted, kind } = milestone
    const isCities = kind === 'cities'
    const isContinent = kind === 'continent'
    const next = isCities ? nextCityMilestone(count) : isContinent ? null : nextMilestoneCount(category, count)
    // An item handed over at a rank milestone wasn't built by the player, so that one says "You now have"
    const opener = gifted ? 'You now have' : "You've built"
    const heading = isCities
        ? `You've connected ${count} cities!`
        : isContinent
            ? `You've connected every city in ${category}!`
            : count === 1
                ? `${opener} your first ${category} development!`
                : `${opener} ${count} ${category} developments!`
    const label = isCities ? 'CITIES' : isContinent ? 'CONTINENT COMPLETE' : category.toUpperCase()
    const text = isCities ? CITY_MILESTONES.find(t => t.count === count)?.text
        : isContinent ? CONTINENT_MILESTONES[category]?.text
        : milestoneTier(category, count)?.text

    return (
        <div className="modal-overlay">
            <div className="milestone-modal" role="dialog" aria-label={heading}>
                <p className="milestone-new-tag">NEW MILESTONE</p>
                <p className="milestone-rank-label">{label}</p>
                <img src={isCities ? cityIcon : isContinent ? globeIcon : CATEGORY_ICONS[category]} alt="" style={{ width: '72px', height: '72px', objectFit: 'contain', border: 'none', borderRadius: '0' }} />
                <h2 className="milestone-heading">{heading}</h2>
                <p className="milestone-message">{text}</p>
                <div className="milestone-reward-box">
                    <span className="milestone-reward-label">Reputation Reward</span>
                    <span className="milestone-reward-name" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <img src={reputationIcon} alt="" style={{ width: '20px', height: '20px', border: 'none', borderRadius: '0' }} />+{reputation}
                    </span>
                </div>
                {isContinent
                    ? <p className="milestone-next">{category} complete. Which continent is next?</p>
                    : isCities
                        ? (next
                            ? <p className="milestone-next">Next city milestone at {next} cities connected</p>
                            : <p className="milestone-next">That was the last city milestone. Well done!</p>)
                        : next
                            ? <p className="milestone-next">Next {category} milestone at {next} {category} developments built</p>
                            : <p className="milestone-next">That was the last {category} milestone. Well done!</p>}
                <button
                    className="milestone-claim-btn"
                    autoFocus
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); onContinue() }}
                >
                    Claim Reward
                </button>
            </div>
        </div>
    )
}

export default DevelopmentMilestoneModal
