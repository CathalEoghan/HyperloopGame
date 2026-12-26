import { POSTS, FIRST_NAMES_MALE, FIRST_NAMES_FEMALE, SURNAMES } from '../data/hyperLinkData.js'
import { formatClock } from './units.js'
import { MALE_PFPS, FEMALE_PFPS } from '../assets/hyperLinkAssets.js'
import { minutesUntilDeparture } from './time.js'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { makeHandle } from './hyperLinkHandles.js'
import cityCoordinates from '../data/cityCoordinates.js'

// Development names are written in title case ("Pharmacy"), but in a post people write them as ordinary words
// ("the pharmacy"). Only names that are proper nouns or acronyms keep their capitals.
const POST_KEEP_CAPS = { indian: 'Indian', vietnamese: 'Vietnamese', moroccan: 'Moroccan', italian: 'Italian', irish: 'Irish', hyperloop: 'Hyperloop', sim: 'SIM' }
export function inPost(name) {
    return String(name).replace(/[A-Za-zÀ-ÿ]+/g, w => POST_KEEP_CAPS[w.toLowerCase()] || w.toLowerCase())
}


export const DEV_KEY_MAP = {
    'Irish Bar': 'irishBar',
    'Escape Room': 'escapeRoom',
    'Car Museum': 'carMuseum',
    'Hostel': 'hostel',
    'Convenience Store': 'convenienceStore',
    'Kennel': 'kennel',
    'Gym': 'gym',
    'Skincare Store': 'skincareStore',
    'Cinema': 'cinema',
    'Swimwear Store': 'swimwearStore',
    'Smoothie Shop': 'smoothieShop',
    'Spa': 'spa',
    'Costume Store': 'costumeStore',
    'Bakery': 'bakery',
    'Beer Tent': 'beerTent',
    'Pharmacy': 'pharmacy',
    'Yoga Studio': 'yogaStudio',
    'Petting Zoo': 'pettingZoo',
    'Street Food Fair': 'streetFoodFair',
    'Hyperloop Museum': 'hyperloopMuseum',
    'Sim Card Services': 'simCardServices',
    'Watch Store': 'watchStore',
    'Candy Store': 'candyStore',
    'Bookstore': 'bookstore',
    'Bowling Alley': 'bowlingAlley',
    'Mini Golf': 'miniGolf',
    'Nerd Shop': 'nerdShop',
    'Observation Deck': 'observationDeck',
    'Tea House': 'teaHouse',
    'Tennis Courts': 'tennisCourts',
    'Oyster Shack': 'oysterShack',
    'Pancake House': 'pancakeHouse',
    'Chocolatier': 'chocolatier',
    'Taco Restaurant': 'tacoRestaurant',
    'Fashion Chain': 'fashionChain',
    'Train Museum': 'trainMuseum',
    'Spice Market': 'spiceMarket',
    'Snow Globe Store': 'snowGlobeStore',
    'Wine Bar': 'wineBar',
    'Business Hotel': 'businessHotel',
    'Sushi Restaurant': 'sushiRestaurant',
    'Ramen Bar': 'ramenBar',
    'Curry House': 'curryHouse',
    'Thai Restaurant': 'thaiRestaurant',
    'Korean Restaurant': 'koreanRestaurant',
    'Craft Beer Bar': 'craftBeerBar',
    'Luxury Hotel': 'luxuryHotel',
    'Gaming Arcade': 'gamingArcade',
    'Surf Shop': 'surfShop',
    'Antiques Store': 'antiquesStore',
    'Bubble Tea Shop': 'bubbleTeaShop',
    'Cat Café': 'catCafe',
    'Ice Bar': 'iceBar',
    'Comedy Club': 'comedyClub',
    'Luggage Storage': 'luggageStorage',
    'Basketball Courts': 'basketballCourts',
    'Casino': 'casino',
    'Ice Hockey Rink': 'iceHockeyRink',
    'Phone Store': 'phoneStore',
    'Health Clinic': 'healthClinic',
    'Gift Shop': 'giftShop',
    'Fish & Chips': 'fishAndChips',
    'Florist': 'florist',
    'Coffee Shop': 'coffeeShop',
    'Karaoke Bar': 'karaokeBar',
    'Pub': 'pub',
    'Swimming Pool': 'swimmingPool',
    'Toy Store': 'toyStore',
    'Ice Skating Rink': 'iceRink',
    'Sleeping Pods': 'sleepingPods',
    'Pizzeria': 'pizzeria',
    'Fast Food Joint': 'fastFoodJoint',
    'Photo Room': 'photoRoom',
    'Ice Cream Parlour': 'iceCreamParlour',
    'Laser Tag': 'laserTag',
    'Chess Club': 'chessClub',
    'Cocktail Bar': 'cocktailBar',
    'Car Rental': 'carRental',
    'Climbing Centre': 'climbingCentre',
    'Indoor Surfing': 'indoorSurfing',
    'Wrestling Arena': 'wrestlingArena',
    'Beer Store': 'beerStore',
    'Art Gallery': 'artGallery',
    'History Museum': 'historyMuseum',
    'Table Tennis Court': 'tableTennisCourt',
    'Hamburger Restaurant': 'hamburgerRestaurant',
    'Night Lounge': 'nightLounge',
    'Metal Bar': 'metalBar',
    'Steak House': 'steakHouse',
    'Hot Dog Restaurant': 'hotDogRestaurant',
    'Theatre': 'theatre',
    'Budget Hotel': 'budgetHotel',
    'Aquarium': 'aquarium',
    'Jazz Lounge': 'jazzBar',
    'Music Store': 'musicStore',
    'Dance Studio': 'danceStudio',
    'Rock Bar': 'rockBar',
    'Bed & Breakfast': 'bedAndBreakfast',
    'Live Music Lounge': 'liveMusicLounge',
    'Waffle House': 'waffleHouse',
    'Shoe Store': 'shoeStore',
    'Jewellery Shop': 'jewelleryStore',
    'Barber Shop': 'barberShop',
    'Hair Salon': 'hairSalon',
    'Bike Rental': 'bikeRental',
    'Laundry Room': 'laundryRoom',
    'Co-Working Space': 'coWorkingSpace',
    'Supermarket': 'supermarket',
    'Bungee Jump': 'bungeeJump',
    'Wine Shop': 'wineShop',
    'Fried Chicken Shop': 'friedChickenShop',
    'Trampoline Park': 'trampolinePark',
    'Doughnut Shop': 'doughnutShop',
    'Sauna': 'sauna',
    'Planetarium': 'planetarium',
    'Tattoo Parlour': 'tattooParlour',
    "Children's Soft Play": 'childrensSoftPlay',
    'Kebab Shop': 'kebabShop',
    'Thrift Store': 'thriftStore',
    'Dim Sum Restaurant': 'dimSumRestaurant',
    'Records Store': 'recordsStore',
    'Nail Salon': 'nailSalon',
    'Hot Pot Restaurant': 'hotPotRestaurant',
    'Indoor Soccer': 'indoorSoccer',
    'Grand Hotel': 'grandHotel',
    'Tapas Restaurant': 'tapasRestaurant',
    'Sunglasses Store': 'sunglassesStore',
    'Massage Parlour': 'massageParlour',
    'Crêperie': 'creperie',
    'Electronics Store': 'electronicsStore',
    'Whisky Bar': 'whiskyBar',
    'Jerk Chicken Shop': 'jerkChickenShop',
    'Burrito Restaurant': 'burritoRestaurant',
    'Optician': 'optician',
    'Barbecue Restaurant': 'barbecueRestaurant',
    'Party Shop': 'partyShop',
    'Phone Repair': 'phoneRepair',
    'Salad Bar': 'saladBar',
    'Vegan Restaurant': 'veganRestaurant',
    'Speakeasy': 'speakeasy',
    'Newsagent': 'newsagent',
    'Pool Hall': 'poolHall',
    'Board Game Café': 'boardGameCafe',
    '24-Hour Diner': 'twentyFourHourDiner',
    'Sports Bar': 'sportsBar',
    'Fortune Teller': 'fortuneTeller',
    'Pretzel Stand': 'pretzelStand',
    'Italian Restaurant': 'italianRestaurant',
    'Bagel Shop': 'bagelShop',
    'Luggage Store': 'luggageStore',
    'Ski Store': 'skiStore',
    'Frozen Cocktail Stand': 'frozenCocktailStand',
    'Cupcake Store': 'cupcakeStore',
    'Cosmetics Store': 'cosmeticsStore',
    'Ride Share Kiosks': 'rideShareKiosks',
    'Noodle Bar': 'noodleBar',
    'Sports Store': 'sportsStore',
    'Beach-Themed Bar': 'beachThemedBar',
    'Falafel Restaurant': 'falafelRestaurant',
    'Postcard Shop': 'postcardShop',
    'Dry Cleaner': 'dryCleaner',
    'Cheese Shop': 'cheeseShop',
    'Stationery Shop': 'stationeryShop',
    'Sculpture Exhibition': 'sculptureExhibition',
    'Lobster Roll Shack': 'lobsterRollShack',
    'Outdoors Store': 'outdoorsStore',
    'Tropical Juice Bar': 'tropicalJuiceBar',
    'Pho Bar': 'phoBar',
    'Hookah Lounge': 'hookahLounge',
    'High-End Boutique': 'highEndBoutique',
    'Coffee Roastery': 'coffeeRoastery',
    'Fishing Store': 'fishingStore',
    'Gay Bar': 'gayBar',
    'Indian Restaurant': 'indianRestaurant',
    'Baseball Shop': 'baseballShop',
    'Ancient History Exhibit': 'ancientHistoryExhibit',
    'Cake Shop': 'cakeShop',
    'Bazaar': 'bazaar',
    'Rum Tasting': 'rumTasting',
    'Seafood Restaurant': 'seafoodRestaurant',
    'Vietnamese Restaurant': 'vietnameseRestaurant',
    'Italian Deli': 'italianDeli',
    'Sourdough Café': 'sourdoughCafe',
    'Soup Stall': 'soupStall',
    'Cigar Shop': 'cigarShop',
    'Crab Shack': 'crabShack',
    'Chai House': 'chaiHouse',
    'Leather Goods Store': 'leatherGoodsStore',
    'Safari Hotel': 'safariHotel',
    'Caviar Bar': 'caviarBar',
    'Carpet Emporium': 'carpetEmporium',
    'Açaí Bar': 'acaiBar',
    'Curio Shop': 'curioShop',
    'Resort Hotel': 'resortHotel',
    'Boutique Hotel': 'boutiqueHotel',
    'Swanky Hotel': 'swankyHotel',
    'Salsa Bar': 'salsaBar',
    'Tango Bar': 'tangoBar',
    'Mariachi Bar': 'mariachiBar',
    'Biryani Restaurant': 'biryaniRestaurant',
    'Meze Restaurant': 'mezeRestaurant',
    'Candle Shop': 'candleShop',
    'Car Accessories': 'carAccessories',
    'Ceviche Restaurant': 'cevicheRestaurant',
    'Fragrance Store': 'fragranceStore',
    'Hat Shop': 'hatShop',
    'Satay Restaurant': 'satayRestaurant',
    'Handbag Shop': 'handbagShop',
    'Soap Store': 'soapStore',
    'Moroccan Restaurant': 'moroccanRestaurant',
    'Art Market': 'artMarket',
    'Scarf Shop': 'scarfShop',
    'Necktie Shop': 'necktieShop',
    'Yoghurt Shop': 'yoghurtShop',
    'Thermal Wear Store': 'thermalWearStore',
    'Shrimp Restaurant': 'shrimpRestaurant',
    'Fresh Fruit Stall': 'freshFruitStall',
    'Biking Accessories Store': 'bikingAccessoriesStore',
    'Pastries Stall': 'pastriesStall',
    'Sandal Store': 'sandalStore',
    'Knitwear Shop': 'knitwearShop',
    'Chili Restaurant': 'chiliRestaurant',
    'Arepa Restaurant': 'arepaRestaurant',
    'Incense Store': 'incenseStore',
    'Jollof Rice Restaurant': 'jollofRiceRestaurant',
    'Tofu Restaurant': 'tofuRestaurant',
    'Silk & Embroidery Shop': 'silkEmbroideryShop',
    'Couscous Restaurant': 'couscousRestaurant',
    'Squid Shack': 'squidShack',
    'Sausage Shop': 'sausageShop',
    'Biscuits Shop': 'biscuitsShop',
    'Marzipan Café': 'marzipanCafe',
    'Ceramics Store': 'ceramicsStore',
}

