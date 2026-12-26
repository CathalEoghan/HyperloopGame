// The ambient soundtrack: four tracks played in turn (1 → 2 → 3 → 4 → 1, starting from a random one each session) with a
// quiet gap before each, including a gap before the first one after the player enters the game. It sits under the
// game's own sounds:
//   - a quick notification (a Hyper-Link post, an email, a request done or failed, an achievement...) DUCKS it: the
//     music dips for a moment so the sound cuts through, then eases back (duckAmbient, called from sound.js)
//   - a big popup that waits for a click (a rank-up, a milestone, an unlock, an event...) LOWERS it: the music eases
//     down while the popup is open (it never stops: a sudden stop is jarring) and back up after it closes
//     (setAmbientHeld, from App.jsx)
// Its own volume slider and mute are the "Ambient Music" sound category in Settings (under Master, like the rest).
//
// During the daily press conference (setQuizMusic) the soundtrack fades out and pauses where it is, and the quiz's own
// track loops instead (its slider is "Press Conference Music"). Afterwards the quiz track fades away and the soundtrack
// carries on from where it paused; a gap between tracks doesn't count down while the quiz is on.
// A Shop preview (fadeOutAmbient, from sound.js) fades the track out (over a second) and stops it, like the Opening audio: the preview is
// heard on its own. The soundtrack then waits a fresh gap and comes back with the next track. While the Shop is open
// (setAmbientShopOpen) no track plays at all.
// It carries on in a background tab, like the game's other sounds. Muting it (or turning the sound off) stops it, and
// turning it back on starts the countdown again rather than playing straight away.
// Each track starts at its full volume: the files fade themselves in and out (over their first and last 5-12 seconds).
// The game used to add a 15-second fade of its own on top, stepped by the timer below - but in a background tab Chrome
// runs that timer only once a minute while the page is silent, so a track sat at volume 0 for up to a minute and then
// jumped straight to full, well past the file's own fade (the music "just juts on"). With no fade to step, there's
// nothing for a slowed timer to get wrong.
import music1 from '../assets/ambient-music/music1.mp3'
import music2 from '../assets/ambient-music/music2.mp3'
import music3 from '../assets/ambient-music/music3.mp3'
import music4 from '../assets/ambient-music/music4.mp3'
import quizMusic from '../assets/ambient-music/quizMusic.mp3'

// ---- The numbers to tweak ----
const FIRST_GAP_MS = 5 * 60 * 1000                 // silence after entering the game, before the first track
const GAP_MIN_MS = 4 * 60 * 1000                   // silence between tracks: a random length in this range,
const GAP_MAX_MS = 6 * 60 * 1000                   //   so it doesn't feel mechanical over a long session
const MUSIC_LEVEL = 0.45                           // the music's own loudness under the game's sounds (before sliders)
const DUCK_LEVEL = 0.3                             // a notification: dip to this share of the volume...
const DUCK_HOLD_MS = 1800                          //   ...for this long, then ease back
const HELD_LEVEL = 0.4                             // a big popup open: lower to this share of the volume...
const HOLD_FADE_MS = 1200                          //   ...easing down over this long
const RELEASE_FADE_MS = 2500                       // and once it closes, easing back up over this long
const DUCK_FADE_MS = 250                           // how fast a duck dips
const DUCK_RECOVER_MS = 900                        //   and how fast it comes back
const ANNOUNCE_FADE_MS = 1200                      // a station announcement: the track fades away over this long and pauses
                                                   //   (it fades back in afterwards, over RELEASE_FADE_MS)
const QUIZ_LEVEL = 0.55                            // the quiz music's own loudness (before its slider)
const QUIZ_FADE_IN_MS = 1200                       // the quiz music easing in,
const QUIZ_FADE_OUT_MS = 1500                      //   and out once the quiz is over
const SHOP_FADE_MS = 2000                          // opening the Shop: a playing track fades away over this long and stops
const PREVIEW_FADE_MS = 1000                       // a Shop preview: quicker, as the preview is already starting
                                                   //   (both on a curve, so the music eases away rather than dropping out)
const QUIZ_HUSH_MS = 1000                          // the soundtrack fading away as the quiz starts (the quiz music waits for
                                                   //   it; at 0.3 seconds it sounded cut off)

const TRACKS = [music1, music2, music3, music4]
const TICK_MS = 100

