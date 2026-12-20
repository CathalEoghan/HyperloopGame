import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useHoverTip } from './useHoverTip.jsx'
import './AchievementsModal.css'
import './HyperLink.css'
import trophyIcon from '../assets/misc/trophy.svg'
import padlockIcon from '../assets/misc/padlock.png'
import closeIcon from '../assets/misc/close.png'
import { playHoverSound, playClickSound2 } from '../utils/sound.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { ACHIEVEMENTS } from 'Managers/AchievementManager/achievements.js'
import { achievementLogo } from '../utils/achievementLogos.js'
import { formatCompact } from '../utils/formatCompact.js'
import { usePersistedChoice } from '../utils/usePersistedChoice.js'
import { useScrollFade } from './useScrollFade.js'

// The bottom-right counterpart of the Hyper-Link button. It reuses that button's styling and notification
// indications (pulse, red count, bubble above it) so the two match.

export function AchievementsButton({ unseen = 0, showBubble = false, bubbleKey = 0, onClick }) {
    const tip = useHoverTip()
    return (
        <div style={{ position: 'fixed', bottom: 110, right: 12, zIndex: 150 }}>
            {showBubble && (
                <div key={bubbleKey} className="hyperlink-notification-bubble hyperlink-notification-bubble-right">New achievement!</div>
            )}
            <button
                className={`hyperlink-phone-btn${unseen > 0 ? ' hyperlink-phone-btn-pulse' : ''}`}
                onClick={() => { playClickSound2(); onClick() }}
                onMouseEnter={(e) => { playHoverSound(); tip.enter(e, 'btn') }}
                onMouseLeave={tip.leave}
                aria-label="Achievements"
            >
                {tip.show('btn', unseen > 0 ? `Achievements · ${unseen} new` : 'Achievements')}
                <img src={trophyIcon} alt="Achievements" />
                {unseen > 0 && <span className="hyperlink-badge">{unseen > 9 ? '9+' : unseen}</span>}
            </button>
        </div>
    )
}

// The achievements' groups, in the order they're listed in achievements.js
const GROUPS = [...new Set(ACHIEVEMENTS.map(a => a.group).filter(Boolean))]
// A few groups read better with a different name on their chip
const GROUP_LABEL = { Combinations: 'Combos', 'Press conferences': 'Press', 'Daily bonus': 'Daily Bonus' }

// How a count reads on a card: "37 / 100", "12.5 million / 1 billion", "3.2 / 24 hours"
function progressText(a, value, target) {
    const { key, format } = a.check.progress
    if (format) return format(value, target)
    if (key === 'playtime') return `${(value / 3600).toFixed(value < 36000 ? 1 : 0)} / ${target / 3600} hours`
    const fmt = (n) => formatCompact(Math.floor(n), 1e6)
    return `${fmt(value)} / ${fmt(target)}`
}
const dateText = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(at).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })

// onSeen(id): the player hovered over (or tapped) an achievement they hadn't looked at yet. onSeenAll: "Mark all as seen".
// getContext(): the game as the achievement checks see it, for how far along each count is. focusId: open on this one
// (from the "View" on its unlock popup).
// How long a new achievement stays in the New row once looked at: it waits, then fades (achievement-leaving, in the CSS)
const NEW_LEAVE_MS = 2200

