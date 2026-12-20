// The departure timetable: which city leaves the home city, at what time and from which gate, every day.
//
// The player builds it (Schedule loop) or lets the game fill it in (Automate schedule). It is saved, and each day's
// departures (`departures_<date>`, which the farewells, delays, globe and totals all read) are made from it when the
// day starts. Changing it also changes today's departures that haven't left yet. Arrivals are not part of this: other
// terminals manage those, so they stay on their own automatic timetable (see loops.js).
//
// A timetable entry is { name, country, minuteOfDay, gate, loopNumber }: one departure a day per city,
// with the loop number (out of the terminal's shared pool, see loopCodes.js) the player picked for it.

import {
    NUM_GATES, dayKey, departuresKey, readSchedule, writeSchedule, entryTimestamp, tripMinutes,
    makeEntry, timeString, formatClock, stablePassengers, shiftDays,
} from './loops.js'
import { isRealMinute } from './time.js'
import { allCities } from '../../../CityManager/CityRegistry.js'
import { baseCityIncome } from '../../../Managers/EconomyManager/EconomyManager.js'
import { getCapacityPercent, getCapacityMultiplier, getTierCapacity, getDemandBand } from '../../../Managers/EconomyManager/capacityCurve.js'
import { getDeparturePool } from './loopCodes.js'

const CITY_BY_NAME = new Map(allCities.map(c => [c.name, c]))

export const TIMETABLE_KEY = 'hyperloop_timetable'
// Departures can overlap, as at a real airport, as long as they use different gates: a gate can't be used again
// within GATE_COOLDOWN of its last use. There is no limit on how many cities the timetable holds.
export const GATE_COOLDOWN = 30
// A loop that is due in less than this long is locked for today (it is boarding): changes to it start tomorrow
export const MIN_LEAD = 15
// A loop number is busy for the whole round trip it's out on - there, back, and this long again on the ground
// for maintenance - before it's free for a different city's departure (see busyLoopNumbers below)
export const LOOP_TURNAROUND_MINUTES = 30
export const FIRST_MINUTE = 5            // never exactly 00:00: its farewell window would start on the previous day
export const LAST_MINUTE = 23 * 60 + 55

// ---- Storage ----

const isSlot = e => e && typeof e.name === 'string' && Number.isFinite(e.minuteOfDay) && Number.isFinite(e.gate)

function toMinuteOfDay(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '')
    return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

// Games from before the timetable existed: the most recent day of departures they have becomes their timetable
function migrateFromStoredDay() {
    let bestKey = null, bestTime = -Infinity
    Object.keys(localStorage).forEach(key => {
        if (!key.startsWith('departures_')) return
        const t = Date.parse(key.slice('departures_'.length))
        if (Number.isFinite(t) && t > bestTime) { bestTime = t; bestKey = key }
    })
    if (!bestKey) return null
    const slots = []
    readSchedule(bestKey).forEach(e => {
        // A delayed departure goes back to the time it was meant to leave
        const minuteOfDay = toMinuteOfDay(e.originalTime) ?? e.minuteOfDay
        if (Number.isFinite(minuteOfDay) && Number.isFinite(e.gate) && !slots.some(s => s.name === e.name)) {
            slots.push({ name: e.name, country: e.country, minuteOfDay, gate: e.gate })
        }
    })
    return slots
}

export function readTimetable() {
    let list
    try { list = JSON.parse(localStorage.getItem(TIMETABLE_KEY)) } catch { list = null }
    if (!Array.isArray(list)) {
        const migrated = migrateFromStoredDay()
        if (!migrated) return []
        writeTimetable(migrated)
        list = migrated
    }
    return list.filter(isSlot).sort((a, b) => a.minuteOfDay - b.minuteOfDay)
}

export function writeTimetable(list) {
    try { localStorage.setItem(TIMETABLE_KEY, JSON.stringify(list)) } catch { /* storage full */ }
}

// The connected cities (other than the home city) with no departure scheduled
export function unscheduledCities(purchasedCities, timetable = readTimetable()) {
    const home = purchasedCities?.[0]
    const taken = new Set(timetable.map(e => e.name))
    return (purchasedCities || []).filter(c => (!home || c.name !== home.name) && !taken.has(c.name))
}

// ---- Rules ----

// Minutes between two times of day. The timetable repeats every day, so 23:40 and 00:05 are 25 minutes apart.
const gapBetween = (a, b) => {
    const d = Math.abs(a - b)
    return Math.min(d, 24 * 60 - d)
}

