import { cityRewardStatus } from '../utils/cityReward.js'
import ConnectCityModal from '../components/ConnectCityModal.jsx'
import { perHour } from '../utils/income.js'
import { reduceMotion, scrollBehavior } from '../utils/reduceMotion.js'
import { globeEventRingsOn } from '../utils/globeEventRings.js'
import MaskIcon from '../components/MaskIcon.jsx'
import caretIcon from '../assets/misc/caret.png'
import ArrowIcon from '../components/ArrowIcon.jsx'
import { useEffect, useRef, useState } from 'react'
import { refuseForReputation } from '../utils/notEnoughRep.js'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { getGlobeQuality, getGlobeClouds, getGlobeLiveClouds } from '../utils/globeQuality.js'
import { makeCloudCanvas, loadLiveCloudCanvas, LIVE_CLOUD_REFRESH_MS } from '../utils/cloudTexture.js'
import cityCoordinates from '../data/cityCoordinates.js'
import countryFlags from '../data/countryFlags.js'
import cityImages from '../data/cityImages.js'
import cityThumbnails from '../data/cityThumbnails.js'
import { playHoverSound, playClickSound2, playConstructionSound, playNotEnoughFundsSound, playFarewellAcceptSound, playBigMomentSound } from '../utils/sound.js'
import { formatTime } from '../utils/time.js'
import { makeStarPositions } from '../utils/stars.js'
import { allCities } from '../../../CityManager/CityRegistry.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import eyeIcon from '../assets/misc/eye.png'
import connectionIcon from '../assets/misc/connection.png'
import loopIcon from '../assets/misc/loop.png'
import cityIcon from '../assets/misc/city.png'
// The night sky behind the globe: Solar System Scope's star map (CC BY 4.0, based on NASA data; see CREDITS.txt)
import starMapUrl from '../assets/misc/stars_milky_way.jpg'
import globeIcon from '../assets/misc/globe.png'
import spinIcon from '../assets/misc/spin.png'
import padlockIcon from '../assets/misc/padlock.png'
import './HomePage.css'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { flagSrc } from '../utils/flagSrc.js'
import { getActiveLoops, formatClock, formatDuration, distanceMiles } from '../utils/loops.js'
import { loopCode } from '../utils/loopCodes.js'
import { formatDistance } from '../utils/units.js'
import ScheduleModal from '../components/ScheduleModal.jsx'
import ConnectedCityModal from '../components/ConnectedCityModal.jsx'
import LevelUpModal from '../components/LevelUpModal.jsx'
import UnderConstructionModal from '../components/UnderConstructionModal.jsx'
import { getArcColors, COSMETICS_EVENT } from '../utils/cosmetics.js'
import { fallbackTo, thumbnailOf } from '../utils/cloudinaryImage.js'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { formatEventEffect } from '../data/globalEvents.js'
import { globalEventIcon } from '../utils/globalEventIcons.js'
import { useScrollFade } from '../components/useScrollFade.js'
import { goodColour, COLOUR_BLIND_EVENT } from '../utils/colourBlind.js'
import { globeSpinOn, GLOBE_SPIN_IDLE_MS, GLOBE_SPIN_DEG_PER_SEC, liveSpinOn, GLOBE_LIVE_SPIN_RESUME_MS, spinMode as readSpinMode, setSpinMode, nextSpinMode, GLOBE_SPIN_EVENT } from '../utils/globeSpin.js'

// Departures are drawn in the game's gold, arrivals in blue
// Every route is white; the ones being pointed at (on the globe or in the list) light up: gold for a departure, blue for an arrival
const ARROW_COUNT = 5
const LOOP_WHITE = 0xffffff
// The route colours come from the equipped general theme in the Shop: gold for departures and blue for arrivals by default
// (the same blue as the arrival bar and the arrival rows in the list)
let arcColors = getArcColors()
if (typeof window !== 'undefined') window.addEventListener(COSMETICS_EVENT, () => { arcColors = getArcColors() })
const loopColor = (kind) => kind === 'arrival' ? arcColors.arrival : arcColors.departure
// How close (in pixels) the mouse must be to an arc to count as pointing at it
// The Spin button's wording for each setting, and its tooltip: what it does now, and what a click changes it to
const SPIN_LABELS = { on: 'Spin: On', idle: 'Spin: When idle', off: 'Spin: Off' }
const SPIN_TIPS = {
    on: 'The globe turns slowly while you play. Click to turn it only when idle',
    idle: 'The globe turns slowly after 30 seconds untouched. Click to turn it all the time',
    off: 'The globe stays still. Click to turn it when idle',
}
const ARC_HIT_PX = 10
// The route's two tube radii that matter for resting a pod on top of it rather than inside it: the
// always-visible "under" tube, and the wider "halo" that only shows up while highlighted. placePods
// lifts the pod by whichever one is actually rendered at the time (under normally, halo when isLit) -
// using the halo's radius even when only the slimmer "under" tube is showing overshot by about double,
// which read as the pod floating above the route instead of resting on it. Both stay in sync with their
// own TubeGeometry radius below, so everything reads the number from here rather than repeating it.
const ROUTE_UNDER_RADIUS = 0.0034
const ROUTE_HALO_RADIUS = 0.0065
// The shuttle's own height (its local Y extent), same number makePodGeometry uses below - placePods
// needs it too, to lift the pod by half its (post-zoom-scale) height on top of the route's surface.
const POD_HEIGHT = 0.012
// The pod's nose banks into the arc's own climb/dive by following the curve's real tangent exactly, rather
// than staying level with the globe regardless of the route's slope. This used to multiply that tilt well
// past its true angle (TILT_BOOST) to make the bank more visible, but since the tube/route itself is drawn
// along the true, un-multiplied tangent, the exaggeration pointed the pod's nose increasingly above the
// tube as a route climbed - most visibly right after departure, where even the shallow real slope (up to
// ~13 degrees on the steepest route in the game - two near-antipodal cities; see arcPoints' sine bulge) was
// being multiplied past 30 degrees. Following the true tangent keeps the nose flush with the tube at every
// point instead.
// The shuttle's silhouette: a flat-faced box chamfered to a point at the nose (forward, local +X,
// same convention placePods already turns to face the route). Still every face flat and every edge
// sharp like the plain box it replaces - built as a 2D "home plate" profile (rectangular body,
// triangular nose) extruded to the pod's height, rather than rounding it off into a bullet/capsule.
const makePodGeometry = () => {
    const halfDepth = 0.004, height = POD_HEIGHT
    const rearX = -0.018, shoulderX = 0.0079, tipX = 0.018
    const shape = new THREE.Shape()
    shape.moveTo(rearX, -halfDepth)
    shape.lineTo(shoulderX, -halfDepth)
    shape.lineTo(tipX, 0)
    shape.lineTo(shoulderX, halfDepth)
    shape.lineTo(rearX, halfDepth)
    shape.lineTo(rearX, -halfDepth)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, steps: 1 })
    geo.rotateX(-Math.PI / 2)          // the extrude axis (local Z) becomes "up" (local Y)
    geo.translate(0, -height / 2, 0)   // centre vertically, same pivot as the box it replaces
    return geo
}
const VIEW_KEY = 'globeView'
const PANEL_KEY = 'globeLoopsPanelOpen'

function latLngToVector3(lat, lng, radius) {
    const phi = (90 - lat) * (Math.PI / 180)
    const theta = (lng + 180) * (Math.PI / 180)
    return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
    )
}

// Points along the great circle between two cities, lifted into an arc. Longer routes arc higher.
function arcPoints(from, to, segments = 64) {
    const a = latLngToVector3(from.lat, from.lng, 1).normalize()
    const b = latLngToVector3(to.lat, to.lng, 1).normalize()
    const angle = a.angleTo(b)
    const height = 0.02 + 0.2 * (angle / Math.PI)
    const sinAngle = Math.sin(angle)
    const points = []
    for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const p = sinAngle < 1e-6
            ? a.clone().lerp(b, t).normalize()
            : a.clone().multiplyScalar(Math.sin((1 - t) * angle) / sinAngle).add(b.clone().multiplyScalar(Math.sin(t * angle) / sinAngle))
        points.push(p.multiplyScalar(1.006 + height * Math.sin(Math.PI * t)))
    }
    return points
}

// How a route is drawn where it meets a city. A plain tube has a handful of flat sides and is cut off square at both ends, so
// where several routes meet at one city - the home terminal, with every route fanning out of it - their blunt, open ends
// stack up into an angular blob that even covers the flag. These routes have enough sides to look round and narrow smoothly
// to a point at both ends instead, so they converge cleanly under the flag. They also fade in from fully clear at each city, so
// the ends dissolve rather than finishing in a solid, hard-edged point (the tubes' materials turn vertexColors on to use it).
const ROUTE_TUBE_SEGMENTS = 96
const ROUTE_TAPER_LENGTH = 0.055   // how far from each end the route narrows to nothing (globe radius = 1)
const ROUTE_FADE_LENGTH = 0.12     // how far from each end it takes to fade in from clear to full strength
function routeTubeGeometry(curve, radius, sides) {
    const geo = new THREE.TubeGeometry(curve, ROUTE_TUBE_SEGMENTS, radius, sides, false)
    const length = curve.getLength()
    const taper = Math.min(0.45, ROUTE_TAPER_LENGTH / length)   // as a share of the route, never more than the nearer 45% of it
    // The fade is a share of the route too, but capped lower (30%): a short hop would otherwise be faint along its whole length
    const fade = Math.min(0.3, ROUTE_FADE_LENGTH / length)
    const pos = geo.attributes.position
    const ring = sides + 1   // a TubeGeometry ring has one more vertex than it has sides (the seam is doubled)
    const centre = new THREE.Vector3(), v = new THREE.Vector3()
    for (let i = 0; i <= ROUTE_TUBE_SEGMENTS; i++) {
        const t = i / ROUTE_TUBE_SEGMENTS
        const k = Math.min(t, 1 - t) / taper
        if (k >= 1) continue
        const scale = Math.sin(k * Math.PI / 2)   // eases in: 0 at the city, 1 once past the taper
        curve.getPointAt(t, centre)               // the same centre TubeGeometry used for this ring
        for (let j = 0; j < ring; j++) {
            v.fromBufferAttribute(pos, i * ring + j).sub(centre).multiplyScalar(scale).add(centre)
            pos.setXYZ(i * ring + j, v.x, v.y, v.z)
        }
    }
    pos.needsUpdate = true
    // One colour per vertex: white (so the material's own colour is unchanged) with an alpha that eases from 0 at each end
    // up to 1 by the end of the fade (smoothstep, so there is no visible edge where it reaches full strength)
    const colors = new Float32Array((ROUTE_TUBE_SEGMENTS + 1) * ring * 4)
    for (let i = 0; i <= ROUTE_TUBE_SEGMENTS; i++) {
        const t = i / ROUTE_TUBE_SEGMENTS
        const k = Math.min(1, Math.min(t, 1 - t) / fade)
        const alpha = k * k * (3 - 2 * k)
        for (let j = 0; j < ring; j++) colors.set([1, 1, 1, alpha], (i * ring + j) * 4)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 4))
    geo.computeBoundingSphere()
    return geo
}

function formatPopulation(pop) {
    if (pop >= 1000000000) return (pop / 1000000000).toFixed(1) + ' billion'
    if (pop >= 1000000) return Math.round(pop / 1000000) + ' million'
    if (pop >= 1000) return Math.round(pop / 1000) + 'k'
    return pop.toLocaleString('en-GB', { maximumFractionDigits: 0 })
}

// Every flag sprite on the globe is drawn through here (not THREE.TextureLoader directly), so it can get a thin
// black outline the same way the flag in the City Picker modal does (.citypicker-flag's box-shadow: 0 0 0 1px
// #000) - a flat colour swatch like a flag needs that edge to read clearly against the globe/ocean/space behind
// it. `grayscale: true` is the "locked, not yet reached" look (distinct from "unlocked but not bought", which
// stays full colour with a dark tint) - it needs to be a strong, fully-desaturated grey so the two states don't
// start to blur together. The browser's own `grayscale()` filter uses perceptual luma weights (roughly
// 0.21R + 0.72G + 0.07B), which barely count red at all - so colours that differ mostly in their red channel,
// like Morocco's red field next to its green star, can end up at almost the same brightness and collapse into
// a flat, featureless swatch. Converting with a plain average of the three channels instead keeps red and green
// properly distinct while still landing on a fully muted grey.
function toGrayscale(ctx, x, y, w, h) {
    const imageData = ctx.getImageData(x, y, w, h)
    const d = imageData.data
    for (let i = 0; i < d.length; i += 4) {
        const gray = (d[i] + d[i + 1] + d[i + 2]) / 3
        d[i] = d[i + 1] = d[i + 2] = gray
    }
    ctx.putImageData(imageData, x, y)
}

