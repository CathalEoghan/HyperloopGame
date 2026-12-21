// Global Events (utils/globalEvents.js): what can be happening in a city somewhere in the world. Each one multiplies that
// city's income only, for as long as it lasts (24 to 48 hours). A multiplier over 1 is a boost, under 1 a cut.
// The events are worked out from the time and picked from this list by position, the same for every player: so add new
// kinds on the end, never in between, and don't remove any (a name or multiplier can be changed freely). New kinds also
// need a line in GLOBAL_EVENT_ERAS below, or every event (the ones on now, and the past ones offline pay is priced at)
// would change kind the moment the update goes out.
import { PRESTIGE_VALUES } from '../../../Managers/PrestigeManager/prestigeUpgrades.js'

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
    { id: 'papalVisit', name: 'Papal Visit', multiplier: 2, max: 1 },   // there's only one Pope
    // Cuts
    { id: 'protests', name: 'Political Protests', multiplier: 0.75 },
    { id: 'naturalDisaster', name: 'Natural Disaster', multiplier: 0.75 },
    { id: 'socialUnrest', name: 'Social Unrest', multiplier: 0.5 },
    { id: 'transitStrikes', name: 'Transit Strikes', multiplier: 0.5 },
    { id: 'techOutage', name: 'Tech Outage', multiplier: 0.5 },
    { id: 'sicknessOutbreak', name: 'Sickness Outbreak', multiplier: 0.75 },
    { id: 'bombScare', name: 'Bomb Scare', multiplier: 0.8 },
    // Added December 2026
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
    // Added 14 December 2026, on from 17 December (see GLOBAL_EVENT_ERAS)
    { id: 'cyberattack', name: 'Cyberattack', multiplier: 0.5 },
    { id: 'hotelShortage', name: 'Hotel Shortage', multiplier: 0.8 },
    { id: 'stationRenovation', name: 'Station Renovations', multiplier: 0.75 },
    { id: 'touristTax', name: 'Tourist Tax', multiplier: 0.8 },
    // Added 16 December 2026, on from 20 December (see GLOBAL_EVENT_ERAS)
    { id: 'businessConference', name: 'Business Conference', multiplier: 2 },
    { id: 'rocketLaunch', name: 'Rocket Launch', multiplier: 1.5 },
    { id: 'motorShow', name: 'Motor Show', multiplier: 1.75 },
    { id: 'bookFair', name: 'Book Fair', multiplier: 1.75 },
    { id: 'manhunt', name: 'Manhunt', multiplier: 0.5 },                  // one person on the run
    { id: 'escapedConvicts', name: 'Escaped Convicts', multiplier: 0.6 },  // a group of them
    { id: 'viralHoax', name: 'Viral Hoax', multiplier: 0.8 },
    { id: 'flowerShow', name: 'Flower Show', multiplier: 1.5 },
    { id: 'currencyCrash', name: 'Currency Crash', multiplier: 0.75 },
    { id: 'powerCut', name: 'Power Cut', multiplier: 0.6 },
    { id: 'newMallOpening', name: 'New Mall Opening', multiplier: 1.5 },
    { id: 'newThemePark', name: 'New Theme Park', multiplier: 2 },
    // Added 21 December 2026, on from 24 December (see GLOBAL_EVENT_ERAS)
    { id: 'songContest', name: 'Song Contest', multiplier: 2 },
    { id: 'esportsChampionship', name: 'Esports Championship', multiplier: 2 },
    { id: 'hotAirBalloonFestival', name: 'Hot Air Balloon Festival', multiplier: 1.5 },
    { id: 'kiteFestival', name: 'Kite Festival', multiplier: 1.5 },
    { id: 'freeMuseumWeek', name: 'Free Museum Week', multiplier: 1.5 },
    { id: 'bedbugOutbreak', name: 'Bedbug Outbreak', multiplier: 0.6 },
    { id: 'waterShortage', name: 'Water Shortage', multiplier: 0.75 },
    { id: 'heavyFog', name: 'Heavy Fog', multiplier: 0.85 },
]

