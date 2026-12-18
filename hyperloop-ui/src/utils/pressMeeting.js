// The daily press conference: an optional geography quiz in the Daily Bonus popup. Four questions (5 Reputation each for
// a right answer, 15 seconds each, 20 for a photo, flag, country outline or pins, 25 for a fact to read), each a different kind picked from the
// eighteen below, then
// "Find <city> on the map!" on a globe against a 30-second clock (30 Reputation within 50 km, 20 within 100 km, 10 within
// 500 km, 5 within 1,000 km; or, for a player who shows distances in miles, within 30, 60, 300 and 600 miles). Any question
// can be skipped, for nothing.
//
// The questions are made from the cities' own data (country, continent, coordinates, photo, flag), so there are thousands
// of them and none have to be written by hand. Plain data in and out, so it can be tested without the game. `random` is Math.random
// unless a test passes its own.

import { REPORTER_LINES, CAMEO_OPENERS } from '../data/pressReporters.js'
import COUNTRY_OUTLINES from '../data/countryOutlines.json'
import { makeCorps, CAMEO_CHANCE } from './pressCorps.js'

export const QUESTION_REP = 5
// The map question's pay: [within this many km, this much Reputation], closest first; anything further is 0
export const MAP_BANDS = [[50, 30], [100, 20], [500, 10], [1000, 5]]
// The same in miles, for a player who shows distances in miles (Settings): round numbers of their own rather than 31, 62, 311
// and 621, each a few per cent tighter than its km band
export const MAP_BANDS_MILES = [[30, 30], [60, 20], [300, 10], [600, 5]]
export const MAP_REP_BEST = MAP_BANDS[0][1]
const KM_PER_MILE = 1.609344
// unit is 'km' or 'mi', as getDistanceUnit (utils/units.js) gives it
export const mapBands = (unit) => (unit === 'mi' ? MAP_BANDS_MILES : MAP_BANDS)
// A distance worked out in km, in the player's unit
export const inUnit = (km, unit) => (unit === 'mi' ? km / KM_PER_MILE : km)
// "1,234 km", or "767 miles" (and "1 mile")
export function distanceText(km, unit) {
    const n = Math.round(inUnit(km, unit))
    return `${n.toLocaleString('en-GB')} ${unit === 'mi' ? (n === 1 ? 'mile' : 'miles') : 'km'}`
}
// A band's edge: "500 km", "300 miles"
export const bandLabel = (within, unit) => `${within.toLocaleString('en-GB')} ${unit === 'mi' ? 'miles' : 'km'}`
export const MAP_SECONDS = 30
export const QUESTION_SECONDS = 15           // each of the first four questions...
export const PICTURE_QUESTION_SECONDS = 20   //   ...but a photo, flag, country outline or map of pins, which takes longer to look at
export const READING_QUESTION_SECONDS = 25   //   ...or a "Did you know?" fact to read first
// How long a question gives
export const questionSeconds = (q) => (q.quote ? READING_QUESTION_SECONDS
    : q.kind === 'photo' || q.kind === 'flag' || q.kind === 'outline' || q.kind === 'pins' ? PICTURE_QUESTION_SECONDS : QUESTION_SECONDS)
export const MAX_REP = QUESTION_REP * 4 + MAP_REP_BEST   // 50

// Saved while a meeting is under way, so a reload carries on where it was (and can't be used to try a question again).
// Cleared when the Daily Bonus is collected.
export const PRESS_MEETING_KEY = 'hyperloop_press_meeting'

// Countries that cross two continents, where "Which of these cities is in Asia?" has no fair answer for their cities
// For "Which continent is Lima in?": the continents a city's could most easily be mistaken for, offered first
const NEIGHBOUR_CONTINENTS = {
    Europe: ['Asia', 'Africa'], Asia: ['Europe', 'Oceania'], Africa: ['Europe', 'Asia'],
    'North America': ['South America', 'Europe'], 'South America': ['North America', 'Africa'], Oceania: ['Asia', 'South America'],
}
const TRANSCONTINENTAL = new Set(['Russia', 'Turkey', 'Kazakhstan', 'Georgia', 'Azerbaijan', 'Armenia', 'Cyprus'])
// The game lists Belfast and Derry under Ireland, which would make "Which of these is in Ireland?" a trick question
const NO_COUNTRY_QUESTION = new Set(['Ireland'])
// Too close to the equator for a hemisphere question to be fair (Quito, Singapore, Nairobi...)
const EQUATOR_BAND = 5
// Places the game lists as their own country that are part of, or claimed by, another one: "Which of these cities is in
// China?" with Hong Kong as a wrong answer would be a trick question, so they never meet in a country question
const RELATED_COUNTRIES = [
    ['China', 'Hong Kong', 'Macau', 'Taiwan'],
    ['United States of America', 'Puerto Rico'],
    ['Denmark', 'Greenland'],
]
const related = (a, b) => a === b || RELATED_COUNTRIES.some(group => group.includes(a) && group.includes(b))
// City names shared with another well-known city abroad (Perth in Scotland, Valencia in Venezuela, Hyderabad in Pakistan...):
// "Find Perth on the map!" names the country too, so a pin in the other one isn't marked wrong
const NAMESAKES = new Set(['Birmingham', 'Perth', 'Valencia', 'Córdoba', 'León', 'Santiago', 'Kingston', 'Newcastle', 'Halifax',
    'Cartagena', 'Alexandria', 'Naples', 'Tripoli', 'Hyderabad', 'Georgetown', 'George Town', 'San Jose', 'San José'])
// ...and names shared with another big city in the same country (Portland, Oregon and Portland, Maine), which naming the
// country doesn't settle: these are never the map question
const NOT_FOR_THE_MAP = new Set(['Portland', 'Charleston'])
// "San Jose" and "San José", "Georgetown" and "George Town": never two options that read the same
const sameName = (a, b) => normalName(a) === normalName(b)
const normalName = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/gi, '').toLowerCase()

// Places that aren't countries, so "Whose flag is this?" doesn't ask about them
const NOT_COUNTRIES = new Set(['Hong Kong', 'Macau', 'Puerto Rico', 'Greenland'])
// Flags that are easily mixed up (Indonesia and Monaco, Chad and Romania, Ireland and Côte d'Ivoire...): no two from the
// same group are ever options in the same flag question
const FLAG_LOOKALIKES = [
    ['id', 'mc', 'pl'], ['td', 'ro'], ['ie', 'ci', 'it', 'in', 'ne'], ['nl', 'lu', 'py', 'hr'], ['ru', 'sk', 'si', 'rs'],
    ['au', 'nz', 'fj'], ['no', 'is', 'dk', 'se', 'fi'], ['sn', 'ml', 'gn', 'cm'], ['ec', 'co', 've'], ['jo', 'sd', 'kw', 'ae'],
    ['eg', 'iq', 'ye'], ['my', 'us', 'lr'], ['gh', 'bo', 'lt'], ['hu', 'bg'], ['lv', 'at'], ['qa', 'bh'],
]
const lookalikeGroup = (code) => FLAG_LOOKALIKES.findIndex(g => g.includes(code))
// Two flags a player could mix up (the same look-alike group, or the very same flag)
const flagsClash = (a, b) => a === b || (lookalikeGroup(a) >= 0 && lookalikeGroup(a) === lookalikeGroup(b))

