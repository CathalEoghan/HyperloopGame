// Station announcements: a voice over the terminal's PA for final calls, delays, a welcome when the game opens and the
// special-day greeting. On by default (All); Settings -> Sound & Alerts can switch them to final calls only, or off.
//
// Each announcement: everything else playing fades away (the music pauses and fades back in afterwards; the Opening
// audio and any other sound stop for good), a crowd fades in, the "ding ding" chime plays, and the voice speaks in a
// huge hall (a PA speaker's tone and a long echo, added here as it plays), then the crowd fades away. What is said, clip
// by clip, is in utils/announcerScript.js.
//
// Never in the Shop or during the daily press conference (one that's playing stops if either opens), nor in the first two
// minutes in the game (the press conference's time doesn't count towards them), nor while the daily bonus is waiting to
// be collected or for two minutes after it is.
//
// A final call is said as the loop enters the board's Final Call stage, and a delay as its popup appears: they wait only
// for whatever is being said to finish. Several final calls together are one announcement ("Final call for passengers
// travelling to Helsinki, Lagos, and Tokyo..."). Everything else (the welcome, greetings, fillers) comes at least
// MIN_GAP_MS after the last announcement, so the terminal isn't talking all the time. One that has waited past its
// moment (a gate that has closed) is dropped rather than said late.
import chimeSrc from '../assets/sounds/automatedSchedule.mp3'
import crowdSrc from '../assets/sounds/departureBoard.mp3'
import { soundLevel, onEnter, hasEntered, fadeOutAllSounds } from './sound.js'
import { setAmbientAnnouncing, quizMusicOn, shopIsOpen } from './ambient.js'
import { VOICES, DEFAULT_VOICE, WISHES, stepsFor, takeNext, modeFrom, pickFiller, pickWelcome, pickBoarding } from './announcerScript.js'
import { specialDayWishes } from './hyperLinkEngine.js'

export const ANNOUNCEMENTS_KEY = 'hyperloop_announcements'      // 'off' | 'finalCalls' | 'all' (nothing stored: 'all')
export const ANNOUNCER_VOICE_KEY = 'hyperloop_announcer_voice'  // one of VOICES' ids
const GREETED_KEY = 'hyperloop_announced_greeting'               // the day the special-day greeting was last queued
const LAST_WELCOME_KEY = 'hyperloop_last_welcome'                // which of the welcomes was given last time

// ---- The numbers to tweak ----
const COLLECT_MS = 20 * 1000          // wait this long before speaking, so things that come together are said together...
const URGENT_COLLECT_MS = 3 * 1000    //   ...but only this long for a final call or a delay, which are said as they happen
const MIN_GAP_MS = 3 * 60 * 1000      // at least this long between announcements (a final call or delay doesn't wait for it)
const URGENT_GAP_MS = 4 * 1000        //   only this long after the last one ends
const RETRY_MS = 10 * 1000            // not able to speak yet (sound off, press conference on...): look again after this
const CROWD_IN = 1.6                  // seconds of crowd fading in before the chime
const CHIME_SKIP = 0.3                // the chime file starts with this much silence
const CHIME_LENGTH = 3.45             //   and this much of it is played (its last moments fade out)
const AFTER_CHIME = 0.5               // the pause between the chime and the voice
const TAIL = 1.5                      // the echo dying away after the last word...
const CROWD_OUT = 2.8                 //   ...then the crowd fades out over this long
const CROWD_LEVEL = 0.84              // the crowd's loudness
const CROWD_WAIT_MS = 4000            // waiting this long at most for the crowd's file to start playing (then none)
const SETTLE_MS = 2 * 60 * 1000       // nothing in the first two minutes in the game, or after collecting the daily bonus
const FILLER_QUIET_MS = 4 * 60 * 1000  // a filler announcement only after this long with nothing said...
const FILLER_EVERY_MS = 6 * 60 * 1000  //   ...and this long since the last filler (or stepping in)...
const FILLER_CHANCE = 0.35            //   ...and then this likely each minute (so roughly every 7-9 minutes). Final calls
                                      //   no longer hold them back for long: they only need the 4 quiet minutes
const FADE_OTHERS_MS = 1200           // everything else playing fades away over this long as an announcement starts
const VOICE_LEVEL = 0.69              // the voice's loudness through the PA (under the Station Announcements slider)
const CHIME_LEVEL = 0.32              //   and the chime's
const DRY = 0.64                      // the voice straight from the PA speaker...
const WET = 0.0105                     //   ...and its echo round the hall
const CLIP_VERSION = 1                // bump when the recordings change, so browsers fetch the new ones

