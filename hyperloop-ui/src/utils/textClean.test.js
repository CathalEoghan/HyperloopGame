// The shared tidy-up for names and short texts the player types (Managers/textClean.js) and the cleaners built on it
import { describe, expect, it } from 'vitest'
import { tidyLine, cutText, dropInvisible } from 'Managers/textClean.js'
import { sanitizeDevelopmentName } from 'Managers/ProgressionManager/ProgressionManager.js'
import { cleanUsername, cleanPostText } from './hyperLinkProfile.js'
import { cleanSignOff, cleanJobTitle } from './emailEngine.js'

describe('tidyLine', () => {
    it('drops characters that show as nothing, so a name of only those counts as empty', () => {
        for (const blank of ['​', ' ​​ ', '﻿', '‮', '⁦⁩', '­', '‍', '️', '​\n\t']) expect(tidyLine(blank)).toBe('')
    })
    it('takes out direction overrides but keeps the text', () => {
        expect(tidyLine('Grand‮ Central')).toBe('Grand Central')
        expect(tidyLine('⁧مركز⁩ Central')).toBe('مركز Central')
    })
    it('keeps emoji, including ones built with joiners, and other scripts', () => {
        expect(tidyLine('  Café   👩‍💻  Central ')).toBe('Café 👩‍💻 Central')
        expect(tidyLine('東京 ターミナル')).toBe('東京 ターミナル')
        expect(tidyLine('🇮🇪 Dublin')).toBe('🇮🇪 Dublin')
    })
    it('turns line breaks and control characters into single spaces', () => {
        expect(tidyLine('Grand\n\nCentral\u0007!')).toBe('Grand Central !')
    })
    it('copes with anything that is not text', () => {
        expect(tidyLine(null)).toBe('')
        expect(tidyLine(undefined)).toBe('')
        expect(tidyLine(42)).toBe('42')
    })
})

describe('cutText', () => {
    it('never cuts an emoji in half', () => {
        expect(cutText('abc😀', 4)).toBe('abc')
        expect(cutText('abc😀', 5)).toBe('abc😀')
        expect(cutText('a😀b', 2)).toBe('a')
    })
    it('trims what is left', () => {
        expect(cutText('Grand Central', 6)).toBe('Grand')
    })
})

describe('the cleaners use it', () => {
    it('development names, Hyper-Link names, sign-offs and job titles', () => {
        expect(sanitizeDevelopmentName('​​')).toBe('')
        expect(sanitizeDevelopmentName('Pub‮🍺🍺🍺🍺🍺🍺🍺🍺🍺')).toBe('Pub🍺🍺🍺🍺🍺🍺🍺🍺')
        expect(cleanUsername('‮Cathal​')).toBe('Cathal')
        expect(cleanSignOff('​Cheers,​')).toBe('Cheers')
        expect(cleanJobTitle('﻿')).toBe('')
    })
    it('posts keep their line breaks, and a post of nothing visible is empty', () => {
        expect(cleanPostText('Hello​\n\nworld‮')).toBe('Hello\n\nworld')
        expect(cleanPostText('​\n​')).toBe('')
        expect(dropInvisible('a​b')).toBe('ab')
    })
})
