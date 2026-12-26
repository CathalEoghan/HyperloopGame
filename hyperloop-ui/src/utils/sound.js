import { createVoiceManager } from './workVoices.js'
import click_sound_2 from '../assets/sounds/click_sound_2.mp3'
import click_sound_3 from '../assets/sounds/click_sound_3.mp3'
import rankUpSound from '../assets/sounds/rankUpSound.mp3'
import developmentMilestoneSound from '../assets/sounds/developmentMilestone.mp3'
import leavingSound from '../assets/sounds/leavingSound.mp3'
import farewellAcceptSound from '../assets/sounds/farewellAccept.mp3'
import specialChime from '../assets/sounds/specialChime.mp3'
import constructionSound from '../assets/sounds/constructionSound.mp3'
import workClickSound from '../assets/sounds/workClickSound.mp3'
import hoverSound from '../assets/sounds/hoverSound.mp3'
import reputationWorkBonus from '../assets/sounds/reputationBonusWork.mp3'
import bottomNavbarHover from '../assets/sounds/bottomNavbarHover.mp3'
import openingAudio from '../assets/sounds/openingAudio.mp3'
import automatedScheduleSound from '../assets/sounds/automatedSchedule.mp3'
import developmentUnlocked from '../assets/sounds/developmentUnlocked.mp3'
import newGlobalEvent from '../assets/sounds/newGlobalEvent.mp3'
import eventSound from '../assets/sounds/eventSound.mp3'
import delaySound from '../assets/sounds/delay.mp3'
import diceRollSound from '../assets/sounds/diceRoll.mp3'
import tier3CitySound from '../assets/sounds/tier3City.mp3'
import dailyLoginSound from '../assets/sounds/dailyLogin.wav'
import notEnoughFundsSound from '../assets/sounds/notEnoughFunds.wav'
import phoneNotificationSound from '../assets/sounds/phoneNotification.mp3'
import hyperLinkPostUpdateSound from '../assets/sounds/hyperLinkPostUpdate.mp3'
import newEmailSound from '../assets/sounds/newEmail.mp3'
import requestDoneSound from '../assets/sounds/requestDone.mp3'
import requestFailedSound from '../assets/sounds/requestFailed.mp3'
import keyboardSound from '../assets/sounds/keyboard.mp3'
// Single key presses, cut from keyboard.mp3, for typing a name or a post (see playTypingKey)
import typingKey1 from '../assets/sounds/typing1.mp3'
import typingKey2 from '../assets/sounds/typing2.mp3'
import typingKey3 from '../assets/sounds/typing3.mp3'
import typingKey4 from '../assets/sounds/typing4.mp3'
import splitFlapLong from '../assets/sounds/splitFlapLong.wav'
import splitFlapShort from '../assets/sounds/splitFlapShort.wav'
import bigMomentSound from '../assets/sounds/bigMoment.mp3'
import secretDevelopmentSound from '../assets/sounds/secretDevelopment.mp3'
import clockTickingSound from '../assets/sounds/clockTicking.mp3'
import cameraShuttersSound from '../assets/sounds/cameraShutters.mp3'
import goodApplauseSound from '../assets/sounds/goodApplause.mp3'
import journalOpenSound from '../assets/sounds/journalOpen.mp3'
import journalCloseSound from '../assets/sounds/journalClose.mp3'
import journalPageSound from '../assets/sounds/journalChangeSection.mp3'
import { getEquippedItem, COSMETICS_EVENT } from './cosmetics.js'
import { startAmbient, duckAmbient, quizMusicOn, fadeOutAmbient } from './ambient.js'

let audioUnlocked = false

const unlockAudio = () => {
    if (audioUnlocked) return
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ctx.resume().catch(() => {})
    audioUnlocked = true
}

document.addEventListener('touchstart', unlockAudio, { once: true })
document.addEventListener('click', unlockAudio, { once: true })

function canPlay() {
    return localStorage.getItem('soundEnabled') !== 'false' && !mutedInBackground()
}

// Settings > Sound & Alerts > Sounds in Background: with it off, the game goes quiet while its tab is hidden (another tab,
// or the window minimised) and picks up again when it's back. Sounds already playing are turned down to nothing and back
// (refreshPlayingSounds), the ambient music follows on its next tick, and announcements stop (utils/announcer.js asks
// soundLevel). On until switched off.
export const BACKGROUND_SOUND_KEY = 'hyperloop_background_sound'
export function backgroundSoundOn() {
    try { return localStorage.getItem(BACKGROUND_SOUND_KEY) !== 'off' } catch { return true }
}
function mutedInBackground() {
    return typeof document !== 'undefined' && document.hidden && !backgroundSoundOn()
}
export function setBackgroundSound(on) {
    try { if (on) localStorage.removeItem(BACKGROUND_SOUND_KEY); else localStorage.setItem(BACKGROUND_SOUND_KEY, 'off') } catch { /* storage unavailable */ }
    refreshPlayingSounds()
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => refreshPlayingSounds())

