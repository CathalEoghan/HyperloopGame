import { useState, useEffect, useRef } from 'react'
import './TickerBar.css'
import { arrivalsKey, departuresKey, readSchedule, entryTimestamp, shiftDays } from '../utils/loops.js'
import { departuresForDay } from '../utils/timetable.js'
import { loopCode } from '../utils/loopCodes.js'
import { specialDayWishes } from '../utils/hyperLinkEngine.js'
import tickerStar from '../assets/misc/tickerStar.png'
import { formatEventEffect } from '../data/globalEvents.js'

// globalEvents: the Global Events on now in the player's own cities, announced after the loops (utils/globalEvents.js)
function TickerBar({ terminalName, purchasedCities, globalEvents = [] }) {
    const [messages, setMessages] = useState([])
    // What the terminal wishes everyone today, if it's a special day (see specialDayWishes)
    const [wishes, setWishes] = useState(() => specialDayWishes())
    // The announcements are refreshed by a timer set up once, so they read the name and the connected
    // cities (for loopCode's departure-pool reconciliation) through these rather than stale closures
    const terminalNameRef = useRef(terminalName)
    useEffect(() => { terminalNameRef.current = terminalName }, [terminalName])
    const purchasedCitiesRef = useRef(purchasedCities)
    useEffect(() => { purchasedCitiesRef.current = purchasedCities }, [purchasedCities])

    // Whole minutes from now until an entry on the given day's board (negative once it has gone)
    const minutesUntil = (entry, dayMs, nowMs) => Math.round(entryTimestamp(entry, dayMs) / 60000) - Math.floor(nowMs / 60000)

    // Tomorrow's departures before its board exists (it is written at midnight): the board the timetable will give that
    // day, the same as the Terminal Board's Tomorrow view - so a loop timetabled in an hour the clocks skip that night,
    // which won't be on it, isn't announced either
    function tomorrowsDepartures(tomorrowMs) {
        const key = departuresKey(tomorrowMs)
        if (localStorage.getItem(key) !== null) return readSchedule(key)
        return departuresForDay(purchasedCitiesRef.current || [], tomorrowMs)
    }

    // A delayed loop keeps the time it was timetabled for (originalTime) beside its new one: how many minutes late it is
    function delayMinutes(entry) {
        const toMins = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null }
        const was = toMins(entry.originalTime), now = toMins(entry.time)
        if (was === null || now === null) return 0
        return (now - was + 1440) % 1440
    }
    const minutesText = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`

    function getActiveMessages(schedule, dayMs, nowMs) {
        const msgs = []
        schedule.forEach(entry => {
            const diff = minutesUntil(entry, dayMs, nowMs)
            const code = loopCode(entry.name, 'departure', purchasedCitiesRef.current, terminalNameRef.current, entry.loopNumber)
            // A delayed departure is announced from the moment the delay hits until it leaves (delays come one at a time and
            // can push a loop up to 4 hours out, so there's no look-ahead limit); the gate and boarding calls below follow at
            // its new time
            const late = entry.delayed ? delayMinutes(entry) : 0
            if (late > 0 && diff > 0) {
                msgs.push(`Notice: The ${entry.originalTime} ${code} service to ${entry.name} has been delayed by ${minutesText(late)}. It is now expected to depart at ${entry.time}.`)
            }
            if (diff > 30 && diff <= 45) {
                msgs.push(`Notice: Gate ${entry.gate} is now open for the ${entry.time} ${code} service to ${entry.name}.`)
            } else if (diff > 10 && diff <= 30) {
                msgs.push(`Attention: The ${entry.time} hyperloop ${code} to ${entry.name} is now boarding at Gate ${entry.gate}.`)
            } else if (diff > 5 && diff <= 10) {
                msgs.push(`Attention: Final call for passengers travelling on the ${entry.time} ${code} service to ${entry.name}. Please proceed to Gate ${entry.gate} immediately.`)
            }
        })
        return msgs
    }

    function loadMessages() {
        // readSchedule never throws, so an unreadable schedule can't freeze the announcements.
        // Tomorrow's board and yesterday's are read too: late in the evening the loops leaving or arriving just after
        // midnight were never announced (the ticker sat on its idle messages), and a loop that landed at 23:58 lost its
        // "has arrived" notice at midnight.
        const nowMs = Date.now()
        const tomorrowMs = shiftDays(nowMs, 1), yesterdayMs = shiftDays(nowMs, -1)
        const msgs = [
            ...getActiveMessages(readSchedule(departuresKey(nowMs)), nowMs, nowMs),
            ...getActiveMessages(tomorrowsDepartures(tomorrowMs), tomorrowMs, nowMs),
        ]
        // Loops that have just come in, or are about to
        const arrivals = [[yesterdayMs], [nowMs], [tomorrowMs]].flatMap(([dayMs]) => readSchedule(arrivalsKey(dayMs)).map(entry => ({ entry, dayMs })))
        const connectedNames = new Set((purchasedCitiesRef.current || []).map(c => c.name))
        arrivals.filter(({ entry }) => connectedNames.has(entry.name)).forEach(({ entry, dayMs }) => {
            const diff = minutesUntil(entry, dayMs, nowMs)
            const code = loopCode(entry.name, 'arrival', purchasedCitiesRef.current)
            // A delayed arrival is announced from the moment the delay hits until it comes in
            const late = entry.delayed ? delayMinutes(entry) : 0
            if (late > 0 && diff > 0) {
                msgs.push(`Notice: The ${entry.originalTime} ${code} service from ${entry.name} has been delayed by ${minutesText(late)}. It is now expected to arrive at ${entry.time}.`)
            }
            if (diff > 0 && diff <= 10) {
                msgs.push(`Notice: The ${code} service from ${entry.name} is now approaching Gate ${entry.gate}.`)
            } else if (diff <= 0 && diff > -10) {
                msgs.push(`Attention: The ${code} service from ${entry.name} has arrived at Gate ${entry.gate}. Welcome to ${terminalNameRef.current}.`)
            }
        })
        setMessages(msgs)
        setWishes(specialDayWishes(new Date(nowMs)))
    }

    useEffect(() => {
        loadMessages()
        const interval = setInterval(loadMessages, 30000)
        return () => clearInterval(interval)
    }, [])

    const idleMessages = [
    `Welcome to ${terminalName}. Thank you for travelling with us today.`,
    'Please keep your belongings close to you at all times.',
    `${terminalName} operates 24 hours a day, 7 days a week.`,
    'Please report any unattended baggage to a member of our security team.',
    'We wish you a pleasant journey.',
    'Departure and arrival updates will display here.',
]

    // Special-day greetings come after the announcements, but ahead of the "updates will display here" line
    const greetings = wishes.map(w => `From everyone here at ${terminalName}, we wish you ${w}`)
    const eventNotices = globalEvents.map(e => e.multiplier >= 1
        ? `Notice: ${e.name} in ${e.city}. Expect busy services to ${e.city} (${formatEventEffect(e.multiplier)} income).`
        : `Notice: ${e.name} in ${e.city}. Services to ${e.city} may be quieter than usual (${formatEventEffect(e.multiplier)} income).`)
    const displayMessages = messages.length > 0
        ? [...messages, ...eventNotices, ...greetings]
        : [...idleMessages.slice(0, -1), ...eventNotices, ...greetings, idleMessages[idleMessages.length - 1]]
    const text = displayMessages.join('     ✦     ') + '     ✦     '
    // The text moves at the same speed however long it is: a busy timetable can have a dozen announcements at once,
    // and squeezing them all into the usual 60 seconds made them race past too fast to read
    const scrollSeconds = Math.max(60, Math.round(text.length * 0.16))

    return (
        <div className="ticker-bar">
            {/* The star between messages is tickerStar.png, drawn in the ticker's own text colour (it follows the theme) */}
            <div className="ticker-inner" style={{ animationDuration: `${scrollSeconds}s`, '--ticker-star': `url(${tickerStar})` }}>
                {displayMessages.map((m, i) => <span key={i}>{m}<span className="ticker-star" aria-hidden="true" /></span>)}
            </div>
        </div>
    )
}

export default TickerBar