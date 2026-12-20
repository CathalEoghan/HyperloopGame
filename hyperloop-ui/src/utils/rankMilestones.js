// The rank milestones: an upgrade handed over on reaching a rank, each run (App.jsx hands them over and the XP bar names
// the next one; the Journal says which rank gives each). Early Retirement is the one exception: it is unlocked, and bought
// with 50 Reputation (Development > Upgrades).
import { PRESTIGE_MIN_RANK } from 'Managers/PrestigeManager/PrestigeManager.js'

export const RANK_MILESTONES = [
    { rank: 10, upgradeName: 'Commemorative Displays' },
    { rank: 25, upgradeName: 'Anniversary Sales' },
    { rank: PRESTIGE_MIN_RANK, upgradeName: 'Early Retirement' },
    { rank: 100, upgradeName: "Founders' Hall" },
    { rank: 200, upgradeName: 'VIP Pods' },
]