let started = false
let volumeOf = () => 0                             // sound.js hands over its "how loud may Ambient Music be" check
let quizVolumeOf = () => 0                         //   and the same for the quiz music
let quizOn = false
let quizAudio = null
let quizLevel = 0                                  // the quiz music's fade, 0..1
let audio = null
let trackIndex = Math.floor(Math.random() * TRACKS.length)
let gapLeft = FIRST_GAP_MS
let duckUntil = 0
let held = false
let heldReleasedAt = 0
let level = 1                                      // smoothed duck/hold multiplier, 0..1
let lastTick = 0
let fadeOutMs = 0                                  // > 0 while the Shop or a preview is fading the track out (over this long)
let fadeGain = 1                                   // that fade, 1 → 0 (squared for the volume, which sounds even to the ear)
let announcing = false                             // a station announcement is playing (setAmbientAnnouncing)
let pausedHidden = false                          // paused while the tab is hidden (Sounds in Background off)
let shopOpen = false                               // the Shop is open: no music at all (setAmbientShopOpen)
const AFTER_SHOP_MS = 30 * 1000                    // at least this long after the Shop closes before a track can start

const randomGap = () => GAP_MIN_MS + Math.random() * (GAP_MAX_MS - GAP_MIN_MS)

function stopTrack(resetGap) {
    if (audio) { audio.pause(); audio.src = ''; audio = null }
    // A fade for the Shop or a preview ends with the track it was fading: left set (the sound muted part-way through it),
    // it carried over to the next track minutes later, which then faded straight out and was skipped
    fadeOutMs = 0
    fadeGain = 1
    pausedHidden = false
    if (resetGap) gapLeft = resetGap
}

// The music's volume for the sliders' allowance and the current duck/hold level
const musicVolume = (allowed) => Math.max(0, Math.min(1, allowed * MUSIC_LEVEL * level * fadeGain * fadeGain))

function startTrack(allowed) {
    // A track starting under an open popup (or a notification) starts at that lower level, not full then dipping
    level = levelTarget(performance.now())[0]
    fadeGain = 1
    audio = new Audio(TRACKS[trackIndex])
    audio.volume = musicVolume(allowed)
    audio.addEventListener('ended', () => {
        stopTrack(randomGap())
        trackIndex = (trackIndex + 1) % TRACKS.length
    })
    audio.play().catch(() => { stopTrack(randomGap()) })
}

// Where the duck/hold multiplier is heading right now, and how fast it moves there (ms for a full 0 → 1 swing)
function levelTarget(now) {
    if (quizOn) return [0, QUIZ_HUSH_MS]
    if (announcing) return [0, ANNOUNCE_FADE_MS]
    // A notification while a big popup is open dips from the popup's lower level, not from full
    if (now < duckUntil) return [Math.min(DUCK_LEVEL, held ? HELD_LEVEL * DUCK_LEVEL : 1), DUCK_FADE_MS]
    if (held) return [HELD_LEVEL, HOLD_FADE_MS]
    return [1, heldReleasedAt ? RELEASE_FADE_MS : DUCK_RECOVER_MS]
}

// The quiz music: started when the quiz starts, faded in, looped, and faded out and dropped once it's over
function tickQuiz(dt) {
    const allowed = quizVolumeOf()
    // The quiz music starts once the soundtrack has faded away, rather than over the top of it
    const soundtrackFading = audio && !audio.paused && level > 0
    if (quizOn && allowed > 0 && !quizAudio && !soundtrackFading) {
        quizAudio = new Audio(quizMusic)
        quizAudio.loop = true
        quizAudio.volume = 0
        quizLevel = 0
        quizAudio.play().catch(() => { /* not allowed to play yet: tried again next tick */ quizAudio = null })
    }
    if (!quizAudio) return
    quizLevel = quizOn ? Math.min(1, quizLevel + dt / QUIZ_FADE_IN_MS) : Math.max(0, quizLevel - dt / QUIZ_FADE_OUT_MS)
    if (!quizOn && quizLevel <= 0) { quizAudio.pause(); quizAudio.src = ''; quizAudio = null; return }
    quizAudio.volume = Math.max(0, Math.min(1, allowed * QUIZ_LEVEL * quizLevel))
}

