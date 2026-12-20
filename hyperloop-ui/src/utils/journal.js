// The Journal (components/JournalModal.jsx): a record of every city and development the player has come across, kept for
// the life of the save - a retire keeps it (SaveManager's PRESTIGE_KEEP_KEYS), Delete Save clears it, and an exported save
// carries it.
//
// { cities: { name: { seen, connected } }, devs: { name: { seen, built } } } - each a time (ms) or missing:
//   seen       first offered or unlocked (it gets a place in the Journal, with its name)
//   connected  first connected (a city's full entry fills in)
//   built      first built (a development's or Prestige upgrade's full entry fills in)
// Countries aren't stored: a country is seen once any of its cities is, and filled in once any of them is connected.
export const JOURNAL_KEY = 'hyperloop_journal'

export function readJournal() {
    try {
        const j = JSON.parse(localStorage.getItem(JOURNAL_KEY))
        if (j && typeof j === 'object') return { cities: j.cities && typeof j.cities === 'object' ? j.cities : {}, devs: j.devs && typeof j.devs === 'object' ? j.devs : {} }
    } catch { /* unreadable: start again */ }
    return { cities: {}, devs: {} }
}

// Notes everything given that the Journal doesn't have yet, and says whether anything was new. Called from the game's tick
// (App.jsx), so it only writes when something has changed.
//   seenCities / connectedCities / seenDevs / builtDevs: lists of names
//   dates: { cities: { name: when connected }, devs: { name: when built } } - what the run itself remembers (ms or an ISO
//     string). A city or development from before the Journal existed would otherwise be dated the day it was first noted
//     here; with these it keeps its real date. An earlier date than the one noted always wins (it's still the first time).
export function syncJournal({ seenCities = [], connectedCities = [], seenDevs = [], builtDevs = [], dates = {} }, now = Date.now()) {
    const j = readJournal()
    let changed = false
    const when = (book, name) => {
        const raw = dates[book]?.[name]
        const t = typeof raw === 'number' ? raw : Date.parse(raw)
        return Number.isFinite(t) && t > 0 && t < now ? t : now
    }
    const mark = (book, name, field, at = now) => {
        const entry = book[name] || (book[name] = {})
        if (!entry.seen || entry.seen > at) { entry.seen = at; changed = true }
        if (field && (!entry[field] || entry[field] > at)) { entry[field] = at; changed = true }
    }
    seenCities.forEach(n => mark(j.cities, n, null))
    connectedCities.forEach(n => mark(j.cities, n, 'connected', when('cities', n)))
    seenDevs.forEach(n => mark(j.devs, n, null))
    builtDevs.forEach(n => mark(j.devs, n, 'built', when('devs', n)))
    if (changed) {
        try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(j)) } catch { /* storage full: try again next time */ }
    }
    return changed
}
