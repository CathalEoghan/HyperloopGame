// The ambient soundtrack: three tracks played in turn (1 → 2 → 3 → 1, starting from a random one each session) with a
// quiet gap before each, including a gap before the first one after the player enters the game. It sits under the
// game's own sounds:
//   - a quick notification (a Hyper-Link post, an email, a request done or failed, an achievement...) DUCKS it: the
//     music dips for a moment so the sound cuts through, then eases back (duckAmbient, called from sound.js)
//   - a big popup that waits for a click (a rank-up, a milestone, an unlock, an event...) HOLDS it: the music fades
//     right out while the popup is open and fades back in a moment after it closes (setAmbientHeld, from App.jsx)
// Its own volume slider and mute are the "Ambient Music" sound category in Settings (under Master, like the rest).
// The countdown only runs while the tab is visible, and the music pauses in a hidden tab. Muting it (or turning the
// sound off) stops it, and turning it back on starts the countdown again rather than playing straight away.
import music1 from '../assets/ambient-music/music1.mp3'
import music2 from '../assets/ambient-music/music2.mp3'
import music3 from '../assets/ambient-music/music3.mp3'

// ---- The numbers to tweak ----
const FIRST_GAP_MS = 5 * 60 * 1000                 // silence after entering the game, before the first track
const GAP_MIN_MS = 4 * 60 * 1000                   // silence between tracks: a random length in this range,
const GAP_MAX_MS = 6 * 60 * 1000                   //   so it doesn't feel mechanical over a long session
const MUSIC_LEVEL = 0.45                           // the music's own loudness under the game's sounds (before sliders)
const FADE_IN_MS = 15 * 1000                       // a track starting
const DUCK_LEVEL = 0.3                             // a notification: dip to this share of the volume...
const DUCK_HOLD_MS = 1800                          //   ...for this long, then ease back
const HELD_RELEASE_DELAY_MS = 1000                 // after a big popup closes, wait this long...
const RELEASE_FADE_MS = 3000                       //   ...then fade back in over this long
const HOLD_FADE_MS = 700                           // a big popup opening: fade out over this long
const DUCK_FADE_MS = 250                           // how fast a duck dips
const DUCK_RECOVER_MS = 900                        //   and how fast it comes back

const TRACKS = [music1, music2, music3]
const TICK_MS = 100

let started = false
let volumeOf = () => 0                             // sound.js hands over its "how loud may Ambient Music be" check
let audio = null
let trackIndex = Math.floor(Math.random() * TRACKS.length)
let gapLeft = FIRST_GAP_MS
let rampStart = 0                                  // when the current track started fading in
let duckUntil = 0
let held = false
let heldReleasedAt = 0
let level = 1                                      // smoothed duck/hold multiplier, 0..1
let lastTick = 0

const randomGap = () => GAP_MIN_MS + Math.random() * (GAP_MAX_MS - GAP_MIN_MS)

function stopTrack(resetGap) {
    if (audio) { audio.pause(); audio.src = ''; audio = null }
    if (resetGap) gapLeft = resetGap
}

function startTrack() {
    audio = new Audio(TRACKS[trackIndex])
    audio.volume = 0
    audio.addEventListener('ended', () => {
        stopTrack(randomGap())
        trackIndex = (trackIndex + 1) % TRACKS.length
    })
    audio.play().catch(() => { stopTrack(randomGap()) })
    rampStart = performance.now()
}

// Where the duck/hold multiplier is heading right now, and how fast it moves there (ms for a full 0 → 1 swing)
function levelTarget(now) {
    if (held) return [0, HOLD_FADE_MS]
    if (heldReleasedAt && now - heldReleasedAt < HELD_RELEASE_DELAY_MS) return [0, HOLD_FADE_MS]
    if (now < duckUntil) return [DUCK_LEVEL, DUCK_FADE_MS]
    return [1, heldReleasedAt ? RELEASE_FADE_MS : DUCK_RECOVER_MS]
}

function tick() {
    const now = performance.now()
    const dt = lastTick ? now - lastTick : TICK_MS
    lastTick = now
    const allowed = volumeOf()
    const visible = typeof document === 'undefined' || document.visibilityState === 'visible'

    // Off or muted: stop, and start the countdown over for when it's turned back on
    if (allowed <= 0) {
        if (audio) stopTrack(randomGap())
        else if (gapLeft < GAP_MIN_MS) gapLeft = randomGap()
        return
    }
    // A hidden tab: nothing counts down, and a playing track waits where it is
    if (!visible) {
        if (audio && !audio.paused) audio.pause()
        return
    }
    // A paused track carries on from where it stopped, once the tab is back and no big popup is holding it
    const waiting = held || (heldReleasedAt && now - heldReleasedAt < HELD_RELEASE_DELAY_MS)
    if (audio && audio.paused && audio.src && !waiting) audio.play().catch(() => {})

    if (!audio) {
        // Waiting out the gap. A big popup open doesn't use it up: the next track waits until the popup has gone.
        if (!held) gapLeft -= dt
        if (gapLeft <= 0) startTrack()
        return
    }

    const [target, fadeMs] = levelTarget(now)
    const step = dt / fadeMs
    level = level < target ? Math.min(target, level + step) : Math.max(target, level - step)
    if (level >= 1 && heldReleasedAt) heldReleasedAt = 0
    // Faded right out for a big popup: pause, so the track picks up where it left off rather than running on silently
    if (waiting && level <= 0) { if (!audio.paused) audio.pause(); return }
    const ramp = Math.min(1, (now - rampStart) / FADE_IN_MS)
    audio.volume = Math.max(0, Math.min(1, allowed * MUSIC_LEVEL * ramp * level))
}

// Called once the player is in the game (sound.js, when it's told the player has entered). `getVolume` is sound.js's
// own Master × Ambient Music check, so a slider moved in Settings is picked up on the next tick.
export function startAmbient(getVolume) {
    volumeOf = getVolume
    if (started) return
    started = true
    setInterval(tick, TICK_MS)
}

// A quick notification sound just played: dip the music for a moment
export function duckAmbient() {
    duckUntil = performance.now() + DUCK_HOLD_MS
}

// A big popup is open (true) or has closed (false): fade the music right out while it's up
export function setAmbientHeld(isHeld) {
    if (isHeld === held) return
    held = isHeld
    if (!isHeld) heldReleasedAt = performance.now()
}
