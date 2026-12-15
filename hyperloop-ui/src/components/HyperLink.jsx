import ArrowIcon from './ArrowIcon.jsx'
import { useState, useEffect, useRef, Fragment } from 'react'
import { scrollBehavior } from '../utils/reduceMotion.js'
import { formatClock } from '../utils/units.js'
import './HyperLink.css'
import phoneIcon from '../assets/misc/phone.png'
import { playHoverSound, playClickSound2 } from '../utils/sound.js'
import wifiIcon from '../assets/misc/wifi.png'
import batteryIcon from '../assets/misc/battery.png'
import signalIcon from '../assets/misc/signal.png'
import bellIcon from '../assets/misc/bell.png'
import closeIcon from '../assets/misc/close.png'
import profileIcon from '../assets/misc/yourProfile.png'
import plusIcon from '../assets/misc/plus.png'
import heartIcon from '../assets/misc/heart.png'
import commentIcon from '../assets/misc/comment.png'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { withCashIcon } from '../utils/cashText.js'
import { defaultPfp, MALE_PFPS, FEMALE_PFPS, officialPfp } from '../assets/hyperLinkAssets.js'
import { useHoverTip } from '../components/useHoverTip.jsx'
import { makeHandle, seededRandom } from '../utils/hyperLinkHandles.js'
import { getManagerProfile, HL_PROFILE_EVENT, POST_MAX_LENGTH, postCooldownLeft, cleanPostText, PFP_PRESETS, USERNAME_MAX_LENGTH, HANDLE_MAX_LENGTH,
    HL_USERNAME_KEY, HL_HANDLE_KEY, cleanUsername, cleanHandle, defaultUsername, defaultHandle, setUsername, setHandle, setPfpPreset, uploadPfp } from '../utils/hyperLinkProfile.js'
import { useScrollFade } from './useScrollFade.js'
export { MALE_PFPS, FEMALE_PFPS, defaultPfp, officialPfp } from '../assets/hyperLinkAssets.js'

// A post stores only its picture's id ("male_12", "official", "default"); the image comes from the
// bundled pools when it is drawn, so an imported save can never point at an outside address.
function pfpFor(post, manager) {
    if (post.isManager) return manager.pfp
    if (post.isOfficial) return officialPfp
    const match = /^(male|female)_(\d+)$/.exec(post.usedPfpId || '')
    if (!match) return null
    return (match[1] === 'male' ? MALE_PFPS : FEMALE_PFPS)[Number(match[2])] || null
}

function hashNum(str, mod, offset = 0) {
    let h = 0
    for (let i = 0; i < str.length; i++) h = Math.imul(31, h) + str.charCodeAt(i) | 0
    return (Math.abs(h) % mod) + offset
}

function getGrowthFactor(ageMs) {
    const ageMinutes = ageMs / 60000
    // Never below 5%: the curve itself is only 2.5% at 30 seconds, which made the counts drop (bug #135)
    return Math.max(0.05, Math.min(1 - Math.exp(-ageMinutes / 20), 1))
}
// The Manager's own posts start from nothing and climb faster, so the player can watch the likes come in: about two thirds
// of them in the first 6 minutes, nearly all within 20. The feed redraws every second while one is this fresh.
const MANAGER_GROWTH_MINUTES = 6
const MANAGER_FRESH_MS = 30 * 60000
function getManagerGrowth(ageMs) {
    return Math.max(0, Math.min(1 - Math.exp(-ageMs / 60000 / MANAGER_GROWTH_MINUTES), 1))
}

