// The number formatters the top bar, cards and payout popups use never show "-0" or "NaN"
import { describe, expect, it } from 'vitest'
import { formatCompact } from './formatCompact.js'
import { formatBalance } from './formatBalance.js'
import { formatPerHour } from './income.js'

describe('number formatting', () => {
    it('shows a negative zero as 0', () => {
        expect(formatCompact(-0)).toBe('0')
        expect(formatBalance(-0)).toBe('0')
        expect(formatPerHour(-0)).toBe('0')
    })
    it('shows something that is not a number as 0', () => {
        expect(formatCompact(NaN)).toBe('0')
        expect(formatBalance(NaN)).toBe('0')
        expect(formatPerHour(NaN)).toBe('0')
    })
    it('abbreviates big numbers the same way as before', () => {
        expect(formatCompact(1_234_567)).toBe('1.23 million')
        expect(formatBalance(999_995_000)).toBe('999,995,000')
        expect(formatBalance(1e9)).toBe('1.00 billion')
        expect(formatCompact(-2_500_000)).toBe('-2.5 million')
    })
})
