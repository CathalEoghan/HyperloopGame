
import {
    playClickSound2,
    playClickSound3,
    playBottomNavbarHoverSound
} from '../utils/sound.js'

import terminalIcon from '../assets/misc/terminal.png'
import cityIcon from '../assets/misc/city.png'
import constructionIcon from '../assets/misc/construction.png'
import progressIcon from '../assets/misc/progress.png'
import rocketIcon from '../assets/misc/rocket.png'
import cogIcon from '../assets/misc/cog.png'

import './BottomNav.css'

// Each tab's icon, before its name (decorative: the name says it all, so screen readers skip it)
const TAB_ICONS = { Home: terminalIcon, Cities: cityIcon, Development: constructionIcon, Progress: progressIcon, Prestige: rocketIcon, Settings: cogIcon }
const TabIcon = ({ tab }) => <img src={TAB_ICONS[tab]} alt="" aria-hidden="true" className="nav-tab-icon" draggable={false} />

// How many new cities or developments wait on a page (utils/newUnlocks.js), or rewards to claim on Progress
// (utils/progressRewards.js): a small red count beside its name
function NewCount({ count, what = 'new' }) {
    if (!(count > 0)) return null
    return <span className="nav-new-count" title={`${count} ${what}`}>{count > 99 ? '99+' : count}</span>
}

function BottomNav({ activeTab, onSelect, showPrestige = true, newCities = 0, newDevelopments = 0, progressRewards = 0 }) {
    const targetCities = activeTab === "Cities" ? "Home" : "Cities"
    const targetDevelopment = activeTab === "Development" ? "Home" : "Development"
    const targetProgress = activeTab === "Progress" ? "Home" : "Progress"
    const targetPrestige = activeTab === "Prestige" ? "Home" : "Prestige"
    const targetSettings = activeTab === "Settings" ? "Home" : "Settings"

    const handleClick = (currentTab, target) => {
        if (activeTab === currentTab) {
            playClickSound3()
        } else {
            playClickSound2()
        }

        onSelect(target)
    }

    return (
        <div className="bottomNav">
            {/* A way home you can see: before this, the only ways back were clicking the tab you were on again, or Escape,
                and new players didn't find either. Both still work */}
            <button
                className={`Home ${activeTab === "Home" ? "active" : ""}`}
                aria-current={activeTab === "Home" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => { if (activeTab !== "Home") handleClick("Home", "Home") }}
            >
                <TabIcon tab="Home" />
                Home
            </button>

            <button
                className={`Cities ${activeTab === "Cities" ? "active" : ""}`}
                aria-current={activeTab === "Cities" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => handleClick("Cities", targetCities)}
            >
                <TabIcon tab="Cities" />
                Cities
                <NewCount count={newCities} />
            </button>

            <button
                className={`Development ${activeTab === "Development" ? "active" : ""}`}
                aria-current={activeTab === "Development" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => handleClick("Development", targetDevelopment)}
            >
                <TabIcon tab="Development" />
                Development
                <NewCount count={newDevelopments} />
            </button>

            <button
                className={`Progress ${activeTab === "Progress" ? "active" : ""}`}
                aria-current={activeTab === "Progress" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => handleClick("Progress", targetProgress)}
            >
                <TabIcon tab="Progress" />
                Progress
                <NewCount count={progressRewards} what={progressRewards === 1 ? 'reward to claim' : 'rewards to claim'} />
            </button>

            {/* Hidden until it opens up with rank (utils/featureUnlocks.js) */}
            {showPrestige && (
            <button
                className={`Prestige ${activeTab === "Prestige" ? "active" : ""}`}
                aria-current={activeTab === "Prestige" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => handleClick("Prestige", targetPrestige)}
            >
                <TabIcon tab="Prestige" />
                Prestige
            </button>
            )}

            <button
                className={`Settings ${activeTab === "Settings" ? "active" : ""}`}
                aria-current={activeTab === "Settings" ? "page" : undefined}
                onMouseEnter={playBottomNavbarHoverSound}
                onClick={() => handleClick("Settings", targetSettings)}
            >
                <TabIcon tab="Settings" />
                Settings
            </button>
        </div>
    )
}

export default BottomNav