// null when the slot is allowed, otherwise a sentence saying why not. `name` may already be on the timetable
// (moving it): its own entry is ignored.
export function slotProblem(timetable, { name, minuteOfDay, gate }, nowMs = Date.now()) {
    if (!Number.isInteger(minuteOfDay) || minuteOfDay % 5 !== 0 || minuteOfDay < FIRST_MINUTE || minuteOfDay > LAST_MINUTE) {
        return 'Departures run between 00:05 and 23:55, on the 5 minutes.'
    }
    if (!isRealMinute(minuteOfDay, nowMs)) return "That time doesn't exist today, as the clocks change."
    if (!Number.isInteger(gate) || gate < 1 || gate > NUM_GATES) return `Gates are numbered 1 to ${NUM_GATES}.`
    const others = timetable.filter(e => e.name !== name)
    const gateClash = others.find(e => e.gate === gate && gapBetween(e.minuteOfDay, minuteOfDay) < GATE_COOLDOWN)
    if (gateClash) return `Gate ${gate} is in use for ${gateClash.name} at ${timeString(gateClash.minuteOfDay)}. A gate needs ${GATE_COOLDOWN} minutes between loops.`
    return null
}

// Which gates can't be used for this city at this time, as { gate: 'why' }
export function busyGates(timetable, name, minuteOfDay) {
    const busy = {}
    timetable.filter(e => e.name !== name).forEach(e => {
        if (gapBetween(e.minuteOfDay, minuteOfDay) < GATE_COOLDOWN) busy[e.gate] = `${e.name} at ${timeString(e.minuteOfDay)}`
    })
    return busy
}

// A loop number stands for one vehicle actually out on the line, not a city's permanent property, so two
// cities can share one as long as their round trips don't actually overlap - DUB001 can leave for Venice
// at 19:15 and, once that loop's there, back, and through maintenance, leave for Copenhagen at 14:15 the
// next day's cycle, same as a real flight number gets reused for a different route once the aircraft's
// back and turned around. `durA`/`durB` are each round trip's whole time out of service, so this is the
// same idea as busyGates' cooldown, just stretched to the loop's own round-trip length instead of a flat
// 30 minutes. The timetable repeats every day on a 24-hour clock, so a trip is checked against the other
// one's window a day either side too - that's what catches a trip crossing midnight.
function windowsOverlap(startA, durA, startB, durB) {
    const a0 = startA, a1 = startA + durA
    return [-1440, 0, 1440].some(offset => {
        const b0 = startB + offset, b1 = b0 + durB
        return a0 < b1 && b0 < a1
    })
}

// How long a departure to `name` ties its loop number up for: there, back, and LOOP_TURNAROUND_MINUTES on
// the ground for maintenance before it's fit to fly again. Both legs come from tripMinutes with no day
// seed, a stable per-route estimate (not today's actual roll), since this is checking the repeating
// timetable itself, not one specific day's instance of it - and the return leg has its own estimate rather
// than just doubling the outbound one, since the direction can roll a slightly different speed.
function roundTripMinutes(homeName, name) {
    return tripMinutes(homeName, name) + tripMinutes(name, homeName) + LOOP_TURNAROUND_MINUTES
}

// Which pool numbers are already out on another city's overlapping round trip right now, as { number: 'why' }
// - same shape as busyGates above, for the same reason: the Schedule screen disables them the same way.
export function busyLoopNumbers(timetable, name, minuteOfDay, homeName) {
    const durationMin = roundTripMinutes(homeName, name)
    const busy = {}
    timetable.filter(e => e.name !== name && Number.isFinite(e.loopNumber)).forEach(e => {
        const eDuration = roundTripMinutes(homeName, e.name)
        if (windowsOverlap(minuteOfDay, durationMin, e.minuteOfDay, eDuration)) {
            busy[e.loopNumber] = `${e.name} at ${timeString(e.minuteOfDay)}`
        }
    })
    return busy
}

// The departure-pool numbers free for `name` to pick for a departure at `minuteOfDay` - every pool number
// not already out on another city's overlapping trip. `name`'s own current number (if it has one) stays
// free to it, so moving its own loop doesn't make its own number look busy to itself.
export function availableLoopNumbers(timetable, name, minuteOfDay, purchasedCities) {
    const busy = busyLoopNumbers(timetable, name, minuteOfDay, purchasedCities?.[0]?.name)
    return getDeparturePool(purchasedCities).filter(n => !(n in busy))
}

