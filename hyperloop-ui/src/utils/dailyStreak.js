// The daily streak: how many days in a row the player has checked in for the Daily Bonus, and the longest run ever.
// Purely for show (the Daily Bonus popup and the Progress page): it changes nothing in the game.
//
// A day counts when that day's Daily Bonus is offered (App.jsx's checkDailyLogin), by the computer's own calendar date.
// The next calendar day carries the streak on; missing a whole day starts it again from 1. Kept across a retire and in
// exported saves (SaveManager.js), like the achievements: it's the player's, not the run's.
// A date in the future (the clock was turned forward, then back) is left alone, the same as the Daily Bonus itself,
// so turning the clock about can't build a streak.

export const STREAK_KEY = 'hyperloop_daily_streak'

const dayString = (date) => date.toDateString()
const yesterdayOf = (date) => { const d = new Date(date); d.setDate(d.getDate() - 1); return dayString(d) }

function readRaw() {
    try {
        const v = JSON.parse(localStorage.getItem(STREAK_KEY))
        if (v && typeof v === 'object' && Number.isFinite(v.count) && Number.isFinite(v.best) && typeof v.last === 'string') return v
    } catch { /* unreadable: no streak yet */ }
    return null
}

// The streak as it stands now: `count` is 0 once a whole day has been missed (it starts again at the next check-in),
// `best` is the longest ever, and `today` whether today has already been counted.
export function readStreak(now = new Date()) {
    const raw = readRaw()
    if (!raw) return { count: 0, best: 0, today: false }
    const today = dayString(now)
    const alive = raw.last === today || raw.last === yesterdayOf(now)
    return { count: alive ? raw.count : 0, best: raw.best, today: raw.last === today }
}

// Today's check-in: carries the streak on from yesterday, or starts a new one. Once a day; returns the streak after it.
export function recordStreakDay(now = new Date()) {
    const raw = readRaw()
    const today = dayString(now)
    if (raw) {
        if (raw.last === today) return readStreak(now)
        const lastMs = Date.parse(raw.last)
        if (Number.isFinite(lastMs) && lastMs > Date.parse(today)) return readStreak(now)
    }
    const count = raw && raw.last === yesterdayOf(now) ? raw.count + 1 : 1
    const best = Math.max(count, raw?.best ?? 0)
    try { localStorage.setItem(STREAK_KEY, JSON.stringify({ count, best, last: today })) } catch { /* storage full or blocked */ }
    return readStreak(now)
}