// Whether the player has actually entered the game yet - past the Loading screen for a returning player, or
// the Construction screen for a new city. App.jsx is the only thing that calls this (it mirrors its own
// hasEnteredRef). Starts true so sound.js works as expected from anywhere that doesn't go through App.jsx at
// all (Settings preview clips, tests). Without this, mounting the real app behind the Loading screen so the
// globe can build with no stutter (see App.jsx) meant the reveal-popup "unclaimed from last session" queue and
// the real-time departure/farewell detection could already be making noise before the player had clicked anything.
let entered = true
// Whether the player is in the game (past the Loading or Construction screen)
export const hasEntered = () => entered
const enterListeners = []
// Something to do each time the player steps into the game (the station announcer's welcome)
export function onEnter(fn) { enterListeners.push(fn) }
// The ambient soundtrack's own idea of "in": only once the player has clicked through the Loading or Construction screen.
// `entered` alone won't do, as a new game's welcome, naming and city screens count as entered (their clicks make sounds)
let ambientInGame = false
// inGame: whether this puts the player in the game proper (the Loading and Construction screens' Enter), rather than on
// a screen before it (App's first render, picking a city)
export function setEntered(value, inGame = value) {
    const was = entered
    entered = value
    ambientInGame = value && inGame
    if (value && !was) enterListeners.forEach(fn => { try { fn() } catch { /* one listener's trouble isn't the game's */ } })
    // The ambient soundtrack (utils/ambient.js) counts down and plays only while the player is in the game. A new game's
    // countdown used to start on the welcome screen and run on behind the Construction screen, so a track could start
    // there - and Enter then played the Opening audio over it. The same after a retire, whose Construction screen came
    // with the soundtrack still going. Silent counts as off in ambient.js: a playing track stops, and the countdown
    // waits until the player is in again
    const inGameVolume = category => () => (ambientInGame && canPlay() ? categoryMultiplier(category) : 0)
    startAmbient(inGameVolume('ambient'), inGameVolume('quizMusic'))
}

// Every distinct sound in the game belongs to one of these categories, each with its own volume slider and mute
// switch in Settings, on top of the overall Master Sound slider/mute that scales all of them together. Order
// here is the order they're shown in Settings.
// group: the heading each sits under in Settings' Sound Volumes (Master stands alone at the top)
export const SOUND_CATEGORIES = [
    { key: 'master', label: 'Master Sound' },
    { key: 'opening', label: 'Opening Audio', group: 'Music' },
    { key: 'ambient', label: 'Ambient Music', group: 'Music' },
    { key: 'quizMusic', label: 'Press Conference Music', group: 'Press Conference' },
    { key: 'workClicks', label: 'Work Clicks', group: 'Interface' },
    { key: 'hover', label: 'Hover Sound Effect', group: 'Interface' },
    { key: 'hyperlink', label: 'Hyper-Link Notification', group: 'Notifications' },
    { key: 'hyperlinkPost', label: 'Hyper-Link Post Update', group: 'Notifications' },
    { key: 'newEmail', label: 'New Email Notification', group: 'Notifications' },
    { key: 'requestDone', label: 'Request Fulfilled Notification', group: 'Notifications' },
    { key: 'requestFailed', label: 'Request Failed Notification', group: 'Notifications' },
    { key: 'emailTyping', label: 'Email Reply Typing', group: 'Interface' },
    { key: 'typing', label: 'Typing', group: 'Interface' },
    { key: 'departureBoard', label: 'Terminal Board Flaps', group: 'Terminal' },
    // The station announcements (utils/announcer.js): the voice, its chime and the crowd under it
    { key: 'announcements', label: 'Station Announcements', group: 'Terminal' },
    { key: 'event', label: 'Event Notification', group: 'Notifications' },
    { key: 'globalEvent', label: 'Global Event Campaign', group: 'Notifications' },
    { key: 'dailyBonus', label: 'Daily Bonus Notification', group: 'Notifications' },
    { key: 'quizClock', label: 'Press Conference Ticking Clock', group: 'Press Conference' },
    { key: 'pressCrowd', label: 'Press Conference Cameras & Crowd', group: 'Press Conference' },
    { key: 'rankUp', label: 'Rank-Up Notification', group: 'Notifications' },
    { key: 'developmentMilestone', label: 'Development Milestone Notification', group: 'Notifications' },
    { key: 'reputation', label: 'Reputation Awarded', group: 'Notifications' },
    { key: 'progressClaim', label: 'Progress Claim', group: 'Notifications' },
    { key: 'clickSounds', label: 'Click Sounds', group: 'Interface' },
    { key: 'construction', label: 'Construction Sound', group: 'Terminal' },
    { key: 'saveSound', label: 'Save Sound', group: 'Interface' },
    { key: 'farewellGreeting', label: 'Farewell/Greeting Notification', group: 'Terminal' },
    { key: 'delay', label: 'Delay Notification', group: 'Terminal' },
]
export const SOUND_GROUPS = ['Music', 'Terminal', 'Notifications', 'Press Conference', 'Interface']

