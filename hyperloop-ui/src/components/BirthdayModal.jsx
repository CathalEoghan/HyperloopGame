import './PopupKit.css'
import BirthdayPicker from './BirthdayPicker.jsx'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import giftIcon from '../assets/misc/gift.png'

// Opens when Birthday Gift is bought (pages/PrestigePage.jsx): when's the birthday? "Later" leaves it for Settings > Profile.
export default function BirthdayModal({ onClose }) {
    const later = () => { playClickSound2(); onClose() }
    useEscapeToClose(onClose)
    return (
        <div className="modal-overlay">
            <div className="pk-panel" role="dialog" aria-label="When's your birthday?" onClick={e => e.stopPropagation()}>
                <img src={giftIcon} alt="" className="notenoughrep-icon" />
                <p className="pk-tag">Birthday Gift</p>
                <h2 className="pk-title">When's your birthday?</h2>
                <p className="pk-sub">On the day, the terminal celebrates with you: ×{PRESTIGE_VALUES.birthdayGiftIncome} income all day and +{PRESTIGE_VALUES.birthdayGiftRep} Reputation.</p>
                <BirthdayPicker buttonLabel="Set birthday" onSaved={() => setTimeout(onClose, 500)} />
                <div className="pk-actions">
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={later}>Later</button>
                </div>
            </div>
        </div>
    )
}
