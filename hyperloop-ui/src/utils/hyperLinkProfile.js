// The player's own Hyper-Link account: the Manager. It sits beside the terminal's official account (run by the terminal's
// staff, unchanged) and is official too. Its name, handle and picture are set in Settings > Hyper-Link, and it can post from
// the Hyper-Link phone every few minutes. Everything here is stored in this browser only (Settings keys, see SaveManager).
import { classifyPost } from './postModeration.js'

// The pictures to choose from: photos in assets/custom-profile-pics (credited in CREDITS.txt), shrunk to 160px squares
const customPfpModules = import.meta.glob('../assets/custom-profile-pics/*.jpg', { eager: true })
const customPfp = (n) => customPfpModules[`../assets/custom-profile-pics/${n}.jpg`]?.default

export const HL_USERNAME_KEY = 'hyperloop_hl_username'
export const HL_HANDLE_KEY = 'hyperloop_hl_handle'
export const HL_PFP_KEY = 'hyperloop_hl_pfp'
export const HL_PFP_UPLOAD_KEY = 'hyperloop_hl_pfp_upload'
export const HL_LAST_POST_KEY = 'hyperloop_hl_last_post'
export const HL_PROFILE_EVENT = 'hyperloop-hl-profile-changed'

export const USERNAME_MAX_LENGTH = 24
export const HANDLE_MAX_LENGTH = 20
export const POST_MAX_LENGTH = 200
export const POST_COOLDOWN_MS = 10 * 60 * 1000
// The manager's posts have ids starting with this, so their likes can be told apart (they pay no rewards)
export const MANAGER_POST_PREFIX = 'mgr_'
// An uploaded picture is shrunk to this many pixels square before it is stored
const UPLOAD_SIZE = 128
// A stored picture longer than this is ignored (an upload is far smaller; this guards an edited or imported value)
export const UPLOAD_MAX_CHARS = 120000

// The pictures to choose from, by id (in the order of the files). 'upload' is the player's own picture.
const PFP_NAMES = ['fields', 'flowers', 'puppies', 'kitten', 'tree', 'galaxy', 'skyline', 'horse', 'car', 'earth',
    'monkeys', 'castle', 'tulips', 'beach', 'swirl', 'forest', 'penguins', 'dolphins', 'desert', 'rainbow']
export const PFP_PRESETS = PFP_NAMES.map((id, i) => [id, customPfp(String(i + 1).padStart(3, '0'))]).filter(([, src]) => src)
const PRESET_BY_ID = Object.fromEntries(PFP_PRESETS)
// One of the pictures by its id (null for anything else). Mail uses the same collection for the player's own replies.
export const presetSrc = (id) => (typeof id === 'string' && Object.hasOwn(PRESET_BY_ID, id) ? PRESET_BY_ID[id] : null)
export const DEFAULT_PFP_ID = 'earth'

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, value) => {
    try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key) } catch { /* storage full */ }
    window.dispatchEvent(new Event(HL_PROFILE_EVENT))
}

export function cleanUsername(raw) {
    return String(raw ?? '').replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, USERNAME_MAX_LENGTH).trim()
}
// Handles are letters, numbers and underscores only, without the @ (it's shown in front)
export function cleanHandle(raw) {
    return String(raw ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').toLowerCase()
        .replace(/[^a-z0-9_]/g, '').slice(0, HANDLE_MAX_LENGTH)
}
export const isValidUpload = (value) => typeof value === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
    && value.length <= UPLOAD_MAX_CHARS

// What is shown when the player hasn't set their own: the Manager Name from Settings > Emails, or "Terminal Manager"
function managerName() { return cleanUsername(read('hyperloop_player_name')) }
// A Manager Name longer than a username can be is cut at the last whole word that fits ("Bartholomew", not "Bartholomew
// Featherstone" from "Bartholomew Featherstonehaugh"), or hard at the limit when its first word alone is too long
function fitName(raw) {
    const full = String(raw ?? '').replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim()
    if (full.length <= USERNAME_MAX_LENGTH) return full
    const head = full.slice(0, USERNAME_MAX_LENGTH + 1)
    const space = head.lastIndexOf(' ')
    return space > 0 ? head.slice(0, space).trim() : full.slice(0, USERNAME_MAX_LENGTH).trim()
}
export const defaultUsername = () => fitName(read('hyperloop_player_name')) || 'Terminal Manager'
export function defaultHandle(terminalName = '') {
    return cleanHandle(managerName()) || cleanHandle(`${terminalName}manager`) || 'terminalmanager'
}

export function getManagerProfile(terminalName = '') {
    const username = cleanUsername(read(HL_USERNAME_KEY)) || defaultUsername()
    const handle = cleanHandle(read(HL_HANDLE_KEY)) || defaultHandle(terminalName)
    const pfpId = read(HL_PFP_KEY) || DEFAULT_PFP_ID
    const upload = read(HL_PFP_UPLOAD_KEY)
    const pfp = pfpId === 'upload' && isValidUpload(upload) ? upload : (PRESET_BY_ID[pfpId] || PRESET_BY_ID[DEFAULT_PFP_ID])
    // An id that's no longer a picture (the earlier icon set, or an edited value) shows the default, and is marked as it
    const shownId = pfpId === 'upload' ? (isValidUpload(upload) ? 'upload' : DEFAULT_PFP_ID) : (PRESET_BY_ID[pfpId] ? pfpId : DEFAULT_PFP_ID)
    return { username, handle, pfpId: shownId, pfp }
}

export const setUsername = (raw) => write(HL_USERNAME_KEY, cleanUsername(raw))
export const setHandle = (raw) => write(HL_HANDLE_KEY, cleanHandle(raw))
export const setPfpPreset = (id) => write(HL_PFP_KEY, PRESET_BY_ID[id] && id !== DEFAULT_PFP_ID ? id : '')

// Shrinks an image file to a small square (cropped from the middle) and stores it as the profile picture. Resolves to
// true when it worked, false when the file couldn't be read as an image or the browser won't store it.
// Shrinks an image file to a small square (cropped from the middle). Resolves to the picture as data, or null when the file
// couldn't be read as an image. Used for the Hyper-Link picture here and the email picture (emailEngine.js).
export function shrinkPicture(file) {
    return new Promise(resolve => {
        if (!file || !/^image\//.test(file.type)) { resolve(null); return }
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
            try {
                const side = Math.min(img.naturalWidth, img.naturalHeight)
                const canvas = document.createElement('canvas')
                canvas.width = UPLOAD_SIZE; canvas.height = UPLOAD_SIZE
                const ctx = canvas.getContext('2d')
                ctx.fillStyle = '#fff'
                ctx.fillRect(0, 0, UPLOAD_SIZE, UPLOAD_SIZE)
                ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, UPLOAD_SIZE, UPLOAD_SIZE)
                const data = canvas.toDataURL('image/jpeg', 0.85)
                resolve(isValidUpload(data) ? data : null)
            } catch { resolve(null) } finally { URL.revokeObjectURL(url) }
        }
        img.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
        img.src = url
    })
}

