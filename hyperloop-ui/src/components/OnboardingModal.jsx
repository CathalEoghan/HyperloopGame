import ArrowIcon from './ArrowIcon.jsx'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { ONBOARDING_IMAGES, hyperloopLogo, portfolioIcon, growthIcon, planetEarthIcon, constructionIcon } from '../data/onboardingImages.js'
import './PopupKit.css'
import './OnboardingModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useEffect, useState } from 'react'
import { decodeImages } from '../utils/imageCache.js'

function OnboardingModal({ onDismiss }) {
    // A notice, so Escape does what its button does
    useEscapeToClose(() => { playClickSound2(); onDismiss() })
    // Shown once its pictures are decoded, so it never opens with the icons still blank and popping in a moment later.
    // They're normally fetched already; decodeImages gives up after a moment rather than hold the welcome back.
    const [ready, setReady] = useState(false)
    useEffect(() => {
        let cancelled = false
        decodeImages(ONBOARDING_IMAGES).then(() => { if (!cancelled) setReady(true) })
        return () => { cancelled = true }
    }, [])
    if (!ready) return null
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