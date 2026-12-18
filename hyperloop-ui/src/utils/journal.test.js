import { describe, it, expect, beforeEach } from 'vitest'
import { allCities } from '../../../CityManager/CityRegistry'
import COUNTRY_FACTS from '../data/countryFacts.js'
import COUNTRY_DESCRIPTIONS from '../data/countryDescriptions.js'
import QUIZ_OUTLINES from '../data/countryOutlines.json'
import EXTRA_OUTLINES from '../data/countryOutlinesExtra.json'
import CITY_TIME_ZONES from '../data/cityTimeZones.js'
import { readJournal, syncJournal, JOURNAL_KEY } from './journal.js'

describe('Journal', () => {
    beforeEach(() => localStorage.removeItem(JOURNAL_KEY))

    it('has currency, language, capital, driving side, calling code and domain for every country a city is in', () => {
        const countries = [...new Set(allCities.map(c => c.country))]
        const missing = countries.filter(c => !['currency', 'language', 'capital', 'drives', 'callingCode', 'domain'].every(k => COUNTRY_FACTS[c]?.[k]))
        expect(missing).toEqual([])
    })

    it('has a time zone for every city', () => {
        expect(allCities.filter(c => !/^UTC[+−]\d/.test(CITY_TIME_ZONES[c.name] || '')).map(c => c.name)).toEqual([])
    })

    it('has a one-line description for every country, and none for countries not in the game', () => {
        const countries = new Set(allCities.map(c => c.country))
        expect([...countries].filter(c => !COUNTRY_DESCRIPTIONS[c])).toEqual([])
        expect(Object.keys(COUNTRY_DESCRIPTIONS).filter(c => !countries.has(c))).toEqual([])
    })

    it('has an outline for every country, with the extra ones kept out of the quiz set', () => {
        const countries = [...new Set(allCities.map(c => c.country))]
        expect(countries.filter(c => !QUIZ_OUTLINES[c] && !EXTRA_OUTLINES[c])).toEqual([])
        expect(Object.keys(EXTRA_OUTLINES).filter(c => QUIZ_OUTLINES[c])).toEqual([])
    })

    it('records when things are first seen, connected and built, and keeps the first time', () => {
        expect(syncJournal({ seenCities: ['Paris'], seenDevs: ['Cinema'] }, 1000)).toBe(true)
        expect(syncJournal({ connectedCities: ['Paris'], builtDevs: ['Cinema'] }, 2000)).toBe(true)
        expect(syncJournal({ seenCities: ['Paris'], connectedCities: ['Paris'] }, 3000)).toBe(false)
        const j = readJournal()
        expect(j.cities.Paris).toEqual({ seen: 1000, connected: 2000 })
        expect(j.devs.Cinema).toEqual({ seen: 1000, built: 2000 })
    })

    it('counts something connected or built as seen too', () => {
        syncJournal({ builtDevs: ['Gym'] }, 5)
        expect(readJournal().devs.Gym).toEqual({ seen: 5, built: 5 })
    })

    it('starts again from an unreadable store', () => {
        localStorage.setItem(JOURNAL_KEY, '{oops')
        expect(readJournal()).toEqual({ cities: {}, devs: {} })
    })
})
