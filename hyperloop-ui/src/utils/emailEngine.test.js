// Emails: every written email can be sent and reads cleanly, requests count what they ask for from the moment they are agreed
// to, deadlines and "keep above" requests end the right way, a request that can no longer be done can't be agreed to, and the
// daily schedule and the inbox's clean-up keep to their rules.
import { describe, expect, it } from 'vitest'
import * as E from './emailEngine.js'
import { EMAILS } from '../data/emailText.js'

const HOUR = 3600000
const T0 = Date.UTC(2027, 2, 1, 12)
const cast = E.ensureCast({}, () => 0.3)

// A plausible terminal for a request to be asked of, with room for every kind of request
const snap0 = () => ({
    reputation: 2000, balance: 5e9, cities: 6, timetable: 3, unscheduled: 2, repEarned: 4000, cash: 1e9, answered: 10, work: 50,
    cityList: [
        { name: 'London', country: 'England', continent: 'Europe', tier: 3 },
        { name: 'Paris', country: 'France', continent: 'Europe', tier: 3 },
    ],
    timetableEntries: [{ name: 'Paris', minuteOfDay: 600 }],
    devLevels: { Food: { 'Pizza Place': 2 } }, devUpgradeLevels: { 'Pizza Place': 2 }, cityLevels: {},
})
const ctx0 = (snap = snap0()) => ({
    snap, incomePerHour: 1e7, waitingIds: ['a', 'b'], negativeEventChance: 0.4, positiveEventChance: 0.5, delaysPossible: true,
    arrivalsPerDay: 60, departuresPerDay: 60, devLevelsLeft: 20, cityLevelsLeft: 20,
    available: { continents: { Asia: 3 }, citiesTotal: 5, countries: { Japan: 2, Italy: 1 } },
    postsComing: true, unlikedPosts: 10, milestoneNear: true, rewardsWaiting: 6, tier3Available: 3, newCountriesAvailable: 4,
    buildableByCategory: { Food: 3, Shopping: 3, Recreation: 3, Service: 3, Infrastructure: 3, Enterprise: 3 }, shopCheapest: 10,
    rankXpToNext: 1e6, rankXpToRanks: [1e6, 2e6, 3e6], renamable: 5,
    upgradableDevs: [{ name: 'Pizza Place', category: 'Food', customName: null }],
    upgradableByCategory: { Food: 4, Shopping: 4, Recreation: 4, Service: 4 },
})
const make = (type, ctx = ctx0()) => {
    const email = E.generateEmail(ctx, { rnd: () => 0.5, now: T0, playerName: 'Cathal Smith', cast, types: [type] })
    expect(email, type).toBeTruthy()
    return email
}

describe('the written emails', () => {
    it('are all for a request type the game knows, from a sender it knows', () => {
        for (const [who, byType] of Object.entries(EMAILS)) {
            expect(who === 'public' || !!E.CHARACTERS[who], who).toBe(true)
            for (const type of Object.keys(byType)) expect(E.EMAIL_TYPES, `${who}.${type}`).toContain(type)
        }
    })

    it('each read cleanly, with every placeholder filled, and every reply takes the player\'s sign-off', () => {
        for (const [who, byType] of Object.entries(EMAILS)) {
            for (const [type, list] of Object.entries(byType)) {
                list.forEach((t, i) => {
                    const key = `${who}.${type}.${t.id || i}`
                    const vars = { name: 'Cathal', formal: 'Dr. Smith', FORMAL: 'DR. SMITH', title: 'Dr.', fullName: 'Cathal Smith', from: 'Ann', fromFull: 'Ann Lee',
                        role: 'Role', n: '3', count: 3, category: 'Food', development: 'the Bakery', Development: 'The Bakery', continent: 'Asia', time: 'a day', hours: 24, ask: 'do it' }
                    for (const field of ['subject', 'body', 'ask', 'agree', 'refuse', 'fulfilled', 'failed', 'refused', 'ignored']) {
                        if (t[field] === undefined) continue
                        expect(E.fillTemplate(t[field], vars), `${key}.${field}`).not.toMatch(/\{[^}]*\}/)
                    }
                    for (const field of ['agree', 'refuse']) {
                        if (!t[field]) continue
                        expect(E.withSignOff(E.fillTemplate(t[field], vars), 'Cheers', 'Manager'), `${key}.${field}`).toMatch(/\n\nCheers,\nCathal Smith\nManager$/)
                    }
                })
            }
        }
    })
})