// ---- Settings ----
export function announcementMode() {
    try {
        return modeFrom(localStorage.getItem(ANNOUNCEMENTS_KEY))
    } catch { return modeFrom(null) }
}
export function setAnnouncementMode(mode) {
    const next = mode === 'finalCalls' || mode === 'all' ? mode : 'off'
    try { localStorage.setItem(ANNOUNCEMENTS_KEY, next) } catch { /* storage full: not remembered */ }
    if (next === 'off') {
        queue = []
        if (current && !previewing) current.stop()   // switched off mid-sentence: it stops there
    } else queue = queue.filter(item => wanted(item.kind))
}
export function announcerVoice() {
    try {
        const v = localStorage.getItem(ANNOUNCER_VOICE_KEY)
        return VOICES.some(voice => voice.id === v) ? v : DEFAULT_VOICE
    } catch { return DEFAULT_VOICE }
}
export function setAnnouncerVoice(id) {
    if (!VOICES.some(voice => voice.id === id)) return
    try { localStorage.setItem(ANNOUNCER_VOICE_KEY, id) } catch { /* storage full: not remembered */ }
}

const wanted = (kind) => {
    const mode = announcementMode()
    return mode === 'all' || (mode === 'finalCalls' && kind === 'finalCall')
}

// ---- Sound ----
let ctx = null
function audioContext() {
    if (!ctx) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
        if (!AC) return null
        try { ctx = new AC() } catch { return null }
    }
    return ctx
}
// A browser only lets sound start after a click or a key press, so the sound system is made and woken by the next one
// (Safari only lets it start inside one), unless announcements are off
if (typeof document !== 'undefined') {
    const wake = () => {
        if (!ctx && announcementMode() === 'off') return
        const ac = audioContext()
        if (ac && ac.state === 'suspended') ac.resume().catch(() => {})
    }
    ;['pointerdown', 'keydown', 'touchstart'].forEach(type => document.addEventListener(type, wake, true))
}
async function awake(ac) {
    if (ac.state === 'running') return true
    try { await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]) } catch { /* still asleep */ }
    return ac.state === 'running'
}

// Clips are fetched as they're needed and kept for a while: a final call reuses most of the last one's
const clips = new Map()   // url -> Promise<AudioBuffer | null>
const CLIPS_KEPT = 300
function load(ac, url) {
    if (!clips.has(url)) {
        if (clips.size >= CLIPS_KEPT) clips.delete(clips.keys().next().value)
        const got = fetch(url)
            .then(r => (r.ok ? r.arrayBuffer() : null))
            .then(data => (data ? new Promise(resolve => {
                try {
                    const p = ac.decodeAudioData(data, resolve, () => resolve(null))
                    if (p && p.catch) p.catch(() => resolve(null))
                } catch { resolve(null) }
            }) : null))
            .catch(() => null)
        // One that failed (offline for a moment) is tried again next time
        got.then(buffer => { if (!buffer) clips.delete(url) })
        clips.set(url, got)
    }
    return clips.get(url)
}
const base = () => (import.meta.env?.BASE_URL || '/')
const clipUrl = (voice, id) => `${base()}announcer/${voice}/${id}.mp3?v=${CLIP_VERSION}`

// The hall's echo: a long (4.5 second) decay with a few early reflections off the walls, darker as it fades, slightly
// different left and right so it feels wide. Made once, the same every time.
let hallEcho = null
function hall(ac) {
    if (hallEcho && hallEcho.sampleRate === ac.sampleRate) return hallEcho
    const sr = ac.sampleRate, rt60 = 4.5, length = Math.floor(sr * rt60 * 1.2), preDelay = Math.floor(sr * 0.07)
    const buffer = ac.createBuffer(2, length, sr)
    let seed = 7
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
    const noise = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()) }
    // A gentle low-pass (2 kHz) for the darker part of the tail
    const w = 2 * Math.PI * 2000 / sr, cw = Math.cos(w), alpha = Math.sin(w) / (2 * Math.SQRT1_2), a0 = 1 + alpha
    const b0 = (1 - cw) / 2 / a0, b1 = (1 - cw) / a0, b2 = b0, a1 = -2 * cw / a0, a2 = (1 - alpha) / a0
    let peak = 0
    for (let ch = 0; ch < 2; ch++) {
        const d = buffer.getChannelData(ch)
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0
        for (let i = 0; i < length; i++) {
            const t = i / sr
            const x = noise() * Math.exp(-6.91 * t / rt60)
            const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1; x1 = x; y2 = y1; y1 = y
            const dark = Math.min(1, t / (rt60 * 0.6))
            d[i] = i < preDelay ? 0 : (x * (1 - dark) * 0.5 + y * (0.5 + dark * 0.5)) * 0.35
        }
        for (const [ms, g] of [[38, 0.4], [71, 0.32], [109, 0.26], [153, 0.2], [207, 0.16]]) {
            const i = Math.floor(sr * (ms + ch * 3.1) / 1000)
            if (i < length) d[i] += g * (rand() > 0.5 ? 1 : -1)
        }
        for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(d[i]))
    }
    for (let ch = 0; ch < 2; ch++) { const d = buffer.getChannelData(ch); for (let i = 0; i < length; i++) d[i] /= peak }
    hallEcho = buffer
    return buffer
}

