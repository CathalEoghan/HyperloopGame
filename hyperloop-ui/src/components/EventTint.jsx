// The faint wash over the whole screen while an event is on, space included: gold for a positive event and red for a
// negative one. The same two colours with every theme (it used to take the equipped theme's accent, turning a positive
// event pink, green and so on depending on the theme).
export default function EventTint({ positive }) {
    return (
        <div style={{
            position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 15,
            background: positive ? 'rgba(245, 166, 35, 0.1)' : 'rgba(192, 57, 43, 0.18)',
            transition: 'background 0.5s ease',
        }} />
    )
}
