import { useState } from 'react'
import './BirthdayPicker.css'
import { MONTH_NAMES, daysInMonth, readBirthday, setBirthday, canChangeBirthday, nextBirthdayChange, formatBirthday } from 'Managers/PrestigeManager/birthday.js'
import { formatDate } from '../utils/time.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'

// Birthday Gift's birthday (Managers/PrestigeManager/birthday.js): a day and a month, never the year. Used in the popup
// that opens when the upgrade is bought (BirthdayModal) and in Settings > Profile.
//   onSaved(birthday)   after it's set
//   compact             the Settings row's layout (the popup's is roomier, with the note under it)
export default function BirthdayPicker({ onSaved, buttonLabel = 'Save', compact = false }) {
    const current = readBirthday()
    const [day, setDay] = useState(current?.day ?? 1)
    const [month, setMonth] = useState(current?.month ?? 1)
    const [saved, setSaved] = useState(false)
    const [, bump] = useState(0)
    // The moment the picker opened, for the six-month lock (a lock ending while it's open shows next time)
    const [now] = useState(() => Date.now())
    const locked = current && !canChangeBirthday(now, current)
    const same = current && current.day === day && current.month === month
    const maxDay = daysInMonth(month)
    const pickMonth = (m) => { setMonth(m); setSaved(false); if (day > daysInMonth(m)) setDay(daysInMonth(m)) }
    const save = () => {
        playClickSound2()
        if (setBirthday(day, month)) { setSaved(true); bump(n => n + 1); onSaved?.(readBirthday()) }
    }
    // What changing it would cost: the first change is free (in case it went in wrong), then one every six months
    const note = !current ? 'Day and month only. You can fix it once if it goes in wrong, then change it every six months.'
        : locked ? `Your birthday is ${formatBirthday(current)}. It can be changed again from ${formatDate(new Date(nextBirthdayChange(current)).toISOString())}.`
        : current.changes === 0 ? `Your birthday is ${formatBirthday(current)}. You can change it once now; after that, every six months.`
        : `Your birthday is ${formatBirthday(current)}. Changing it now locks it for six months.`
    return (
        <div className={`birthday-picker${compact ? ' birthday-picker-compact' : ''}`}>
            <div className="birthday-picker-row">
                <select className="birthday-select" value={day} disabled={locked} aria-label="Birthday day"
                    onChange={e => { setDay(Number(e.target.value)); setSaved(false) }}>
                    {Array.from({ length: maxDay }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="birthday-select birthday-select-month" value={month} disabled={locked} aria-label="Birthday month"
                    onChange={e => pickMonth(Number(e.target.value))}>
                    {MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </select>
                <button className="settings-save-btn birthday-save" disabled={locked || (same && !saved)}
                    onMouseEnter={() => playHoverSound()} onClick={save}>
                    {saved && same ? 'Saved' : buttonLabel}
                </button>
            </div>
            <span className="birthday-note">{note}</span>
        </div>
    )
}
