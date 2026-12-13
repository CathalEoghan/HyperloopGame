// Getting the daily press conference ready before it's needed. Its questions are picked once and saved (as they
// always were, when it was first opened), but now as soon as the Daily Bonus that brings it is due, so the pictures,
// flags, faces, map and sounds those particular questions use can be downloaded while the Loading screen is still up,
// rather than one by one as each question appears.
import { allCities } from '../../../CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { cityZoomPicture } from '../data/cityZoom.js'
import { quizCities, makeMeeting, loadMeeting, saveMeeting, meetingStarted } from './pressMeeting.js'
import { loadPressCorps, cameoReporter } from './pressCorps.js'
import { avatarSrc } from './pressAvatars.js'
import { getDistanceUnit } from './units.js'
import { getGlobeQuality } from './globeQuality.js'
import { preloadImages, preloadInBackground } from './imageCache.js'
import reputationIcon from '../assets/misc/reputation.png'
import pressIcon from '../assets/achievement-logos-thumb/pressChampion.webp'
import overjoyedFace from '../assets/misc/overjoyed.png'
import happyFace from '../assets/misc/happy.png'
import pleasedFace from '../assets/misc/smile.png'
import mehFace from '../assets/misc/meh.png'
import unhappyFace from '../assets/misc/unhappy.png'
import quizMusic from '../assets/ambient-music/quizMusic.mp3'
import clockTickingSound from '../assets/sounds/clockTicking.mp3'
import cameraShuttersSound from '../assets/sounds/cameraShutters.mp3'
import goodApplauseSound from '../assets/sounds/goodApplause.mp3'

// The large flags for the flag questions, each its own file
export const LARGE_FLAGS = Object.fromEntries(Object.entries(import.meta.glob('../assets/flags-large/*.png', { eager: true, import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace('.png', ''), url]))

// The day picture for the press conference's map questions, at the player's globe quality but no larger than 8K (it's
// a second copy of the globe's, and 16K is too much memory to hold twice). With the globe on 16K, this is a download of
// its own - the biggest one the press conference has.
export function quizDayMapUrl() {
    const quality = getGlobeQuality() === '2k' ? '2k' : '8k'
    return new URL(`../assets/misc/${quality}_earth_daymap.jpg`, import.meta.url).href
}

let cities = null
// The cities the questions are asked about (those with what a question needs), worked out once
export function pressCities() {
    cities ??= quizCities(allCities, cityCoordinates, { photos: cityThumbnails, flags: countryFlags })
    return cities
}

// A saved press conference that can carry on: five questions, every city still in the game, every flag there. One that
// hasn't been started yet is also made again if the distance unit has been changed since, as its questions are worded in it.
function usable(saved) {
    if (saved?.questions?.length !== 5) return false
    const byName = new Set(pressCities().map(c => c.name))
    if (!saved.questions.every(q => !q.city || byName.has(q.city))) return false
    if (!saved.questions.every(q => (q.kind !== 'flag' || LARGE_FLAGS[q.flag]) && Object.values(q.optionFlags || {}).every(f => LARGE_FLAGS[f]))) return false
    if (!meetingStarted(saved) && saved.unit && saved.unit !== getDistanceUnit()) return false
    return true
}

// Today's press conference: the saved one, or a new one, saved
export function prepareMeeting() {
    const saved = loadMeeting()
    // One already finished stays as it is: the Daily Bonus shows what it earned until it's collected
    if (saved?.done || usable(saved)) return saved
    const unit = getDistanceUnit()
    const fresh = { ...makeMeeting(pressCities(), Math.random, unit, { corps: loadPressCorps(), cameo: cameoReporter() }), unit }
    saveMeeting(fresh)
    return fresh
}

const FACES = [overjoyedFace, happyFace, pleasedFace, mehFace, unhappyFace]
const SOUNDS = [quizMusic, clockTickingSound, cameraShuttersSound, goodApplauseSound]

// Everything a press conference shows: `images` are needed to play it; `extras` (the sharper photo behind a zoom, from the
// internet rather than the game) only if the player zooms in, so they never hold anything up
export function meetingAssets(meeting) {
    const images = new Set([reputationIcon, pressIcon, ...FACES])
    const extras = []
    let needsMap = false
    for (const q of meeting.questions) {
        if (q.reporter) images.add(avatarSrc(q.reporter))
        if (q.kind === 'photo' && q.city) { images.add(cityThumbnails[q.city]); extras.push(cityZoomPicture(q.city)) }
        if (q.kind === 'flag') images.add(LARGE_FLAGS[q.flag])
        Object.values(q.optionFlags || {}).forEach(f => images.add(LARGE_FLAGS[f]))
        if (q.kind === 'pins' || q.kind === 'map') needsMap = true
    }
    if (needsMap) images.add(quizDayMapUrl())
    return { images: [...images].filter(Boolean), extras: extras.filter(Boolean), needsMap }
}

// Starts a sound downloading, settling once the browser has enough of it to play straight through (or can't get it):
// never more than 15 seconds, so a blocked file can't hold the game up
function preloadSound(src) {
    return new Promise(resolve => {
        const audio = new Audio()
        const done = () => { clearTimeout(timer); resolve() }
        const timer = setTimeout(done, 15000)
        audio.addEventListener('canplaythrough', done, { once: true })
        audio.addEventListener('error', done, { once: true })
        audio.preload = 'auto'
        audio.src = src
        audio.load()
    })
}

// Gets today's press conference ready: its questions picked and saved, and everything it shows and plays downloaded.
// Resolves when the pictures, map and sounds are in (each one settles even if it fails, so this always finishes).
// onProgress(loaded, total) as they arrive.
export function preparePressConference(onProgress) {
    let meeting
    try { meeting = prepareMeeting() } catch { return Promise.resolve() }
    if (meeting.done) return Promise.resolve()
    const { images, extras, needsMap } = meetingAssets(meeting)
    const total = images.length + SOUNDS.length + (needsMap ? 1 : 0)
    let loaded = 0
    const tick = () => { loaded++; onProgress?.(loaded, total) }
    const borders = needsMap ? import('../data/countryBorders.json').catch(() => null).then(tick) : null
    return Promise.all([
        preloadImages(images, () => tick()),
        ...SOUNDS.map(src => preloadSound(src).then(tick)),
        borders,
    ]).then(() => { preloadInBackground(extras, 1) })
}