export const UPGRADE_KEY_MAP = {
    'Free Wi-Fi': 'freeWifi',
    'Arrivals Hall Renovation': 'arrivalsHallRenovation',
    'Better Signposting': 'betterSignposting',
    'Pedestrian Access Improvements': 'pedestrianAccessImprovements',
    'Lost & Found Office': 'lostAndFound',
    'Social Media Managers': 'socialMediaManagers',
    'Passenger Appreciation Initiatives': 'passengerAppreciation',
    'VIP Pods': 'vipPods',
    'Anniversary Sales': 'anniversarySales',
    'Prayer Room': 'prayerRoom',
    'Personal Styling Retinue': 'personalStylingRetinue',
    'Local Airport Links': 'localAirportLinks',
    'Billboard Design Overhauls': 'billboardDesignOverhauls',
    'Southern Hemisphere Trade Agreements': 'southernHemisphereTradeAgreements',
    'Terminal Radio': 'terminalRadio',
    'Train Station': 'trainStation',
    'Quiet Room': 'quietRoom',
    'Bank': 'bank',
    'Event Hall': 'eventHall',
    'Staff Cafeteria Renovations': 'staffCafeteriaRenovations',
    'Indoor Garden': 'indoorGarden',
    'Postal Office': 'postOffice',
    'Business Lounge Renovations': 'businessLoungeRenovations',
    'Anti-Littering Campaign': 'antiLitteringCampaign',
    'Hyperloop Pod Refurbishments': 'hyperloopPodRefurbishments',
    'Customer Service Centre': 'customerServiceCentre',
    'Plush Terminal Seating': 'plushTerminalSeating',
    'Soda Machines': 'sodaMachines',
    'Taxi Depot': 'taxiDepot',
    'Free Staff Breakfasts': 'freeStaffBreakfasts',
    'Mural Commissions': 'muralCommissions',
    'Palatial Interior Renovations': 'palatialInteriorRenovations',
    'Free Phone Charging Stations': 'freePhoneChargingStations',
    'Cross-Terminal Rickshaw Service': 'crossTerminalRickshawService',
    'Uniform Redesign': 'uniformRedesign',
    'Complimentary Onboard Coffee': 'complimentaryOnboardCoffee',
    'Christmas Day Festival': 'christmasDayFestival',
    'Fine Whisky Imports': 'fineWhiskyImports',
    'Water Taxi Transfers': 'waterTaxiTransfers',
    'Bus Transfers': 'busTransfers',
    'Experimental Technology': 'experimentalTechnology',
    'Personal Image Branding': 'personalImageBranding',
    'Superior Coffee Imports': 'superiorCoffeeImports',
    'Crime Prevention Campaign': 'crimePreventionCampaign',
    'Embassy Hotline Centre': 'embassyHotlineCentre',
    'Halloween Fair': 'halloweenFair',
    'Improved Restroom Facilities': 'improvedRestroomFacilities',
    'Currency Exchange Centre': 'currencyExchangeCentre',
    "New Year's Celebrations": 'newYearsCelebrations',
    'Fourth of July Shows': 'fourthOfJulyShows',
    "Valentine's Day Sales": 'valentinesDaySales',
    'Easter Weekend Deals': 'easterWeekendDeals',
    'Tram Depot': 'tramDepot',
    'Ferry Terminal': 'ferryTerminal',
    'Integrated Metro System': 'integratedMetroSystem',
    'Travel Agency': 'travelAgency',
    'Emergency Training': 'emergencyTraining',
    'Expanded Duty-Free': 'expandedDutyFree',
    'Outdoor Garden': 'outdoorGarden',
    'Dedicated Motorcycle Parking': 'dedicatedMotorcycleParking',
    'Local Tours': 'localTours',
    'Expanded Parking Facilities': 'expandedParkingFacilities',
    'Information Centre': 'informationCentre',
    'Nighttime Pay Incentives': 'nighttimePayIncentives',
    'Evening Staff Meal Tickets': 'eveningStaffMealTickets',
    'Complimentary Afternoon Staff Meals': 'complimentaryAfternoonStaffMeals',
    'Passenger Loyalty Scheme': 'passengerLoyaltyScheme',
    'Credit Card Lounges': 'creditCardLounges',
    'Business-Class Cabins': 'businessClassCabins',
    "Workers' Solidarity Fund": 'workersSolidarityFund',
    'Map Room': 'mapRoom',
    'Security Streamlining': 'securityStreamlining',
    'Expanded Family Rooms': 'expandedFamilyRooms',
    "Founders' Hall": 'foundersHall',
    // The Rank 10 and Rank 50 upgrades: their posts used to be rank milestone posts, shown only for a few ranks
    'Commemorative Displays': 'commemorativeDisplays',
    'Early Retirement': 'earlyRetirement',
    'Temperature Regulation Enhancements': 'temperatureRegulationEnhancements',
    'Translation Service Augmentations': 'translationServiceAugmentations',
    'Improved Accessibility Services': 'improvedAccessibilityServices',
    'Improved Cycling Infrastructure': 'improvedCyclingInfrastructure',
    'Exterior Beautification Project': 'exteriorBeautificationProject',
    'Premier Wine Imports': 'premierWineImports',
    'Tree Planting Schemes': 'treePlantingSchemes',
    'Reef Conservation Funds': 'reefConservationFunds',
    'Riverside Expansion Project': 'riversideExpansionProject',
    'Star Architect Recruitment': 'starArchitectRecruitment',
}

