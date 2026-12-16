// Birthday Gift (a Layer 1 Prestige upgrade): the player's birthday, day and month only (the game never asks the year),
// and whether today is it. Set in the popup that opens when the upgrade is bought, or in Settings > Profile.
//
// It can be changed once freely (in case it went in wrong), then only once every BIRTHDAY_CHANGE_DAYS days, so it can't be
// moved to today again and again for the extra income and Reputation.
//
// Stored as { day, month, setAt, changes }: changes counts the changes after the first time it was set.
export const BIRTHDAY_KEY = 'hyperloop_birthday'
// The year the birthday's Reputation was last paid in (so it's paid once a year, whatever happens in between)
export const BIRTHDAY_PAID_KEY = 'hyperloop_birthday_paid'
export const BIRTHDAY_CHANGE_DAYS = 183
const DAY_MS = 24 * 3600 * 1000

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const validBirthday = (b) => !!b && Number.isInteger(b.month) && b.month >= 1 && b.month <= 12
    && Number.isInteger(b.day) && b.day >= 1 && b.day <= DAYS_IN_MONTH[b.month - 1]

let cache = { raw: undefined, value: null }
export function readBirthday() {
    let raw = null
    try { raw = localStorage.getItem(BIRTHDAY_KEY) } catch { /* storage unavailable */ }
    if (raw !== cache.raw) {
        let value = null
        try {
            const b = JSON.parse(raw)
            if (validBirthday(b)) value = { day: b.day, month: b.month, setAt: Number.isFinite(b.setAt) ? b.setAt : 0, changes: Number.isInteger(b.changes) && b.changes > 0 ? b.changes : 0 }
        } catch { /* unreadable: none set */ }
        cache = { raw, value }
    }
    return cache.value
}

// When the birthday can next be changed (ms), or 0 if it can be now: always for the first setting and the one free fix
export function nextBirthdayChange(b = readBirthday()) {
    if (!b || b.changes === 0) return 0
    return b.setAt + BIRTHDAY_CHANGE_DAYS * DAY_MS
}
export const canChangeBirthday = (now = Date.now(), b = readBirthday()) => now >= nextBirthdayChange(b)

// Sets it (true), or refuses (false) if it's locked or not a real date. Setting the same date again changes nothing.
export function setBirthday(day, month, now = Date.now()) {
    const b = readBirthday()
    if (!validBirthday({ day, month })) return false
    if (b && b.day === day && b.month === month) return true
    if (!canChangeBirthday(now, b)) return false
    const next = { day, month, setAt: now, changes: b ? b.changes + 1 : 0 }
    try { localStorage.setItem(BIRTHDAY_KEY, JSON.stringify(next)) } catch { return false }
    return true
}

// Is `date` the birthday? 29 February is kept on the 28th in other years.
export function isBirthday(date = new Date(), b = readBirthday()) {
    if (!b) return false
    const month = date.getMonth() + 1, day = date.getDate()
    if (b.month === 2 && b.day === 29) {
        const leap = new Date(date.getFullYear(), 1, 29).getMonth() === 1
        return month === 2 && day === (leap ? 29 : 28)
    }
    return month === b.month && day === b.day
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const MONTH_NAMES = MONTHS
export const daysInMonth = (month) => DAYS_IN_MONTH[month - 1] || 31
// "14 March"
export const formatBirthday = (b) => (b ? `${b.day} ${MONTHS[b.month - 1]}` : '')