describe('a request', () => {
    it('counts only new cities from the moment it is agreed to, once each, even if one is disconnected again', () => {
        const email = make('connectCities')
        const snap = snap0()
        let e = E.agree(email, snap, 'Cathal', T0)
        const plus = (s, ...names) => ({ ...s, cityList: [...s.cityList, ...names.map(name => ({ name, country: 'Japan', continent: 'Asia', tier: 2 }))] })
        e = E.updateAgreed(e, plus(snap, 'Tokyo'), T0 + HOUR)
        expect(e.progress).toBe(1)
        // Tokyo goes again and Paris (there before agreeing) too: neither sets the count back
        e = E.updateAgreed(e, { ...snap, cityList: snap.cityList.slice(0, 1) }, T0 + 2 * HOUR)
        expect(e.progress).toBe(1)
        // Tokyo back again isn't counted twice
        e = E.updateAgreed(e, plus(snap, 'Tokyo'), T0 + 3 * HOUR)
        expect(e.progress).toBe(1)
        if (e.target > 1) e = E.updateAgreed(e, plus(snap, 'Tokyo', 'Osaka', 'Kyoto', 'Nara'), T0 + 4 * HOUR)
        expect(e.state).toBe('fulfilled')
        expect(e.repChange).toBe(e.reward)
        expect(e.repPending).toBe(true)
    })

    it('fails at the deadline when it isn\'t done, for its penalty', () => {
        const e = E.updateAgreed(E.agree(make('work'), snap0(), 'Cathal', T0), snap0(), T0 + 49 * HOUR)
        expect(e.state).toBe('failed')
        expect(e.repChange).toBe(-e.penalty)
    })

    it('doesn\'t count the Reputation paid for agreeing towards an "earn Reputation" request', () => {
        const email = make('rep')
        const snap = snap0()
        let e = E.agree(email, snap, 'Cathal', T0)
        // the agree bonus is paid just after agree() took its snapshot
        e = E.updateAgreed(e, { ...snap, repEarned: snap.repEarned + email.agreeBonus }, T0 + HOUR)
        expect(e.progress).toBe(0)
        e = E.updateAgreed(e, { ...snap, repEarned: snap.repEarned + email.agreeBonus + e.target }, T0 + 2 * HOUR)
        expect(e.state).toBe('fulfilled')
    })

    it('counts the emails answered after agreeing to "answer the inbox"', () => {
        const email = make('clearInbox')
        let e = E.agree(email, { ...snap0(), answered: 11 }, 'Cathal', T0)
        e = E.updateAgreed(e, { ...snap0(), answered: 11 + email.target - 1 }, T0 + HOUR)
        expect(e.state).toBe('agreed')
        e = E.updateAgreed(e, { ...snap0(), answered: 11 + email.target }, T0 + 2 * HOUR)
        expect(e.state).toBe('fulfilled')
    })

    it('count rewards claimed, milestones reached and emails answered from when the email arrived, not from agreeing', () => {
        // Claiming every waiting reward (or answering the waiting emails) before agreeing counts, rather than leaving the
        // request asking for ones that may never come
        const rewards = make('claimRewards', ctx0({ ...snap0(), rewardsClaimed: 20 }))
        expect(rewards.arrivalCount).toBe(20)
        const r = E.updateAgreed(E.agree(rewards, { ...snap0(), rewardsClaimed: 20 + rewards.target }, 'Cathal', T0), { ...snap0(), rewardsClaimed: 20 + rewards.target }, T0 + 1000)
        expect(r.state).toBe('fulfilled')
        const near = make('milestone', ctx0({ ...snap0(), milestones: 4 }))
        expect(E.updateAgreed(E.agree(near, { ...snap0(), milestones: 5 }, 'Cathal', T0), { ...snap0(), milestones: 5 }, T0 + 1000).state).toBe('fulfilled')
        // Answering the other waiting emails first counts (this email's own answer doesn't)
        const inbox = make('clearInbox', ctx0({ ...snap0(), answered: 10 }))
        const before = E.agree(inbox, { ...snap0(), answered: 11 }, 'Cathal', T0)
        expect(before.baseline).toBe(11)
        const after = E.agree(inbox, { ...snap0(), answered: 11 + inbox.target }, 'Cathal', T0)
        expect(E.updateAgreed(after, { ...snap0(), answered: 11 + inbox.target }, T0 + 1000).state).toBe('fulfilled')
        // An email from before arrivalCount was stored counts from agreeing, as it did
        const old = { ...rewards, arrivalCount: undefined }
        expect(E.agree(old, { ...snap0(), rewardsClaimed: 30 }, 'Cathal', T0).baseline).toBe(30)
    })

    it("can't pay up front what a balance agreed to be kept needs", () => {
        const email = make('payUpfront')
        const bal = snap0().balance
        expect(E.agreeBlocked(email, { balance: bal })).toBeNull()
        expect(E.agreeBlocked(email, { balance: bal, holdCashTarget: bal - email.target + 1 })).toMatch(/agreed to keep/)
        expect(E.agreeBlocked(email, { balance: bal, holdCashTarget: bal - email.target })).toBeNull()
    })

    it('to keep a number above a target succeeds at the deadline if kept, and fails the moment it dips', () => {
        for (const [type, key] of [['holdRep', 'reputation'], ['holdCash', 'balance']]) {
            const email = make(type)
            const kept = E.updateAgreed(E.agree(email, snap0(), 'Cathal', T0), snap0(), T0 + email.hours * HOUR + 1)
            expect(kept.state, type).toBe('fulfilled')
            const dipped = E.updateAgreed(E.agree(email, snap0(), 'Cathal', T0), { ...snap0(), [key]: email.target - 1 }, T0 + HOUR)
            expect(dipped.state, type).toBe('failed')
        }
    })

    it('that is ignored for a day counts as a refusal, paid when its reply is read', () => {
        const email = make('work')
        const e = E.refuse(email, 'Cathal', false, T0 + 24 * HOUR, true)
        expect(e.state).toBe('ignored')
        expect(e.repChange).toBe(-email.refusePenalty)
        expect(e.repPending).toBe(true)
        // With Tone Checker, nothing
        expect(E.refuse(email, 'Cathal', true, T0, true).repChange).toBe(0)
    })
})