// "What's the capital of ...?": each country whose capital is in the game, written out rather than guessed from the data.
// Left out where the answer is arguable: the Netherlands (Amsterdam, though the government sits in The Hague), Bolivia
// (La Paz or Sucre), South Africa (three capitals), Malaysia (Kuala Lumpur or Putrajaya), Indonesia (its capital is
// moving), Sudan and Yemen (governments driven out by war), Taiwan, Hong Kong and Macau. Also left out where the city's
// name gives the answer away (Mexico City, Kuwait City, Panama City...), and where the game's only city isn't the capital
// (Côte d'Ivoire, Tanzania, Sri Lanka, Myanmar, Cameroon, Monaco).
const CAPITALS = {
    'Afghanistan': 'Kabul', 'Albania': 'Tirana', 'Algeria': 'Algiers', 'Angola': 'Luanda', 'Argentina': 'Buenos Aires',
    'Armenia': 'Yerevan', 'Australia': 'Canberra', 'Austria': 'Vienna', 'Azerbaijan': 'Baku', 'Bangladesh': 'Dhaka',
    'Barbados': 'Bridgetown', 'Belarus': 'Minsk', 'Belgium': 'Brussels', 'Bhutan': 'Thimphu',
    'Bosnia and Herzegovina': 'Sarajevo', 'Botswana': 'Gaborone', 'Brazil': 'Brasília', 'Bulgaria': 'Sofia',
    'Cambodia': 'Phnom Penh', 'Canada': 'Ottawa', 'Cape Verde': 'Praia', 'Chad': "N'Djamena", 'Chile': 'Santiago',
    'China': 'Beijing', 'Colombia': 'Bogotá', 'Costa Rica': 'San José', 'Croatia': 'Zagreb', 'Cuba': 'Havana',
    'Cyprus': 'Nicosia', 'Czechia': 'Prague', 'Democratic Republic of the Congo': 'Kinshasa', 'Denmark': 'Copenhagen',
    'Dominican Republic': 'Santo Domingo', 'Ecuador': 'Quito', 'Egypt': 'Cairo', 'England': 'London', 'Estonia': 'Tallinn',
    'Ethiopia': 'Addis Ababa', 'Federated States of Micronesia': 'Palikir', 'Fiji': 'Suva', 'Finland': 'Helsinki',
    'France': 'Paris', 'Georgia': 'Tbilisi', 'Germany': 'Berlin', 'Ghana': 'Accra', 'Greece': 'Athens', 'Guinea': 'Conakry',
    'Guyana': 'Georgetown', 'Haiti': 'Port-au-Prince', 'Hungary': 'Budapest', 'Iceland': 'Reykjavik', 'India': 'New Delhi',
    'Iran': 'Tehran', 'Iraq': 'Baghdad', 'Ireland': 'Dublin', 'Italy': 'Rome', 'Jamaica': 'Kingston', 'Japan': 'Tokyo',
    'Jordan': 'Amman', 'Kazakhstan': 'Astana', 'Kenya': 'Nairobi', 'Kyrgyzstan': 'Bishkek', 'Laos': 'Vientiane',
    'Latvia': 'Riga', 'Lebanon': 'Beirut', 'Liberia': 'Monrovia', 'Libya': 'Tripoli', 'Lithuania': 'Vilnius',
    'Madagascar': 'Antananarivo', 'Maldives': 'Malé', 'Mali': 'Bamako', 'Malta': 'Valletta', 'Mauritius': 'Port Louis',
    'Moldova': 'Chișinău', 'Mongolia': 'Ulaanbaatar', 'Morocco': 'Rabat', 'Mozambique': 'Maputo', 'Namibia': 'Windhoek',
    'Nepal': 'Kathmandu', 'New Zealand': 'Wellington', 'Nicaragua': 'Managua', 'Niger': 'Niamey', 'Nigeria': 'Abuja',
    'North Macedonia': 'Skopje', 'Norway': 'Oslo', 'Oman': 'Muscat', 'Pakistan': 'Islamabad',
    'Papua New Guinea': 'Port Moresby', 'Paraguay': 'Asunción', 'Peru': 'Lima', 'Philippines': 'Manila', 'Poland': 'Warsaw',
    'Portugal': 'Lisbon', 'Qatar': 'Doha', 'Republic of the Congo': 'Brazzaville', 'Romania': 'Bucharest',
    'Russia': 'Moscow', 'Rwanda': 'Kigali', 'Samoa': 'Apia', 'Saudi Arabia': 'Riyadh', 'Scotland': 'Edinburgh',
    'Senegal': 'Dakar', 'Serbia': 'Belgrade', 'Sierra Leone': 'Freetown', 'Slovakia': 'Bratislava', 'Slovenia': 'Ljubljana',
    'Somalia': 'Mogadishu', 'South Korea': 'Seoul', 'Spain': 'Madrid', 'Suriname': 'Paramaribo', 'Sweden': 'Stockholm',
    'Switzerland': 'Bern', 'Thailand': 'Bangkok', 'The Bahamas': 'Nassau', 'Timor-Leste': 'Dili',
    'Trinidad and Tobago': 'Port of Spain', 'Tunisia': 'Tunis', 'Turkey': 'Ankara', 'Uganda': 'Kampala', 'Ukraine': 'Kyiv',
    'United Arab Emirates': 'Abu Dhabi', 'United States of America': 'Washington, D.C.', 'Uruguay': 'Montevideo',
    'Uzbekistan': 'Tashkent', 'Vanuatu': 'Port Vila', 'Venezuela': 'Caracas', 'Vietnam': 'Hanoi', 'Wales': 'Cardiff',
    'Zambia': 'Lusaka', 'Zimbabwe': 'Harare',
}
// "What's the national currency of Japan?": [the answer as offered, the fact said after it]. Countries using the euro, the
// pound and so on share an answer, and that's fine: the wrong answers are always different currencies. Left out where the
// answer is arguable or a trick: countries that use another's currency (Ecuador, Panama, Timor-Leste and Micronesia use the
// US dollar), the shared CFA francs (Cameroon, Chad, Côte d'Ivoire, Mali, Niger, Senegal, the Republic of the Congo),
// Cuba, Venezuela and Zimbabwe (more than one currency in use), Bosnia and Herzegovina (the convertible mark), Ireland
// (the game files Belfast and Derry under it, which use the pound), and the places in NOT_COUNTRIES and Taiwan.
// Bulgaria has used the euro since January 2026.
const CURRENCIES = {
    'Afghanistan': ['Afghani', 'the afghani'], 'Albania': ['Lek', 'the lek'], 'Algeria': ['Dinar', 'the Algerian dinar'],
    'Angola': ['Kwanza', 'the kwanza'], 'Argentina': ['Peso', 'the Argentine peso'], 'Armenia': ['Dram', 'the dram'],
    'Australia': ['Dollar', 'the Australian dollar'], 'Austria': ['Euro', 'the euro'], 'Azerbaijan': ['Manat', 'the manat'],
    'Bangladesh': ['Taka', 'the taka'], 'Barbados': ['Dollar', 'the Barbadian dollar'], 'Belarus': ['Ruble', 'the Belarusian ruble'],
    'Belgium': ['Euro', 'the euro'], 'Bhutan': ['Ngultrum', 'the ngultrum'], 'Bolivia': ['Boliviano', 'the boliviano'],
    'Botswana': ['Pula', 'the pula'], 'Brazil': ['Real', 'the real'], 'Bulgaria': ['Euro', 'the euro'],
    'Cambodia': ['Riel', 'the riel'], 'Canada': ['Dollar', 'the Canadian dollar'], 'Cape Verde': ['Escudo', 'the escudo'],
    'Chile': ['Peso', 'the Chilean peso'], 'China': ['Yuan', 'the yuan (renminbi)'], 'Colombia': ['Peso', 'the Colombian peso'],
    'Costa Rica': ['Colón', 'the colón'], 'Croatia': ['Euro', 'the euro'], 'Cyprus': ['Euro', 'the euro'],
    'Czechia': ['Koruna', 'the koruna (Czech crown)'], 'Democratic Republic of the Congo': ['Franc', 'the Congolese franc'],
    'Denmark': ['Krone', 'the Danish krone'], 'Dominican Republic': ['Peso', 'the Dominican peso'],
    'Egypt': ['Pound', 'the Egyptian pound'], 'England': ['Pound', 'the pound sterling'], 'Estonia': ['Euro', 'the euro'],
    'Ethiopia': ['Birr', 'the birr'], 'Fiji': ['Dollar', 'the Fijian dollar'], 'Finland': ['Euro', 'the euro'],
    'France': ['Euro', 'the euro'], 'Georgia': ['Lari', 'the lari'], 'Germany': ['Euro', 'the euro'], 'Ghana': ['Cedi', 'the cedi'],
    'Greece': ['Euro', 'the euro'], 'Guatemala': ['Quetzal', 'the quetzal'], 'Guinea': ['Franc', 'the Guinean franc'],
    'Guyana': ['Dollar', 'the Guyanese dollar'], 'Haiti': ['Gourde', 'the gourde'], 'Hungary': ['Forint', 'the forint'],
    'Iceland': ['Króna', 'the Icelandic króna'], 'India': ['Rupee', 'the Indian rupee'], 'Indonesia': ['Rupiah', 'the rupiah'],
    'Iran': ['Rial', 'the Iranian rial'], 'Iraq': ['Dinar', 'the Iraqi dinar'], 'Italy': ['Euro', 'the euro'],
    'Jamaica': ['Dollar', 'the Jamaican dollar'], 'Japan': ['Yen', 'the yen'], 'Jordan': ['Dinar', 'the Jordanian dinar'],
    'Kazakhstan': ['Tenge', 'the tenge'], 'Kenya': ['Shilling', 'the Kenyan shilling'], 'Kuwait': ['Dinar', 'the Kuwaiti dinar'],
    'Kyrgyzstan': ['Som', 'the Kyrgyz som'], 'Laos': ['Kip', 'the kip'], 'Latvia': ['Euro', 'the euro'],
    'Lebanon': ['Pound', 'the Lebanese pound'], 'Liberia': ['Dollar', 'the Liberian dollar'], 'Libya': ['Dinar', 'the Libyan dinar'],
    'Lithuania': ['Euro', 'the euro'], 'Luxembourg': ['Euro', 'the euro'], 'Madagascar': ['Ariary', 'the ariary'],
    'Malaysia': ['Ringgit', 'the ringgit'], 'Maldives': ['Rufiyaa', 'the rufiyaa'], 'Malta': ['Euro', 'the euro'],
    'Mauritius': ['Rupee', 'the Mauritian rupee'], 'Mexico': ['Peso', 'the Mexican peso'], 'Moldova': ['Leu', 'the Moldovan leu'],
    'Monaco': ['Euro', 'the euro'], 'Mongolia': ['Tögrög', 'the tögrög (tugrik)'], 'Morocco': ['Dirham', 'the Moroccan dirham'],
    'Mozambique': ['Metical', 'the metical'], 'Myanmar': ['Kyat', 'the kyat'], 'Namibia': ['Dollar', 'the Namibian dollar'],
    'Nepal': ['Rupee', 'the Nepalese rupee'], 'New Zealand': ['Dollar', 'the New Zealand dollar'],
    'Nicaragua': ['Córdoba', 'the córdoba'], 'Nigeria': ['Naira', 'the naira'], 'North Macedonia': ['Denar', 'the denar'],
    'Norway': ['Krone', 'the Norwegian krone'], 'Oman': ['Rial', 'the Omani rial'], 'Pakistan': ['Rupee', 'the Pakistani rupee'],
    'Papua New Guinea': ['Kina', 'the kina'], 'Paraguay': ['Guaraní', 'the guaraní'], 'Peru': ['Sol', 'the sol'],
    'Philippines': ['Peso', 'the Philippine peso'], 'Poland': ['Złoty', 'the złoty'], 'Portugal': ['Euro', 'the euro'],
    'Qatar': ['Riyal', 'the Qatari riyal'], 'Romania': ['Leu', 'the Romanian leu'], 'Russia': ['Ruble', 'the Russian ruble'],
    'Rwanda': ['Franc', 'the Rwandan franc'], 'Samoa': ['Tālā', 'the tālā'], 'Saudi Arabia': ['Riyal', 'the Saudi riyal'],
    'Scotland': ['Pound', 'the pound sterling'], 'Serbia': ['Dinar', 'the Serbian dinar'], 'Sierra Leone': ['Leone', 'the leone'],
    'Singapore': ['Dollar', 'the Singapore dollar'], 'Slovakia': ['Euro', 'the euro'], 'Slovenia': ['Euro', 'the euro'],
    'Somalia': ['Shilling', 'the Somali shilling'], 'South Africa': ['Rand', 'the rand'], 'South Korea': ['Won', 'the won'],
    'Spain': ['Euro', 'the euro'], 'Sri Lanka': ['Rupee', 'the Sri Lankan rupee'], 'Sudan': ['Pound', 'the Sudanese pound'],
    'Suriname': ['Dollar', 'the Surinamese dollar'], 'Sweden': ['Krona', 'the Swedish krona'],
    'Switzerland': ['Franc', 'the Swiss franc'], 'Tanzania': ['Shilling', 'the Tanzanian shilling'], 'Thailand': ['Baht', 'the baht'],
    'The Bahamas': ['Dollar', 'the Bahamian dollar'], 'The Netherlands': ['Euro', 'the euro'],
    'Trinidad and Tobago': ['Dollar', 'the Trinidad and Tobago dollar'], 'Tunisia': ['Dinar', 'the Tunisian dinar'],
    'Turkey': ['Lira', 'the Turkish lira'], 'Uganda': ['Shilling', 'the Ugandan shilling'], 'Ukraine': ['Hryvnia', 'the hryvnia'],
    'United Arab Emirates': ['Dirham', 'the UAE dirham'], 'United States of America': ['Dollar', 'the US dollar'],
    'Uruguay': ['Peso', 'the Uruguayan peso'], 'Uzbekistan': ['Som', "the Uzbek so'm"], 'Vanuatu': ['Vatu', 'the vatu'],
    'Vietnam': ['Dong', 'the đồng'], 'Wales': ['Pound', 'the pound sterling'], 'Yemen': ['Rial', 'the Yemeni rial'],
    'Zambia': ['Kwacha', 'the kwacha'],
}
// Currencies whose names differ by a letter or two: never two from the same group in one question, or it would be a
// spelling test (krona for Sweden, krone for Norway and Denmark, króna for Iceland)
const CURRENCY_LOOKALIKES = [['Krona', 'Krone', 'Króna'], ['Rial', 'Riyal'], ['Dinar', 'Denar'], ['Rupee', 'Rupiah'], ['Leu', 'Lek']]
const currencyGroup = (name) => CURRENCY_LOOKALIKES.findIndex(g => g.includes(name))

