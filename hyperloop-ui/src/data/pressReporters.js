// The journalists at the daily press conference (components/PressMeeting.jsx). A reporter asks something about the network,
// in their own words, and the quiz question under it is the bit of world knowledge you need to answer them well: "Has the loop
// decided to invest further in the Northern Hemisphere? What's the plan for Asunción?" comes down to "Asunción is in the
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

// The (invented) newspapers. Each has two or three journalists of its own, made once for a save (utils/pressCorps.js)
export const OUTLETS = [
    'The Daily Loop', 'Hyperloop Herald', 'Transit Times', 'The Morning Platform',
    'Terminal Tribune', 'Network Weekly', 'Capsule News', 'The Global Gazette',
]

// What the Journalist from the emails says first when she turns up at the press conference (now and then, as a
// freelancer): it goes in front of the question's usual line, and always ends "Anyway." so any question can follow. Which ones she picks from depends on how the player last
// answered one of her emails (the email cast's "last": did it, agreed but it didn't happen, said no, or never replied),
// and "none" is for when nothing of hers has been settled yet (she only comes once she has emailed: cameoReporter)
export const CAMEO_OPENERS = {
    fulfilled: [
        'You came through on my last email. Anyway.',
        'Thanks for answering my email, by the way. Anyway.',
    ],
    failed: [
        'You said yes to my last email, then nothing happened. Anyway.',
        'Still waiting on what you promised me by email. Anyway.',
    ],
    refused: [
        'You turned me down by email. Anyway.',
        'You said no to my last email. Anyway.',
    ],
    ignored: [
        'You never did answer my email. Anyway.',
        'Still no reply to my email. Anyway.',
    ],
    none: [
        "I'm freelance today, so I can ask what I like. Anyway.",
        "Don't worry, this one isn't going in an email. Anyway.",
    ],
}

export const REPORTER_LINES = {
    // "Which continent is {city} in?" (the continent question's other form)
    continentOf: [
        'Your proposed route map puts {city} on the wrong continent. Can you set the record straight?',
        "We hear {city} is in line for investment. Which continent's budget is that coming out of?",
        'Investors want to know which regional office looks after {city}. Is the regional office continent-based?',
    ],
    outline: [
        'Someone left this outline on the whiteboard in your planning office. Which country are you eyeing up?',
        'A leaked investment map has just one country shaded in. Can you tell our readers which one?',
        "Your marketing team's latest poster only shows this outline. Which country is it meant to be?",
    ],
    // "Asunción is in the Northern Hemisphere. True or false?"
    hemisphereTrueFalse: [
        'Has the loop decided to invest further in the {hemisphere} Hemisphere? What is the plan for {city}?',
        'Your proposed {hemisphere} Hemisphere investments are interesting. Is {city} being considered for investment?',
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
        'Your {hemisphere} Hemisphere report listed these four cities. Why is only one of them actually there?',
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
        'A reader sent in this photo from their travels. Can you confirm which city it is?',
        'This picture has been all over Hyper-Link this morning. Can you provide details?',
        'Our photographer came back from a loop with this. Do you recognise it?',
    ],
    // "Which flag matches this city?"
    cityFlag: [
        "Some readers found a large pile of these flags in the terminal carpark yesterday. We were just wondering if it was somehow connected to this city?",
        'I noticed in a leaked travel brochure the wrong flag for this city is used. Can you confirm you actually know what flag needs to be used?',
        'Your vice-CEO posted these four flags yesterday. Is one of them connected to this city?',
    ],
    // "What's the capital of Australia?"
    capital: [
        'Will you invest in the seat of government in {country}, or just its biggest city in future?',
        'The government of {country} wants more investment. Your thoughts?',
        'Diplomats from {country} are asking for a dedicated pod. Where should it stop?',
    ],
    // "What's the national currency of Bolivia?"
    currency: [
        'Will passengers heading to {country} be able to pay in the local currency onboard?',
        'We hear ticket prices to {country} are going up. In what currency, exactly?',
        'Your bureau de change wants to stock the money they use in {country}. How will you approach this?',
    ],
    // A flag: "Which of these cities is in this country?"
    flagCity: [
        'This flag was flying outside your terminal this morning. Which of these cities does it belong with?',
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
        '{city} and {other} are both in line for investment. Which has more people to fill your pods?',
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
        'A leaked brochure mentions this fact about a city - just confirming it\'s accurate?',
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
        'Your proposed route map has a typo somewhere. Can you point to {city} on it?',
        'Show our readers where {city} is on your network map, and what your plans are for it.',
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
        'Last one. Show us on the globe where the {city} investment is going.',
        'Can you point to {city} without looking at the board?',
        'Our viewers want to see you find {city} on the map. Go on.',
    ],
}
