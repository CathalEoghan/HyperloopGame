// Shared search matching for the Cities and Development pages (bug #109). Ignores case, accents
// and spacing/punctuation, and maps letters that don't split into letter + accent (ł, ø, ß…) to
// their plain forms, so "Wroclaw", "Lodz", "Washington DC", "St Louis" and "cafe" all match.
const PLAIN_LETTERS = { 'ł': 'l', 'ŀ': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ı': 'i', 'þ': 'th', 'ħ': 'h' }
 
export function normaliseForSearch(text) {
    return String(text ?? '')
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[łŀøđðßæœıþħ]/g, ch => PLAIN_LETTERS[ch])
        .replace(/[^\p{L}\p{N}]/gu, '')
}
 
export function matchesSearch(text, query) {
    return normaliseForSearch(text).includes(normaliseForSearch(query))
}

// American spellings to the game's British ones, word by word: shared by the Settings search (settingsSearch.js) and the
// plainer searches (Achievements, Shop, Emails) through matchesText
export const AMERICAN_TO_BRITISH = {
    color: 'colour', colors: 'colours', colored: 'coloured', colorful: 'colourful', colorblind: 'colourblind', gray: 'grey',
    meter: 'metre', meters: 'metres', kilometer: 'kilometre', kilometers: 'kilometres', center: 'centre', theater: 'theatre',
    license: 'licence', licenses: 'licences', favorite: 'favourite', favorites: 'favourites', behavior: 'behaviour',
    customize: 'customise', minimize: 'minimise', minimized: 'minimised', optimize: 'optimise', analyze: 'analyse',
    traveler: 'traveller', travelers: 'travellers', neighbor: 'neighbour', neighbors: 'neighbours', jewelry: 'jewellery',
}
export const britishSpelling = text => String(text ?? '').replace(/[A-Za-z]+/g, w => AMERICAN_TO_BRITISH[w.toLowerCase()] || w)

// A plain name-or-description search (Achievements, Shop, Emails): as matchesSearch - case, accents, spaces and
// punctuation don't matter ("jose" finds José, "pop ups" finds Pop-Ups) - and American spellings find British ones
export function matchesText(text, query) {
    return matchesSearch(text, query) || matchesSearch(text, britishSpelling(query))
}