// Never a wrong answer to a capital question: Belfast is a capital itself (of Northern Ireland, though the game files it
// under Ireland), and Derry sits beside it
const NOT_A_CAPITAL_OPTION = new Set(['Belfast', 'Derry'])
// England, Scotland and Wales share a country: London is no wrong answer for the capital of Wales a player could be sure of
const BRITAIN = ['England', 'Scotland', 'Wales']

// The cities a meeting can ask about: every city with a place on the map, apart from the secret one. `photos` and `flags`
// (city name -> picture, country -> flag code) say which cities have a photo and which countries a flag.
export function quizCities(cities, coordinates, { photos = {}, flags = {} } = {}) {
    return cities
        .filter(c => c.continent !== 'Antarctica' && coordinates[c.name])
        .map(c => ({
            name: c.name, country: c.country, continent: c.continent, fact: c.fact, population: c.population, ...coordinates[c.name],
            photo: !!photos[c.name], flag: flags[c.country] || null,
        }))
}

// A country as it reads after "in": "the United States", "the Philippines", "the Netherlands", "Brazil"
const THE_COUNTRIES = /^(The |Democratic Republic|Republic of|Dominican Republic|Federated States|United Arab Emirates|Maldives|Philippines)/
export function countryName(country) {
    if (country === 'United States of America') return 'the United States'
    return THE_COUNTRIES.test(country) ? `the ${country.replace(/^The /, '')}` : country
}
// A country as an answer on its own: "United States", "Netherlands", "Brazil"
export const countryLabel = (country) => (country === 'United States of America' ? 'United States' : country.replace(/^The /, ''))

