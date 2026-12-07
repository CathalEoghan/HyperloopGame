// The daily press meeting: an optional geography quiz in the Daily Bonus popup. Four questions about the game's cities
// (5 Reputation each for a right answer), then "Find <city> on the map!" on a globe against a 30-second clock (10
// Reputation within 50 km, 5 within 500 km). Any question can be skipped, for nothing.
//
// The questions are made from the cities' own data (country, continent, coordinates), so there are thousands of them and
// none have to be written by hand. Plain data in and out, so it can be tested without the game. `random` is Math.random
// unless a test passes its own.

export const QUESTION_REP = 5
export const MAP_REP_CLOSE = 10
export const MAP_REP_NEAR = 5
export const MAP_CLOSE_KM = 50
export const MAP_NEAR_KM = 500
export const MAP_SECONDS = 30
export const MAX_REP = QUESTION_REP * 4 + MAP_REP_CLOSE

// Saved while a meeting is under way, so a reload carries on where it was (and can't be used to try a question again).
// Cleared when the Daily Bonus is collected.
export const PRESS_MEETING_KEY = 'hyperloop_press_meeting'

// Countries that cross two continents, where "Which of these cities is in Asia?" has no fair answer for their cities
const TRANSCONTINENTAL = new Set(['Russia', 'Turkey', 'Kazakhstan', 'Georgia', 'Azerbaijan', 'Armenia', 'Cyprus'])
// The game lists Belfast and Derry under Ireland, which would make "Which of these is in Ireland?" a trick question
const NO_COUNTRY_QUESTION = new Set(['Ireland'])
// Too close to the equator for a hemisphere question to be fair (Quito, Singapore, Nairobi...)
const EQUATOR_BAND = 5

// The cities a meeting can ask about: every city with a place on the map, apart from the secret one
export function quizCities(cities, coordinates) {
    return cities
        .filter(c => c.continent !== 'Antarctica' && coordinates[c.name])
        .map(c => ({ name: c.name, country: c.country, continent: c.continent, fact: c.fact, ...coordinates[c.name] }))
}

// A country as it reads after "in": "the United States", "the Philippines", "the Netherlands", "Brazil"
const THE_COUNTRIES = /^(The |Democratic Republic|Republic of|Dominican Republic|Federated States|United Arab Emirates|Maldives|Philippines)/
export function countryName(country) {
    if (country === 'United States of America') return 'the United States'
    return THE_COUNTRIES.test(country) ? `the ${country.replace(/^The /, '')}` : country
}

const pick = (list, random) => list[Math.floor(random() * list.length)]
function shuffle(list, random) {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]]
    }
    return out
}
// `count` different cities from `pool`, none of them in `avoid`
function pickSome(pool, count, random, avoid = new Set()) {
    return shuffle(pool.filter(c => !avoid.has(c.name)), random).slice(0, count)
}
const hemisphere = (c) => (c.lat >= 0 ? 'Northern' : 'Southern')

// A multiple-choice question: the right city and three wrong ones, in a random order
function choiceQuestion(kind, text, answer, wrong, random) {
    const options = shuffle([answer, ...wrong], random).map(c => c.name)
    return { kind, text, options, answer: answer.name, city: answer.name }
}