const VOLUME_KEY = 'soundVolumes'
const MUTE_KEY = 'soundMuted'

function readMap(key) {
    try {
        const raw = localStorage.getItem(key)
        const parsed = raw ? JSON.parse(raw) : null
        return parsed && typeof parsed === 'object' ? parsed : {}
    } catch { return {} }
}

function writeMap(key, map) {
    try { localStorage.setItem(key, JSON.stringify(map)) } catch { /* storage full or blocked: the setting just isn't remembered */ }
}

export function getCategoryVolume(category) {
    const v = readMap(VOLUME_KEY)[category]
    return typeof v === 'number' && v >= 0 && v <= 1 ? v : 1
}

export function setCategoryVolume(category, volume) {
    const map = readMap(VOLUME_KEY)
    map[category] = Math.max(0, Math.min(1, volume))
    writeMap(VOLUME_KEY, map)
    refreshPlayingSounds()
}

export function isCategoryMuted(category) {
    return readMap(MUTE_KEY)[category] === true
}

export function setCategoryMuted(category, muted) {
    const map = readMap(MUTE_KEY)
    map[category] = !!muted
    writeMap(MUTE_KEY, map)
    refreshPlayingSounds()
}

// The master Sound On/Off switch in Settings
export function setSoundEnabled(enabled) {
    localStorage.setItem('soundEnabled', enabled)
    refreshPlayingSounds()
}

// How loud a sound in `category` may be right now (0 when it can't play at all): for sounds played outside this file
// through Web Audio, which sets its own levels (utils/announcer.js)
export function soundLevel(category) {
    return canPlay() && entered ? categoryMultiplier(category) : 0
}

// Delete Save starts the game over, including the sound sliders and mutes (master On/Off too) - without this
// they're the one thing a "fresh start" leaves behind, so a muted category stays muted into the new game.
export function resetSoundSettings() {
    localStorage.removeItem('soundEnabled')
    localStorage.removeItem(VOLUME_KEY)
    localStorage.removeItem(MUTE_KEY)
    // Station announcements' Off / Final calls / All and the voice (utils/announcer.js)
    localStorage.removeItem('hyperloop_announcements')
    localStorage.removeItem('hyperloop_announcer_voice')
}

// The volume a sound in `category` should actually play at: Master Sound's own slider/mute always applies, on
// top of that category's own slider/mute. A category of null (a Shop preview, where the player is deliberately
// testing a clip) only goes through Master, not any specific category.
function categoryMultiplier(category) {
    if (isCategoryMuted('master')) return 0
    const master = getCategoryVolume('master')
    if (!category) return master
    if (isCategoryMuted(category)) return 0
    return master * getCategoryVolume(category)
}

// The same sound asked for twice within a few milliseconds is one sound, not two on top of each other. Two copies at the same
// instant are twice as loud, and clip: React's StrictMode runs an effect twice in development, which made the development
// reveal sound piercing there (a production build was fine). Nothing ever wants a double play that close together, so the
// second request just gets the first one's audio back (some callers keep it to stop it later).
const SAME_SOUND_GAP_MS = 40
// Quick notifications that dip the ambient music for a moment so they cut through (utils/ambient.js). An achievement
// plays the Progress Claim chime. The big popups hold the music instead (App.jsx).
const DUCKS_AMBIENT = new Set(['hyperlink', 'hyperlinkPost', 'newEmail', 'requestDone', 'requestFailed', 'progressClaim'])
const lastPlayed = new Map()   // src -> { at, audio }

