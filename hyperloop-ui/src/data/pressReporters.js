// The journalists at the daily press conference (components/PressMeeting.jsx). A reporter asks something about the network,
// in their own words, and the quiz question under it is the bit of world knowledge you need to answer them well: "Has the loop
// decided to expand further into the Northern Hemisphere? What's the plan for Asunción?" comes down to "Asunción is in the
// Northern Hemisphere. True or false?". So a line only ever names what its question already shows on screen (the country in
// "Which of these cities is in India?", never the answer city).
//
// Each question type has its own lines, picked at random when the day's press conference is made (utils/pressMeeting.js) and
// saved with it. Placeholders, filled from the question:
//   {city}        the city the question names (hemisphere, closest, which country, pins, map)
//   {other}       the second city, in "Lima has more people than Quito"
//   {country}     the country it names ("India", "the United States"), so never at the start of a line
//   {continent}   "Europe", "South America"
//   {hemisphere}  "Northern" or "Southern"
//   {direction}   "north", "south", "east" or "west"; {directionly} is "northerly" and so on

// Invented people at invented outlets
export const REPORTERS = [
    { name: 'Priya Shah', outlet: 'The Daily Loop' },
    { name: 'Tom Okafor', outlet: 'Hyperloop Herald' },
    { name: 'Elena Marsh', outlet: 'Transit Times' },
    { name: 'Kenji Watanabe', outlet: 'The Morning Platform' },
    { name: 'Siobhán Doyle', outlet: 'Terminal Tribune' },
    { name: 'Marcus Bell', outlet: 'Network Weekly' },
    { name: 'Amara Nwosu', outlet: 'Capsule News' },
    { name: 'Lucía Ortega', outlet: 'The Global Gazette' },
    { name: 'Hannah Kowalski', outlet: 'The Daily Loop' },
    { name: 'Omar Haddad', outlet: 'Transit Times' },
    { name: 'Grace Liu', outlet: 'The Morning Platform' },
    { name: 'Felix Brandt', outlet: 'Hyperloop Herald' },
]

export const REPORTER_LINES = {
    // "Asunción is in the Northern Hemisphere. True or false?"
    hemisphereTrueFalse: [
        'Has the loop decided to expand further into the {hemisphere} Hemisphere? What is the plan for {city}?',
        'Your {hemisphere} Hemisphere routes are booming. Does {city} count towards that?',
        "Critics say you've neglected the {hemisphere} Hemisphere. Isn't {city} proof they're wrong?",
    ],
    // "Which of these cities is in Europe?"
    continent: [
        'Your {continent} expansion has been the talk of the town. Which of these destinations is actually part of it?',
        'Passengers want more loops in {continent}. Which of these cities would you point them to?',
        "A rival claims you've never served {continent}. Can you name a city there?",
    ],
    // "Which of these cities is in the Southern Hemisphere?"
    hemisphereChoice: [
        'You promised more loops in the {hemisphere} Hemisphere. Which of these destinations keeps that promise?',
        'Our readers are after some {hemisphere} Hemisphere sunshine. Where should they go?',
        'Which of these would count as one of your {hemisphere} Hemisphere routes?',
    ],
    // "Which of these cities is in India?"
    country: [
        'Is the network ready for a big push into {country}? Where would you start?',
        'Readers in {country} feel left out. Which of these cities can they look forward to?',
        "There are rumours of a new route into {country}. Which city is it?",
    ],
    // "Which of these cities isn't in Germany?"
    notInCountry: [
        "Your new campaign lists four cities in {country}. Isn't one of them in the wrong country?",
        'A leaked brochure says all of these are in {country}. Can you spot the mistake?',
        'Are you sure every one of your {country} routes is really in {country}?',
    ],
    // "What city is pictured?"
    photo: [
        'A reader sent in this photo of one of your destinations. Can you confirm which city it is?',
        'This picture has been all over Hyper-Link this morning. Where was it taken?',
        'Our photographer came back from a loop with this. Do you recognise it?',
    ],
    // "Which flag matches this city?"
    cityFlag: [
        "Passengers want to decorate this destination's departure gate. Which flag should go up?",
        'Our photographer snapped this destination. Whose flag flies there?',
        'The welcome desk needs the right flag for this city. Which one is it?',
    ],
    // "What's the capital of Australia?"
    capital: [
        'Will the loop serve the seat of government in {country}, or just its biggest city?',
        'The government of {country} wants a direct loop. Which city would it run to?',
        'Diplomats from {country} are asking for a dedicated pod. Where should it stop?',
    ],
    // "What's the national currency of Bolivia?"
    currency: [
        'Will passengers heading to {country} be able to pay in the local currency on board?',
        'We hear ticket prices to {country} are going up. Up in what, exactly?',
        'Your bureau de change wants to stock the money they use in {country}. What should it order?',
    ],
    // A flag: "Which of these cities is in this country?"
    flagCity: [
        'This flag was flying outside your terminal this morning. Which of your destinations does it belong with?',
        'A delegation turned up waving this flag. Which city were they hoping for?',
        'Fans with this flag have booked out an entire loop. Where are they going?',
    ],
    // "Which of these cities is furthest north?"
    extreme: [
        'Which of your destinations takes passengers the furthest {direction}?',
        'An explorer wants your most {directionly} loop. Where should they book?',
        'Adventurers want to head as far {direction} as they can. Which ticket should they buy?',
    ],
    // "Which of these cities is closest to Paris?"
    closest: [
        'Passengers in {city} want a short hop. Which destination is nearest?',
        'Is it true {city} has a neighbour just a short loop away? Which one?',
        'A commuter in {city} wants the quickest trip you offer. Where should they go?',
    ],
    // "Lima has more people than Quito. True or false?"
    population: [
        'Your {city} and {other} loops carry very different crowds. Which city has more people to fill them?',
        'Should {city} be getting bigger pods than {other}?',
        'Is {city} really a bigger market for you than {other}?',
    ],
    // "Which of these cities has the most people?"
    populationChoice: [
        'Where should your biggest pods go? Which of these cities has the most people?',
        'Which of these destinations has the most potential passengers?',
        'Your pods are packed. Which of these cities could fill the most of them?',
    ],
    // "Which city is this about?" and a fact
    fact: [
        'Our trivia desk dug this up about one of your destinations. Which one is it?',
        'This fun fact is going round the terminal. Which city is it about?',
        'A passenger told us this on the platform. Which city were they talking about?',
    ],
    // "Which country is Tbilisi in?"
    whichCountry: [
        'Passengers for {city} keep asking which border control they will face. Which country is it in?',
        'Will the {city} loop need international tickets? Where is it, exactly?',
        "Our readers can't place {city}. Can you help them out?",
    ],
    // "Which pin is Madrid?"
    pins: [
        'Your new route map has a typo somewhere. Can you point to {city} on it?',
        'Show our readers where {city} is on your network map.',
        'Is the {city} pin on your new map in the right place?',
    ],
    // "Whose flag is this?"
    flag: [
        'This flag was spotted on the side of one of your pods. Whose is it?',
        'Supporters waving this flag filled the arrivals hall. Where are they from?',
        'Which country does this flag belong to? Our readers are stumped.',
    ],
    // "Find Lisbon on the map!"
    map: [
        "Last one. Show us on the globe where you're sending the {city} loop.",
        'Can you point to {city} without looking at the board?',
        'Our viewers want to see you find {city} on the map. Go on.',
    ],
}