function loadFlagTexture(url, { grayscale = false } = {}, onLoad) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
        const w = img.naturalWidth || 40, h = img.naturalHeight || 28
        const outline = 2 // px, on the source image's own resolution - thin at any sprite scale
        const canvas = document.createElement('canvas')
        canvas.width = w + outline * 2
        canvas.height = h + outline * 2
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, outline, outline, w, h)
        if (grayscale) toGrayscale(ctx, outline, outline, w, h)
        ctx.strokeStyle = '#000'
        ctx.lineWidth = outline
        ctx.strokeRect(outline, outline, w, h)
        onLoad(new THREE.CanvasTexture(canvas))
    }
    img.onerror = () => onLoad(null)
    img.src = url
}


function getSunWorldPosition() {
    const now = new Date()
    const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600
    const sunLng = (12 - utcHours) * 15
    const start = new Date(now.getFullYear(), 0, 0)
    const dayOfYear = Math.floor((now - start) / 86400000)
    const sunLat = 23.45 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81))
    return latLngToVector3(sunLat, sunLng, 10)
}

// The Connections view's flag filter, in the order the button cycles through them, and what the button says for each
const GLOBE_CITY_FILTERS = ['all', 'owned', 'available']
const GLOBE_CITY_FILTER_LABELS = { all: 'All cities', owned: 'Owned only', available: 'Available to connect' }

// The "Drag to rotate & scroll to zoom" hint above the globe goes once the player has dragged it a few times: by then
// they know. Counted across sessions, in this browser (Delete Save starts the count again).
const GLOBE_DRAGS_KEY = 'hyperloop_globe_drags'
const GLOBE_DRAGS_TO_HIDE_HINT = 3
const readGlobeDrags = () => { try { return Number(localStorage.getItem(GLOBE_DRAGS_KEY)) || 0 } catch { return 0 } }
function noteGlobeDrag(onHide) {
    const n = readGlobeDrags() + 1
    try { localStorage.setItem(GLOBE_DRAGS_KEY, String(n)) } catch { /* storage blocked: the hint just stays */ }
    if (n >= GLOBE_DRAGS_TO_HIDE_HINT) onHide()
}