// Sounds still playing, with the category whose slider and mute they follow (null: Master only, as the Shop's previews
// do). A sound's volume used to be set once, as it started, so muting it in Settings only silenced the next one: a long
// clip already playing, like the Opening audio, carried on at full volume. Now a change in Settings reaches these at once.
// (Work clicks aren't listed: workVoices.js sets their volumes itself, and they're only a moment long.)
const playingSounds = new Map()   // audio -> category
// Fades a sound away and stops it. On a curve (the volume falls fast at first, then tails off): a straight line sounds to
// the ear like it holds and then drops out, which is how these fades used to come across - as the sound being cut off.
// The timer is a chain of timeouts that carries on from wherever the clock has got to, so a slowed one just steps further.
function easeOut(audio, fadeMs) {
    if (!audio || audio.paused || audio.ended) return
    playingSounds.delete(audio)   // so a volume change in Settings can't turn it back up mid-fade
    const from = audio.volume, start = performance.now()
    const step = () => {
        const t = Math.min(1, (performance.now() - start) / fadeMs)
        audio.volume = Math.max(0, from * (1 - t) * (1 - t))
        if (t < 1 && !audio.paused) setTimeout(step, 30)
        else audio.pause()
    }
    step()
}

function trackPlaying(audio, category) {
    playingSounds.set(audio, category)
    audio.addEventListener('ended', () => playingSounds.delete(audio), { once: true })
}
function refreshPlayingSounds() {
    for (const [audio, category] of playingSounds) {
        if (audio.ended) { playingSounds.delete(audio); continue }
        audio.volume = canPlay() ? categoryMultiplier(category) : 0
    }
}

function play(src, category) {
    if (!canPlay() || !entered) return null
    const volume = categoryMultiplier(category)
    if (volume <= 0) return null
    const now = performance.now()
    const last = lastPlayed.get(src)
    if (last && now - last.at < SAME_SOUND_GAP_MS) return last.audio
    const audio = new Audio(src)
    audio.volume = volume
    audio.play().catch(() => {})
    lastPlayed.set(src, { at: now, audio })
    if (category !== 'workClicks') trackPlaying(audio, category)
    if (DUCKS_AMBIENT.has(category)) duckAmbient()
    return audio
}

// The hover tick fires for every item the mouse crosses, so sweeping down a long list used to start dozens of
// overlapping copies of it: much louder (about +5 dB) and a rattling buzz instead of ticks. Now there is one shared
// sound that restarts, at most one tick per HOVER_MIN_GAP_MS, at a lower volume. Tweak the two numbers to taste.
const HOVER_MIN_GAP_MS = 90
const HOVER_VOLUME = 0.5
let hoverAudio = null
let hoverAudioSrc = null
let lastHoverAt = 0

// src lets a caller (the Terminal Board, with a custom board theme) use a different hover tick. The default
// hover sound is used when none is given, same as before.
function playHover(src = hoverSound) {
    if (!canPlay() || !entered) return
    const volume = categoryMultiplier('hover')
    if (volume <= 0) return
    const now = performance.now()
    if (now - lastHoverAt < HOVER_MIN_GAP_MS) return
    lastHoverAt = now
    if (!hoverAudio || hoverAudioSrc !== src) {
        hoverAudio = new Audio(src)
        hoverAudioSrc = src
    }
    hoverAudio.volume = HOVER_VOLUME * volume
    hoverAudio.currentTime = 0
    hoverAudio.play().catch(() => {})
}

export const playEventSound = () => play(eventSound, 'event')
// A loop running late (the delay popup): its own sound, so it isn't mistaken for a random event
export const playDelaySound = () => play(delaySound, 'delay')
// A Global Event Campaign: a boost in one of the player's cities, and the Reputation it brings (App.jsx)
export const playGlobalEventSound = () => play(newGlobalEvent, 'globalEvent')
export const playDiceRollSound = () => play(diceRollSound, 'clickSounds')
// Picks a random sample from a pool, excluding whichever one `lastRef` says played last time (unless the pool
// is down to one sample), plays it, and updates `lastRef`. Used for any click sound that's meant to be mashed
// fast - clicking fast enough for two picks to overlap is fine (that's normal, even desirable, variety) as long
// as it's never the exact same clip twice in a row: two overlapping copies of the same waveform a few hundred ms
// out of phase read as one harsh, piercing spike rather than two clicks.
function playRandomNoRepeat(pool, lastRef, category) {
    const choices = pool.length > 1 ? pool.filter(src => src !== lastRef.src) : pool
    const pick = choices[Math.floor(Math.random() * choices.length)]
    lastRef.src = pick
    return play(pick, category)
}

// Work clicks (and the Shop's Work previews) ring out rather than cutting each other off; the older ones are
// quietened as new ones arrive so fast tapping can't stack into a screech. How, and why, is in workVoices.js.
const workVoices = createVoiceManager()

