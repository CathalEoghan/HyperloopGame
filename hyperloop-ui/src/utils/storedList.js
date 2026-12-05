// A saved list that must be an array. Anything else (damaged text, a different kind of value, nothing saved) reads as
// an empty list, so a bad value in one of these small side keys can't stop the game from opening.
export function readStoredList(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key))
        return Array.isArray(value) ? value : []
    } catch {
        return []
    }
}

// When each Hyper-Link profile picture was last shown ({ "male_12": <ms>, ... }), kept for good rather than only while
// the posts stay in the feed (see App.jsx). Reads like readStoredList: anything damaged comes back empty, and only
// real times are kept.
export const PFP_SHOWN_KEY = 'hyperloop_hyperlink_pfp_shown'
export function readPfpShown() {
    try {
        const value = JSON.parse(localStorage.getItem(PFP_SHOWN_KEY))
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
        return Object.fromEntries(Object.entries(value).filter(([, t]) => Number.isFinite(t)))
    } catch {
        return {}
    }
}
