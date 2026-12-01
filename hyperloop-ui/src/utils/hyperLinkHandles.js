// Handles for the passengers who post on Hyper-Link, made from their names the way people make them: "@tomludlow",
// "@tom_ludlow92", "@ludlowtom", "@realtomludlow". Letters, numbers and underscores only, like the Manager's own handle.
const HANDLE_MAX = 20
const squash = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')

const PATTERNS = [
    (f, l) => `${f}${l}`,
    (f, l) => `${f}_${l}`,
    (f, l, r) => `${f}${l}${two(r)}`,
    (f, l, r) => `${f}_${l}${two(r)}`,
    (f, l) => `${f[0]}${l}`,
    (f, l, r) => `${f[0]}${l}${two(r)}`,
    (f, l) => `${l}${f}`,
    (f, l) => `${f}${l}_`,
    (f, l, r) => `${f}${l}${year(r)}`,
    (f, l) => `its${f}${l}`,
    (f, l) => `real${f}${l}`,
    (f, l) => `${f}_${l[0]}`,
    (f, l, r) => `${f}${three(r)}`,
]
const two = (r) => String(Math.floor(r() * 100)).padStart(2, '0')
const three = (r) => String(100 + Math.floor(r() * 900))
// A birth year, as people put in handles: 1970-2006, written in full or as the last two digits
const year = (r) => { const y = 1970 + Math.floor(r() * 37); return r() < 0.5 ? String(y) : String(y).slice(2) }

// rnd: a function giving numbers in [0, 1) (Math.random for a new post, seededRandom(id) to remake one)
export function makeHandle(firstName, surname, rnd = Math.random) {
    const f = squash(firstName) || 'user'
    const l = squash(surname) || 'hyperlink'
    const pattern = PATTERNS[Math.floor(rnd() * PATTERNS.length)]
    let handle = pattern(f, l, rnd)
    // Too long for a handle: the first name and a number instead
    if (handle.length > HANDLE_MAX) handle = `${f.slice(0, HANDLE_MAX - 3)}${three(rnd)}`
    return `@${handle}`
}

// The same sequence of numbers for the same text, so an old post keeps the handle it was given
export function seededRandom(text) {
    let h = 2166136261
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
    return () => {
        h = Math.imul(h ^ (h >>> 15), 2246822507)
        h = Math.imul(h ^ (h >>> 13), 3266489909)
        h ^= h >>> 16
        return (h >>> 0) / 4294967296
    }
}