// ---- What a loop would do ----

// Used by the Schedule loop screen: when it should arrive (leaving out any delay), how many passengers to expect,
// how full that is out of its tier's capacity, and roughly what the day would bring in at that capacity. All of it
// comes from the one demand curve (capacityCurve.js), so picking a different hour here previews exactly what the
// connection would actually earn once scheduled.
export function previewLoop(homeName, name, minuteOfDay, nowMs = Date.now()) {
    const hour = Math.floor(minuteOfDay / 60)
    const durationMin = tripMinutes(homeName, name, `${dayKey(nowMs)}|departure`)
    const departTs = entryTimestamp({ hour, minute: minuteOfDay % 60 }, nowMs)
    const arriveTs = departTs + durationMin * 60000
    const nextDay = new Date(arriveTs).getDate() !== new Date(departTs).getDate()
    const city = CITY_BY_NAME.get(name)
    // The same seed the passenger count below and the connection's real earnings use (see stablePassengers in
    // loops.js) - a different one rolls a different capacity, so the % and income would disagree with the count.
    const seed = `${name}|${dayKey(nowMs)}|${hour}`
    const capacityPercent = city ? getCapacityPercent(hour, seed) : null
    const estimatedDailyIncome = city ? baseCityIncome(city) * getCapacityMultiplier(hour, seed) : null
    return {
        durationMin,
        arriveClock: formatClock(arriveTs),
        // The raw timestamp, not just the formatted clock - lets a caller tell "arrives" from "arrived" (the
        // Schedule screen's own timetable list, which shows real departures rather than a hypothetical preview).
        arriveTs,
        nextDay,
        passengers: stablePassengers('departure', nowMs, name, hour),
        capacity: city ? getTierCapacity(city.tier) : null,
        capacityPercent,
        band: getDemandBand(hour).name,
        estimatedDailyIncome,
    }
}

// ---- Today's departures ----

const entryFor = (slot, home, nowMs) => ({
    ...makeEntry(
        { name: slot.name, country: slot.country }, slot.minuteOfDay, slot.gate,
        tripMinutes(home.name, slot.name, `${dayKey(nowMs)}|departure`),
    ),
    loopNumber: slot.loopNumber,
})

// The departures the timetable gives the day `dayMs` falls on, without storing them. Today's board is made from
// this; the Terminal Board's Tomorrow view and the late-evening farewell check use it for tomorrow, whose board
// isn't written until that day starts. Trip times are seeded by the day, so this matches what that day's board
// will hold.
export function departuresForDay(purchasedCities, dayMs = Date.now()) {
    if (!purchasedCities || purchasedCities.length <= 1) return []
    const home = purchasedCities[0]
    const countries = new Map(purchasedCities.map(c => [c.name, c.country]))
    return readTimetable()
        .filter(e => e.name !== home.name && countries.has(e.name) && isRealMinute(e.minuteOfDay, dayMs))
        .map(e => entryFor({ ...e, country: countries.get(e.name) }, home, dayMs))
}

// Makes today's departures from the timetable, if the day doesn't have them yet
export function ensureDepartures(purchasedCities, nowMs = Date.now()) {
    if (!purchasedCities || purchasedCities.length <= 1) return
    const key = departuresKey(nowMs)
    if (localStorage.getItem(key) !== null) return
    writeSchedule(key, departuresForDay(purchasedCities, nowMs))
}

// Applies one city's timetable change (slot, or null for taking it off) to today's departures, as far as today allows.
// Returns true when today's departure now matches the slot.
function syncToday(name, slot, purchasedCities, nowMs) {
    const home = purchasedCities?.[0]
    const key = departuresKey(nowMs)
    if (!home || localStorage.getItem(key) === null) return false
    let list = readSchedule(key)
    const existing = list.find(e => e.name === name)
    // Already boarding, or gone: it stays as it is today
    if (existing && entryTimestamp(existing, nowMs) - nowMs < MIN_LEAD * 60000) return false
    list = list.filter(e => e.name !== name)
    let applied = false
    if (slot) {
        const due = entryTimestamp({ hour: Math.floor(slot.minuteOfDay / 60), minute: slot.minuteOfDay % 60 }, nowMs)
        // Today's list can differ from the timetable (a delay moves a loop), so it is checked too
        const clash = list.some(e => e.gate === slot.gate && gapBetween(e.minuteOfDay, slot.minuteOfDay) < GATE_COOLDOWN)
        if (due - nowMs >= MIN_LEAD * 60000 && !clash && isRealMinute(slot.minuteOfDay, nowMs)) {
            list.push(entryFor(slot, home, nowMs))
            applied = true
        } else if (existing) {
            // Moved to a time that's gone (or too soon) today: today's loop, still to leave, runs at its old time, and the
            // new one starts tomorrow. It used to be taken off today's board as well, so the city had no loop at all today
            list.push(existing)
        }
    }
    writeSchedule(key, list.sort((a, b) => a.minuteOfDay - b.minuteOfDay))
    return applied
}