describe('agreeing', () => {
    it('is held back when the request can no longer be done, and says why', () => {
        const hold = make('holdCash')
        expect(E.agreeBlocked(hold, { balance: hold.target, reputation: 0 })).toBeNull()
        expect(E.agreeBlocked(hold, { balance: hold.target - 1, reputation: 0 })).toMatch(/already below/)
        const rep = make('holdRep')
        expect(E.agreeBlocked(rep, { balance: 0, reputation: rep.target - 1 })).toMatch(/Reputation is already below/)
        const pay = make('payUpfront')
        expect(E.agreeBlocked(pay, { balance: pay.target - 1 })).toMatch(/You need/)
        expect(E.agreeBlocked(pay, { balance: pay.target })).toBeNull()
        // An older email (no starting point stored) to upgrade a development that has since been maxed
        const upgrade = { ...make('upgradeSpecific'), extra: { ...make('upgradeSpecific').extra, arrival: undefined } }
        expect(E.agreeBlocked(upgrade, { devUpgradeLevels: { 'Pizza Place': 9 }, maxDevLevel: 10 })).toBeNull()
        expect(E.agreeBlocked(upgrade, { devUpgradeLevels: { 'Pizza Place': 10 }, maxDevLevel: 10 })).toBe('The Pizza Place is already fully upgraded.')
        // A newer one counts that upgrade instead: not held back, and done as soon as it is agreed to
        const counted = make('upgradeSpecific')
        const maxed = { ...snap0(), devLevels: { Food: { 'Pizza Place': 10 } }, devUpgradeLevels: { 'Pizza Place': 10 } }
        expect(E.agreeBlocked(counted, { ...maxed, maxDevLevel: 10 })).toBeNull()
        expect(E.updateAgreed(E.agree(counted, maxed, 'Cathal', T0), maxed, T0 + 1000).state).toBe('fulfilled')
        // Only a waiting request is ever held back, and the others never are
        expect(E.agreeBlocked({ ...hold, state: 'agreed' }, { balance: 0 })).toBeNull()
        expect(E.agreeBlocked(make('work'), {})).toBeNull()
    })

    it('counts what was done between the email arriving and agreeing: connect 2 new countries, 2 left, one connected first', () => {
        const world = { cities: [
            { name: 'London', country: 'England', continent: 'Europe', tier: 3 }, { name: 'Paris', country: 'France', continent: 'Europe', tier: 3 },
            { name: 'Rome', country: 'Italy', continent: 'Europe', tier: 3 }, { name: 'Tokyo', country: 'Japan', continent: 'Asia', tier: 3 },
        ] }
        const ctx = ctx0(); ctx.newCountriesAvailable = 2
        // (a written email sets its own number: this one asks for 2)
        const email = { ...E.generateEmail(ctx, { rnd: () => 0.99, now: T0, playerName: 'Cathal Smith', cast, types: ['connectCountries'] }), target: 2 }
        // Rome (Italy) is connected before answering: it counts as one of the two, and Agree isn't held back
        const withRome = { ...snap0(), cityList: [...snap0().cityList, world.cities[2]] }
        expect(E.agreeBlocked(email, { ...withRome, world })).toBeNull()
        let e = E.agree(email, withRome, 'Cathal', T0 + HOUR)
        e = E.updateAgreed(e, withRome, T0 + 2 * HOUR)
        expect(e.progress).toBe(1)
        e = E.updateAgreed(e, { ...withRome, cityList: [...withRome.cityList, world.cities[3]] }, T0 + 3 * HOUR)
        expect(e.state).toBe('fulfilled')
    })

    it('is held back when the whole game has too few new things left for the request', () => {
        const world = { cities: [
            { name: 'London', country: 'England', continent: 'Europe', tier: 3 }, { name: 'Paris', country: 'France', continent: 'Europe', tier: 3 },
            { name: 'Rome', country: 'Italy', continent: 'Europe', tier: 3 },
        ], buildable: { Food: ['Pizza Place', 'Bakery'] } }
        const ctx = ctx0(); ctx.newCountriesAvailable = 2
        const email = { ...E.generateEmail(ctx, { rnd: () => 0.99, now: T0, playerName: 'Cathal Smith', cast, types: ['connectCountries'] }), target: 2 }
        // Only Italy is left in this small world, and nothing has been counted yet
        expect(E.agreeBlocked(email, { ...snap0(), world })).toBe('It needs 2 more, and only 1 new country is left in the game.')
        const everything = { ...snap0(), cityList: world.cities }
        expect(E.agreeBlocked({ ...email, extra: { ...email.extra, arrival: { baseCountries: ['England', 'France', 'Italy'] } } }, { ...everything, world }))
            .toBe('There are no new countries left to add.')
        // Builds count what is left of that kind, leaving out what was removed this run
        const made = make('build')
        const cat = made.extra.category
        const build = { ...made, extra: { ...made.extra, arrival: { baseBuilt: [] } } }
        const w2 = { ...world, buildable: { [cat]: ['A', 'B'] } }
        expect(E.agreeBlocked({ ...build, target: 2 }, { ...snap0(), builtNames: { [cat]: [] }, removedDevs: [], world: w2 })).toBeNull()
        expect(E.agreeBlocked({ ...build, target: 2 }, { ...snap0(), builtNames: { [cat]: [] }, removedDevs: ['B'], world: w2 }))
            .toBe('It needs 2 more, and only 1 development of that kind is left in the game.')
        // Without the whole game's lists (an older caller) nothing is held back for this
        expect(E.agreeBlocked(email, snap0())).toBeNull()
    })

    it('to a "keep above" request already below its target would only fail on the next check (why it is held back)', () => {
        const hold = make('holdCash')
        const e = E.updateAgreed(E.agree(hold, snap0(), 'Cathal', T0), { ...snap0(), balance: hold.target - 1 }, T0 + 1000)
        expect(e.state).toBe('failed')
    })
})

