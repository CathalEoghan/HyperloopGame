import ArrowIcon from './ArrowIcon.jsx'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import hyperloopLogo from '../assets/misc/hyperloop.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import growthIcon from '../assets/misc/growth.png'
import planetEarthIcon from '../assets/misc/planet-earth.png'
import constructionIcon from '../assets/misc/construction.png'
import './PopupKit.css'
import './OnboardingModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

function OnboardingModal({ onDismiss }) {
    // A notice, so Escape does what its button does
    useEscapeToClose(() => { playClickSound2(); onDismiss() })
    return (
        <div className="modal-overlay">
            <div className="pk-panel onboarding-panel" role="dialog" aria-label="Welcome">
                <img className="onboarding-logo" src={hyperloopLogo} alt="Hyperloop Empire" />
                <p className="pk-tag">HYPERLOOP EMPIRE</p>
                <h2 className="pk-title">Welcome!</h2>
                <p className="pk-sub">
                    You're now the manager of the world's first <strong>hyperloop terminal</strong>. Here's how to get started:
                </p>
                <div className="pk-points">
                    <div className="pk-point"><img src={portfolioIcon} alt="" /><p><strong>Click Work</strong> at the top of the screen to earn cash and XP.</p></div>
                    <div className="pk-point"><img src={growthIcon} alt="" /><p><strong>Rank up</strong> to unlock new cities for your network.</p></div>
                    <div className="pk-point"><img src={planetEarthIcon} alt="" /><p><strong>Connect cities</strong> to earn income and grow your empire.</p></div>
                    <div className="pk-point"><img src={constructionIcon} alt="" /><p><strong>Build developments</strong> in your terminal to boost revenue.</p></div>
                </div>
                <div className="pk-actions">
                    <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onDismiss(); }}>
                        Let's go <ArrowIcon style={{ marginLeft: '4px' }} />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default OnboardingModal