// Prestige upgrades with their own posts (bought with Prestige Points, not built in a city)
const PRESTIGE_POST_MAP = {
    staffFeedbackForms: 'staffFeedbackForms',
    livestreamEverything: 'livestreamEverything',
}

function getTimeCategory() {
    const h = new Date().getHours()
    if (h >= 6 && h < 12) return 'morning'
    if (h >= 12 && h < 18) return 'afternoon'
    if (h >= 18 && h < 22) return 'evening'
    return 'night'
}

function getDayCategory() {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    return days[new Date().getDay()]
}

// A city's name as one hashtag word, each part capitalised: "Rio de Janeiro" -> "RioDeJaneiro", "Washington, D.C." -> "WashingtonDC"
const cityTag = name => name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('')

// This month's name as written in a post or an upgrade's name ("January")
const currentMonthName = (d = new Date()) => d.toLocaleString('en-GB', { month: 'long' })

// The Travel Packages upgrades, which share three lists of posts between them: one for the continents (always running),
// one for the seasons (each running in its own season) and one for the weekend deals (Saturdays and Sundays)
const CONTINENT_PACKAGES = {
    'European Travel Packages': 'Europe', 'Asian Travel Packages': 'Asia', 'African Travel Packages': 'Africa',
    'North American Travel Packages': 'North America', 'South American Travel Packages': 'South America', 'Oceanian Travel Packages': 'Oceania',
}
const SEASON_PACKAGES = { spring: 'Spring Vacation Packages', summer: 'Summer Holiday Packages', autumn: 'Autumn Getaway Packages', winter: 'Winter Escape Packages' }
// The season as the game's income counts it (EconomyManager.getCurrentSeasonUpgrade): from the home city's hemisphere, so
// December is summer for a terminal in Sydney
function currentSeason(homeCityName, d = new Date()) {
    const lat = cityCoordinates[homeCityName]?.lat
    const month = (d.getMonth() + (typeof lat === 'number' && lat < 0 ? 6 : 0)) % 12
    return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][month]
}

