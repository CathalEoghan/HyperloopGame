// Which globe textures to load. A choice the player made in Settings always wins; without one the game picks by
// itself, and that is Max (the 16K pair, about 15.8 MB) on any computer whose graphics card can hold it. The 8K pair is
// 7.7 MB and the 2K pair 0.7 MB. Each is decoded into graphics memory - the 16K pair takes over a gigabyte there - so the
// lighter ones are kept for the devices that can't take it, not for ones that would merely load it a little slower.
export const GLOBE_QUALITY_KEY = 'globeQuality'

let autoChoice = null

// 'Auto' is Max (16K) when the graphics card can hold a 16384-pixel texture, and Ultra (8K) when it can only hold 8192.
// The exceptions:
// - Standard (2K): a phone or tablet (not enough graphics memory for the larger pairs), no WebGL, a software renderer, a
//   graphics card that can't hold an 8192-pixel texture, or data saver / a 2G or 3G connection turned on (Chrome only)
// - at most Ultra (8K): under 4 GB of memory (Chrome only), where the 16K pair alone would fill a third of it
// Auto used to drop to 2K for any Intel HD / UHD graphics, under 4 processor cores or a connection Chrome guessed at under
// 8 Mbps, which took plenty of computers that run Max well (most laptops among them) down to the lightest globe.
export function autoGlobeQuality() {
    if (autoChoice) return autoChoice
    let light = false
    let lowMemory = false
    let maxTextureSize = 0
    try {
        const nav = navigator
        const conn = nav.connection
        if (conn && (conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''))) light = true
        if (nav.deviceMemory && nav.deviceMemory < 4) lowMemory = true
        if (/Android|iPhone|iPad|iPod|Mobi/i.test(nav.userAgent || '')) light = true

        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
        if (!gl) {
            light = true
        } else {
            maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE)
            if (maxTextureSize < 8192) light = true
            const info = gl.getExtension('WEBGL_debug_renderer_info')
            const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
            if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) light = true
            gl.getExtension('WEBGL_lose_context')?.loseContext()
        }
    } catch { light = true }   // can't tell: the light one is the safe choice
    autoChoice = light ? '2k' : (maxTextureSize >= 16384 && !lowMemory ? '16k' : '8k')
    return autoChoice
}

// The player's saved choice ('2k', '8k' or '16k'), or null while they're on Auto
export function savedGlobeQuality() {
    try {
        const saved = localStorage.getItem(GLOBE_QUALITY_KEY)
        return saved === '2k' || saved === '8k' || saved === '16k' ? saved : null
    } catch { return null }
}

export function getGlobeQuality() {
    return savedGlobeQuality() || autoGlobeQuality()
}

// Settings -> Globe Clouds. Without a saved choice it is on, except for the light 2K setting that phones and the like get.
export const GLOBE_CLOUDS_KEY = 'globeClouds'
export function getGlobeClouds() {
    try {
        const saved = localStorage.getItem(GLOBE_CLOUDS_KEY)
        if (saved === 'true') return true
        if (saved === 'false') return false
    } catch { /* storage unavailable */ }
    return getGlobeQuality() !== '2k'
}

// Settings -> Live Clouds: use the real, three-hourly cloud picture instead of the generated one. On unless the
// player turned it off, except on the light 2K setting or a data-saver / slow connection, where it stays off.
export const GLOBE_LIVE_CLOUDS_KEY = 'globeLiveClouds'
export function getGlobeLiveClouds() {
    try {
        const saved = localStorage.getItem(GLOBE_LIVE_CLOUDS_KEY)
        if (saved === 'true') return true
        if (saved === 'false') return false
    } catch { /* storage unavailable */ }
    try {
        const conn = navigator.connection
        if (conn && (conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''))) return false
    } catch { /* ignore */ }
    return getGlobeQuality() !== '2k'
}