// ---- Changing the timetable ----

// Adds a city to the timetable, or moves it. Returns { ok: false, error } or { ok: true, today }, where `today` says
// whether today's departure was set (false: it was too soon or had gone, so the change starts tomorrow).
export function saveSlot(slot, purchasedCities, nowMs = Date.now()) {
    ensureDepartures(purchasedCities, nowMs)
    const timetable = readTimetable()
    const error = slotProblem(timetable, slot, nowMs)
    if (error) return { ok: false, error }
    const home = purchasedCities?.[0]
    if (!home || slot.name === home.name || !purchasedCities.some(c => c.name === slot.name)) {
        return { ok: false, error: 'That city is not connected.' }
    }
    const pool = getDeparturePool(purchasedCities)
    const busy = busyLoopNumbers(timetable, slot.name, slot.minuteOfDay, home.name)
    if (!pool.includes(slot.loopNumber) || busy[slot.loopNumber]) {
        return { ok: false, error: 'Pick a free loop number from your list.' }
    }
    const country = purchasedCities.find(c => c.name === slot.name).country
    const next = { name: slot.name, country, minuteOfDay: slot.minuteOfDay, gate: slot.gate, loopNumber: slot.loopNumber }
    writeTimetable([...timetable.filter(e => e.name !== slot.name), next])
    return { ok: true, today: syncToday(slot.name, next, purchasedCities, nowMs) }
}

export function removeSlot(name, purchasedCities, nowMs = Date.now()) {
    ensureDepartures(purchasedCities, nowMs)
    writeTimetable(readTimetable().filter(e => e.name !== name))
    syncToday(name, null, purchasedCities, nowMs)
}

// Wipes every scheduled departure (the whole timetable, not just today's list), so every connected city goes
// back to "no departure scheduled" and has to be rescheduled by hand or with Automate. Returns how many
// entries were cleared, so the caller can skip the save/notice when there was nothing to clear.
export function clearTimetable(purchasedCities, nowMs = Date.now()) {
    ensureDepartures(purchasedCities, nowMs)
    const cleared = readTimetable()
    writeTimetable([])
    cleared.forEach(e => syncToday(e.name, null, purchasedCities, nowMs))
    return cleared.length
}

// A disconnected city leaves the timetable (its loops still to come are taken off today's departures by the caller)
export function dropCityFromTimetable(name) {
    writeTimetable(readTimetable().filter(e => e.name !== name))
}

// ---- Automate ----

const shuffle = list => {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]]
    }
    return a
}

// A free time, gate and loop number for a city, at one of the quietest times on the timetable. Later today (at least
// MIN_LEAD from now) comes first while a quarter of the day or more is left, so the loop starts today; a time earlier
// in the day only starts tomorrow. A minute with a free gate but no free loop number (every pool number already out on an
// overlapping round trip) is skipped just like a minute with no free gate - picking a gate there would only have
// to be thrown away once nothing was left to assign a number from.
function pickSlot(timetable, name, nowMs, purchasedCities) {
    const now = new Date(nowMs)
    const earliestToday = now.getHours() * 60 + now.getMinutes() + MIN_LEAD
    const minutes = []
    for (let m = FIRST_MINUTE; m <= LAST_MINUTE; m += 5) minutes.push(m)
    // How busy the hour around each minute already is, the closest loops counting most: the quietest come first, so
    // loops spread out over the day instead of bunching (in random order among equally quiet minutes)
    const nearby = (m) => timetable.reduce((n, e) => n + Math.max(0, 35 - gapBetween(e.minuteOfDay, m)), 0)
    const byQuiet = (list) => shuffle(list).map(m => [m, nearby(m)]).sort((a, b) => a[1] - b[1]).map(([m]) => m)
    // The rest of today first, so loops leave today - but only while a fair part of the day is left: late in the
    // evening "the rest of today" is a few minutes, and every loop would be sent then (30 cities automated at 23:40 all
    // left at 23:55, every day after too)
    const rest = minutes.filter(m => m >= earliestToday)
    const earlier = minutes.filter(m => m < earliestToday)
    const order = rest.length >= minutes.length / 4 ? [...byQuiet(rest), ...byQuiet(earlier)] : byQuiet(minutes)
    for (const minuteOfDay of order) {
        const freeNumbers = availableLoopNumbers(timetable, name, minuteOfDay, purchasedCities)
        if (freeNumbers.length === 0) continue
        for (const gate of shuffle(Array.from({ length: NUM_GATES }, (_, i) => i + 1))) {
            if (!slotProblem(timetable, { name, minuteOfDay, gate }, nowMs)) {
                const loopNumber = freeNumbers[Math.floor(Math.random() * freeNumbers.length)]
                return { minuteOfDay, gate, loopNumber }
            }
        }
    }
    return null
}