const pick = (list, random) => list[Math.floor(random() * list.length)]
function shuffle(list, random) {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]]
    }
    return out
}
// `count` different cities from `pool`, none of them in `avoid`, and no two whose names read the same (nor the same as any
// of `alongside`, the question's other options)
function pickSome(pool, count, random, avoid = new Set(), alongside = []) {
    const out = []
    for (const c of shuffle(pool.filter(c => !avoid.has(c.name)), random)) {
        if (out.length === count) break
        if ([...alongside, ...out].some(o => sameName(o.name, c.name))) continue
        out.push(c)
    }
    return out
}
const hemisphere = (c) => (c.lat >= 0 ? 'Northern' : 'Southern')

// A multiple-choice question: the right city and three wrong ones, in a random order
function choiceQuestion(kind, text, answer, wrong, random) {
    const options = shuffle([answer, ...wrong], random).map(c => c.name)
    return { kind, text, options, answer: answer.name, city: answer.name }
}

// Formats for the line said after an answer
const degrees = (value, plus, minus) => `${Math.round(Math.abs(value))}°${value >= 0 ? plus : minus}`
export function formatPopulation(n) {
    if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')} million`
    return (n >= 1000 ? Math.round(n / 1000) * 1000 : n).toLocaleString('en-GB')
}
// A city as it reads in a question: "Perth, Australia" where another well-known Perth is elsewhere
const cityLabel = (c) => `${c.name}${NAMESAKES.has(c.name) ? `, ${countryLabel(c.country)}` : ''}`
// Shortest distance between two cities in km (distanceKm, below, takes plain points)
const kmBetween = (a, b) => distanceKm(a, b)

// "Which of these cities is furthest north?": four cities at least this many degrees apart, so it's never a coin flip
const EXTREME_GAP = 5
const DIRECTIONS = {
    north: { axis: 'lat', sign: 1, order: 'From north to south', fmt: (c) => degrees(c.lat, 'N', 'S') },
    south: { axis: 'lat', sign: -1, order: 'From south to north', fmt: (c) => degrees(c.lat, 'N', 'S') },
    east: { axis: 'lng', sign: 1, order: 'From east to west', fmt: (c) => degrees(c.lng, 'E', 'W') },
    west: { axis: 'lng', sign: -1, order: 'From west to east', fmt: (c) => degrees(c.lng, 'E', 'W') },
}

// "Which of these cities has the most people?": the biggest at least three times the next, so a different way of counting
// a city (its centre or its whole metro area) can't change the answer
const POPULATION_RATIO = 3

