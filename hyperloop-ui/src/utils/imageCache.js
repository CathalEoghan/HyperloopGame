// Starts downloading images so the browser has them cached before they're shown. Each Image
// object is only kept until its download finishes; after that the browser's own cache holds
// the file, so nothing stays in memory for the whole session (bug #89). Preloading the same src
// twice returns the same promise instead of starting a second download.
const cache = new Map()

export function preloadImage(src) {
    if (!src) return Promise.resolve()
    const existing = cache.get(src)
    if (existing) return existing
    const promise = new Promise(resolve => {
        const img = new Image()
        // A failed image still counts as settled, rather than hanging the whole batch on it.
        img.onload = img.onerror = () => resolve()
        img.src = src
    })
    cache.set(src, promise)
    return promise
}

// Resolves once every image has settled (loaded or failed). onProgress(loaded, total) fires as
// each one settles - in whatever order they actually finish, not list order - so a loading
// screen can show real progress instead of guessing with a timer.
export function preloadImages(srcs, onProgress) {
    const total = srcs.length
    if (total === 0) return Promise.resolve()
    let loaded = 0
    return Promise.all(srcs.map(src => preloadImage(src).then(() => {
        loaded++
        onProgress?.(loaded, total)
    })))
}
// Downloads a long list a few at a time, after the screen that matters is already showing, so a slow network
// isn't hit with every request at once and the game's own requests aren't stuck behind them.
export function preloadInBackground(srcs, concurrency = 4) {
    let next = 0
    const worker = async () => {
        while (next < srcs.length) await preloadImage(srcs[next++])
    }
    return Promise.all(Array.from({ length: Math.min(concurrency, srcs.length) }, worker))
}

// Downloads (if needed) and decodes images, so they paint the moment they're put on screen instead of a frame or two
// after: a popup that waits for this opens with every picture already in it (the welcome popup, OnboardingModal).
// Resolves once all have settled, a failure included; `timeoutMs` caps the wait, so a slow image never holds anything up.
export function decodeImages(srcs, timeoutMs = 1500) {
    const decodeOne = src => new Promise(resolve => {
        const img = new Image()
        img.src = src
        if (img.decode) img.decode().then(resolve, resolve)
        else { img.onload = img.onerror = resolve }
        decoded.push(img)
    })
    return Promise.race([Promise.all(srcs.map(decodeOne)), new Promise(r => setTimeout(r, timeoutMs))])
}
// Kept for the session: a decoded image only stays decoded (and instant to paint) while something holds on to it.
// Only the handful of small pictures passed to decodeImages, so this stays tiny.
const decoded = []