// The Work button's sound is whichever one is equipped in the Shop (the classic click by default). A 'special'-tier
// work sound can equip several samples (srcs) instead of one.
const WORK_CLICK_MIN_GAP_MS = 70
const lastWorkClick = { src: null }
let lastWorkClickAt = 0
// The equipped Work sound's samples, kept in memory (src -> a blob: URL) so a click plays at once. Each click makes a new
// Audio, and a sample not heard yet used to be downloaded right then: a set with several samples, picked at random (Harvest
// has 8), took about 10 seconds of clicking before every sample had played once and the clicks stopped lagging, and fast
// clicking started several downloads of the same file. Now the whole set is fetched as soon as it's equipped (and when the
// game loads), and a click uses the in-memory copy, falling back to the file itself until that copy is ready.
const warmClips = new Map()   // src -> blob URL, or null while it's being fetched
const equippedWorkSrcs = () => { const item = getEquippedItem('workSound'); return item?.srcs?.length ? item.srcs : [item?.src ?? workClickSound] }
function warmWorkSounds() {
    if (typeof window === 'undefined' || typeof fetch !== 'function' || !/^https?:$/.test(window.location?.protocol)) return
    equippedWorkSrcs().forEach(src => {
        if (warmClips.has(src)) return
        warmClips.set(src, null)
        fetch(src).then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status))))
            .then(blob => warmClips.set(src, URL.createObjectURL(blob)))
            .catch(() => warmClips.delete(src))   // tried again next time it's equipped
    })
}
if (typeof window !== 'undefined') {
    warmWorkSounds()
    window.addEventListener(COSMETICS_EVENT, warmWorkSounds)   // bought or equipped in the Shop
}

export function playWorkClickSound() {
    const now = performance.now()
    if (now - lastWorkClickAt < WORK_CLICK_MIN_GAP_MS) return
    lastWorkClickAt = now
    const audio = playRandomNoRepeat(equippedWorkSrcs().map(src => warmClips.get(src) || src), lastWorkClick, 'workClicks')
    if (audio) workVoices.add(audio)
}

// Collecting the Daily Bonus or what was earned offline: the standard cash click, whatever Work sound is equipped. The Shop's
// Work sounds are for the Work button only (a duck used to quack on Collect). Same volume slider as the Work button.
export function playCollectSound() { play(workClickSound, 'workClicks') }

// The Shop's Preview of a Work sound behaves like the real Work button: pressing it again before the clip has
// finished adds another click (the older one quietened) instead of cutting the first off. Like every preview it
// only follows Master Sound, not the Work Clicks slider.
const lastWorkPreview = { src: null }
let lastWorkPreviewAt = 0
export function playWorkPreviewSound(src) {
    if (!canPlay() || !entered) return null
    const volume = categoryMultiplier(null)
    if (volume <= 0) return null
    const now = performance.now()
    if (now - lastWorkPreviewAt < WORK_CLICK_MIN_GAP_MS) return null
    lastWorkPreviewAt = now
    // A preview is heard on its own: the opening audio, if it's still going from stepping in, fades out for good, and
    // the ambient music fades out and stops (it comes back after its usual gap)
    fadeOutOpeningAudio()
    fadeOutAmbient()
    const pool = Array.isArray(src) ? src : [src]
    const choices = pool.length > 1 ? pool.filter(s => s !== lastWorkPreview.src) : pool
    const pick = choices[Math.floor(Math.random() * choices.length)]
    lastWorkPreview.src = pick
    const audio = new Audio(pick)
    audio.volume = volume
    audio.play().catch(() => {})
    workVoices.add(audio, { preview: true })
    return audio
}

