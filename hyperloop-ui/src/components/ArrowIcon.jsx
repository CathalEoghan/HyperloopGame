import rightArrow from '../assets/misc/rightArrow.png'

// The game's arrow (assets/misc/rightArrow.png) in place of a typed → / ↑ character. It's drawn as a mask filled with the
// text colour, so it takes on whatever colour the text around it has (a filled button, a dark panel, a loop's colour).
// `dir` turns it: 'right' (the default), 'left', 'up' or 'down'.
const TURN = { right: 'none', left: 'scaleX(-1)', up: 'rotate(-90deg)', down: 'rotate(90deg)' }

export default function ArrowIcon({ dir = 'right', size = '0.85em', className = '', style }) {
    return (
        <span
            className={`arrow-icon ${className}`.trim()}
            aria-hidden="true"
            style={{
                display: 'inline-block',
                width: size,
                height: size,
                verticalAlign: '-0.1em',
                flexShrink: 0,
                backgroundColor: 'currentColor',
                WebkitMaskImage: `url(${rightArrow})`,
                maskImage: `url(${rightArrow})`,
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                transform: TURN[dir] || 'none',
                ...style,
            }}
        />
    )
}