// The PA and the hall, as one chain: what goes in comes out of the speakers as the announcer would sound.
// Exported for tests and the level check (tools/announcer).
export function buildHall(ac, output) {
    const input = ac.createGain()
    const low = ac.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 200
    const high = ac.createBiquadFilter(); high.type = 'lowpass'; high.frequency.value = 7000
    const squeeze = ac.createDynamicsCompressor()
    squeeze.threshold.value = -20; squeeze.ratio.value = 3; squeeze.attack.value = 0.005; squeeze.release.value = 0.12; squeeze.knee.value = 4
    const dry = ac.createGain(); dry.gain.value = DRY
    const echo = ac.createConvolver(); echo.normalize = false; echo.buffer = hall(ac)
    const wet = ac.createGain(); wet.gain.value = WET
    input.connect(low); low.connect(high); high.connect(squeeze)
    squeeze.connect(dry); dry.connect(output)
    squeeze.connect(echo); echo.connect(wet); wet.connect(output)
    return input
}

// Where the voice in a clip starts and stops: { lead, trail } in seconds of near-silence at each end. Worked out once per clip.
const SILENT = 0.004                // quieter than this (about -48 dB) counts as silence
const edgeCache = new WeakMap()
export function soundEdges(buffer) {
    if (edgeCache.has(buffer)) return edgeCache.get(buffer)
    const d = buffer.getChannelData(0)
    let first = 0, last = d.length - 1
    while (first < d.length && Math.abs(d[first]) <= SILENT) first++
    while (last > first && Math.abs(d[last]) <= SILENT) last--
    const edges = first >= d.length
        ? { lead: 0, trail: 0 }
        : { lead: first / buffer.sampleRate, trail: (d.length - 1 - last) / buffer.sampleRate }
    edgeCache.set(buffer, edges)
    return edges
}

// The clips were cut out of whole sentences, and many are cut with the voice still sounding at the very first or last
// sample, and with anything from no silence to 60ms of it at each end. Played back to back, those joins clicked or
// lurched ("Gate | twenty-four", "thirteen | hundred"), more on some numbers than others. So each clip fades in and out
// over a few milliseconds, and they're spaced by where the voice actually starts and stops: always JOIN_GAP between
// words, plus any pause the script asks for.
const JOIN_GAP = 0.03
const FADE_IN = 0.006
const FADE_OUT = 0.012

// Lays an announcement out in time on `ac`, starting at `t0`: chime, pause, then each clip with its pause after it.
// Returns when the voice finishes. (Also used by the level check, with an OfflineAudioContext.)
export function layOut(ac, into, chime, steps, buffers, t0) {
    const chimeGain = ac.createGain()
    chimeGain.gain.setValueAtTime(CHIME_LEVEL, t0)
    chimeGain.gain.setValueAtTime(CHIME_LEVEL, t0 + CHIME_LENGTH - 0.4)
    chimeGain.gain.linearRampToValueAtTime(0, t0 + CHIME_LENGTH)
    chimeGain.connect(into)
    const sources = []
    if (chime) {
        const s = ac.createBufferSource(); s.buffer = chime; s.connect(chimeGain)
        s.start(t0, CHIME_SKIP, CHIME_LENGTH); sources.push(s)
    }
    // `voiceEnd`: when the last clip's voice stopped; the next clip's voice starts JOIN_GAP (plus its pause) after it
    let voiceEnd = t0 + CHIME_LENGTH + AFTER_CHIME - JOIN_GAP, pause = 0, end = voiceEnd
    steps.forEach((step, i) => {
        const buffer = buffers[i], { lead, trail } = soundEdges(buffer)
        const start = Math.max(t0, voiceEnd + JOIN_GAP + pause - lead), stop = start + buffer.duration
        const fade = ac.createGain()
        fade.gain.setValueAtTime(0, start)
        fade.gain.linearRampToValueAtTime(1, start + Math.min(FADE_IN, buffer.duration / 4))
        fade.gain.setValueAtTime(1, Math.max(start + FADE_IN, stop - FADE_OUT))
        fade.gain.linearRampToValueAtTime(0, stop)
        fade.connect(into)
        const s = ac.createBufferSource(); s.buffer = buffer; s.connect(fade)
        s.start(start); sources.push(s)
        voiceEnd = stop - trail
        end = Math.max(end, stop)
        pause = step.after || 0
    })
    return { sources, end }
}

