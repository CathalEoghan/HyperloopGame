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
        'Has the loop decided to invest further into the {hemisphere} Hemisphere? What is the plan for {city}?',
        'Your {hemisphere} Hemisphere routes are booming. Does {city} count towards that?',
        "Critics say you've neglected the {hemisphere} Hemisphere. Isn't {city} proof they're wrong?",
    ],
    // "Which of these cities is in Europe?"
    continent: [
        'Are there any cities in {continent} that you\'re putting thought into?',
        'I wanted to discuss {continent}. Are there any cities there that you\'re considering investing in?',
        'A bit of a more personal question. What\'s your favourite city in {continent}?',
    ],
    // "Which of these cities is in the Southern Hemisphere?"
    hemisphereChoice: [
        'You promised more investment in the {hemisphere} Hemisphere. Which destinations are you investing in?',
        'Our readers are after some {hemisphere} Hemisphere adventures. Where should they go?',
        'I noticed these four cities included in your {hemisphere} Hempishere report from last week. I was wondering why only one of these cities is actually in the {hemisphere} Hemisphere?',
    ],
    // "Which of these cities is in India?"
    country: [
        'Is the network ready for a big push into {country}? Where would you start?',
        'Readers in {country} feel left out. Any investments coming up?',
        "There are rumours of a new investment into {country}. Which city is likely to receive it?",
    ],
    // "Which of these cities isn't in Germany?"
    notInCountry: [
        "Your new campaign lists four cities in {country}. Isn't one of them in the wrong country?",
        'A leaked brochure says all of these are in {country}. Can you spot the mistake?',
        'Are you sure every one of your {country} investment deals is logical? Why is there a random city included that\'s not even in {country}?',
    ],
    // "What city is pictured?"
    photo: [
        'A reader sent in this photo of one of your destinations. Can you confirm which city it is?',
        'This picture has been all over Hyper-Link this morning. Can you provide details?',
        'Our photographer came back from a loop with this. Do you recognise it?',
    ],
    // "Which flag matches this city?"
    cityFlag: [
        "Some readers found a large pile of these flags in the terminal carpark yesterday. We were just wondering if it was somehow connected to this city?",
        'I noticed in a leaked travel brochure the wrong flag for this city is used. Can you confirm you actually know what flag needs to be used?',
        'Your vice-CEO put these four flags up yesterday in a mysterious social media post. Are they connected to this city, which I know people have been asking for?',
    ],
    // "What's the capital of Australia?"
    capital: [
        'Will you invest in the seat of government in {country}, or just its biggest city in future?',
        'The government of {country} wants more investment. Your thoughts?',
        'Diplomats from {country} are asking for a dedicated pod. Where should it stop?',
    ],
    // "What's the national currency of Bolivia?"
    currency: [
        'Will passengers heading to {country} be able to pay in the local currency on board?',
        'We hear ticket prices to {country} are going up. Your thoughts?',
        'Your bureau de change wants to stock the money they use in {country}. How will you approach this?',
    ],
    // A flag: "Which of these cities is in this country?"
    flagCity: [
        'This flag was flying outside your terminal this morning. Which of your destinations does it belong with?',
        'A delegation turned up waving this flag. Which city were they hoping for?',
        'Rowdy football fans waving this flag have booked out an entire loop. Some readers are concerned. Where are they going?',
    ],
    // "Which of these cities is furthest north?"
    extreme: [
        'Readers are requesting more {directionly} destinations. Any plans?',
        'A keen reader wants more {directionly} loops. Your thoughts?',
        'More and more readers are wanting to head as far {direction} as they can. Is there something happening?',
    ],
    // "Which of these cities is closest to Paris?"
    closest: [
        'Readers in {city} are discussing more short hops. Which destinations are you considering investing in?',
        'Is it true {city} has a neighbour just a short loop away? Which one are you considering investing in?',
        'A commuter in {city} wants the quickest trip you could offer. Where could they go?',
    ],
    // "Lima has more people than Quito. True or false?"
    population: [
        'Your {city} and {other} loops carry very different crowds. Which city has more people to fill them?',
        'Should {city} be getting bigger pods than {other}?',
        'Is {city} really a bigger market for you than {other}?',
    ],
    // "Which of these cities has the most people?"
    populationChoice: [
        'Where should your biggest pods go? How do you allocate?',
        'Which of these destinations has the most potential passengers?',
        'Your pods are packed. Which of these cities could fill the most of them?',
    ],
    // "Which city is this about?" and a fact
    fact: [
        'A leaked brochure mentions this fact about one of your cities - just confirming it\'s accurate?',
        'This fun fact was on an advertisement earlier. Can you tell me more?',
        'Your PR manager mentioned this fact in their latest campaign - are you considering investing in this city?',
    ],
    // "Which country is Tbilisi in?"
    whichCountry: [
        'Readers living in {city} keep asking about your loop network and what it means for the country. Your thoughts?',
        'Have you ever been to {city}? What did you think about the country?',
        "Our readers were discussing {city} earlier. Do you know anything about that country?",
    ],
    // "Which pin is Madrid?"
    pins: [
        'Your new route map has a typo somewhere. Can you point to {city} on it?',
        'Show our readers where your plans for {city} is on your network map.',
        'Is the {city} pin on your new investment map in the right place?',
    ],
    // "Whose flag is this?"
    flag: [
        'This flag was spotted dangling on the side of one of your pods. Where did it come from?',
        'Protesters waving this flag filled the arrivals hall. Where are they from?',
        'Why is this flag appearing all across your terminal? Have you been to this country?',
    ],
    // "Find Lisbon on the map!"
    map: [
        "Last one. Show us on the globe where you're sending the {city} investment.",
        'Can you point to {city} without looking at the board?',
        'Our viewers want to see you find {city} on the map. Go on.',
    ],
}
