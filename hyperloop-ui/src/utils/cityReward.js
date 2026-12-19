// Where the development a city brings stands before the city is connected. Usually nowhere ('new'), but a city can be
// disconnected and connected again: the development stays if it was built, or being built, when the city went
// (ProgressionManager.disconnectCity), so the Connect popup says so rather than offering it as a new unlock.
//   'built' | 'building' | 'unlocked' | 'new', or null for a city with no development
export function cityRewardStatus(city, pm) {
    const reward = city?.rewards?.[0]
    if (!reward) return null
    if (pm.purchasedDevelopments.includes(reward) || pm.purchasedUpgrades.includes(reward)) return 'built'
    if (pm.developmentsUnderConstruction.includes(reward)) return 'building'
    if (pm.unlockedDevelopments.includes(reward) || pm.unlockedUpgrades.includes(reward)) return 'unlocked'
    return 'new'
}