describe('the inbox', () => {
    it('brings a reply in 5-10 minutes after a request ends, unread again', () => {
        const e = E.refuse(make('work'), 'Cathal', false, T0)
        expect(E.outcomeShown(e, T0)).toBe(false)
        expect(e.outcomeAt - T0).toBeGreaterThanOrEqual(E.REPLY_MIN_MS)
        expect(e.outcomeAt - T0).toBeLessThanOrEqual(E.REPLY_MAX_MS)
        const arrived = E.deliverOutcome(e, e.outcomeAt)
        expect(arrived.read).toBe(false)
        expect(E.deliverOutcome(arrived, e.outcomeAt + 1)).toBe(arrived)
    })

    it('settles a reply left unopened for a day after it arrived, good or bad, and keeps it a day more to read', () => {
        for (const e0 of [E.refuse(make('work'), 'Cathal', false, T0), { ...E.updateAgreed(E.agree(make('holdCash'), snap0(), 'Cathal', T0), snap0(), T0 + 49 * HOUR) }]) {
            const at = e0.outcomeAt
            // the game was closed when it was due: it arrives when the game opens, and the day counts from then
            const opened = at + 3 * 24 * HOUR
            const arrived = E.deliverOutcome(e0, opened)
            expect(arrived.deliveredAt).toBe(opened)
            expect(E.settleUnread(arrived, opened + 23 * HOUR)).toBe(arrived)
            const settled = E.settleUnread(arrived, opened + 24 * HOUR)
            expect(settled).toMatchObject({ repPending: false, read: true, settledAt: opened + 24 * HOUR })
            expect(settled.repChange).toBe(e0.repChange)
            expect(E.settleUnread(settled, opened + 48 * HOUR)).toBe(settled)
            expect(E.dropOld([settled], opened + 47 * HOUR)).toEqual([settled])
            expect(E.dropOld([settled], opened + 48 * HOUR)).toEqual([])
        }
        // An opened reply, one not here yet, and one with nothing to pay are never settled
        const e = E.refuse(make('work'), 'Cathal', false, T0)
        const late = e.outcomeAt + 30 * 24 * HOUR
        expect(E.settleUnread({ ...E.deliverOutcome(e, e.outcomeAt), read: true, repPending: false }, late).settledAt).toBeUndefined()
        expect(E.settleUnread(e, e.outcomeAt - 1)).toBe(e)
        const cult = E.deliverOutcome(E.refuse(make('work'), 'Cathal', true, T0), e.outcomeAt + HOUR)
        expect(E.settleUnread(cult, late)).toBe(cult)
        // From before deliveredAt: counted from when the reply was due
        const old = { ...E.deliverOutcome(e, e.outcomeAt), deliveredAt: undefined }
        expect(E.settleUnread(old, e.outcomeAt + 24 * HOUR).settledAt).toBe(e.outcomeAt + 24 * HOUR)
    })

    it('clears finished emails a day after they end, but never one whose Reputation hasn\'t been collected', () => {
        const done = { ...E.refuse(make('work'), 'Cathal', false, T0), repPending: false }
        const owed = E.refuse(make('rep'), 'Cathal', false, T0)
        const open = make('like')
        expect(E.dropOld([done, owed, open], T0 + 25 * HOUR)).toEqual([owed, open])
        const list = [done, owed, open]
        expect(E.dropOld(list, T0 + HOUR)).toBe(list)
    })

    it('sends at most three a day, the first five minutes into the day\'s play and the rest 10-15 minutes apart', () => {
        const morning = Date.UTC(2027, 2, 2, 9)
        let { meta, due } = E.stepMeta({ day: 'yesterday', sent: 3, wait: 0, senders: [] }, 1000, morning)
        expect(meta.sent).toBe(0)
        expect(due).toBe(false)
        ;({ meta, due } = E.stepMeta(meta, 5 * 60000, morning + 5 * 60000))
        expect(due).toBe(true)
        for (let i = 0; i < 3; i++) {
            meta = E.afterArrival(meta, 'public', () => 0.5)
            expect(meta.wait).toBeGreaterThanOrEqual(10 * 60000)
            expect(meta.wait).toBeLessThanOrEqual(15 * 60000)
            ;({ meta, due } = E.stepMeta(meta, 15 * 60000, morning + (i + 2) * 15 * 60000))
        }
        expect(meta.sent).toBe(E.MAX_PER_DAY)
        expect(due).toBe(false)
    })

    it('addresses the player by title and surname, first name, or Manager', () => {
        expect(E.formalAddress('Cathal Smith', 'Dr.')).toBe('Dr. Smith')
        expect(E.formalAddress('Cathal Smith', '')).toBe('Cathal')
        expect(E.formalAddress('Cathal', 'Mr.')).toBe('Cathal')
        expect(E.formalAddress('  ', 'Mr.')).toBe('Manager')
    })
})
