
// A real-world calendar date (an ISO string, e.g. a city's connectedAt or a development's builtAt),
// shown the way the rest of the game formats things for a UK audience - "4 Nov 2026" rather than a
// locale-ambiguous 11/4/26. Returns null for anything not dated yet (an older save, or something
// owned before this feature shipped), so the caller can just skip the line rather than show a
// fabricated date.
export function formatDate(isoString) {
    if (!isoString) return null
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return null
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

// A departure is stored as an hour and minute on today's date. Comparing those with the wall clock goes
// wrong on days the clocks change, so they are turned into real moments in time first.
export function departureTimestamp(entry, nowMs = Date.now()) {
    const d = new Date(nowMs)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), entry.hour, entry.minute).getTime()
}

// Whole minutes from now until the departure (negative once it has gone), counted in real minutes.
export function minutesUntilDeparture(entry, nowMs = Date.now()) {
    return Math.round(departureTimestamp(entry, nowMs) / 60000) - Math.floor(nowMs / 60000)
}

// On the night the clocks go forward, an hour of wall-clock time doesn't exist (01:00-01:59 in the UK), so a departure
// placed there really leaves an hour later. Schedules skip those minutes (bug #176).
export function isRealMinute(minuteOfDay, nowMs = Date.now()) {
    const d = new Date(nowMs)
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(minuteOfDay / 60), minuteOfDay % 60)
    return t.getDate() === d.getDate() && t.getHours() * 60 + t.getMinutes() === minuteOfDay
}

// The first real minute at or after this one, in 5-minute steps
export function skipMissingMinutes(minuteOfDay, nowMs = Date.now()) {
    let m = minuteOfDay
    while (m < 24 * 60 && !isRealMinute(m, nowMs)) m += 5
    return m
}

// The time since the last tick, in seconds, when the computer's clock may have been turned back. Time the clock went
// back is owed: it comes off the next long gap (the one that would be paid as offline time), so turning the clock back
// and then forward again pays nothing for the hours it went round. Turning it forward on its own can't be told apart
// from real time away. Returns the gap to count and what is still owed.
export function gapAfterClockChange(lastMs, nowMs, owedSeconds = 0, longGapSeconds = 120) {
    const raw = (nowMs - lastMs) / 1000
    if (!Number.isFinite(raw)) return { gap: 0, owed: owedSeconds }
    if (raw < 0) return { gap: 0, owed: owedSeconds - raw }
    if (raw <= longGapSeconds || owedSeconds <= 0) return { gap: raw, owed: owedSeconds }
    const paid = Math.min(raw, owedSeconds)
    return { gap: raw - paid, owed: owedSeconds - paid }
}

// "Last seen" for offline time doesn't move backwards when the clock is turned back a little, so the time already counted
// isn't counted a second time when the game is next opened. A time more than a day ahead is let go: that's a clock that
// was wrong and has been put right, and keeping it would stop offline earnings until the real date caught up with it.
const LAST_SEEN_AHEAD_LIMIT_MS = 24 * 3600 * 1000
export function markLastSeen(key = 'hyperloop_heartbeat_at', nowMs = Date.now()) {
    try {
        const stored = parseInt(localStorage.getItem(key) || '0') || 0
        const keep = stored > nowMs && stored - nowMs <= LAST_SEEN_AHEAD_LIMIT_MS
        localStorage.setItem(key, String(keep ? stored : nowMs))
    } catch { /* storage full */ }
}
