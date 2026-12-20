import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
    VOICES, WISHES, FILLERS, WELCOMES, BOARDINGS, pickFiller, pickWelcome, pickBoarding, boardingSteps, modeFrom, citySlug, timeClips, delayClip, finalCallSteps, delaySteps, stepsFor, takeNext,
} from './announcerScript.js'
import cityCoordinates from '../data/cityCoordinates.js'
import { allUpgrades } from 'UpgradeManager/UpgradeRegistry.js'
import { allDevelopments } from 'DevelopmentManager/DevelopmentRegistry.js'
import { specialDayWishes } from './hyperLinkEngine.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const clipDir = (voice) => path.join(here, '../../public/announcer', voice)
const clipsOf = (steps) => steps.map(s => s.clip)

describe('station announcements: what is said', () => {
    it('reads times the way a station does, ending a sentence on the last one', () => {
        expect(timeClips('13:35')).toEqual(['h13', 'm35'])
        expect(timeClips('09:05')).toEqual(['h9', 'm5'])
        expect(timeClips('00:00', true)).toEqual(['h0', 'mf0'])
        expect(timeClips('25:00')).toBeNull()
        expect(timeClips('nonsense')).toBeNull()
    })

    it('says a delay as one whole sentence', () => {
        expect(delayClip(40)).toBe('delay40')
        expect(delayClip(75)).toBe('delay75')
        expect(delayClip(240)).toBe('delay240')
        expect(delayClip(0)).toBeNull()
        expect(delayClip(300)).toBeNull()
    })

    it('gives one final call its time and gate, and no loop code', () => {
        const steps = finalCallSteps([{ city: 'Helsinki', time: '13:35', gate: 24 }])
        expect(clipsOf(steps)).toEqual(['fc_on_the', 'h13', 'm35', 'service', 'to-helsinki', 'proceed_gate', 'g24', 'immediately'])
        // a short beat after the time; "service" runs straight into "to Helsinki"
        expect(steps[2].after).toBeGreaterThan(0.1)
        expect(steps[2].after).toBeLessThan(0.3)
        expect(steps[1].after).toBe(0)
        expect(steps[3].after).toBe(0)
    })

    it('rolls several final calls into one, the soonest first, and no gate', () => {
        const two = finalCallSteps([{ city: 'Lagos', until: 2 }, { city: 'Helsinki', until: 1 }])
        expect(clipsOf(two)).toEqual(['fc_travelling', 'lt-helsinki', 'la-lagos', 'proceed_gates'])
        const three = finalCallSteps([{ city: 'Tokyo', until: 3 }, { city: 'Lagos', until: 2 }, { city: 'Helsinki', until: 1 }])
        expect(clipsOf(three)).toEqual(['fc_travelling', 'lt-helsinki', 'lm-lagos', 'la-tokyo', 'proceed_gates'])
        // a beat between the cities
        expect(three[1].after).toBeGreaterThanOrEqual(0.4)
        expect(three[2].after).toBeGreaterThanOrEqual(0.4)
        // a VIP on board makes no difference: it isn't said, and doesn't go first
        const five = finalCallSteps(['Helsinki', 'Lagos', 'Tokyo', 'Hilo'].map((city, i) => ({ city, until: i })).concat({ city: 'Busan', until: 9, vip: true }))
        expect(clipsOf(five)).toEqual(['fc_travelling', 'lt-helsinki', 'lm-lagos', 'lm-tokyo', 'others2', 'proceed_gates'])
        const four = finalCallSteps(['Helsinki', 'Lagos', 'Tokyo', 'Hilo'].map((city, i) => ({ city, until: i })))
        expect(clipsOf(four).slice(-2)).toEqual(['others1', 'proceed_gates'])
    })

    it('puts the city at the end of the sentence in a delay', () => {
        const steps = delaySteps({ city: 'Belo Horizonte', originalTime: '09:05', time: '10:20', minutes: 75 })
        expect(clipsOf(steps)).toEqual(['delay_to_the', 'h9', 'm5', 'service', 'to-belo-horizonte', 'delay75', 'expect_depart', 'h10', 'mf20', 'apologise'])
        // "to the" runs straight into the time; a breath before the time it's now expected
        expect(steps[0].after).toBe(0)
        expect(steps[6].after).toBeGreaterThan(0.05)
        // an arriving loop's delay isn't announced
        expect(delaySteps({ city: 'Tokyo', arrival: true, originalTime: '23:55', time: '00:40', minutes: 45 })).toBeNull()
    })

    it('welcomes passengers to the home city when the game opens, ahead of anything waiting', () => {
        expect(clipsOf(stepsFor({ kind: 'welcome', city: 'London' }))).toEqual(['welcome', 'to-london', 'safe_journey'])
        expect(clipsOf(stepsFor({ kind: 'welcome', city: 'London', variant: 3 }))).toEqual(['welcome_hello', 'to-london', 'close_boards'])
        const queue = [{ kind: 'finalCall', city: 'Lagos', until: 500 }, { kind: 'welcome', city: 'London', until: 500 }]
        expect(takeNext(queue, 100).next).toEqual(queue[1])
    })

    it('has six welcomes, and never gives the same one twice running', () => {
        expect(WELCOMES.length).toBe(6)
        for (let last = 0; last < 6; last++) {
            const seen = new Set()
            for (let i = 0; i < 200; i++) seen.add(pickWelcome(last))
            expect(seen.has(last)).toBe(false)
            expect(seen.size).toBe(5)
        }
        expect(pickWelcome(null, () => 0.999)).toBe(5)
    })

    it('no longer announces VIP arrivals', () => {
        expect(stepsFor({ kind: 'vipArrival', city: 'Tokyo' })).toBeNull()
    })

    it('gathers every final call still in time, ahead of anything else, and drops what has passed', () => {
        const queue = [
            { kind: 'delay', city: 'Paris', until: 500 },
            { kind: 'finalCall', city: 'Lagos', until: 50 },
            { kind: 'finalCall', city: 'Tokyo', until: 500 },
            { kind: 'greeting', wish: WISHES[0], until: 500 },
        ]
        const first = takeNext(queue, 100)
        expect(first.next).toEqual({ kind: 'finalCalls', calls: [queue[2]] })
        expect(first.rest).toEqual([queue[0], queue[3]])
        expect(takeNext(first.rest, 100).next).toEqual(queue[0])
        expect(takeNext(first.rest, 1000)).toEqual({ next: null, rest: [] })
    })

    it('calls boarding with the time, the city and a gate that ends the sentence, in three wordings', () => {
        expect(clipsOf(boardingSteps({ city: 'Helsinki', time: '13:35', gate: 12, variant: 0 })))
            .toEqual(['b_now', 'h13', 'm35', 'service', 'to-helsinki', 'bg_way', 'gf12'])
        expect(clipsOf(boardingSteps({ city: 'Helsinki', time: '13:35', gate: 12, variant: 2 }))[0]).toBe('b_trav')
        expect(boardingSteps({ city: 'Helsinki', time: '13:35', gate: 31 })).toBeNull()
        // never the same wording twice running
        for (let last = 0; last < BOARDINGS.length; last++) {
            for (const r of [0, 0.5, 0.99]) expect(pickBoarding(last, () => r)).not.toBe(last)
        }
    })

    it('says a delay first, then the oldest, and boarding calls once nothing else is waiting', () => {
        const queue = [
            { kind: 'boarding', city: 'Lagos', until: 500 },
            { kind: 'greeting', wish: WISHES[0], until: 500 },
            { kind: 'delay', city: 'Tokyo', until: 500 },
            { kind: 'boarding', city: 'Hilo', until: 500 },
        ]
        const order = []
        let rest = queue
        while (rest.length) { const t = takeNext(rest, 100); order.push(t.next); rest = t.rest }
        expect(order).toEqual([queue[2], queue[1], queue[0], queue[3]])
        // and a boarding call is dropped once its final call is due
        expect(takeNext([{ kind: 'boarding', city: 'Lagos', until: 500 }], 600).next).toBeNull()
    })

    it('has a clip name for every city, and no two cities share one by accident', () => {
        const byClip = new Map()
        Object.keys(cityCoordinates).forEach(name => {
            const id = citySlug(name)
            expect(id, name).toMatch(/^[a-z0-9-]+$/)
            byClip.set(id, [...(byClip.get(id) || []), name])
        })
        expect([...byClip.values()].filter(list => list.length > 1)).toEqual([['San Jose', 'San José']])
    })

    it('has every recording it can ask for, in every voice', () => {
        const ids = new Set(['fc_on_the', 'fc_travelling', 'service', 'proceed_gate', 'immediately', 'proceed_gates',
            'delay_to_the', 'expect_depart', 'apologise', 'good_morning', 'good_afternoon', 'good_evening', 'welcome', 'safe_journey'])
        WELCOMES.flat().forEach(id => ids.add(id))
        for (let h = 0; h < 24; h++) ids.add(`h${h}`)
        for (let m = 0; m < 60; m++) { ids.add(`m${m}`); ids.add(`mf${m}`) }
        for (let g = 1; g <= 30; g++) { ids.add(`g${g}`); ids.add(`gf${g}`) }
        BOARDINGS.flat().forEach(id => ids.add(id))
        for (let n = 1; n <= 59; n++) ids.add(`others${n}`)
        for (let d = 5; d <= 240; d += 5) ids.add(`delay${d}`)
        WISHES.forEach((w, i) => ids.add(`greet${i}`))
        FILLERS.forEach(f => ids.add(f.id))
        Object.keys(cityCoordinates).forEach(name => ['to', 'lt', 'lm', 'la'].forEach(kind => ids.add(`${kind}-${citySlug(name)}`)))
        // ...and every id the script itself produces
        const samples = [
            stepsFor({ kind: 'finalCalls', calls: [{ city: 'Helsinki', time: '23:59', gate: 30 }] }),
            stepsFor({ kind: 'finalCalls', calls: ['Helsinki', 'Lagos', 'Tokyo', 'Hilo', 'Busan'].map(city => ({ city })) }),
            stepsFor({ kind: 'delay', city: 'Tokyo', originalTime: '00:05', time: '04:00', minutes: 235 }),
            stepsFor({ kind: 'finalCalls', calls: ['Helsinki', 'Lagos', 'Tokyo'].map(city => ({ city })) }),
            ...WELCOMES.map((w, variant) => stepsFor({ kind: 'welcome', city: 'London', variant })),
            ...BOARDINGS.map((b, variant) => stepsFor({ kind: 'boarding', city: 'Helsinki', time: '13:35', gate: 12, variant })),
            ...WISHES.map(wish => stepsFor({ kind: 'greeting', wish })),
        ]
        samples.forEach(steps => clipsOf(steps).forEach(id => expect(ids.has(id), id).toBe(true)))
        for (const { id: voice } of VOICES) {
            const have = new Set(fs.readdirSync(clipDir(voice)).map(f => f.replace(/\.mp3$/, '')))
            expect([...ids].filter(id => !have.has(id)), voice).toEqual([])
            expect([...have].filter(id => !ids.has(id)), `${voice}: clips nothing asks for`).toEqual([])
        }
    })

    it('has a recorded greeting for every special-day wish the ticker can give', () => {
        const seen = new Set()
        for (let d = new Date(2026, 0, 1); d < new Date(2029, 0, 1); d.setDate(d.getDate() + 1)) {
            specialDayWishes(new Date(d)).forEach(w => seen.add(w))
        }
        expect([...seen].filter(w => !WISHES.includes(w))).toEqual([])
    })
})