// The Shop's Preview button - for every category, Work sounds included: a sound meant to play once, not be
// mashed, so only one preview ever plays at a time. Clicking Preview again, on the same item or a different one,
// stops whatever preview is already going first rather than layering a new copy on top of it (a Work sound used
// to be the one exception, left to overlap like mashing the real Work button does - see playWorkClickSound above
// for that behaviour, which is unchanged; only the Shop's own preview of it now cancels like everything else). A
// preview is a deliberate, explicit test of a clip, so it only follows Master Sound, not whichever category it
// belongs to.
let previewAudio = null
// Returns the Audio it started (or null if sound is off), so the Shop can show a playing/stopped state on its
// own Preview button and know when the clip finishes on its own (the 'ended' event).
export function playPreviewSound(src) {
    if (!canPlay() || !entered) return null
    const volume = categoryMultiplier(null)
    if (volume <= 0) return null
    if (previewAudio) { previewAudio.pause(); previewAudio.currentTime = 0 }
    // A preview is heard on its own: the opening audio, if it's still going from stepping in, fades out for good, and
    // the ambient music fades out and stops (it comes back after its usual gap)
    fadeOutOpeningAudio()
    fadeOutAmbient()
    previewAudio = new Audio(Array.isArray(src) ? src[Math.floor(Math.random() * src.length)] : src)
    previewAudio.volume = volume
    previewAudio.play().catch(() => {})
    trackPlaying(previewAudio, null)
    return previewAudio
}
// Stops whichever Shop preview is currently playing. Called when the Shop closes, so a preview doesn't keep
// playing on top of the game once the player has left it.
export function stopPreviewSound() {
    workVoices.stopPreviews()
    // A quick fade rather than a hard stop mid-clip
    if (previewAudio) { easeOut(previewAudio, 300); previewAudio = null }
}
// The Terminal Board's own buttons (schedule, automate, the board tabs, Farewell, Delay) use these instead of the
// generic click/hover, so an equipped board theme's own sounds (if it sets any) are heard there and nowhere else.
export function playBoardClickSound()           { play(getEquippedItem('boardTheme')?.clickSource ?? click_sound_2, 'departureBoard') }
export function playBoardHoverSound()           { playHover(getEquippedItem('boardTheme')?.hoverSound ?? hoverSound) }
// The construction sound is over ten seconds long, and every Connect or Build click asks for it: connecting a run of cities
// one after another used to start a fresh copy each time, all playing on top of each other - louder and harsher with
// every click. Now there is only ever one: a click while it is still playing just lets that one carry on.
let constructionAudio = null
export function playConstructionSound() {
    if (constructionAudio && !constructionAudio.paused && !constructionAudio.ended) return constructionAudio
    constructionAudio = play(constructionSound, 'construction')
    return constructionAudio
}
// The non-VIP sound for a Farewell/Greeting popup opening.
export function playLeavingSound()              { play(leavingSound, 'farewellGreeting') }
// The generic "confirmed" click heard across most of the game's confirm buttons (upgrades, purchases, skipping
// construction, and so on) - grouped under Click Sounds. Farewell/Greeting and Save have their own dedicated
// sounds below instead, even though they currently reuse the same clip.
export function playFarewellAcceptSound()       { play(farewellAcceptSound, 'clickSounds') }
// The Farewell/Greeting popup's own Accept button.
export function playFarewellConfirmSound()      { play(farewellAcceptSound, 'farewellGreeting') }
// The Settings page's manual Save button.
export function playSaveConfirmSound()          { play(farewellAcceptSound, 'saveSound') }
export function playSpecialChime()              { play(specialChime, 'progressClaim') }
// The VIP sound for a Farewell/Greeting popup opening.
export function playFarewellVipSound()          { play(specialChime, 'farewellGreeting') }
export function playClickSound2()               { play(click_sound_2, 'clickSounds') }
// The Journal (components/JournalModal.jsx): a book opening and closing, and a page turning between its tabs. A turn
// cuts off the one before it, so flicking quickly through the tabs doesn't stack them up
export function playJournalOpenSound()          { play(journalOpenSound, 'clickSounds') }
export function playJournalCloseSound()         { play(journalCloseSound, 'clickSounds') }
let journalPage = null
export function playJournalPageSound() {
    if (journalPage && !journalPage.ended) journalPage.pause()
    const audio = play(journalPageSound, 'clickSounds')
    if (audio && audio === journalPage) { audio.currentTime = 0; audio.play().catch(() => {}) }
    journalPage = audio
}
export function playClickSound3()               { play(click_sound_3, 'clickSounds') }
// Also the Rank Milestone popup's sound, which is the same moment from the player's side.
export function playRankUpSound()               { play(rankUpSound, 'rankUp') }
export function playDevelopmentMilestoneSound() { play(developmentMilestoneSound, 'developmentMilestone') }
export function playHoverSound()                { playHover() }
// Every time Reputation is awarded by chance or as a bonus: the Work click's lucky Reputation, positive events' Reputation,
// the Passenger Appreciation popup and Reputation claimed from the Progress page.
export function playReputationWorkBonusSound()  { play(reputationWorkBonus, 'reputation') }
export function playBottomNavbarHoverSound()    { play(bottomNavbarHover, 'hover') }
// The sound that plays the two times you "arrive": clicking through the loading screen, and finishing
// construction on your first city. Whichever one is equipped in the Shop's Opening audios (the classic chime
// by default).
// Starts fetching only the equipped Opening audio, so it is ready on Enter without downloading every option.
export function warmOpeningAudio() {
    const item = getEquippedItem('openingAudio')
    const audio = new Audio(item?.src ?? openingAudio)
    audio.preload = 'auto'
}
// The Opening audio playing now (it can run for half a minute), so the press conference can stop it
let openingPlaying = null
export function playOpeningAudio() {
    // Not over the press conference: a reload part-way through one opens straight back into it, behind the Loading
    // screen, so its music is already on by the time Enter is clicked
    if (quizMusicOn()) return
    const item = getEquippedItem('openingAudio')
    openingPlaying = play(item?.src ?? openingAudio, 'opening')
}
// A station announcement is starting (utils/announcer.js): every sound still playing, the Opening audio included, fades
// away over `fadeMs` and stops for good (it doesn't carry on afterwards)
export function fadeOutAllSounds(fadeMs = 1200) {
    const fading = [...playingSounds.keys()].filter(a => !a.paused && !a.ended)
    if (openingPlaying && !fading.includes(openingPlaying)) fading.push(openingPlaying)
    openingPlaying = null
    fading.forEach(audio => easeOut(audio, fadeMs))
}
// Fades out the Opening audio if it's still playing, and stops it for good: attending the press conference shouldn't
// leave it playing under the press conference's music, and it doesn't come back afterwards
export function fadeOutOpeningAudio(fadeMs = 1000) {
    const audio = openingPlaying
    openingPlaying = null
    easeOut(audio, fadeMs)
}
export function playAutomatedScheduleSound()    { play(automatedScheduleSound, 'departureBoard') }
export function playDevelopmentUnlockedSound()  { play(developmentUnlocked, 'progressClaim') }
// Plays once when a city-choice roll includes a Tier 3 city, so pulling one feels like a moment.
export function playTier3CitySound()            { play(tier3CitySound, 'progressClaim') }
// The big celebratory sting: a prestige run landing back on the home screen, a development/city line hitting its
// maximum level, and the "you've connected every city!" reveal before Antarctic Peninsula.
export function playBigMomentSound()            { play(bigMomentSound, 'progressClaim') }
// A secret development found (DevelopmentRevealModal's "SECRET DEVELOPMENT UNLOCKED" popup)
export function playSecretDevelopmentSound()    { play(secretDevelopmentSound, 'progressClaim') }
export function playDailyLoginSound()           { play(dailyLoginSound, 'dailyBonus') }
export function playNotEnoughFundsSound()       { play(notEnoughFundsSound, 'clickSounds') }
export function playSplitFlapLong()  { return play(splitFlapLong, 'departureBoard') }

