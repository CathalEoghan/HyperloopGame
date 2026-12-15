import { scaleToTier, BIG_NUMBER_TIERS } from './bigNumbers.js'

// Shared by every "really long number" display in the game (the rank bar's XP, the City/Development pages'
// income totals, and cash payout popups - daily bonus, offline earnings, delay compensation, event payouts,
// claimed rewards - see components/AbbreviatedNumber.jsx) so they all abbreviate the same way: "43.81 million"
// once `value` reaches `threshold`, using the same tier names as the top bar's own formatBalance (bug #177).
// Below `threshold`, the full number is shown as-is - there's nothing to abbreviate yet.
// keepZeros: always two decimals ("19.30 million") - for a counter that ticks up in place (the top bar's cash), where
// dropping the zero would make the text, and the box around it, shrink and grow as it counts.
export const formatCompact = (value, threshold = 1_000_000, { keepZeros = false } = {}) => {
    if (!Number.isFinite(value)) return '0'
    const abs = Math.abs(value)
    // (|| 0: a -0 from a sum that came to nothing shows as 0, not "-0")
    if (abs < threshold) return (Math.floor(value) || 0).toLocaleString('en-GB', { maximumFractionDigits: 0 })
    const sign = value < 0 ? '-' : ''
    const { tier, scaled } = scaleToTier(abs, 2)
    const name = BIG_NUMBER_TIERS[tier]?.[0]
    if (!name) return `${sign}${abs.toExponential(2).replace('e+', 'e')}`
    // Zeros after the point say nothing: "84 million" and "1.5 billion", not "84.00 million" and "1.50 billion"
    const digits = keepZeros ? scaled.toFixed(2) : scaled.toFixed(2).replace(/\.?0+$/, '')
    return `${sign}${digits} ${name}`
}
