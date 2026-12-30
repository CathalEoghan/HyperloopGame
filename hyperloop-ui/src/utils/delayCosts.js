// What refusing a delayed loop's compensation costs in Reputation. It used to be a flat 20 at every rank, which a
// late-game terminal sitting on hundreds of Reputation could shrug off every time, so the choice stopped mattering:
// now it starts at 20 when delays begin (Rank 8) and climbs 1.5 a rank, to the nearest 5, up to 150 (Rank 95 on).
// Compensation scales with the terminal's income by itself (App.jsx, DELAY_COMPENSATION_MULTIPLIER).
export const BASE_DELAY_REP_COST = 20
export const DELAY_REP_COST_CAP = 150
const FROM_RANK = 8
const PER_RANK = 1.5

export function delayRefusalRepCost(rank) {
    const ranksIn = Math.max(0, (Number(rank) || 0) - FROM_RANK)
    return Math.min(DELAY_REP_COST_CAP, Math.round((BASE_DELAY_REP_COST + ranksIn * PER_RANK) / 5) * 5)
}