// Shrinks an image file and stores it as the Hyper-Link profile picture. Resolves to true when it worked, false when the file
// couldn't be read as an image or the browser won't store it.
export async function uploadPfp(file) {
    const data = await shrinkPicture(file)
    if (!data) return false
    try {
        localStorage.setItem(HL_PFP_UPLOAD_KEY, data)
        if (localStorage.getItem(HL_PFP_UPLOAD_KEY) !== data) return false
    } catch { return false }
    write(HL_PFP_KEY, 'upload')
    return true
}

// Posting: how long until the next post is allowed (0 = now)
export function postCooldownLeft(now = Date.now()) {
    const last = Number(read(HL_LAST_POST_KEY))
    if (!Number.isFinite(last) || last <= 0 || last > now) return 0
    return Math.max(0, last + POST_COOLDOWN_MS - now)
}
export const cleanPostText = (raw) => String(raw ?? '').replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, POST_MAX_LENGTH)
// How a post lands, each equally likely: the Reputation it brings and how many likes it ends up with (the count climbs to
// that over the next hour, like every post's does). Posting is allowed every 10 minutes, so this rewards the player for
// being around without being a free Reputation tap.
export const POST_OUTCOMES = [
    { tier: 'flop', rep: -5, likes: [0, 10], title: 'Your post is flopping', subtitle: 'Some people are even disliking it.' },
    { tier: 'quiet', rep: 0, likes: [0, 25], title: 'Your post is getting swallowed up in the feed', subtitle: "It's barely leaving an impression." },
    { tier: 'good', rep: 5, likes: [30, 70], title: 'Your post is leaving a good impression!', subtitle: null },
    { tier: 'great', rep: 10, likes: [100, 300], title: 'People are really liking your post!', subtitle: null },
    { tier: 'viral', rep: 15, likes: [1000, 2500], title: 'Your post is going semi-viral! Awesome!', subtitle: null },
]
const between = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1))
// A new post from the Manager, with how it landed. The name, handle and picture are read live from the profile when it is
// drawn, so changing them later updates the Manager's earlier posts too (as on a real social network).
// What people make of it decides some posts before the roll (see postModeration.js): slurs and strong profanity always
// flop, and politics or migration is a gamble that either flops or goes semi-viral. `reason` says which, for the announcement.
export function makeManagerPost(text, now = Date.now(), rnd = Math.random) {
    try { localStorage.setItem(HL_LAST_POST_KEY, String(now)) } catch { /* storage full */ }
    const reason = classifyPost(text)
    const byTier = (tier) => POST_OUTCOMES.find(o => o.tier === tier)
    const outcome = reason === 'rude' ? byTier('flop')
        : reason === 'divisive' ? byTier(rnd() < 0.5 ? 'flop' : 'viral')
        : POST_OUTCOMES[Math.min(POST_OUTCOMES.length - 1, Math.floor(rnd() * POST_OUTCOMES.length))]
    const likes = between(outcome.likes[0], outcome.likes[1], rnd)
    // Roughly one reply for every 12 likes, give or take
    const replies = Math.round(likes / 12 * (0.6 + rnd() * 0.8))
    return { id: `${MANAGER_POST_PREFIX}${now}`, text: cleanPostText(text), timestamp: now, isManager: true, usedPfpId: 'manager', outcome: outcome.tier, targetLikes: likes, targetReplies: replies, repChange: outcome.rep, ...(reason ? { reason } : {}) }
}
// The second line of the announcement: why it went that way, when the crowd's reaction decided it
const REASON_LINES = {
    rude: { flop: "People weren't impressed by the language." },
    divisive: { flop: 'People are divided on this one.', viral: "People are divided, but it's getting attention." },
}
export const outcomeSubtitle = (post, outcome) => REASON_LINES[post.reason]?.[outcome.tier] ?? outcome.subtitle
export const outcomeOf = (tier) => POST_OUTCOMES.find(o => o.tier === tier) || null
export const isManagerPostId = (id) => typeof id === 'string' && id.startsWith(MANAGER_POST_PREFIX)
