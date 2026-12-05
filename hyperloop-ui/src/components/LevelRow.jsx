import './PopupKit.css'
// "Upgrade level ▮▮▮▮▯▯▯▯▯▯ 4 / 10" - the last row of a development's or a city's figures (IncomeRow's sibling), with
// ten pips filled up to the level so how far there is to go reads at a glance. `children` goes on the right, after the
// count (the city's small Upgrade button for its line).
export default function LevelRow({ label, level, max = 10, children }) {
    return (
        <div className="level-row">
            <span className="level-row-label">{label}</span>
            <span className="level-row-right">
                <span className="level-row-pips" aria-hidden="true">
                    {Array.from({ length: max }, (_, i) => <span key={i} className={i < level ? 'on' : ''} />)}
                </span>
                <strong>{level} / {max}</strong>
                {children}
            </span>
        </div>
    )
}