// "Did you know?" facts, with the city's name blanked out. Some words that would give the answer away straight off, other
// than the city's own name, and the nationality words that mean a country (so the wrong answers come from that country)
const BLANK = '_____'
const NATIONALITIES = {
    'Argentina': ['Argentine', 'Argentinian'], 'Australia': ['Australian'], 'Austria': ['Austrian'], 'Belgium': ['Belgian'],
    'Brazil': ['Brazilian'], 'Canada': ['Canadian'], 'China': ['Chinese'], 'Colombia': ['Colombian'], 'Egypt': ['Egyptian'],
    'England': ['English', 'British'], 'France': ['French'], 'Germany': ['German'], 'Greece': ['Greek'], 'India': ['Indian'],
    'Indonesia': ['Indonesian'], 'Italy': ['Italian'], 'Japan': ['Japanese'], 'Malaysia': ['Malaysian'], 'Mexico': ['Mexican'],
    'Morocco': ['Moroccan'], 'New Zealand': ['New Zealander', 'Kiwi'], 'Nigeria': ['Nigerian'], 'Norway': ['Norwegian'],
    'Peru': ['Peruvian'], 'Poland': ['Polish'], 'Portugal': ['Portuguese'], 'Russia': ['Russian'], 'Saudi Arabia': ['Saudi'],
    'Scotland': ['Scottish', 'Scots', 'British'], 'South Africa': ['South African'], 'South Korea': ['Korean'],
    'Spain': ['Spanish'], 'Sweden': ['Swedish'], 'Switzerland': ['Swiss'], 'Thailand': ['Thai'], 'The Netherlands': ['Dutch'],
    'Turkey': ['Turkish'], 'Ukraine': ['Ukrainian'], 'United States of America': ['American', 'U.S.', 'US '],
    'Vietnam': ['Vietnamese'], 'Pakistan': ['Pakistani'], 'Chile': ['Chilean'], 'Kazakhstan': ['Kazakh'],
}
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const plain = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// The fact with the city's name blanked out, or null where it can't be made fair: the name still shows some other way
// ("New York City" blanked leaves "City"; "Los Ángeles" in Spanish), or the city has no fact
export function blankedFact(city) {
    const fact = city.fact?.trim()
    if (!fact) return null
    const names = [`${city.name} City`, city.name].map(escapeRegExp).join('|')
    const blanked = fact.replace(new RegExp(`(?<![\\p{L}])(${names})(?![\\p{L}])`, 'gu'), BLANK)
    if (!blanked.includes(BLANK)) return null
    // Any longer word of the name left over (York, Angeles, Kuwait...) would give it away
    const words = plain(city.name).split(/[^a-z]+/).filter(w => w.length >= 4 && w !== 'city' && w !== 'port' && w !== 'saint')
    // (spaces and accents aside: "Hà Nội" is Hanoi too)
    const rest = plain(blanked).replace(/[^a-z]/g, '')
    if (words.some(w => rest.includes(w))) return null
    return blanked
}
// Whether the fact names the city's country, or its people ("Japan's first...", "the French...")
function namesCountry(text, country) {
    const words = [country.replace(/^The /, ''), ...(NATIONALITIES[country] || [])]
    return words.some(w => new RegExp(`(?<![\\p{L}])${escapeRegExp(w.trim())}(?![\\p{L}])`, 'u').test(text))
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
    // "Which of these cities is in Asia?", or half the time the other way round: "Which continent is Lima in?" (four
    // continents to choose from, the city's own neighbours among them so it isn't too easy)
    continent(cities, random, used) {
        const fair = cities.filter(c => !TRANSCONTINENTAL.has(c.country) && !(c.country === 'United States of America' && c.continent !== 'North America'))
        if (random() < 0.5) {
            const city = pick(fair.filter(c => !used.has(c.name)), random)
            if (!city) return null
            const continents = [...new Set(fair.map(c => c.continent))]
            const near = shuffle((NEIGHBOUR_CONTINENTS[city.continent] || []).filter(x => continents.includes(x)), random)
            const rest = shuffle(continents.filter(x => x !== city.continent && !near.includes(x)), random)
            const wrong = [...near, ...rest].slice(0, 3)
            if (wrong.length < 3) return null
            return {
                kind: 'choice',
                text: `Which continent is ${cityLabel(city)} in?`,
                options: shuffle([city.continent, ...wrong], random),
                answer: city.continent,
                city: city.name,
            }
        }
        const continent = pick([...new Set(fair.filter(c => !used.has(c.name)).map(c => c.continent))], random)
        const answer = pick(fair.filter(c => c.continent === continent && !used.has(c.name)), random)
        const wrong = pickSome(fair.filter(c => c.continent !== continent), 3, random, used, [answer])
        return choiceQuestion('choice', `Which of these cities is in ${continent}?`, answer, wrong, random)
    },
    // "Which of these cities is in the Northern Hemisphere?"
    hemisphereChoice(cities, random, used) {
        const fair = cities.filter(c => Math.abs(c.lat) >= EQUATOR_BAND)
        const side = random() < 0.5 ? 'Northern' : 'Southern'
        const answer = pick(fair.filter(c => hemisphere(c) === side && !used.has(c.name)), random)
        const wrong = pickSome(fair.filter(c => hemisphere(c) !== side), 3, random, used, [answer])
        return choiceQuestion('choice', `Which of these cities is in the ${side} Hemisphere?`, answer, wrong, random)
    },
    // "Which of these cities is in India?" Never a city named after its country (Mexico City in Mexico, Singapore...)
    country(cities, random, used) {
        const fair = cities.filter(c => !NO_COUNTRY_QUESTION.has(c.country) && !namedAfterCountry(c) && !used.has(c.name) && !used.has(countryKey(c.country)))
        const answer = pick(fair, random)
        const wrong = pickSome(cities.filter(c => !related(c.country, answer.country)), 3, random, used, [answer])
        return { ...choiceQuestion('choice', `Which of these cities is in ${countryName(answer.country)}?`, answer, wrong, random), country: answer.country }
    },
    // "Which of these cities isn't in Germany?" Three cities in the country and one from elsewhere on the same continent, so
    // only countries with at least three cities in the game
    notInCountry(cities, random, used) {
        const byCountry = {}
        for (const c of cities) {
            if (!used.has(c.name) && !namedAfterCountry(c)) (byCountry[c.country] ||= []).push(c)
        }
        const countries = Object.keys(byCountry).filter(k => byCountry[k].length >= 3 && !NO_COUNTRY_QUESTION.has(k) && !used.has(countryKey(k)))
        if (!countries.length) return null
        const country = pick(countries, random)
        const inside = pickSome(byCountry[country], 3, random)
        const continent = inside[0].continent
        const elsewhere = cities.filter(c => !related(c.country, country) && !used.has(c.name) && !namedAfterCountry(c) && !inside.some(i => sameName(i.name, c.name)))
        const answer = pick(elsewhere.filter(c => c.continent === continent).length ? elsewhere.filter(c => c.continent === continent) : elsewhere, random)
        return { ...choiceQuestion('choice', `Which of these cities isn't in ${countryName(country)}?`, answer, inside, random), country }
    },
    // "What city is pictured?" with the city's photo, and three cities from other countries
    photo(cities, random, used) {
        const answer = pick(cities.filter(c => c.photo && !used.has(c.name)), random)
        const wrong = pickSome(cities.filter(c => c.country !== answer.country), 3, random, used, [answer])
        return { ...choiceQuestion('choice', 'What city is pictured?', answer, wrong, random), kind: 'photo' }
    },
    // "What's the capital of Australia?" The wrong answers are the country's other cities first (Sydney, Melbourne, Perth:
    // the classic trap), then cities from elsewhere on the same continent
    capital(cities, random, used) {
        const byName = new Map(cities.map(c => [c.name, c]))
        const countries = Object.keys(CAPITALS).filter(k => byName.has(CAPITALS[k]) && byName.get(CAPITALS[k]).country === k
            && !used.has(CAPITALS[k]) && !used.has(countryKey(k)))
        if (!countries.length) return null
        // Mostly a country with other cities in the game to tempt the player (Sydney for Australia, Istanbul for Turkey)
        const tempting = countries.filter(k => cities.filter(c => c.country === k && !NOT_A_CAPITAL_OPTION.has(c.name)).length >= 3)
        const country = pick(tempting.length && random() < 0.7 ? tempting : countries, random)
        const answer = byName.get(CAPITALS[country])
        const fair = cities.filter(c => !NOT_A_CAPITAL_OPTION.has(c.name))
        const sameCountry = pickSome(fair.filter(c => c.country === country), 3, random, used, [answer])
        const nearby = fair.filter(c => !related(c.country, country) && c.continent === answer.continent
            && !(BRITAIN.includes(country) && BRITAIN.includes(c.country)))
        const elsewhere = pickSome(nearby, 3 - sameCountry.length, random, used, [answer, ...sameCountry])
        return { ...choiceQuestion('choice', `What's the capital of ${countryName(country)}?`, answer, [...sameCountry, ...elsewhere], random), country }
    },
    // "What's the national currency of Poland?" A currency is picked first and then a country that uses it, so the euro
    // (twenty countries) comes up no more often than the yen. The wrong answers are other currencies, mostly from the same
    // continent (the euro for England, the rupee for Bangladesh), with no two whose names are a letter apart.
    currency(cities, random, used) {
        const continentOf = {}
        for (const c of cities) continentOf[c.country] ||= c.continent
        const countries = Object.keys(CURRENCIES).filter(k => continentOf[k] && !used.has(countryKey(k)))
        if (!countries.length) return null
        const name = pick([...new Set(countries.map(k => CURRENCIES[k][0]))], random)
        const country = pick(countries.filter(k => CURRENCIES[k][0] === name), random)
        const groups = new Set([currencyGroup(name)].filter(g => g >= 0))
        const others = (near) => shuffle([...new Set(Object.keys(CURRENCIES)
            .filter(k => continentOf[k] && (continentOf[k] === continentOf[country]) === near)
            .map(k => CURRENCIES[k][0]))], random)
        const wrong = []
        for (const other of [...others(true).slice(0, 2), ...others(false), ...others(true)]) {
            if (wrong.length === 3) break
            const g = currencyGroup(other)
            if (other === name || wrong.includes(other) || groups.has(g)) continue
            if (g >= 0) groups.add(g)
            wrong.push(other)
        }
        const home = countryName(country)
        return {
            kind: 'choice',
            text: `What's the national currency of ${home}?`,
            options: shuffle([name, ...wrong], random),
            answer: name,
            country,
            fact: `${home[0].toUpperCase()}${home.slice(1)} uses ${CURRENCIES[country][1]}.`,
        }
    },
    // A flag, and "Which of these cities is in this country?" The wrong cities are from countries whose flags couldn't be
    // mistaken for it (no Bucharest beside the flag of Chad)
    flagCity(cities, random, used) {
        const fair = cities.filter(c => c.flag && !NOT_COUNTRIES.has(c.country) && !NO_COUNTRY_QUESTION.has(c.country)
            && !namedAfterCountry(c) && !used.has(c.name) && !used.has(countryKey(c.country)))
        if (!fair.length) return null
        const answer = pick(fair, random)
        const wrong = pickSome(cities.filter(c => c.flag && !related(c.country, answer.country) && !flagsClash(c.flag, answer.flag)
            && !NO_COUNTRY_QUESTION.has(c.country)), 3, random, used, [answer])
        // ...and no two of the wrong ones from the same country either: four cities, four countries
        const countriesSeen = new Set([answer.country])
        const distinct = wrong.filter(c => (countriesSeen.has(c.country) ? false : countriesSeen.add(c.country)))
        if (distinct.length < 3) return null
        return { ...choiceQuestion('flag', 'Which of these cities is in this country?', answer, distinct, random), flag: answer.flag, country: answer.country }
    },
    // A city's photo, and "Which flag matches this city?" with four flags to choose from, none of them look-alikes
    cityFlag(cities, random, used) {
        const fair = cities.filter(c => c.photo && c.flag && !NO_COUNTRY_QUESTION.has(c.country) && !used.has(c.name) && !used.has(countryKey(c.country)))
        if (!fair.length) return null
        const answer = pick(fair, random)
        const flags = {}
        for (const c of cities) if (c.flag && !NOT_COUNTRIES.has(c.country) && !NO_COUNTRY_QUESTION.has(c.country)) flags[c.country] = c.flag
        const chosen = [answer.flag]
        const wrong = []
        for (const other of shuffle(Object.keys(flags), random)) {
            if (wrong.length === 3) break
            if (related(other, answer.country) || chosen.some(f => flagsClash(f, flags[other]))) continue
            chosen.push(flags[other])
            wrong.push(other)
        }
        if (wrong.length < 3) return null
        const options = shuffle([answer.country, ...wrong], random)
        return {
            kind: 'photo',
            text: 'Which flag matches this city?',
            city: answer.name,
            country: answer.country,
            options: options.map(countryLabel),
            answer: countryLabel(answer.country),
            // Each option shows as its flag (the name is only for screen readers and the summary)
            optionFlags: Object.fromEntries(options.map(k => [countryLabel(k), k === answer.country ? answer.flag : flags[k]])),
        }
    },
    // "Which of these cities is furthest north?" (or south, east or west). East and west only among cities within 150°
    // of longitude of each other, so the shorter way round is never in doubt
    extreme(cities, random, used) {
        const direction = pick(Object.keys(DIRECTIONS), random)
        const { axis, sign, order, fmt } = DIRECTIONS[direction]
        const chosen = []
        for (const c of shuffle(cities.filter(c => !used.has(c.name) && !NAMESAKES.has(c.name)), random)) {
            if (chosen.length === 4) break
            if (chosen.some(o => sameName(o.name, c.name) || Math.abs(o[axis] - c[axis]) < EXTREME_GAP)) continue
            if (axis === 'lng' && chosen.some(o => Math.abs(o.lng - c.lng) > 150)) continue
            chosen.push(c)
        }
        if (chosen.length < 4) return null
        const sorted = [...chosen].sort((a, b) => sign * (b[axis] - a[axis]))
        return {
            ...choiceQuestion('choice', `Which of these cities is furthest ${direction}?`, sorted[0], sorted.slice(1), random),
            fact: `${order}: ${sorted.map(c => `${c.name} (${fmt(c)})`).join(', ')}.`,
        }
    },
    // "Which of these cities is closest to Paris?" The closest one well clear of the rest (at least half as far again, and
    // 400 km more), and none of them so far off that it's no contest
    closest(cities, random, used, unit) {
        for (let tries = 0; tries < 20; tries++) {
            const target = pick(cities.filter(c => !used.has(c.name)), random)
            const around = cities.filter(c => c !== target && !used.has(c.name) && !sameName(c.name, target.name))
                .map(c => ({ c, km: kmBetween(target, c) })).filter(x => x.km >= 150 && x.km <= 5000)
            const near = shuffle(around.filter(x => x.km <= 2000), random)[0]
            if (!near) continue
            const far = around.filter(x => x.km >= Math.max(near.km * 1.5, near.km + 400))
            const wrong = pickSome(far.map(x => x.c), 3, random, used, [near.c, target])
            if (wrong.length < 3) continue
            const all = [near.c, ...wrong].map(c => ({ c, km: kmBetween(target, c) })).sort((a, b) => a.km - b.km)
            return {
                ...choiceQuestion('choice', `Which of these cities is closest to ${cityLabel(target)}?`, near.c, wrong, random),
                target: target.name,
                fact: `From ${target.name}: ${all.map(x => `${x.c.name} ${distanceText(x.km, unit)}`).join(', ')}.`,
            }
        }
        return null
    },
    // "Which of these cities has the most people?", or "Lagos has more people than London. True or false?"
    population(cities, random, used) {
        const known = cities.filter(c => c.population > 0 && !used.has(c.name) && !NAMESAKES.has(c.name))
        const said = (list) => `Populations: ${list.map(c => `${c.name} about ${formatPopulation(c.population)}`).join(', ')}.`
        if (random() < 0.5) {
            for (let tries = 0; tries < 20; tries++) {
                const [a, b] = shuffle(known, random)
                if (!a || !b || sameName(a.name, b.name)) continue
                const big = Math.max(a.population, b.population), small = Math.min(a.population, b.population)
                if (big < small * POPULATION_RATIO) continue
                return {
                    kind: 'trueFalse',
                    text: `${a.name} has more people than ${b.name}. True or false?`,
                    options: ['True', 'False'],
                    answer: a.population > b.population ? 'True' : 'False',
                    city: a.name,
                    target: b.name,
                    fact: said([a, b].sort((x, y) => y.population - x.population)),
                }
            }
            return null
        }
        for (let tries = 0; tries < 20; tries++) {
            const four = pickSome(known, 4, random, used)
            if (four.length < 4) return null
            four.sort((x, y) => y.population - x.population)
            if (four[0].population < four[1].population * POPULATION_RATIO) continue
            return { ...choiceQuestion('choice', 'Which of these cities has the most people?', four[0], four.slice(1), random), fact: said(four) }
        }
        return null
    },
    // A "Did you know?" fact with the name blanked out: "Which city is this about?" Where the fact names the country
    // ("Japan's first..."), the wrong answers are from that country too; otherwise from elsewhere on the same continent
    fact(cities, random, used) {
        for (const answer of shuffle(cities.filter(c => !used.has(c.name) && !NAMESAKES.has(c.name)), random)) {
            const quote = blankedFact(answer)
            if (!quote) continue
            // Never a city the fact itself mentions ("more bridges than Venice")
            const text = plain(quote)
            // ...nor one in another country it names ("the only city outside the United States...")
            const fair = cities.filter(c => !NAMESAKES.has(c.name) && !text.includes(plain(c.name))
                && (c.country === answer.country || !namesCountry(quote, c.country)))
            const pool = namesCountry(quote, answer.country)
                ? fair.filter(c => c.country === answer.country)
                : fair.filter(c => c.continent === answer.continent && !related(c.country, answer.country))
            const wrong = pickSome(pool, 3, random, used, [answer])
            if (wrong.length < 3) continue
            return { ...choiceQuestion('choice', 'Which city is this about?', answer, wrong, random), quote }
        }
        return null
    },
    // "Which country is Tbilisi in?" The wrong answers are nearby countries on the same continent (Armenia, Azerbaijan, Turkey)
    whichCountry(cities, random, used) {
        const fair = (c) => !NOT_COUNTRIES.has(c.country) && !NO_COUNTRY_QUESTION.has(c.country)
        const answer = pick(cities.filter(c => fair(c) && !namedAfterCountry(c) && !NAMESAKES.has(c.name)
            && !used.has(c.name) && !used.has(countryKey(c.country))), random)
        if (!answer) return null
        // Three of the six nearest countries (by their nearest city in the game)
        const nearest = {}
        for (const c of cities) {
            if (!fair(c) || c.continent !== answer.continent || related(c.country, answer.country)
                // never a country whose name is in the city's (no Georgia beside a George Town)
                || plain(answer.name).includes(plain(c.country))) continue
            const km = kmBetween(answer, c)
            if (!(c.country in nearest) || km < nearest[c.country]) nearest[c.country] = km
        }
        const others = Object.keys(nearest).sort((a, b) => nearest[a] - nearest[b]).slice(0, 6)
        if (others.length < 3) return null
        const options = shuffle([answer.country, ...shuffle(others, random).slice(0, 3)], random)
        return {
            kind: 'choice',
            text: `Which country is ${answer.name} in?`,
            options: options.map(countryLabel),
            answer: countryLabel(answer.country),
            city: answer.name,
            country: answer.country,
        }
    },
    // A map with four numbered pins: "Which pin is Madrid?" The other three are 300 to 2,000 km away and at least 300 km
    // from each other, so the pins never overlap and all fit in view
    pins(cities, random, used) {
        for (let tries = 0; tries < 30; tries++) {
            const target = pick(cities.filter(c => !used.has(c.name) && !NOT_FOR_THE_MAP.has(c.name)), random)
            const near = shuffle(cities.filter(c => !used.has(c.name) && !sameName(c.name, target.name)
                && kmBetween(c, target) >= 300 && kmBetween(c, target) <= 2000), random)
            const chosen = [target]
            for (const c of near) {
                if (chosen.length === 4) break
                if (chosen.some(o => sameName(o.name, c.name) || kmBetween(o, c) < 300)) continue
                chosen.push(c)
            }
            if (chosen.length < 4) continue
            const order = shuffle(chosen, random)
            // The view: centred on the four, far enough out to show them all
            const centre = { lat: order.reduce((t, c) => t + c.lat, 0) / 4, lng: 0 }
            const x = order.reduce((t, c) => t + Math.cos(c.lng * Math.PI / 180), 0), y = order.reduce((t, c) => t + Math.sin(c.lng * Math.PI / 180), 0)
            centre.lng = Math.atan2(y, x) * 180 / Math.PI
            const spread = Math.max(...order.map(c => kmBetween(c, centre))) / 6371   // radians
            return {
                kind: 'pins',
                text: `Which pin is ${cityLabel(target)}?`,
                options: order.map(c => c.name),
                answer: target.name,
                city: target.name,
                pins: order.map(c => ({ name: c.name, lat: c.lat, lng: c.lng })),
                start: { ...centre, dist: Math.min(3.2, Math.max(1.4, 1 + spread * 5)) },
            }
        }
        return null
    },
    // "Which country is this?" with its outline (data/countryOutlines.json: main land only, and only countries big enough
    // to know by shape). The wrong answers are three of its six nearest neighbours on the same continent, so it's Chile
    // against Peru, Bolivia and Argentina rather than against Japan
    outline(cities, random, used) {
        const continentOf = {}
        for (const c of cities) continentOf[c.country] ||= c.continent
        const outlined = Object.keys(COUNTRY_OUTLINES).filter(k => continentOf[k] && !NOT_COUNTRIES.has(k))
        const country = pick(outlined.filter(k => !used.has(countryKey(k))), random)
        if (!country) return null
        const home = cities.filter(c => c.country === country)
        const nearest = {}
        for (const c of cities) {
            if (c.country === country || !COUNTRY_OUTLINES[c.country] || NOT_COUNTRIES.has(c.country)
                || continentOf[c.country] !== continentOf[country] || related(c.country, country)) continue
            const km = Math.min(...home.map(h => kmBetween(h, c)))
            if (!(c.country in nearest) || km < nearest[c.country]) nearest[c.country] = km
        }
        const others = Object.keys(nearest).sort((a, b) => nearest[a] - nearest[b]).slice(0, 6)
        if (others.length < 3) return null
        return {
            kind: 'outline',
            text: 'Which country is this?',
            outline: country,
            country,
            options: shuffle([country, ...shuffle(others, random).slice(0, 3)], random).map(countryLabel),
            answer: countryLabel(country),
        }
    },
    // "Whose flag is this?" with four countries to choose from, none with a look-alike flag
    flag(cities, random, used) {
        const flags = {}
        for (const c of cities) if (c.flag && !NOT_COUNTRIES.has(c.country)) flags[c.country] = c.flag
        const country = pick(Object.keys(flags).filter(k => !used.has(countryKey(k))), random)
        const groups = new Set([lookalikeGroup(flags[country])].filter(g => g >= 0))
        const wrong = []
        for (const other of shuffle(Object.keys(flags), random)) {
            if (wrong.length === 3) break
            const g = lookalikeGroup(flags[other])
            if (other === country || groups.has(g)) continue
            if (g >= 0) groups.add(g)
            wrong.push(other)
        }
        return {
            kind: 'flag',
            text: 'Whose flag is this?',
            flag: flags[country],
            country,
            options: shuffle([country, ...wrong], random).map(countryLabel),
            answer: countryLabel(country),
        }
    },
}
// Remembers a country already asked about, so one question doesn't give away another's answer
const countryKey = (country) => `country:${country}`
const namedAfterCountry = (c) => c.name.toLowerCase().includes(c.country.toLowerCase())