export default function AchievementsModal({ achievementManager, purchasedUpgrades, getContext, focusId = null, onSeen = () => { }, onSeenAll = () => { }, onClose }) {
    const [bodyFade] = useScrollFade()
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const count = achievementManager.count
    const total = ACHIEVEMENTS.length
    const ctx = useMemo(() => { try { return getContext?.() ?? null } catch { return null } }, [getContext])

    const [group, setGroup] = useState('all')
    const [status, setStatus] = usePersistedChoice('achievementsStatus', ['all', 'unlocked', 'locked'], 'all')
    const [sort, setSort] = usePersistedChoice('achievementsSort', ['az', 'closest', 'recent'], 'az')
    const [search, setSearch] = useState('')
    // Re-read after "Mark all as seen" and hovers, which change the manager outside React
    const [, setTick] = useState(0)
    // New ones just looked at: they stay in the New row for a moment and fade out (CSS), instead of vanishing from under
    // the mouse the instant it touched them
    const [leaving, setLeaving] = useState(() => new Set())
    const leaveTimers = useRef([])
    useEffect(() => () => leaveTimers.current.forEach(clearTimeout), [])
    const markSeen = (id) => {
        onSeen(id)
        setLeaving(prev => new Set(prev).add(id))
        leaveTimers.current.push(setTimeout(() => setLeaving(prev => { const next = new Set(prev); next.delete(id); return next }), NEW_LEAVE_MS))
    }

    // How far along a locked counting achievement is, 0 to 1 (null when it isn't a count, or is a yes/no one)
    const progressOf = (a) => {
        if (!ctx || !a.check?.progress || achievementManager.has(a.id)) return null
        const { value: read, target: goal } = a.check.progress
        const target = typeof goal === 'function' ? Number(goal(ctx)) || 0 : goal
        if (target < 2) return null
        const value = Math.max(0, Number(read(ctx)) || 0)
        return { value, target, share: Math.min(1, value / target) }
    }

    const done = (a) => achievementManager.has(a.id)
    const unseen = ACHIEVEMENTS.filter(a => done(a) && (achievementManager.isUnseen(a.id) || leaving.has(a.id)))
    const q = search.trim().toLowerCase()
    const shown = ACHIEVEMENTS.filter(a =>
        (group === 'all' || a.group === group) &&
        (status === 'all' || (status === 'unlocked') === done(a)) &&
        (!q || a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)))
    const byName = (a, b) => a.name.localeCompare(b.name)
    if (sort === 'closest') {
        // Unlocked last; then the locked ones nearest their target first, and those with no count after them
        const rank = (a) => (done(a) ? 3 : progressOf(a) ? 1 - progressOf(a).share : 2)
        shown.sort((a, b) => rank(a) - rank(b) || byName(a, b))
    } else if (sort === 'recent') {
        const at = (a) => (done(a) ? achievementManager.unlockedAt(a.id) ?? 0 : -1)
        shown.sort((a, b) => at(b) - at(a) || byName(a, b))
    } else shown.sort(byName)

    const groupCount = (g) => {
        const list = g === 'all' ? ACHIEVEMENTS : ACHIEVEMENTS.filter(a => a.group === g)
        return { done: list.filter(done).length, total: list.length }
    }

    // Opening from an unlock popup's "View": every achievement showing (whatever was picked last time), and that one in
    // view. (New ones otherwise have their own row at the top.)
    const firstUnseenId = focusId
    // (A "View" while the page is already open moves to that one too.) Reset as the new one arrives, during render, so the
    // card is on the page by the time it's scrolled to.
    const [shownFocus, setShownFocus] = useState(null)
    if (focusId !== shownFocus) {
        setShownFocus(focusId)
        if (focusId) {
            if (status !== 'all') setStatus('all')
            if (group !== 'all') setGroup('all')
            if (search) setSearch('')
        }
    }
    // Scrolled to as its card arrives on the page (a new "View" makes a new callback, so it scrolls again), and not every time
    // the player then changes the filters
    const focusRef = useCallback((el) => { if (el && focusId) el.scrollIntoView({ block: 'center' }) }, [focusId])

    // What the achievements are worth, once the Anniversary Sales / Trophy Cabinet upgrades that use them are owned
    const bonuses = []
    if (count > 0 && (purchasedUpgrades || []).some(u => u.effectType === 'workPerAchievement')) {
        bonuses.push({ name: 'Anniversary Sales', value: `+${count * 5}%`, what: 'Work earnings' })
    }
    if (count > 0 && PrestigeManager.owns('trophyCabinet')) {
        bonuses.push({ name: 'Trophy Cabinet', value: `×${(1 + count * PRESTIGE_VALUES.trophyCabinetPerAchievement).toFixed(2)}`, what: 'City and development income' })
    }

    const card = (a, { inNew = false } = {}) => {
        const isDone = done(a)
        const isNew = isDone && achievementManager.isUnseen(a.id)
        const isLeaving = leaving.has(a.id)
        const logo = achievementLogo(a.id)
        const progress = progressOf(a)
        const at = isDone ? achievementManager.unlockedAt(a.id) : null
        const focused = !inNew && a.id === firstUnseenId
        return (
            <div
                key={(inNew ? 'new-' : '') + a.id}
                ref={focused ? focusRef : undefined}
                className={`achievement-card${isDone ? ' achievement-done' : ''}${focusId === a.id && !inNew ? ' achievement-focus' : ''}${inNew && isLeaving ? ' achievement-leaving' : ''}`}
                onMouseEnter={() => { playHoverSound(); if (isNew) markSeen(a.id) }}
                onClick={() => { if (isNew) markSeen(a.id) }}
            >
                {(isNew || isLeaving) && <span className={`achievement-new-dot${isLeaving ? ' achievement-new-dot-leaving' : ''}`} aria-label={isNew ? 'New' : undefined} />}
                {/* The same box whether or not the achievement has a logo yet, so every card lines up */}
                <span className={`achievement-card-logo${isDone ? '' : ' achievement-card-logo-locked'}`}>
                    {logo
                        ? <img src={logo} alt="" loading="lazy" />
                        : <img src={isDone ? trophyIcon : padlockIcon} alt="" className="achievement-card-emoji" />}
                    {logo && !isDone && <span className="achievement-card-lock" style={{ '--lock-icon': `url(${padlockIcon})` }} aria-hidden="true" />}
                </span>
                <div className="achievement-card-text">
                    <span className="achievement-card-name">{a.name}</span>
                    <span className="achievement-card-desc">{a.description}</span>
                    {a.pending && !isDone && <span className="achievement-card-soon">Coming soon</span>}
                    {progress && (
                        <span className="achievement-progress">
                            <span className="achievement-progress-bar"><span style={{ width: `${progress.share * 100}%` }} /></span>
                            <span className="achievement-progress-text">{progressText(a, progress.value, progress.target)}</span>
                        </span>
                    )}
                    {isDone && <span className="achievement-unlocked-tag">✓ Unlocked{at ? ` · ${dateText(at)}` : ''}</span>}
                </div>
            </div>
        )
    }

    const filtering = group !== 'all' || status !== 'all' || !!q
    const pct = Math.round((count / total) * 100)

    return (
        <div className="achievements-overlay" onClick={onClose}>
            <div className="achievements-panel" onClick={e => e.stopPropagation()} role="dialog" aria-label="Achievements">
                <div className="achievements-header">
                    <div className="achievements-title">
                        <img src={trophyIcon} alt="" />
                        <span>Achievements</span>
                        <span className="achievements-count">{count} / {total}</span>
                        <span className="achievements-progress" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                        <span className="achievements-pct">{pct}%</span>
                    </div>
                    <button className="achievements-close" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }} aria-label="Close"><img src={closeIcon} alt="" className="modal-close-icon" /></button>
                </div>
                {/* Search, show, sort; then the groups */}
                <div className="achievements-tools">
                    <div className="achievements-tools-row">
                        {/* Escape in the search with something typed clears it, rather than closing Achievements (as in the Journal and Mail) */}
                        <input className="achievements-search" type="text" placeholder="Search achievements..." value={search} onChange={e => setSearch(e.target.value)} aria-label="Search achievements"
                            onKeyDown={e => { if (e.key === 'Escape' && search) { e.preventDefault(); e.stopPropagation(); setSearch('') } }} />
                        <div className="achievements-seg" role="group" aria-label="Show">
                            {[['all', 'All'], ['unlocked', 'Unlocked'], ['locked', 'Locked']].map(([id, label]) => (
                                <button key={id} className={status === id ? 'active' : ''} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setStatus(id) }}>{label}</button>
                            ))}
                        </div>
                        <select className="achievements-sort" value={sort} onMouseEnter={() => playHoverSound()} onChange={e => { playClickSound2(); setSort(e.target.value) }} aria-label="Sort">
                            <option value="az">A to Z</option>
                            <option value="closest">Nearly there</option>
                            <option value="recent">Recently unlocked</option>
                        </select>
                    </div>
                    <div className="achievements-chips">
                        {['all', ...GROUPS].map(g => {
                            const c = groupCount(g)
                            return (
                                <button
                                    key={g}
                                    className={`achievements-chip${group === g ? ' active' : ''}${c.done === c.total ? ' complete' : ''}`}
                                    onMouseEnter={() => playHoverSound()}
                                    onClick={() => { playClickSound2(); setGroup(g) }}
                                >
                                    {g === 'all' ? 'All' : GROUP_LABEL[g] || g} <span>{c.done}/{c.total}</span>
                                </button>
                            )
                        })}
                    </div>
                </div>
                <div className="achievements-body" ref={bodyFade}>
                    {bonuses.length > 0 && !filtering && (
                        <div className="achievement-bonuses">
                            {bonuses.map(b => (
                                <div key={b.name} className="achievement-bonus">
                                    <img src={trophyIcon} alt="" className="achievement-bonus-icon" />
                                    <div className="achievement-bonus-text">
                                        <span className="achievement-bonus-name">{b.name}</span>
                                        <span className="achievement-bonus-what">{b.what}</span>
                                    </div>
                                    <span className="achievement-bonus-value">{b.value}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    {/* Just earned: up top, so they're seen first */}
                    {unseen.length > 0 && !filtering && (
                        <section className="achievement-new">
                            <div className="achievement-section-head">
                                <span>New <b>{unseen.length}</b></span>
                                <button className="achievement-seen-all" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onSeenAll(); setTick(t => t + 1) }}>Mark all as seen</button>
                            </div>
                            <div className="achievement-grid">{[...unseen].sort(byName).map(a => card(a, { inNew: true }))}</div>
                        </section>
                    )}
                    {shown.length > 0
                        ? <div className="achievement-grid">{shown.map(a => card(a))}</div>
                        : <p className="achievement-empty">No achievements match{q ? ` "${search.trim()}"` : ''}.</p>}
                </div>
            </div>
        </div>
    )
}