// One shared clack, reused and restarted from the top on every call. Switching tabs on the Terminal Board fires
// this a lot in quick succession; a fresh Audio() each time used to leave the old copies playing underneath,
// which piled up into a buzzing drone instead of a single clean clack per switch.
let shortFlapAudio = null
export function playSplitFlapShort() {
    if (!canPlay() || !entered) return
    const volume = categoryMultiplier('departureBoard')
    if (volume <= 0) return
    if (!shortFlapAudio) shortFlapAudio = new Audio(splitFlapShort)
    shortFlapAudio.volume = volume
    shortFlapAudio.currentTime = 0
    shortFlapAudio.play().catch(() => {})
}
// Closing the Terminal Board cuts a clack that is still playing, so it doesn't carry on over the game
export function stopSplitFlapShort() {
    if (!shortFlapAudio) return
    shortFlapAudio.pause()
    shortFlapAudio.currentTime = 0
}
export function playPhoneNotificationSound() { play(phoneNotificationSound, 'hyperlink') }
// The news of how one of the Manager's own posts is landing (whatever the outcome)
export function playHyperLinkPostUpdateSound() { play(hyperLinkPostUpdateSound, 'hyperlinkPost') }
export function playNewEmailSound() { play(newEmailSound, 'newEmail') }
// The "Request fulfilled!" toast (an email request done), in place of the achievement chime
export function playRequestDoneSound() { play(requestDoneSound, 'requestDone') }
// The "Request failed!" toast (an email request missed)
export function playRequestFailedSound() { play(requestFailedSound, 'requestFailed') }
// A key press while typing a name, a profile or a Hyper-Link post: one short click, picked from four so it doesn't sound
// like a machine. Only in the boxes marked data-typing-sound - naming and writing, not the search boxes, where typing is
// quick and constant and the clicks would wear thin. Softer than the other sounds (TYPING_VOLUME), with its own Typing slider.
const TYPING_KEYS = [typingKey1, typingKey2, typingKey3, typingKey4]
const TYPING_VOLUME = 0.6
const TYPING_MIN_GAP_MS = 30
const typingPool = []
let typingNext = 0, typingLastAt = 0
function playTypingKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const el = e.target
    const printable = e.key.length === 1
    if (!printable && e.key !== 'Backspace' && e.key !== 'Delete') return
    // A full box takes no more letters, so it makes no typing sound either
    if (printable && el.maxLength > 0 && el.value.length >= el.maxLength && el.selectionStart === el.selectionEnd) return
    if (!canPlay() || !entered) return
    const volume = categoryMultiplier('typing') * TYPING_VOLUME
    if (volume <= 0) return
    const now = performance.now()
    if (now - typingLastAt < TYPING_MIN_GAP_MS) return
    typingLastAt = now
    // A few shared players, used in turn, rather than a new one for every key
    if (typingPool.length === 0) TYPING_KEYS.forEach(src => { const a = new Audio(src); a.preload = 'auto'; typingPool.push(a) })
    const audio = typingPool[typingNext]
    typingNext = (typingNext + 1) % typingPool.length
    audio.volume = Math.min(1, volume)
    audio.playbackRate = 0.95 + Math.random() * 0.1
    audio.currentTime = 0
    audio.play().catch(() => {})
}
if (typeof document !== 'undefined') {
    document.addEventListener('keydown', (e) => { if (e.target?.closest?.('[data-typing-sound]')) playTypingKey(e) }, true)
}