// The reporter who asks a question, in their own words (data/pressReporters.js): { name, outlet, line }, or null for a type
// with no lines. A line only names what the question already shows, read back off the question itself.
const DIRECTIONLY = { north: 'northerly', south: 'southerly', east: 'easterly', west: 'westerly' }
function reporterVars(key, q) {
    const grab = (re) => (q.text.match(re) || [])[1]
    switch (key) {
        case 'hemisphereTrueFalse': return { city: q.city, hemisphere: grab(/in the (\w+) Hemisphere/) }
        case 'hemisphereChoice': return { hemisphere: grab(/in the (\w+) Hemisphere/) }
        case 'continent': return { continent: grab(/is in (.+)\?$/) }
        case 'continentOf': return { city: grab(/^Which continent is (.+) in\?$/) }
        case 'country': case 'notInCountry': case 'capital': case 'currency': return { country: q.country && countryName(q.country) }
        case 'extreme': { const direction = grab(/furthest (\w+)\?/); return { direction, directionly: DIRECTIONLY[direction] } }
        case 'closest': return { city: grab(/closest to (.+)\?$/) }
        case 'population': return { city: q.city, other: grab(/ than (.+)\. True or false\?$/) }
        case 'whichCountry': return { city: q.city }
        case 'pins': return { city: grab(/^Which pin is (.+)\?$/) }
        case 'map': return { city: grab(/^Find (.+) on the map!$/) }
        default: return {}
    }
}
function reporterFor(key, q, random, taken, corps) {
    const lines = REPORTER_LINES[key]
    if (!lines?.length || !corps?.length) return null
    const vars = reporterVars(key, q)
    const line = pick(lines, random).replace(/\{(\w+)\}/g, (all, name) => vars[name] ?? all)
    // A placeholder the question couldn't fill would show as "{city}": no reporter rather than that
    if (/\{\w+\}/.test(line)) return null
    // A different journalist for each question, as far as there are enough of them
    const free = corps.filter(r => !taken.has(r.id))
    const reporter = pick(free.length ? free : corps, random)
    taken.add(reporter.id)
    return { id: reporter.id, name: reporter.name, gender: reporter.gender, outlet: reporter.outlet, look: reporter.look, line }
}

