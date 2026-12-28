import './PopupKit.css'
import './ImportSaveModal.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { formatDate } from '../utils/time.js'
import { formatClock } from '../utils/units.js'
import AbbreviatedNumber from './AbbreviatedNumber.jsx'
import saveIcon from '../assets/misc/save.png'
import cashIcon from '../assets/misc/cash.png'
import reputationIcon from '../assets/misc/reputation.png'

// "Import this save?": the file picked in Settings > Import Save, next to the game it would replace, before anything
// is changed - or, from the first screen of a new game, with no game to replace (`current` null). `file` and `current` come from utils/saveSummary.js (either may have nulls, shown as a dash).
// Escape and the backdrop cancel, as nothing has happened yet.
const DASH = <span className="importsave-none">-</span>
const count = v => (v === null || v === undefined ? DASH : v.toLocaleString('en-GB'))
const money = (v, icon, alt) => (v === null || v === undefined ? DASH : <AbbreviatedNumber value={Math.floor(v)} icon={icon} iconAlt={alt} iconSize={14} exact={false} />)
const day = ms => (ms ? formatDate(new Date(ms).toISOString()) : null) ?? DASH

const ROWS = [
    ['Terminal', s => s.terminal ?? DASH],
    ['Rank', s => count(s.rank)],
    ['Cash', s => money(s.balance, cashIcon, '£')],
    ['Reputation', s => money(s.reputation, reputationIcon, 'Reputation')],
    ['Cities connected', s => count(s.cities)],
    ['Home city', s => s.home ?? DASH],
    ['Developments built', s => count(s.built)],
    ['Achievements', s => (s.achievements === null ? DASH : `${s.achievements} / ${s.achievementsTotal}`)],
    ['Times retired', s => count(s.retirements)],
    ['Terminal opened', s => day(s.started)],
]

export default function ImportSaveModal({ fileName, file, current, onConfirm, onCancel }) {
    const cancel = () => { playClickSound2(); onCancel() }
    useEscapeToClose(onCancel)
    const saved = file.savedAt ? `${formatDate(new Date(file.savedAt).toISOString())}, ${formatClock(new Date(file.savedAt))}` : null
    // Worth a second look before replacing: the file is further behind than the game here (by rank, then by run: a lower
    // rank after more retirements is a later game, not an older one)
    const behind = current && Number.isFinite(file.rank) && Number.isFinite(current.rank)
        && ((file.retirements ?? 0) < (current.retirements ?? 0) || ((file.retirements ?? 0) === (current.retirements ?? 0) && file.rank < current.rank))
    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="pk-panel importsave-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Import this save?">
                <img src={saveIcon} alt="" className="notenoughrep-icon" />
                <h2 className="pk-title">Import this save?</h2>
                <p className="pk-sub importsave-file">
                    <span className="importsave-filename">{fileName}</span>
                    {saved && <><br />Saved {saved}</>}
                </p>
                <table className="importsave-table">
                    <thead>
                        <tr><th></th><th>This file</th>{current && <th>Current game</th>}</tr>
                    </thead>
                    <tbody>
                        {ROWS.map(([label, show]) => (
                            <tr key={label}>
                                <td className="importsave-label">{label}</td>
                                <td className="importsave-new">{show(file)}</td>
                                {current && <td className="importsave-old">{show(current)}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!file.hasExtras && (
                    <p className="pk-sub importsave-note">This file is from an older version of the game, so it only has the run itself: achievements, emails and other extras stay as they are here.</p>
                )}
                {/* With no game here yet (the first screen's "Import it"), there's nothing to warn about replacing */}
                {current && (
                    <div className="info-confirm">
                        <p className="info-confirm-title">
                            {behind ? 'This save is behind your current game.' : 'Your current game will be replaced.'}
                        </p>
                        <p className="info-confirm-text">
                            {behind ? 'Your current game will be replaced. ' : ''}Its progress will be lost unless you export it first.
                        </p>
                    </div>
                )}
                <div className="pk-actions">
                    <button className={`pk-btn${current ? ' info-danger-btn' : ''}`} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onConfirm() }}>{current ? 'Replace my game' : 'Load this save'}</button>
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={cancel}>Cancel</button>
                </div>
            </div>
        </div>
    )
}
