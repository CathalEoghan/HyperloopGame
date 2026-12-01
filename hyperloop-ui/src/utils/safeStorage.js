// When the browser's storage is full (or a privacy setting blocks writing), every localStorage.setItem throws.
// The game writes small things all over the place while it draws (the tab lock, schedules, Hyper-Link state, intro
// flags...), and one of those throwing during start-up sent the whole game to its error screen - whose "Reset game"
// button would then have deleted the player's save. None of those writes is essential: the game keeps everything in
// memory and rebuilds them, so a refused one is skipped instead.
//
// The save itself is the exception. It still throws, so the game can tell the player their progress isn't being
// kept (App's writeSaveSafely shows the warning and Export still hands over the live game).
//
// Imported first in main.jsx, so it is in place before anything else touches storage.

const SAVE_KEY = 'hyperloop_save'

try {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function setItem(key, value) {
        try {
            return original.call(this, key, value)
        } catch (err) {
            if (key === SAVE_KEY) throw err
            console.warn(`Hyperloop Empire: the browser refused to store "${key}"`, err)
        }
    }
} catch { /* no Storage at all: nothing to guard */ }

// With site data blocked altogether (cookies and site data switched off for the site), just reading window.localStorage
// throws, so the game crashed to its error screen before the terminal even opened. It runs from memory instead: nothing
// survives a reload, and the save itself still refuses (as above), so the game says its progress isn't being saved.
function memoryStorage() {
    const data = new Map()
    const api = {
        get length() { return data.size },
        key: (i) => [...data.keys()][i] ?? null,
        getItem: (key) => (data.has(String(key)) ? data.get(String(key)) : null),
        setItem(key, value) {
            if (String(key) === SAVE_KEY) throw new DOMException('Site data is blocked', 'SecurityError')
            data.set(String(key), String(value))
        },
        removeItem: (key) => { data.delete(String(key)) },
        clear: () => data.clear(),
    }
    // Like the real thing, the stored keys are its own properties, so Object.keys(localStorage) lists them
    return new Proxy(api, {
        get: (target, prop) => (prop in target ? target[prop] : data.get(prop)),
        ownKeys: () => [...data.keys()],
        getOwnPropertyDescriptor: (target, prop) => (data.has(prop) ? { value: data.get(prop), enumerable: true, configurable: true } : undefined),
        has: (target, prop) => prop in target || data.has(prop),
    })
}
for (const name of ['localStorage', 'sessionStorage']) {
    try {
        void window[name]
    } catch {
        try { Object.defineProperty(window, name, { configurable: true, enumerable: true, value: memoryStorage() }) } catch { /* can't be replaced */ }
    }
}