function HomePage({ purchasedCities, unlockedCities, purchasedCitiesCount, disabled, economyManager, balance, constructionManager, terminalName, onConnectCity, onSave, onUpgradeCityLine, active = true, onGlobeReady, onOpenCities, globalEvents = null, focusRequest = null }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    const mountRef = useRef(null)
    // Chrome (and some other browsers) can drop the WebGL context entirely on certain GPU/compositor transitions -
    // toggling fullscreen being the one players actually hit - leaving the canvas permanently black with nothing
    // this component already does able to bring it back (a lost context never recovers on its own, and once it's
    // gone the old renderer/scene are just dead references). Bumping this forces the big mount effect below to
    // tear down (its existing cleanup already disposes everything) and build a brand new renderer/scene/canvas
    // from scratch, which is simpler and more reliable than trying to restore GPU resources into the dead context.
    const [rebuildKey, setRebuildKey] = useState(0)
    // Whether this is the currently selected bottom-nav tab. The scene/renderer/textures below are built once and
    // kept alive for the whole session (App.jsx no longer unmounts this page on every tab switch - that used to
    // mean a full rebuild, including re-decoding the globe texture, every time the player came back to Home); this
    // ref lets the animation loop and the window-wide pointer listeners - both set up once, in a []-deps effect, so
    // they can't just read a fresh `active` prop - know to stand down while another tab is showing instead.
    const activeRef = useRef(active)
    useEffect(() => { activeRef.current = active }, [active])
    // Lets the quality-change listener below (Settings -> Globe Quality) reach the live globe material and swap
    // its day/night textures in place. Before the globe persisted across tab switches, changing this setting only
    // "worked" because leaving and returning to Home tore down and rebuilt the whole globe with the new quality
    // picked up fresh - now that it stays mounted, nothing re-reads the setting unless something tells it to.
    const globeMaterialRef = useRef(null)
    const cloudsApplyRef = useRef(null)
    const skyApplyRef = useRef(null)
    const textureLoaderRef = useRef(null)
    const [hoveredCity, setHoveredCity] = useState(null)
    // Which flags the Connections view shows: every city ('all'), only the connected ones ('owned'), or only the ones that
    // could be connected right now ('available': unlocked, not connected, not being built). The button cycles through them.
    // A choice saved before 'available' existed (globeShowOwned 'false' = Owned only) carries over.
    const [showOwned, setShowOwned] = useState(() => {
        try {
            const saved = localStorage.getItem('globeCityFilter')
            if (GLOBE_CITY_FILTERS.includes(saved)) return saved
            return localStorage.getItem('globeShowOwned') === 'false' ? 'owned' : 'all'
        } catch { return 'all' }
    })
    // True when the browser can't run WebGL (switched off, hardware acceleration disabled, or a blocked graphics driver):
    // the globe is skipped and the rest of the game carries on, instead of the whole game crashing to its error screen
    const [globeUnavailable, setGlobeUnavailable] = useState(() => {
        try {
            const canvas = document.createElement('canvas')
            return !(canvas.getContext('webgl2') || canvas.getContext('webgl'))
        } catch { return true }
    })
    const [globeReady, setGlobeReady] = useState(globeUnavailable)
    const [selectedGlobeCity, setSelectedGlobeCity] = useState(null)
    // The city whose departure is being scheduled from its card (the Schedule modal opens straight onto it), as on the Cities page
    const [scheduleCity, setScheduleCity] = useState(null)
    const [, setTimetableTick] = useState(0)   // bumped after a schedule change so the card re-reads the timetable
    const [showLineUpgradeModal, setShowLineUpgradeModal] = useState(false)   // the Upgrade-the-line confirmation, as on the Cities page
    // A different (or no) card: the upgrade confirmation belongs to the card it was opened from, so never carry it over
    useEffect(() => { setShowLineUpgradeModal(false) }, [selectedGlobeCity])
    const [selectedUnlockedCity, setSelectedUnlockedCity] = useState(null)
    // The city picture in the flag-click card can be enlarged, same as on the Cities page (bug: no way to do that here)
    const [enlargedImage, setEnlargedImage] = useState(null)
    // Escape closes the full-size picture first, then the city card under it (lowest layer registered first on purpose)
    useEscapeToClose(() => { playClickSound2(); setSelectedGlobeCity(null) }, !!selectedGlobeCity)
    useEscapeToClose(() => { playClickSound2(); setSelectedUnlockedCity(null) }, !!selectedUnlockedCity && !purchasedCities.some(c => c.name === selectedUnlockedCity.name))
    useEscapeToClose(() => { playClickSound2(); setEnlargedImage(null) }, !!enlargedImage)
    useEscapeToClose(() => { playClickSound2(); setShowLineUpgradeModal(false) }, showLineUpgradeModal)
    const spritesRef = useRef([])
    const prevHoveredCity = useRef(null)
    const showOwnedRef = useRef(showOwned)
    // The Spin button (utils/globeSpin.js): the globe turning while the player uses the game. The ref is what the
    // animation loop reads
    // The Spin button's setting ('on', 'idle' or 'off', utils/globeSpin.js); the Settings switch can change it too
    const [spinMode, setSpinModeState] = useState(readSpinMode)
    const liveSpinRef = useRef(liveSpinOn())
    useEffect(() => {
        const sync = () => { setSpinModeState(readSpinMode()); liveSpinRef.current = liveSpinOn() }
        window.addEventListener(GLOBE_SPIN_EVENT, sync)
        return () => window.removeEventListener(GLOBE_SPIN_EVENT, sync)
    }, [])
    const purchasedCitiesRef = useRef(purchasedCities)
    const unlockedCitiesRef = useRef(unlockedCities)
    const disabledRef = useRef(disabled)

    // Connections (every city's flag) or Active Loops (only the loops travelling now, with their routes)
    const [globeView, setGlobeView] = useState(() => {
        try { return localStorage.getItem(VIEW_KEY) === 'loops' ? 'loops' : 'connections' } catch { return 'connections' }
    })
    const globeViewRef = useRef(globeView)
    const [panelOpen, setPanelOpen] = useState(() => {
        try { return localStorage.getItem(PANEL_KEY) !== 'false' } catch { return true }
    })
    const [loops, setLoops] = useState([])
    const [nowMs, setNowMs] = useState(0)
    const loopsRef = useRef([])
    const loopCityNamesRef = useRef(new Set())
    // The loops being pointed at, nearest first. Several can be at once where routes overlap on the globe.
    const [hoveredLoopIds, setHoveredLoopIds] = useState([])
    const hoveredLoopsRef = useRef(new Set())
    const hoverSourceRef = useRef('panel') // 'globe' or 'panel': only the globe scrolls the list
    const [loopsFade, loopsListRef] = useScrollFade({ top: 24, bottom: 36 })
    // Worked out fresh every render (a few hundred cities at most): purchasedCities is the same array all game long, with
    // each new city added to it, so a useMemo keyed on it kept the count from when the page first loaded
    const connectedCountryCount = new Set(purchasedCities.map(c => c.country)).size
    // The Active Loops list's edges fade where there's more of it to scroll to (components/useScrollFade.js)
    // 'shown', 'fading' (fading out after the last drag that counts) or 'gone'
    const [globeHint, setGlobeHint] = useState(() => (readGlobeDrags() < GLOBE_DRAGS_TO_HIDE_HINT ? 'shown' : 'gone'))
    // Turns the globe to face a loop; set up with the scene
    const focusLoopRef = useRef(null)
    // Global Events (utils/globalEvents.js): the ones on now (null before the feature opens), drawn as a pulsing ring under
    // each event city's flag. setEventMarkersRef redraws the rings (set up with the scene); focusCityRef turns the globe to a city
    const globalEventsRef = useRef(globalEvents)
    const setEventMarkersRef = useRef(null)
    const focusCityRef = useRef(null)
    const eventsKey = (globalEvents || []).map(e => `${e.city}:${e.start}`).join('|')
    useEffect(() => {
        globalEventsRef.current = globalEvents
        setEventMarkersRef.current?.(globalEvents || [])
    }, [eventsKey]) // eslint-disable-line react-hooks/exhaustive-deps
    // From the Global Events popup ({ city, nonce }): turn the globe to the city, then open its popup - the connected
    // city's own, or Connect for one that's unlocked. A locked city is just shown. Waits for the globe if it's still being built.
    useEffect(() => {
        if (!focusRequest?.city) return undefined
        const name = focusRequest.city
        let timer = null
        let tries = 0
        const go = () => {
            if (!focusCityRef.current?.(name)) { if (tries++ < 40) timer = setTimeout(go, 250); return }
            timer = setTimeout(() => {
                const owned = purchasedCitiesRef.current.find(c => c.name === name)
                const unlocked = (unlockedCitiesRef.current || []).find(c => c.name === name)
                if (owned) setSelectedGlobeCity(owned)
                else if (unlocked) setSelectedUnlockedCity(unlocked)
            }, 800)
        }
        go()
        return () => clearTimeout(timer)
    }, [focusRequest?.nonce]) // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const update = () => {
            // No point reading the schedule and recomputing the loops list while another tab is showing - this
            // keeps the background cost at zero, same as when this page used to fully unmount (see activeRef above).
            if (!activeRef.current) return
            const list = getActiveLoops(purchasedCitiesRef.current)
            const home = purchasedCitiesRef.current[0]
            loopsRef.current = list
            loopCityNamesRef.current = new Set([...(home ? [home.name] : []), ...list.flatMap(l => [l.from, l.to])])
            setLoops(list)
            setNowMs(Date.now())
        }
        const first = setTimeout(update, 0)
        const interval = setInterval(update, 1000)
        return () => { clearTimeout(first); clearInterval(interval) }
    }, [])

    const chooseView = (view) => {
        if (view === globeViewRef.current) return
        playClickSound2()
        globeViewRef.current = view
        setGlobeView(view)
        setHoveredCity(null)
        hoverLoops([])
        try { localStorage.setItem(VIEW_KEY, view) } catch { /* storage blocked, ignore */ }
    }

    const hoverLoops = (ids, source = 'panel') => {
        const same = ids.length === hoveredLoopsRef.current.size && ids.every(id => hoveredLoopsRef.current.has(id))
        hoverSourceRef.current = source
        if (same) return
        hoveredLoopsRef.current = new Set(ids)
        setHoveredLoopIds(ids)
    }

    // Pointing at a route on the globe brings its row into view, but only when none of the lit rows is showing already,
    // and only after a short pause so sweeping across the globe doesn't make the list jump about.
    useEffect(() => {
        if (hoverSourceRef.current !== 'globe' || hoveredLoopIds.length === 0) return
        const timer = setTimeout(() => {
            const list = loopsListRef.current
            if (!list) return
            const rows = hoveredLoopIds.map(id => list.querySelector(`[data-loop-id="${id}"]`)).filter(Boolean)
            if (rows.length === 0) return
            const view = list.getBoundingClientRect()
            const showing = rows.some(r => { const b = r.getBoundingClientRect(); return b.top >= view.top - 1 && b.bottom <= view.bottom + 1 })
            if (showing) return
            // The arc nearest the cursor, centred in the list (measured on screen: offsetTop counts from the whole panel)
            const box = rows[0].getBoundingClientRect()
            list.scrollTo({ top: list.scrollTop + (box.top - view.top) - list.clientHeight / 2 + box.height / 2, behavior: scrollBehavior() })
        }, 250)
        return () => clearTimeout(timer)
    }, [hoveredLoopIds, loopsListRef])

    useEffect(() => {
        purchasedCitiesRef.current = purchasedCities
        unlockedCitiesRef.current = unlockedCities
    }, [purchasedCities, unlockedCities, purchasedCities.length, unlockedCities?.length])

    useEffect(() => {
        disabledRef.current = disabled
        // A popup opening over the globe clears the hover panel (bug #80)
        if (disabled) { setHoveredCity(null); prevHoveredCity.current = null }
    }, [disabled])

    // HomePage.jsx — add this useEffect after the disabledRef sync effect (around line 79)

    useEffect(() => {
        const sprites = spritesRef.current
        if (!sprites.length) return
        const purchasedNames = new Set(purchasedCities.map(c => c.name))
        const unlockedNames = new Set((unlockedCities || []).map(c => c.name))

        sprites.forEach(sprite => {
            const { city } = sprite.userData
            const nowPurchased = purchasedNames.has(city.name)
            const nowUnlocked = unlockedNames.has(city.name)

            if (nowPurchased && !sprite.userData.isPurchased) {
                // Was unlocked/dimmed → full colour
                const flagCode = countryFlags[city.country]
                loadFlagTexture(flagSrc(flagCode), {}, (tex) => {
                    if (tex) { sprite.material.map = tex; sprite.material.needsUpdate = true }
                })
                sprite.material.color.set(1, 1, 1)
                sprite.material.needsUpdate = true
                sprite.userData.isPurchased = true
                sprite.userData.isUnlocked = true
            } else if (nowUnlocked && !sprite.userData.isUnlocked) {
                // Was grayscale → dimmed colour
                const flagCode = countryFlags[city.country]
                loadFlagTexture(flagSrc(flagCode), {}, (tex) => {
                    if (tex) { sprite.material.map = tex; sprite.material.needsUpdate = true }
                })
                sprite.material.color.set(0.1, 0.1, 0.1)
                sprite.material.needsUpdate = true
                sprite.userData.isUnlocked = true
            } else if (!nowPurchased && nowUnlocked && sprite.userData.isPurchased) {
                // Disconnected: it goes back to waiting on the Cities page, so it's dimmed again, hidden by the
                // Owned filter, and clicking it opens the unlocked-city card instead of the connected one
                sprite.material.color.set(0.1, 0.1, 0.1)
                sprite.material.needsUpdate = true
                sprite.userData.isPurchased = false
                sprite.userData.isUnlocked = true
            } else if (!nowPurchased && !nowUnlocked && !city.underConstruction && (sprite.userData.isUnlocked || sprite.userData.isPurchased)) {
                // No longer on offer (for example it was re-rolled away) → back to grayscale
                loadFlagTexture(flagSrc(countryFlags[city.country]), { grayscale: true }, (greyTex) => {
                    if (greyTex) { sprite.material.map = greyTex; sprite.material.needsUpdate = true }
                })
                sprite.material.color.set(1, 1, 1)
                sprite.userData.isUnlocked = false
                sprite.userData.isPurchased = false
            }
        })
    }, [purchasedCities, unlockedCities, purchasedCities.length, unlockedCities?.length])

    useEffect(() => {
        const mount = mountRef.current
        if (globeUnavailable) { onGlobeReady?.(); return }
        const width = mount.clientWidth
        const height = mount.clientHeight
        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0x0a0a1a)
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
        let camLon = 0, camLat = 0, camDist = 2.5
        // Open looking at the home city (aimed the same way focusLoopRef aims at a loop below), not at whatever side of the
        // world the camera's default angle happens to face (90 degrees West, the Americas)
        const homeCoords = cityCoordinates[purchasedCities[0]?.name]
        if (homeCoords) {
            const p = latLngToVector3(homeCoords.lat, homeCoords.lng, 1).normalize()
            camLon = THREE.MathUtils.radToDeg(Math.atan2(p.x, p.z))
            camLat = THREE.MathUtils.radToDeg(Math.asin(p.y))
        }

        // Globe zoom limits (globe radius = 1)
        const MIN_CAM_DIST = 1.25
        const MAX_CAM_DIST = 5

        function updateCamera() {
            // Kept within one turn: dragging round and round (or the idle spin) used to let it run into the thousands, and
            // the turn to a city below only measured the way round correctly from inside a turn or two of it - past that,
            // clicking a city sent the globe spinning extra times the wrong way before it settled
            camLon = ((camLon % 360) + 540) % 360 - 180
            const lon = THREE.MathUtils.degToRad(camLon)
            const lat = THREE.MathUtils.degToRad(camLat)
            camera.position.set(
                camDist * Math.cos(lat) * Math.sin(lon),
                camDist * Math.sin(lat),
                camDist * Math.cos(lat) * Math.cos(lon)
            )
            camera.lookAt(0, 0, 0)
        }
        updateCamera()

        let renderer
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true })
        } catch (err) {
            // WebGL looked available but still wouldn't start: the same fallback, a moment later
            console.warn('Hyperloop Empire: the 3D globe needs WebGL, which this browser could not start', err)
            setTimeout(() => { setGlobeUnavailable(true); setGlobeReady(true) }, 0)
            onGlobeReady?.()
            return
        }
        renderer.setSize(width, height)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        mount.appendChild(renderer.domElement)

        // See the comment on rebuildKey above - this is the actual recovery. preventDefault() tells the browser
        // we intend to handle the loss ourselves rather than leaving the canvas permanently dead; bumping
        // rebuildKey re-runs this whole effect, whose existing cleanup (below) already disposes the old
        // renderer/scene/textures cleanly before building fresh ones from scratch on a brand new canvas.
        const onContextLost = (event) => {
            event.preventDefault()
            setRebuildKey(k => k + 1)
        }
        renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

        const globeRadius = 1
        const textureLoader = new THREE.TextureLoader()
        const quality = getGlobeQuality()
        let dayUrl, nightUrl
        try {
            dayUrl = new URL(`../assets/misc/${quality}_earth_daymap.jpg`, import.meta.url).href
            nightUrl = new URL(`../assets/misc/${quality}_earth_nightmap.jpg`, import.meta.url).href
        } catch {
            dayUrl = 'https://unpkg.com/three-globe/example/img/earth-day.jpg'
            nightUrl = 'https://unpkg.com/three-globe/example/img/earth-night.jpg'
        }

        // The globe only says it's ready (which lets the Loading screen show "Ready") once everything it draws is prepared,
        // not just downloaded. On a first load (nothing cached yet), a high-quality globe used to do its heaviest work on
        // the first frames after the player clicked in - a black screen for several seconds:
        //   - the two pictures (16384x8192 each at 16K) are decoded and sent to the graphics card: image.decode() decodes
        //     them in the background, and initTexture uploads them here
        //   - every shader (globe, clouds, flags, glow...) is compiled the first time it's drawn - on Windows that is
        //     slow until the browser has cached it, which is why later loads were fine. compileAsync compiles them all
        //     now, in the background where the browser can; objects that are hidden right now (flags facing away, the
        //     clouds if they're off) are shown just for this so theirs are included too
        // All of it happens behind the Loading screen, which holds "Ready" until it's done.
        let loadedCount = 0
        // True while everything is shown for compiling: no frames are drawn then, so the hidden flags and clouds never
        // flash up (it only matters if the globe is ever rebuilt in view, after the graphics card resets)
        let warming = false
        const onTextureLoad = () => {
            loadedCount++
            if (loadedCount < 2) return
            const decode = img => (img && typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())
            // The star map too (8K and 16K globes), however long it takes: its shader is compiled below with the picture
            // in place, rather than again on the frame it first shows - which used to land in the fade into the game
            Promise.all([decode(dayTexture.image), decode(nightTexture.image), skyReady]).then(() => {
                if (disposed) return
                try { renderer.initTexture(dayTexture); renderer.initTexture(nightTexture) } catch { /* drawn on the first frame instead */ }
                const shown = []
                warming = true
                scene.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o) } })
                let compiled
                try { compiled = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera)) }
                catch { compiled = Promise.resolve() }
                // The clouds can be switched on while this runs (applyClouds, a moment after the globe is built): hiding
                // them again here left them off until the setting was toggled, so they're put back as the setting says
                return Promise.resolve(compiled).catch(() => {}).finally(() => {
                    shown.forEach(o => { o.visible = o === cloudMesh ? cloudsWanted : false })
                    warming = false
                })
            }).then(() => {
                if (disposed) return
                setGlobeReady(true)
                // Lets the Loading screen (built behind, not after, it - see App.jsx) know the globe itself is done
                onGlobeReady?.()
            })
        }

        // A picture that fails to load still counts, so the globe is always reported ready (the Loading and Construction
        // screens wait for it with no time limit)
        const dayTexture = textureLoader.load(dayUrl, onTextureLoad, undefined, onTextureLoad)
        const nightTexture = textureLoader.load(nightUrl, onTextureLoad, undefined, onTextureLoad)
        const maxAnisotropy = renderer.capabilities.getMaxAnisotropy()
        dayTexture.anisotropy = maxAnisotropy
        nightTexture.anisotropy = maxAnisotropy

        const nightMode = localStorage.getItem('globeNightMode') !== 'false'
        const globeMaterial = new THREE.ShaderMaterial({
            uniforms: {
                dayTexture: { value: dayTexture },
                nightTexture: { value: nightTexture },
                sunDirection: { value: getSunWorldPosition().normalize() },
                nightMode: { value: nightMode ? 1.0 : 0.0 },
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                void main() {
                    vUv = uv;
                    vNormal = normalize(normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D dayTexture;
                uniform sampler2D nightTexture;
                uniform vec3 sunDirection;
                uniform float nightMode;
                varying vec2 vUv;
                varying vec3 vNormal;
                void main() {
                    vec4 dayColor = texture2D(dayTexture, vUv);
                    // The textures as they are, the city lights and night ocean lifted, and a short dawn/dusk band: the
                    // vibrant look. (Gamma lifts and dusk dimming were tried and dulled it, so they're gone.)
                    vec4 nightColor = texture2D(nightTexture, vUv) * 1.8;
                    float cosAngle = dot(vNormal, sunDirection);
                    float blend = nightMode > 0.5 ? smoothstep(-0.22, 0.4, cosAngle) : 1.0;
                    gl_FragColor = mix(nightColor, dayColor, blend);
                }
            `,
        })

        const globe = new THREE.Mesh(
            new THREE.SphereGeometry(globeRadius, 64, 64),
            globeMaterial
        )
        scene.add(globe)
        globeMaterialRef.current = globeMaterial
        textureLoaderRef.current = textureLoader

        const atmosMaterial = new THREE.ShaderMaterial({
            vertexShader: `
                varying vec3 vNormal;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                void main() {
                    float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                    intensity = clamp(intensity, 0.0, 1.0);
                    gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
                }
            `,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
        })
        scene.add(new THREE.Mesh(new THREE.SphereGeometry(globeRadius * 1.1, 48, 48), atmosMaterial))

        // Soft drifting clouds just above the surface, lit by the same sun as the globe and faded over the night side.
        // Drawn in code the first time they're switched on (Settings -> Globe Clouds), so there is nothing to download.
        const cloudMaterial = new THREE.ShaderMaterial({
            uniforms: {
                cloudTexture: { value: null },
                sunDirection: globeMaterial.uniforms.sunDirection,
                nightMode: globeMaterial.uniforms.nightMode,
                fade: { value: 1.0 },
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vWorldNormal;
                void main() {
                    vUv = uv;
                    vWorldNormal = normalize(mat3(modelMatrix) * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D cloudTexture;
                uniform vec3 sunDirection;
                uniform float nightMode;
                uniform float fade;
                varying vec2 vUv;
                varying vec3 vWorldNormal;
                void main() {
                    float cover = texture2D(cloudTexture, vUv).a;
                    float lit = nightMode > 0.5 ? smoothstep(-0.15, 0.4, dot(vWorldNormal, sunDirection)) : 1.0;
                    // The live map is mostly very bright (thin haze reads mid-grey, and the cold polar regions near
                    // white), so only its brightest part becomes cloud: the haze drops away, and the detail inside the
                    // cloud banks (all in the top of the range) still shows as lighter and thinner patches.
                    float cloud = smoothstep(0.7, 1.0, cover);
                    // Towards the poles the map is guesswork (cold ground reads as cloud, and the project mirrors the
                    // missing caps in), which buried the top and bottom of the globe under white: thinned out there
                    float polar = mix(1.0, 0.4, smoothstep(0.82, 0.97, abs(vUv.y - 0.5) * 2.0));
                    // Faded out over the night side, so the dark oceans and city lights come through (a trace near dusk)
                    float alpha = cloud * 0.7 * polar * mix(0.06, 1.0, lit) * fade;
                    gl_FragColor = vec4(vec3(mix(0.55, 1.0, lit)), alpha);
                }
            `,
            transparent: true,
            depthWrite: false,
        })
        const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(globeRadius * 1.008, 64, 64), cloudMaterial)
        cloudMesh.visible = false
        cloudMesh.renderOrder = 1
        scene.add(cloudMesh)
        let cloudTexture = null
        let cloudSource = null   // 'generated' or 'live': which picture the texture holds now
        let liveToken = 0
        const setCloudCanvas = (canvas, source) => {
            const next = new THREE.CanvasTexture(canvas)
            next.wrapS = THREE.RepeatWrapping
            next.anisotropy = maxAnisotropy   // keeps the clouds sharp near the edge of the globe
            cloudMaterial.uniforms.cloudTexture.value = next
            cloudTexture?.dispose()
            cloudTexture = next
            cloudSource = source
        }
        // Real cloud cover when Settings -> Live Clouds is on; the generated layer is shown first and stays whenever
        // the live picture can't be had (blocked network, outage), so there's always something to see.
        // A failed download (a slow connection while the game loads, a blip) is tried again after 1, 2, 5 and 10 minutes,
        // rather than waiting three hours for the next refresh - it used to take switching the setting off and on
        const LIVE_RETRY_MS = [60000, 120000, 300000, 600000]
        let liveRetryTimer = null
        const tryLiveClouds = (attempt = 0) => {
            clearTimeout(liveRetryTimer)
            const token = ++liveToken
            loadLiveCloudCanvas({ '2k': 1024, '8k': 4096, '16k': 4096 }[getGlobeQuality()] || 2048).then(canvas => {
                if (disposedClouds || token !== liveToken || !getGlobeClouds() || !getGlobeLiveClouds()) return
                setCloudCanvas(canvas, 'live')
            }).catch(() => {
                // Keep what is showing, and try again in a while unless the setting has changed since
                if (disposedClouds || token !== liveToken || attempt >= LIVE_RETRY_MS.length) return
                liveRetryTimer = setTimeout(() => {
                    if (!disposedClouds && token === liveToken && getGlobeClouds() && getGlobeLiveClouds()) tryLiveClouds(attempt + 1)
                }, LIVE_RETRY_MS[attempt])
            })
        }
        const applyClouds = () => {
            if (disposedClouds) return
            cloudsWanted = getGlobeClouds()
            if (!cloudsWanted) { cloudMesh.visible = false; liveToken++; return }
            if (!cloudTexture) setCloudCanvas(makeCloudCanvas(getGlobeQuality() === '2k' ? 512 : 1024, getGlobeQuality() === '2k' ? 256 : 512), 'generated')
            cloudMesh.visible = true
            if (getGlobeLiveClouds()) tryLiveClouds()
            else {
                liveToken++
                if (cloudSource === 'live') setCloudCanvas(makeCloudCanvas(getGlobeQuality() === '2k' ? 512 : 1024, getGlobeQuality() === '2k' ? 256 : 512), 'generated')
            }
        }
        let disposedClouds = false
        // Whether the clouds should be showing, for the shader warm-up above to leave them as it found the setting
        let cloudsWanted = false
        cloudsApplyRef.current = applyClouds
        // After the first frames, so building the globe isn't held up by drawing them
        const cloudStartTimer = setTimeout(applyClouds, 400)
        // The picture changes every three hours, so a long session picks up the new one
        const cloudRefreshTimer = setInterval(() => { if (cloudMesh.visible && getGlobeLiveClouds()) tryLiveClouds() }, LIVE_CLOUD_REFRESH_MS)

        const sunInterval = setInterval(() => {
            globeMaterial.uniforms.sunDirection.value.copy(getSunWorldPosition().normalize())
        }, 60000)

        // Space behind the globe. On the 8K and 16K globes it is a real star map with the Milky Way, on a big sphere around
        // the scene seen from the inside: the camera orbits the globe, so dragging the globe turns the sky with it. On
        // the 2K globe (picked for weaker computers) it stays as these plain dots, which are also what shows while the
        // star map loads.
        const starPositions = makeStarPositions()
        const starGeo = new THREE.BufferGeometry()
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
        const starPoints = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 }))
        scene.add(starPoints)
        const skyMaterial = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, opacity: 0 })
        skyMaterial.color.setScalar(1.4)   // a little brighter than the picture itself, so the Milky Way shows on most screens
        const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 32), skyMaterial)
        // The middle of the star map (the bright core of the Milky Way) faces +X. It is turned to sit just beside the globe
        // as the camera first sees it (looking at the home city), clear of the globe's edge, with the band tipped
        // diagonally across the view rather than flat.
        const skyCore = camera.position.clone().normalize().negate().applyAxisAngle(camera.up, THREE.MathUtils.degToRad(34))
        sky.quaternion
            .setFromUnitVectors(new THREE.Vector3(1, 0, 0), skyCore)
            .premultiply(new THREE.Quaternion().setFromAxisAngle(skyCore, THREE.MathUtils.degToRad(-32)))
        sky.renderOrder = -1
        sky.visible = false
        scene.add(sky)
        let skyFadeStart = null
        let skyLoading = false
        // Settles once the star map is ready to draw (or failed, or isn't used): the globe's readiness waits for it above
        let skyReady = Promise.resolve()
        let skyDisposed = false   // set when the globe closes, so a star map that loads afterwards is let go
        const applySky = () => {
            if (getGlobeQuality() === '2k') {
                sky.visible = false
                starPoints.visible = true
                return
            }
            if (skyMaterial.map) {
                sky.visible = true
                starPoints.visible = skyMaterial.opacity < 1
                return
            }
            if (skyLoading) return
            skyLoading = true
            skyReady = new Promise(resolve => {
                textureLoader.load(starMapUrl, texture => {
                    // An 8192x4096 picture: decoded in the background and sent to the graphics card here, not on the
                    // first frame that draws it (a stall of up to a second or more on a slower computer)
                    const img = texture.image
                    const decoded = img && typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve()
                    decoded.then(() => {
                        skyLoading = false
                        if (skyDisposed) { texture.dispose(); resolve(); return }
                        texture.colorSpace = THREE.SRGBColorSpace
                        texture.anisotropy = maxAnisotropy
                        // Seen from inside the sphere the picture would be mirrored; this turns it the right way round
                        texture.wrapS = THREE.RepeatWrapping
                        texture.repeat.x = -1
                        try { renderer.initTexture(texture) } catch { /* sent on the first frame instead */ }
                        skyMaterial.map = texture
                        skyMaterial.needsUpdate = true
                        skyFadeStart = performance.now()
                        applySky()
                        resolve()
                    })
                }, undefined, () => { skyLoading = false; resolve() })   // not loaded: the dots stay
            })
        }
        skyApplyRef.current = applySky
        applySky()

        const sprites = []
        // Set when the globe closes, so a flag that finishes loading afterwards isn't attached to the disposed scene
        let disposed = false
        const purchasedNames = new Set(purchasedCitiesRef.current.map(c => c.name))
        const unlockedNames = new Set((unlockedCitiesRef.current || []).map(c => c.name))

        allCities.forEach(city => {
            if (city.continent === 'Antarctica' && !purchasedCitiesRef.current.some(c => c.name === city.name)) return;
            const coords = cityCoordinates[city.name]
            if (!coords) return
            const flagCode = countryFlags[city.country]
            if (!flagCode) return
            const isPurchased = purchasedNames.has(city.name)
            const isUnlocked = unlockedNames.has(city.name)
            const spritePos = latLngToVector3(coords.lat, coords.lng, globeRadius + 0.035)
            const surfaceNormal = latLngToVector3(coords.lat, coords.lng, 1)
            const flagUrl = flagSrc(flagCode)
            const spriteMat = new THREE.SpriteMaterial({
                map: null,
                transparent: true, depthTest: true, depthWrite: false,
            })
            if (isPurchased || isUnlocked) {
                loadFlagTexture(flagUrl, {}, (tex) => {
                    if (disposed) { tex?.dispose(); return }
                    if (tex) { spriteMat.map = tex; spriteMat.needsUpdate = true }
                })
            }
            if (!isPurchased && !isUnlocked) {
                loadFlagTexture(flagUrl, { grayscale: true }, (greyTex) => {
                    if (disposed) { greyTex?.dispose(); return }
                    if (greyTex) { spriteMat.map = greyTex; spriteMat.needsUpdate = true }
                })
            } else if (!isPurchased && isUnlocked) {
                spriteMat.color = new THREE.Color(0.1, 0.1, 0.1)
            }
            const sprite = new THREE.Sprite(spriteMat)
            sprite.position.copy(spritePos)
            sprite.scale.set(0.02, 0.013, 1)
            sprite.userData = { city, surfaceNormal, isPurchased, isUnlocked }
            scene.add(sprite)
            sprites.push(sprite)
        })
        spritesRef.current = sprites

        // ---- Global Events: a ring pulsing out from under each event city's flag, green for a boost and red for a cut ----
        const ringTexture = (() => {
            const c = document.createElement('canvas')
            c.width = c.height = 128
            const g = c.getContext('2d')
            g.strokeStyle = '#fff'
            g.lineWidth = 9
            g.shadowColor = '#fff'
            g.shadowBlur = 12
            g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); g.stroke()
            const t = new THREE.CanvasTexture(c)
            t.colorSpace = THREE.SRGBColorSpace
            return t
        })()
        const eventMarkers = []
        const spriteByName = new Map(sprites.map(sp => [sp.userData.city.name, sp]))
        setEventMarkersRef.current = (events) => {
            eventMarkers.splice(0).forEach(m => { scene.remove(m); m.material.dispose() })
            events.forEach((e, i) => {
                const coords = cityCoordinates[e.city]
                if (!coords) return
                const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture, color: e.city === purchasedCitiesRef.current[0]?.name ? 0xb8b0a8 : e.multiplier >= 1 ? goodColour() : 0xff5a4a, transparent: true, depthTest: true, depthWrite: false }))
                marker.position.copy(latLngToVector3(coords.lat, coords.lng, globeRadius + 0.03))
                marker.userData = { surfaceNormal: latLngToVector3(coords.lat, coords.lng, 1), phase: i / 7, city: e.city }
                scene.add(marker)
                eventMarkers.push(marker)
            })
        }
        setEventMarkersRef.current(globalEventsRef.current || [])
        // Turns the globe to face a city (the same easing as focusLoopRef below)
        focusCityRef.current = (name) => {
            const coords = cityCoordinates[name]
            if (!coords) return false
            const p = latLngToVector3(coords.lat, coords.lng, 1).normalize()
            camTarget = { lon: THREE.MathUtils.radToDeg(Math.atan2(p.x, p.z)), lat: THREE.MathUtils.radToDeg(Math.asin(p.y)) }
            return true
        }

        // ---- Active loops: an arc per route and a pod travelling along it ----
        const loopGroup = new THREE.Group()
        scene.add(loopGroup)
        // Loop-independent gradients for the pod's glow and trail - every pod tints the same canvas via
        // its own sprite/material colour, so one of each covers every loop rather than drawing a canvas
        // per loop. Safe to share: removeLoopObject below only calls material.dispose(), never
        // texture.dispose(), so a removed loop never takes this texture down with it.
        const podGlowTexture = (() => {
            const c = document.createElement('canvas'); c.width = c.height = 64
            const ctx = c.getContext('2d')
            const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
            g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)')
            ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64)
            return new THREE.CanvasTexture(c)
        })()
        const podTrailTexture = (() => {
            const c = document.createElement('canvas'); c.width = 64; c.height = 16
            const ctx = c.getContext('2d')
            const g = ctx.createLinearGradient(0, 0, 64, 0)
            g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff')
            ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 16)
            return new THREE.CanvasTexture(c)
        })()
        const loopObjects = new Map()
        let syncedLoops = null
        const removeLoopObject = (id) => {
            const o = loopObjects.get(id)
            loopGroup.remove(o.group)
            o.group.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose() })
            loopObjects.delete(id)
        }
        const syncLoops = () => {
            const list = loopsRef.current
            const ids = new Set(list.map(l => l.id))
            ;[...loopObjects.keys()].forEach(id => { if (!ids.has(id)) removeLoopObject(id) })
            list.forEach(loop => {
                if (loopObjects.has(loop.id)) { loopObjects.get(loop.id).loop = loop; return }
                const from = cityCoordinates[loop.from], to = cityCoordinates[loop.to]
                if (!from || !to) return
                const points = arcPoints(from, to)
                const curve = new THREE.CatmullRomCurve3(points)
                const group = new THREE.Group()
                // A dark underlay keeps white readable over bright land and cloud; the halo only shows when highlighted
                const under = new THREE.Mesh(routeTubeGeometry(curve, ROUTE_UNDER_RADIUS, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, vertexColors: true }))
                const line = new THREE.Mesh(routeTubeGeometry(curve, 0.0019, 8), new THREE.MeshBasicMaterial({ color: LOOP_WHITE, transparent: true, opacity: 0.8, depthWrite: false, vertexColors: true }))
                const halo = new THREE.Mesh(routeTubeGeometry(curve, ROUTE_HALO_RADIUS, 12), new THREE.MeshBasicMaterial({ color: loopColor(loop.kind), transparent: true, opacity: 0.3, depthWrite: false, vertexColors: true }))
                halo.visible = false
                // The shuttle: flat-faced and chamfered to a point at the nose, turned along the route.
                // The fill stays white (readable over bright land/cloud, same as before); the edges, a
                // glow and a short trail are tinted to the loop's colour - kind, and the equipped general
                // theme, via loopColor - so it reads as a pod going somewhere even before you hover it.
                const podGeo = makePodGeometry()
                const pod = new THREE.Mesh(podGeo, new THREE.MeshBasicMaterial({ color: LOOP_WHITE }))
                const podEdges = new THREE.LineSegments(new THREE.EdgesGeometry(podGeo), new THREE.LineBasicMaterial({ color: loopColor(loop.kind) }))
                pod.add(podEdges)
                const podGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: podGlowTexture, color: loopColor(loop.kind), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }))
                podGlow.scale.setScalar(0.034)
                pod.add(podGlow)
                const podTrailGeo = new THREE.PlaneGeometry(0.03, 0.009)
                podTrailGeo.rotateX(-Math.PI / 2) // lies flat; width along local X = forward/back, so the gradient's opaque edge sits at the pod and fades out behind it
                const podTrail = new THREE.Mesh(podTrailGeo, new THREE.MeshBasicMaterial({ map: podTrailTexture, color: loopColor(loop.kind), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
                podTrail.position.set(-0.026, 0, 0) // behind the pod, in its own local space - rides along for free, no extra per-frame placement
                pod.add(podTrail)
                // Arrows showing the way the loop is going, only while highlighted
                const arrows = Array.from({ length: ARROW_COUNT }, () => {
                    const a = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.02, 8), new THREE.MeshBasicMaterial({ color: loopColor(loop.kind) }))
                    a.visible = false
                    return a
                })
                group.add(under, line, halo, pod, ...arrows)
                loopGroup.add(group)
                loopObjects.set(loop.id, { group, under, line, halo, pod, podEdges, podGlow, podTrail, arrows, points, curve, loop })
            })
            syncedLoops = list
        }
        const UP = new THREE.Vector3(0, 1, 0)
        const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpU = new THREE.Vector3(), tmpM = new THREE.Matrix4()
        const placePods = () => {
            const now = Date.now()
            // Highlighted loops that have since arrived no longer dim the others
            const lit = new Set([...hoveredLoopsRef.current].filter(id => loopObjects.has(id)))
            const anyLit = lit.size > 0
            // Keeps the shuttles and arrows the same size on screen however far the globe is zoomed
            const zoom = camera.position.length() / 2.5
            loopObjects.forEach(o => {
                const { startTs, endTs } = o.loop
                const progress = Math.min(1, Math.max(0, (now - startTs) / Math.max(1, endTs - startTs)))
                const isLit = lit.has(o.loop.id)
                // Shuttle: on the arc, long side along the direction of travel, banked into the arc's own
                // climb/dive by following the curve's real tangent (see comment above) rather than staying
                // flat to the globe regardless of the route's slope.
                o.curve.getPointAt(progress, tmpA)
                o.curve.getTangentAt(progress, tmpB)
                tmpC.copy(tmpA).normalize()                 // away from the globe
                tmpS.crossVectors(tmpB, tmpC).normalize()   // across the route
                tmpU.crossVectors(tmpS, tmpB).normalize()   // the pod's own "up" - squared back to the now-tilted
                // forward direction above, so the basis below stays a clean rotation rather than a shear
                tmpM.makeBasis(tmpB, tmpU, tmpS)
                const podScale = zoom * (isLit ? 1.35 : 1)
                // tmpA sits ON the route's centreline, same as the tube meshes do - placing the pod there
                // directly buries its lower half inside whichever tube is currently showing. Lift it along
                // tmpC (straight away from the globe, not the pod's own now-tilted "up" above) by that tube's
                // own radius - under's slimmer one normally, halo's wider one once isLit swaps it in - plus
                // half the pod's own current height, so it rests on top of the route instead of clipping
                // through it. Using halo's (wider) radius even while only the slimmer under tube was showing
                // is what previously had it floating with a visible gap above the route.
                const tubeClearance = isLit ? ROUTE_HALO_RADIUS : ROUTE_UNDER_RADIUS
                o.pod.position.copy(tmpA).addScaledVector(tmpC, tubeClearance + (POD_HEIGHT / 2) * podScale)
                o.pod.quaternion.setFromRotationMatrix(tmpM)
                o.pod.scale.setScalar(podScale)
                const col = loopColor(o.loop.kind)
                o.pod.material.color.setHex(isLit ? col : LOOP_WHITE)
                o.line.material.color.setHex(isLit ? col : LOOP_WHITE)
                // Unlike the fill, the edges/glow/trail stay tinted whether or not the loop is highlighted -
                // that's the point (readable at a glance, not just on hover) - they just intensify when it is
                o.podEdges.material.color.setHex(col)
                o.podGlow.material.color.setHex(col)
                o.podGlow.material.opacity = isLit ? 0.7 : 0.4
                o.podTrail.material.color.setHex(col)
                o.podTrail.material.opacity = isLit ? 0.85 : 0.6
                // The halo (the wide tube shown while highlighted) and the arrows are built once, when the loop first appears,
                // and a loop can run for hours - so they have to follow the equipped theme here too, like everything above.
                // Otherwise a loop already running when the theme changed kept the old theme's halo and arrows until it ended.
                o.halo.material.color.setHex(col)
                o.line.material.opacity = anyLit ? (isLit ? 1 : 0.3) : 0.8
                o.under.material.opacity = anyLit && !isLit ? 0.12 : 0.35
                o.halo.visible = isLit
                o.group.renderOrder = isLit ? 2 : 1
                ;[o.under, o.line, o.halo, o.pod, o.podEdges, o.podGlow, o.podTrail].forEach(m => { m.renderOrder = isLit ? 3 : 1 })
                o.arrows.forEach((a, k) => {
                    a.material.color.setHex(col)
                    a.visible = isLit
                    if (!isLit) return
                    const t = ((k / ARROW_COUNT) + now / 9000) % 1   // drifts slowly the way the loop travels
                    o.curve.getPointAt(t, tmpA)
                    o.curve.getTangentAt(t, tmpB)
                    a.position.copy(tmpA)
                    a.quaternion.setFromUnitVectors(UP, tmpB)
                    a.scale.setScalar(zoom)
                })
            })
        }

        // Which routes the mouse is over: every arc within a few pixels, nearest first. Only the near side of the globe counts.
        const routesUnderMouse = (clientX, clientY, rect) => {
            const hits = []
            const cam = camera.position
            const px = new THREE.Vector3()
            loopObjects.forEach(o => {
                let best = Infinity, prevPt = null
                for (let i = 0; i < o.points.length; i++) {
                    const p = o.points[i]
                    if (p.dot(cam) < 1) { prevPt = null; continue }
                    px.copy(p).project(camera)
                    const pt = { x: (px.x + 1) / 2 * rect.width + rect.left, y: (1 - px.y) / 2 * rect.height + rect.top }
                    if (prevPt) {
                        const dx = pt.x - prevPt.x, dy = pt.y - prevPt.y
                        const len2 = dx * dx + dy * dy
                        const t = len2 ? Math.max(0, Math.min(1, ((clientX - prevPt.x) * dx + (clientY - prevPt.y) * dy) / len2)) : 0
                        best = Math.min(best, Math.hypot(clientX - (prevPt.x + t * dx), clientY - (prevPt.y + t * dy)))
                    } else {
                        best = Math.min(best, Math.hypot(clientX - pt.x, clientY - pt.y))
                    }
                    prevPt = pt
                }
                if (best <= ARC_HIT_PX) hits.push({ id: o.loop.id, d: best })
            })
            return hits.sort((a, b) => a.d - b.d).map(h => h.id)
        }

        // Turning to face a loop eases the camera round instead of jumping
        let camTarget = null
        focusLoopRef.current = (id) => {
            const o = loopObjects.get(id)
            if (!o) return
            const p = o.pod.position.clone().normalize()
            camTarget = { lon: THREE.MathUtils.radToDeg(Math.atan2(p.x, p.z)), lat: THREE.MathUtils.radToDeg(Math.asin(p.y)) }
        }
        const easeCamera = () => {
            if (!camTarget) return
            // The short way round (JavaScript's % keeps the sign, so the difference is brought into one turn first)
            const dLon = ((((camTarget.lon - camLon) % 360) + 540) % 360) - 180
            const dLat = camTarget.lat - camLat
            if (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05) { camTarget = null; return }
            camLon += dLon * 0.12
            camLat = Math.max(-85, Math.min(85, camLat + dLat * 0.12))
            updateCamera()
        }

        const raycaster = new THREE.Raycaster()
        raycaster.params.Sprite = { threshold: 0.05 }
        const mouse = new THREE.Vector2()
        let isDragging = false
        let prev = { x: 0, y: 0 }

        let mouseDownPos = { x: 0, y: 0 }
        // Mouse, touch and pen all arrive as pointer events (bug #80). Every finger or button currently
        // down is kept here so two fingers can pinch to zoom.
        const pointers = new Map()
        let pinchDist = 0
        let pinching = false
        let ignoreUntilAllUp = false // after a pinch, lifting the fingers must not count as a tap
        const pointerDistance = () => {
            const [a, b] = [...pointers.values()]
            return Math.hypot(a.x - b.x, a.y - b.y)
        }
        const onPointerDown = (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return
            camTarget = null // grabbing the globe stops it turning to a loop
            // A tap on a row (touch has no "leave") keeps its loop highlighted until the globe is touched
            if (hoveredLoopsRef.current.size) hoverLoops([])
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (pointers.size === 1) {
                isDragging = true
                prev = { x: e.clientX, y: e.clientY }
                mouseDownPos = { x: e.clientX, y: e.clientY }
            } else if (pointers.size === 2) {
                isDragging = false
                pinching = true
                ignoreUntilAllUp = true
                pinchDist = pointerDistance() || 1
            }
        }
        const onPointerMove = (e) => {
            // This listens on the whole window (not just the globe), so the mouse moving over any other page
            // would otherwise still raycast against the hidden globe every frame for nothing - the pointerdown
            // that would set isDragging/pointers can only happen on the globe itself, which can't receive it
            // while hidden, so there's nothing here worth doing until this tab is showing again.
            if (!activeRef.current) return
            if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (disabledRef.current) return
            if (pinching && pointers.size >= 2) {
                const d = pointerDistance() || 1
                camDist = THREE.MathUtils.clamp(
    camDist * (pinchDist / d),
    MIN_CAM_DIST,
    MAX_CAM_DIST
)
                pinchDist = d
                updateCamera()
                return
            }
            // Hover only means something with a mouse; a finger has no hover. Only over the globe itself: the panels
            // on top of it (the loops list, the view switch) must not light up flags hidden behind them.
            if (e.pointerType === 'mouse' && e.target !== renderer.domElement) {
                if (prevHoveredCity.current) { prevHoveredCity.current = null; setHoveredCity(null); mount.classList.remove('globe-over-flag') }
                if (hoverSourceRef.current === 'globe' && hoveredLoopsRef.current.size) hoverLoops([], 'globe')
            } else if (e.pointerType === 'mouse') {
                const rect = mount.getBoundingClientRect()
                mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
                mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
                raycaster.setFromCamera(mouse, camera)
                const visibleSprites = sprites.filter(s => s.visible)
                const hits = raycaster.intersectObjects(visibleSprites)
                const newHovered = hits.length > 0 ? hits[0].object.userData : null
                if (newHovered !== prevHoveredCity.current) {
                    if (newHovered) playHoverSound()
                    prevHoveredCity.current = newHovered
                    // A flag that opens something when clicked (a connected or unlocked city) shows the pointer
                    mount.classList.toggle('globe-over-flag', !!(newHovered && (newHovered.isPurchased || newHovered.isUnlocked)))
                }
                setHoveredCity(newHovered)
                // A flag under the mouse wins; otherwise any routes under it light up (not while dragging the globe)
                if (globeViewRef.current === 'loops' && !newHovered && !isDragging) {
                    const ids = routesUnderMouse(e.clientX, e.clientY, rect)
                    if (ids.length && !ids.some(id => hoveredLoopsRef.current.has(id))) playHoverSound()
                    hoverLoops(ids, 'globe')
                }
                else if (hoverSourceRef.current === 'globe') hoverLoops([], 'globe')
            }
            if (!isDragging) return
            camLon -= (e.clientX - prev.x) * 0.3
            camLat = Math.max(-85, Math.min(85, camLat + (e.clientY - prev.y) * 0.3))
            prev = { x: e.clientX, y: e.clientY }
            updateCamera()
        }
        const onPointerUp = (e) => {
            const startedOnGlobe = isDragging
            pointers.delete(e.pointerId)
            if (pointers.size < 2) pinching = false
            isDragging = false
            if (pointers.size === 0) {
                const wasPinch = ignoreUntilAllUp
                ignoreUntilAllUp = false
                if (wasPinch) return
            } else {
                return
            }
            if (!startedOnGlobe) return // the press began somewhere else (a button or popup), not on the globe
            if (disabledRef.current) return // don't let a click reach the globe while an overlay/modal has it disabled
            const dx = e.clientX - mouseDownPos.x
            const dy = e.clientY - mouseDownPos.y
            if (Math.sqrt(dx * dx + dy * dy) > (e.pointerType === 'mouse' ? 5 : 12)) { noteGlobeDrag(() => setGlobeHint(h => (h === 'shown' ? (reduceMotion() ? 'gone' : 'fading') : h))); return } // was a drag
            const rect = mount.getBoundingClientRect()
            const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1
            const my = -((e.clientY - rect.top) / rect.height) * 2 + 1
            raycaster.setFromCamera(new THREE.Vector2(mx, my), camera)
            const visibleSprites = sprites.filter(s => s.visible)
            const hits = raycaster.intersectObjects(visibleSprites)
            if (hits.length > 0) {
                const { city, isPurchased, isUnlocked } = hits[0].object.userData
                if (isPurchased) {
                    setSelectedGlobeCity(city)
                } else if (isUnlocked) {
                    setSelectedUnlockedCity(city)
                }
            }
        }
        const onPointerCancel = (e) => {
            pointers.delete(e.pointerId)
            if (pointers.size < 2) pinching = false
            if (pointers.size === 0) { isDragging = false; ignoreUntilAllUp = false }
        }
        const onWheel = (e) => {
         e.preventDefault()

         camDist = THREE.MathUtils.clamp(
        camDist + e.deltaY * 0.003,
        MIN_CAM_DIST,
        MAX_CAM_DIST
    )

    updateCamera()
}

        // Leaving the globe (off the window, say) lets go of any routes the mouse was over
        const onPointerLeave = (e) => { if (e.pointerType === 'mouse' && hoverSourceRef.current === 'globe' && hoveredLoopsRef.current.size) hoverLoops([], 'globe') }
        mount.addEventListener('pointerdown', onPointerDown)
        mount.addEventListener('pointerleave', onPointerLeave)
        window.addEventListener('pointermove', onPointerMove)
        window.addEventListener('pointerup', onPointerUp)
        window.addEventListener('pointercancel', onPointerCancel)
        mount.addEventListener('wheel', onWheel, { passive: false })

        // A soft round glow, drawn once and shared by every flag at the end of a highlighted route
        const glowTexture = (() => {
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 64
            const ctx = canvas.getContext('2d')
            const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
            g.addColorStop(0, 'rgba(255,255,255,0.9)')
            g.addColorStop(0.45, 'rgba(255,255,255,0.45)')
            g.addColorStop(1, 'rgba(255,255,255,0)')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, 64, 64)
            return new THREE.CanvasTexture(canvas)
        })()
        const flagGlows = new Map()

        const camPos = new THREE.Vector3()
        let animFrameId
        // Idle Globe Spin (utils/globeSpin.js): the last time the player touched the mouse, keyboard or screen anywhere
        let lastInputAt = performance.now()
        let lastFrameAt = performance.now()
        const noteInput = () => { lastInputAt = performance.now() }
        const INPUT_EVENTS = ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart']
        INPUT_EVENTS.forEach(ev => window.addEventListener(ev, noteInput, { passive: true }))
        // The Spin button's turn holds still for a moment after the globe itself is grabbed, let go of or scrolled
        let lastGlobeTouchAt = 0
        const noteGlobeTouch = () => { lastGlobeTouchAt = performance.now() }
        mount.addEventListener('pointerdown', noteGlobeTouch, { passive: true })
        mount.addEventListener('wheel', noteGlobeTouch, { passive: true })
        window.addEventListener('pointerup', noteGlobeTouch, { passive: true })
        const animate = () => {
            animFrameId = requestAnimationFrame(animate)
            const frameAt = performance.now()
            const frameSeconds = Math.min(0.1, (frameAt - lastFrameAt) / 1000)   // capped, so a hidden tab coming back doesn't jump
            lastFrameAt = frameAt
            // Paused while another tab is showing, rather than stopped: the loop keeps ticking (cheap - one
            // function call and a return) so it's instantly ready to resume, with nothing to reload, the moment
            // this tab is active again - that's the whole point of keeping this page mounted instead of rebuilding
            // the globe from scratch on every visit.
            if (!activeRef.current || warming) return
            easeCamera()
            // Nobody has touched anything for a while: turn slowly west to east (the camera goes the other way). Not while
            // it's easing to a city or loop, mid-drag, or with Reduce Motion on.
            // Or the Spin button is on: the same turn while the player uses the game, held while the pointer is over a
            // city or a loop and for a moment after the globe is grabbed or scrolled
            const idleSpin = frameAt - lastInputAt > GLOBE_SPIN_IDLE_MS && globeSpinOn()
            const liveSpinNow = liveSpinRef.current && !prevHoveredCity.current && hoveredLoopsRef.current.size === 0
                && frameAt - lastGlobeTouchAt > GLOBE_LIVE_SPIN_RESUME_MS
            if (!camTarget && pointers.size === 0 && (idleSpin || liveSpinNow) && !reduceMotion()) {
                camLon -= GLOBE_SPIN_DEG_PER_SEC * frameSeconds
                updateCamera()
            }
            // The star map fades in over the dots once it has loaded (straight in with Reduce Motion), then the dots go
            if (skyFadeStart !== null) {
                const t = reduceMotion() ? 1 : Math.min(1, (performance.now() - skyFadeStart) / 900)
                skyMaterial.opacity = t
                if (t >= 1) {
                    skyFadeStart = null
                    skyMaterial.transparent = false
                    skyMaterial.needsUpdate = true
                    starPoints.visible = !sky.visible
                }
            }
            if (cloudMesh.visible) {
                cloudMesh.rotation.y = performance.now() / 1000 * 0.0004
                // Fully faded out once zoomed in close (the camera sits 1.25 from the centre at the closest), so the
                // cities and routes underneath are never veiled; full strength from 2.2 outwards
                cloudMaterial.uniforms.fade.value = THREE.MathUtils.smoothstep(camera.position.length(), 1.55, 2.2)
                if (cloudMaterial.uniforms.fade.value < 0.01) cloudMaterial.uniforms.fade.value = 0
            }
            camPos.copy(camera.position).normalize()
            const loopsView = globeViewRef.current === 'loops'
            const loopCities = loopCityNamesRef.current
            // The two ends of every highlighted route glow gold
            // city -> glow colour: blue for an arrival's ends, gold if any lit departure touches the city too
            const litCities = new Map()
            if (loopsView) hoveredLoopsRef.current.forEach(id => {
                const o = loopObjects.get(id)
                if (!o) return
                const c = loopColor(o.loop.kind)
                ;[o.loop.from, o.loop.to].forEach(n => { if (litCities.get(n) !== arcColors.departure) litCities.set(n, c) })
            })
            sprites.forEach(sprite => {
                const facingCamera = sprite.userData.surfaceNormal.dot(camPos) > 0.1
                // Active Loops shows only the cities with a loop running (and home); Connections can hide unowned ones
                const shown = loopsView
                    ? loopCities.has(sprite.userData.city.name)
                    : showOwnedRef.current === 'owned' ? sprite.userData.isPurchased
                    : showOwnedRef.current === 'available' ? sprite.userData.isUnlocked && !sprite.userData.isPurchased && !sprite.userData.city.underConstruction
                    : true
                sprite.visible = facingCamera && shown
                const glowHex = litCities.get(sprite.userData.city.name)
                const lit = sprite.visible && glowHex !== undefined
                // The flag under the mouse grows a little, easing in and out
                const hovered = sprite.visible && prevHoveredCity.current === sprite.userData
                const k = (sprite.userData.hoverK || 0) + ((hovered ? 1 : 0) - (sprite.userData.hoverK || 0)) * 0.25
                sprite.userData.hoverK = k < 0.001 ? 0 : k
                const grow = 1 + 0.45 * sprite.userData.hoverK
                sprite.scale.set((lit ? 0.027 : 0.02) * grow, (lit ? 0.0175 : 0.013) * grow, 1)
                let glow = flagGlows.get(sprite)
                if (lit && !glow) {
                    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: glowHex, transparent: true, depthTest: true, depthWrite: false }))
                    glow.position.copy(sprite.position).multiplyScalar(0.999)   // just behind the flag
                    glow.scale.set(0.055, 0.045, 1)
                    scene.add(glow)
                    flagGlows.set(sprite, glow)
                }
                if (glow) { glow.visible = lit; if (lit) glow.material.color.setHex(glowHex) }
            })
            // Global Event rings: hidden on the far side of the globe and in the Active Loops view, and all of them with
            // Settings -> Global Event Rings off; they grow and fade out on a loop (still, with Reduce Motion)
            const ringNow = performance.now() / 1800
            const stillRings = reduceMotion()
            const ringsOn = globeEventRingsOn()
            eventMarkers.forEach(m => {
                // A ring shows only while its city's flag does, so the All / Owned only / Available to connect filter hides
                // it along with the flag (and the far side of the globe, and the Active Loops view, as before)
                const flag = spriteByName.get(m.userData.city)
                m.visible = ringsOn && !loopsView && (flag ? flag.visible : m.userData.surfaceNormal.dot(camPos) > 0.1)
                if (!m.visible) return
                const t = stillRings ? 0.45 : (ringNow + m.userData.phase) % 1
                const size = 0.035 + t * 0.06
                m.scale.set(size, size, 1)
                m.material.opacity = stillRings ? 0.85 : 0.95 * (1 - t)
            })
            loopGroup.visible = loopsView
            if (loopsView) {
                if (syncedLoops !== loopsRef.current) syncLoops()
                placePods()
            }
            renderer.render(scene, camera)
        }
        animate()

        const onResize = (w, h) => {
            // A size of 0 is always a transient mid-transition reading (a flex/vh container briefly collapses
            // while the browser is still resolving a layout change), never a real target size - acting on it
            // doesn't just render one bad frame, it's actively harmful: renderer.setSize() sets the canvas
            // element's own inline CSS width/height in pixels, and "0px" x "0px" sticks there, pinning the
            // canvas invisible, until something calls setSize() again with a real size. Skipping bad reads here
            // is what makes sure that always eventually happens (bug #201 - fullscreen showed a solid black
            // globe, every time, because the very first resize during the transition landed on a 0x0 read and
            // nothing ever corrected it afterwards).
            if (w <= 0 || h <= 0) return
            camera.aspect = w / h
            camera.updateProjectionMatrix()
            renderer.setSize(w, h)
        }
        // A ResizeObserver on the container itself replaces listening for window 'resize' (and, before that, also
        // 'fullscreenchange' - see bug #201 above): it reports the container's actual box size directly, for
        // every layout change regardless of cause (a window resize, entering/leaving fullscreen, a sidebar
        // opening), and keeps firing for as long as that size keeps changing - including the transition's last,
        // settled frame - rather than this having to guess which single DOM event to listen for and when, after
        // a transition, it's safe to trust the size it reports.
        const resizeObserver = new ResizeObserver(entries => {
            const { width, height } = entries[entries.length - 1].contentRect
            onResize(width, height)
        })
        resizeObserver.observe(mount)

        return () => {
            cancelAnimationFrame(animFrameId)
            skyDisposed = true
            skyApplyRef.current = null
            skyMaterial.map?.dispose()
            skyMaterial.dispose()
            sky.geometry.dispose()
            starGeo.dispose()
            clearInterval(sunInterval)
            clearTimeout(cloudStartTimer)
            clearInterval(cloudRefreshTimer)
            clearTimeout(liveRetryTimer)
            disposedClouds = true
            cloudsApplyRef.current = null
            cloudTexture?.dispose()
            cloudMaterial.dispose()
            cloudMesh.geometry.dispose()
            mount.removeEventListener('pointerdown', onPointerDown)
            INPUT_EVENTS.forEach(ev => window.removeEventListener(ev, noteInput))
            mount.removeEventListener('pointerdown', noteGlobeTouch)
            mount.removeEventListener('wheel', noteGlobeTouch)
            window.removeEventListener('pointerup', noteGlobeTouch)
            mount.removeEventListener('pointerleave', onPointerLeave)
            window.removeEventListener('pointermove', onPointerMove)
            window.removeEventListener('pointerup', onPointerUp)
            window.removeEventListener('pointercancel', onPointerCancel)
            mount.removeEventListener('wheel', onWheel)
            resizeObserver.disconnect()
            if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
            // Dispose the scene as well as the renderer. Three.js gives every sprite (the flags) one shared shape, and each
            // renderer that draws it leaves a listener on that shape; disposing it removes those listeners. Without this,
            // every visit to Home kept the old globe's renderer in memory, about 100 KB each (bug #183).
            disposed = true
            focusLoopRef.current = null
            focusCityRef.current = null
            setEventMarkersRef.current = null
            scene.traverse(obj => {
                obj.geometry?.dispose()
                const materials = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
                materials.forEach(m => { m.map?.dispose(); m.dispose() })
            })
            // Dispose whatever textures are live right now, not the ones this closure loaded at mount time - a
            // quality change (see the listener below) may have swapped them out for a different pair since.
            globeMaterial.uniforms.dayTexture.value.dispose()
            globeMaterial.uniforms.nightTexture.value.dispose()
            globeMaterialRef.current = null
            textureLoaderRef.current = null
            // Removed before forceContextLoss() below deliberately triggers the very 'webglcontextlost' event
            // onContextLost listens for - without this, a normal unmount (leaving Home, or the rebuild this
            // listener itself just caused) would queue a pointless extra rebuild on a component that's already
            // being torn down (or already mid-rebuild).
            renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
            renderer.forceContextLoss()
            renderer.dispose()
        }
    }, [rebuildKey])

    // Settings -> Globe Quality writes straight to localStorage and dispatches this event rather than triggering a
    // remount (the globe stays mounted for the whole session now - see the comment by activeRef above), so this is
    // what actually applies a quality change: swap the day/night textures on the live material in place, in both
    // directions (dropping back down from Max works the same way as stepping up).
    useEffect(() => {
        const onQualityChange = () => {
            const material = globeMaterialRef.current
            const loader = textureLoaderRef.current
            if (!material || !loader) return
            const quality = getGlobeQuality()
            let dayUrl, nightUrl
            try {
                dayUrl = new URL(`../assets/misc/${quality}_earth_daymap.jpg`, import.meta.url).href
                nightUrl = new URL(`../assets/misc/${quality}_earth_nightmap.jpg`, import.meta.url).href
            } catch {
                dayUrl = 'https://unpkg.com/three-globe/example/img/earth-day.jpg'
                nightUrl = 'https://unpkg.com/three-globe/example/img/earth-night.jpg'
            }
            const oldDayTexture = material.uniforms.dayTexture.value
            const oldNightTexture = material.uniforms.nightTexture.value
            const anisotropy = oldDayTexture.anisotropy
            const newDayTexture = loader.load(dayUrl)
            const newNightTexture = loader.load(nightUrl)
            newDayTexture.anisotropy = anisotropy
            newNightTexture.anisotropy = anisotropy
            material.uniforms.dayTexture.value = newDayTexture
            material.uniforms.nightTexture.value = newNightTexture
            oldDayTexture.dispose()
            oldNightTexture.dispose()
            skyApplyRef.current?.()   // the star map on 8K and 16K, the plain dots on 2K
        }
        window.addEventListener('globeQualityChange', onQualityChange)
        return () => window.removeEventListener('globeQualityChange', onQualityChange)
    }, [])

    // Same persisted-globe problem as quality above, for Settings -> Globe Night Mode: On/Off wrote to
    // localStorage and a bit of local SettingsPage state, but nothing ever pushed it onto the live
    // material's nightMode uniform, so toggling it had no visible effect once the globe stopped
    // remounting on every Home visit.
    useEffect(() => {
        const onNightModeChange = () => {
            const material = globeMaterialRef.current
            if (!material) return
            const nightMode = localStorage.getItem('globeNightMode') !== 'false'
            material.uniforms.nightMode.value = nightMode ? 1.0 : 0.0
        }
        window.addEventListener('globeNightModeChange', onNightModeChange)
        return () => window.removeEventListener('globeNightModeChange', onNightModeChange)
    }, [])

    // Settings -> Globe Clouds, pushed onto the live globe the same way as night mode above.
    useEffect(() => {
        const onCloudsChange = () => cloudsApplyRef.current?.()
        window.addEventListener('globeCloudsChange', onCloudsChange)
        return () => window.removeEventListener('globeCloudsChange', onCloudsChange)
    }, [])
    // Colour-Blind Friendly switched (Settings): redraw the event rings in the new "good" colour
    useEffect(() => {
        const onColourBlind = () => setEventMarkersRef.current?.(globalEventsRef.current || [])
        window.addEventListener(COLOUR_BLIND_EVENT, onColourBlind)
        return () => window.removeEventListener(COLOUR_BLIND_EVENT, onColourBlind)
    }, [])

    // The medal (Achievements) button is fixed to the bottom of the window, but the globe can sit lower than expected (a long
    // terminal name wraps onto more lines on a narrow window). Keep the controls column ending above the medal.
    const rightControlsRef = useRef(null)
    const globeHintRef = useRef(null)
    useEffect(() => {
        const fit = () => {
            const el = rightControlsRef.current
            // The "Drag to rotate" hint sits in the middle of the bar: on a narrow window (or with large text) it would run
            // into the controls at either end, so it's hidden while it would touch them
            const hint = globeHintRef.current
            if (hint && el) {
                hint.style.visibility = ''
                const h = hint.getBoundingClientRect()
                const left = el.parentElement?.querySelector('.globe-left-controls')?.getBoundingClientRect()
                const right = el.querySelector('.globe-controls-row')?.getBoundingClientRect()
                const clash = (r) => r && r.width > 0 && h.left < r.right + 12 && h.right > r.left - 12
                if (clash(left) || clash(right)) hint.style.visibility = 'hidden'
            }
            const box = el?.parentElement?.getBoundingClientRect()
            if (!box) return
            // Trophy: 110px up from the bottom of the window and --phone-btn-size tall (HyperLink.css), plus a little gap
            const size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--phone-btn-size')) || 78
            const trophyTop = window.innerHeight - (110 + size + 12)
            const bottom = `${Math.max(168 + (size - 78), Math.ceil(box.bottom - trophyTop))}px`
            if (el.style.bottom !== bottom) el.style.bottom = bottom
        }
        fit()
        // Re-checked every second too: the header can change height (an event banner, a renamed terminal) with no resize
        const id = setInterval(fit, 1000)
        window.addEventListener('resize', fit)
        return () => { clearInterval(id); window.removeEventListener('resize', fit) }
    }, [])

    return (
        <div className={`home-page${disabled ? ' home-page-disabled' : ''}`} style={{ pointerEvents: disabled ? 'none' : 'auto', display: active ? undefined : 'none' }}>
            <div className="globe-top-info">
                {globeHint !== 'gone' && (
                    <p
                        ref={globeHintRef}
                        className={`globe-hint${globeHint === 'fading' ? ' globe-hint-fading' : ''}`}
                        onTransitionEnd={() => setGlobeHint(h => (h === 'fading' ? 'gone' : h))}
                    >
                        Drag to rotate & scroll to zoom
                    </p>
                )}
            </div>
            {/* How many countries and cities are connected, as chips at the left end of the bar to balance the view controls
                at the right end. Either opens the Cities page. */}
            <div className="globe-left-controls">
                <button
                    className="globe-cities-chip"
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); onOpenCities?.() }}
                    aria-label={`${connectedCountryCount} ${connectedCountryCount === 1 ? 'country' : 'countries'} connected. Open the Cities page`}
                >
                    <img src={globeIcon} alt="" />
                    <span><strong>{connectedCountryCount}</strong> {connectedCountryCount === 1 ? 'country' : 'countries'} connected</span>
                </button>
                <button
                    className="globe-cities-chip"
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); onOpenCities?.() }}
                    aria-label={`${purchasedCitiesCount} ${purchasedCitiesCount === 1 ? 'city' : 'cities'} connected. Open the Cities page`}
                >
                    <img src={cityIcon} alt="" />
                    <span><strong>{purchasedCitiesCount}</strong> {purchasedCitiesCount === 1 ? 'city' : 'cities'} connected</span>
                </button>
            </div>
            <div className="globe-right-controls" ref={rightControlsRef}>
                <div className="globe-controls-row">
                {/* Always laid out, so nothing moves when the view changes; hidden in Active Loops, where it has no effect. It sits
                    first, so in Active Loops the gap it leaves is at the far end and Spin stays next to the view switch */}
                <button
                        className={`globe-toggle-btn ${showOwned === 'all' ? 'globe-toggle-active' : ''}`}
                        style={globeView === 'connections' ? undefined : { visibility: 'hidden' }}
                        tabIndex={globeView === 'connections' ? 0 : -1}
                        aria-hidden={globeView !== 'connections'}
                        onMouseEnter={() => playHoverSound()}
                        onClick={() => {
                            playClickSound2()
                            setShowOwned(prev => {
                                const next = GLOBE_CITY_FILTERS[(GLOBE_CITY_FILTERS.indexOf(prev) + 1) % GLOBE_CITY_FILTERS.length]
                                showOwnedRef.current = next
                                try { localStorage.setItem('globeCityFilter', next) } catch { /* storage blocked, ignore */ }
                                return next
                            })
                        }}
                    >
                        <img src={eyeIcon} alt="" className="globe-toggle-eye" aria-hidden="true" />
                        {GLOBE_CITY_FILTER_LABELS[showOwned]}
                    </button>
                {/* Spin: the globe turns slowly while you play (utils/globeSpin.js). Greyed out with Reduce Motion on, which
                    stops every spin */}
                {/* aria-disabled rather than disabled: a disabled button gets no mouse events, so its tooltip saying why
                    could never show */}
                <button
                    className={`globe-toggle-btn globe-spin-btn ${spinMode === 'on' && !reduceMotion() ? 'globe-toggle-active' : ''}`}
                    aria-disabled={reduceMotion()}
                    onMouseEnter={e => { if (!reduceMotion()) playHoverSound(); tip.enter(e, 'spin') }}
                    onMouseLeave={tip.leave}
                    onClick={() => {
                        if (reduceMotion()) return
                        playClickSound2()
                        setSpinMode(nextSpinMode(spinMode))   // tells the listener above, which updates the button and the ref
                    }}
                >
                    <img src={spinIcon} alt="" className="globe-toggle-eye globe-spin-icon" aria-hidden="true" />
                    {reduceMotion() ? 'Spin: Off' : SPIN_LABELS[spinMode]}
                    {tip.show('spin', reduceMotion() ? 'Reduce Motion is on in Settings, so the globe stays still' : SPIN_TIPS[spinMode])}
                </button>
                <div className="globe-view-switch" role="tablist" aria-label="Globe view">
                    <button
                        role="tab"
                        aria-selected={globeView === 'connections'}
                        className={`globe-view-btn ${globeView === 'connections' ? 'globe-view-btn-active' : ''}`}
                        onMouseEnter={() => { if (globeView !== 'connections') playHoverSound() }}
                        onClick={() => chooseView('connections')}
                    ><img src={connectionIcon} alt="" aria-hidden="true" className="globe-view-icon" draggable={false} />Connections</button>
                    <button
                        role="tab"
                        aria-selected={globeView === 'loops'}
                        className={`globe-view-btn ${globeView === 'loops' ? 'globe-view-btn-active' : ''}`}
                        onMouseEnter={() => { if (globeView !== 'loops') playHoverSound() }}
                        onClick={() => chooseView('loops')}
                    ><img src={loopIcon} alt="" aria-hidden="true" className="globe-view-icon" draggable={false} />Active Loops{loops.length > 0 && <span className="globe-view-count">{loops.length}</span>}</button>
                </div>
                </div>
                {globeView === 'loops' && (
                    <div className="loops-panel">
                        <button
                            className="loops-panel-header"
                            aria-expanded={panelOpen}
                            onMouseEnter={() => playHoverSound()}
                            onClick={() => {
                                playClickSound2()
                                setPanelOpen(prev => {
                                    try { localStorage.setItem(PANEL_KEY, String(!prev)) } catch { /* storage blocked, ignore */ }
                                    return !prev
                                })
                            }}
                        >
                            <span className={`loops-live-dot ${loops.length > 0 ? 'loops-live-dot-on' : ''}`} />
                            <span className="loops-panel-title">
                                {loops.length === 0 ? 'No loops running' : `${loops.length} ${loops.length === 1 ? 'loop' : 'loops'} running`}
                                {loops.length > 0 && (
                                    <span className="loops-panel-next">Next in: {loops[0].kind === 'arrival' ? loops[0].from : loops[0].to}, {formatClock(loops[0].endTs)}</span>
                                )}
                            </span>
                            <MaskIcon src={caretIcon} size="0.75em" turn={panelOpen ? 0 : -90} className="loops-panel-caret" />
                        </button>
                        {panelOpen && (
                            loops.length === 0 ? (
                                <p className="loops-empty">
                                    {purchasedCitiesCount <= 1
                                        ? 'Connect another city to start running loops.'
                                        : 'No loops are travelling right now. Check the Terminal Board for the next one.'}
                                </p>
                            ) : (
                                <>
                                <div className="loops-legend" aria-hidden="true">
                                    <span className="loops-legend-item loops-legend-departure">Departing</span>
                                    <span className="loops-legend-item loops-legend-arrival">Arriving</span>
                                </div>
                                <ul className="loops-list" ref={loopsFade} onMouseLeave={() => hoverLoops([])}>
                                    {loops.map(loop => {
                                        const progress = Math.min(100, Math.max(0, ((nowMs - loop.startTs) / Math.max(1, loop.endTs - loop.startTs)) * 100))
                                        const fromFlag = countryFlags[loop.fromCountry], toFlag = countryFlags[loop.toCountry]
                                        // A departure's prefix is the home terminal's own code (every departure shares it),
                                        // numbered from home's shared pool; an arrival's prefix is that city's own code,
                                        // with its own independent number - see loopCodes.js for the full rationale
                                        const code = loopCode(loop.kind === 'arrival' ? loop.from : loop.to, loop.kind, purchasedCities, terminalName, loop.loopNumber)
                                        // Distance still to go: the route's length, less the share of the trip already travelled
                                        const routeMiles = distanceMiles(loop.from, loop.to)
                                        const milesLeft = routeMiles === null ? null : routeMiles * (1 - progress / 100)
                                        return (
                                            <li
                                                key={loop.id}
                                                data-loop-id={loop.id}
                                                className={`loop-row loop-row-${loop.kind} ${hoveredLoopIds.includes(loop.id) ? 'loop-row-hovered' : ''}`}
                                                onMouseEnter={() => hoverLoops([loop.id])}
                                                onClick={() => { playClickSound2(); hoverLoops([loop.id]); focusLoopRef.current?.(loop.id) }}
                                            >
                                                <div className="loop-route">
                                                    {fromFlag && <img src={flagSrc(fromFlag)} alt="" className="loop-flag" />}
                                                    <span className="loop-city">{loop.from}</span>
                                                    <ArrowIcon className="loop-arrow" size="0.8em" />
                                                    {toFlag && <img src={flagSrc(toFlag)} alt="" className="loop-flag" />}
                                                    <span className="loop-city">{loop.to}</span>
                                                    <span className="loop-tag" onMouseEnter={e => tip.enter(e, `tag-${loop.id}`)} onMouseLeave={tip.leave}>{code}{tip.show(`tag-${loop.id}`, loop.kind === 'arrival' ? 'Arrival' : 'Departure')}</span>
                                                </div>
                                                <div className="loop-bar" style={{ '--p': progress / 100 }}><div className="loop-bar-fill" /></div>
                                                <div className="loop-eta">
                                                    {loop.delayed && <span className="loop-delayed">DELAYED · </span>}
                                                    Expected {formatClock(loop.endTs)} · {formatDuration(loop.endTs - nowMs)} left
                                                </div>
                                                <div className="loop-pax">{loop.passengers.toLocaleString('en-GB')} {loop.passengers === 1 ? 'passenger' : 'passengers'}{milesLeft !== null && <> · {formatDistance(milesLeft)} left</>}</div>
                                            </li>
                                        )
                                    })}
                                </ul>
                                </>
                            )
                        )}
                    </div>
                )}
            </div>
            {!globeReady && (
                <div className="globe-loading">
                    <p>Loading globe...</p>
                </div>
            )}
            {globeUnavailable && (
                <div className="globe-loading">
                    <p style={{ maxWidth: '420px', textAlign: 'center', lineHeight: 1.5, letterSpacing: '0.5px' }}>
                        The 3D globe can't be shown because WebGL (3D graphics) is turned off in this browser.
                        Everything else works from the tabs below. Turning on hardware acceleration in your
                        browser's settings usually brings it back.
                    </p>
                </div>
            )}
            <div ref={mountRef} className="globe-container" />
            {/* A connected city - the same popup as on the Cities page (components/ConnectedCityModal.jsx). No Disconnect
                here: that's on the Cities page. */}
            {selectedGlobeCity && economyManager && constructionManager && (
                <ConnectedCityModal
                    city={selectedGlobeCity}
                    economyManager={economyManager}
                    progressionManager={constructionManager.progressionManager}
                    onClose={() => setSelectedGlobeCity(null)}
                    onEnlarge={setEnlargedImage}
                    onSchedule={setScheduleCity}
                    onUpgradeLine={onUpgradeCityLine ? () => setShowLineUpgradeModal(true) : null}
                />
            )}
            {showLineUpgradeModal && selectedGlobeCity && constructionManager && (() => {
                const pm = constructionManager.progressionManager
                const info = pm.getCityLineUpgradeCostInfo(selectedGlobeCity)
                if (!info) return null
                return (
                    <LevelUpModal
                        tag="Upgrade line"
                        title={`Line to ${selectedGlobeCity.name}`}
                        info={info}
                        repDiscount={PrestigeManager.owns('goodStanding')}
                        balance={pm.balance}
                        reputation={pm.reputation}
                        onClose={() => setShowLineUpgradeModal(false)}
                        onUpgrade={() => {
                        // The real balance, not the on-screen one, which can be up to a second old (bug #170)
                        const canAfford = pm.balance >= info.cashCost && pm.reputation >= info.repCost
                        if (!canAfford || !onUpgradeCityLine?.(selectedGlobeCity)) { refuseForReputation(pm.reputation < info.repCost); return }
                        info.nextLevel === 10 ? playBigMomentSound() : playFarewellAcceptSound()
                        setShowLineUpgradeModal(false)
                        }}
                    />
                )
            })()}
            {scheduleCity && createPortal(
                <ScheduleModal
                    purchasedCities={purchasedCities}
                    terminalName={terminalName}
                    initialCity={scheduleCity}
                    onChange={() => { setTimetableTick(t => t + 1); onSave?.() }}
                    onClose={() => setScheduleCity(null)}
                />,
                document.body
            )}
            {enlargedImage && (
                <div className="modal-overlay" style={{ zIndex: 200 }} onClick={() => setEnlargedImage(null)}>
                    <img src={enlargedImage} alt="enlarged" onError={fallbackTo(thumbnailOf(enlargedImage, cityImages, cityThumbnails))} style={{ maxWidth: '90vw', maxHeight: '90vh', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '12px', border: '3px solid black' }} />
                </div>
            )}
            {selectedUnlockedCity && !purchasedCities.some(c => c.name === selectedUnlockedCity.name) && (
                constructionManager?.progressionManager?.citiesUnderConstruction?.some(c => c.name === selectedUnlockedCity.name) ? (
                    // Being connected: the same popup as the Cities page (components/UnderConstructionModal.jsx)
                    (() => {
                        const uc = constructionManager.progressionManager.citiesUnderConstruction.find(c => c.name === selectedUnlockedCity.name)
                        return (
                            <UnderConstructionModal
                                tag="Connecting"
                                name={selectedUnlockedCity.name}
                                image={cityImages[selectedUnlockedCity.name] || cityThumbnails[selectedUnlockedCity.name]}
                                fallback={cityThumbnails[selectedUnlockedCity.name]}
                                country={selectedUnlockedCity.country}
                                remaining={formatTime(constructionManager.timeManager.getTimeRemaining(uc.finishTime))}
                                skipCost={constructionManager.calculateSkipCost(uc)}
                                skipLabel="Connect instantly"
                                reputation={constructionManager.progressionManager.reputation}
                                onEnlarge={setEnlargedImage}
                                onClose={() => setSelectedUnlockedCity(null)}
                                onSkip={() => {
                                    // The real Reputation, not the figure on screen, which can be a second old (bug #170)
                                    if (!constructionManager.skipConstruction(uc)) { refuseForReputation(constructionManager.progressionManager.reputation < constructionManager.calculateSkipCost(uc)); return }
                                    playClickSound2(); playFarewellAcceptSound(); onConnectCity?.(); setSelectedUnlockedCity(null)
                                }}
                            />
                        )
                    })()
                ) : constructionManager ? (
                    // The same "Connect Kraków?" popup as the Cities page (components/ConnectCityModal.jsx)
                    <ConnectCityModal
                        city={selectedUnlockedCity}
                        cityEvent={economyManager?.getCityEvent(selectedUnlockedCity)}
                        // What it earns at most once scheduled: the same figure the Cities page shows on its card and popup
                        earnsPerHour={economyManager ? perHour(economyManager.withFoundersHall(economyManager.calculateCityIncome(selectedUnlockedCity))) : 0}
                        rewardStatus={cityRewardStatus(selectedUnlockedCity, constructionManager.progressionManager)}
                        cost={constructionManager.calculateTierConnectionCost(selectedUnlockedCity)}
                        repCost={constructionManager.calculateTierConnectionRepCost(selectedUnlockedCity)}
                        balance={balance}
                        reputation={constructionManager.progressionManager.reputation}
                        onClose={() => setSelectedUnlockedCity(null)}
                        onConnect={() => {
                            // The balance shown on screen refreshes once a second, so check the real one (bug #122).
                            // Can't afford it: only the cannot-afford sound, not a click as well (and the Reputation help
                            // when it's the Reputation that's short - only the Antarctic Peninsula costs any)
                            if (!constructionManager.canAffordConnection(selectedUnlockedCity)) {
                                if (constructionManager.progressionManager.balance >= constructionManager.calculateTierConnectionCost(selectedUnlockedCity)) refuseForReputation()
                                else playNotEnoughFundsSound()
                                return
                            }
                            playClickSound2()
                            constructionManager.startStationConstruction(selectedUnlockedCity)
                            if (constructionManager.progressionManager.citiesUnderConstruction.includes(selectedUnlockedCity)) {
                                playConstructionSound()
                                onConnectCity?.()
                            }
                            setSelectedUnlockedCity(null)
                        }}
                    />
                ) : null
            )}
            {hoveredCity && (() => {
                // The card for the flag under the mouse: what the city is to the player (connected, being connected,
                // unlocked, or still locked), and its fact once it's connected. Keyed by city, so it fades in afresh
                // for each one rather than snapping from one to the next.
                const { city, isPurchased, isUnlocked } = hoveredCity
                const connecting = !isPurchased && !!constructionManager?.progressionManager?.citiesUnderConstruction?.some(c => c.name === city.name)
                const known = isPurchased || isUnlocked || connecting
                const status = isPurchased ? ['connected', 'Connected'] : connecting ? ['connecting', 'Connecting'] : isUnlocked ? ['unlocked', 'Unlocked'] : ['locked', 'Locked']
                const flag = known && flagSrc(countryFlags[city.country])
                // A Global Event on in the city gives the card a faint green (boost) or red (cut) outline. Not in the
                // home terminal's city, where it changes nothing
                const outlineEvent = (globalEvents || []).find(e => e.city === city.name)
                const outline = outlineEvent && !economyManager?.isHomeCity(city)
                    ? (outlineEvent.multiplier >= 1 ? ' city-hover-panel-up' : ' city-hover-panel-down') : ''
                return (
                    <div className={`city-hover-panel${outline}`} key={city.name}>
                        <div className={`city-hover-photo${isPurchased ? '' : ' city-hover-photo-grey'}${known ? '' : ' city-hover-photo-locked'}`}>
                            <img
                                className="city-hover-image"
                                src={cityThumbnails[city.name] || cityImages[city.name]}
                                alt={known ? city.name : 'Unknown city'}
                            />
                            <span className={`city-hover-tag city-hover-tag-${status[0]}`}>
                                {status[1]}
                            </span>
                        </div>
                        <div className="city-hover-name">
                            {known ? city.name : <><img className="city-hover-lock" src={padlockIcon} alt="" />Locked city</>}
                        </div>
                        <div className="city-hover-detail">
                            {known
                                ? <>{flag && <img className="city-hover-flag" src={flag} alt="" />}{city.country} · {formatPopulation(city.population)}</>
                                : 'Rank up to unlock new cities'}
                        </div>
                        {(() => {
                            // A Global Event on in the city
                            const ev = (globalEvents || []).find(e => e.city === city.name)
                            // "Air Show (×1.5 income)": short, as the card is small. The home terminal earns nothing from it
                            const home = economyManager?.isHomeCity(city)
                            return ev && (
                                <div className={`city-hover-event ${home ? 'city-hover-event-none' : ev.multiplier >= 1 ? 'city-hover-event-up' : 'city-hover-event-down'}`}>
                                    {globalEventIcon(ev.type) && <img src={globalEventIcon(ev.type)} alt="" />}
                                    {ev.name} ({home ? 'no effect here' : `${formatEventEffect(ev.multiplier)} income`})
                                </div>
                            )
                        })()}
                        <div className="city-hover-divider"><span>DID YOU KNOW?</span></div>
                        <p className={`city-hover-fact${isPurchased ? '' : ' city-hover-fact-hidden'}`}>
                            {isPurchased
                                ? city.fact
                                : known ? 'Connect this city to reveal its fact!' : 'Unlock this city to reveal its fact!'}
                        </p>
                    </div>
                )
            })()}
        </div>
    )
}

export default HomePage