function formatTimestamp(ts) {
    const diff = Date.now() - ts
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m`
    if (hours < 24) return `${hours}h`
    return `${days}d`
}

function formatPostText(text) {
    return text.split(/(#\S+)/g).map((part, i) =>
        part.startsWith('#')
            ? <span key={i} style={{ color: 'var(--hl-accent, #f5a623)', fontWeight: 600 }}>{part}</span>
            // A passenger writing "£20" gets the cash icon, like every other amount in the game (bug #211)
            : <Fragment key={i}>{withCashIcon(part)}</Fragment>
    )
}

// The Manager's profile, edited from the profile button in the header (the same settings as Settings > Hyper-Link). A picture is
// used as soon as it is picked; the name and handle are kept when Done is pressed, and the card at the top previews them.
function ProfilePanel({ manager, terminalName, onDone }) {
    const profileFade = useScrollFade()
    const stored = (key) => { try { return localStorage.getItem(key) || '' } catch { return '' } }
    const [nameInput, setNameInput] = useState(() => stored(HL_USERNAME_KEY))
    const [handleInput, setHandleInput] = useState(() => stored(HL_HANDLE_KEY))
    const [uploadError, setUploadError] = useState(false)
    const fileRef = useRef(null)
    const save = () => { playClickSound2(); setUsername(nameInput); setHandle(handleInput); onDone() }
    const onFile = async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) setUploadError(!(await uploadPfp(file)))
    }
    const enter = (e) => { if (e.key === 'Enter') save() }
    return (
        <div className="hyperlink-compose hyperlink-profile" ref={profileFade} role="dialog" aria-label="Your profile">
            <div className="hyperlink-compose-head">
                <img src={manager.pfp} alt="" className="hyperlink-pfp hyperlink-pfp-official" />
                <div>
                    <div className="hyperlink-display-name">{cleanUsername(nameInput) || defaultUsername()} <span className="hyperlink-official-badge">OFFICIAL</span></div>
                    <div className="hyperlink-handle">@{cleanHandle(handleInput) || defaultHandle(terminalName)}</div>
                </div>
            </div>
            <div className="hyperlink-profile-label">Profile picture</div>
            <div className="hyperlink-profile-pfps">
                {PFP_PRESETS.map(([id, src]) => (
                    <button key={id} className={`hyperlink-profile-pfp${manager.pfpId === id ? ' hyperlink-profile-pfp-on' : ''}`} aria-label={`Picture: ${id}`} aria-pressed={manager.pfpId === id}
                        onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setUploadError(false); setPfpPreset(id) }}>
                        <img src={src} alt="" draggable={false} />
                    </button>
                ))}
                <button className={`hyperlink-profile-pfp hyperlink-profile-upload${manager.pfpId === 'upload' ? ' hyperlink-profile-pfp-on' : ''}`} aria-label="Upload your own picture"
                    onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); fileRef.current?.click() }}>
                    {manager.pfpId === 'upload' ? <img src={manager.pfp} alt="" draggable={false} className="hyperlink-profile-photo" /> : <span>Upload</span>}
                </button>
                <input type="file" accept="image/*" ref={fileRef} style={{ display: 'none' }} onChange={onFile} />
            </div>
            {uploadError && <div className="hyperlink-compose-wait">That picture couldn't be used. Try a JPG or PNG image.</div>}
            <label className="hyperlink-profile-label" htmlFor="hl-profile-name">Username</label>
            <input data-typing-sound id="hl-profile-name" className="hyperlink-profile-input" type="text" value={nameInput} maxLength={USERNAME_MAX_LENGTH}
                placeholder={defaultUsername()} onChange={e => setNameInput(e.target.value)} onKeyDown={enter} />
            <label className="hyperlink-profile-label" htmlFor="hl-profile-handle">User handle</label>
            <div className="hyperlink-profile-handle">
                <span>@</span>
                <input data-typing-sound id="hl-profile-handle" className="hyperlink-profile-input" type="text" value={handleInput} maxLength={HANDLE_MAX_LENGTH}
                    placeholder={defaultHandle(terminalName)} onChange={e => setHandleInput(cleanHandle(e.target.value))} onKeyDown={enter} />
            </div>
            <div className="hyperlink-compose-foot">
                <span>Leave a box empty to use the default. Also in Settings.</span>
                <div className="hyperlink-compose-actions">
                    <button className="hyperlink-compose-post" onMouseEnter={() => playHoverSound()} onClick={save}>Done</button>
                </div>
            </div>
        </div>
    )
}

// The feed's scrollbar shows while it is being scrolled, then fades (see .hyperlink-feed-scrolling)
const scrollTimers = new WeakMap()
function showScrollbar(el) {
    el.classList.add('hyperlink-feed-scrolling')
    clearTimeout(scrollTimers.get(el))
    scrollTimers.set(el, setTimeout(() => el.classList.remove('hyperlink-feed-scrolling'), 900))
}

// Posts from before handles were made from names carry "@hyper-linkuser12345678": they get a name-based one instead,
// the same every time for the same post
function passengerHandle(post) {
    if (typeof post.handle === 'string' && !/^@hyper-linkuser\d+$/.test(post.handle)) return post.handle
    const [first = '', ...rest] = String(post.displayName || '').split(' ')
    return makeHandle(first, rest.join(' '), seededRandom(post.id || ''))
}

// "4m 12s" until the Manager can post again
const formatWait = (ms) => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s` }

