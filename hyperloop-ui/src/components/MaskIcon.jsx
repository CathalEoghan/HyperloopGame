// One of the game's single-colour icons (assets/misc: caret, play, stop, bareTick...) in place of a typed ▾ / ▶ / ■ / ✓.
// It's drawn as a mask filled with the text colour, so it takes on whatever colour the text around it has.
// `turn` rotates it in degrees (the caret points down; -90 makes it point right).
export default function MaskIcon({ src, size = '0.85em', turn = 0, className = '', style }) {
    return (
        <span
            className={`mask-icon ${className}`.trim()}
            aria-hidden="true"
            style={{
                display: 'inline-block',
                width: size,
                height: size,
                verticalAlign: '-0.1em',
                flexShrink: 0,
                backgroundColor: 'currentColor',
                WebkitMaskImage: `url(${src})`,
                maskImage: `url(${src})`,
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                transform: turn ? `rotate(${turn}deg)` : undefined,
                transition: 'transform 0.2s',
                ...style,
            }}
        />
    )
}
