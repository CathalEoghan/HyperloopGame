import { useState, useEffect, useRef } from 'react'
import { formatClock } from '../utils/units.js'
import { matchesText } from '../utils/search.js'
import './Emails.css'
import emailIcon from '../assets/misc/email.png'
import bellIcon from '../assets/misc/bell.png'
import reputationIcon from '../assets/misc/reputation.png'
import clockIcon from '../assets/misc/clock.png'
import closeIcon from '../assets/misc/close.png'
import cogIcon from '../assets/misc/cog.png'
import BoostTooltip from './BoostTooltip.jsx'
import { playHoverSound, playClickSound2, startTypingSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import { withCashIcon } from '../utils/cashText.js'
import { PFP_PRESETS, shrinkPicture } from '../utils/hyperLinkProfile.js'
import { CHARACTERS, isOpen, hasNoTimeLimit, outcomeShown, progressLabel, timeLeft, formatLeft, readMeta, MAX_PER_DAY,
    getSignOff, getJobTitle, saveSignOff, saveJobTitle, getEmailPfpId, saveEmailPfp, emailPfpSrc, getEmailUpload, cleanSignOff, cleanJobTitle, getPlayerName, DEFAULT_SIGN_OFF, SIGN_OFF_MAX_LENGTH, JOB_TITLE_MAX_LENGTH } from '../utils/emailEngine.js'
import { useScrollFade } from './useScrollFade.js'

// Optional pictures: assets/emailPictures/thumbs/<picture name>.(jpg|png|webp), small copies of the full-size ones in
// assets/emailPictures. A character's picture name is `picture` in CHARACTERS (utils/emailEngine.js). Without one, a coloured initial.
const AVATARS = Object.fromEntries(Object.entries(import.meta.glob('../assets/emailPictures/thumbs/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, ''), url]))
function Avatar({ email, size = 34 }) {
    const character = CHARACTERS[email.character]
    const picture = character ? AVATARS[character.picture || character.id] : null
    const color = character?.color || '#8a7a66'
    return picture
        ? <img src={picture} alt="" className="emails-avatar" style={{ width: size, height: size }} />
        : <span className="emails-avatar emails-avatar-initial" style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}>{email.sender.name.charAt(0)}</span>
}

// The player's own avatar on their replies: their chosen picture (one of the collection, or their own)
function MeAvatar({ src, size = 40 }) {
    return <img src={src} alt="" className="emails-avatar" style={{ width: size, height: size }} />
}

const MailIcon = ({ size = 34 }) => <img src={emailIcon} alt="" width={size} height={size} style={{ display: 'block', border: 'none', borderRadius: 0 }} />

const Rep = ({ n }) => <span className="emails-rep"><img src={reputationIcon} alt="" />{n}</span>

// Dates the way a mail client shows them: the time for today, the day and month otherwise
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const shortTime = (ts, now) => { const d = new Date(ts), n = new Date(now); return d.toDateString() === n.toDateString() ? formatClock(d) : `${d.getDate()} ${MONTHS[d.getMonth()]}` }
const fullTime = (ts) => { const d = new Date(ts); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}, ${formatClock(d)}` }
// The first words of the body without "Dear ...,", for the grey preview in the list
// (the fan writes "Dearest ...")
const snippet = (body) => body.replace(/^Dear(est)? [^\n]*\n+/, '').replace(/\s+/g, ' ').trim().slice(0, 80)
// A sender's built-in reply is stored as `Name writes: "..."`; in a thread it is just the message
const plainOutcome = (text) => text.replace(/^[^:\n]{1,40} writes: "([\s\S]*)"$/, '$1')

// Under the list: how many of today's emails have come and when the next may
function TodayFooter({ now }) {
    const meta = readMeta()
    const today = new Date(now).toDateString()
    const sent = meta.day === today ? meta.sent : 0
    const waitMin = Math.max(1, Math.ceil((meta.wait || 0) / 60000))
    return (
        <div className="emails-today">
            <b>Today: {Math.min(sent, MAX_PER_DAY)} of {MAX_PER_DAY} emails</b>
            <span>{sent >= MAX_PER_DAY ? 'That is everyone for today. More arrive tomorrow.' : meta.day !== today ? 'The first one arrives a few minutes into play.' : meta.idle ? 'Nobody has anything to ask right now. More may arrive later, or tomorrow.' : `Next one in about ${waitMin} min of play.`}</span>
        </div>
    )
}

const STATE_TEXT = { new: 'Waiting for you', agreed: 'In progress', fulfilled: 'Done', failed: 'Missed', refused: 'Declined', ignored: 'No reply' }
const sign = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`

// Types a reply out letter by letter the first time it is shown
// `italicFrom`: where the job title under the player's name starts (Settings > Emails), shown in italics so it stands out
function Typed({ text, animate, onDone, italicFrom = null }) {
    const [n, setN] = useState(animate ? 0 : text.length)
    const doneRef = useRef(onDone)
    useEffect(() => { doneRef.current = onDone }, [onDone])
    useEffect(() => {
        if (!animate) return
        const start = Date.now()
        const stopSound = startTypingSound()
        const id = setInterval(() => {
            const shown = Math.min(text.length, Math.floor((Date.now() - start) / 14))
            setN(shown)
            if (shown >= text.length) { clearInterval(id); stopSound(); doneRef.current?.() }
        }, 30)
        return () => { clearInterval(id); stopSound(true) }
    }, [animate, text])
    const shown = text.slice(0, n)
    // Amounts are written with £ (formatCash) and drawn with the cash icon, as everywhere else (bug #211)
    const body = italicFrom !== null && n > italicFrom ? <>{withCashIcon(shown.slice(0, italicFrom))}<em>{withCashIcon(shown.slice(italicFrom))}</em></> : withCashIcon(shown)
    return <>{body}{n < text.length && <span className="emails-caret">|</span>}</>
}

// One message in a thread, like a mail client: avatar, who it is from and to, when, then the text
function Message({ avatar, name, role, to, date, children, reply = false }) {
    return (
        <div className={`emails-msg${reply ? ' emails-msg-reply' : ''}`}>
            <div className="emails-msg-head">
                {avatar}
                <span className="emails-msg-who">
                    <span className="emails-msg-name"><b>{name}</b>{role && <span className="emails-msg-role">&lt;{role}&gt;</span>}</span>
                    <span className="emails-msg-to">to {to}</span>
                </span>
                <span className="emails-msg-date">{date}</span>
            </div>
            <div className="emails-msg-body">{children}</div>
        </div>
    )
}

// The cog in the header: the player's picture and how replies are signed (the same settings as Settings > Emails), with a
// preview of a reply's ending
function SignaturePanel({ onDone }) {
    const [jobTitle, setJobTitle] = useState(() => getJobTitle())
    const [signOff, setSignOff] = useState(() => getSignOff())
    const [pfpId, setPfpId] = useState(() => getEmailPfpId())
    // A picture uploaded here is only kept when Save is pressed, like everything else in the panel
    const [upload, setUpload] = useState(() => getEmailUpload())
    const [uploadError, setUploadError] = useState(false)
    const fileRef = useRef(null)
    const onFile = async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const data = await shrinkPicture(file)
        setUploadError(!data)
        if (data) { setUpload(data); setPfpId('upload') }
    }
    const name = getPlayerName() || 'Manager'
    const shownTitle = cleanJobTitle(jobTitle)
    const save = () => { playClickSound2(); saveJobTitle(jobTitle); saveSignOff(signOff); saveEmailPfp(pfpId, pfpId === 'upload' ? upload : undefined); onDone() }
    const enter = (e) => { if (e.key === 'Enter') save() }
    return (
        <div className="emails-signature" role="form" aria-label="Your email profile">
            <div className="emails-subject-row">
                <h2 className="emails-subject">Your email profile</h2>
            </div>
            <p className="emails-signature-desc">Your picture and how your replies end. The picture shows on all your replies; the sign-off and job title apply to replies you send from now on.</p>
            <span className="emails-signature-label">Profile Picture</span>
            <div className="emails-pfp-picker">
                {PFP_PRESETS.map(([id, src]) => (
                    <button key={id} className={`emails-pfp-option${pfpId === id ? ' emails-pfp-option-on' : ''}`} aria-label={`Picture: ${id}`} aria-pressed={pfpId === id}
                        onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setPfpId(id) }}>
                        <img src={src} alt="" draggable={false} />
                    </button>
                ))}
                <button className={`emails-pfp-option emails-pfp-upload${pfpId === 'upload' ? ' emails-pfp-option-on' : ''}`} aria-label="Upload your own picture"
                    aria-pressed={pfpId === 'upload'} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); fileRef.current?.click() }}>
                    {pfpId === 'upload' && upload ? <img src={upload} alt="" draggable={false} /> : <span>Upload</span>}
                </button>
                <input type="file" accept="image/*" ref={fileRef} style={{ display: 'none' }} onChange={onFile} />
            </div>
            {uploadError && <span className="emails-signature-hint emails-signature-error">That picture couldn't be used. Try a JPG or PNG image.</span>}
            <label className="emails-signature-label" htmlFor="emails-sign-off">Sign-Off</label>
            <input data-typing-sound id="emails-sign-off" className="emails-signature-input" type="text" value={signOff} maxLength={SIGN_OFF_MAX_LENGTH} placeholder={DEFAULT_SIGN_OFF}
                onChange={e => setSignOff(e.target.value)} onKeyDown={enter} />
            <span className="emails-signature-hint">"Best regards", "Thanks" or anything you like. The comma is added for you.</span>
            <label className="emails-signature-label" htmlFor="emails-job-title">Job Title</label>
            <input data-typing-sound id="emails-job-title" className="emails-signature-input" type="text" value={jobTitle} maxLength={JOB_TITLE_MAX_LENGTH} placeholder="None"
                onChange={e => setJobTitle(e.target.value)} onKeyDown={enter} />
            <span className="emails-signature-hint">An optional line under your name, in italics. Leave empty for none.</span>
            <div className="emails-signature-preview" aria-label="Preview">
                <span className="emails-signature-label">Preview</span>
                <div className="emails-signature-preview-row">
                <MeAvatar src={emailPfpSrc(pfpId, upload)} size={36} />
                <div className="emails-text">…{'\n\n'}{cleanSignOff(signOff) || DEFAULT_SIGN_OFF},{'\n'}{name}{shownTitle && <>{'\n'}<em>{shownTitle}</em></>}</div>
                </div>
            </div>
            <span className="emails-signature-hint">Your name and how emails address you are in Settings, under Emails.</span>
            <div className="emails-actions">
                <button className="emails-btn-agree" onClick={save} onMouseEnter={() => playHoverSound()}>Save</button>
                <button className="emails-btn-cancel" onClick={() => { playClickSound2(); onDone() }} onMouseEnter={() => playHoverSound()}>Cancel</button>
            </div>
        </div>
    )
}