let current = null   // the announcement playing: { stop }
let previewing = false   // ...and it's Settings' Preview

// Plays one announcement; resolves 'played', 'failed' (a clip missing: nothing is said) or 'waiting' (can't play now)
async function play(announcement, voice, { level = soundLevel('announcements'), isPreview = false } = {}) {
    const ac = audioContext()
    if (!ac || level <= 0 || current) return 'waiting'
    if (!(await awake(ac))) return 'waiting'
    const steps = stepsFor(announcement)
    if (!steps) return 'failed'
    const [chime, ...buffers] = await Promise.all([load(ac, chimeSrc), ...steps.map(step => load(ac, clipUrl(voice, step.clip)))])
    if (buffers.some(b => !b)) return 'failed'
    if (current) return 'waiting'
    current = { stop: () => {} }   // taken (a Preview pressed now waits), until it's properly under way below

    const out = ac.createGain(); out.gain.value = VOICE_LEVEL * level; out.connect(ac.destination)
    const into = buildHall(ac, out)
    // Everything else fades away: other sounds stop for good, the music pauses until the announcement is over
    fadeOutAllSounds(FADE_OTHERS_MS)
    setAmbientAnnouncing(true)

    // The crowd: a stretch of it from a random point. It's started first, silent, and everything is timed from the moment
    // it's actually playing: the first time, its file has to load, and timed from before that it would come in late, at
    // full volume, with no fade (as the welcome, the first announcement, did)
    let crowd = null
    const crowdLevel = CROWD_LEVEL * level
    if (crowdLevel > 0) {
        // long enough to cover the whole announcement: the file is 34 seconds
        const length = CROWD_IN + CHIME_LENGTH + AFTER_CHIME + buffers.reduce((sum, b) => sum + b.duration, 0)
            + steps.reduce((sum, step) => sum + (step.after || 0) + JOIN_GAP, 0) + TAIL + CROWD_OUT
        const el = new Audio(`${crowdSrc}#t=${(Math.random() * Math.max(0, 33 - length)).toFixed(1)}`)
        const fade = ac.createGain()
        fade.gain.value = 0
        const low = ac.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 120
        try {
            ac.createMediaElementSource(el).connect(low); low.connect(fade); fade.connect(ac.destination)
            const playing = await Promise.race([
                new Promise(resolve => { el.addEventListener('playing', () => resolve(true), { once: true }) }),
                new Promise(resolve => setTimeout(() => resolve(false), CROWD_WAIT_MS)),
                el.play().then(() => new Promise(() => {}), () => false),
            ])
            if (playing) crowd = { el, fade }
            else { el.pause(); try { fade.disconnect() } catch { /* already gone */ } }
        } catch { /* no crowd, then */ }
    }

    const t0 = ac.currentTime + 0.05
    const { sources, end } = layOut(ac, into, chime, steps, buffers, t0 + CROWD_IN)
    const finish = end + TAIL + CROWD_OUT
    if (crowd) {
        const g = crowd.fade.gain
        g.setValueAtTime(0, t0)
        g.linearRampToValueAtTime(crowdLevel, t0 + CROWD_IN)
        g.setValueAtTime(crowdLevel, end + TAIL)
        g.linearRampToValueAtTime(0, finish)
    }

    return new Promise(resolve => {
        let done = false
        const timer = setTimeout(() => stop(true), Math.max(0, (finish - ac.currentTime) * 1000) + 100)
        // Sound switched off or muted part-way through, or the Shop or the press conference opened: it stops then, not at
        // the end of the sentence (Settings' Preview carries on: it's only ever heard in Settings)
        const watch = setInterval(() => {
            if (soundLevel('announcements') <= 0 || (!isPreview && (shopIsOpen() || quizMusicOn()))) stop(false)
        }, 250)
        function stop(finished) {
            if (done) return
            done = true
            clearTimeout(timer)
            clearInterval(watch)
            const now = ac.currentTime
            if (!finished) {
                // Cut short (a Preview pressed again, or the setting switched off): a quick fade rather than a click
                out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(out.gain.value, now); out.gain.linearRampToValueAtTime(0, now + 0.15)
                if (crowd) { crowd.fade.gain.cancelScheduledValues(now); crowd.fade.gain.setValueAtTime(crowd.fade.gain.value, now); crowd.fade.gain.linearRampToValueAtTime(0, now + 0.3) }
            }
            setTimeout(() => {
                sources.forEach(s => { try { s.stop() } catch { /* not started */ } })
                try { out.disconnect() } catch { /* already gone */ }
                // The crowd's player is let go of too, or each announcement would keep one alive
                if (crowd) {
                    crowd.el.pause()
                    try { crowd.fade.disconnect() } catch { /* already gone */ }
                    crowd.el.removeAttribute('src'); crowd.el.load()
                }
            }, finished ? 0 : 350)
            setAmbientAnnouncing(false)
            current = null
            resolve('played')
        }
        current = { stop: () => stop(false) }
    })
}

