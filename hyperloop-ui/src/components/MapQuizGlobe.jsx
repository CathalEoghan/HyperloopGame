import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

// The globe for the press conference's "Find <city> on the map!": a plain daylit Earth (no flags, routes, clouds or night side
// to give the answer away or hide it) with faint country borders to find your way by, turned by dragging and zoomed with the wheel or a pinch, close enough to place a
// pin within a few kilometres. A click drops the pin (onGuess); after the answer, `reveal` shows the real place and a line
// between the two, and turns the globe to show both.
//
// Its own small WebGL scene rather than the Home globe, so nothing on the Home screen needs hiding or putting back.

// The same mapping from latitude and longitude to a point on the globe as the Home globe uses, so the picture lines up
function toVector(lat, lng, radius = 1) {
    const phi = (90 - lat) * (Math.PI / 180)
    const theta = (lng + 180) * (Math.PI / 180)
    return new THREE.Vector3(-radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta))
}
function toLatLng(v) {
    const p = v.clone().normalize()
    const lat = 90 - Math.acos(THREE.MathUtils.clamp(p.y, -1, 1)) * (180 / Math.PI)
    let lng = Math.atan2(p.z, -p.x) * (180 / Math.PI) - 180
    if (lng < -180) lng += 360
    return { lat, lng }
}

// The day picture: utils/pressPreload.js (at most 8K, and downloaded with the rest of the press conference beforehand)
import { quizDayMapUrl as dayMapUrl } from '../utils/pressPreload.js'
import { goodColour, goodColourPale } from '../utils/colourBlind.js'

// The day picture's sea is one flat blue (30, 59, 117) everywhere, which looks like clip-art beside the photographic land. The
// globe's shader finds it by that colour and paints a deeper sea instead, lit from the upper left with a soft highlight, so
// the Earth reads as a sphere rather than a flat poster; the land gets the same light, and the edge a little atmosphere.
// The picture is used as it is stored (no colour conversion either way), so what goes in comes out the same.
const GLOBE_VERTEX = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
    }
`
const GLOBE_FRAGMENT = `
    uniform sampler2D map;
    uniform float hasMap;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vView);
        vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
        float ndl = max(dot(N, L), 0.0);
        vec3 c = hasMap > 0.5 ? texture2D(map, vUv).rgb : vec3(0.118, 0.231, 0.459);
        // How much this is the picture's flat sea colour (the coast blends, so it's a soft edge)
        float sea = 1.0 - smoothstep(0.035, 0.11, distance(c, vec3(0.118, 0.231, 0.459)));
        vec3 deep = vec3(0.020, 0.075, 0.170);
        vec3 lit = vec3(0.075, 0.235, 0.420);
        vec3 seaColour = mix(deep, lit, pow(ndl, 1.4));
        vec3 H = normalize(L + V);
        seaColour += vec3(0.55, 0.70, 0.85) * pow(max(dot(N, H), 0.0), 40.0) * 0.28;
        vec3 land = c * (0.68 + 0.42 * ndl);
        vec3 colour = mix(land, seaColour, sea);
        // The atmosphere: a pale blue haze towards the edge
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
        colour = mix(colour, vec3(0.50, 0.74, 1.0), rim * 0.55);
        gl_FragColor = vec4(colour, 1.0);
    }
`
// The glow just outside the edge
const HALO_VERTEX = `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
    }
`
const HALO_FRAGMENT = `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
        // Seen from inside (its back faces), so facing runs from -1 behind the Earth to 0 at the halo's own edge: brightest
        // against the Earth's edge, fading to nothing by the halo's
        float facing = -dot(normalize(vNormal), normalize(vView));
        float glow = pow(smoothstep(0.0, 0.34, facing), 2.2);
        gl_FragColor = vec4(0.42, 0.68, 1.0, glow * 0.55);
    }
