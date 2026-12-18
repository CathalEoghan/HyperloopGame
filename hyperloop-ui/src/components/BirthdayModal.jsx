import { useState } from 'react'
import './PopupKit.css'
import BirthdayPicker from './BirthdayPicker.jsx'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { formatBirthday, isBirthday } from 'Managers/PrestigeManager/birthday.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import giftIcon from '../assets/misc/gift.png'

// Opens when Birthday Gift is bought (pages/PrestigePage.jsx): when's the birthday? "Later" leaves it for Settings > Profile.
// Once it's set, the popup says what was set and stays until the player closes it (it used to close half a second after
// Set birthday, before the message could be read).
export default function BirthdayModal({ onClose }) {
    const [saved, setSaved] = useState(null)
    const close = () => { playClickSound2(); onClose() }
    useEscapeToClose(onClose)
    const income = PRESTIGE_VALUES.birthdayGiftIncome, rep = PRESTIGE_VALUES.birthdayGiftRep
    return (
        <div className="modal-overlay">
            <div className="pk-panel" role="dialog" aria-label={saved ? 'Birthday set' : "When's your birthday?"} onClick={e => e.stopPropagation()}>
                <img src={giftIcon} alt="" className="notenoughrep-icon" />
                <p className="pk-tag">Birthday Gift</p>
                {saved ? (
                    <>
                        <h2 className="pk-title">Birthday set: {formatBirthday(saved)}</h2>
                        <p className="pk-sub">
                            {isBirthday(new Date())
                                ? `That's today. Happy birthday! The terminal is celebrating: ×${income} income all day and +${rep} Reputation.`
                                : `On ${formatBirthday(saved)} the terminal celebrates with you: ×${income} income all day and +${rep} Reputation.`}
                            {' '}If it went in wrong, you can fix it once in Settings &gt; Profile.
                        </p>
                        <div className="pk-actions">
                            <button className="pk-btn" autoFocus onMouseEnter={() => playHoverSound()} onClick={close}>Done</button>
                        </div>
                    </>
                ) : (
                    <>
                        <h2 className="pk-title">When's your birthday?</h2>
                        <p className="pk-sub">On the day, the terminal celebrates with you: ×{income} income all day and +{rep} Reputation.</p>
                        <BirthdayPicker buttonLabel="Set birthday" onSaved={setSaved} />
                        <div className="pk-actions">
                            <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={close}>Later</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