const QUESTION_MAKERS = {
    // "Tianjin is in the Southern Hemisphere. True or false?"
    hemisphereTrueFalse(cities, random, used) {
        const city = pick(cities.filter(c => Math.abs(c.lat) >= EQUATOR_BAND && !used.has(c.name)), random)
        const claim = random() < 0.5 ? 'Northern' : 'Southern'
        return {
            kind: 'trueFalse',
            text: `${city.name} is in the ${claim} Hemisphere. True or false?`,
            options: ['True', 'False'],
            answer: hemisphere(city) === claim ? 'True' : 'False',
            city: city.name,
        }
    },
    // "Which of these cities is in Asia?"
    continent(cities, random, used) {
        const fair = cities.filter(c => !TRANSCONTINENTAL.has(c.country) && !(c.country === 'United States of America' && c.continent !== 'North America'))
        const continent = pick([...new Set(fair.filter(c => !used.has(c.name)).map(c => c.continent))], random)
        const answer = pick(fair.filter(c => c.continent === continent && !used.has(c.name)), random)
        const wrong = pickSome(fair.filter(c => c.continent !== continent), 3, random, used)
        return choiceQuestion('choice', `Which of these cities is in ${continent}?`, answer, wrong, random)
    },
    // "Which of these cities is in the Northern Hemisphere?"
    hemisphereChoice(cities, random, used) {
        const fair = cities.filter(c => Math.abs(c.lat) >= EQUATOR_BAND)
        const side = random() < 0.5 ? 'Northern' : 'Southern'
        const answer = pick(fair.filter(c => hemisphere(c) === side && !used.has(c.name)), random)
        const wrong = pickSome(fair.filter(c => hemisphere(c) !== side), 3, random, used)
        return choiceQuestion('choice', `Which of these cities is in the ${side} Hemisphere?`, answer, wrong, random)
    },
    // "Which of these cities is in India?" Never a city named after its country (Mexico City in Mexico, Singapore...)
    country(cities, random, used) {
        const fair = cities.filter(c => !NO_COUNTRY_QUESTION.has(c.country) && !c.name.toLowerCase().includes(c.country.toLowerCase()) && !used.has(c.name))
        const answer = pick(fair, random)
        const wrong = pickSome(cities.filter(c => c.country !== answer.country), 3, random, used)
        return choiceQuestion('choice', `Which of these cities is in ${countryName(answer.country)}?`, answer, wrong, random)
    },
}

// A whole meeting: one question of each kind in a random order, then the map question. No city comes up twice.
export function makeMeeting(cities, random = Math.random) {
    const used = new Set()
    const questions = shuffle(Object.keys(QUESTION_MAKERS), random).map(key => {
        const q = QUESTION_MAKERS[key](cities, random, used)
        q.options.forEach(name => used.add(name))
        used.add(q.city)
        return q
    })
    const target = pick(cities.filter(c => !used.has(c.name)), random)
    questions.push({ kind: 'map', text: `Find ${target.name} on the map!`, city: target.name, start: startingView(target, random) })
    return { questions, answers: [] }
}

// Where the map question's globe starts: zoomed out, centred 20 to 30 degrees away from the city in a random direction, so
// the city is somewhere on the side of the Earth in view but the player still has to find it
export function startingView(city, random = Math.random) {
    const rad = Math.PI / 180
    const d = (20 + random() * 10) * rad
    const bearing = random() * 2 * Math.PI
    const lat1 = city.lat * rad, lng1 = city.lng * rad
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearing))
    const lng2 = lng1 + Math.atan2(Math.sin(bearing) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))
    let lng = lng2 / rad
    if (lng > 180) lng -= 360
    if (lng < -180) lng += 360
    return { lat: Math.max(-70, Math.min(70, lat2 / rad)), lng }
}

// Great-circle distance in kilometres
export function distanceKm(a, b) {
    const rad = Math.PI / 180
    const dLat = (b.lat - a.lat) * rad
    const dLng = (b.lng - a.lng) * rad
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export const mapReputation = (km) => (km == null ? 0 : km <= MAP_CLOSE_KM ? MAP_REP_CLOSE : km <= MAP_NEAR_KM ? MAP_REP_NEAR : 0)

// What the journalists made of it, by Reputation earned out of 30
export function verdict(rep) {
    if (rep >= MAX_REP) return 'Wow, the journalists were really impressed with your quick geography knowledge!'
    if (rep >= 20) return 'Good job! The journalists are impressed.'
    if (rep >= 10) return "You did alright. The journalists aren't particularly impressed."
    return "Ouch. Your lack of basic geography skills isn't helping your reputation. Some of the journalists were even sniggering in the crowd!"
}

export function loadMeeting() {
    try { return JSON.parse(localStorage.getItem(PRESS_MEETING_KEY)) || null } catch { return null }
}
export function saveMeeting(meeting) {
    try { localStorage.setItem(PRESS_MEETING_KEY, JSON.stringify(meeting)) } catch { /* storage blocked: it just won't survive a reload */ }
}
export function clearMeeting() {
    try { localStorage.removeItem(PRESS_MEETING_KEY) } catch { /* storage blocked */ }
}
