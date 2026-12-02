import { playClickSound2 } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import reputationIcon from '../assets/misc/reputation.png'
import welcomeIcon from '../assets/misc/welcome.png'
import portfolioIcon from '../assets/misc/portfolio.png'

const rowIconStyle = { width: '13px', height: '13px', verticalAlign: 'middle', marginRight: '4px', border: 'none' }

function NotEnoughRepModal({ onClose }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    // The only place this opens from (App.jsx's reroll handler) is on top of CityChoiceModal, whose
    // overlay is z-index 300 - at 200 this rendered completely hidden behind it, so the Reroll button
    // looked like it did nothing instead of explaining why it was refused.
    return (
            <div className="modal-overlay" style={{ zIndex: 310 }} onClick={onClose}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                <img src={reputationIcon} alt="reputation" style={{ width: '48px', height: '48px', margin: '0 auto 12px', display: 'block' }} />
                <h3 style={{ margin: '0 0 12px', fontFamily: 'Inter, sans-serif' }}>Not enough Reputation!</h3>
                <p style={{ fontSize: '0.88rem', color: '#555', lineHeight: 1.6, margin: '0 0 16px' }}>
                    You need more Reputation to do this. Here's how to earn it:
                </p>
                <div style={{ textAlign: 'left', background: '#f8f8f8', borderRadius: '10px', padding: '12px 14px', marginBottom: '16px' }}>
                    <p style={{ margin: '0 0 8px', fontSize: '0.85rem', fontWeight: 'bold', color: '#111' }}><img src={welcomeIcon} alt="" style={rowIconStyle} />Give farewells and greetings</p>
                    <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: '#555' }}>When a departure is approaching, a farewell window opens on your screen. Give a personal farewell, or greet an arriving loop, to earn +5 Reputation.</p>
                    <p style={{ margin: '0 0 8px', fontSize: '0.85rem', fontWeight: 'bold', color: '#111' }}><img src={portfolioIcon} alt="" style={rowIconStyle} />Work your terminal</p>
                    <p style={{ margin: '0', fontSize: '0.82rem', color: '#555' }}>There is a small chance of earning +5 Reputation each time you tap the Work button. Certain upgrades increase this chance.</p>
                    <p style={{ margin: '12px 0 0', fontSize: '0.82rem', color: '#555' }}>Progress page rewards, email requests and Hyper-Link posts earn Reputation too - see the Guide in Settings.</p>
                </div>
                <button className="closeButton" onClick={() => { playClickSound2(); onClose() }}>Got it</button>
            </div>
        </div>
    )
}

export default NotEnoughRepModal