function tick() {
    const now = performance.now()
    const dt = lastTick ? now - lastTick : TICK_MS
    lastTick = now
    tickQuiz(dt)
    const allowed = volumeOf()

    // Quiet only because the tab is hidden (Sounds in Background off): the track pauses where it is and fades back in
    // when the tab is back, rather than being dropped and the player waiting out a whole new gap for the next one
    if (allowed <= 0 && audio && typeof document !== 'undefined' && document.hidden) {
        if (!audio.paused) { audio.pause(); level = 0; heldReleasedAt = now; pausedHidden = true }
        return
    }
    if (pausedHidden && audio && allowed > 0) { pausedHidden = false; audio.play().catch(() => {}) }
    // Off or muted: stop, and start the countdown over for when it's turned back on
    if (allowed <= 0) {
        pausedHidden = false
        if (audio) stopTrack(randomGap())
        else if (gapLeft < GAP_MIN_MS) gapLeft = randomGap()
        return
    }
    if (!audio) {
        // Waiting out the gap (in a background tab too: the browser slows this timer there, but dt keeps the count right).
        // Not while the quiz is on: the soundtrack waits for it.
        if (quizOn) return
        gapLeft -= dt
        if (gapLeft <= 0 && !shopOpen && !announcing) startTrack(allowed)
        return
    }

    const [target, fadeMs] = levelTarget(now)
    const step = dt / fadeMs
    level = level < target ? Math.min(target, level + step) : Math.max(target, level - step)
    if (level >= 1 && heldReleasedAt) heldReleasedAt = 0
    // Fading away for the Shop or a preview. It used to ride the duck/hold level, which fades in a straight line over
    // half a second: to the ear that holds, then drops out, so opening the Shop sounded like the music being cut off.
    // Its own gain, squared, eases away evenly instead. Once silent the track stops, and the next comes after a fresh gap.
    if (fadeOutMs) fadeGain = Math.max(0, fadeGain - dt / fadeOutMs)
    if (fadeOutMs && fadeGain <= 0) {
        fadeOutMs = 0
        fadeGain = 1
        stopTrack(randomGap())
        trackIndex = (trackIndex + 1) % TRACKS.length
        return
    }
    audio.volume = musicVolume(allowed)
    // Paused once it has faded away for the quiz or a station announcement, and carried on from there afterwards
    const hushed = quizOn || announcing
    if (hushed && level <= 0 && !audio.paused) audio.pause()
    else if (!hushed && audio.paused) audio.play().catch(() => {})
}

// Called by sound.js whenever it's told whether the player has entered. `getVolume` is sound.js's own Master × Ambient
// Music check, which is 0 until the player is in the game proper, so a slider moved in Settings is picked up on the next tick.
export function startAmbient(getVolume, getQuizVolume = () => 0) {
    volumeOf = getVolume
    quizVolumeOf = getQuizVolume
    if (started) return
    started = true
    setInterval(tick, TICK_MS)
}

// A Shop preview has started: fade the track out and stop it (the countdown to the next one starts again either way, so
// the music doesn't come in while the player is still trying things out). Nothing to do during the press conference,
// which has paused the soundtrack already.
export function fadeOutAmbient(fadeMs = PREVIEW_FADE_MS) {
    if (quizOn) return
    // (already fading for the Shop: a preview hurries it along rather than starting it over)
    if (audio && !audio.paused) fadeOutMs = fadeOutMs ? Math.min(fadeOutMs, fadeMs) : fadeMs
    else if (!audio) gapLeft = Math.max(gapLeft, randomGap())
}

// A quick notification sound just played: dip the music for a moment
export function duckAmbient() {
    duckUntil = performance.now() + DUCK_HOLD_MS
}

// A big popup is open (true) or has closed (false): lower the music while it's up
export function setAmbientHeld(isHeld) {
    if (isHeld === held) return
    held = isHeld
    if (!isHeld) heldReleasedAt = performance.now()
}

// A station announcement has started (true) or finished (false) (utils/announcer.js). The track playing fades away
// completely and pauses while the voice is on, then fades back in from where it was. None starts while it plays.
export function setAmbientAnnouncing(on) {
    if (!!on === announcing) return
    announcing = !!on
    if (!on && audio) heldReleasedAt = performance.now()   // easing back in, like after a big popup
}

// Whether the Shop is open (no station announcements in there)
export const shopIsOpen = () => shopOpen

// The Shop has opened (true) or closed (false). The Shop is where sounds are tried out, so the soundtrack is off the whole time
// it's open: a track playing fades out and stops (like a Preview), and none starts until it closes. It used to only stop
// for each Preview, and come back after its gap with the Shop still open, under every hover, click and purchase sound.
// Once it closes, the countdown carries on, with at least half a minute's quiet first.
export function setAmbientShopOpen(isOpen) {
    if (isOpen === shopOpen) return
    shopOpen = isOpen
    if (isOpen) { if (audio && !audio.paused && !quizOn) fadeOutMs = SHOP_FADE_MS }   // (a gap already counting down carries on)
    else gapLeft = Math.max(gapLeft, AFTER_SHOP_MS)
}

// The daily press conference has started (true) or finished (false): its own music instead of the soundtrack
// Whether the press conference is on (its music playing or about to), for sounds that mustn't play over it
export const quizMusicOn = () => quizOn
export function setQuizMusic(on) {
    quizOn = !!on
    if (on) heldReleasedAt = 0
    else if (audio) heldReleasedAt = performance.now()   // the soundtrack eases back in, like after a big popup
}
