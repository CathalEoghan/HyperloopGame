import { useEffect } from 'react'
import reputationIcon from '../assets/misc/reputation.png'
import giftIcon from '../assets/misc/gift.png'
import developmentThumbnails from '../data/developmentThumbnails.js'
// The same banner as Video Message's, so the two look alike and sit in the same place (they take turns, see App.jsx)
import './VideoMessageToast.css'

// How long the banner stays up
const SHOW_MS = 3500

// An upgrade's Reputation bonus landing: Passenger Appreciation Initiatives after a city's reveal, Expanded Family Rooms after
// a milestone's. It used to be a popup with a "Cool!" button after every rank-up; this is a banner at the top instead, like
// an achievement's, that never takes a click and goes by itself. The Reputation is already in the save; onShowing(true) is
// what makes it land on the counter (App.jsx plays its sound there), and onDone takes it off the queue. onShowing also says
// while it's up, so an achievement's or Video Message's banner waits for it rather than cutting it off.
function RepBonusToast({ bonus, onShowing, onDone }) {
    useEffect(() => {
        onShowing(true)
        const done = setTimeout(onDone, SHOW_MS)
        return () => { clearTimeout(done); onShowing(false) }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <div className="video-toast" role="status" aria-live="polite" data-testid="rep-bonus">
            {/* The upgrade's own picture, the one on its card */}
            <img className={developmentThumbnails[bonus.upgrade] ? 'video-toast-thumb' : 'video-toast-camera'} src={developmentThumbnails[bonus.upgrade] || giftIcon} alt="" />
            <div className="video-toast-text">
                <span className="video-toast-label">{bonus.title}</span>
                <span className="video-toast-title"><span>{bonus.banner}</span></span>
                <span className="video-toast-sub">
                    +<img className="video-toast-rep" src={reputationIcon} alt="Reputation" />{bonus.amount.toLocaleString('en-GB')} Reputation
                </span>
            </div>
        </div>
    )
}

export default RepBonusToast