// What the request card says about time while a request waits: most have hours to be done in, a "keep above" request is kept for
// that long, and paying up front happens the moment the player agrees
const HOLD_TYPES = ['holdRep', 'holdCash']
const afterAgreeing = (e, noTimeLimit = false) => (e.type === 'payUpfront' ? <>paid the moment you agree</> : HOLD_TYPES.includes(e.type) ? <>then keep it for <b>{e.hours} hours</b></>
    : hasNoTimeLimit(e, noTimeLimit) ? <>then <b>no time limit</b> to do it</> : <>then <b>{e.hours} hours</b> to do it</>)

export default function EmailsModal({ emails, onRespond, onRead, onClose, toneChecker = false, noTimeLimit = false, muted = false, onToggleMute, agreeBlocked = () => null }) {
    const [listFade] = useScrollFade()
    const [signing, setSigning] = useState(false)
    useEscapeToClose(() => { playClickSound2(); if (signing) setSigning(false); else onClose() })
    const sorted = [...emails].sort((a, b) => b.createdAt - a.createdAt)
    // Inbox: anything still open or not yet read. Resolved: the rest, like an archive.
    const inInbox = (e) => isOpen(e) || !e.read
    // Nothing leaves the Inbox while the window is open: an email that was in it (or arrived in it) during this visit stays
    // there once it has been read and finished with, faded a little, and moves to Resolved the next time the inbox opens.
    // Before, reading a finished email's reply made it vanish from under the cursor as soon as another one was clicked.
    const [keptInInbox, setKeptInInbox] = useState(() => new Set(emails.filter(inInbox).map(e => e.id)))
    // (one arriving, or a reply coming in, while the window is open joins it straight away - updated during render, so it never
    // shows for a frame in the wrong list)
    const joining = emails.filter(e => inInbox(e) && !keptInInbox.has(e.id))
    if (joining.length) setKeptInInbox(new Set([...keptInInbox, ...joining.map(e => e.id)]))
    const inInboxNow = (e) => inInbox(e) || keptInInbox.has(e.id)
    const [tab, setTab] = useState('inbox')
    const [query, setQuery] = useState('')
    const q = query.trim().toLowerCase()
    const [selectedId, setSelectedId] = useState(() => (sorted.find(e => !e.read) || sorted[0])?.id || null)
    const [typingId, setTypingId] = useState(null)
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
    const selected = emails.find(e => e.id === selectedId) || null
    // The email being read stays in the list it was opened from, even once reading it has moved it out of the Inbox
    // A search looks through every email, in both tabs, by subject or sender
    const matches = (e) => matchesText(e.subject, q) || matchesText(e.sender.name, q)
    const shown = q
        ? sorted.filter(matches)
        : sorted.filter(e => (tab === 'inbox') === inInboxNow(e) || (e.id === selectedId && !(tab === 'resolved' && isOpen(e))))
    const [threadFade, threadRef] = useScrollFade({ noBottom: el => !!el.querySelector('.emails-decision') })
    const [muteTip, setMuteTip] = useState(null)
    const [cogTip, setCogTip] = useState(null)
    useEffect(() => { const el = threadRef.current; if (el) el.scrollTop = el.scrollHeight }, [selected?.state, selected?.reply, typingId, threadRef])
    // Opening an email starts at its top; the thread only drops to the bottom when a reply or result is added to it
    useEffect(() => { const el = threadRef.current; if (el) el.scrollTop = 0 }, [selectedId, threadRef])
    useEffect(() => { if (selected && !selected.read) onRead(selected.id) }, [selected, onRead])
    const unreadCount = sorted.filter(e => !e.read).length
    const openCount = sorted.filter(inInboxNow).length

    const requestCard = selected?.ask ? (
        <div className="emails-request">
            <span className="emails-request-label">The request</span>
            <span className="emails-request-text">{withCashIcon(selected.ask.charAt(0).toUpperCase() + selected.ask.slice(1))}</span>
            {selected.state === 'new'
                ? <span className="emails-request-time"><img src={clockIcon} alt="" />Answer within <b>{formatLeft(timeLeft(selected, now))}</b> · {afterAgreeing(selected, noTimeLimit)}</span>
                : hasNoTimeLimit(selected, noTimeLimit) && selected.state === 'agreed' ? <span className="emails-request-time"><img src={clockIcon} alt="" />No time limit (Intimidating Aura)</span>
                : selected.deadline ? <span className="emails-request-time"><img src={clockIcon} alt="" />Done by {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(selected.deadline).getDay()]} {formatClock(new Date(selected.deadline))}</span> : null}
        </div>
    ) : null

    // The reply only starts typing when the answer went through (agreeing to pay upfront without the money does nothing)
    const respond = (e, agree) => { playClickSound2(); if (onRespond(e.id, agree) !== false) setTypingId(e.id) }
    // Moving to another email finishes a reply still being typed (it shows in full when it's opened again, rather than typing
    // itself out a second time)
    const pickTab = (t) => { playClickSound2(); setTab(t); const first = sorted.find(e => (t === 'inbox') === inInboxNow(e)); if (first) { if (first.id !== selectedId) setTypingId(null); setSelectedId(first.id) } }
    const senderFirst = selected ? selected.sender.name.split(' ')[0] : ''
    // A waiting request that can no longer be done (see emailEngine.agreeBlocked): Agree is faded and the reason shown
    const blockedReason = selected?.state === 'new' ? agreeBlocked(selected) : null
    const replyAt = selected ? (selected.state === 'refused' ? selected.resolvedAt : selected.agreedAt || selected.createdAt) : 0

    return (
        <div className="hyperlink-overlay emails-overlay" onClick={() => { playClickSound2(); onClose() }}>
            <div className={`emails-window${signing ? ' emails-window-signing' : ''}`} onClick={ev => ev.stopPropagation()} role="dialog" aria-label="Emails">
                <div className="emails-head">
                    <span className="emails-title"><MailIcon size={22} /> Mail</span>
                    <span className="emails-head-actions">
                    {onToggleMute && (
                        <button
                            className={`emails-close emails-mute${muted ? ' emails-mute-off' : ' emails-mute-on'}`}
                            onMouseEnter={e => { playHoverSound(); setMuteTip(e.currentTarget) }}
                            onMouseLeave={() => setMuteTip(null)}
                            onClick={() => { playClickSound2(); onToggleMute() }}
                            aria-label={muted ? 'Unmute notifications' : 'Mute notifications'}
                            aria-pressed={muted}
                        ><img src={bellIcon} alt="" draggable={false} /></button>
                    )}
                    <button
                        className={`emails-close emails-mute emails-mute-on emails-cog${signing ? ' emails-cog-open' : ''}`}
                        onMouseEnter={e => { playHoverSound(); setCogTip(e.currentTarget) }}
                        onMouseLeave={() => setCogTip(null)}
                        onClick={() => { playClickSound2(); setTypingId(null); setSigning(v => !v) }}
                        aria-label="Your email profile"
                        aria-pressed={signing}
                    ><img src={cogIcon} alt="" draggable={false} /></button>
                    <button className="emails-close emails-mute emails-mute-on" onClick={() => { playClickSound2(); onClose() }} onMouseEnter={() => playHoverSound()} aria-label="Close"><img src={closeIcon} alt="" draggable={false} /></button>
                    </span>
                </div>
                {cogTip && <BoostTooltip anchor={cogTip} lines={['Your email profile: your picture, and the sign-off and job title at the end of your replies.']} text />}
                {muteTip && <BoostTooltip anchor={muteTip} lines={[muted ? 'New emails are muted. Click to turn the sound and bubble back on.' : 'New emails make a sound and show a bubble. Click to mute them.']} text />}
                <div className="emails-body">
                    <div className="emails-list">
                      <div className="emails-search">
                        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><line x1="12.7" y1="12.7" x2="17.5" y2="17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                        <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by subject or sender" aria-label="Search emails" spellCheck={false}
                            onKeyDown={e => { if (e.key === 'Escape' && query) { e.preventDefault(); e.stopPropagation(); setQuery('') } }} />
                        {query && <button className="emails-search-clear" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setQuery('') }} aria-label="Clear search"><span className="emails-search-clear-x" style={{ WebkitMaskImage: `url(${closeIcon})`, maskImage: `url(${closeIcon})` }} /></button>}
                      </div>
                      <div className="emails-tabs" role="tablist">
                        <button role="tab" aria-selected={tab === 'inbox'} className={`emails-tab${tab === 'inbox' ? ' emails-tab-on' : ''}`} onClick={() => pickTab('inbox')} onMouseEnter={() => playHoverSound()}>Inbox{unreadCount > 0 && <span className="emails-tab-count">{unreadCount}</span>}</button>
                        <button role="tab" aria-selected={tab === 'resolved'} className={`emails-tab${tab === 'resolved' ? ' emails-tab-on' : ''}`} onClick={() => pickTab('resolved')} onMouseEnter={() => playHoverSound()}>Resolved{sorted.length - openCount > 0 && <span className="emails-tab-num">{sorted.length - openCount}</span>}</button>
                      </div>
                      <div className="emails-list-rows" ref={listFade}>
                        {q && shown.length > 0 && <div className="emails-results">{shown.length} {shown.length === 1 ? 'result' : 'results'}</div>}
                        {shown.length === 0 && <div className="emails-empty">{q ? `No emails match “${query.trim()}”.` : sorted.length === 0 ? 'No emails yet. People write when they need something from the Manager.' : tab === 'inbox' ? 'You are all caught up.' : 'Nothing resolved yet.'}</div>}
                        {shown.map(e => (
                            <button key={e.id} className={`emails-row${e.id === selectedId ? ' emails-row-active' : ''}${!e.read ? ' emails-row-unread' : ''}${tab === 'inbox' && !q && !inInbox(e) ? ' emails-row-done' : ''}`}
                                onClick={() => { playClickSound2(); if (e.id !== selectedId) setTypingId(null); setSelectedId(e.id); setSigning(false) }} onMouseEnter={() => playHoverSound()}>
                                <Avatar email={e} size={36} />
                                <span className="emails-row-main">
                                    <span className="emails-row-top"><span className="emails-row-from">{e.sender.name}</span><span className="emails-row-time">{shortTime(e.createdAt, now)}</span></span>
                                    <span className="emails-row-subject">{e.subject}</span>
                                    <span className="emails-row-preview"><span className={`emails-tag emails-tag-${e.state}${e.state === 'agreed' && !hasNoTimeLimit(e, noTimeLimit) && timeLeft(e, now) < 3600000 ? ' emails-tag-urgent' : ''}`}>{e.state === 'agreed' ? (hasNoTimeLimit(e, noTimeLimit) ? STATE_TEXT.agreed : `${formatLeft(timeLeft(e, now))} left`) : STATE_TEXT[e.state]}</span>{withCashIcon(snippet(e.body))}</span>
                                </span>
                                {!e.read && <i className="emails-dot" />}
                            </button>
                        ))}
                      </div>
                      <TodayFooter now={now} />
                    </div>
                    <div className="emails-thread" ref={threadFade}>
                        {signing && <SignaturePanel onDone={() => setSigning(false)} />}
                        {!signing && !selected && <div className="emails-empty">Select an email to read it.</div>}
                        {!signing && selected && (
                            <>
                                <div className="emails-subject-row">
                                    <h2 className="emails-subject">{selected.subject}</h2>
                                    <span className="emails-label">{inInboxNow(selected) ? 'Inbox' : 'Resolved'}</span>
                                    <span className={`emails-label emails-label-${selected.state}`}>{STATE_TEXT[selected.state]}</span>
                                </div>
                                <Message avatar={<Avatar email={selected} size={40} />} name={selected.sender.name} role={selected.sender.role} to="me" date={fullTime(selected.createdAt)}>
                                    <div className="emails-text">{withCashIcon(selected.body)}</div>
                                    {selected.state !== 'new' && requestCard}
                                </Message>
                                {selected.reply && (
                                    <Message reply avatar={<MeAvatar src={emailPfpSrc()} />} name="Me" to={senderFirst} date={fullTime(replyAt)}>
                                        <div className="emails-text"><Typed key={selected.id} text={selected.reply} animate={typingId === selected.id} onDone={() => setTypingId(null)}
                                            italicFrom={selected.replyTitle && selected.reply.endsWith(`\n${selected.replyTitle}`) ? selected.reply.length - selected.replyTitle.length : null} /></div>
                                    </Message>
                                )}
                                {selected.state === 'agreed' && (
                                    <div className="emails-progress">
                                        <div className="emails-progress-row"><span>{withCashIcon(progressLabel(selected))}</span><span>{hasNoTimeLimit(selected, noTimeLimit) ? 'No time limit' : `${formatLeft(timeLeft(selected, now))} left`}</span></div>
                                        <div className="emails-bar"><div style={{ width: `${Math.min(100, ((selected.progress || 0) / selected.target) * 100)}%` }} /></div>
                                        <div className="emails-note">{hasNoTimeLimit(selected, noTimeLimit) ? <>Done: +{selected.reward} Reputation, whenever it happens.</> : <>Done in time: +{selected.reward} Reputation. Missed: −{selected.penalty}.</>}</div>
                                    </div>
                                )}
                                {selected.outcome && typingId !== selected.id && outcomeShown(selected, now) && (
                                    <Message avatar={<Avatar email={selected} size={40} />} name={selected.sender.name} role={selected.sender.role} to="me" date={fullTime(selected.outcomeAt || selected.resolvedAt || selected.createdAt)}>
                                        <div className="emails-text">{plainOutcome(selected.outcome)}</div>
                                        {Number.isFinite(selected.repChange) && selected.repChange !== 0 && <span className={`emails-chip ${selected.repChange > 0 ? 'emails-chip-up' : 'emails-chip-down'}`}><Rep n={sign(selected.repChange)} /> Reputation{selected.settledAt ? ' · settled unopened' : ''}</span>}
                                    </Message>
                                )}
                                {selected.state === 'new' && typingId !== selected.id && (
                                    <div className="emails-decision">
                                        {requestCard}
                                        {blockedReason && <div className="emails-blocked" role="note">{withCashIcon(blockedReason)} You can't agree to it now.</div>}
                                        {/* Each answer with what it means right under it: the stakes used to be a row of chips above both
                                            buttons, labelled Agree and Refuse again, with a separate note under them about not answering */}
                                        <div className="emails-choices">
                                            <div className="emails-choice">
                                                <button className="emails-btn-agree" aria-disabled={!!blockedReason} onClick={() => respond(selected, true)} onMouseEnter={() => playHoverSound()}>Agree</button>
                                                <span className="emails-choice-stakes">
                                                    <span className="emails-up"><Rep n={`+${selected.agreeBonus}`} /> now</span>
                                                    <span className="emails-up"><Rep n={`+${selected.reward}`} /> {selected.type === 'payUpfront' ? 'once paid' : 'if done'}</span>
                                                    {selected.type !== 'payUpfront' && <span className="emails-down"><Rep n={`−${selected.penalty}`} /> if missed</span>}
                                                </span>
                                            </div>
                                            <div className="emails-choice">
                                                <button className="emails-btn-refuse" onClick={() => respond(selected, false)} onMouseEnter={() => playHoverSound()}>Refuse</button>
                                                <span className="emails-choice-stakes">
                                                    {toneChecker ? <span>No penalty</span> : <span className="emails-down"><Rep n={`−${selected.refusePenalty}`} /></span>}
                                                    <span>(also if not answered in time)</span>
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
