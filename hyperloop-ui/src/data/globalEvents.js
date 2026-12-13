// Global Events (utils/globalEvents.js): what can be happening in a city somewhere in the world. Each one multiplies that
// city's income only, for as long as it lasts (24 to 48 hours). A multiplier over 1 is a boost, under 1 a cut.
// The events are worked out from the time and picked from this list by position, the same for every player: so add new
// kinds on the end, never in between, and don't remove any (a name or multiplier can be changed freely). New kinds also
// need a line in GLOBAL_EVENT_ERAS below, or every event (the ones on now, and the past ones offline pay is priced at)
// would change kind the moment the update goes out.
export const GLOBAL_EVENT_TYPES = [
    // Boosts
    { id: 'royalWedding', name: 'Royal Wedding', multiplier: 1.5 },
    { id: 'superstarConcert', name: 'Superstar Concert', multiplier: 3 },
    { id: 'filmFestival', name: 'Film Festival', multiplier: 1.5 },
    { id: 'religiousFestival', name: 'Religious Festival', multiplier: 3 },
    { id: 'nerdConvention', name: 'Nerd Convention', multiplier: 2 },
    { id: 'fashionWeek', name: 'Fashion Week Opening', multiplier: 1.5 },
    { id: 'techFair', name: 'Tech Fair', multiplier: 2 },
    { id: 'marathon', name: 'International Marathon', multiplier: 2 },
    { id: 'streetCarnival', name: 'Street Carnival', multiplier: 2 },
    { id: 'musicFestival', name: 'Music Festival', multiplier: 2.5 },
    { id: 'filmAwards', name: 'Film Awards', multiplier: 1.5 },
    { id: 'royalCoronation', name: 'Royal Coronation', multiplier: 2 },
    { id: 'videoGameAwards', name: 'Video Game Awards', multiplier: 1.5 },
    { id: 'airShow', name: 'Air Show', multiplier: 1.5 },
    { id: 'summit', name: 'International Summit', multiplier: 1.5 },
    { id: 'papalVisit', name: 'Papal Visit', multiplier: 2 },
    // Cuts
    { id: 'protests', name: 'Political Protests', multiplier: 0.75 },
    { id: 'naturalDisaster', name: 'Natural Disaster', multiplier: 0.75 },
    { id: 'socialUnrest', name: 'Social Unrest', multiplier: 0.5 },
    { id: 'transitStrikes', name: 'Transit Strikes', multiplier: 0.5 },
    { id: 'techOutage', name: 'Tech Outage', multiplier: 0.5 },
    { id: 'sicknessOutbreak', name: 'Sickness Outbreak', multiplier: 0.75 },
    { id: 'bombScare', name: 'Bomb Scare', multiplier: 0.8 },
    // Added December 2026 (from 20 December: GLOBAL_EVENT_ERAS)
    { id: 'grandPrix', name: 'Grand Prix', multiplier: 2 },
    { id: 'sportsFinal', name: 'Sports Final', multiplier: 2.5 },
    { id: 'foodFestival', name: 'Food Festival', multiplier: 1.5 },
    { id: 'lightFestival', name: 'Light Festival', multiplier: 1.5 },
    { id: 'comedyFestival', name: 'Comedy Festival', multiplier: 1.5 },
    { id: 'chessChampionship', name: 'Chess Championship', multiplier: 1.5 },
    { id: 'majorRoadworks', name: 'Major Roadworks', multiplier: 0.8 },
    { id: 'fuelShortage', name: 'Fuel Shortage', multiplier: 0.75 },
    { id: 'travelAdvisory', name: 'Travel Advisory', multiplier: 0.5 },
    { id: 'smogAlert', name: 'Smog Alert', multiplier: 0.8 },
]

// How many of the kinds above events can be, by when they start. Events that started before a line's `from` keep
// being picked from the shorter list, so adding kinds never changes an event already on (or already over). To add more:
// put them on the end of the list, then add a line here with the new length and a `from` at least three days after the
// update will be live. (Events last up to two days, and one ending after `from` can be nudged to another kind by a new one
// starting alongside it; so everything on, or already over, when the update arrives must end before `from`.) Lines go in
// time order.
export const GLOBAL_EVENT_ERAS = [
    { from: 0, count: 23 },
    { from: Date.UTC(2026, 11, 20), count: 33 },
]

export const GLOBAL_EVENT_BY_ID = Object.fromEntries(GLOBAL_EVENT_TYPES.map(t => [t.id, t]))

// How an event's effect is written: "×3" for a boost, "-25%" for a cut
export function formatEventEffect(multiplier) {
    if (multiplier >= 1) return `×${Number.isInteger(multiplier) ? multiplier : multiplier.toFixed(1).replace(/\.0$/, '')}`
    return `-${Math.round((1 - multiplier) * 100)}%`
}