// Other ways of writing what a development or upgrade is called: [what someone might type, what the game calls it], both as
// normaliseForSearch makes them. American spellings for the game's British ones, and other everyday names for the same
// thing. Longer phrases come first, so "movietheater" becomes "cinema" before "theater" becomes "theatre".
const DEVELOPMENT_ALIASES = [
    ['movietheater', 'cinema'], ['movietheatre', 'cinema'], ['movies', 'cinema'],
    ['sweetshop', 'candystore'], ['sweets', 'candy'],
    ['carhire', 'carrental'],
    ['adcampaign', 'advertisingcampaign'],
    ['bungy', 'bungee'], ['bungeejumping', 'bungeejump'],   // bungy: the New Zealand spelling
    ['walkway', 'pedestrianaccess'], ['footpath', 'pedestrianaccess'], ['sidewalk', 'pedestrianaccess'], ['pavement', 'pedestrianaccess'],
    ['signage', 'signposting'], ['wayfinding', 'signposting'],
    ['winterclothes', 'thermalwear'], ['winterwear', 'thermalwear'], ['wintercoat', 'thermalwear'], ['coat', 'thermalwear'], ['thermals', 'thermalwear'],
    ['cookies', 'biscuits'], ['cookie', 'biscuit'], ['biscuitshop', 'biscuitsshop'], ['biscuitstore', 'biscuitsshop'],   // the game's name has the s in the middle
    ['stall', 'stand'], ['stand', 'stall'],   // the game has both (Pastries Stall, Frozen Cocktail Stand)
    ['leathershop', 'leathergoodsstore'], ['leatherstore', 'leathergoodsstore'],
    ['hairdresser', 'hairsalon'],
    ['frozenyogurt', 'yoghurt'], ['frozenyoghurt', 'yoghurt'],
    ['chilli', 'chili'], ['donut', 'doughnut'], ['yogurt', 'yoghurt'],
    ['jewelry', 'jewellery'], ['jewelry', 'jewel'], ['jewelery', 'jewellery'], ['jewelery', 'jewel'],
    ['theater', 'theatre'], ['center', 'centre'], ['parlor', 'parlour'], ['whiskey', 'whisky'],
    ['football', 'soccer'], ['chemist', 'pharmacy'], ['drugstore', 'pharmacy'], ['optometrist', 'optician'],
    ['mobile', 'phone'], ['cellphone', 'phone'], ['laundromat', 'laundry'], ['launderette', 'laundry'],
    ['boba', 'bubbletea'], ['gelato', 'icecream'], ['fries', 'chips'], ['fitness', 'gym'],
    // Everyday words for what a development is, that aren't in its name
    ['leftluggage', 'luggagestorage'], ['lockers', 'luggagestorage'], ['drycleaning', 'drycleaner'], ['laundrette', 'laundry'],
    ['groceries', 'supermarket'], ['grocery', 'supermarket'], ['pizza', 'pizzeria'], ['motel', 'budgethotel'],
    ['shisha', 'hookah'], ['perfume', 'fragrance'], ['makeup', 'cosmetics'], ['eyewear', 'optician'], ['tobacco', 'cigar'],
    ['videogame', 'gaming'], ['lgbt', 'gay'], ['bicycle', 'bike'], ['cycling', 'bike'], ['taxi', 'rideshare'], ['uber', 'rideshare'],
    ['vinyl', 'records'], ['gambling', 'casino'], ['stars', 'planetarium'], ['bbq', 'barbecue'], ['doner', 'kebab'], ['shawarma', 'kebab'],
    ['croissant', 'bakery'], ['bread', 'bakery'], ['pastry', 'pastries'], ['chocolate', 'chocolat'], ['sandwich', 'deli'],
    ['capsule', 'sleepingpods'], ['nap', 'sleepingpods'], ['office', 'coworking'], ['doctor', 'healthclinic'], ['medical', 'healthclinic'],
    ['firstaid', 'healthclinic'], ['souvenir', 'giftshop'], ['flower', 'florist'], ['bouldering', 'climbing'], ['skiing', 'skistore'],
    ['pingpong', 'tabletennis'], ['kids', 'childrens'], ['children', 'childrens'], ['playarea', 'softplay'],
    ['vegetarian', 'vegan'], ['veggie', 'vegan'], ['plantbased', 'vegan'],
    ['billiards', 'poolhall'], ['billiard', 'poolhall'], ['snooker', 'poolhall'], ['poolroom', 'poolhall'], ['boardgames', 'boardgame'], ['tabletop', 'boardgame'], ['allnight', '24hourdiner'], ['latenight', '24hourdiner'], ['24hr', '24hour'],
    ['sportspub', 'sportsbar'], ['psychic', 'fortuneteller'], ['tarot', 'fortuneteller'], ['palmreader', 'fortuneteller'], ['pretzel', 'pretzelstand'], ['pasta', 'italianrestaurant'], ['trattoria', 'italianrestaurant'], ['bagels', 'bagelshop'],
    ['newsstand', 'newsagent'], ['newspaper', 'newsagent'], ['magazine', 'newsagent'], ['hiddenbar', 'speakeasy'], ['secretbar', 'speakeasy'],
    ['suitcase', 'luggagestore'], ['travelgoods', 'luggagestore'], ['travelbag', 'luggagestore'], ['baggage', 'luggage'],
]

// The Development page's search: as matchesSearch, but also finding a development by another spelling or name for it
// (DEVELOPMENT_ALIASES: "chilli", "donut", "theater", "football"...), by "shop" for a store and "store" for a shop ("toy
// shop", "coffee store"), by a plural ("doughnuts"), and by "and" for an "&" ("fish and chips").
export function matchesDevelopment(name, query) {
    const q = normaliseForSearch(query)
    if (!q) return true
    const texts = [normaliseForSearch(name)]
    const queries = new Set([q])
    // "and" typed as a word for a name's "&" ("fish and chips" for Fish & Chips): the word is dropped, as the "&" is. Only
    // as a word, so "stand" doesn't find Lost & Found ("lostandfound" contains "stand")
    if (String(name ?? '').includes('&') && /\band\b/i.test(query)) queries.add(normaliseForSearch(String(query).replace(/\band\b/gi, ' ')))
    for (const [typed, called] of DEVELOPMENT_ALIASES) {
        for (const x of [...queries]) {
            if (x.includes(typed)) { queries.add(x.split(typed).join(called)); continue }
            // Still being typed ("chill" on the way to "chilli"): the end of what's typed starts one of these words, so
            // that bit is read as the game's word - otherwise the results would vanish until the word was finished
            for (let n = Math.min(x.length, typed.length - 1); n >= 4; n--) {
                const tail = x.slice(-n)
                if (typed.startsWith(tail) && !called.startsWith(tail)) { queries.add(x.slice(0, -n) + called); break }
            }
        }
    }
    for (const x of [...queries]) {
        if (x.length > 3 && x.endsWith('s')) queries.add(x.slice(0, -1))
        if (x.includes('shop')) queries.add(x.replace(/shop/g, 'store'))
        if (x.includes('store')) queries.add(x.replace(/store/g, 'shop'))
    }
    return [...queries].some(x => texts.some(t => t.includes(x)))
}
 
