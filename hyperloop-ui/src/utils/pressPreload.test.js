// Today's press conference is picked ahead of time (utils/pressPreload.js), so its pictures can download while the game
// loads. Picking it early must never change one already under way or finished.
import { describe, expect, it } from 'vitest'
import { prepareMeeting, meetingAssets } from './pressPreload.js'
import { loadMeeting, saveMeeting } from './pressMeeting.js'
import { setDistanceUnit } from './units.js'

describe('picking the press conference ahead of time', () => {
    it('makes five questions and saves them, then gives back the same ones', () => {
        const first = prepareMeeting()
        expect(first.questions).toHaveLength(5)
        expect(loadMeeting()).toEqual(first)
        expect(prepareMeeting()).toEqual(first)
    })

    it('leaves a finished one alone, so the bonus still shows what it earned', () => {
        const done = { done: true, answers: [{ rep: 5 }, { rep: 20 }] }
        saveMeeting(done)
        expect(prepareMeeting()).toEqual(done)
    })

    it('carries on with one already started', () => {
        const started = { ...prepareMeeting(), started: true }
        saveMeeting(started)
        setDistanceUnit(started.unit === 'km' ? 'mi' : 'km')
        expect(prepareMeeting()).toEqual(started)
    })

    it('picks again one not yet started if the distance unit has changed since', () => {
        setDistanceUnit('mi')
        expect(prepareMeeting().unit).toBe('mi')
        setDistanceUnit('km')
        expect(prepareMeeting().unit).toBe('km')
    })

    it('lists the pictures its questions show', () => {
        const meeting = prepareMeeting()
        const { images } = meetingAssets(meeting)
        expect(images.length).toBeGreaterThan(5)
        for (const q of meeting.questions) if (q.kind === 'flag') expect(images.some(src => src.includes(`/${q.flag}.png`))).toBe(true)
    })
})