const MONTH_NAMES = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december',
]

function getMonthCategory() {
    return MONTH_NAMES[new Date().getMonth()]
}

// All the posts about the developments and upgrades the player owns share this weight, however many they own,
// so they make up roughly 1 post in 5 (the everyday categories weigh about 15 between them). They used to all
// compete with their own separate weight, which is what flooded the start of a run; sharing one weight between
// however many are owned fixed that part. But each line was also only "used" for the same 3 hours as any other
// post, and with only a handful of developments owned - the common case for most of a run - that shared weight
// keeps landing on the same small pool, so the same couple of lines were coming back again and again inside a
// single run. These specific lines (via firedDevPostIds below) are excluded for the rest of the run once shown,
// not just for 3 hours, and only clear when a new run starts.
const OWNED_POSTS_WEIGHT = 4
// Posts about the Global Events on now in the cities earning for the terminal (connected and scheduled, the same cities
// the events pay or cost in). Each kind of event has its own list (globalEvent_<id>, e.g. globalEvent_royalWedding), so
// every post is written for its event; a kind with no list of its own simply has no posts. A post shows once per time its
// event runs (App.jsx keeps hyperloop_hyperlink_used_event_posts to the events still on), so a kind that comes round
// again weeks later can use its posts again.
const GLOBAL_EVENT_POSTS_WEIGHT = 3

// Posts for the home city (the list is `homeCity_<name in lower case letters only>` in hyperLinkData.js, for the six starter
// cities). The weight puts them at roughly 1 post in 15, so they are noticed without becoming the whole feed.
const HOME_CITY_POSTS_WEIGHT = 1.5


// Easter Sunday of a year (the same calculation the Easter Weekend Deals bonus uses)
function easterSunday(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
    const m = Math.floor((a + 11 * h + 22 * l) / 451)
    return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1)
}

// Posts that only make sense around their date (the upgrade owner still gets them, just not in July):
// Halloween Fair 25-31 October, Christmas Day Festival 20-26 December, Fourth of July Shows 2-5 July, Valentine's Day
// Sales 10-14 February, New Year's Celebrations 28 December-2 January, Easter Weekend Deals Good Friday-Easter Monday.
const OWNED_POST_WINDOWS = {
    halloweenFair: d => d.getMonth() === 9 && d.getDate() >= 25,
    christmasDayFestival: d => d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26,
    fourthOfJulyShows: d => d.getMonth() === 6 && d.getDate() >= 2 && d.getDate() <= 5,
    valentinesDaySales: d => d.getMonth() === 1 && d.getDate() >= 10 && d.getDate() <= 14,
    newYearsCelebrations: d => (d.getMonth() === 11 && d.getDate() >= 28) || (d.getMonth() === 0 && d.getDate() <= 2),
    // Easter moves every year: from Good Friday to Easter Monday
    easterWeekendDeals: d => {
        const easter = easterSunday(d.getFullYear())
        const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
        const days = Math.round((day - easter) / 86400000)
        return days >= -2 && days <= 1
    },
}

// Special days: posts for a day of the year (the lists are `specialDay_<key>` in hyperLinkData.js), shown to every player,
// whether or not they own anything, while the day's window is on. The windows use the player's own calendar date.
// Diwali (the main day) and Lunar New Year (the first day) follow the lunar calendar, so they come from a table of real
// dates, 2026 to 2035; after the last year their posts simply stop until the table is extended. Pancake Day is Shrove
// Tuesday, 47 days before Easter, and Thanksgiving the 4th Thursday of November.
const DIWALI = ['2026-11-08', '2027-10-29', '2028-10-17', '2029-11-05', '2030-10-26', '2031-11-14', '2032-11-02', '2033-10-22', '2034-11-10', '2035-10-30']
const LUNAR_NEW_YEAR = ['2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08']
const SPECIAL_DAY_WEIGHT = 3

// Whole days from `target` (a date at local midnight) to the day `d` falls on: negative before it, positive after
const daysFrom = (d, target) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - target) / 86400000)
// In a window around any of the dates in a table of 'YYYY-MM-DD': `before` days before to `after` days after
const nearTableDate = (table, d, before, after) => table.some(text => {
    const [y, m, day] = text.split('-').map(Number)
    const n = daysFrom(d, new Date(y, m - 1, day))
    return n >= -before && n <= after
})

const SPECIAL_DAYS = {
    stPatricksDay: d => d.getMonth() === 2 && d.getDate() >= 16 && d.getDate() <= 17,
    // The day before Shrove Tuesday too, so the pancakes are talked about ahead of it
    pancakeDay: d => { const n = daysFrom(d, easterSunday(d.getFullYear())); return n === -48 || n === -47 },
    bonfireNight: d => d.getMonth() === 10 && d.getDate() >= 4 && d.getDate() <= 6,
    // The Tuesday before to the Sunday after: the travelling is the point
    thanksgiving: d => {
        const firstThursday = 1 + ((4 - new Date(d.getFullYear(), 10, 1).getDay() + 7) % 7)
        const n = daysFrom(d, new Date(d.getFullYear(), 10, firstThursday + 21))
        return n >= -2 && n <= 3
    },
    // Black Friday (the day after Thanksgiving) to Cyber Monday: the Friday to the Monday after
    blackFriday: d => {
        const firstThursday = 1 + ((4 - new Date(d.getFullYear(), 10, 1).getDay() + 7) % 7)
        const n = daysFrom(d, new Date(d.getFullYear(), 10, firstThursday + 21))
        return n >= 1 && n <= 4
    },
    diwali: d => nearTableDate(DIWALI, d, 2, 2),
    // The eve to the third day
    lunarNewYear: d => nearTableDate(LUNAR_NEW_YEAR, d, 1, 2),
    friday13th: d => d.getDay() === 5 && d.getDate() === 13,
    // The same dates as the seasonal upgrades' own posts (OWNED_POST_WINDOWS above), now for every player
    halloween: d => OWNED_POST_WINDOWS.halloweenFair(d),
    christmas: d => OWNED_POST_WINDOWS.christmasDayFestival(d),
    newYear: d => OWNED_POST_WINDOWS.newYearsCelebrations(d),
    valentines: d => OWNED_POST_WINDOWS.valentinesDaySales(d),
    fourthOfJuly: d => OWNED_POST_WINDOWS.fourthOfJulyShows(d),
    easter: d => OWNED_POST_WINDOWS.easterWeekendDeals(d),
}