// Shorthand and alternative names for the city/country search boxes. Each key is a nickname; each
// value is the country (or countries) the game stores it under. The UK is England + Scotland +
// Wales: the Northern Irish cities (Belfast, Derry) are stored under "Ireland", so they are left out.
const UK = ['England', 'Scotland', 'Wales']
const PLACE_ALIASES = {
    // United Kingdom
    uk: UK, gb: UK, gbr: UK, greatbritain: UK, britain: UK, unitedkingdom: UK, ukofgreatbritain: UK,
    // United States
    usa: ['United States of America'], us: ['United States of America'], unitedstates: ['United States of America'],
    america: ['United States of America'], usofa: ['United States of America'], theus: ['United States of America'],
    theusa: ['United States of America'], states: ['United States of America'], murica: ['United States of America'],
    // Gulf
    uae: ['United Arab Emirates'], emirates: ['United Arab Emirates'], ksa: ['Saudi Arabia'],
    // Asia / Pacific
    prc: ['China'], peoplesrepublicofchina: ['China'], roc: ['Taiwan'], republicofchina: ['Taiwan'],
    rok: ['South Korea'], republicofkorea: ['South Korea'], hk: ['Hong Kong'], png: ['Papua New Guinea'],
    nz: ['New Zealand'], aotearoa: ['New Zealand'], oz: ['Australia'], aus: ['Australia'],
    fsm: ['Federated States of Micronesia'], burma: ['Myanmar'], turkiye: ['Turkey'],
    // Europe
    holland: ['The Netherlands'], nl: ['The Netherlands'], netherlands: ['The Netherlands'],
    czechrepublic: ['Czechia'], macedonia: ['North Macedonia'], bosnia: ['Bosnia and Herzegovina'],
    bih: ['Bosnia and Herzegovina'], swiss: ['Switzerland'], eire: ['Ireland'], roi: ['Ireland'],
    deutschland: ['Germany'], espana: ['Spain'], italia: ['Italy'], hellas: ['Greece'],
    // Africa / Americas / other
    drc: ['Democratic Republic of the Congo'], drcongo: ['Democratic Republic of the Congo'],
    congokinshasa: ['Democratic Republic of the Congo'], zaire: ['Democratic Republic of the Congo'],
    congobrazzaville: ['Republic of the Congo'],
    rsa: ['South Africa'], za: ['South Africa'], cotedivoire: ['Ivory Coast'], caboverde: ['Cape Verde'],
    bahamas: ['The Bahamas'], tt: ['Trinidad and Tobago'], trinidad: ['Trinidad and Tobago'],
    domrep: ['Dominican Republic'], pr: ['Puerto Rico'],
    // Former names, and what some countries call themselves
    persia: ['Iran'], siam: ['Thailand'], ceylon: ['Sri Lanka'], easttimor: ['Timor-Leste'], formosa: ['Taiwan'], abyssinia: ['Ethiopia'],
    kampuchea: ['Cambodia'], rhodesia: ['Zimbabwe', 'Zambia'], brasil: ['Brazil'], nippon: ['Japan'], nihon: ['Japan'], osterreich: ['Austria'],
    polska: ['Poland'], suomi: ['Finland'], sverige: ['Sweden'], norge: ['Norway'], danmark: ['Denmark'], hrvatska: ['Croatia'], cymru: ['Wales'],
}
const ALIAS_KEYS = Object.keys(PLACE_ALIASES)
// Whether a query is one of those shorthands as a whole ("usa", "america", "uk"): the Journal then leaves out its
// continent matches, so "america" is the USA rather than every country in South America too
export const isPlaceAlias = query => !!PLACE_ALIASES[normaliseForSearch(query)]

// The countries a query stands for, as normalised names ('' if the query isn't a shorthand).
// A whole-word shorthand (UK, USA, UAE...) stands for only those countries, so "UK" gives
// England/Scotland/Wales and not Ukraine. A long alias typed part-way ("unitedk", "greatb") also adds
// its countries on top of the normal matches.
function aliasCountries(query) {
    const q = normaliseForSearch(query)
    if (!q) return { exact: null, partial: [] }
    if (PLACE_ALIASES[q]) return { exact: PLACE_ALIASES[q].map(normaliseForSearch), partial: [] }
    const partial = q.length >= 5
        ? ALIAS_KEYS.filter(k => k.length > q.length && k.startsWith(q)).flatMap(k => PLACE_ALIASES[k].map(normaliseForSearch))
        : []
    return { exact: null, partial }
}

