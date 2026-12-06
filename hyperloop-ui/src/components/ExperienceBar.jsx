import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import './ExperienceBar.css'
import { blackOrWhiteOn } from '../utils/cosmetics.js'

function ExperienceBar({current, max, nextRank, activeEvent}) {

    const atMaxRank = !Number.isFinite(max);
    // Rank-ups can wait behind a popup, so for a moment the XP can be past the target: never show a negative amount or an overfull bar
    const percent = atMaxRank ? 100 : Math.min(100, Math.max(0, (current / max) * 100));
    const xpRemaining = Math.max(0, max - current);
    const eventFill = activeEvent?.type === 'positive' ? '#27ae60' : activeEvent?.type === 'negative' ? '#e74c3c' : null;
    const fillColour = eventFill || 'var(--ui-accent, #f5a623)';
    // The number over the filled part: black or white, whichever reads on that fill (a dark accent like Gingerbread's
    // brown needs white). The theme's choice comes from cosmetics.js as --xp-fill-text; an event's green/red is fixed.
    const fillText = eventFill ? blackOrWhiteOn(eventFill) : 'var(--xp-fill-text, #000)';

    const label = atMaxRank ? 'Max rank reached' : xpRemaining <= 0 ? `Rank ${nextRank} reached` : (
        <>
            {/* .text above switches off pointer-events for the whole bar (so clicks pass through); this
                number is the one part of it that needs hovering to reveal the exact XP, so it turns
                them back on just for itself. */}
            <AbbreviatedNumber value={xpRemaining} suffix=" XP" style={{ pointerEvents: 'auto' }} /> to Rank {nextRank}
        </>
    );

return (

<div className="ExperienceBar">

    <div className="fill" style={{ width: `${percent}%`, backgroundColor: fillColour, transition: 'width 0.8s ease-out, background-color 0.5s ease' }}></div>
    <div className="text">{label}</div>
    {/* The same label again in the fill's text colour, clipped to the filled part: where the fill's edge runs through
        the words, each side of it reads (a letter can be half one colour and half the other). Hidden from screen
        readers, and it doesn't take the hover - the one underneath does. */}
    <div className="text text-on-fill" aria-hidden="true"
        style={{ color: fillText, clipPath: `inset(0 ${100 - percent}% 0 0)`, transition: 'clip-path 0.8s ease-out' }}>
        {label}
    </div>

    </div>

)

}

export default ExperienceBar