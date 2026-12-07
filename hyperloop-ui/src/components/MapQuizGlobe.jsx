import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { getGlobeQuality } from '../utils/globeQuality.js'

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

// The day picture at the player's globe quality, but no larger than 8K: this is a second copy of it, and 16K is too much
// memory to hold twice
function dayMapUrl() {
    const quality = getGlobeQuality() === '2k' ? '2k' : '8k'
    return new URL(`../assets/misc/${quality}_earth_daymap.jpg`, import.meta.url).href
}

// Close enough in to place a pin within a few kilometres, not so close that the picture is just a blur
const MIN_DIST = 1.12
const MAX_DIST = 3.2

// onFail: the globe can't be drawn here (no WebGL, or its picture won't load)
// hint: a line of how-to shown over the map (until the first pin is down), or null
// markers: for "Which pin is Madrid?", numbered pins to show from the start: [{ lat, lng, text, tone }], where tone is
// 'number' (before the answer), 'right', 'wrong' or 'faded'. `start.dist` sets how far out the view begins.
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
            renderer = new THREE.WebGLRenderer({ antialias: true })
        } catch {
            // No WebGL (switched off, or a very old graphics driver): nothing to draw on
            setState('failed')   // eslint-disable-line react-hooks/set-state-in-effect
            onFailRef.current?.()
            return undefined
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        mount.appendChild(renderer.domElement)
        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0x0a0a1a)
        const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100)

        const globeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff })
        const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), globeMaterial)
        scene.add(globe)
        // A thin blue rim, so the edge of the Earth reads against space
        scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.015, 64, 48), new THREE.MeshBasicMaterial({ color: 0x4a90e2, transparent: true, opacity: 0.18, side: THREE.BackSide })))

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
                new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }))
            scene.add(borders)
        }).catch(() => { /* no borders: the map still works without them */ })
        new THREE.TextureLoader().load(dayMapUrl(), texture => {
            if (disposed) { texture.dispose(); return }
            texture.colorSpace = THREE.SRGBColorSpace
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
            globeMaterial.map = texture
            globeMaterial.needsUpdate = true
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
        const truePin = makePin(0x2ecc71)
        let line = null
        // After the answer, each pin's name beside it on the map ("Seattle", "Your pin"), kept in place as the globe turns
        const makeLabel = (kind) => {
            const el = document.createElement('div')
            el.className = `pm-pin-label pm-pin-label-${kind}`
            el.style.display = 'none'
            mount.appendChild(el)
            return el
        }
        const labels = [{ pin: truePin, el: makeLabel('true') }, { pin: guessPin, el: makeLabel('guess') }]
        let labelsOn = false
        // The numbered pins, each with its label always on
        let markerPins = []
        const MARKER_COLOURS = { number: 0xf5a623, right: 0x2ecc71, wrong: 0xe53935, faded: 0x9a9a9a }
        const towardCamera = new THREE.Vector3()
        const placeLabels = () => {
            const w = mount.clientWidth, h = mount.clientHeight
            towardCamera.copy(camera.position).normalize()
            for (const { pin, el, always } of [...labels, ...markerPins]) {
                // Hidden round the back of the globe, or before the answer
                const shown = (labelsOn || always) && pin.visible && el.textContent && pin.position.clone().normalize().dot(towardCamera) > 0.2
                el.style.display = shown ? '' : 'none'
                if (!shown) continue
                const p = pin.position.clone().project(camera)
                el.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px)`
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
            showAnswer(target, g, instant) {
                labels[0].el.textContent = target.name || ''
                labels[1].el.textContent = g ? 'Your pin' : ''
                labelsOn = true
                truePin.visible = true
                truePin.position.copy(toVector(target.lat, target.lng, 1.0015))
                if (line) { scene.remove(line); line.geometry.dispose(); line = null }
                let to = { lat: target.lat, lng: target.lng, dist: 1.8 }
                if (g) {
                    const a = toVector(g.lat, g.lng), b = toVector(target.lat, target.lng)
                    const points = []
                    for (let i = 0; i <= 64; i++) points.push(a.clone().lerp(b, i / 64).normalize().multiplyScalar(1.002))
                    line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xffffff }))
                    scene.add(line)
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
            globeMaterial.map?.dispose()
            scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
            renderer.dispose()
            renderer.forceContextLoss()
            canvas.remove()
            labels.forEach(({ el }) => el.remove())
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
        if (reveal) apiRef.current?.showAnswer(reveal.target, reveal.guess, reveal.instant)
    }, [reveal])

    return (
        <div className="pm-globe" ref={mountRef}>
            {state === 'loading' && <div className="pm-globe-loading">Loading the map…</div>}
            {state === 'ready' && hint && <div className="pm-globe-hint">{hint}</div>}
            {state === 'failed' && <div className="pm-globe-loading pm-globe-failed">The map couldn't be shown on this device, so this question can only be skipped.</div>}
        </div>
    )
}