// Nicknames for single cities. Each key is the nickname (as normaliseForSearch makes it); each value is the city names the
// game stores it under. A nickname adds its cities on top of the normal name matches, so "ny" still finds Sydney and the
// rest, and "la" still finds every city with "la" in it - it just also brings up New York / Los Angeles.
const CITY_ALIASES = {
    nyc: ['New York'], ny: ['New York'], bigapple: ['New York'], newyorkcity: ['New York'],
    la: ['Los Angeles'], sf: ['San Francisco'], frisco: ['San Francisco'], nola: ['New Orleans'],
    kl: ['Kuala Lumpur'], hcmc: ['Ho Chi Minh City'], saigon: ['Ho Chi Minh City'], cdmx: ['Mexico City'],
    stpetersburg: ['Saint Petersburg'], stpete: ['Saint Petersburg'],
    indy: ['Indianapolis'], cincy: ['Cincinnati'],
    fes: ['Fez'],   // Fès, the local (and French) spelling
    halstatt: ['Hallstatt'],   // a common misspelling
    stonetown: ['Zanzibar City'],   // its famous old town
    tierradelfuego: ['Ushuaia'],   // its island and province
    denpasar: ['Bali'],   // Bali's capital: the city was listed under its name until it was renamed to Bali
    cartagenadeindias: ['Cartagena'],   // its full name
    valpo: ['Valparaíso'],   // its everyday nickname in Chile
    northernireland: ['Belfast', 'Derry'], ni: ['Belfast', 'Derry'],   // filed under Ireland (see PLACE_ALIASES)
    // Former names, still widely used or met in books
    bombay: ['Mumbai'], calcutta: ['Kolkata'], madras: ['Chennai'], bengaluru: ['Bangalore'], benares: ['Varanasi'], poona: ['Pune'],
    peking: ['Beijing'], pekin: ['Beijing'], canton: ['Guangzhou'], kowloon: ['Hong Kong'], macao: ['Macau'], rangoon: ['Yangon'],
    kiev: ['Kyiv'], odessa: ['Odesa'], lvov: ['Lviv'], lwow: ['Lviv'], lemberg: ['Lviv'], kishinev: ['Chișinău'],
    leningrad: ['Saint Petersburg'], petrograd: ['Saint Petersburg'], constantinople: ['Istanbul'], byzantium: ['Istanbul'], angora: ['Ankara'],
    danzig: ['Gdańsk'], breslau: ['Wrocław'], cracow: ['Kraków'], pressburg: ['Bratislava'], vilna: ['Vilnius'], reval: ['Tallinn'],
    salonica: ['Thessaloniki'], tiflis: ['Tbilisi'], frunze: ['Bishkek'], almaata: ['Almaty'], nursultan: ['Astana'],
    ulanbator: ['Ulaanbaatar'], ulaanbator: ['Ulaanbaatar'], katmandu: ['Kathmandu'], jiddah: ['Jeddah'], marrakesh: ['Marrakech'],
    oporto: ['Porto'], bayrut: ['Beirut'],
    // What the cities call themselves (and the German spellings with ue/oe for ü/ö)
    wien: ['Vienna'], munchen: ['Munich'], muenchen: ['Munich'], koln: ['Cologne'], koeln: ['Cologne'], nurnberg: ['Nuremberg'], nuernberg: ['Nuremberg'],
    zuerich: ['Zurich'], duesseldorf: ['Düsseldorf'], praha: ['Prague'], roma: ['Rome'], firenze: ['Florence'], venezia: ['Venice'],
    napoli: ['Naples'], milano: ['Milan'], torino: ['Turin'], lisboa: ['Lisbon'], sevilla: ['Seville'], geneve: ['Geneva'], genf: ['Geneva'],
    kobenhavn: ['Copenhagen'], warszawa: ['Warsaw'], moskva: ['Moscow'], athina: ['Athens'], bruxelles: ['Brussels'], brussel: ['Brussels'],
    denhaag: ['The Hague'], sgravenhage: ['The Hague'], antwerpen: ['Antwerp'], goteborg: ['Gothenburg'],
}
const cityAliasMatches = (cityName, query) =>
    (CITY_ALIASES[normaliseForSearch(query)] || []).some(n => normaliseForSearch(n) === normaliseForSearch(cityName))

// True when a city (its name + country) matches what was typed in a city/country search box,
// including shorthands like UK, USA, UAE. A shorthand still finds cities whose own name contains it ("uk" finds Nuuk,
// "pr" finds Prague), it just doesn't match other countries' names by it, so "UK" doesn't bring up Ukraine.
export function matchesPlace(cityName, country, query) {
    const { exact, partial } = aliasCountries(query)
    const c = normaliseForSearch(country)
    if (cityAliasMatches(cityName, query)) return true
    if (exact) return exact.includes(c) || matchesSearch(cityName, query)
    return matchesSearch(cityName, query) || matchesSearch(country, query) || partial.includes(c)
}
