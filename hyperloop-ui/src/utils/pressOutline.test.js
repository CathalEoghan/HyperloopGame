// The press conference's "Which country is this?" question (utils/pressMeeting.js, outline; data/countryOutlines.json):
// over many conferences it should always be fair - the answer among four countries, all with an outline drawn, all on the
// same continent, none twice - and it should actually come up.
import { describe, expect, it } from 'vitest'
import { allCities } from '../../../CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import COUNTRY_OUTLINES from '../data/countryOutlines.json'
import { quizCities, makeMeeting, countryLabel } from './pressMeeting.js'

const cities = quizCities(allCities, cityCoordinates, { photos: cityThumbnails, flags: countryFlags })
const continentOf = {}
for (const c of cities) continentOf[c.country] ||= c.continent
const byLabel = Object.fromEntries(Object.keys(COUNTRY_OUTLINES).map(k => [countryLabel(k), k]))

describe('the country outline question', () => {
    const outlines = []
    for (let i = 0; i < 1500; i++) {
        for (const q of makeMeeting(cities).questions) if (q.kind === 'outline') outlines.push(q)
    }

    it('comes up now and then', () => {
        // Four of eighteen kinds each conference: about one in four or five
        expect(outlines.length).toBeGreaterThan(150)
    })

    it('always has an outline to draw, and the answer among four different countries', () => {
        for (const q of outlines) {
            expect(COUNTRY_OUTLINES[q.outline]).toBeTruthy()
            expect(q.options).toHaveLength(4)
            expect(new Set(q.options).size).toBe(4)
            expect(q.options).toContain(q.answer)
            expect(q.answer).toBe(countryLabel(q.outline))
        }
    })

    it('asks about neighbours: every option is a country with an outline, on the same continent', () => {
        for (const q of outlines) {
            for (const option of q.options) {
                const country = byLabel[option]
                expect(country, option).toBeTruthy()
                expect(continentOf[country]).toBe(continentOf[q.outline])
            }
        }
    })

    it('has a journalist asking it', () => {
        expect(outlines.every(q => q.reporter?.line)).toBe(true)
    })
})