// What the terminal wishes everyone on a special day (the ticker reads these): "From everyone here at X, we wish you ..."
// Black Friday has no greeting. The windows are the ones the posts above use.
const SPECIAL_DAY_WISHES = {
    stPatricksDay: "a happy St. Patrick's Day!",
    pancakeDay: 'a happy Pancake Day!',
    bonfireNight: 'a safe and happy Bonfire Night!',
    thanksgiving: 'a happy Thanksgiving!',
    diwali: 'a very happy Diwali!',
    lunarNewYear: 'a happy Lunar New Year!',
    friday13th: 'a lucky Friday the 13th!',
    halloween: 'a happy Halloween!',
    christmas: 'a happy holiday season!',
    newYear: 'a happy New Year!',
    valentines: "a happy Valentine's Day!",
    fourthOfJuly: 'a happy Fourth of July!',
    easter: 'a happy Easter!',
}
// Ramadan and Eid are for the ticker only (they have no posts). The dates follow the moon, and the sighting can move a
// day either way, so these are the expected dates, 2026 to 2035. Ramadan is the 29 days before Eid al-Fitr.
const EID_AL_FITR = ['2026-03-20', '2027-03-09', '2028-02-26', '2029-02-14', '2030-02-04', '2031-01-24', '2032-01-14', '2033-01-02', '2033-12-23', '2034-12-12', '2035-12-01']
const EID_AL_ADHA = ['2026-05-27', '2027-05-17', '2028-05-05', '2029-04-24', '2030-04-14', '2031-04-03', '2032-03-22', '2033-03-12', '2034-03-01', '2035-02-18']
const TICKER_ONLY_WISHES = [
    ['a blessed Ramadan!', d => EID_AL_FITR.some(text => { const [y, m, day] = text.split('-').map(Number); const n = daysFrom(d, new Date(y, m - 1, day)); return n >= -29 && n <= -1 })],
    ['a happy Eid!', d => nearTableDate(EID_AL_FITR, d, 0, 2) || nearTableDate(EID_AL_ADHA, d, 0, 2)],
]
export function specialDayWishes(d = new Date()) {
    return [
        ...Object.entries(SPECIAL_DAY_WISHES).filter(([key]) => SPECIAL_DAYS[key]?.(d)).map(([, wish]) => wish),
        ...TICKER_ONLY_WISHES.filter(([, inWindow]) => inWindow(d)).map(([wish]) => wish),
    ]
}