// ---- The queue ----
let queue = []
let timer = null
let lastEndedAt = -Infinity
let started = false
let timerAt = Infinity

// Final calls and delays are said as they happen: only a short pause after whatever was said last. Anything else waits
// a few minutes after the last announcement, so the terminal isn't talking all the time.
const urgent = (item) => item.kind === 'finalCall' || item.kind === 'delay'
const nextChance = (items) => items.some(urgent)
    ? Math.max(Date.now() + URGENT_COLLECT_MS, lastEndedAt + URGENT_GAP_MS)
    : Math.max(Date.now() + COLLECT_MS, lastEndedAt + MIN_GAP_MS)

// Looks at the queue at `ms` (or sooner, if it's already due to look sooner)
function wakeAt(ms) {
    if (timer && timerAt <= ms) return
    if (timer) clearTimeout(timer)
    timerAt = ms
    timer = setTimeout(() => { timer = null; timerAt = Infinity; speakNext() }, Math.max(0, ms - Date.now()))
}

async function speakNext() {
    if (announcementMode() === 'off') { queue = []; return }
    if (current) { wakeAt(Date.now() + RETRY_MS); return }
    const { next, rest } = takeNext(queue.filter(item => wanted(item.kind)), Date.now())
    queue = rest
    if (!next) return
    // The general ones (fillers, greetings) wait while the game is out of sight (another tab, or minimised), so a terminal
    // left open in the background doesn't keep talking; one that waits past its moment is dropped as usual
    const backgroundOnly = (next.kind === 'filler' || next.kind === 'greeting') && inBackground()
    const result = settled() && !backgroundOnly ? await play(next, announcerVoice()) : 'waiting'
    if (result === 'waiting') {
        // Back in the queue, ahead of anything newer (the final calls are gathered up again by takeNext)
        queue = [...(next.kind === 'finalCalls' ? next.calls : [next]), ...queue]
        wakeAt(Date.now() + RETRY_MS)
        return
    }
    if (result === 'played') lastEndedAt = Date.now()
    if (queue.length) wakeAt(nextChance(queue))
}

// Something to announce (App.jsx): { kind: 'finalCall', city, time, gate, until }, { kind: 'boarding', city, time, gate,
// until }, { kind: 'delay', city,
// originalTime, time, minutes, until } (departures only), { kind: 'welcome', city, until }, { kind: 'greeting', wish,
// until } or { kind: 'filler', id, until }. `until` is when it stops being worth saying. Ignored unless the setting asks for that kind.
let lastBoarding = null   // which wording the last boarding call had, so the next has another
export function announce(item) {
    if (!item || !wanted(item.kind)) return
    if (item.kind === 'boarding' && !Number.isInteger(item.variant)) {
        lastBoarding = pickBoarding(lastBoarding)
        item = { ...item, variant: lastBoarding }
    }
    queue.push(item)
    wakeAt(nextChance([item]))
}

// The special-day greeting, once a day (in "All announcements" only): looked for when the player comes in and then
// every minute, so it also comes on a day that starts with the game open
export function checkGreeting(now = new Date()) {
    if (announcementMode() !== 'all') return
    const day = now.toDateString()
    try { if (localStorage.getItem(GREETED_KEY) === day) return } catch { return }
    const wish = specialDayWishes(now).find(w => WISHES.includes(w))
    if (!wish) return
    try { localStorage.setItem(GREETED_KEY, day) } catch { return }
    const midnight = new Date(now); midnight.setHours(24, 0, 0, 0)
    announce({ kind: 'greeting', wish, until: midnight.getTime() })
}

