import { useEffect } from 'react'
import { playClickSound2, playHoverSound, playBigMomentSound } from '../utils/sound.js'
import './PopupKit.css'
import './SecretCityModal.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import giftIcon from '../assets/misc/gift.png'
import reputationIcon from '../assets/misc/reputation.png'
import constructionIcon from '../assets/misc/construction.png'

// The finale's payoff: the Antarctic Peninsula is connected, so every city on Earth is on the network. Shown once per
// save, with the Aurora bundle it gives (utils/antarcticReward.js): what was given, and the Reputation paid back for any
// pieces already owned, with why. `reward`: { given, refunded, reputation } from claimAntarcticReward.
// `expTechWaiting`: Experimental Technology (the Peninsula's own upgrade) is unlocked and not bought yet.
// `onEquip`: equips the whole Aurora bundle, offered when it's all owned now and isn't what's on.
const listOf = names => names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

function NetworkCompleteModal({ reward, expTechWaiting = false, canEquip = false, onEquip, onClose }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    useEffect(() => { playBigMomentSound() }, [])
    const { given = [], refunded = [], reputation = 0 } = reward || {}
    const allGiven = refunded.length === 0
    const noneGiven = given.length === 0
    return (
        <div className="modal-overlay">
            <div className="pk-panel secret-city-panel" role="dialog" aria-label="Every city is connected">
                <p className="pk-tag">NETWORK COMPLETE</p>
                <h2 className="pk-title">Every city on Earth is connected!</h2>
                <p className="secret-city-subtitle">Even the Antarctic Peninsula.</p>
                <div className="pk-points">
                    {!noneGiven && (
                        <div className="pk-point"><img src={giftIcon} alt="" /><p>{allGiven
                            ? <>From the ends of the Earth, the <strong>Aurora bundle</strong> is yours, free: the polar lights for your whole terminal. Find it in the Shop.</>
                            : <>From the ends of the Earth, the rest of the <strong>Aurora bundle</strong> is yours, free: {listOf(given)}.</>}</p></div>
                    )}
                    {reputation > 0 && (
                        <div className="pk-point"><img src={reputationIcon} alt="" /><p>{noneGiven
                            ? <>You already owned the whole Aurora bundle, so you get the <strong>{reputation} Reputation</strong> it costs in the Shop instead.</>
                            : <>You already owned the {listOf(refunded)}, so you get the <strong>{reputation} Reputation</strong> {refunded.length === 1 ? 'it costs' : 'they cost'} in the Shop instead.</>}</p></div>
                    )}
                    {expTechWaiting && (
                        <div className="pk-point"><img src={constructionIcon} alt="" /><p><strong>Experimental Technology</strong> is waiting for you in Development, under Upgrades: it pays out Prestige Points.</p></div>
                    )}
                </div>
                <div className="pk-actions">
                    {canEquip && (
                        <button className="pk-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onEquip(); onClose() }}>Equip Aurora</button>
                    )}
                    <button className={canEquip ? 'pk-btn-secondary' : 'pk-btn'} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>
                        {canEquip ? 'Maybe later' : 'Continue'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default NetworkCompleteModal
