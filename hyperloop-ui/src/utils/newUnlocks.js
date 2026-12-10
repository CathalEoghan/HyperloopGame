// "New" marks for cities and developments the player has unlocked but not looked at yet: a count on the Cities and
// Development tabs (BottomNav), and a NEW tag on each card that fades away once it's hovered, tapped or, on a touch
// screen, has been in view for a few seconds (components/NewTag.jsx).
//
// What's been seen is a list of names, "city:Rome" or "dev:Coffee Shop" (the same prefixes the Progress cards use, so a
// renamed city or development is brought up to date with the rest, see SIDE_NAME_LISTS in SaveManager.js). A save that
// has no list yet (one from before this, or a new run after a retire, which wipes it) counts everything already unlocked
// as seen (primeSeenUnlocks), so only what's unlocked from then on is new.
import { useSyncExternalStore } from 'react'

export const SEEN_UNLOCKS_KEY = 'hyperloop_seen_unlocks'
export const cityKey = name => `city:${name}`
export const devKey = name => `dev:${name}`

const listeners = new Set()
let cachedRaw
let cachedSet = null

// The seen names as a Set, or null when the save has none yet. The same Set comes back until the list changes, as
// useSyncExternalStore needs
function readSeen() {
    let raw = null
    try { raw = localStorage.getItem(SEEN_UNLOCKS_KEY) } catch { /* storage unavailable: nothing is new */ }
    if (raw === cachedRaw) return cachedSet
    cachedRaw = raw
    cachedSet = null
    try {
        const list = JSON.parse(raw)
        if (Array.isArray(list)) cachedSet = new Set(list.filter(n => typeof n === 'string'))
    } catch { /* unreadable: treated as none yet */ }
    return cachedSet
}

function writeSeen(set) {
    try { localStorage.setItem(SEEN_UNLOCKS_KEY, JSON.stringify([...set])) } catch { /* storage full: it stays new */ }
    listeners.forEach(listener => listener())
}

// For a save with no list yet: everything in names counts as seen
export function primeSeenUnlocks(names) {
    if (readSeen() === null) writeSeen(new Set(names))
}

export function markUnlockSeen(key) {
    const seen = readSeen()
    if (seen?.has(key)) return
    writeSeen(new Set([...(seen || []), key]))
}

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
// The seen names (or null before priming), redrawing whatever uses it when one is marked seen
export const useSeenUnlocks = () => useSyncExternalStore(subscribe, readSeen)

export const isNewUnlock = (seen, key) => !!seen && !seen.has(key)