describe('station announcements: the setting', () => {
    it('is on (All) unless the player switches it to final calls or off', () => {
        expect(modeFrom(null)).toBe('all')
        expect(modeFrom('all')).toBe('all')
        expect(modeFrom('off')).toBe('off')
        expect(modeFrom('finalCalls')).toBe('finalCalls')
        expect(modeFrom('nonsense')).toBe('all')
    })
})

describe('station announcements: fillers for a quiet terminal', () => {
    const names = new Set([...allUpgrades, ...allDevelopments].map(x => x.name))
    it('only mentions facilities by the names the game gives them', () => {
        FILLERS.forEach(f => (f.needs || []).forEach(name => expect(names.has(name), `${f.id}: ${name}`).toBe(true)))
    })

    it('says a facility\'s line only once it is built', () => {
        const seen = new Set()
        let heard = []
        for (let i = 0; i < 200; i++) { const r = pickFiller(() => false, heard); heard = r.heard; seen.add(r.id) }
        expect([...seen].every(id => !FILLERS.find(f => f.id === id).needs)).toBe(true)
        const withWifi = new Set()
        heard = []
        for (let i = 0; i < 200; i++) { const r = pickFiller(name => name === 'Free Wi-Fi', heard); heard = r.heard; withWifi.add(r.id) }
        expect(withWifi.has('f_wifi')).toBe(true)
        expect(withWifi.has('f_ferry')).toBe(false)
    })

    it('does not repeat one until most of what can be said has been heard', () => {
        let heard = []
        const order = []
        for (let i = 0; i < 6; i++) { const r = pickFiller(() => false, heard); heard = r.heard; order.push(r.id) }
        expect(new Set(order).size).toBe(6)
    })

    it('makes the rare ones rare', () => {
        // With nothing built, a rare line should come up a quarter as often as an ordinary one. Counted over 20,000 picks
        // (worked out from FILLERS, so adding lines doesn't break it): 2,000 left the rare line too close to the limits
        const open = FILLERS.filter(f => !f.needs)
        const share = 0.25 / open.reduce((sum, f) => sum + (f.rare ? 0.25 : 1), 0)
        const runs = 20000
        let rare = 0
        for (let i = 0; i < runs; i++) if (pickFiller(() => false, [], Math.random).id === 'f_suitcase') rare++
        expect(rare).toBeGreaterThan(runs * share * 0.6)
        expect(rare).toBeLessThan(runs * share * 1.4)
    })

    it('is said only when nothing else is waiting, and dropped when something is', () => {
        const filler = { kind: 'filler', id: 'f_luggage', until: 500 }
        expect(takeNext([filler], 100).next).toEqual(filler)
        const delay = { kind: 'delay', city: 'Paris', until: 500 }
        expect(takeNext([filler, delay], 100)).toEqual({ next: delay, rest: [] })
        const call = { kind: 'finalCall', city: 'Lagos', until: 500 }
        expect(takeNext([filler, call], 100)).toEqual({ next: { kind: 'finalCalls', calls: [call] }, rest: [] })
        expect(clipsOf(stepsFor(filler))).toEqual(['f_luggage'])
    })
})