// ---- When it may speak ----
// Time in the game since the player last stepped in, not counting the press conference (counted every second, by the
// clock, so a background tab's slowed timers don't stretch it)
let settledMs = 0
let lastCount = 0
let bonusWaiting = false
let bonusCollectedAt = -Infinity
function countSettling() {
    const now = Date.now()
    if (lastCount && hasEntered() && !quizMusicOn()) settledMs += now - lastCount
    lastCount = now
}
function settled() {
    countSettling()
    return settledMs >= SETTLE_MS && !bonusWaiting && Date.now() - bonusCollectedAt >= SETTLE_MS && !quizMusicOn() && !shopIsOpen()
}
// The daily bonus popup is up (true), or has been collected (false): nothing while it's up, or for two minutes after
export function setDailyBonusWaiting(on) {
    if (on === bonusWaiting) return
    bonusWaiting = !!on
    if (!on) bonusCollectedAt = Date.now()
}

// Filler announcements ("Passengers are advised to report any unattended luggage..."), in "All announcements" only:
// looked for each minute once the terminal has been quiet a while - nothing said, nothing waiting - and then only by
// chance, so they don't come like clockwork. One about a facility needs it built (`built`). None is repeated until most
// of what can be said has been heard.
let fillersHeard = []
// The game's tab is hidden, or its window minimised (not just unfocused: a game left in view on a second screen while
// the player works in another window still talks)
const inBackground = () => typeof document !== 'undefined' && document.hidden
let quietSince = Date.now()
let lastFillerAt = 0
function maybeFiller(built) {
    if (announcementMode() !== 'all' || current || queue.length || !hasEntered() || inBackground()) return
    const now = Date.now()
    if (now - Math.max(quietSince, lastEndedAt) < FILLER_QUIET_MS || now - Math.max(quietSince, lastFillerAt) < FILLER_EVERY_MS) return
    if (Math.random() >= FILLER_CHANCE) return
    const { id, heard } = pickFiller(built, fillersHeard)
    if (!id) return
    fillersHeard = heard
    lastFillerAt = now
    announce({ kind: 'filler', id, until: now + 2 * 60 * 1000 })
}

// Called once, as the game mounts (App.jsx). `homeCity` gives the home city's name for the welcome, said each time the
// player steps in (from the Loading or Construction screen), in "All announcements"; `built(name)` says whether the
// terminal has an upgrade or development of that name (for the fillers)
export function startAnnouncer(homeCity = () => null, built = () => false) {
    if (started) return
    started = true
    checkGreeting()
    setInterval(() => checkGreeting(), 60 * 1000)
    setInterval(countSettling, 1000)
    setInterval(() => maybeFiller(built), 60 * 1000)
    onEnter(() => {
        settledMs = 0
        lastCount = Date.now()
        quietSince = Date.now()
        const city = homeCity()
        if (city && announcementMode() === 'all') {
            let last = null
            try { last = Number(localStorage.getItem(LAST_WELCOME_KEY)) } catch { /* not remembered */ }
            const variant = pickWelcome(Number.isInteger(last) ? last : null)
            try { localStorage.setItem(LAST_WELCOME_KEY, String(variant)) } catch { /* not remembered */ }
            announce({ kind: 'welcome', city, variant, until: Date.now() + 10 * 60 * 1000 })
        }
    })
}

// Settings' Preview: a final call in `voice`, straight away, whatever the setting (so it can be heard before switching
// on). Pressing it again while it plays stops it. Resolves 'played', 'stopped', 'failed', 'muted' or 'busy' (a real
// announcement is on).
export async function previewAnnouncement(voice, call) {
    if (previewing && current) { current.stop(); return 'stopped' }
    if (current) return 'busy'
    const level = soundLevel('announcements')
    if (level <= 0) return 'muted'
    // Woken inside the click, or the browser keeps it asleep
    const ac = audioContext()
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {})
    previewing = true
    try {
        const result = await play({ kind: 'finalCalls', calls: [call] }, voice, { level, isPreview: true })
        return result === 'waiting' ? 'muted' : result
    } finally { previewing = false }
}
// Stops the Preview, if one is playing (leaving Settings)
export function stopPreview() {
    if (previewing && current) current.stop()
}
