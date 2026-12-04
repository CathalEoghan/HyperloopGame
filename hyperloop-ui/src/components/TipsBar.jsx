import { useState, useEffect } from 'react'
import './TipsBar.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import closeIcon from '../assets/misc/close.png'
import { TIPS } from '../utils/tips.js'
import { withCashIcon } from '../utils/cashText.js'


function TipsBar() {
    const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * TIPS.length))
    const [visible, setVisible] = useState(true)
    const [fading, setFading] = useState(false)

    useEffect(() => {
        const interval = setInterval(() => {
            setFading(true)
            setTimeout(() => {
                setTipIndex(i => (i + 1) % TIPS.length)
                setFading(false)
            }, 500)
        }, 12000)
        return () => clearInterval(interval)
    }, [])

    if (!visible) return null

    return (
        <div className={`tips-bar ${fading ? 'tips-fading' : ''}`}>
            <span className="tips-label">TIP</span>
            <span className="tips-text">{withCashIcon(TIPS[tipIndex])}</span>
            <button className="tips-dismiss" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setVisible(false) }}><img src={closeIcon} alt="" className="modal-close-icon" /></button>
        </div>
    )
}

export default TipsBar