function buildEligibleCategories(gameState) {
    const {
        purchasedCities, purchasedDevelopments, purchasedUpgrades,
        activeEvent, schedule, arrivals, trigger,
    } = gameState

    const cats = []
    // isOwned marks the development/upgrade/prestige categories added further down, so generateHyperLinkPost
    // knows to exclude a chosen line for the rest of the run (not just 3 hours) once it's been shown.
    const add = (category, weight, data = {}, isOwned = false) => cats.push({ category, weight, data, isOwned })

    add('general', 2)
    add('officialGeneral', 5)
       add(getTimeCategory(), 3)
    add(getDayCategory(), 2)
    const monthCategory = getMonthCategory()
    if (POSTS[monthCategory]?.length) add(monthCategory, 2)
    const today = new Date()
    Object.entries(SPECIAL_DAYS).forEach(([key, inWindow]) => {
        if (POSTS['specialDay_' + key]?.length && inWindow(today)) add('specialDay_' + key, SPECIAL_DAY_WEIGHT)
    })

    // A seasonal upgrade (Valentine's Day Sales, Halloween Fair, ...) fires this trigger the instant it's bought
    // (see App.jsx, "bug #70"), whatever the real date is - OWNED_POST_WINDOWS below exists precisely to stop a
    // seasonal line showing out of season, so it has to gate this immediate post too, not just the regular
    // owned-posts pool further down. Buying Valentine's Day Sales in November just falls through to a normal
    // post instead.
    if (trigger && (!OWNED_POST_WINDOWS[trigger.type] || OWNED_POST_WINDOWS[trigger.type](new Date()))) {
        add(trigger.type, 25, trigger.data || {})
    }

    // Posts about what is on the boards right now. A big timetable has many loops in each window, so each kind of post
    // is drawn once, about one of them picked at random, and counts for at most three loops' worth of weight: otherwise
    // the boards would drown out every other kind of post.
    const onBoard = {}
    const note = (category, weight, data) => { (onBoard[category] ||= { weight, list: [] }).list.push(data) }
    ;(schedule || []).forEach(entry => {
        const diff = minutesUntilDeparture(entry)
        if (diff > 10 && diff <= 30) note('boarding', 4, { boardingCity: entry.name, gateNumber: entry.gate })
        if (diff > 5 && diff <= 10) note('finalCall', 6, { finalCallCity: entry.name, gateNumber: entry.gate })
        if (diff > 0 && diff <= 45 && diff > 30) note('goToGate', 3, { goToGateCity: entry.name, gateNumber: entry.gate })
        if (diff < 0 && diff > -60) note('departed', 3, { departedCity: entry.name })
    })
    // Loops that have arrived in the last hour (only from cities still connected): passengers in the terminal
    const connectedNames = new Set((purchasedCities || []).map(c => c.name))
    ;(arrivals || []).filter(entry => connectedNames.has(entry.name)).forEach(entry => {
        const diff = minutesUntilDeparture(entry)
        if (diff < 0 && diff > -60) note('arrived', 3, { city: entry.name })
    })
    Object.entries(onBoard).forEach(([category, { weight, list }]) => {
        add(category, weight * Math.min(list.length, 3), list[Math.floor(Math.random() * list.length)])
    })

    if (activeEvent?.type === 'positive') add('positiveEvent', 4)
    if (activeEvent?.type === 'negative') add('negativeEvent', 4)

    // Passengers react to the specific event, using its id to find their posts
    const reactionKey = activeEvent?.id ? 'event_' + activeEvent.id : null
    if (reactionKey && POSTS[reactionKey]?.length) {
        add(reactionKey, 6, { occasion: activeEvent.occasion })
    }
    // A Celebrity Sighting that marked a departure (the popup showed its hint): rumours about it. Only then, because
    // they would hint at a flight that doesn't exist otherwise.
    if (activeEvent?.id === 'celebrity_visit' && activeEvent.celebrityHint) add('celebrityDepartureRumour', 8)
    const homeCityKey = gameState.homeCity?.name ? 'homeCity_' + String(gameState.homeCity.name).toLowerCase().replace(/[^a-z]/g, '') : null
    if (homeCityKey && POSTS[homeCityKey]?.length) add(homeCityKey, HOME_CITY_POSTS_WEIGHT)
    if (gameState.reputation < 40) add('lowReputation', 3)
    if (gameState.reputation > 200) add('highReputation', 3)

       // Upgrades count as well as developments: every Enterprise item and most Service items are
    // upgrades, so counting only developments meant the "grow the company" and "lack of services"
    // posts never stopped (bug #111).
    const built = [...purchasedDevelopments, ...(purchasedUpgrades || [])]
    const builtIn = category => built.filter(d => d.category === category).length

    const foodCount = builtIn('Food')
    if (foodCount === 0) add('noFood', 3)
    else if (foodCount > 10) add('manyFood', 2)

    const shoppingCount = builtIn('Shopping')
    if (shoppingCount === 0) add('noShopping', 2)
    else if (shoppingCount > 10) add('manyShopping', 2)
    if (builtIn('Recreation') === 0) add('noRecreation', 2)
    if (builtIn('Service') === 0) add('noService', 2)
    if (builtIn('Enterprise') === 0) add('noEnterprise', 2)

    if (purchasedCities.length < 10) add('fewCities', 2)

    const adCampaigns = purchasedUpgrades.filter(u => u.effectType === 'countryAdvertisingBoost')
    if (adCampaigns.length > 0) {
        const campaign = adCampaigns[Math.floor(Math.random() * adCampaigns.length)]
        add('advertisingCampaign', 2, { campaignCountry: campaign.country })
    }

    const ownedContinents = purchasedUpgrades.map(upg => CONTINENT_PACKAGES[upg.name]).filter(Boolean)
    const season = currentSeason(gameState.homeCity?.name)
    const weekend = [0, 6].includes(new Date().getDay())
    // What fills {continent} and {season}: one of the continents with a package, and the season that's running
    const packageData = { continentPackages: () => ({ continent: ownedContinents[Math.floor(Math.random() * ownedContinents.length)] }), seasonPackages: () => ({ season }) }
    const ownedKeys = [...new Set([
        ...purchasedDevelopments.map(dev => DEV_KEY_MAP[dev.name]),
        ...purchasedUpgrades.map(upg => UPGRADE_KEY_MAP[upg.name]),
        ...Object.entries(PRESTIGE_POST_MAP).filter(([id]) => PrestigeManager.owns(id)).map(([, key]) => key),
        // The twelve Ticket Deals upgrades share one list, and only this month's deal brings it in, as only that one is
        // running: January Ticket Deals posts in January, and so on ({month} in a post is filled with this month)
        ...(purchasedUpgrades.some(upg => upg.name === `${currentMonthName()} Ticket Deals`) ? ['ticketDeals'] : []),
        ...(ownedContinents.length ? ['continentPackages'] : []),
        ...(purchasedUpgrades.some(upg => upg.name === SEASON_PACKAGES[season]) ? ['seasonPackages'] : []),
        ...(weekend && purchasedUpgrades.some(upg => upg.name === 'Weekend Getaway Deals') ? ['weekendGetawayDeals'] : []),
    ])].filter(key => key && POSTS[key]?.length && (!OWNED_POST_WINDOWS[key] || OWNED_POST_WINDOWS[key](new Date())))
    // Which development each post list is about, so a post can use the player's own name for it (see withOwnName)
    const devForKey = Object.fromEntries(purchasedDevelopments.filter(dev => DEV_KEY_MAP[dev.name]).map(dev => [DEV_KEY_MAP[dev.name], dev.name]))
    ownedKeys.forEach(key => add(key, OWNED_POSTS_WEIGHT / ownedKeys.length, devForKey[key] ? { ownedDev: devForKey[key] } : packageData[key]?.() || {}, true))

    // Global Events in the terminal's earning cities, one entry per kind that has posts ({city} is one of the cities it's on in)
    const eventsByKind = {}
    for (const e of gameState.activeGlobalEvents || []) if (POSTS[`globalEvent_${e.type}`]?.length) (eventsByKind[e.type] ||= []).push(e)
    const eventKinds = Object.keys(eventsByKind)
    eventKinds.forEach(kind => {
        const on = eventsByKind[kind], e = on[Math.floor(Math.random() * on.length)]
        add(`globalEvent_${kind}`, GLOBAL_EVENT_POSTS_WEIGHT / eventKinds.length, { city: e.city, eventKey: `${e.city}@${e.start}` })
    })

    return cats
}

function pickCategory(cats) {
    const total = cats.reduce((s, c) => s + c.weight, 0)
    let rand = Math.random() * total
    for (const cat of cats) {
        rand -= cat.weight
        if (rand <= 0) return cat
    }
    return cats[0]
}

// A hashtag can't contain spaces or punctuation: "#{city}" with "Monte Carlo" must become
// "#MonteCarlo", not "#Monte Carlo". Letters (including accented ones) and digits are kept.
const toHashtag = value => String(value ?? '').replace(/[^\p{L}\p{N}]/gu, '')