// A whole meeting: four questions of different kinds in a random order, then the map question. No city comes up twice,
// and no country is asked about twice.
// unit: how distances are written in its questions ('km' or 'mi')
// press: who asks the questions. corps is this save's journalists (utils/pressCorps.js loadPressCorps), and cameo the
// Journalist from the emails (cameoReporter), who now and then takes one of the first four questions herself
export function makeMeeting(cities, random = Math.random, unit = 'km', press = {}) {
    const corps = press.corps?.length ? press.corps : makeCorps(random)
    const used = new Set()
    const reporters = new Set()
    const questions = []
    // A kind that can't make a fair question from what's left (none in this game, but a short city list could) is passed over
    for (const key of shuffle(Object.keys(QUESTION_MAKERS), random)) {
        if (questions.length === 4) break
        const q = QUESTION_MAKERS[key](cities, random, used, unit)
        if (!q || q.options.length < 2 || !q.options.includes(q.answer)) continue
        q.options.forEach(name => used.add(name))
        if (q.city) used.add(q.city)
        if (q.target) used.add(q.target)
        if (q.country) used.add(countryKey(q.country))
        // A kind with two forms has lines for each: the population question as a choice, and the continent one the other way round
        const linesKey = key === 'population' && q.kind !== 'trueFalse' ? 'populationChoice'
            : key === 'continent' && q.text.startsWith('Which continent') ? 'continentOf' : key
        const asker = reporterFor(linesKey, q, random, reporters, corps)
        if (asker) q.reporter = asker
        questions.push(q)
    }
    const target = pick(cities.filter(c => !used.has(c.name) && !NOT_FOR_THE_MAP.has(c.name)), random)
    const mapQuestion = { kind: 'map', text: mapQuestionText(target), city: target.name, start: startingView(target, random) }
    const asker = reporterFor('map', mapQuestion, random, reporters, corps)
    if (asker) mapQuestion.reporter = asker
    questions.push(mapQuestion)
    // Now and then, the Journalist from the emails asks one of the first four, with a word about the emails first
    const cameo = press.cameo
    const asked = questions.slice(0, 4).filter(q => q.reporter)
    if (cameo && asked.length && random() < CAMEO_CHANCE) {
        const q = pick(asked, random)
        const openers = CAMEO_OPENERS[cameo.last] || CAMEO_OPENERS.none
        const { last, ...asker } = cameo // eslint-disable-line no-unused-vars
        q.reporter = { ...asker, line: `${pick(openers, random)} ${q.reporter.line}` }
    }
    return { questions, answers: [] }
}
// "Find Miami on the map!", or "Find Perth, Australia on the map!" when another well-known Perth is elsewhere
export const mapQuestionText = (city) => `Find ${city.name}${NAMESAKES.has(city.name) ? `, ${countryLabel(city.country)}` : ''} on the map!`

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

