import { useEffect, useState } from 'react'
import { playFarewellVipSound, playLeavingSound, playFarewellAcceptSound } from '../utils/sound.js'
import reputationIcon from '../assets/misc/reputation.png'
import cameraIcon from '../assets/misc/camera.png'
import countryFlags from '../data/countryFlags.js'
import { flagSrc } from '../utils/flagSrc.js'
import './VideoMessageToast.css'

// How long a banner stays up, and when its "sent" sound plays
const SHOW_MS = 3500
const SENT_SOUND_MS = 900
// Flags shown on a banner for several messages at once; the rest are counted
const MAX_FLAGS = 3

// Video Message sends every farewell and welcome by itself, and App.jsx has already paid the Reputation by the time it's
// queued here, so there's nothing to answer. It used to show the full farewell popup in the middle of the screen, which
// locked the game for its 2.5 seconds, every few minutes in a big network. This is a banner at the top instead, like an
// achievement's: it never takes a click, goes by itself, and everything queued when it appears shares one banner
// ("3 video messages sent"), so a busy board doesn't make a long line of them. onDone(n): the first n have been shown.
// onShowing(true/false): while it's up, so an achievement's banner waits for it rather than cutting it off
function VideoMessageToast({ queue, onDone, onShowing }) {
    // The messages waiting as it appears; any that arrive while it's up wait for the next banner
    const [batch] = useState(() => queue.slice())
    const first = batch[0]
    const count = batch.length
    const vip = batch.some(e => e.vip)

    useEffect(() => {
        if (!first) return
        onShowing?.(true)
        if (vip) playFarewellVipSound(); else playLeavingSound()
        const sent = setTimeout(playFarewellAcceptSound, SENT_SOUND_MS)
        const done = setTimeout(() => onDone(count), SHOW_MS)
        return () => { clearTimeout(sent); clearTimeout(done); onShowing?.(false) }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (!first) return null
    const rep = batch.reduce((sum, e) => sum + (e.repGain || 0), 0)
    const arrivals = batch.filter(e => e.kind === 'arrival').length
    const single = count === 1
    const what = arrivals === count ? 'welcome' : arrivals === 0 ? 'farewell' : 'video'
    const label = single
        ? `${first.vip ? 'VIP ' : ''}${first.kind === 'arrival' ? 'Video welcome sent' : 'Video message sent'}`
        : `${count} video messages sent${vip ? ' · VIP' : ''}`
    const names = single
        ? (first.kind === 'arrival' ? `Passengers from ${first.name}` : `Passengers for ${first.name}`)
        : batch.length <= MAX_FLAGS
            ? `${batch.slice(0, -1).map(e => e.name).join(', ')} and ${batch[batch.length - 1].name}`
            : `${batch.slice(0, 2).map(e => e.name).join(', ')} and ${count - 2} more`
    // Oral Hygiene and Hyperloop Pod Refurbishments: the same for every message, so the first one's say
    const boost = (first.boosts || []).reduce((total, [, f]) => total * f, 1)
    const flags = batch.slice(0, MAX_FLAGS).map(e => ({ code: countryFlags[e.country], country: e.country, key: `${e.kind || 'dep'}|${e.name}|${e.time}` })).filter(f => f.code)

    return (
        <div className={`video-toast${vip ? ' video-toast-vip' : ''}`} role="status" aria-live="polite" data-testid="video-message">
            <img className="video-toast-camera" src={cameraIcon} alt="" />
            <div className="video-toast-text">
                <span className="video-toast-label">{label}</span>
                <span className="video-toast-title">
                    {flags.map(f => <img key={f.key} className="video-toast-flag" src={flagSrc(f.code)} alt={f.country} />)}
                    <span>{names}</span>
                </span>
                <span className="video-toast-sub">
                    {single && first.retinue ? `Personal Styling Retinue ×${first.retinue} · ` : ''}
                    +<img className="video-toast-rep" src={reputationIcon} alt="Reputation" />{rep.toLocaleString('en-GB')} Reputation
                    {boost > 1 && <span className="video-toast-boost" title={first.boosts.map(([n, f]) => `${n} ×${f}`).join(', ')}> (×{boost})</span>}
                    {!single && what !== 'video' ? ` for ${count} ${what}s` : ''}
                </span>
            </div>
        </div>
    )
}

export default VideoMessageToast