// How the events are picked, by when they start (utils/globalEvents.js). Events that started before a line's `from` keep
// the earlier line's rules, so a change here never alters an event already on (or already over). Each line has:
//   count   how many of the kinds above events can be (the first `count`): add kinds on the end of the list
//   events  how many events run at once (more can be added, never fewer)
//   coinFlip  each event is a boost or a cut on a coin flip, then a kind of that sort: a boost kind no more than `max` at
//           once (2 unless it says; Papal Visit 1), a cut any number of times (smog is everywhere). Without it, any kind
//           from the whole list, each kind once at a time.
// To change anything, add a line with a `from` at least three days after the update will be live. (Events last up to two
// days, and one ending after `from` can be nudged by a new one starting alongside it; so everything on, or already over,
// when the update arrives must end before `from`.) Lines go in time order.
export const GLOBAL_EVENT_ERAS = [
    // From the start (the schedule was redone on 13 December 2026, before anyone was relying on it): every kind above,
    // 25 events at once, half boosts and half cuts on average
    { from: 0, count: 33, events: 25, coinFlip: true },
    // From 17 December 2026: four more cuts (Cyberattack, Hotel Shortage, Station Renovations, Tourist Tax), so a cut isn't
    // so often one of the same few. Added on the 14th, so everything on when the update went out was over by then
    { from: Date.UTC(2026, 11, 17), count: 37, events: 25, coinFlip: true },
    // From 20 December 2026: seven more boosts (Business Conference, Rocket Launch, Motor Show, Book Fair, Flower Show,
    // New Mall Opening, New Theme Park) and five more cuts (Manhunt, Escaped Convicts, Viral Hoax, Currency Crash, Power
    // Cut). Added on the 16th, so everything on when the update went out is over by then
    { from: Date.UTC(2026, 11, 20), count: 49, events: 25, coinFlip: true },
    // From 24 December 2026: five more boosts (Song Contest, Esports Championship, Hot Air Balloon Festival, Kite Festival,
    // Free Museum Week) and three more cuts (Bedbug Outbreak, Water Shortage, Heavy Fog). Added on the 21st, so everything
    // on when the update went out is over by then
    { from: Date.UTC(2026, 11, 24), count: 57, events: 25, coinFlip: true },
]

// How many of a kind can be on at once under coinFlip: a boost twice (or its own max), a cut any number of times
export const maxAtOnce = (type) => type.max ?? (type.multiplier >= 1 ? 2 : Infinity)

export const GLOBAL_EVENT_BY_ID = Object.fromEntries(GLOBAL_EVENT_TYPES.map(t => [t.id, t]))

// How an event's effect is written: always as what the city's income is multiplied by, "×3" for a boost and "×0.75" for
// a cut, since a cut multiplies the whole income just as a boost does (the city's income breakdown writes it the same way)
export function formatEventEffect(multiplier) {
    return `×${String(+multiplier.toFixed(2))}`
}

// Local Promoters (a Layer 4 Prestige upgrade): what an event does in the player's cities with it. A boost gains
// PRESTIGE_VALUES.localPromotersBoost (x2 -> x2.5, x1.75 -> x2.25) and a cut loses half its bite, to the nearest 0.05 so it
// reads cleanly (x0.5 -> x0.75, x0.6 -> x0.8, x0.75 -> x0.9 rather than x0.875). App.jsx applies it wherever the player's
// own income or a city's effect is shown; the events themselves (the same for everyone) don't change.
export function promotedMultiplier(multiplier) {
    if (!Number.isFinite(multiplier)) return multiplier
    if (multiplier >= 1) return multiplier + PRESTIGE_VALUES.localPromotersBoost
    return Math.round((1 - (1 - multiplier) * PRESTIGE_VALUES.localPromotersCut) * 20) / 20
}
