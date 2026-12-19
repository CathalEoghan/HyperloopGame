import { describe, it, expect } from 'vitest'
import { generateOfficialEventPost } from './hyperLinkEngine.js'

// A delayed departure is announced as going to its city, and a delayed arrival as coming from it. Both used to share one
// pool, so a departure could read "the incoming service ... from Lima" and an arrival "departing for Lima".
const post = (type) => generateOfficialEventPost({ terminalName: 'Grand Central', purchasedCities: [], trigger: { type, data: { delayedCity: 'Lima', loopCode: 'GRA123' } } })?.text

describe('Official delay posts', () => {
    it('say a departure is going to the city, and an arrival coming from it', () => {
        for (let i = 0; i < 60; i++) {
            for (const type of ['officialDelay', 'officialDelayCompensated']) {
                const text = post(type)
                expect(text).not.toMatch(/from Lima|incoming|arriv/i)
                expect(text).not.toMatch(/\{|\}/)
            }
            for (const type of ['officialDelayArrival', 'officialDelayCompensatedArrival']) {
                const text = post(type)
                expect(text).toMatch(/from Lima/)
                expect(text).not.toMatch(/to Lima|departing|departure/i)
                expect(text).not.toMatch(/\{|\}/)
            }
        }
    })
})