`

// The point `km` away from (lat, lng) on bearing `deg`, for drawing the scoring rings round the answer
function pointAt(lat, lng, km, deg) {
    const rad = Math.PI / 180
    const d = km / 6371, b = deg * rad, la = lat * rad, lo = lng * rad
    const lat2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b))
    const lng2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(lat2))
    return { lat: lat2 / rad, lng: lng2 / rad }
}

// Close enough in to place a pin within a few kilometres, not so close that the picture is just a blur
const MIN_DIST = 1.12
const MAX_DIST = 3.2

// onFail: the globe can't be drawn here (no WebGL, or its picture won't load)
// hint: a line of how-to shown over the map (until the first pin is down), or null
// markers: for "Which pin is Madrid?", numbered pins to show from the start: [{ lat, lng, text, tone }], where tone is
// 'number' (before the answer), 'right', 'wrong' or 'faded'. `start.dist` sets how far out the view begins.
// reveal.rings: the scoring bands, drawn round the answer once it's shown: [{ km, label }] from closest out, with
// reveal.ringHit the one the pin landed in (or -1)
export default function MapQuizGlobe({ start, guess, reveal, onGuess, onReady, onFail, disabled = false, hint = null, markers = null }) {
    const mountRef = useRef(null)
    const apiRef = useRef(null)
    const [state, setState] = useState('loading')   // 'loading', 'ready' or 'failed'
    const onGuessRef = useRef(onGuess)
    const onReadyRef = useRef(onReady)
    const onFailRef = useRef(onFail)
    const disabledRef = useRef(disabled)
    useEffect(() => { onGuessRef.current = onGuess; onReadyRef.current = onReady; onFailRef.current = onFail; disabledRef.current = disabled })

    useEffect(() => {
        const mount = mountRef.current
        let renderer
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        } catch {
            // No WebGL (switched off, or a very old graphics driver): nothing to draw on
            setState('failed')   // eslint-disable-line react-hooks/set-state-in-effect
            onFailRef.current?.()
            return undefined
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        mount.appendChild(renderer.domElement)
        renderer.setClearColor(0x000000, 0)   // space is the frame's own background (DailyLoginModal.css), seen through
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100)

        const globeMaterial = new THREE.ShaderMaterial({
            uniforms: { map: { value: null }, hasMap: { value: 0 } },
            vertexShader: GLOBE_VERTEX,
            fragmentShader: GLOBE_FRAGMENT,
        })
        const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), globeMaterial)
        scene.add(globe)
        // A soft glow just outside the edge, so the Earth reads against space
        scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 48), new THREE.ShaderMaterial({
            vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        })))

        let disposed = false
        // Faint country borders (land borders only: the coastlines are on the picture), loaded only when the map question
        // comes up. data/countryBorders.json is Natural Earth's 1:50m borders, made by generate-country-borders.cjs.
        import('../data/countryBorders.json').then(({ default: lines }) => {
            if (disposed) return
            const points = []
            for (const line of lines) {
                for (let i = 0; i + 3 < line.length; i += 2) {
                    points.push(toVector(line[i + 1], line[i], 1.0008), toVector(line[i + 3], line[i + 2], 1.0008))
                }
            }
            const borders = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),
                new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 }))
            scene.add(borders)
        }).catch(() => { /* no borders: the map still works without them */ })
        new THREE.TextureLoader().load(dayMapUrl(), texture => {
            if (disposed) { texture.dispose(); return }
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
            globeMaterial.uniforms.map.value = texture
            globeMaterial.uniforms.hasMap.value = 1
            setState('ready')
            onReadyRef.current?.()
        }, undefined, () => {
            if (disposed) return
            setState('failed')
            onFailRef.current?.()
        })

        // The camera looks at the centre of the globe from above (lat, lng), `dist` from the centre (the globe is 1 across)
        const view = { lat: start.lat, lng: start.lng, dist: start.dist ?? 2.6 }
        let animation = null   // { from, to, startedAt, ms } while the camera glides to show the answer
        const place = () => {
            camera.position.copy(toVector(view.lat, view.lng, view.dist))
            camera.up.set(0, 1, 0)
            camera.lookAt(0, 0, 0)
        }
        place()

        // Pins: red where the player clicked, green where the city really is, and the line between them. They are kept
        // the same size on screen whatever the zoom.
        const pinGeometry = new THREE.SphereGeometry(1, 20, 14)
        const makePin = (color) => {
            const pin = new THREE.Mesh(pinGeometry, new THREE.MeshBasicMaterial({ color }))
            pin.visible = false
            scene.add(pin)
            return pin
        }
        const guessPin = makePin(0xe53935)
        const truePin = makePin(goodColour())
        // These two are drawn as proper map pins over the globe (below), so their meshes only mark the spot
        guessPin.material.visible = false
        truePin.material.visible = false
        const makePinEl = (kind) => {
            const el = document.createElement('div')
            el.className = `pm-pin pm-pin-${kind}`
            el.style.display = 'none'
            if (kind === 'guess') el.innerHTML = '<svg viewBox="0 0 28 38" width="28" height="38" aria-hidden="true"><path d="M14 37C14 37 2 22.5 2 13.5a12 12 0 0 1 24 0C26 22.5 14 37 14 37Z" fill="#e5393f" stroke="#fff" stroke-width="2.5"/><circle cx="14" cy="13.5" r="4.5" fill="#fff"/></svg>'
            mount.appendChild(el)
            return el
        }
        const pinEls = [{ pin: guessPin, el: makePinEl('guess') }, { pin: truePin, el: makePinEl('true') }]
        let line = null
        let arcDraw = null   // { count, startedAt, ms } while the arc between the pins draws itself
        let rings = []       // the scoring rings round the answer, and their labels
        // After the answer, each pin's name beside it on the map ("Seattle", "Your pin"), kept in place as the globe turns
        const makeLabel = (kind) => {
            const el = document.createElement('div')
            el.className = `pm-pin-label pm-pin-label-${kind}`
            el.style.display = 'none'
            mount.appendChild(el)
            return el
        }
        const labels = [{ pin: truePin, el: makeLabel('true') }, { pin: guessPin, el: makeLabel('guess') }]
        const ringLabel = (text, hit) => { const el = makeLabel(`ring${hit ? ' pm-pin-label-ring-hit' : ''}`); el.textContent = text; return el }
        let labelsOn = false
        // The numbered pins, each with its label always on
        let markerPins = []
        // A numbered pin takes the equipped theme's accent, like its label (DailyLoginModal.css .pm-pin-label-number)
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--ui-accent').trim()
        const MARKER_COLOURS = { number: /^#[0-9a-f]{6}$/i.test(accent) ? parseInt(accent.slice(1), 16) : 0xf5a623, right: goodColour(), wrong: 0xe53935, faded: 0x9a9a9a }
        const towardCamera = new THREE.Vector3()
        const placeLabels = () => {
            const w = mount.clientWidth, h = mount.clientHeight
            towardCamera.copy(camera.position).normalize()
            const onScreen = (v) => { const p = v.clone().project(camera); return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h } }
            for (const { pin, el, always } of [...labels, ...markerPins]) {
                // Hidden round the back of the globe, or before the answer
                const shown = (labelsOn || always) && pin.visible && el.textContent && pin.position.clone().normalize().dot(towardCamera) > 0.2
                el.style.display = shown ? '' : 'none'
                if (!shown) continue
                const p = onScreen(pin.position)
                el.style.transform = `translate(${p.x}px, ${p.y}px)`
            }
            for (const { pin, el } of pinEls) {
                const shown = pin.visible && pin.position.clone().normalize().dot(towardCamera) > 0.05
                el.style.display = shown ? '' : 'none'
                if (!shown) continue
                const p = onScreen(pin.position)
                el.style.transform = `translate(${p.x}px, ${p.y}px)`
            }
            // A ring's label sits at its top, shown only once the ring is big enough on screen to tell from the next one in
            if (rings.length) {
                const centre = onScreen(truePin.position)
                for (const ring of rings) {
                    const p = onScreen(ring.anchor)
                    const shown = ring.anchor.clone().normalize().dot(towardCamera) > 0.2 && Math.hypot(p.x - centre.x, p.y - centre.y) > 26
                    ring.el.style.display = shown ? '' : 'none'
                    if (shown) ring.el.style.transform = `translate(${p.x}px, ${p.y}px)`
                }
            }
        }

        const resize = () => {
            const w = mount.clientWidth, h = mount.clientHeight
            if (!w || !h) return
            renderer.setSize(w, h)
            camera.aspect = w / h
            camera.updateProjectionMatrix()
        }
        resize()
        const observer = new ResizeObserver(resize)
        observer.observe(mount)

        // Dragging turns the globe, more finely the closer in; the wheel and a pinch zoom
        const pointers = new Map()
        let downAt = null, moved = 0, pinchFrom = null
        const canvas = renderer.domElement
        canvas.style.touchAction = 'none'
        const degreesPerPixel = () => (view.dist - 1) * 0.11
        const onDown = (e) => {
            canvas.setPointerCapture?.(e.pointerId)
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (pointers.size === 1) { downAt = { x: e.clientX, y: e.clientY }; moved = 0 }
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()]
                pinchFrom = { gap: Math.hypot(a.x - b.x, a.y - b.y), dist: view.dist }
            }
        }
        const onMove = (e) => {
            const last = pointers.get(e.pointerId)
            if (!last) return
            const dx = e.clientX - last.x, dy = e.clientY - last.y
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (pointers.size === 2 && pinchFrom) {
                const [a, b] = [...pointers.values()]
                const gap = Math.hypot(a.x - b.x, a.y - b.y)
                view.dist = THREE.MathUtils.clamp(1 + (pinchFrom.dist - 1) * (pinchFrom.gap / Math.max(gap, 1)), MIN_DIST, MAX_DIST)
                moved = 99
                return
            }
            moved += Math.abs(dx) + Math.abs(dy)
            animation = null
            view.lng -= dx * degreesPerPixel()
            view.lat = THREE.MathUtils.clamp(view.lat + dy * degreesPerPixel(), -85, 85)
        }
        const raycaster = new THREE.Raycaster()
        const onUp = (e) => {
            pointers.delete(e.pointerId)
            if (pointers.size < 2) pinchFrom = null
            if (pointers.size > 0 || !downAt) return
            const wasClick = moved < 6
            downAt = null
            if (!wasClick || disabledRef.current) return
            const rect = canvas.getBoundingClientRect()
            const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
            raycaster.setFromCamera(ndc, camera)
            const hit = raycaster.intersectObject(globe)[0]
            if (hit) onGuessRef.current?.(toLatLng(hit.point))
        }
        const onWheel = (e) => {
            e.preventDefault()
            animation = null
            view.dist = THREE.MathUtils.clamp(1 + (view.dist - 1) * Math.exp(e.deltaY * 0.0012), MIN_DIST, MAX_DIST)
        }
        canvas.addEventListener('pointerdown', onDown)
        canvas.addEventListener('pointermove', onMove)
        canvas.addEventListener('pointerup', onUp)
        canvas.addEventListener('pointercancel', onUp)
        canvas.addEventListener('wheel', onWheel, { passive: false })

        let frame = 0
        const loop = () => {
            frame = requestAnimationFrame(loop)
            if (animation) {
                const k = Math.min(1, (performance.now() - animation.startedAt) / animation.ms)
                const ease = 1 - Math.pow(1 - k, 3)
                const { from, to } = animation
                view.lat = from.lat + (to.lat - from.lat) * ease
                view.lng = from.lng + (to.lng - from.lng) * ease
                view.dist = from.dist + (to.dist - from.dist) * ease
                if (k >= 1) animation = null
            }
            place()
            if (arcDraw && line) {
                const k = Math.min(1, Math.max(0, (performance.now() - arcDraw.startedAt) / arcDraw.ms))
                line.geometry.setDrawRange(0, Math.max(2, Math.round(arcDraw.count * (1 - Math.pow(1 - k, 2)))))
                if (k >= 1) arcDraw = null
            }
            const pinSize = (view.dist - 1) * 0.012 + 0.0008
            guessPin.scale.setScalar(pinSize)
            truePin.scale.setScalar(pinSize)
            for (const { pin } of markerPins) pin.scale.setScalar(pinSize * 1.3)
            renderer.render(scene, camera)
            placeLabels()
        }
        loop()

        apiRef.current = {
            setMarkers(list) {
                for (const { pin, el } of markerPins) { scene.remove(pin); pin.material.dispose(); el.remove() }
                markerPins = (list || []).map(m => {
                    const pin = makePin(MARKER_COLOURS[m.tone] ?? MARKER_COLOURS.number)
                    pin.visible = true
                    pin.position.copy(toVector(m.lat, m.lng, 1.0015))
                    const el = makeLabel(`marker pm-pin-label-${m.tone || 'number'}`)
                    el.textContent = m.text
                    return { pin, el, always: true }
                })
            },
            setGuess(g) {
                guessPin.visible = !!g
                if (g) guessPin.position.copy(toVector(g.lat, g.lng, 1.0015))
            },
            // Shows the real place, the line from the guess to it, and turns the globe to fit both in view
            showAnswer(target, g, instant, ringList = [], ringHit = -1) {
                labels[0].el.textContent = target.name || ''
                labels[1].el.textContent = g ? 'Your pin' : ''
                labelsOn = true
                truePin.visible = true
                truePin.position.copy(toVector(target.lat, target.lng, 1.0015))
                if (line) { scene.remove(line); line.geometry.dispose(); line = null }
                for (const ring of rings) { scene.remove(ring.line); ring.line.geometry.dispose(); ring.line.material.dispose(); ring.el.remove() }
                // The scoring rings round the answer, faint, with the one the pin landed in picked out
                rings = ringList.map(({ km, label }, i) => {
                    const points = []
                    for (let deg = 0; deg <= 360; deg += 3) { const q = pointAt(target.lat, target.lng, km, deg); points.push(toVector(q.lat, q.lng, 1.0012)) }
                    const hit = i === ringHit
                    const ringLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
                        new THREE.LineBasicMaterial({ color: hit ? goodColourPale() : 0xffffff, transparent: true, opacity: hit ? 0.9 : 0.28 }))
                    scene.add(ringLine)
                    const top = pointAt(target.lat, target.lng, km, 0)
                    return { line: ringLine, anchor: toVector(top.lat, top.lng, 1.0012), el: ringLabel(label, hit) }
                })
                let to = { lat: target.lat, lng: target.lng, dist: 1.8 }
                if (g) {
                    // An arc from the pin to the answer, lifted off the ground the further apart they are, that draws itself in
                    const a = toVector(g.lat, g.lng), b = toVector(target.lat, target.lng)
                    const lift = Math.min(0.12, a.angleTo(b) * 0.18)
                    const points = []
                    for (let i = 0; i <= 96; i++) { const t = i / 96; points.push(a.clone().lerp(b, t).normalize().multiplyScalar(1.002 + lift * Math.sin(Math.PI * t))) }
                    line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.012, gapSize: 0.008, transparent: true, opacity: 0.9 }))
                    line.computeLineDistances()
                    scene.add(line)
                    if (instant) arcDraw = null
                    else { line.geometry.setDrawRange(0, 2); arcDraw = { count: points.length, startedAt: performance.now() + 500, ms: 900 } }
                    const mid = toLatLng(a.clone().add(b))
                    const angle = a.angleTo(b)
                    to = { lat: mid.lat, lng: mid.lng, dist: THREE.MathUtils.clamp(1 + angle * 2.6, 1.35, MAX_DIST) }   // never so close that the area around can't be seen
                }
                // The shortest way round, not the long way across the date line
                let lng = to.lng
                while (lng - view.lng > 180) lng -= 360
                while (lng - view.lng < -180) lng += 360
                to.lng = lng
                if (instant) { Object.assign(view, to); animation = null }
                else animation = { from: { ...view }, to, startedAt: performance.now(), ms: 1200 }
            },
        }

        return () => {
            disposed = true
            cancelAnimationFrame(frame)
            observer.disconnect()
            canvas.removeEventListener('pointerdown', onDown)
            canvas.removeEventListener('pointermove', onMove)
            canvas.removeEventListener('pointerup', onUp)
            canvas.removeEventListener('pointercancel', onUp)
            canvas.removeEventListener('wheel', onWheel)
            globeMaterial.uniforms.map.value?.dispose()
            scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
            renderer.dispose()
            renderer.forceContextLoss()
            canvas.remove()
            labels.forEach(({ el }) => el.remove())
            pinEls.forEach(({ el }) => el.remove())
            rings.forEach(({ el }) => el.remove())
            markerPins.forEach(({ el }) => el.remove())
            apiRef.current = null
        }
        // `start` is only where the camera begins
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => { apiRef.current?.setGuess(guess) }, [guess])
    // Compared by what they show, so a new array with the same pins doesn't remake them every render
    const markersKey = JSON.stringify(markers)
    useEffect(() => { if (markers) apiRef.current?.setMarkers(markers) }, [markersKey])   // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (reveal) apiRef.current?.showAnswer(reveal.target, reveal.guess, reveal.instant, reveal.rings, reveal.ringHit)
    }, [reveal])

    return (
        <div className="pm-globe" ref={mountRef}>
            {state === 'loading' && <div className="pm-globe-loading">Loading the map…</div>}
            {state === 'ready' && hint && <div className="pm-globe-hint">{hint}</div>}
            {state === 'failed' && <div className="pm-globe-loading pm-globe-failed">The map couldn't be shown on this device, so this question can only be skipped.</div>}
        </div>
    )
}
