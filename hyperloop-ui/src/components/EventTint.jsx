import './EventTint.css'

// While an event is on (or a delay is waiting): the faint wash over the whole screen, space included - gold for a positive
// event, red for a negative one, the same with every theme - and on top of it a soft glow round the edges in the game's
// "good" colour (green, or blue with Colour-Blind Friendly, like every other good thing) or red. The glow swells once as
// it arrives and then settles; with Reduce Motion it just appears. Settings > Graphics > Event Screen Glow turns both off.
// above: over a popup's dimmed backdrop (a delay), where it would otherwise be lost - the glow only, as the backdrop
// already darkens the screen.
export default function EventTint({ positive, above = false }) {
    return (
        <>
            {!above && <div className={`event-wash ${positive ? 'event-wash-good' : 'event-wash-bad'}`} aria-hidden="true" />}
            <div className={`event-glow ${positive ? 'event-glow-good' : 'event-glow-bad'}${above ? ' event-glow-above' : ''}`} aria-hidden="true" />
        </>
    )
}
