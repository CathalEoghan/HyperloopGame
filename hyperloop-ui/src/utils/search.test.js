import { describe, it, expect } from 'vitest'
import { matchesText } from './search.js'

describe('matchesText (Achievements, Shop, Emails)', () => {
    it('ignores case, accents, spaces and punctuation', () => {
        expect(matchesText('José Álvarez', 'jose')).toBe(true)
        expect(matchesText('Achievement Pop-Ups', 'pop ups')).toBe(true)
    })
    it('finds British spellings from American ones', () => {
        expect(matchesText('Colour Theory', 'color')).toBe(true)
        expect(matchesText('A grey day', 'gray day')).toBe(true)
        expect(matchesText('Theatre Kid', 'theater')).toBe(true)
    })
    it('still finds nothing that is not there', () => {
        expect(matchesText('Colour Theory', 'sound')).toBe(false)
    })
})

describe('other names for cities, countries and developments', () => {
    it('finds cities by their former and local names', async () => {
        const { matchesPlace } = await import('./search.js')
        expect(matchesPlace('Mumbai', 'India', 'Bombay')).toBe(true)
        expect(matchesPlace('Kyiv', 'Ukraine', 'kiev')).toBe(true)
        expect(matchesPlace('Munich', 'Germany', 'München')).toBe(true)
        expect(matchesPlace('Munich', 'Germany', 'Muenchen')).toBe(true)
        expect(matchesPlace('Belfast', 'Ireland', 'Northern Ireland')).toBe(true)
        expect(matchesPlace('Tehran', 'Iran', 'Persia')).toBe(true)
        expect(matchesPlace('Rome', 'Italy', 'Bombay')).toBe(false)
    })
    it('finds developments by everyday words for them', async () => {
        const { matchesDevelopment } = await import('./search.js')
        expect(matchesDevelopment('Pizzeria', 'pizza')).toBe(true)
        expect(matchesDevelopment('Luggage Storage', 'left luggage')).toBe(true)
        expect(matchesDevelopment('Ski Store', 'skiing')).toBe(true)
        expect(matchesDevelopment('Skincare Store', 'skiing')).toBe(false)
        expect(matchesDevelopment('Chocolatier', 'chocolate')).toBe(true)
    })
})