function HyperLinkModal({ feed, onClose, terminalName, onLikeReward, muted = false, onToggleMute, initialUnread = 0, repPerLike = 0, needsLoop = false, onPost }) {
    const tip = useHoverTip()   // the game's own tooltips, in place of the browser's plain ones
    // The player's own account (Settings > Hyper-Link), read live so a change there shows on every one of its posts
    const [manager, setManager] = useState(() => getManagerProfile(terminalName))
    useEffect(() => {
        const update = () => setManager(getManagerProfile(terminalName))
        window.addEventListener(HL_PROFILE_EVENT, update)
        return () => window.removeEventListener(HL_PROFILE_EVENT, update)
    }, [terminalName])
    // Writing a post: the box is open, what's typed, and how long until another post is allowed (ticks while open)
    const [composing, setComposing] = useState(false)
    const [editingProfile, setEditingProfile] = useState(false)
    const [draft, setDraft] = useState('')
    const [waitMs, setWaitMs] = useState(() => postCooldownLeft())
    useEffect(() => {
        if (!composing) return
        const id = setInterval(() => setWaitMs(postCooldownLeft()), 1000)
        return () => clearInterval(id)
    }, [composing])
    const cleanDraft = cleanPostText(draft)
    const canPost = !!onPost && cleanDraft.length > 0 && waitMs === 0
    const submitPost = () => {
        if (!canPost) return
        playClickSound2()
        onPost(cleanDraft)
        setDraft('')
        setComposing(false)
        feedRef.current?.scrollTo({ top: 0, behavior: scrollBehavior() })
    }
    useEscapeToClose(() => { playClickSound2(); if (composing) setComposing(false); else if (editingProfile) setEditingProfile(false); else onClose() })
    const now = new Date()
    const timeStr = formatClock(now)
    const [likedPosts, setLikedPosts] = useState(() => {
        try { return new Set(JSON.parse(localStorage.getItem('hyperloop_hyperlink_liked') || '[]')) }
        catch { return new Set() }
    })
    const [likeAnimating, setLikeAnimating] = useState(null)
    const [, setTick] = useState(0)
    const lastTapRef = useRef({})
    const feedRef = useRef(null)
    const feedFade = useScrollFade({ ref: feedRef })
    // Posts the phone's badge already counted as unread (the newest `initialUnread` in the feed, since posts are
    // only ever appended) start out "new" too, so opening Hyper-Link after being away still shows them with the
    // tint/pill below - otherwise every post that arrived while the phone was closed got marked seen the instant
    // the feed mounted, and the "new post" indicator only ever fired for the rare post landing while the modal
    // happened to already be open (reported as "finicky, I rarely see it").
    // Anything else already there when the phone opened counts as seen. One that arrives while it is open is
    // "new" until the reader has been at the top of the feed for a moment (its tint then fades away); if they are
    // scrolled down reading older posts, a pill tells them how many are waiting instead of moving the page.
    const [seenIds, setSeenIds] = useState(() => {
        const unseenCount = Math.max(0, Math.min(initialUnread, feed.length))
        return new Set(feed.slice(0, feed.length - unseenCount).map(p => p.id))
    })
    const [atTop, setAtTop] = useState(true)
    const newCount = feed.reduce((n, p) => n + (seenIds.has(p.id) ? 0 : 1), 0)

    // Times and counts refresh every 30 seconds, or every second while one of the Manager's posts is still gathering likes
    useEffect(() => {
        let n = 0
        const interval = setInterval(() => {
            n++
            const fresh = feed.some(p => p.isManager && Date.now() - p.timestamp < MANAGER_FRESH_MS)
            if (fresh || n % 30 === 0) setTick(t => t + 1)
        }, 1000)
        return () => clearInterval(interval)
    }, [feed])

    useEffect(() => {
        if (!atTop || newCount === 0) return
        const timer = setTimeout(() => setSeenIds(new Set(feed.map(p => p.id))), 2200)
        return () => clearTimeout(timer)
    }, [atTop, newCount, feed])

    const showNewPosts = () => {
        playClickSound2()
        feedRef.current?.scrollTo({ top: 0, behavior: scrollBehavior() })
    }

    // A like is permanent: it can't be taken back, so a later reward for likes can't be farmed by
    // liking and unliking the same post.
    const likePost = (postId, e) => {
        if (e) e.stopPropagation()
        if (likedPosts.has(postId)) return
        const newLiked = new Set(likedPosts)
        newLiked.add(postId)
        setLikeAnimating(postId)
        setTimeout(() => setLikeAnimating(null), 800)
        setLikedPosts(newLiked)
        localStorage.setItem('hyperloop_hyperlink_liked', JSON.stringify([...newLiked]))
        if (onLikeReward) onLikeReward(postId)
    }

    const handlePostTap = (postId) => {
        const now = Date.now()
        const lastTap = lastTapRef.current[postId] || 0
        if (now - lastTap < 350) {
            likePost(postId)
        }
        lastTapRef.current[postId] = now
    }

    return (
        <div className="hyperlink-overlay" onClick={onClose}>
            <div className="hyperlink-phone-shell" onClick={e => e.stopPropagation()}>
                <div className="hyperlink-modal">
                    <div className="hyperlink-notch">
                        <div className="hyperlink-notch-pill" />
                    </div>
                    <div className="hyperlink-status-bar">
                        <span style={{ fontWeight: 700 }}>{timeStr}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <img src={signalIcon} alt="signal" style={{ width: '14px', height: '14px', border: 'none', borderRadius: 0 }} />
                            <img src={wifiIcon} alt="wifi" style={{ width: '14px', height: '14px', border: 'none', borderRadius: 0 }} />
                            <img src={batteryIcon} alt="battery" style={{ width: '20px', height: '14px', border: 'none', borderRadius: 0 }} />
                        </div>
                    </div>
                    <div className="hyperlink-header">
                        <div className="hyperlink-brand">
                            <div className="hyperlink-logo-tile"><img src={phoneIcon} alt="" draggable={false} /></div>
                            <div>
                                <div className="hyperlink-logo">Hyper<span>-</span>Link</div>
                            </div>
                        </div>
                        <div className="hyperlink-header-actions">
                            {onToggleMute && (
                                <button
                                    className={`hyperlink-close hyperlink-mute${muted ? ' hyperlink-mute-off' : ' hyperlink-mute-on'}`}
                                    onMouseEnter={e => { playHoverSound(); tip.enter(e, 'mute') }}
                                    onMouseLeave={tip.leave}
                                    onClick={() => { playClickSound2(); onToggleMute() }}
                                    aria-label={muted ? 'Unmute notifications' : 'Mute notifications'}
                                    aria-pressed={muted}
                                ><img src={bellIcon} alt="" draggable={false} />{tip.show('mute', muted ? 'Notifications are muted. Click to turn them on' : 'Notifications are on. Click to mute them')}</button>
                            )}
                            {onPost && (
                                <button
                                    className="hyperlink-close hyperlink-profile-btn"
                                    onMouseEnter={e => { playHoverSound(); tip.enter(e, 'profile') }}
                                    onMouseLeave={tip.leave}
                                    onClick={() => { playClickSound2(); setComposing(false); setEditingProfile(v => !v) }}
                                    aria-label="Your profile"
                                    aria-pressed={editingProfile}
                                ><img src={profileIcon} alt="" draggable={false} />{tip.show('profile', 'Your profile')}</button>
                            )}
                            <button className="hyperlink-close" onMouseEnter={e => { playHoverSound(); tip.enter(e, 'close') }} onMouseLeave={tip.leave} onClick={() => { playClickSound2(); onClose() }} aria-label="Close">{tip.show('close', 'Close')}<img className="hyperlink-close-icon" src={closeIcon} alt="" draggable={false} /></button>
                        </div>
                    </div>
                    <div className="hyperlink-disclaimer">All scenarios and characters are completely fictional</div>
                    {editingProfile && <ProfilePanel manager={manager} terminalName={terminalName} onDone={() => setEditingProfile(false)} />}
                    {composing && (
                        <div className="hyperlink-compose" role="dialog" aria-label="New post">
                            <div className="hyperlink-compose-head">
                                <img src={manager.pfp} alt="" className="hyperlink-pfp hyperlink-pfp-official" />
                                <div>
                                    <div className="hyperlink-display-name">{manager.username} <span className="hyperlink-official-badge">OFFICIAL</span></div>
                                    <div className="hyperlink-handle">@{manager.handle}</div>
                                </div>
                            </div>
                            <textarea data-typing-sound
                                className="hyperlink-compose-text"
                                value={draft}
                                maxLength={POST_MAX_LENGTH}
                                placeholder="What's happening at the terminal?"
                                autoFocus
                                onChange={e => setDraft(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submitPost() }}
                            />
                            <div className="hyperlink-compose-foot">
                                <span className={`hyperlink-compose-count${draft.length >= POST_MAX_LENGTH ? ' hyperlink-compose-count-full' : ''}`}>{draft.length}/{POST_MAX_LENGTH}</span>
                                {waitMs > 0 && <span className="hyperlink-compose-wait">You can post again in {formatWait(waitMs)}</span>}
                                <div className="hyperlink-compose-actions">
                                    <button className="hyperlink-compose-cancel" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setComposing(false) }}>Cancel</button>
                                    <button className="hyperlink-compose-post" disabled={!canPost} aria-disabled={!canPost} onMouseEnter={() => { if (canPost) playHoverSound() }} onClick={submitPost}>Post</button>
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="hyperlink-feed-wrap">
                    {/* New post: a round button floating over the bottom of the feed, as on most social apps (hidden while writing a post
                        or editing the profile, when it only sat on top of the first post) */}
                    {onPost && !composing && !editingProfile && (
                        <button
                            className="hyperlink-fab"
                            onMouseEnter={e => { playHoverSound(); tip.enter(e, 'compose') }}
                            onMouseLeave={tip.leave}
                            onClick={() => { playClickSound2(); tip.leave(); setWaitMs(postCooldownLeft()); setEditingProfile(false); setComposing(true); feedRef.current?.scrollTo({ top: 0, behavior: scrollBehavior() }) }}
                            aria-label="New post"
                        ><img src={plusIcon} alt="" draggable={false} />{tip.show('compose', 'New post')}</button>
                    )}
                    {!atTop && newCount > 0 && (
                        <button className="hyperlink-new-pill" onClick={showNewPosts} onMouseEnter={() => playHoverSound()}>
                            <ArrowIcon dir="up" style={{ marginRight: '4px' }} />{newCount} new {newCount === 1 ? 'post' : 'posts'}
                        </button>
                    )}
                    <div className="hyperlink-feed" ref={feedFade} onScroll={e => { setAtTop(e.currentTarget.scrollTop < 48); showScrollbar(e.currentTarget) }}>
                        {needsLoop && (
                            <div className="hyperlink-tip"><strong>Tip:</strong> Schedule at least one loop for departure on the Terminal Board. Passengers only start posting once something is leaving.</div>
                        )}
                        {feed.length === 0 ? (
                            <div className="hyperlink-empty">{needsLoop ? 'Nothing to post about yet.' : 'No posts yet. Check back soon!'}</div>
                        ) : (
                            [...feed].reverse().map(post => {
                                const ageMs = Date.now() - post.timestamp
                                const growth = post.isManager ? getManagerGrowth(ageMs) : getGrowthFactor(ageMs)
                                // The Manager's own posts end up with the likes their outcome gave them (see makeManagerPost)
                                const maxLikes = post.isManager && Number.isFinite(post.targetLikes) ? post.targetLikes : hashNum(post.id, 847, 3)
                                const maxReplies = post.isManager && Number.isFinite(post.targetReplies) ? post.targetReplies : hashNum(post.id + 'r', 47)
                                const isLiked = likedPosts.has(post.id)
                                const pfp = pfpFor(post, manager)
                                const displayLikes = Math.floor(maxLikes * growth) + (isLiked ? 1 : 0)
                                const displayReplies = Math.floor(maxReplies * growth)
                                return (
                                    <div
                                        key={post.id}
                                        className={`hyperlink-post${post.isOfficial || post.isManager ? ' hyperlink-post-official' : ''}${seenIds.has(post.id) ? '' : ' hyperlink-post-new'}`}
                                        onClick={() => handlePostTap(post.id)}
                                        style={{ position: 'relative', cursor: 'var(--cursor-pointer, pointer)' }}
                                    >
                                        {likeAnimating === post.id && (
                                            <div className="hyperlink-like-animation"><img src={heartIcon} alt="" className="hyperlink-like-animation-icon" /></div>
                                        )}
                                        {/* Cult of Celebrity pays Reputation for every like, paid silently in App.jsx's onLikeReward -
                                            shown here, next to the same heart animation, so it isn't the only like reward with no feedback at all. */}
                                        {likeAnimating === post.id && repPerLike > 0 && !post.isManager && (
                                            <div className="hyperlink-like-rep-animation">+{repPerLike} Reputation</div>
                                        )}
                                        <img
                                            src={pfp || defaultPfp}
                                            alt="pfp"
                                            className={`${pfp ? 'hyperlink-pfp' : 'hyperlink-pfp-default'}${post.isOfficial || post.isManager ? ' hyperlink-pfp-official' : ''}`}
                                            onError={e => { e.target.src = defaultPfp }}
                                        />
                                        <div className="hyperlink-post-body">
                                            <div className="hyperlink-post-header">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <span className="hyperlink-display-name">
                                                        {post.isManager ? manager.username : post.isOfficial && terminalName ? terminalName : post.displayName}
                                                    </span>
                                                    {(post.isOfficial || post.isManager) && <span className="hyperlink-official-badge">OFFICIAL</span>}
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <span className="hyperlink-handle">
                                                        {post.isManager
                                                            ? `@${manager.handle}`
                                                            : post.isOfficial && terminalName
                                                            ? `@${terminalName.toLowerCase().replace(/[^a-z0-9]/g, '')}official`
                                                            : passengerHandle(post)}
                                                    </span>
                                                    <span className="hyperlink-timestamp">{formatTimestamp(post.timestamp)}</span>
                                                </div>
                                            </div>
                                            <div className={`hyperlink-post-text${post.isManager ? ' hyperlink-post-text-lines' : ''}`}>{post.isItalic ? <em>{formatPostText(post.text)}</em> : formatPostText(post.text)}</div>
                                            <div className="hyperlink-engagement">
                                                <span
                                                    className={`hyperlink-likes${isLiked ? ' hyperlink-likes-active' : ''}`}
                                                    onClick={(e) => likePost(post.id, e)}
                                                    style={{ cursor: isLiked ? 'var(--cursor-default, default)' : 'var(--cursor-pointer, pointer)' }}
                                                >
                                                    <span className="hyperlink-likes-icon" style={{ '--heart-icon': `url(${heartIcon})` }} aria-hidden="true" /> {displayLikes}
                                                </span>
                                                <span className="hyperlink-replies"><img src={commentIcon} alt="" className="hyperlink-replies-icon" /> {displayReplies}</span>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                    </div>
                    <div className="hyperlink-home-bar">
                        <div className="hyperlink-home-bar-pill" />
                    </div>
                </div>
            </div>
        </div>
    )
}

export function HyperLinkButton({ unread, onClick, showBubble }) {
    const tip = useHoverTip()
    return (
        <div style={{ position: 'fixed', bottom: 110, left: 12, zIndex: 150 }}>
            {showBubble && (
                <div className="hyperlink-notification-bubble">New notification!</div>
            )}
            <button
                className={`hyperlink-phone-btn${unread > 0 ? ' hyperlink-phone-btn-pulse' : ''}`}
                onClick={() => { playClickSound2(); onClick() }}
                onMouseEnter={(e) => { playHoverSound(); tip.enter(e, 'btn') }}
                onMouseLeave={tip.leave}
                aria-label="Hyper-Link"
            >
                {tip.show('btn', unread > 0 ? `Hyper-Link · ${unread} new` : 'Hyper-Link')}
                <img src={phoneIcon} alt="Hyper-Link" />
                {unread > 0 && <span className="hyperlink-badge">{unread > 9 ? '9+' : unread}</span>}
            </button>
        </div>
    )
}

export default HyperLinkModal