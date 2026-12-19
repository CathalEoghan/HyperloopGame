// The continent question's second form, "Which continent is Lima in?" (utils/pressMeeting.js, continent): the answer is the
// city's own continent, among four different continents, and a journalist asks it with the city in their line.
import { describe, expect, it } from 'vitest'
import { allCities } from '../../../CityManager/CityRegistry.js'
import cityCoordinates from '../data/cityCoordinates.js'
import cityThumbnails from '../data/cityThumbnails.js'
import countryFlags from '../data/countryFlags.js'
import { quizCities, makeMeeting } from './pressMeeting.js'

const cities = quizCities(allCities, cityCoordinates, { photos: cityThumbnails, flags: countryFlags })
const byName = Object.fromEntries(cities.map(c => [c.name, c]))

describe('Which continent is this city in?', () => {
    const asked = []
    const otherForm = []
    for (let i = 0; i < 1500; i++) {
        for (const q of makeMeeting(cities).questions) {
            if (q.text.startsWith('Which continent is')) asked.push(q)
            else if (/^Which of these cities is in /.test(q.text) && !q.text.includes('Hemisphere')) otherForm.push(q)
        }
    }

    it('comes up, and so does the old form', () => {
        expect(asked.length).toBeGreaterThan(60)
        expect(otherForm.length).toBeGreaterThan(60)
    })

    it("has the city's own continent as the answer, among four different continents", () => {
        for (const q of asked) {
            expect(q.answer).toBe(byName[q.city].continent)
            expect(q.options).toHaveLength(4)
            expect(new Set(q.options).size).toBe(4)
            expect(q.options).toContain(q.answer)
        }
    })

    it('is asked by a journalist who names the city', () => {
        for (const q of asked) {
            expect(q.reporter?.line).toBeTruthy()
            expect(q.reporter.line).not.toMatch(/\{\w+\}/)
        }
    })
})