// Gives every unscheduled city a random free time, gate and loop number. Cities already on the timetable are
// left alone. Returns { added: [slots], skipped: number of cities with no room left }.
export function automateTimetable(purchasedCities, nowMs = Date.now()) {
    ensureDepartures(purchasedCities, nowMs)
    const timetable = readTimetable()
    const added = []
    let skipped = 0
    shuffle(unscheduledCities(purchasedCities, timetable)).forEach(city => {
        const found = pickSlot(timetable, city.name, nowMs, purchasedCities)
        if (!found) { skipped += 1; return }
        const slot = { name: city.name, country: city.country, ...found }
        timetable.push(slot)
        added.push(slot)
    })
    if (added.length > 0) {
        writeTimetable(timetable)
        added.forEach(slot => syncToday(slot.name, slot, purchasedCities, nowMs))
    }
    return { added, skipped }
}

// ---- Existing games ----

const AUTOFILL_KEY = 'hyperloop_timetable_autofilled'

// Income now needs a city to be on the timetable. A game from before that has cities that were earning without
// one, so once, every connected city that isn't scheduled is put on it, and nobody's income drops. A game that is
// already on the new rules (a new game, a new prestige run, or any city connected while playing) is marked instead
// and left alone: its cities are the player's to schedule.
export function markTimetableAutofilled() {
    try { if (localStorage.getItem(AUTOFILL_KEY) === null) localStorage.setItem(AUTOFILL_KEY, '1') } catch { /* storage blocked */ }
}

export function autoScheduleExisting(purchasedCities, nowMs = Date.now()) {
    try { if (localStorage.getItem(AUTOFILL_KEY) !== null) return } catch { return }
    markTimetableAutofilled()
    if (purchasedCities && purchasedCities.length > 1) automateTimetable(purchasedCities, nowMs)
}

// Departures scheduled before loop numbers existed (or carried over from the old daily boards) have none, and every
// board showed them all as number 000 ("DUB000", "DUB000"...) until each was moved. Each is given a free number from
// the pool as the game loads, as Automate Schedule picks one.
export function numberUnnumberedLoops(purchasedCities, nowMs = Date.now()) {
    if (!purchasedCities || purchasedCities.length <= 1) return
    const connected = new Set(purchasedCities.slice(1).map(c => c.name))
    const timetable = readTimetable()
    let changed = false
    timetable.forEach(e => {
        if (Number.isFinite(e.loopNumber) || !connected.has(e.name)) return
        // Numbers given out a moment ago count as busy for the next one, so two overlapping trips never share one
        const free = availableLoopNumbers(timetable, e.name, e.minuteOfDay, purchasedCities)
        if (free.length === 0) return
        e.loopNumber = free[Math.floor(Math.random() * free.length)]
        changed = true
    })
    if (changed) writeTimetable(timetable)
    // The boards already written take the same numbers: today's, and yesterday's, whose late loops can still be out
    const numbers = new Map(timetable.filter(e => Number.isFinite(e.loopNumber)).map(e => [e.name, e.loopNumber]))
    ;[shiftDays(nowMs, -1), nowMs].forEach(dayMs => {
        const key = departuresKey(dayMs)
        if (localStorage.getItem(key) === null) return
        const list = readSchedule(key)
        let listChanged = false
        list.forEach(d => {
            if (!Number.isFinite(d.loopNumber) && numbers.has(d.name)) { d.loopNumber = numbers.get(d.name); listChanged = true }
        })
        if (listChanged) writeSchedule(key, list)
    })
}
