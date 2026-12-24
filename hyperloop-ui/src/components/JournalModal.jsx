import { useEffect, useMemo, useState } from 'react'
import './PopupKit.css'
import './JournalModal.css'
import { allCities } from '../../../CityManager/CityRegistry.js'
import { allDevelopments } from '../../../DevelopmentManager/DevelopmentRegistry'
import { secretDevelopments, readFoundSecrets, SECRET_HOW, SECRET_FOUND_EVENT } from '../../../DevelopmentManager/SecretDevelopments.js'
import { allUpgrades } from '../../../UpgradeManager/UpgradeRegistry.js'
import { PRESTIGE_UPGRADES, PRESTIGE_LAYERS } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import cityThumbnails from '../data/cityThumbnails.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import COUNTRY_FACTS from '../data/countryFacts.js'
import COUNTRY_DESCRIPTIONS from '../data/countryDescriptions.js'
import QUIZ_OUTLINES from '../data/countryOutlines.json'
import cityCoordinates from '../data/cityCoordinates.js'
import CITY_TIME_ZONES from '../data/cityTimeZones.js'
import { ARCTIC_BONUS_MIN_LATITUDE, EQUATOR_BONUS_MAX_LATITUDE } from '../../../Managers/EconomyManager/EconomyManager.js'
import EXTRA_OUTLINES from '../data/countryOutlinesExtra.json'
import cityIcon from '../assets/misc/city.png'
import globeIcon from '../assets/misc/globe.png'
import starIcon from '../assets/misc/star.png'
import foodCategoryIcon from '../assets/misc/foodCategory.png'
import shoppingCategoryIcon from '../assets/misc/shoppingCategory.png'
import recreationCategoryIcon from '../assets/misc/recreationCategory.png'
import serviceCategoryIcon from '../assets/misc/serviceCategory.png'
import infrastructureCategoryIcon from '../assets/misc/infrastructureCategory.png'
import enterpriseCategoryIcon from '../assets/misc/enterpriseCategory.png'
import { flagSrc } from '../utils/flagSrc.js'
import { EFFECT_DESCRIPTIONS } from '../utils/effectDescriptions.js'
import { perHour } from '../utils/income.js'
import { withCashIcon } from '../utils/cashText.js'
import { formatDistance } from '../utils/units.js'
import { RANK_MILESTONES } from '../utils/rankMilestones.js'
import { matchesSearch, matchesDevelopment, matchesPlace, isPlaceAlias } from '../utils/search.js'
import { readJournal } from '../utils/journal.js'
import { playClickSound2, playHoverSound, playJournalOpenSound, playJournalCloseSound, playJournalPageSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { useScrollFade } from './useScrollFade.js'

// The Journal: every city, country and development (Prestige upgrades included) the player has come across in the life of
// the save (utils/journal.js). Each has a place from the start - "?" until it's been offered or unlocked, then its name,
// and its full page once it's been connected or built. Opened from the top bar, and from the rank-up's city choice (with
// `offered`, the cities on offer, so they can be looked up before picking).

const PRESTIGE_IMAGES = import.meta.glob('../assets/prestige-upgrades-thumb/*.jpg', { eager: true, import: 'default' })
const PRESTIGE_IMAGES_BY_NAME = Object.fromEntries(Object.entries(PRESTIGE_IMAGES).map(([path, src]) => [path.split('/').pop().replace('.jpg', '').toLowerCase(), src]))
const prestigeImage = u => PRESTIGE_IMAGES_BY_NAME[u.name.replace(/[^A-Za-z0-9]/g, '').toLowerCase()]

const CONTINENTS = ['Europe', 'Asia', 'Africa', 'North America', 'South America', 'Oceania', 'Antarctica']
// Faint icon on a card that hasn't been found yet, so the grid isn't a wall of blank boxes
// Every country's outline: the press conference's (big enough to know by shape) and, for the Journal only, the rest
// (generate-journal-outlines.py: small countries, archipelagos, England, Scotland, Wales and Antarctica)
const COUNTRY_OUTLINES = { ...EXTRA_OUTLINES, ...QUIZ_OUTLINES }
const CATEGORY_ICONS = { Food: foodCategoryIcon, Shopping: shoppingCategoryIcon, Recreation: recreationCategoryIcon, Service: serviceCategoryIcon, Infrastructure: infrastructureCategoryIcon, Enterprise: enterpriseCategoryIcon, Prestige: starIcon }
const CATEGORIES = ['Food', 'Shopping', 'Recreation', 'Service', 'Infrastructure', 'Enterprise', 'Prestige']
// One line per category: shown above the grid when its filter is on, and on each development's page
const CATEGORY_NOTES = {
    Food: 'Cafés, restaurants and bars. Almost all of them simply earn money, so they are the steady base of a terminal\'s income.',
    Shopping: 'Shops and boutiques. Nearly all of them earn money, and a few upgrades elsewhere raise shopping income further.',
    Recreation: 'Cinemas, museums, clubs and courts. Mostly earners, with a handful of seasonal and terminal-wide boosts.',
    Service: 'Hotels, clinics and other services. About half earn money; the rest are boosts, like stronger connections, longer bonuses or better events.',
    Infrastructure: 'Upgrades to the terminal itself. None earn money directly: each one boosts something else, from Work clicks to offline earnings.',
    Enterprise: 'Business deals and campaigns. None earn money directly: they are boosts, from country advertising to seasonal and time-of-day deals.',
    Prestige: 'Permanent upgrades bought with Prestige points from retiring. They carry over into every future run.',
}
// One line about each continent (kept to one line on screen), shown above the Cities and Countries grids while it's the filter picked (as CATEGORY_NOTES
// are for Developments). Well-established geography only. Antarctica's is its country line (data/countryDescriptions.js),
// and its button only shows once it has turned up, so the line can't give the ending away
const CONTINENT_NOTES = {
    Europe: 'From Russia, the largest country in the world, to Vatican City, the smallest.',
    Asia: 'The largest continent by both area and population, home to about three in every five people on Earth.',
    Africa: 'The second-largest continent, with 54 countries: more than any other continent.',
    'North America': 'Stretches from the Arctic to the tropics, and includes Greenland, the largest island in the world.',
    'South America': 'Home to the Amazon rainforest and the Andes, the longest mountain range on land.',
    Oceania: 'The smallest continent by land: Australia and thousands of Pacific islands.',
    Antarctica: COUNTRY_DESCRIPTIONS.Antarctica,
}
const STATES = [['all', 'All'], ['done', 'Logged'], ['seen', 'Found'], ['unknown', 'Not found']]

// Which city unlocks each development ("Car Museum" -> ["Detroit"]): the combos the Journal is for
const UNLOCKED_BY = {}
allCities.forEach(c => (c.rewards || []).forEach(r => { (UNLOCKED_BY[r.name] = UNLOCKED_BY[r.name] || []).push(c.name) }))
const ITEMS = [
    ...[...allDevelopments, ...allUpgrades].map(d => ({ kind: 'dev', name: d.name, item: d, category: d.category, image: developmentThumbnails[d.name] })),
    ...PRESTIGE_UPGRADES.map(u => ({ kind: 'prestige', name: u.name, item: u, category: 'Prestige', image: prestigeImage(u) })),
].sort((a, b) => a.name.localeCompare(b.name))
// Secret developments (DevelopmentManager/SecretDevelopments.js) only join the Journal once found: until then it doesn't
// count them, list them or leave a "?" for them
const SECRET_ITEMS = secretDevelopments.map(d => ({ kind: 'dev', name: d.name, item: d, category: d.category, image: developmentThumbnails[d.name] }))
const journalItems = () => {
    const found = new Set(readFoundSecrets())
    return [...ITEMS, ...SECRET_ITEMS.filter(d => found.has(d.name))].sort((a, b) => a.name.localeCompare(b.name))
}
const COUNTRIES = [...new Set(allCities.map(c => c.country))].sort((a, b) => a.localeCompare(b))
const CITY_BY_NAME = Object.fromEntries(allCities.map(c => [c.name, c]))
// A country's continent(s): Russia and Turkey have cities in Europe and Asia, the USA in North America and (Honolulu) Oceania
const COUNTRY_CONTINENTS = {}
allCities.forEach(c => { (COUNTRY_CONTINENTS[c.country] = COUNTRY_CONTINENTS[c.country] || new Set()).add(c.continent) })
const continentsOf = country => [...(COUNTRY_CONTINENTS[country] || [])].sort((a, b) => CONTINENTS.indexOf(a) - CONTINENTS.indexOf(b))
// Shorter names for the small line under a card, so the longest ones fit (the page itself uses the full name)
const SHORT_COUNTRY = {
    'United States of America': 'United States', 'Democratic Republic of the Congo': 'DR Congo', 'Republic of the Congo': 'Congo',
    'United Arab Emirates': 'UAE', 'Federated States of Micronesia': 'Micronesia', 'Bosnia and Herzegovina': 'Bosnia', 'Trinidad and Tobago': 'Trinidad & Tobago',
}
const shortContinents = country => {
    const cs = continentsOf(country)
    if (cs.length === 1) return cs[0]
    const both = cs.map(c => c.replace(/^(North|South) /, (m, w) => `${w[0]}. `))
    return both.join(' & ').length > 17 ? both.join('/') : both.join(' & ')   // "Europe & Asia", "N. America/Oceania"
}
const COUNTRY_CONTINENT = Object.fromEntries(Object.keys(COUNTRY_CONTINENTS).map(n => [n, continentsOf(n).join(' and ')]))

// Antarctica is the game's last continent: until one of its cities has turned up, the Journal doesn't name it anywhere (a
// card, a filter, a "?" page, a development's "Unlocked by") and calls it "Uncharted" instead
const UNCHARTED = 'Uncharted'
const antarcticaFound = journal => allCities.some(c => c.continent === 'Antarctica' && journal.cities[c.name]?.seen)
const placeName = (continents, journal) => antarcticaFound(journal) ? continents : continents.replace(/Antarctica/g, UNCHARTED)

// What a development no city unlocks comes from instead: a rank milestone (utils/rankMilestones.js)
const milestoneText = name => {
    if (SECRET_HOW[name]) return SECRET_HOW[name]
    const m = RANK_MILESTONES.find(x => x.upgradeName === name)
    if (!m) return 'Not a city: it comes from another part of the game'
    return name === 'Early Retirement' ? `Not a city: it unlocks at Rank ${m.rank}, and costs 50 Reputation` : `Not a city: a rank milestone, handed over at Rank ${m.rank}`
}

const fmtDate = ms => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtPop = n => n >= 1e6 ? `${+(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)} million` : n.toLocaleString('en-GB')

export default function JournalModal({ onClose, offered = null, initialTab = 'cities', homeCity = null }) {
    // A book opening when it appears, closing when it goes, and a page turning between tabs
    useEffect(() => { playJournalOpenSound() }, [])
    const close = () => { playJournalCloseSound(); onClose() }
    useEscapeToClose(close)
    const [fade] = useScrollFade()
    const journal = useMemo(() => readJournal(), [])
    const items = useMemo(() => journalItems(), [])
    const [tab, setTab] = useState(initialTab)
    const [search, setSearch] = useState('')
    const [group, setGroup] = useState('All')        // continent (cities, countries) or category (developments)
    const [show, setShow] = useState('all')
    const [selected, setSelected] = useState(offered?.[0]?.name ? { tab: 'cities', name: offered[0].name } : null)

    const cityState = name => journal.cities[name]?.connected ? 'done' : journal.cities[name]?.seen ? 'seen' : 'unknown'
    const devState = name => journal.devs[name]?.built ? 'done' : journal.devs[name]?.seen ? 'seen' : 'unknown'
    const countryCities = country => allCities.filter(c => c.country === country)
    const countryState = country => {
        const states = countryCities(country).map(c => cityState(c.name))
        return states.includes('done') ? 'done' : states.includes('seen') ? 'seen' : 'unknown'
    }

    // The rows of the open tab, filtered, each with its state
    const rows = (() => {
        const q = search.trim().toLowerCase()
        let list
        if (tab === 'cities') list = allCities.map(c => ({ name: c.name, country: c.country, state: cityState(c.name), group: placeName(c.continent, journal), sub: SHORT_COUNTRY[c.country] || c.country, image: cityThumbnails[c.name], flag: countryFlags[c.country] }))
            .sort((a, b) => a.name.localeCompare(b.name))
        else if (tab === 'countries') list = COUNTRIES.map(n => ({ name: n, country: n, state: countryState(n), group: placeName(COUNTRY_CONTINENT[n], journal), groups: continentsOf(n).map(c => placeName(c, journal)), sub: placeName(shortContinents(n), journal), flag: countryFlags[n] }))
        else list = items.map(d => ({ name: d.name, state: devState(d.name), group: d.category, sub: d.kind === 'prestige' ? `Prestige · Layer ${d.item.layer}` : d.category, image: d.image }))
        // Complete first, then found, then the ones still to find (grouped by continent or category, so their order doesn't
        // give their names away)
        const rank = { done: 0, seen: 1, unknown: 2 }
        list = list.sort((a, b) => rank[a.state] - rank[b.state] || (a.state === 'unknown' ? String(a.group).localeCompare(String(b.group)) : 0) || a.name.localeCompare(b.name))
        const all = list
        list = list.filter(r => (group === 'All' || r.group === group || r.groups?.includes(group)) && (show === 'all' || r.state === show)
            // Something not found yet can't be searched for by name (that would give it away)
            // The same matching as the Cities and Development pages' searches (utils/search.js): USA, UK, NYC, accents left off,
            // theater for theatre, a development's category...
            && (!q || (r.state !== 'unknown' && (tab === 'devs'
                ? matchesSearch(r.name, q) || matchesDevelopment(r.name, q) || matchesSearch(r.group, q)
                : matchesPlace(r.name, r.country, q) || (tab === 'countries' && !isPlaceAlias(q) && matchesSearch(r.sub, q))))))
        return { list, done: all.filter(r => r.state === 'done').length, seen: all.filter(r => r.state !== 'unknown').length, total: all.length }
    })()
    const counts = {
        cities: allCities.filter(c => cityState(c.name) === 'done').length,
        countries: COUNTRIES.filter(n => countryState(n) === 'done').length,
        devs: items.filter(d => devState(d.name) === 'done').length,
    }
    // Everything logged so far (a city connected, a country with a city connected, a development built), over all three
    // tabs, for the line under the title: the same count as the Journalist achievement and the share card
    const loggedTotal = counts.cities + counts.countries + counts.devs
    const groups = tab === 'devs' ? CATEGORIES : CONTINENTS.filter(c => c !== 'Antarctica' || antarcticaFound(journal))
    // Jumping to another tab (a country's city, a city's development) turns a page too; staying on the same tab just clicks
    const pick = (t, name) => { if (t !== tab) playJournalPageSound(); else playClickSound2(); setTab(t); setSelected({ tab: t, name }) }
    const switchTab = t => { if (t === tab) return; playJournalPageSound(); setTab(t); setGroup('All'); setSearch('') }

    return (
        <div className="journal-overlay" onClick={close}>
            <div className="pk-panel journal-panel" role="dialog" aria-label="Journal" onClick={e => e.stopPropagation()}>
                <div className="journal-head">
                    <div className="journal-titleblock">
                        <p className="pk-tag journal-tag">Your travels</p>
                        <h2 className="pk-title journal-title">Journal</h2>
                        <p className="journal-found">{loggedTotal.toLocaleString('en-GB')} of {(allCities.length + COUNTRIES.length + items.length).toLocaleString('en-GB')} logged</p>
                    </div>
                    <div className="journal-tabs" role="tablist">
                        {[['cities', 'Cities', counts.cities, allCities.length], ['countries', 'Countries', counts.countries, COUNTRIES.length], ['devs', 'Developments', counts.devs, items.length]].map(([id, label, n, total]) => (
                            <button key={id} role="tab" aria-selected={tab === id} className={`journal-tab${tab === id ? ' journal-tab-on' : ''}`}
                                onMouseEnter={() => playHoverSound()} onClick={() => switchTab(id)}>
                                {label} <span className="journal-tab-count">{n} / {total}</span>
                            </button>
                        ))}
                    </div>
                    <button className="journal-close" aria-label="Close" onMouseEnter={() => playHoverSound()} onClick={close}>×</button>
                </div>

                {offered?.length > 0 && (
                    <div className="journal-offered">
                        <span>On offer now:</span>
                        {offered.map(c => (
                            <button key={c.name} className="journal-offered-city" onMouseEnter={() => playHoverSound()} onClick={() => pick('cities', c.name)}>
                                {countryFlags[c.country] && <img src={flagSrc(countryFlags[c.country])} alt="" />}{c.name}
                            </button>
                        ))}
                    </div>
                )}

                <div className="journal-filters">
                    {/* Escape in a search with something typed clears it, rather than closing the Journal (as in Mail) */}
                    <input className="journal-search" type="text" placeholder={`Search ${tab === 'devs' ? 'developments' : tab}...`} value={search} onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape' && search) { e.preventDefault(); e.stopPropagation(); setSearch('') } }} />
                    <div className="journal-chips">
                        {['All', ...groups].map(g => (
                            <button key={g} className={`journal-chip${group === g ? ' journal-chip-on' : ''}`} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setGroup(g) }}>{g}</button>
                        ))}
                    </div>
                    <select className="journal-show" aria-label="Show" value={show} onMouseEnter={() => playHoverSound()} onChange={e => { playClickSound2(); setShow(e.target.value) }}>
                        {STATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                </div>

                <div className="journal-body">
                    <div className="journal-grid-wrap" ref={fade}>
                        {tab === 'devs' && CATEGORY_NOTES[group] && <p className="journal-category-note"><b>{group}</b> {CATEGORY_NOTES[group]}</p>}
                        {tab !== 'devs' && CONTINENT_NOTES[group] && <p className="journal-category-note journal-continent-note"><img src={globeIcon} alt="" /><span><b>{group}</b> {CONTINENT_NOTES[group]}</span></p>}
                        {rows.list.length === 0 && <p className="journal-empty">Nothing here yet.</p>}
                        <div className="journal-grid">
                            {rows.list.map(r => (
                                <button key={r.name} className={`journal-card journal-card-${r.state}${selected?.tab === tab && selected.name === r.name ? ' journal-card-on' : ''}${tab === 'countries' ? ' journal-card-country' : ''}`}
                                    title={r.state === 'unknown' ? undefined : r.name} onMouseEnter={() => playHoverSound()} onClick={() => pick(tab, r.name)}>
                                    {r.state === 'unknown' ? (
                                        <>
                                            <span className="journal-card-art journal-card-unknown">
                                                <img className="journal-unknown-icon" src={tab === 'cities' ? cityIcon : tab === 'countries' ? globeIcon : CATEGORY_ICONS[r.group] || starIcon} alt="" />
                                                <span className="journal-unknown-badge">?</span>
                                            </span>
                                            <span className="journal-card-name journal-card-name-unknown">Not found</span>
                                            <span className="journal-card-sub">{tab === 'cities' ? r.group : r.sub}</span>
                                        </>
                                    ) : (
                                        <>
                                            {tab === 'countries'
                                                ? <span className="journal-card-art journal-card-flagart">{r.flag && <img src={flagSrc(r.flag, 80)} alt="" />}</span>
                                                : <span className="journal-card-art">{r.image && <img src={r.image} alt="" loading="lazy" />}</span>}
                                            <span className="journal-card-name">{tab === 'cities' && r.flag && <img className="journal-card-flag" src={flagSrc(r.flag)} alt="" />}{r.name}</span>
                                            <span className="journal-card-sub">{r.sub}</span>
                                        </>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                    <aside className="journal-page">
                        {selected?.tab === tab
                            ? <JournalPage tab={tab} name={selected.name} journal={journal} cityState={cityState} devState={devState} countryState={countryState} pick={pick} homeCity={homeCity} />
                            : <div className="journal-page-blank"><p>Pick anything on the left to read its page.</p><p className="journal-page-note">{rows.done} of {rows.total} logged, {rows.seen} found. A city's page fills in once you've connected it, a development's once you've built it. The Journal is kept for good, even when you retire.</p></div>}
                    </aside>
                </div>
            </div>
        </div>
    )
}

// The upgrades whose boost depends on where a city is, mirroring EconomyManager.getCityBoostBreakdown: its continent's
// travel package, its country's advertising campaign, the local transport ones in your home country, and the southern,
// Arctic, equator, small-city and only-city-in-its-country ones. (Boosts every city gets alike aren't listed.)
const CITY_COUNT = {}
allCities.forEach(c => { CITY_COUNT[c.country] = (CITY_COUNT[c.country] || 0) + 1 })
function boostsFor(city, homeCountry) {
    const lat = cityCoordinates[city.name]?.lat
    const out = []
    for (const d of ITEMS) {
        if (d.kind !== 'dev') continue
        const u = d.item
        let note = null, applies = false
        switch (u.effectType) {
            case 'continentBoost': applies = u.name.toLowerCase().includes(city.continent.toLowerCase().split(' ')[0]); break
            case 'countryAdvertisingBoost': applies = u.country === city.country; break
            case 'localCountryBoost': applies = !!homeCountry && city.country === homeCountry; break
            case 'southernHemisphereBoost': applies = city.isSouthern; break
            case 'arcticBoost': applies = typeof lat === 'number' && lat > ARCTIC_BONUS_MIN_LATITUDE; break
            case 'equatorBoost': applies = typeof lat === 'number' && Math.abs(lat) <= EQUATOR_BONUS_MAX_LATITUDE; break
            case 'smallCityBoost': applies = city.population < 100000; break
            case 'soleCityInCountryBoost':
                applies = true
                if (CITY_COUNT[city.country] > 1) note = `while it's your only city in ${city.country}`
                break
        }
        if (applies) out.push({ d, note })
    }
    return out
}
// A country's own: its advertising campaign and its continent's travel package
function countryBoosts(country) {
    return ITEMS.filter(d => d.kind === 'dev' && (
        (d.item.effectType === 'countryAdvertisingBoost' && d.item.country === country)
        || (d.item.effectType === 'continentBoost' && continentsOf(country).some(c => d.item.name.toLowerCase().includes(c.toLowerCase().split(' ')[0])))
    )).map(d => ({ d, note: null }))
}
// Upgrades as pills: name and photo once found, otherwise a "?" with just its category, like a city not yet found
function BoostPills({ boosts, devState, pick }) {
    if (boosts.length === 0) return <p className="journal-muted">None of the location boosts</p>
    return (
        <div className="journal-links">
            {[...boosts].sort((a, b) => (devState(a.d.name) === 'unknown') - (devState(b.d.name) === 'unknown')).map(({ d, note }) => {
                const known = devState(d.name) !== 'unknown'
                return (
                    <button key={d.name} className={`journal-chip-link journal-chip-${devState(d.name)}`} onMouseEnter={() => playHoverSound()} onClick={() => pick('devs', d.name)}
                        title={known && note ? `${d.name}, ${note}` : undefined}>
                        {known
                            ? <>{d.image && <img className={devState(d.name) === 'seen' ? 'journal-greyscale' : ''} src={d.image} alt="" />}{d.name}{note && <span className="journal-chip-note">*</span>}</>
                            : <><img className="journal-chip-unknown-icon" src={CATEGORY_ICONS[d.category] || starIcon} alt="" />{`${/^[AEIOU]/.test(d.category) ? 'An' : 'A'} ${d.category} upgrade`}</>}
                    </button>
                )
            })}
        </div>
    )
}
// Straight-line distance between two cities, in km
function distanceKm(a, b) {
    const p = cityCoordinates[a], q = cityCoordinates[b]
    if (!p || !q) return null
    const rad = x => x * Math.PI / 180
    const h = Math.sin(rad(q.lat - p.lat) / 2) ** 2 + Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(rad(q.lng - p.lng) / 2) ** 2
    return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)))
}

function Fact({ label, children }) {
    return <div className="journal-fact"><span>{label}</span><b>{children}</b></div>
}

function JournalPage({ tab, name, journal, cityState, devState, countryState, pick, homeCity }) {
    if (tab === 'cities') {
        const city = CITY_BY_NAME[name]
        const state = cityState(name)
        const entry = journal.cities[name] || {}
        if (state === 'unknown') return <div className="journal-page-blank"><p className="journal-page-q">?</p><p>A city in <b>{placeName(city.continent, journal)}</b> you haven't come across yet. {city.continent === 'Antarctica' ? 'It isn\'t offered at a rank-up: it turns up in its own time.' : 'Keep ranking up to be offered it.'}</p></div>
        return (
            <div className="journal-entry">
                <img className={`journal-entry-img${state === 'seen' ? ' journal-greyscale' : ''}`} src={cityThumbnails[name]} alt="" />
                <h3>{name}</h3>
                <p className="journal-entry-sub">{countryFlags[city.country] && <img src={flagSrc(countryFlags[city.country])} alt="" />}<button className="journal-link" onMouseEnter={() => playHoverSound()} onClick={() => pick('countries', city.country)}>{city.country}</button> · {city.continent}</p>
                {state === 'seen' ? (
                    <p className="journal-locked">Connect {name} to fill in this page.<span>First found {fmtDate(entry.seen)}</span></p>
                ) : (
                    <>
                        <Fact label="Hemisphere">{city.isSouthern ? 'Southern' : 'Northern'}</Fact>
                        <Fact label="Population">{city.population > 0 ? fmtPop(city.population) : 'No permanent population'}</Fact>
                        {city.tier > 0 && <Fact label="Tier">{city.tier}</Fact>}
                        {CITY_TIME_ZONES[name] && <Fact label="Time zone">{CITY_TIME_ZONES[name]}</Fact>}
                        {homeCity && (name === homeCity ? <Fact label="Distance">Your home terminal</Fact>
                            : distanceKm(homeCity, name) !== null && <Fact label={`From ${homeCity}`}>{formatDistance(distanceKm(homeCity, name) / 1.609344)}</Fact>)}
                        <Fact label="First connected">{fmtDate(entry.connected)}</Fact>
                        {/* "Did you know?", as the same fact is introduced on the screen where a terminal is built */}
                        {city.fact && <p className="journal-quote"><span className="journal-quote-label"><img src={globeIcon} alt=""
                            // The Pool Hall, a secret development: Cardiff's globe is the way in
                            onClick={name === 'Cardiff' ? () => window.dispatchEvent(new CustomEvent(SECRET_FOUND_EVENT, { detail: 'Pool Hall' })) : undefined} />Did you know?</span>{city.fact}</p>}
                        <p className="journal-section">Unlocks</p>
                        {(city.rewards || []).length === 0 ? <p className="journal-muted">Nothing</p> : (
                            <div className="journal-links">
                                {city.rewards.map(r => (
                                    <button key={r.name} className="journal-chip-link" onMouseEnter={() => playHoverSound()} onClick={() => pick('devs', r.name)}>
                                        {devState(r.name) !== 'unknown' && developmentThumbnails[r.name] && <img src={developmentThumbnails[r.name]} alt="" />}
                                        {devState(r.name) === 'unknown' ? 'Not found yet' : r.name}
                                    </button>
                                ))}
                            </div>
                        )}
                        <p className="journal-section">Boosted by</p>
                        {/* The home terminal earns no income of its own, so no boost applies to it */}
                        {name === homeCity ? <p className="journal-muted">Nothing: your home terminal earns no income of its own</p> : (() => {
                            const boosts = boostsFor(city, homeCity ? CITY_BY_NAME[homeCity]?.country : null)
                            return (
                                <>
                                    <BoostPills boosts={boosts} devState={devState} pick={pick} />
                                    {boosts.some(b => b.note && devState(b.d.name) !== 'unknown') && <p className="journal-muted journal-small">* only while it's your only city in {city.country}</p>}
                                </>
                            )
                        })()}
                    </>
                )}
            </div>
        )
    }
    if (tab === 'countries') {
        const state = countryState(name)
        // Connected first, then seen, then still to find, alphabetical within each
        const ORDER = { done: 0, seen: 1, unknown: 2 }
        const cities = allCities.filter(c => c.country === name)
            .sort((a, b) => ORDER[cityState(a.name)] - ORDER[cityState(b.name)] || a.name.localeCompare(b.name))
        const facts = COUNTRY_FACTS[name]
        if (state === 'unknown') return <div className="journal-page-blank"><p className="journal-page-q">?</p><p>A country in <b>{placeName(COUNTRY_CONTINENT[name], journal)}</b> with {cities.length} {cities.length === 1 ? 'city' : 'cities'} you haven't come across yet.</p></div>
        return (
            <div className="journal-entry">
                {/* The flag, and once a city there is connected its outline (the press conference's where it has one, so browsing is
                    practice for that question) */}
                <div className="journal-entry-flagrow">
                    {countryFlags[name] && <img className={`journal-entry-flag${state === 'seen' ? ' journal-greyscale' : ''}`} src={flagSrc(countryFlags[name], 80)} alt="" />}
                    {state === 'done' && COUNTRY_OUTLINES[name] && (
                        <div className="journal-outline" role="img" aria-label={`Outline of ${name}`}>
                            <svg viewBox="-2 -2 104 104" aria-hidden="true"><path d={COUNTRY_OUTLINES[name]} fillRule="evenodd" /></svg>
                        </div>
                    )}
                </div>
                <h3>{name}</h3>
                <p className="journal-entry-sub">{COUNTRY_CONTINENT[name]}</p>
                {state === 'seen' ? <p className="journal-locked">Connect a city in {name} to fill in this page.</p> : facts && (
                    <>
                        {/* An overview of the country rather than one surprising fact, so "About", in the same style */}
                        {COUNTRY_DESCRIPTIONS[name] && <p className="journal-quote"><span className="journal-quote-label"><img src={globeIcon} alt="" />About {name}</span>{COUNTRY_DESCRIPTIONS[name]}</p>}
                        <Fact label="Capital">{facts.capital}</Fact>
                        <Fact label="Currency">{facts.currency}</Fact>
                        <Fact label="Language">{facts.language}</Fact>
                        <Fact label="Drives on the">{facts.drives === 'None' ? 'No roads to speak of' : facts.drives.toLowerCase()}</Fact>
                        <Fact label="Calling code">{facts.callingCode}</Fact>
                        <Fact label="Internet domain">{facts.domain}</Fact>
                        <p className="journal-section">Boosted by</p>
                        <BoostPills boosts={countryBoosts(name)} devState={devState} pick={pick} />
                    </>
                )}
                <p className="journal-section">Cities ({cities.filter(c => cityState(c.name) === 'done').length} / {cities.length} connected)</p>
                <div className="journal-minis" lang="en">
                    {cities.map(c => {
                        const st = cityState(c.name)
                        return (
                            <button key={c.name} className={`journal-mini journal-mini-${st}`} title={st === 'unknown' ? 'Not found yet' : c.name}
                                onMouseEnter={() => playHoverSound()} onClick={() => pick('cities', c.name)}>
                                <span className="journal-mini-art">
                                    {st === 'unknown' ? <img className="journal-unknown-icon" src={cityIcon} alt="" /> : cityThumbnails[c.name] && <img className={st === 'seen' ? 'journal-greyscale' : ''} src={cityThumbnails[c.name]} alt="" loading="lazy" />}
                                    {st !== 'unknown' && c.tier > 0 && <span className="journal-mini-tier" title={`Tier ${c.tier}`}>T{c.tier}</span>}
                                </span>
                                <span className={`journal-mini-name${st !== 'unknown' && Math.max(...c.name.split(/[\s-]+/).map(w => w.length)) >= 10 ? ' journal-mini-name-long' : ''}`}>{st === 'unknown' ? 'Not found' : c.name}</span>
                            </button>
                        )
                    })}
                </div>
            </div>
        )
    }
    const d = ITEMS.find(x => x.name === name) || SECRET_ITEMS.find(x => x.name === name)
    const state = devState(name)
    const entry = journal.devs[name] || {}
    const isPrestige = d.kind === 'prestige'
    const layer = isPrestige ? PRESTIGE_LAYERS.find(l => l.layer === d.item.layer) : null
    if (state === 'unknown') return <div className="journal-page-blank"><p className="journal-page-q">?</p><p>{isPrestige ? `A Layer ${d.item.layer} Prestige upgrade` : `A ${d.category} development`} you haven't come across yet.</p></div>
    const effect = isPrestige ? d.item.description : (EFFECT_DESCRIPTIONS[d.item.effectType]?.(d.item.effectValue, d.item, false) || null)
    const by = UNLOCKED_BY[name] || []
    return (
        <div className="journal-entry">
            {d.image && <img className={`journal-entry-img${state === 'seen' ? ' journal-greyscale' : ''}`} src={d.image} alt="" />}
            <h3>{name}</h3>
            <p className="journal-entry-sub">{isPrestige ? `Prestige upgrade · Layer ${d.item.layer} · ${layer?.cost} point${layer?.cost === 1 ? '' : 's'}` : d.category}</p>
            {CATEGORY_NOTES[d.category] && <p className="journal-category-line">{CATEGORY_NOTES[d.category]}</p>}
            {state === 'seen' && <p className="journal-locked">{isPrestige ? 'Buy' : 'Build'} {name} to fill in this page.</p>}
            {state === 'done' && (
                <>
                    {effect ? <p className="journal-quote journal-effect">{withCashIcon(effect)}</p>
                        : d.item.revenue > 0 && <Fact label="Earns up to">+{perHour(d.item.revenue).toLocaleString('en-GB')}/hr</Fact>}
                    <Fact label={isPrestige ? 'First bought' : 'First built'}>{fmtDate(entry.built)}</Fact>
                </>
            )}
            {!isPrestige && (
                <>
                    <p className="journal-section">Unlocked by</p>
                    {by.length === 0 ? <p className="journal-muted">{milestoneText(name)}</p> : (
                        <div className="journal-links">
                            {by.map(c => (
                                <button key={c} className={`journal-chip-link journal-chip-${cityState(c)}`} onMouseEnter={() => playHoverSound()} onClick={() => pick('cities', c)}>
                                    {cityState(c) === 'unknown'
                                        ? <><img className="journal-chip-unknown-icon" src={cityIcon} alt="" />{`A city in ${placeName(CITY_BY_NAME[c].continent, journal)}`}</>
                                        : <>{cityThumbnails[c] && <img className={cityState(c) === 'seen' ? 'journal-greyscale' : ''} src={cityThumbnails[c]} alt="" />}{c}</>}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
