import { useState } from 'react'
import BoostTooltip from './BoostTooltip.jsx'
import reputationIcon from '../assets/misc/reputation.png'
import checkIcon from '../assets/misc/check.png'
import './MilestoneChip.css'

// The next milestone for whatever the Cities or Development page is filtered to, in the toolbar: an icon, what it's for,
// a slim progress bar with "have / target", and the Reputation it pays. Once every tier is reached it says so with a tick.
// Hovering lists every tier, ticked off as they're reached.
//   icon, label ("5 Food"), have, target, reputation  - the next milestone
//   doneLabel                                         - shown instead once there's none left ("All Food milestones reached")
//   tiers: [{ text, done }]                           - the hover list
export default function MilestoneChip({ icon, label, have, target, reputation, doneLabel = null, tiers = [] }) {
    const [anchor, setAnchor] = useState(null)
    const done = !!doneLabel
    const pct = done ? 100 : Math.max(0, Math.min(100, (have / Math.max(1, target)) * 100))
    return (
        <span className={`ms-chip${done ? ' ms-chip-done' : ''}`} onMouseEnter={e => setAnchor(e.currentTarget)} onMouseLeave={() => setAnchor(null)}>
            <img className="ms-chip-icon" src={icon} alt="" />
            {done ? (
                <span className="ms-chip-text"><img className="ms-chip-tick" src={checkIcon} alt="" />{doneLabel}</span>
            ) : (
                <>
                    <span className="ms-chip-text">Next milestone: <b>{label}</b></span>
                    <span className="ms-chip-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                    <span className="ms-chip-count">{Math.min(have, target)} / {target}</span>
                    <span className="ms-chip-rep">+{reputation}<img src={reputationIcon} alt="Reputation" /></span>
                </>
            )}
            {tiers.length > 0 && <BoostTooltip anchor={anchor} text lines={tiers.map(t => `${t.done ? '✓' : '○'} ${t.text}`)} />}
        </span>
    )
}
