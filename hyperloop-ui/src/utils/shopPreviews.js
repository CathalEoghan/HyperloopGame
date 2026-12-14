// Which sounds the player has previewed in the Shop, ever, for Window Shopper (Managers/AchievementManager): one entry
// per item ('workSound:kitty', 'openingAudio:circus', ...), so playing the same one again doesn't count twice. Kept for
// good, like the achievements (SaveManager.js).
export const SHOP_PREVIEWED_KEY = 'hyperloop_shop_previewed'

function read() {
    try {
        const v = JSON.parse(localStorage.getItem(SHOP_PREVIEWED_KEY))
        return Array.isArray(v) ? v.filter(k => typeof k === 'string') : []
    } catch { return [] }
}

// Notes one preview; returns how many different sounds have been previewed
export function recordShopPreview(category, id) {
    const seen = read()
    const key = `${category}:${id}`
    if (!seen.includes(key)) {
        seen.push(key)
        try { localStorage.setItem(SHOP_PREVIEWED_KEY, JSON.stringify(seen)) } catch { /* storage full: counted for this visit */ }
    }
    return seen.length
}