function substituteText(text, data, gameState) {
    const { terminalName, homeCity, purchasedCities } = gameState
    const now = new Date()
    const hashtagValues = {
        terminalName,
        city: data.city,
        boardingCity: data.boardingCity,
        finalCallCity: data.finalCallCity,
        goToGateCity: data.goToGateCity,
        departedCity: data.departedCity,
        delayedCity: data.delayedCity,
        gateNumber: data.gateNumber,
    }
    return text
        .replace(/#\{(\w+)\}/g, (match, key) => key in hashtagValues ? '#' + toHashtag(hashtagValues[key]) : match)
        // The terminal name is typed by the player, so it's inserted with a function: as a plain
        // replacement string, '$&' or '$1' in the name would be read as a pattern.
        .replace(/\{terminalName\}/g, () => terminalName)
        .replace(/\{homeCity\}/g, () => homeCity?.name || terminalName)
        .replace(/\{city\}/g, data.city || purchasedCities[purchasedCities.length - 1]?.name || 'the new city')
        .replace(/\{CITY\}/g, (data.city || '').toUpperCase())
        .replace(/\{boardingCity\}/g, data.boardingCity || '')
        .replace(/\{finalCallCity\}/g, data.finalCallCity || '')
        .replace(/\{goToGateCity\}/g, data.goToGateCity || '')
        .replace(/\{departedCity\}/g, data.departedCity || '')
        .replace(/\{occasion\}/g, data.occasion || 'a holiday')
        .replace(/\{delayedCity\}/g, data.delayedCity || '')
        .replace(/\{gateNumber\}/g, data.gateNumber || '')
        .replace(/\{campaignCountry\}/g, data.campaignCountry || '')
        .replace(/\{store\}/g, data.store ? inPost(data.store) : 'new store')
        .replace(/\{recreation\}/g, data.recreation ? inPost(data.recreation) : 'new attraction')
        .replace(/\{service\}/g, data.service ? inPost(data.service) : 'new service')
        .replace(/\{food\}/g, data.food ? inPost(data.food) : 'new restaurant')
        .replace(/\{development\}/g, data.development ? inPost(data.development) : 'the development')
        // Unlike {development} (a category like "Pharmacy", written as an ordinary word), a development's
        // player-given name is a proper name and keeps its own capitals — so it skips inPost(), and (like
        // {terminalName}) is inserted with a function so a '$' in a chosen name can't be read as a pattern.
        // A development that was never renamed has no name of its own, so it reads as "the pharmacy".
        .replace(/\{developmentName\}/g, () => data.developmentName || (data.development ? 'the ' + inPost(data.development) : 'the development'))
        .replace(/\{currentTime\}/g, formatClock(now))
        .replace(/\{month\}/g, currentMonthName(now))
        // A city written as a hashtag: "Rio de Janeiro" becomes #RioDeJaneiro (accents kept), for "#{cityTag}" in a post
        .replace(/\{cityTag\}/g, () => cityTag(data.city || ''))
        .replace(/\{continent\}/g, data.continent || '')
        // A season is an ordinary word ("a summer getaway"), with a capital only where it starts the post
        .replace(/\{season\}/g, (_, at) => at === 0 ? (data.season || '').replace(/^./, c => c.toUpperCase()) : (data.season || ''))
        .replace(/\{cityCount\}/g, purchasedCities.length)
}

// Returns only the picture's id (e.g. "male_12"); the phone looks the image up when it draws the post (bug #134).
// From a list of {id,...}, picks the one used longest ago (never used counts as longest), and a
// random one among equals, so fresh content always goes first and the rest come round in order (bug #71).
function pickLeastRecent(items, lastUsed = {}) {
    let oldest = Infinity
    for (const it of items) oldest = Math.min(oldest, lastUsed[it.id] || 0)
    const tied = items.filter(it => (lastUsed[it.id] || 0) === oldest)
    return tied[Math.floor(Math.random() * tied.length)]
}

function generateUser(gender, usedPfps, pfpLastUsed = {}) {
    const useReal = Math.random() < 0.85
    if (!useReal) return { pfpId: 'default' }

    const pool = gender === 'male' ? MALE_PFPS : FEMALE_PFPS
    const available = pool
        .map((_, i) => ({ id: `${gender}_${i}` }))
        .filter(p => !usedPfps.includes(p.id))

    if (available.length === 0) return { pfpId: 'default' }

    return { pfpId: pickLeastRecent(available, pfpLastUsed).id }
}

// Special-day and home-city pools are small (6-8 lines) and on all day, so with only the usual 3-hour reuse window the same
// line came back 2-3 times in a day of play. Each of their lines shows at most once per calendar day instead; once a pool
// is used up for the day it simply drops out of the draw.
const isOncePerDay = category => category.startsWith('specialDay_') || category.startsWith('homeCity_')

// A renamed development is sometimes called by the player's own name in posts about it: "at the bakery" becomes "at Crumbs".
// Only "the <development>" is swapped (so the sentence still reads right), and only about half the time, so people still call
// it the bakery now and then. The name keeps its own capitals, like {developmentName}. Hashtags are handled below.
export const OWN_NAME_CHANCE = 0.5
export function withOwnName(text, devName, developmentNames, rnd = Math.random) {
    const own = devName && developmentNames?.[devName]
    if (!own) return text
    // A hashtag of the development's own name (#teahouse) always becomes the player's name for it (#Crumbs), since a
    // hashtag has no sentence to read wrong. Spaces and punctuation drop out, as in any hashtag, and other hashtags stay.
    const tag = devName.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
    const ownTag = own.replace(/[^\p{L}\p{N}]/gu, '')
    if (tag && ownTag) text = text.replace(new RegExp(`#${tag}(?![\\p{L}\\p{N}])`, 'giu'), () => `#${ownTag}`)
    if (rnd() >= OWN_NAME_CHANCE) return text
    const words = devName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(/\s+/).join('\\s+')
    return text.replace(new RegExp(`\\bthe\\s+${words}\\b`, 'gi'), () => own)
}

// Now and then a post calls the manager by the player's own name instead: "the manager is so nice" becomes "Dr. McGlone is
// so nice" (or "Cathal McGlone" with no title), and "thanks manager" becomes "thanks Dr. McGlone" (or "thanks Cathal").
// Left alone: someone's own manager ("dont tell my manager"), a "social media manager", and "manager" used to describe something ("the manager
// send-off", "VIP manager treatment"). Needs a name set; the title is one of the Settings ones or none.
export const MANAGER_NAME_CHANCE = 0.4
// Lower-case only: a shouted "BEST MANAGER EVER" or a #ThankYouManager hashtag stays as it is. "a new manager" is about
// replacing them, not them ("get a new manager immediately" isn't "get a new Sam")
const MANAGER_AS_WORD = /(\b[Mm]y\s+)?\b(?:([Tt]he|[Tt]his)\s+)?(?<![Mm]edia\s)(?<!\bnew\s)manager\b(?!\s+(?:farewell|send-off|treatment|selfie|videos?))/g
export function withManagerName(text, playerName, playerTitle = '', rnd = Math.random) {
    const name = (playerName || '').trim().replace(/\s+/g, ' ')
    if (!name || rnd() >= MANAGER_NAME_CHANCE) return text
    const parts = name.split(' ')
    // (a title needs a surname to go with: with one name only, it's just that name)
    const titled = playerTitle && parts.length > 1 ? `${playerTitle} ${parts[parts.length - 1]}` : null
    return text.replace(MANAGER_AS_WORD, (match, mine, article) => {
        if (mine) return match
        // "the manager" talks about them, so the full name; a bare "manager" talks to them, so the first name
        return titled || (article ? name : parts[0])
    })
}

export function generateHyperLinkPost(gameState) {
    const { terminalName, usedPostIds, usedMonthPostIds = [], usedDailyPostIds = [], usedPfps, trigger, templateLastUsed = {}, pfpLastUsed = {}, firedDevPostIds = [], usedEventPostIds = [] } = gameState

    // firedDevPostIds holds the IDs of owned-development/upgrade/prestige posts already shown this run (see
    // OWNED_POSTS_WEIGHT above) - it never expires the way usedPostIds does, only clearing on a new run. Folded
    // into one exclusion list used everywhere below: every category's IDs are namespaced by its own category
    // name, so this never excludes anything outside the owned categories it's actually meant for.
    // usedEventPostIds: Global Event posts already shown while their event is still on (see GLOBAL_EVENT_POSTS_WEIGHT)
    const excludedPostIds = firedDevPostIds.length || usedEventPostIds.length ? [...usedPostIds, ...firedDevPostIds, ...usedEventPostIds] : usedPostIds

    // Categories whose templates are all in use are left out of the draw, so a pick is never wasted
    // on one that cannot produce a post (bug #71).
    const hasTemplateLeft = c => (POSTS[c.category] || []).some((_, i) => {
        const id = `${c.category}_${i}`
        return !excludedPostIds.includes(id) && !(MONTH_NAMES.includes(c.category) && usedMonthPostIds.includes(id))
            && !(isOncePerDay(c.category) && usedDailyPostIds.includes(id))
    })
    const cats = buildEligibleCategories(gameState).filter(hasTemplateLeft)
    if (cats.length === 0) return null

    // A post about something that just happened always goes out when it has a template left,
    // instead of competing with the ordinary categories (bug #135).
    const triggerCat = trigger ? cats.find(c => c.category === trigger.type) : null
    const triggerHasPosts = triggerCat && (POSTS[triggerCat.category] || [])
        .some((_, i) => !excludedPostIds.includes(`${triggerCat.category}_${i}`))
    const selected = triggerHasPosts ? triggerCat : pickCategory(cats)

    if (selected.category === 'officialGeneral') {
        const pool = POSTS.officialGeneral || []
        const available = pool.map((text, i) => ({ id: `officialGeneral_${i}`, text }))
            .filter(p => !excludedPostIds.includes(p.id))
        if (available.length === 0) return null
        const chosen = pickLeastRecent(available, templateLastUsed)
        return {
            id: `post_${Date.now()}_${Math.random()}`,
            text: substituteText(chosen.text, {}, gameState),
            displayName: terminalName,
            handle: `@${terminalName.toLowerCase().replace(/[^a-z0-9]/g, '')}official`,
            isOfficial: true,
            isItalic: false,
            timestamp: Date.now(),
            usedPostId: chosen.id,
            usedPfpId: 'official',
        }
    }

        const categoryPosts = POSTS[selected.category]
    if (!categoryPosts?.length) return null

    const isMonthPost = MONTH_NAMES.includes(selected.category)
    const isDailyPost = isOncePerDay(selected.category)
    const available = categoryPosts
        .map((text, i) => ({ id: `${selected.category}_${i}`, text }))
        // Month posts have tiny pools (4-5 templates) that stay eligible for a whole month, so on
        // top of the normal "already in the last-2-days feed" check, also exclude anything already
        // shown this calendar year. Otherwise the same handful of posts would cycle every couple of
        // days for the entire month instead of each firing once before next year's version of it.
        .filter(p => !excludedPostIds.includes(p.id) && !(isMonthPost && usedMonthPostIds.includes(p.id)))
        // Special-day and home-city lines show once each per calendar day (see isOncePerDay)
        .filter(p => !(isDailyPost && usedDailyPostIds.includes(p.id)))

    if (available.length === 0) return null

    const chosenPost = pickLeastRecent(available, templateLastUsed)
    const gender = Math.random() < 0.5 ? 'male' : 'female'
    const firstName = gender === 'male'
        ? FIRST_NAMES_MALE[Math.floor(Math.random() * FIRST_NAMES_MALE.length)]
        : FIRST_NAMES_FEMALE[Math.floor(Math.random() * FIRST_NAMES_FEMALE.length)]
    const surname = SURNAMES[Math.floor(Math.random() * SURNAMES.length)]
    const displayName = `${firstName} ${surname}`
    const handle = makeHandle(firstName, surname)

    const { pfpId } = generateUser(gender, usedPfps, pfpLastUsed)

    const isItalic = chosenPost.text.startsWith('*(') && chosenPost.text.endsWith(')*')
    const cleanText = isItalic ? chosenPost.text.slice(2, -2) : chosenPost.text

    return {
        id: `post_${Date.now()}_${Math.random()}`,
        text: withManagerName(withOwnName(substituteText(cleanText, selected.data, gameState), selected.data?.ownedDev, gameState.developmentNames), gameState.playerName, gameState.playerTitle),
        displayName,
        handle,
        isOfficial: false,
        isItalic,
        timestamp: Date.now(),
        usedPostId: chosenPost.id,
        usedPfpId: pfpId,
        gender,
        monthPostId: isMonthPost ? chosenPost.id : null,
        // App.jsx records it in hyperloop_hyperlink_used_daily_posts so it isn't shown again today
        dailyPostId: isDailyPost ? chosenPost.id : null,
        // A Global Event post and the event it's about, which App.jsx keeps in hyperloop_hyperlink_used_event_posts while it's on
        eventPost: selected.category.startsWith('globalEvent_') ? { id: chosenPost.id, key: selected.data.eventKey } : null,
        // Tells App.jsx to also record this one in firedDevPostIds, so it's excluded for the rest of the
        // run - not just the next 3 hours - the same as every other owned-category post.
        isOwnedPost: !!selected.isOwned,
    }
}

export function generateOfficialEventPost(gameState) {
    const { trigger, terminalName } = gameState
    if (!trigger) return null

    let pool = null
    // A delay's own pool for its direction (officialDelay, officialDelayArrival, and the same for compensation)
    if (['officialDelay', 'officialDelayArrival', 'officialDelayCompensated', 'officialDelayCompensatedArrival'].includes(trigger.type)) {
        pool = POSTS[trigger.type]
    } else if (trigger.type === 'officialEvent') {
        const eventId = trigger.data?.eventId
        pool = eventId ? POSTS.officialEvent?.[eventId] : null
    }

    if (!pool?.length) return null
    const text = pool[Math.floor(Math.random() * pool.length)]
    const substituted = text
        .replace(/\{terminalName\}/g, () => terminalName)
        .replace(/\{occasion\}/g, (trigger.data?.occasion || 'a holiday').replace(/^an? /i, '')) // official posts say "the Grand Prix", not "a Grand Prix"
        .replace(/\{delayedCity\}/g, trigger.data?.delayedCity || '')
        .replace(/\{loopCode\}/g, trigger.data?.loopCode || '')
        .replace(/\{cityCount\}/g, gameState.purchasedCities?.length || 0)

    return {
        id: `post_${Date.now()}_${Math.random()}`,
        text: substituted,
        displayName: terminalName,
        handle: `@${terminalName.toLowerCase().replace(/[^a-z0-9]/g, '')}official`,
        isOfficial: true,
        isItalic: false,
        timestamp: Date.now(),
        usedPostId: null,
        usedPfpId: 'official',
    }
}