// Keyboard clicking for the length of a typed reply: the clip loops until the caller stops it. Returns a stop function (or a
// no-op when nothing plays). `stop()` fades out quickly so it ends with the text; `stop(true)` cuts at once (leaving the screen).
export function startTypingSound() {
    if (!canPlay() || !entered) return () => {}
    const volume = categoryMultiplier('emailTyping')
    if (volume <= 0) return () => {}
    const audio = new Audio(keyboardSound)
    audio.loop = true
    audio.volume = volume
    // A little variation so every reply doesn't sound like the same recording
    audio.playbackRate = 0.96 + Math.random() * 0.08
    audio.play().catch(() => {})
    let stopped = false
    return (immediately = false) => {
        if (stopped) return
        stopped = true
        if (immediately) { audio.pause(); return }
        const start = performance.now(), FADE_MS = 120
        const fade = setInterval(() => {
            const t = (performance.now() - start) / FADE_MS
            if (t >= 1) { clearInterval(fade); audio.pause(); return }
            audio.volume = Math.max(0, volume * (1 - t))
        }, 20)
    }
}

// The ticking clock for the press conference's last few seconds. `secondsLeft` lines it up with the timer: the clip is
// as long as the ticking is meant to last, so it starts that far in when there's less time left than that (a reload in
// the middle of the last seconds). Returns the audio, for stopClockTicking.
export const CLOCK_TICKING_SECONDS = 7.7
let clockAudio = null
export function playClockTicking(secondsLeft = CLOCK_TICKING_SECONDS) {
    stopClockTicking()
    if (!canPlay() || !entered) return
    const volume = categoryMultiplier('quizClock')
    if (volume <= 0) return
    const audio = new Audio(clockTickingSound)
    audio.volume = volume
    const skip = CLOCK_TICKING_SECONDS - secondsLeft
    if (skip > 0.2) audio.addEventListener('loadedmetadata', () => { audio.currentTime = Math.min(skip, audio.duration || skip) }, { once: true })
    audio.play().catch(() => {})
    trackPlaying(audio, 'quizClock')
    clockAudio = audio
}
// Stops it at once: the question was answered, skipped or ran out
export function stopClockTicking() {
    if (!clockAudio) return
    clockAudio.pause()
    playingSounds.delete(clockAudio)
    clockAudio = null
}

// ---- the press conference's cameras and crowd ------------------------------------------------------------------------
// cameraShutters: cameras going off after every question (on Continue), so each answer feels documented
// goodApplause: the end, when the press were pleased: 15 Reputation or more (quieter below 35). A poor showing gets no sound
function playPress(src, volumeScale = 1) {
    const audio = play(src, 'pressCrowd')
    if (audio && volumeScale !== 1) audio.volume = Math.max(0, Math.min(1, audio.volume * volumeScale))
}
export function playPressPhotosSound() { playPress(cameraShuttersSound) }
// face: the journalists' reaction on the summary (reactionFor in utils/pressMeeting.js)
export function playPressReactionSound(face) {
    if (face === 'overjoyed' || face === 'happy') playPress(goodApplauseSound)
    else if (face === 'pleased') playPress(goodApplauseSound, 0.6)
}