export const mapReputation = (km, unit = 'km') => (km == null ? 0 : mapBands(unit).find(([within]) => inUnit(km, unit) <= within)?.[1] ?? 0)

// How the journalists took it, for the summary: their face (one of overjoyed, happy, pleased, meh, unhappy, the pictures in
// assets/misc), and the headline and subheading on the next morning's front page. Out of 50: a perfect score is
// overjoyed; 35-45 happy; 25-30 pleased; 5-20 meh; nothing unhappy. Several of each, so it isn't the same paper every day
const HEADLINES = {
    overjoyed: [
        'Flawless! Manager leaves the press speechless',
        'Perfect score: Manager answers every question',
        '“Is there anything they don’t know?” Press left stunned',
        'Manager’s geography masterclass silences the room',
        'Not a single slip as Manager sweeps press conference',
    ],
    happy: [
        'Manager aces the daily press grilling',
        'Sharp answers win over the press pack',
        'Confident Manager takes questions in their stride',
        'Manager impresses reporters with world knowledge',
        'Press conference a triumph for the Manager',
    ],
    pleased: [
        'Manager holds their own under questioning',
        'Steady showing at the morning press conference',
        'Mixed bag, but Manager keeps their cool',
        'Manager survives the press pack mostly unscathed',
        'Solid if unspectacular briefing from the Manager',
    ],
    meh: [
        'Manager stumbles through press conference',
        'Awkward pauses as Manager fumbles questions',
        '“I’ll get back to you”: Manager struggles with press',
        'Shaky briefing raises eyebrows among reporters',
        'Manager left scratching their head at press conference',
    ],
    unhappy: [
        'Press smell blood as Manager draws a blank',
        'Not one right answer: Manager’s press conference flops',
        '“Where’s that?” Manager stumped at every turn',
        'Silence, then sniggers: a press conference to forget',
        'Geography? Never heard of it, say press',
    ],
}

// The line under the headline: how the Manager did, as the paper tells it. Picked like the headline, but separately, so
// the two don't always come in the same pairs
const SUBHEADINGS = {
    overjoyed: [
        'The Manager delivered a flawless performance, answering every question without breaking a sweat.',
        'Not a single question went unanswered as the Manager dazzled the press.',
        'Reporters were left lost for words by the Manager’s command of world geography.',
        'A faultless display from the Manager had the press pack nodding in admiration.',
    ],
    happy: [
        'The Manager delivered a confident performance, with only the odd slip.',
        'Quick, assured answers from the Manager impressed the assembled reporters.',
        'The Manager handled the press with ease and left on a high.',
        'A strong showing from the Manager, who answered most questions with confidence.',
    ],
    pleased: [
        'The Manager delivered a stable performance under questioning.',
        'A steady, if unremarkable, outing for the Manager in front of the press.',
        'The Manager got through the questions with a respectable showing.',
        'Some good answers and a few misses made for a fair morning for the Manager.',
    ],
    meh: [
        'The Manager struggled to find answers, leaving reporters unconvinced.',
        'Long pauses and wrong answers made for an uncomfortable morning for the Manager.',
        'The Manager managed a few answers, but the press were far from impressed.',
        'Reporters exchanged glances as the Manager fumbled through their questions.',
    ],
    unhappy: [
        'The Manager failed to answer a single question correctly. Some reporters were even sniggering.',
        'A morning to forget as the Manager drew a blank on every question.',
        'Reporters struggled to hide their laughter as the Manager missed question after question.',
        'Not one right answer from the Manager, and the press noticed.',
    ],
}

// How the journalists took it, from the Reputation earned out of MAX_REP. seed picks which headline runs: the same seed
// always gives the same one, so a meeting's front page doesn't change when it's reopened (the summary passes its questions)
export function reactionFor(rep, seed = '') {
    let face
    if (rep >= MAX_REP) face = 'overjoyed'
    else if (rep >= 35) face = 'happy'
    else if (rep >= 25) face = 'pleased'
    else if (rep > 0) face = 'meh'
    else face = 'unhappy'
    let hash = 0
    for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
    const headlines = HEADLINES[face]
    const subheadings = SUBHEADINGS[face]
    // The subheading goes by a different part of the number, so it doesn't follow the headline
    return { face, headline: headlines[hash % headlines.length], verdict: subheadings[Math.floor(hash / 7) % subheadings.length] }
}

// Whether the player has started the press conference (pressed Start on its intro), as opposed to only having opened it.
// A meeting saved before the intro existed counts as started once it has a clock running or an answer.
export const meetingStarted = (meeting) => !!(meeting && (meeting.started || meeting.clock || meeting.mapStartedAt || meeting.answers?.length))

export function loadMeeting() {
    try { return JSON.parse(localStorage.getItem(PRESS_MEETING_KEY)) || null } catch { return null }
}
export function saveMeeting(meeting) {
    try { localStorage.setItem(PRESS_MEETING_KEY, JSON.stringify(meeting)) } catch { /* storage blocked: it just won't survive a reload */ }
}
export function clearMeeting() {
    try { localStorage.removeItem(PRESS_MEETING_KEY) } catch { /* storage blocked */ }
}
