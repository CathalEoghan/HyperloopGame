import { describe, it, expect, beforeEach } from 'vitest'
import { secretDevelopments, isSecretDevelopment, readFoundSecrets, markSecretFound, foundSecretDevelopments, unlockFoundSecrets, SECRET_DEVELOPMENTS_KEY, SECRET_HOW, isTonys } from 'DevelopmentManager/SecretDevelopments.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { allCities } from 'CityManager/CityRegistry.js'
import { ProgressionManager } from 'Managers/ProgressionManager/ProgressionManager.js'
import { RankManager } from 'Managers/RankManager/RankManager.js'
import { DEV_KEY_MAP } from './hyperLinkEngine.js'
import { POSTS } from '../data/hyperLinkData.js'
import developmentThumbnails from '../data/developmentThumbnails.js'
import developmentRevealThumbnails from '../data/developmentRevealThumbnails.js'
import developmentImages from '../data/developmentImages.js'
import { startPrestigeRun, clearGameState } from 'Managers/SaveManager.js'

const pm = () => new ProgressionManager(new RankManager())
const speakeasy = secretDevelopments.find(d => d.name === 'Speakeasy')

describe('secret developments', () => {
    beforeEach(() => localStorage.clear())

    it('are kept apart from the ordinary ones, and no city unlocks them', () => {
        for (const d of secretDevelopments) {
            expect(allDevelopments.some(x => x.name === d.name), d.name).toBe(false)
            expect(allCities.some(c => c.rewards.some(r => r.name === d.name)), d.name).toBe(false)
            expect(isSecretDevelopment(d.name)).toBe(true)
            expect(SECRET_HOW[d.name], d.name).toBeTruthy()
        }
        expect(isSecretDevelopment('Pub')).toBe(false)
    })

    it('each has its pictures and its own Hyper-Link posts', () => {
        for (const d of secretDevelopments) {
            expect(developmentThumbnails[d.name], d.name).toBeTruthy()
            expect(developmentRevealThumbnails[d.name], d.name).toBeTruthy()
            expect(developmentImages[d.name], d.name).toBeTruthy()
            expect(POSTS[DEV_KEY_MAP[d.name]]?.length, d.name).toBeGreaterThan(0)
        }
    })

    it('are found once: the first time says so, later ones do nothing', () => {
        expect(readFoundSecrets()).toEqual([])
        expect(markSecretFound('Speakeasy')).toBe(true)
        expect(markSecretFound('Speakeasy')).toBe(false)
        expect(markSecretFound('Pub')).toBe(false)
        expect(readFoundSecrets()).toEqual(['Speakeasy'])
        expect(foundSecretDevelopments()).toEqual([speakeasy])
    })

    it('ignore junk in storage', () => {
        localStorage.setItem(SECRET_DEVELOPMENTS_KEY, '{"not":"a list"}')
        expect(readFoundSecrets()).toEqual([])
        localStorage.setItem(SECRET_DEVELOPMENTS_KEY, JSON.stringify(['Speakeasy', 'Speakeasy', 'Made Up', 3]))
        expect(readFoundSecrets()).toEqual(['Speakeasy'])
    })

    it('a found one is unlocked in a run, once, and not while it is built or being built', () => {
        const p = pm()
        expect(unlockFoundSecrets(p)).toEqual([])
        markSecretFound('Speakeasy')
        expect(unlockFoundSecrets(p)).toEqual([speakeasy])
        expect(p.unlockedDevelopments).toContain(speakeasy)
        expect(unlockFoundSecrets(p)).toEqual([])

        const built = pm()
        built.purchasedDevelopments.push(speakeasy)
        expect(unlockFoundSecrets(built)).toEqual([])

        const building = pm()
        building.developmentsUnderConstruction.push(speakeasy)
        expect(unlockFoundSecrets(building)).toEqual([])
    })

    it('a found one can be built like any other development', () => {
        const p = pm()
        markSecretFound('Speakeasy')
        unlockFoundSecrets(p)
        p.purchaseDevelopment(speakeasy)
        expect(p.purchasedDevelopments).toContain(speakeasy)
        expect(p.unlockedDevelopments).not.toContain(speakeasy)
    })

    it('stay found through a retire, and a brand-new game starts without them', () => {
        markSecretFound('Speakeasy')
        startPrestigeRun('Test Central', 'London')
        expect(readFoundSecrets()).toEqual(['Speakeasy'])
        clearGameState()
        expect(readFoundSecrets()).toEqual([])
    })

    it('finds the Italian Restaurant whichever way Tony\'s is typed', () => {
        for (const name of ["Tony's", 'tonys', 'TONY’S', ' Tony s ']) expect(isTonys(name)).toBe(true)
        for (const name of ['Tony', "Tony's Pizza", 'Toni\'s', '', null]) expect(isTonys(name)).toBe(false)
    })
})
