import '../components/PopupKit.css'
import { reduceMotion, setReduceMotion, applyReduceMotion } from '../utils/reduceMotion.js'
import { colourBlind, setColourBlind } from '../utils/colourBlind.js'
import { textSize, setTextSize } from '../utils/textSize.js'
import { POPUP_KEYS, popupSwitchOn, setPopupsOn } from '../utils/popupSettings.js'
import { globeSpinOn, setGlobeSpinOn, GLOBE_SPIN_KEY, GLOBE_LIVE_SPIN_KEY, GLOBE_SPIN_EVENT } from '../utils/globeSpin.js'
import { cameraFlashesSetting, setCameraFlashes } from '../utils/cameraFlashes.js'
import { globeEventRingsOn, setGlobeEventRings } from '../utils/globeEventRings.js'
import MaskIcon from '../components/MaskIcon.jsx'
import caretIcon from '../assets/misc/caret.png'
import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { getDistanceUnit, setDistanceUnit, getTimeFormat, setTimeFormat, formatClock } from '../utils/units.js'
import { normaliseSearch, rowSearchText, searchMatches } from '../utils/settingsSearch.js'
import { fullscreenSupported, isFullscreen, isBrowserFullscreen, setFullscreen, onFullscreenChange } from '../utils/display.js'
import { playHoverSound, playClickSound2, playSaveConfirmSound, SOUND_CATEGORIES, SOUND_GROUPS, getCategoryVolume, setCategoryVolume, isCategoryMuted, setCategoryMuted, setSoundEnabled as saveSoundEnabled, backgroundSoundOn, setBackgroundSound, BACKGROUND_SOUND_KEY } from '../utils/sound.js'
import CreditsModal from '../components/CreditsModal.jsx'
import ImportSaveModal from '../components/ImportSaveModal.jsx'
import BirthdayPicker from '../components/BirthdayPicker.jsx'
import { tidyLine } from 'Managers/textClean.js'
import { summariseSave, summariseCurrentGame } from '../utils/saveSummary.js'
import GuideModal from '../components/GuideModal.jsx'
import legalIcon from '../assets/misc/legal.png'
import { GLOBE_QUALITY_KEY, GLOBE_CLOUDS_KEY, getGlobeClouds, GLOBE_LIVE_CLOUDS_KEY, getGlobeLiveClouds, savedGlobeQuality, autoGlobeQuality, autoGlobeQualityReason } from '../utils/globeQuality.js'
import { VERSION_LOG } from '../utils/versionLog.js'
import { notificationsEnabled, enableNotifications, disableNotifications } from '../utils/attentionAlerts.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import profileIcon from '../assets/misc/yourProfile.png'
import rocketIcon from '../assets/misc/rocket.png'
import soundIcon from '../assets/misc/sound.png'
import rulerIcon from '../assets/misc/ruler.png'
import imageIcon from '../assets/misc/image.png'
import saveSectionIcon from '../assets/misc/save.png'
import infoIcon from '../assets/misc/guide.png'
import checkIcon from '../assets/misc/check.png'
import { PrestigeManager } from 'Managers/PrestigeManager/PrestigeManager.js'
import { PRESTIGE_VALUES } from 'Managers/PrestigeManager/prestigeUpgrades.js'
import { AUTO_WORK_SETTING_KEY, autoWorkEnabled } from 'Managers/PrestigeManager/autoWork.js'
import { PERK_TOGGLE_KEYS, perkSwitchedOn } from 'Managers/PrestigeManager/perkToggles.js'
import { AUTO_CLAIM_RANKUPS_KEY, autoClaimRankUpsEnabled } from '../utils/autoClaimRankUps.js'
import { VIDEO_MESSAGE_POPUPS_KEY, videoMessagePopupsEnabled } from '../utils/videoMessagePopups.js'
import { announcementMode, setAnnouncementMode, announcerVoice, setAnnouncerVoice, previewAnnouncement, stopPreview } from '../utils/announcer.js'
import { VOICES } from '../utils/announcerScript.js'
import { PLAYER_TITLE_KEY, PLAYER_TITLES, DEFAULT_SIGN_OFF, SIGN_OFF_MAX_LENGTH, getSignOff, JOB_TITLE_MAX_LENGTH, getJobTitle, saveSignOff, saveJobTitle, EMAIL_SETTINGS_EVENT, getEmailPfpId, saveEmailPfp, getEmailUpload, emailPfpSrc } from '../utils/emailEngine.js'
import { getManagerProfile, defaultUsername, defaultHandle, setUsername, setHandle, setPfpPreset, uploadPfp, shrinkPicture, cleanHandle, PFP_PRESETS, USERNAME_MAX_LENGTH, HANDLE_MAX_LENGTH, HL_USERNAME_KEY, HL_HANDLE_KEY, HL_PROFILE_EVENT, HL_PFP_KEY, HL_PFP_UPLOAD_KEY } from '../utils/hyperLinkProfile.js'
import phoneIcon from '../assets/misc/phone.png'
import emailIcon from '../assets/misc/email.png'
import accessibilityIcon from '../assets/misc/eye.png'
import './SettingsPage.css'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { useScrollFade } from '../components/useScrollFade.js'

// Shown next to "Saved" wherever a Settings save button flips to its confirmed state, in place of a plain tick
const savedCheckEl = <img src={checkIcon} alt="" style={{ width: '12px', height: '12px', verticalAlign: 'middle', marginRight: '4px', border: 'none' }} />

// Small icon shown to the left of each settings section's subheading (Terminal, Audio, Alerts, ...)
const SectionIcon = ({ src }) => <img src={src} alt="" className="settings-section-icon" />

// An On/Off setting: a sliding switch, with the state written beside it, instead of a pair of On and Off buttons (where it
// took a moment to see which of the two was lit)
// `disabled`: a setting that can't do anything right now (it needs another one on), greyed out with a note under its title
const Toggle = ({ on, onChange, label, disabled = false }) => (
    <button
        type="button"
        role="switch"
        aria-checked={!!on}
        aria-label={label}
        disabled={disabled}
        className={`settings-switch${on ? ' settings-switch-on' : ''}${disabled ? ' settings-switch-disabled' : ''}`}
        onMouseEnter={() => { if (!disabled) playHoverSound() }}
        onClick={() => { if (disabled) return; playClickSound2(); onChange(!on) }}
    >
        <span className="settings-switch-state" aria-hidden="true">{on ? 'On' : 'Off'}</span>
        <span className="settings-switch-track" aria-hidden="true"><span className="settings-switch-knob" /></span>
    </button>
)

// A text setting that keeps itself: saved on Enter or on clicking away (no Save button to forget), with a brief "Saved" after it
const AutoSaveField = ({ value, onChange, onCommit, saved, prefix, ...inputProps }) => (
    <div className="settings-name-input-row">
        {prefix}
        <input data-typing-sound
            className="settings-name-input"
            type="text"
            value={value}
            onChange={onChange}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
            onBlur={onCommit}
            {...inputProps}
        />
        <span className={`settings-saved-note${saved ? ' settings-saved-note-show' : ''}`} aria-live="polite">{saved ? <>{savedCheckEl}Saved</> : null}</span>
    </div>
)

// Beside a setting's name once it's been changed from how it started: puts just that one back
const ResetLink = ({ show, onReset, what }) => show ? (
    <button type="button" className="settings-reset-link" aria-label={`Reset ${what} to its default`}
        onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onReset() }}>Reset</button>
) : null

// What a setting would be with no choice saved (some depend on the device, the connection or the computer's own settings,
// so they're read rather than written down): the saved choice is set aside for a moment and the setting read without it
function defaultWithout(key, read) {
    let saved
    try { saved = localStorage.getItem(key); localStorage.removeItem(key) } catch { return read() }
    try { return read() } finally { try { if (saved !== null) localStorage.setItem(key, saved) } catch { /* storage full */ } }
}

// Where the page was scrolled to, so coming back to Settings (from testing a setting on Home, say) finds the same spot.
// For this visit to the game only.
let lastSettingsScroll = 0

// The sections, in page order, for the row of links under the search box
const SETTINGS_SECTIONS = [
    ['profile', 'Profile'], ['gameplay', 'Gameplay'], ['sound', 'Sound'], ['graphics', 'Graphics'], ['accessibility', 'Accessibility'],
    ['units', 'Units'], ['emails', 'Emails'], ['hyperlink', 'Hyper-Link'], ['save', 'Save Data'], ['info', 'Info'],
]

const OptionBtn = ({ active, onClick, children, className = '' }) => {
    const [hovered, setHovered] = useState(false)
    const bg = active
        ? (hovered ? 'color-mix(in srgb, var(--ui-accent, #f5a623) 85%, black)' : 'var(--ui-accent, #f5a623)')
        : (hovered ? 'var(--ui-accent, #f5a623)' : '')
    const color = active || hovered ? 'var(--ui-accent-fill-text, #fff)' : ''
    const border = active || hovered ? 'var(--ui-accent, #f5a623)' : ''
    return (
        <button
            className={`settings-option-btn ${active ? 'settings-option-active' : ''} ${className}`.trim()}
            onMouseEnter={() => { playHoverSound(); setHovered(true) }}
            onMouseLeave={() => setHovered(false)}
            style={{ background: bg || undefined, color: color || undefined, borderColor: border || undefined }}
            onClick={() => { playClickSound2(); onClick(); }}
        >
            {children}
        </button>
    )
}

function LegalModal({ onClose }) {
    const [bodyFade] = useScrollFade()
    useEscapeToClose(() => { playClickSound2(); onClose() })
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="credits-modal" onClick={e => e.stopPropagation()}>
                <p className="credits-heading"><img src={legalIcon} alt="" className="legal-heading-logo" />LEGAL & PRIVACY</p>
                <div className="credits-body" ref={bodyFade}>
                    <p className="credits-section">PRIVACY</p>
                    <p className="credits-line">All save data is stored locally on your device using localStorage.</p>
                    <p className="credits-line">There is no account, and your save and game data are never sent to any server.</p>
                    <p className="credits-line">Pictures you upload for Mail or Hyper-Link are shrunk and kept on your device only.</p>
                    <p className="credits-line">The game is hosted on Vercel, city and development photos load from Cloudinary, and with Live Clouds on, the cloud map loads from Matt Eason's live cloud maps site. Like any website, each one sees your IP address when it sends a file, and nothing else about you or your game.</p>
                    <p className="credits-line">No analytics, tracking or third-party cookies are used.</p>
                    <p className="credits-line">Deleting your save removes all locally stored game data.</p>
                    <p className="credits-section">CONTENT</p>
                    <p className="credits-line">City and development images are sourced from Pexels and Wikimedia Commons under their respective licences.</p>
                    <p className="credits-line">Profile pictures, Shop theme photos and Prestige artwork are sourced from Pexels and Pixabay.</p>
                    <p className="credits-line">Sound effects are sourced from Freesound and Pixabay under their respective licences.</p>
                    <p className="credits-line">Icons are sourced from Flaticon under their free licence.</p>
                    <p className="credits-line">Globe textures courtesy of NASA Visible Earth. Live clouds come from Matt Eason's live cloud maps (CC0), which contain modified EUMETSAT data.</p>
                    <p className="credits-line">Country flags come from the flag-icons project (MIT licence).</p>
                    <p className="credits-line">Everything that needs individual attribution (Wikimedia Commons photos, some Freesound effects, Flaticon icons) is credited by name in Credits, along with much that doesn't.</p>
                    <p className="credits-section">DISCLAIMER</p>
                    <p className="credits-line">Hyperloop Empire is a fictional idle game provided for entertainment purposes only. All city names, facts and figures are used in a fictional context.</p>
                    <p className="credits-line">The game is provided as-is with no warranties expressed or implied.</p>
                    <p className="credits-line legal-updated">Last updated December 2026</p>
                </div>
                <div className="pk-actions">
                    <button
                        className="pk-btn-secondary"
                        onMouseEnter={() => playHoverSound()}
                        onClick={() => { playClickSound2(); onClose() }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    )
}

// Every keyboard shortcut in the game, in one place (they're otherwise only found by trying them)
function ShortcutsModal({ onClose, prestigeOnBar }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    const groups = [
        ['Anywhere', [
            [prestigeOnBar ? '1 – 6' : '1 – 5', `Open a tab: Home, Cities, Development, Progress${prestigeOnBar ? ', Prestige' : ''}, Settings`],
            ['Esc', 'Close a popup or card, leave a search box, or go back to Home'],
            ['Enter', 'Collect the Daily Bonus or offline earnings'],
        ]],
        ['Settings', [
            ['/', 'Search the settings'],
        ]],
        ['Press conference', [
            ['1 – 4', 'Answer (T or F for true or false)'],
            ['S', 'Skip the question'],
            ['Z', 'Zoom in on the picture'],
            ['Enter', 'Next question'],
        ]],
    ]
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="credits-modal shortcuts-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="Keyboard shortcuts">
                <p className="credits-heading">KEYBOARD SHORTCUTS</p>
                <div className="credits-body">
                    {groups.map(([title, rows]) => (
                        <div key={title}>
                            <p className="credits-section">{title.toUpperCase()}</p>
                            {rows.map(([keys, what]) => (
                                <div key={keys + what} className="shortcut-row">
                                    <span className="shortcut-keys">{keys.split(/(\s–\s|\s)/).map((k, i) => /^\s/.test(k) ? <span key={i} className="shortcut-sep">{k}</span> : <kbd key={i}>{k}</kbd>)}</span>
                                    <span className="shortcut-what">{what}</span>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
                <div className="pk-actions">
                    <button className="pk-btn-secondary" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onClose() }}>Close</button>
                </div>
            </div>
        </div>
    )
}

// Back to how they started: the sound, graphics, accessibility and units choices (not the game, names, pictures or perks)
const RESET_SETTING_KEYS = ['soundEnabled', 'soundVolumes', 'soundMuted', 'hyperloop_announcements', 'hyperloop_announcer_voice', 'hyperloop_notifications',
    'globeQuality', 'globeNightMode', 'globeClouds', 'globeLiveClouds', 'globeEventRings', 'hyperloop_event_tint', 'splitFlap',
    'reduceMotion', 'cameraFlashes', 'colourBlind', 'textSize', 'distanceUnit', 'timeFormat',
    BACKGROUND_SOUND_KEY, ...Object.values(POPUP_KEYS), GLOBE_SPIN_KEY, GLOBE_LIVE_SPIN_KEY]

function SettingsPage({ prestigeOnBar = false, terminalName, connectedCities = [], onTerminalNameChange, lastSaved, onDeleteSave, onExportSave, onImportSave, onManualSave, onReputationBonus, onSurprise, topOffset = 113 }) {
    const [logOpen, setLogOpen] = useState(false)
    const [globeQuality, setGlobeQuality] = useState(savedGlobeQuality() || 'auto')
    const [globeClouds, setGlobeClouds] = useState(getGlobeClouds())
    const [globeLiveClouds, setGlobeLiveClouds] = useState(getGlobeLiveClouds())
    const [settingsQuery, setSettingsQuery] = useState('')
    const pageRef = useRef(null)
    // The section links under the search box: which section is at the top of the page now, lit as you scroll
    const [activeSection, setActiveSection] = useState(SETTINGS_SECTIONS[0][0])
    const jumpRef = useRef(null)
    const onPageScroll = () => {
        const page = pageRef.current
        if (!page) return
        lastSettingsScroll = page.scrollTop
        const line = page.getBoundingClientRect().top + (jumpRef.current?.offsetHeight || 0) + 24
        let current = SETTINGS_SECTIONS[0][0]
        for (const [key] of SETTINGS_SECTIONS) {
            const el = page.querySelector(`#settings-${key}`)
            if (el && el.getBoundingClientRect().top <= line) current = key
        }
        // At the very bottom, the last sections can't reach the top: light the last one
        if (page.scrollTop + page.clientHeight >= page.scrollHeight - 4) current = SETTINGS_SECTIONS[SETTINGS_SECTIONS.length - 1][0]
        setActiveSection(current)
    }
    // Back where it was last time (before the first paint, so it doesn't flash at the top first)
    useLayoutEffect(() => {
        const page = pageRef.current
        if (page && lastSettingsScroll > 0) { page.scrollTop = lastSettingsScroll; onPageScroll() }
    }, [])
    // "/" jumps to the search box, as on many sites' settings - not while typing, or with a popup open
    const searchRef = useRef(null)
    useEffect(() => {
        const onKey = (e) => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
            const el = document.activeElement
            if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return
            const shown = n => n.getClientRects().length > 0 && getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden'
            if ([...document.querySelectorAll('[class*="overlay"], [role="dialog"]')].some(shown)) return
            e.preventDefault()
            searchRef.current?.focus()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])
    const jumpTo = (key) => {
        const page = pageRef.current
        const el = page?.querySelector(`#settings-${key}`)
        if (!page || !el) return
        const top = el.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - (jumpRef.current?.offsetHeight || 0) - 12
        page.scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' })
    }
    const searchEmptyRef = useRef(null)
    const [globeNightMode, setGlobeNightMode] = useState(localStorage.getItem('globeNightMode') !== 'false')
    const [soundEnabled, setSoundEnabled] = useState(localStorage.getItem('soundEnabled') !== 'false')
    const [soundVolOpen, setSoundVolOpen] = useState(false)
    const [soundVolumes, setSoundVolumes] = useState(() => Object.fromEntries(SOUND_CATEGORIES.map(c => [c.key, getCategoryVolume(c.key)])))
    const [soundMutes, setSoundMutes] = useState(() => Object.fromEntries(SOUND_CATEGORIES.map(c => [c.key, isCategoryMuted(c.key)])))
    const [eventTint, setEventTint] = useState(localStorage.getItem('hyperloop_event_tint') !== 'false')
    const [distanceUnit, setDistanceUnitState] = useState(getDistanceUnit())
    const [timeFormat, setTimeFormatState] = useState(getTimeFormat())
    const [fullscreen, setFullscreenState] = useState(isFullscreen())
    // The browser's own full screen (Chrome's F11): shown as On, but only F11 can leave it (utils/display.js)
    const [browserFullscreen, setBrowserFullscreen] = useState(isBrowserFullscreen())
    useEffect(() => onFullscreenChange(on => { setFullscreenState(on); setBrowserFullscreen(isBrowserFullscreen()) }), [])
    const [splitFlap, setSplitFlap] = useState(localStorage.getItem('splitFlap') !== 'false')
    const [notify, setNotify] = useState(() => notificationsEnabled())
    const [notifyMessage, setNotifyMessage] = useState('')
    const [nameInput, setNameInput] = useState(terminalName)
    // useState above only reads terminalName once, on mount - if it ever changes while this page stays mounted
    // (the Settings tab currently unmounts/remounts it on every visit, so a change elsewhere is picked up next
    // time it's opened either way, but that's incidental, not something this component should rely on), the
    // input would keep showing the old name instead of following the prop like the rest of the game does.
    useEffect(() => { setNameInput(terminalName) }, [terminalName])
    const [nameSaved, setNameSaved] = useState(false)
    // The name emails use to address and sign for the player
    const [playerNameInput, setPlayerNameInput] = useState(() => localStorage.getItem('hyperloop_player_name') || '')
    const [playerNameSaved, setPlayerNameSaved] = useState(false)
    const [playerTitle, setPlayerTitle] = useState(() => { try { const t = localStorage.getItem(PLAYER_TITLE_KEY); return PLAYER_TITLES.includes(t) ? t : '' } catch { return '' } })
    const handlePlayerTitle = (title) => {
        setPlayerTitle(title)
        try { if (title) localStorage.setItem(PLAYER_TITLE_KEY, title); else localStorage.removeItem(PLAYER_TITLE_KEY) } catch { /* storage full */ }
    }
    // How the player's replies are signed off. The box shows the words only: the comma after them is added for you.
    const [signOffInput, setSignOffInput] = useState(() => getSignOff())
    const [signOffSaved, setSignOffSaved] = useState(false)
    const handleSignOffSave = () => {
        setSignOffInput(saveSignOff(signOffInput))
        setSignOffSaved(true)
        setTimeout(() => setSignOffSaved(false), 2000)
    }
    // The picture beside the player's replies (one of the Hyper-Link collection, or 'upload' for their own). Used at once.
    const [emailPfpId, setEmailPfpId] = useState(() => getEmailPfpId())
    const [emailPickerOpen, setEmailPickerOpen] = useState(false)
    const handleEmailPfp = (id) => { setEmailUploadError(false); const kept = saveEmailPfp(id); setEmailPfpId(kept); if (!hlPicOwn) copyEmailPicToHl(kept) }
    // The player's own picture for emails, shrunk to a small square (kept apart from their Hyper-Link one)
    const [emailUploadError, setEmailUploadError] = useState(false)
    const emailFileRef = useRef(null)
    const handleEmailUpload = async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const data = await shrinkPicture(file)
        if (!data) { setEmailUploadError(true); return }
        const kept = saveEmailPfp('upload', data)
        setEmailUploadError(kept !== 'upload')
        setEmailPfpId(kept)
        if (!hlPicOwn) copyEmailPicToHl(kept)
    }
    // A line under the player's name in their replies (empty: none)
    const [jobTitleInput, setJobTitleInput] = useState(() => getJobTitle())
    const [jobTitleSaved, setJobTitleSaved] = useState(false)
    const handleJobTitleSave = () => {
        setJobTitleInput(saveJobTitle(jobTitleInput))
        setJobTitleSaved(true)
        setTimeout(() => setJobTitleSaved(false), 2000)
    }
    // The Manager's Hyper-Link account. The boxes show only what the player typed; empty means the default (shown as the
    // placeholder), so it keeps following the Manager Name until they choose their own.
    const [hlProfile, setHlProfile] = useState(() => getManagerProfile(terminalName))
    const [hlUsernameInput, setHlUsernameInput] = useState(() => { try { return localStorage.getItem(HL_USERNAME_KEY) || '' } catch { return '' } })
    const [hlHandleInput, setHlHandleInput] = useState(() => { try { return localStorage.getItem(HL_HANDLE_KEY) || '' } catch { return '' } })
    const [hlSaved, setHlSaved] = useState('')
    const [hlUploadError, setHlUploadError] = useState(false)
    const hlFileRef = useRef(null)
    const refreshHl = () => setHlProfile(getManagerProfile(terminalName))
    const storedHl = (key) => { try { return localStorage.getItem(key) || '' } catch { return '' } }
    const flashHlSaved = (which) => { setHlSaved(which); setTimeout(() => setHlSaved(s => (s === which ? '' : s)), 2000) }
    const handleHlUsernameSave = () => { setUsername(hlUsernameInput); setHlUsernameInput(localStorage.getItem(HL_USERNAME_KEY) || ''); refreshHl(); flashHlSaved('username') }
    const handleHlHandleSave = () => { setHandle(hlHandleInput); setHlHandleInput(localStorage.getItem(HL_HANDLE_KEY) || ''); refreshHl(); flashHlSaved('handle') }
    // The same settings can be changed from the cogs in Mail and Hyper-Link, which can be opened over this page: follow them
    useEffect(() => {
        const onEmail = () => { setSignOffInput(getSignOff()); setJobTitleInput(getJobTitle()); setEmailPfpId(getEmailPfpId()) }
        const onHl = () => {
            setHlProfile(getManagerProfile(terminalName))
            try { setHlUsernameInput(localStorage.getItem(HL_USERNAME_KEY) || ''); setHlHandleInput(localStorage.getItem(HL_HANDLE_KEY) || '') } catch { /* blocked */ }
        }
        window.addEventListener(EMAIL_SETTINGS_EVENT, onEmail)
        window.addEventListener(HL_PROFILE_EVENT, onHl)
        return () => { window.removeEventListener(EMAIL_SETTINGS_EVENT, onEmail); window.removeEventListener(HL_PROFILE_EVENT, onHl) }
    }, [terminalName])
    const handleHlPreset = (id) => { setPfpPreset(id); setHlUploadError(false); refreshHl() }
    const handleHlUpload = async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const ok = await uploadPfp(file)
        setHlUploadError(!ok)
        refreshHl()
    }
    // Hyper-Link's picture can simply follow the email one (a switch), so the 21-picture grid is shown once, not twice. On
    // when the two are the same (as they are for a new game), so nothing changes for a player until they want them to differ.
    const hlMatchesEmail = emailPfpId === 'upload'
        ? hlProfile.pfpId === 'upload' && hlProfile.pfp === getEmailUpload()
        : hlProfile.pfpId === emailPfpId
    // Switched off here, or the two no longer match (changed from the cog in Mail or Hyper-Link): Hyper-Link's own choice shows
    const [hlPicOwnChosen, setHlPicOwn] = useState(false)
    const hlPicOwn = hlPicOwnChosen || !hlMatchesEmail
    function copyEmailPicToHl(id) {
        if (id === 'upload') {
            const upload = getEmailUpload()
            if (!upload) return
            try { localStorage.setItem(HL_PFP_UPLOAD_KEY, upload); localStorage.setItem(HL_PFP_KEY, 'upload') } catch { return }
            window.dispatchEvent(new Event(HL_PROFILE_EVENT))
        } else setPfpPreset(id)
        setHlUploadError(false)
        refreshHl()
    }
    const handleHlSameToggle = (same) => {
        if (same) { copyEmailPicToHl(emailPfpId); setHlPicOwn(false) }
        else setHlPicOwn(true)
    }
    const [confirmDelete, setConfirmDelete] = useState(false)
    // "Confirm Delete" can show where "Delete" was: a double-click on that is one click, not the confirmation
    const deleteGuard = useDoubleClickGuard()
    const [importError, setImportError] = useState(null)
    const [showCredits, setShowCredits] = useState(false)
    const [showGuide, setShowGuide] = useState(false)
    const [showLegal, setShowLegal] = useState(false)
    const [showShortcuts, setShowShortcuts] = useState(false)
    const [confirmReset, setConfirmReset] = useState(false)
    const resetGuard = useDoubleClickGuard()
    // Saved first, then the stored choices go and the game reloads, so every part of it starts from the defaults together
    const handleResetSettings = () => {
        onManualSave()
        try { RESET_SETTING_KEYS.forEach(k => localStorage.removeItem(k)) } catch { /* storage blocked */ }
        disableNotifications()
        if (isFullscreen()) setFullscreen(false)
        window.location.reload()
    }
    const [manualSaved, setManualSaved] = useState(false)
    const [deleteHover, setDeleteHover] = useState(false)
    const [confirmDeleteHover, setConfirmDeleteHover] = useState(false)
    const [cancelHover, setCancelHover] = useState(false)
    const fileInputRef = useRef(null)

    const handleQualityChange = (quality) => {
        setGlobeQuality(quality)
        if (quality === 'auto') localStorage.removeItem(GLOBE_QUALITY_KEY)
        else localStorage.setItem(GLOBE_QUALITY_KEY, quality)
        // The globe now stays mounted for the whole session instead of rebuilding itself every time you
        // revisit Home, so nothing else would notice this change - this is what tells it to swap textures.
        window.dispatchEvent(new Event('globeQualityChange'))
    }

    const handleCloudsChange = (enabled) => {
        setGlobeClouds(enabled)
        try { localStorage.setItem(GLOBE_CLOUDS_KEY, String(enabled)) } catch { /* storage blocked, ignore */ }
        // The globe stays mounted for the whole session, so it is told directly (same as night mode)
        window.dispatchEvent(new Event('globeCloudsChange'))
    }

    const handleLiveCloudsChange = (enabled) => {
        setGlobeLiveClouds(enabled)
        try { localStorage.setItem(GLOBE_LIVE_CLOUDS_KEY, String(enabled)) } catch { /* storage blocked, ignore */ }
        window.dispatchEvent(new Event('globeCloudsChange'))
    }

    // Search: hides every row (and any section left with none) that doesn't match, so nothing has to be listed twice.
    // Runs after every render, so rows that appear later (a perk switch, say) are filtered too.
    useEffect(() => {
        const root = pageRef.current
        if (!root) return
        const q = settingsQuery.trim()
        let anyShown = false
        root.querySelectorAll('.settings-section').forEach(section => {
            const titleMatch = !!q && searchMatches(normaliseSearch(section.querySelector('.settings-section-title')?.textContent), q)
            let shown = 0
            section.querySelectorAll('.settings-row').forEach(row => {
                const show = !q || titleMatch || searchMatches(rowSearchText(row), q)
                row.style.display = show ? '' : 'none'
                if (show) shown++
            })
            // Sound Volumes isn't a settings row: it counts as one, found by its own title or by the name of any sound in
            // it - showing just the sounds that match (the search box opens it)
            const volumes = section.querySelector('.sound-volumes-toggle')
            if (volumes) {
                const volumesMatch = titleMatch || (!!q && searchMatches(normaliseSearch(volumes.textContent + ' volume volumes audio'), q))
                let soundsMatched = 0
                section.querySelectorAll('.sound-volume-row').forEach(row => {
                    const show = !q || volumesMatch || searchMatches(normaliseSearch(row.textContent), q)
                    row.style.display = show ? '' : 'none'
                    if (show && q && !volumesMatch) soundsMatched++
                })
                // A group heading goes when none of its sounds are left showing
                section.querySelectorAll('.sound-volume-group').forEach(group => {
                    group.style.display = [...group.querySelectorAll('.sound-volume-row')].some(row => row.style.display !== 'none') ? '' : 'none'
                })
                const show = !q || volumesMatch || soundsMatched > 0
                volumes.style.display = show ? '' : 'none'
                if (volumes.nextElementSibling) volumes.nextElementSibling.style.display = show ? '' : 'none'
                if (show) shown++
            }
            const showSection = !q || shown > 0
            section.style.display = showSection ? '' : 'none'
            if (showSection) anyShown = true
        })
        if (searchEmptyRef.current) searchEmptyRef.current.style.display = q && !anyShown ? '' : 'none'
    })

    const handleNightModeChange = (enabled) => {
        setGlobeNightMode(enabled)
        localStorage.setItem('globeNightMode', enabled)
        // Same reason handleQualityChange dispatches globeQualityChange above: the globe stays mounted for
        // the whole session now, so writing to localStorage alone doesn't reach its already-live material.
        window.dispatchEvent(new Event('globeNightModeChange'))
    }

    const handleSoundToggle = (enabled) => {
        setSoundEnabled(enabled)
        saveSoundEnabled(enabled)   // also silences (or brings back) anything already playing
    }

    const handleCategoryVolume = (key, value) => {
        setCategoryVolume(key, value)
        setSoundVolumes(v => ({ ...v, [key]: value }))
    }

    const handleCategoryMute = (key, muted) => {
        setCategoryMuted(key, muted)
        setSoundMutes(m => ({ ...m, [key]: muted }))
    }

    const [autoWork, setAutoWork] = useState(autoWorkEnabled())
    const handleAutoWorkToggle = (enabled) => {
        setAutoWork(enabled)
        localStorage.setItem(AUTO_WORK_SETTING_KEY, enabled)
    }

    // Crisis Avoidance Specialists and Government Grants: owned perks that can be switched off (Terminal)
    const [perkOn, setPerkOn] = useState({ crisisAvoidanceSpecialists: perkSwitchedOn('crisisAvoidanceSpecialists'), governmentGrants: perkSwitchedOn('governmentGrants') })
    const handlePerkToggle = (id, enabled) => {
        setPerkOn(p => ({ ...p, [id]: enabled }))
        localStorage.setItem(PERK_TOGGLE_KEYS[id], enabled)
    }

    const [autoClaimRankUps, setAutoClaimRankUps] = useState(autoClaimRankUpsEnabled())
    const handleAutoClaimToggle = (enabled) => {
        setAutoClaimRankUps(enabled)
        localStorage.setItem(AUTO_CLAIM_RANKUPS_KEY, enabled)
    }

    // Station announcements (utils/announcer.js): Off / Final calls / All, the voice, and a Preview of it
    const [announceMode, setAnnounceModeState] = useState(announcementMode())
    const [announceVoice, setAnnounceVoiceState] = useState(announcerVoice())
    const [previewNote, setPreviewNote] = useState('')   // '', 'playing', 'muted' or 'failed'
    useEffect(() => () => stopPreview(), [])
    const handleAnnounceMode = (mode) => { setAnnounceModeState(mode); setAnnouncementMode(mode) }
    const handleAnnounceVoice = (id) => { stopPreview(); setAnnounceVoiceState(id); setAnnouncerVoice(id) }
    // A final call for one of the player's own loops-to-be: a connected city (not home), ten minutes from now
    const handlePreview = async () => {
        const own = connectedCities.slice(1).map(c => c.name)
        const pool = own.length ? own : ['Helsinki', 'Tokyo', 'Lagos', 'Paris', 'New York']
        const at = new Date(Date.now() + 10 * 60000)
        const call = {
            city: pool[Math.floor(Math.random() * pool.length)],
            time: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`,
            gate: 1 + Math.floor(Math.random() * 30),
        }
        setPreviewNote('playing')
        const result = await previewAnnouncement(announceVoice, call)
        if (result === 'stopped' || result === 'busy') { if (result === 'busy') setPreviewNote(''); return }
        setPreviewNote(result === 'muted' ? 'muted' : result === 'failed' ? 'failed' : '')
    }

    const [videoMessagePopups, setVideoMessagePopups] = useState(videoMessagePopupsEnabled())
    const handleVideoMessagePopupsToggle = (enabled) => {
        setVideoMessagePopups(enabled)
        localStorage.setItem(VIDEO_MESSAGE_POPUPS_KEY, enabled)
    }

    const handleEventTintToggle = (enabled) => {
        setEventTint(enabled)
        localStorage.setItem('hyperloop_event_tint', enabled)
    }

    // Turning notifications on asks the browser for permission first, and stays off if it isn't given
    const handleNotifyToggle = async (enabled) => {
        setNotifyMessage('')
        if (!enabled) { disableNotifications(); setNotify(false); return }
        const result = await enableNotifications()
        setNotify(result === 'granted')
        if (result === 'denied') setNotifyMessage('Your browser is blocking notifications for this page. Allow them in the site settings, then switch this on again.')
        else if (result === 'default') setNotifyMessage('Notifications stay off until you allow them in the browser prompt.')
        else if (result === 'unsupported') setNotifyMessage('This browser does not support notifications.')
    }

    // Reduce Motion: starts out matching the computer's own setting, until one is picked here (utils/reduceMotion.js)
    const [reduceMotionOn, setReduceMotionOn] = useState(() => reduceMotion())
    const [colourBlindOn, setColourBlindOn] = useState(() => colourBlind())
    const [textSizeChoice, setTextSizeChoice] = useState(() => textSize())
    const [bgSound, setBgSoundState] = useState(() => backgroundSoundOn())
    const [globeSpin, setGlobeSpinState] = useState(() => globeSpinOn())
    const handleGlobeSpin = (on) => { setGlobeSpinOn(on); setGlobeSpinState(on) }
    // The Home screen's Spin button sets this too
    useEffect(() => {
        const sync = () => setGlobeSpinState(globeSpinOn())
        window.addEventListener(GLOBE_SPIN_EVENT, sync)
        return () => window.removeEventListener(GLOBE_SPIN_EVENT, sync)
    }, [])
    const handleBgSound = (on) => { setBackgroundSound(on); setBgSoundState(on) }
    const [popups, setPopupsState] = useState(() => Object.fromEntries(Object.keys(POPUP_KEYS).map(k => [k, popupSwitchOn(k)])))
    const handlePopups = (kind, on) => { setPopupsOn(kind, on); setPopupsState(p => ({ ...p, [kind]: on })) }
    const handleTextSize = (size) => { setTextSize(size); setTextSizeChoice(size) }
    const handleColourBlindToggle = (on) => { setColourBlind(on); setColourBlindOn(on) }
    const handleReduceMotionToggle = (on) => {
        setReduceMotion(on)
        setReduceMotionOn(on)
    }

    // Global Event Rings: the green and red rings under event cities on the Home globe (utils/globeEventRings.js)
    const [eventRings, setEventRings] = useState(() => globeEventRingsOn())
    const handleEventRingsToggle = (on) => {
        setGlobeEventRings(on)
        setEventRings(on)
    }
    // Camera Flashes: the press conference's soft flashes as you move on from each question (utils/cameraFlashes.js)
    const [cameraFlashesOnState, setCameraFlashesOnState] = useState(() => cameraFlashesSetting())
    const handleCameraFlashesToggle = (on) => {
        setCameraFlashes(on)
        setCameraFlashesOnState(on)
    }

    const handleSplitFlapToggle = (enabled) => {
        setSplitFlap(enabled)
        localStorage.setItem('splitFlap', enabled)
    }

    const handleDistanceUnit = (unit) => {
        setDistanceUnitState(unit)
        setDistanceUnit(unit)
    }

    const handleTimeFormat = (format) => {
        setTimeFormatState(format)
        setTimeFormat(format)
    }

    // Each setting's way back to how it started (the Reset beside its name). Ones whose default depends on the device or the
    // computer go back to following it, rather than being set to whatever that is today.
    const soundChanged = !soundEnabled || SOUND_CATEGORIES.some(c => (soundVolumes[c.key] ?? 1) !== 1 || soundMutes[c.key])
    const resetSound = () => {
        handleSoundToggle(true)
        SOUND_CATEGORIES.forEach(c => { handleCategoryVolume(c.key, 1); handleCategoryMute(c.key, false) })
    }
    const resetNightMode = () => {
        try { localStorage.removeItem('globeNightMode') } catch { /* blocked */ }
        setGlobeNightMode(true)
        window.dispatchEvent(new Event('globeNightModeChange'))
    }
    const resetClouds = (key, set, read) => {
        try { localStorage.removeItem(key) } catch { /* blocked */ }
        set(read())
        window.dispatchEvent(new Event('globeCloudsChange'))
    }
    const resetReduceMotion = () => {
        try { localStorage.removeItem('reduceMotion') } catch { /* blocked */ }
        applyReduceMotion()
        setReduceMotionOn(reduceMotion())
    }
    const resetTimeFormat = () => {
        try { localStorage.removeItem('timeFormat') } catch { /* blocked */ }
        setTimeFormatState(getTimeFormat())
    }

    const handleNameSave = () => {
        // Runs of spaces become one, as the header shows it (it collapsed them anyway, but the save, ticker and posts kept
        // them), and characters that show as nothing are dropped (Managers/textClean.js)
        const trimmed = tidyLine(nameInput)
        if (!trimmed) return
        onTerminalNameChange(trimmed)
        setNameSaved(true)
        setTimeout(() => setNameSaved(false), 2000)
    }

    const handlePlayerNameSave = () => {
        const trimmed = tidyLine(playerNameInput)
        try { if (trimmed) localStorage.setItem('hyperloop_player_name', trimmed); else localStorage.removeItem('hyperloop_player_name') } catch { /* storage full */ }
        setPlayerNameInput(trimmed)
        setPlayerNameSaved(true)
        setTimeout(() => setPlayerNameSaved(false), 2000)
    }

    // Saved on Enter or on clicking away, only when it changed (so clicking in and out doesn't flash "Saved"). An empty
    // terminal name isn't allowed: the box goes back to the current one.
    const commitName = () => {
        const trimmed = tidyLine(nameInput)
        if (!trimmed) { setNameInput(terminalName); return }
        if (trimmed !== terminalName) handleNameSave()
        else if (nameInput !== trimmed) setNameInput(trimmed)
    }
    const commitPlayerName = () => {
        let stored = ''
        try { stored = localStorage.getItem('hyperloop_player_name') || '' } catch { /* blocked */ }
        if (tidyLine(playerNameInput) !== stored) handlePlayerNameSave()
        else if (playerNameInput !== stored) setPlayerNameInput(stored)
    }

    const handleManualSave = () => {
        onManualSave()
        setManualSaved(true)
        setTimeout(() => setManualSaved(false), 2000)
    }

    const formatLastSaved = () => {
        if (!lastSaved) return 'Never'
        const diff = Math.floor((Date.now() - lastSaved) / 1000)
        if (diff < 10) return 'Just now'
        if (diff < 60) return `${diff} seconds ago`
        if (diff < 3600) { const mins = Math.floor(diff / 60); return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ago` }
        // As the clock in the top bar shows it (12 or 24 hours, as set above), not the device's own way
        return formatClock(new Date(lastSaved), timeFormat)
    }

    // Choosing a file only reads it and asks first (like Delete Save): importing replaces the game being played, and
    // used to happen the moment a file was picked - one wrong file in the picker and the current game was gone.
    // { file, fileName, summary, current } waiting for "Replace my game" in the Import this save? popup
    const [pendingImport, setPendingImport] = useState(null)
    const importGuard = useDoubleClickGuard()
    const importError_ = err => setImportError(err?.message === 'Could not read file'
        ? 'Could not read that file. Please try again.'
        : 'Invalid save file. Please choose a valid Hyperloop save.')
    const handleImport = async (e) => {
        const file = e.target.files[0]
        e.target.value = ''
        if (!file) return
        setImportError(null)
        setPendingImport(null)
        try {
            const data = JSON.parse(await file.text())
            if (!data || typeof data !== 'object' || !Array.isArray(data.purchasedCities)) throw new Error('Invalid save file')
            const summary = summariseSave(data, data._aux && typeof data._aux === 'object' && !Array.isArray(data._aux) ? data._aux : null)
            // Saved first, so "Your current game" shows where it is right now rather than at the last autosave
            onManualSave()
            importGuard.shown()
            setPendingImport({ file, fileName: file.name, summary, current: summariseCurrentGame() })
        } catch (err) {
            importError_(err)
        }
    }
    const confirmImport = async () => {
        if (!pendingImport || importGuard.tooSoon()) return
        const { file } = pendingImport
        setPendingImport(null)
        try {
            await onImportSave(file)
        } catch (err) {
            importError_(err)
        }
    }
    return (
        <div className="settings-page" ref={pageRef} onScroll={onPageScroll} style={{ height: `calc(100vh - ${topOffset + 141}px)`, overflowY: "auto" }}>
            {showCredits && <CreditsModal onClose={() => setShowCredits(false)} onReputationBonus={onReputationBonus} onSurprise={onSurprise} />}
            {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
            {pendingImport && <ImportSaveModal fileName={pendingImport.fileName} file={pendingImport.summary} current={pendingImport.current}
                onConfirm={confirmImport} onCancel={() => setPendingImport(null)} />}
            {showLegal && <LegalModal onClose={() => setShowLegal(false)} />}
            {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} prestigeOnBar={prestigeOnBar} />}

            {/* The search box and the links to each section, in one bar like the Cities and Development pages' search and
                filters, kept at the top as the page scrolls. The links hide while searching, which already narrows the page. */}
            <div className="settings-topbar" ref={jumpRef}>
                <input
                    ref={searchRef}
                    type="search"
                    className="settings-search-input"
                    placeholder="Search settings...  ( / )"
                    aria-label="Search settings"
                    value={settingsQuery}
                    onChange={e => {
                        setSettingsQuery(e.target.value)
                        // A search for one sound opens Sound Volumes, so the sound it found can be seen (see the search effect)
                        const q = e.target.value.trim().toLowerCase()
                        if (q && SOUND_CATEGORIES.some(c => c.label.toLowerCase().includes(q))) setSoundVolOpen(true)
                    }}
                    onKeyDown={e => { if (e.key === 'Escape') setSettingsQuery('') }}
                />
            {!settingsQuery.trim() && (
                <nav className="settings-jump" aria-label="Settings sections">
                    {SETTINGS_SECTIONS.map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            className={`settings-jump-link${activeSection === key ? ' settings-jump-link-active' : ''}`}
                            aria-current={activeSection === key ? 'true' : undefined}
                            onMouseEnter={() => playHoverSound()}
                            onClick={() => { playClickSound2(); jumpTo(key) }}
                        >{label}</button>
                    ))}
                </nav>
            )}
            </div>
            <div className="settings-search-empty" ref={searchEmptyRef} style={{ display: 'none' }}>No settings match "{settingsQuery.trim()}".</div>

            <div className="settings-section" id="settings-profile">
                <h2 className="settings-section-title"><SectionIcon src={profileIcon} />Profile</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Terminal Name</span>
                        <span className="settings-label-desc">The name displayed in the top banner.</span>
                    </div>
                    <AutoSaveField
                        value={nameInput}
                        maxLength={32}
                        aria-label="Terminal name"
                        onChange={e => { setNameInput(e.target.value); setNameSaved(false) }}
                        onCommit={commitName}
                        saved={nameSaved}
                    />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Manager Name</span>
                        <span className="settings-label-desc">What emails and greetings call you. Left empty, emails call you Manager.</span>
                    </div>
                    <AutoSaveField
                        value={playerNameInput}
                        maxLength={32}
                        placeholder="Manager"
                        aria-label="Manager name"
                        onChange={e => { setPlayerNameInput(e.target.value); setPlayerNameSaved(false) }}
                        onCommit={commitPlayerName}
                        saved={playerNameSaved}
                    />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Manager Title</span>
                        <span className="settings-label-desc">How emails address you. A title uses your surname ("Dear Dr. Smith"); None uses your first name.</span>
                    </div>
                    <div className="settings-options">
                        {/* Round chips, as on the new-game screen's "What should we call you?" */}
                        <OptionBtn className="settings-title-chip" active={playerTitle === ''} onClick={() => handlePlayerTitle('')}>None</OptionBtn>
                        {PLAYER_TITLES.map(t => <OptionBtn key={t} className="settings-title-chip" active={playerTitle === t} onClick={() => handlePlayerTitle(t)}>{t}</OptionBtn>)}
                    </div>
                </div>
                {/* Birthday Gift (a Layer 1 Prestige upgrade): only there once it's owned */}
                {PrestigeManager.owns('birthdayGift') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Birthday</span>
                            <span className="settings-label-desc">For Birthday Gift: ×{PRESTIGE_VALUES.birthdayGiftIncome} income and +{PRESTIGE_VALUES.birthdayGiftRep} Reputation on the day.</span>
                        </div>
                        <BirthdayPicker compact />
                    </div>
                )}
            </div>

            <div className="settings-section" id="settings-gameplay">
                <h2 className="settings-section-title"><SectionIcon src={rocketIcon} />Gameplay</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Auto-Claim Rank-Ups<ResetLink show={autoClaimRankUps} onReset={() => handleAutoClaimToggle(false)} what="Auto-Claim Rank-Ups" /></span>
                        <span className="settings-label-desc">Rank-ups are claimed for you with a random city and no pop-up, so you can't choose or re-roll the city.</span>
                    </div>
                    <Toggle on={autoClaimRankUps} onChange={handleAutoClaimToggle} label="Auto-Claim Rank-Ups" />
                </div>
                {PrestigeManager.owns('bestPAEver') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Best P.A. Ever</span>
                            <span className="settings-label-desc">Your assistant presses Work for you. Turn it off to press Work yourself.</span>
                        </div>
                        <Toggle on={autoWork} onChange={handleAutoWorkToggle} label="Best P.A. Ever" />
                    </div>
                )}
                {PrestigeManager.owns('crisisAvoidanceSpecialists') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Crisis Avoidance Specialists</span>
                            <span className="settings-label-desc">Your specialists keep every negative event away. Switch them off to let negative events happen again.</span>
                        </div>
                        <Toggle on={perkOn.crisisAvoidanceSpecialists} onChange={v => handlePerkToggle('crisisAvoidanceSpecialists', v)} label="Crisis Avoidance Specialists" />
                    </div>
                )}
                {PrestigeManager.owns('governmentGrants') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Government Grants</span>
                            <span className="settings-label-desc">Each new run starts at Rank 25 with 24 cities unlocked. Switch off to start from Rank 1 instead, from your next retirement.</span>
                        </div>
                        <Toggle on={perkOn.governmentGrants} onChange={v => handlePerkToggle('governmentGrants', v)} label="Government Grants" />
                    </div>
                )}
                {PrestigeManager.owns('videoMessage') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Video Message Banners</span>
                            <span className="settings-label-desc">Video Message still sends every farewell and welcome for you. Off just hides the banner at the top, and its sound.</span>
                        </div>
                        <Toggle on={popups.all && videoMessagePopups} disabled={!popups.all} onChange={handleVideoMessagePopupsToggle} label="Video Message Banners" />
                    </div>
                )}
            </div>

            <div className="settings-section" id="settings-sound">
                <h2 className="settings-section-title"><SectionIcon src={soundIcon} />Sound & Alerts</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Sounds<ResetLink show={soundChanged} onReset={resetSound} what="Sounds" /></span>
                        <span className="settings-label-desc">Turns all of the game's sound on or off. The slider sets the overall volume.</span>
                    </div>
                    <div className="settings-sound-master">
                        {/* Master volume, where people look for it (it's also first in Sound Volumes below) */}
                        <input
                            className="sound-volume-slider settings-master-slider"
                            type="range"
                            min={0}
                            max={100}
                            aria-label="Master volume"
                            value={Math.round((soundVolumes.master ?? 1) * 100)}
                            disabled={!soundEnabled || soundMutes.master}
                            onChange={e => handleCategoryVolume('master', Number(e.target.value) / 100)}
                        />
                        <Toggle on={soundEnabled} onChange={handleSoundToggle} label="Sounds" />
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Sounds in Background<ResetLink show={!bgSound} onReset={() => handleBgSound(true)} what="Sounds in Background" /></span>
                        <span className="settings-label-desc">Keeps playing the game's sounds while its tab is hidden. Off: the game goes quiet until you come back to it.</span>
                    </div>
                    <Toggle on={bgSound} onChange={handleBgSound} label="Sounds in Background" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Station Announcements<ResetLink show={announceMode !== 'all'} onReset={() => handleAnnounceMode('all')} what="Station Announcements" /></span>
                        <span className="settings-label-desc">Calls over the terminal's speakers. "Final calls" plays only those; All adds boarding calls, delays, welcomes and greetings.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={announceMode === 'all'} onClick={() => handleAnnounceMode('all')}>All</OptionBtn>
                        <OptionBtn active={announceMode === 'finalCalls'} onClick={() => handleAnnounceMode('finalCalls')}>Final calls</OptionBtn>
                        <OptionBtn active={announceMode === 'off'} onClick={() => handleAnnounceMode('off')}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">{VOICES.length > 1 ? 'Announcer Voice' : 'Announcer'}</span>
                        <span className="settings-label-desc">{VOICES.length > 1
                            ? `${VOICES.map(v => `${v.name} (${v.accent})`).join(', ')}. Preview plays a final call.`
                            : `${VOICES[0].name}, a ${VOICES[0].accent} voice. Preview plays a final call.`}</span>
                        {previewNote === 'muted' && <span className="settings-label-desc" style={{ color: '#c0392b' }}>Sound is off, or Station Announcements is muted in Sound Volumes.</span>}
                        {previewNote === 'failed' && <span className="settings-label-desc" style={{ color: '#c0392b' }}>The voice couldn't be loaded. Check your connection and try again.</span>}
                    </div>
                    <div className="settings-options">
                        {VOICES.length > 1 && VOICES.map(v => (
                            <OptionBtn key={v.id} active={announceVoice === v.id} onClick={() => handleAnnounceVoice(v.id)}>{v.name}</OptionBtn>
                        ))}
                        <OptionBtn active={previewNote === 'playing'} onClick={handlePreview}>{previewNote === 'playing' ? 'Stop' : 'Preview'}</OptionBtn>
                    </div>
                </div>
                <button
                    className={`version-log-toggle sound-volumes-toggle ${soundVolOpen ? 'version-log-toggle-open sound-volumes-toggle-open' : ''}`}
                    aria-expanded={soundVolOpen}
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); setSoundVolOpen(o => !o) }}
                >
                    <span className="sound-volumes-toggle-text">
                        <span className="version-log-toggle-title">Sound Volumes</span>
                        <span className="settings-label-desc">Set how loud each kind of sound is, or mute it.</span>
                    </span>
                    <span className="sound-volumes-toggle-badge">
                        <span className="sound-volumes-toggle-arrow"><MaskIcon src={caretIcon} size="0.95em" style={{ verticalAlign: "-0.15em" }} /></span>
                    </span>
                </button>
                <div className={`version-log-drop ${soundVolOpen ? 'version-log-drop-open' : ''}`}>
                <div className="version-log-drop-inner">
                <div className="sound-volumes-list">
                    {/* Master on its own, then the rest under headings (SOUND_GROUPS), A to Z within each */}
                    {(() => {
                        const volumeRow = ({ key, label }) => (
                            <div className="sound-volume-row" key={key}>
                                <span className="sound-volume-label">{label}</span>
                                <input
                                    className="sound-volume-slider"
                                    aria-label={`${label} volume`}
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={Math.round((soundVolumes[key] ?? 1) * 100)}
                                    disabled={soundMutes[key]}
                                    onChange={e => handleCategoryVolume(key, Number(e.target.value) / 100)}
                                />
                                <label className="sound-volume-mute">
                                    <input
                                        type="checkbox"
                                        checked={!!soundMutes[key]}
                                        onChange={e => { playClickSound2(); handleCategoryMute(key, e.target.checked) }}
                                    />
                                    Mute
                                </label>
                            </div>
                        )
                        return (
                            <>
                                {SOUND_CATEGORIES.filter(c => c.key === 'master').map(volumeRow)}
                                {SOUND_GROUPS.map(group => (
                                    <div className="sound-volume-group" key={group}>
                                        <p className="sound-volume-group-title">{group}</p>
                                        {SOUND_CATEGORIES.filter(c => c.group === group).sort((a, b) => a.label.localeCompare(b.label)).map(volumeRow)}
                                    </div>
                                ))}
                            </>
                        )
                    })()}
                </div>
                </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Browser Notifications</span>
                        <span className="settings-label-desc">Get a notification when a departure, arrival, delay, event or rank-up needs you while this tab is hidden.</span>
                        {notifyMessage && <span className="settings-label-desc" style={{ color: '#c0392b' }}>{notifyMessage}</span>}
                    </div>
                    <Toggle on={notify} onChange={handleNotifyToggle} label="Browser Notifications" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">All Pop-Ups<ResetLink show={!popups.all} onReset={() => handlePopups('all', true)} what="All Pop-Ups" /></span>
                        <span className="settings-label-desc">Every pop-up that slides in at the top (achievements, Global Events, emails, Hyper-Link, Video Message and Reputation bonuses), and terminal events' popups. Off: everything still happens, just without them.</span>
                    </div>
                    <Toggle on={popups.all} onChange={v => handlePopups('all', v)} label="All Pop-Ups" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Achievement Pop-Ups<ResetLink show={!popups.achievements} onReset={() => handlePopups('achievements', true)} what="Achievement Pop-Ups" /></span>
                        <span className="settings-label-desc">A pop-up when you unlock an achievement. Off: they still unlock, with a count on the medal button.</span>
                    </div>
                    <Toggle on={popups.all && popups.achievements} disabled={!popups.all} onChange={v => handlePopups('achievements', v)} label="Achievement Pop-Ups" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Global Event Pop-Ups<ResetLink show={!popups.globalEvents} onReset={() => handlePopups('globalEvents', true)} what="Global Event Pop-Ups" /></span>
                        <span className="settings-label-desc">A pop-up when a Global Event campaign starts in one of your cities. Off: its Reputation is still paid.</span>
                    </div>
                    <Toggle on={popups.all && popups.globalEvents} disabled={!popups.all} onChange={v => handlePopups('globalEvents', v)} label="Global Event Pop-Ups" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Email Pop-Ups<ResetLink show={!popups.emails} onReset={() => handlePopups('emails', true)} what="Email Pop-Ups" /></span>
                        <span className="settings-label-desc">"New email!" and pop-ups when a request is fulfilled, failed or settled. Off: emails still arrive, with their sound and count.</span>
                    </div>
                    <Toggle on={popups.all && popups.emails} disabled={!popups.all} onChange={v => handlePopups('emails', v)} label="Email Pop-Ups" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Hyper-Link Pop-Ups<ResetLink show={!popups.hyperLink} onReset={() => handlePopups('hyperLink', true)} what="Hyper-Link Pop-Ups" /></span>
                        <span className="settings-label-desc">A pop-up when your own post takes off (or doesn't). Off: its Reputation still lands, and the post is still in your feed.</span>
                    </div>
                    <Toggle on={popups.all && popups.hyperLink} disabled={!popups.all} onChange={v => handlePopups('hyperLink', v)} label="Hyper-Link Pop-Ups" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Terminal Event Pop-Ups<ResetLink show={!popups.terminalEvents} onReset={() => handlePopups('terminalEvents', true)} what="Terminal Event Pop-Ups" /></span>
                        <span className="settings-label-desc">The popup when a positive or negative event starts at your terminal, and the one saying what a timed event earned or cost when it ends. Off: events still happen, shown in the strip under the top bar and by the screen tint.</span>
                    </div>
                    <Toggle on={popups.all && popups.terminalEvents} disabled={!popups.all} onChange={v => handlePopups('terminalEvents', v)} label="Terminal Event Pop-Ups" />
                </div>
            </div>

            <div className="settings-section" id="settings-graphics">
                <h2 className="settings-section-title"><SectionIcon src={imageIcon} />Graphics</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Globe Texture Quality<ResetLink show={globeQuality !== 'auto'} onReset={() => handleQualityChange('auto')} what="Globe Texture Quality" /></span>
                        <span className="settings-label-desc">Sharper globes take longer to load. Auto picks one for your device. Changes apply the next time you open Home.</span>
                        {/* Why Auto chose less than Max here, so a lighter globe on a computer that seems capable isn't a mystery */}
                        {globeQuality === 'auto' && autoGlobeQualityReason() && (
                            <span className="settings-label-desc settings-auto-reason">Auto chose {{ '2k': 'Standard', '8k': 'Ultra' }[autoGlobeQuality()]} because {autoGlobeQualityReason()}. You can still pick a sharper one; if the globe gets jerky, go back to Auto.</span>
                        )}
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={globeQuality === 'auto'} onClick={() => handleQualityChange('auto')}>Auto ({{ '2k': 'Standard', '8k': 'Ultra', '16k': 'Max' }[autoGlobeQuality()]})</OptionBtn>
                        <OptionBtn active={globeQuality === '2k'} onClick={() => handleQualityChange('2k')}>Standard (2K)</OptionBtn>
                        <OptionBtn active={globeQuality === '8k'} onClick={() => handleQualityChange('8k')}>Ultra (8K)</OptionBtn>
                        <OptionBtn active={globeQuality === '16k'} onClick={() => handleQualityChange('16k')}>Max (16K)</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Globe Night Mode<ResetLink show={!globeNightMode} onReset={resetNightMode} what="Globe Night Mode" /></span>
                        <span className="settings-label-desc">Day and night shading on the globe.</span>
                    </div>
                    <Toggle on={globeNightMode} onChange={handleNightModeChange} label="Globe Night Mode" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Globe Clouds<ResetLink show={globeClouds !== defaultWithout(GLOBE_CLOUDS_KEY, getGlobeClouds)} onReset={() => resetClouds(GLOBE_CLOUDS_KEY, setGlobeClouds, getGlobeClouds)} what="Globe Clouds" /></span>
                        <span className="settings-label-desc">Soft clouds drifting over the globe, fading as you zoom in.{localStorage.getItem(GLOBE_CLOUDS_KEY) === null && (savedGlobeQuality() || autoGlobeQuality()) === '2k' ? ' Off at first on the Standard globe; turn them on if you like.' : ''}</span>
                    </div>
                    <Toggle on={globeClouds} onChange={handleCloudsChange} label="Globe Clouds" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Live Clouds<ResetLink show={globeLiveClouds !== defaultWithout(GLOBE_LIVE_CLOUDS_KEY, getGlobeLiveClouds)} onReset={() => resetClouds(GLOBE_LIVE_CLOUDS_KEY, setGlobeLiveClouds, getGlobeLiveClouds)} what="Live Clouds" /></span>
                        <span className="settings-label-desc">Real cloud cover from a satellite picture, updated every three hours. Needs an internet connection.</span>
                        {!globeClouds && <span className="settings-label-desc settings-needs">Turn on Globe Clouds to use this.</span>}
                    </div>
                    <Toggle on={globeLiveClouds && globeClouds} onChange={handleLiveCloudsChange} label="Live Clouds" disabled={!globeClouds} />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Global Event Rings<ResetLink show={!eventRings} onReset={() => handleEventRingsToggle(true)} what="Global Event Rings" /></span>
                        <span className="settings-label-desc">Rings under cities that have a Global Event, coloured by whether it boosts or cuts.</span>
                    </div>
                    <Toggle on={eventRings} onChange={handleEventRingsToggle} label="Global Event Rings" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Idle Globe Spin<ResetLink show={!globeSpin} onReset={() => handleGlobeSpin(true)} what="Idle Globe Spin" /></span>
                        <span className="settings-label-desc">The globe turns slowly when you haven't touched anything for 30 seconds, and stops as soon as you do. The Spin button on the Home screen sets this too.</span>
                        {reduceMotionOn && <span className="settings-label-desc settings-needs">Turned off while Reduce Motion is on.</span>}
                    </div>
                    <Toggle on={globeSpin && !reduceMotionOn} onChange={handleGlobeSpin} label="Idle Globe Spin" disabled={reduceMotionOn} />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Split-Flap Animation<ResetLink show={!splitFlap} onReset={() => handleSplitFlapToggle(true)} what="Split-Flap Animation" /></span>
                        <span className="settings-label-desc">Animated flip tiles and mechanical sound on the Terminal Board.</span>
                    </div>
                    <Toggle on={splitFlap} onChange={handleSplitFlapToggle} label="Split-Flap Animation" />
                </div>
                {fullscreenSupported() && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Fullscreen</span>
                            <span className="settings-label-desc">{browserFullscreen ? "Your browser's full screen is on. Press F11 to leave it." : 'Fill the whole screen. F11 does the same.'}</span>
                        </div>
                        <Toggle on={fullscreen} onChange={setFullscreen} label="Fullscreen" disabled={browserFullscreen} />
                    </div>
                )}
            </div>

            <div className="settings-section" id="settings-accessibility">
                <h2 className="settings-section-title"><SectionIcon src={accessibilityIcon} />Accessibility</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Text Size<ResetLink show={textSizeChoice !== 'normal'} onReset={() => handleTextSize('normal')} what="Text Size" /></span>
                        <span className="settings-label-desc">Makes the game's text smaller or larger.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={textSizeChoice === 'small'} onClick={() => handleTextSize('small')}>Small</OptionBtn>
                        <OptionBtn active={textSizeChoice === 'normal'} onClick={() => handleTextSize('normal')}>Normal</OptionBtn>
                        <OptionBtn active={textSizeChoice === 'large'} onClick={() => handleTextSize('large')}>Large</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Reduce Motion<ResetLink show={reduceMotionOn !== defaultWithout('reduceMotion', reduceMotion)} onReset={resetReduceMotion} what="Reduce Motion" /></span>
                        <span className="settings-label-desc">Stops pulsing and sliding animations, flip tiles and rolling numbers. At first it matches your computer's setting.</span>
                    </div>
                    <Toggle on={reduceMotionOn} onChange={handleReduceMotionToggle} label="Reduce Motion" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Colour-Blind Friendly<ResetLink show={colourBlindOn} onReset={() => handleColourBlindToggle(false)} what="Colour-Blind Friendly" /></span>
                        <span className="settings-label-desc">Shows good things in blue instead of green, so they stand apart from the red of bad ones: event rings, boosts, statuses and right answers.</span>
                    </div>
                    <Toggle on={colourBlindOn} onChange={handleColourBlindToggle} label="Colour-Blind Friendly" />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Camera Flashes<ResetLink show={!cameraFlashesOnState} onReset={() => handleCameraFlashesToggle(true)} what="Camera Flashes" /></span>
                        <span className="settings-label-desc">Soft camera flashes in the press conference as you move on from each question.</span>
                        {reduceMotionOn && <span className="settings-label-desc settings-needs">Turned off while Reduce Motion is on.</span>}
                    </div>
                    <Toggle on={cameraFlashesOnState && !reduceMotionOn} onChange={handleCameraFlashesToggle} label="Camera Flashes" disabled={reduceMotionOn} />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Event Screen Glow<ResetLink show={!eventTint} onReset={() => handleEventTintToggle(true)} what="Event Screen Glow" /></span>
                        <span className="settings-label-desc">A faint tint over the screen, gold or red, and a soft glow round its edge ({colourBlindOn ? 'blue' : 'green'} or red) during a positive or negative event or a delay.</span>
                    </div>
                    <Toggle on={eventTint} onChange={handleEventTintToggle} label="Event Screen Glow" />
                </div>
            </div>

            <div className="settings-section" id="settings-units">
                <h2 className="settings-section-title"><SectionIcon src={rulerIcon} />Units</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Distance<ResetLink show={distanceUnit !== 'mi'} onReset={() => handleDistanceUnit('mi')} what="Distance" /></span>
                        <span className="settings-label-desc">Show distances in miles or kilometres.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={distanceUnit === 'mi'} onClick={() => handleDistanceUnit('mi')}>Miles</OptionBtn>
                        <OptionBtn active={distanceUnit === 'km'} onClick={() => handleDistanceUnit('km')}>Kilometres</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Time<ResetLink show={timeFormat !== defaultWithout('timeFormat', getTimeFormat)} onReset={resetTimeFormat} what="Time" /></span>
                        <span className="settings-label-desc">Show times as 12-hour (02:46 pm) or 24-hour (14:46).</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={timeFormat === '12h'} onClick={() => handleTimeFormat('12h')}>12-hour</OptionBtn>
                        <OptionBtn active={timeFormat === '24h'} onClick={() => handleTimeFormat('24h')}>24-hour</OptionBtn>
                    </div>
                </div>
            </div>

            <div className="settings-section" id="settings-emails">
                <h2 className="settings-section-title"><SectionIcon src={emailIcon} />Emails</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Profile Picture</span>
                        <span className="settings-label-desc">The picture beside your replies in Mail. Uploads are kept on this device only.</span>
                        {emailUploadError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>That picture couldn't be used. Try a JPG or PNG image.</span>}
                    </div>
                    <div className="settings-pfp-same">
                        <img src={emailPfpSrc(emailPfpId)} alt="" draggable={false} className="settings-pfp-same-thumb" />
                        <button className="settings-save-btn settings-pfp-change" aria-expanded={emailPickerOpen} onMouseEnter={() => playHoverSound()}
                            onClick={() => { playClickSound2(); setEmailPickerOpen(o => !o) }}>{emailPickerOpen ? 'Done' : 'Change'}</button>
                    </div>
                </div>
                {emailPickerOpen && (
                    <div className="settings-row settings-row-pfp-own">
                        <div className="settings-pfp-picker">
                            {PFP_PRESETS.map(([id, src]) => (
                                <button key={id} className={`settings-pfp-option${emailPfpId === id ? ' settings-pfp-option-active' : ''}`} aria-label={`Email picture: ${id}`} aria-pressed={emailPfpId === id}
                                    onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleEmailPfp(id) }}>
                                    <img src={src} alt="" draggable={false} />
                                </button>
                            ))}
                            <button className={`settings-pfp-option settings-pfp-upload${emailPfpId === 'upload' ? ' settings-pfp-option-active' : ''}`} aria-label="Upload your own email picture"
                                onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); emailFileRef.current?.click() }}>
                                {emailPfpId === 'upload' && getEmailUpload() ? <img src={getEmailUpload()} alt="" draggable={false} className="settings-pfp-photo" /> : <span>Upload</span>}
                            </button>
                            <input type="file" accept="image/*" ref={emailFileRef} style={{ display: 'none' }} onChange={handleEmailUpload} />
                        </div>
                    </div>
                )}
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Job Title</span>
                        <span className="settings-label-desc">An optional line under your name when you sign a reply, such as "Head of Vibes".</span>
                    </div>
                    <AutoSaveField
                        value={jobTitleInput}
                        maxLength={JOB_TITLE_MAX_LENGTH}
                        placeholder="None"
                        aria-label="Job title"
                        onChange={e => { setJobTitleInput(e.target.value); setJobTitleSaved(false) }}
                        onCommit={() => { if (jobTitleInput !== getJobTitle()) handleJobTitleSave() }}
                        saved={jobTitleSaved}
                    />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Sign-Off</span>
                        <span className="settings-label-desc">How your replies end, above your name, such as "Best regards" or "Thanks".</span>
                    </div>
                    <AutoSaveField
                        value={signOffInput}
                        maxLength={SIGN_OFF_MAX_LENGTH}
                        placeholder={DEFAULT_SIGN_OFF}
                        aria-label="Sign-off"
                        onChange={e => { setSignOffInput(e.target.value); setSignOffSaved(false) }}
                        onCommit={() => { if (signOffInput !== getSignOff()) handleSignOffSave() }}
                        saved={signOffSaved}
                    />
                </div>
            </div>

            <div className="settings-section" id="settings-hyperlink">
                <h2 className="settings-section-title"><SectionIcon src={phoneIcon} />Hyper-Link</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Username</span>
                        <span className="settings-label-desc">The name on your Manager account's posts. Leave empty to use {defaultUsername()}.</span>
                    </div>
                    <AutoSaveField
                        value={hlUsernameInput}
                        maxLength={USERNAME_MAX_LENGTH}
                        placeholder={defaultUsername()}
                        aria-label="Username"
                        onChange={e => { setHlUsernameInput(e.target.value); setHlSaved('') }}
                        onCommit={() => { if (hlUsernameInput !== storedHl(HL_USERNAME_KEY)) handleHlUsernameSave() }}
                        saved={hlSaved === 'username'}
                    />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">User Handle</span>
                        <span className="settings-label-desc">Letters, numbers and underscores. Leave empty to use @{defaultHandle(terminalName)}.</span>
                    </div>
                    <AutoSaveField
                        prefix={<span className="settings-handle-at">@</span>}
                        value={hlHandleInput}
                        maxLength={HANDLE_MAX_LENGTH}
                        placeholder={defaultHandle(terminalName)}
                        aria-label="User handle"
                        onChange={e => { setHlHandleInput(cleanHandle(e.target.value)); setHlSaved('') }}
                        onCommit={() => { if (hlHandleInput !== storedHl(HL_HANDLE_KEY)) handleHlHandleSave() }}
                        saved={hlSaved === 'handle'}
                    />
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Profile Picture</span>
                        <span className="settings-label-desc">The picture on your Manager account's posts. It matches your email picture unless you switch that off.</span>
                        {hlUploadError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>That picture couldn't be used. Try a JPG or PNG image.</span>}
                    </div>
                    <div className="settings-pfp-same">
                        <img src={hlProfile.pfp} alt="" draggable={false} className="settings-pfp-same-thumb" />
                        <span className="settings-pfp-same-text">Same as email</span>
                        <Toggle on={!hlPicOwn} onChange={handleHlSameToggle} label="Same picture as emails" />
                    </div>
                </div>
                {hlPicOwn && (
                    <div className="settings-row settings-row-pfp-own">
                        <div className="settings-pfp-picker">
                            {PFP_PRESETS.map(([id, src]) => (
                                <button key={id} className={`settings-pfp-option${hlProfile.pfpId === id ? ' settings-pfp-option-active' : ''}`} aria-label={`Picture: ${id}`} aria-pressed={hlProfile.pfpId === id}
                                    onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleHlPreset(id) }}>
                                    <img src={src} alt="" draggable={false} />
                                </button>
                            ))}
                            <button className={`settings-pfp-option settings-pfp-upload${hlProfile.pfpId === 'upload' ? ' settings-pfp-option-active' : ''}`} aria-label="Upload your own picture"
                                onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); hlFileRef.current?.click() }}>
                                {hlProfile.pfpId === 'upload' ? <img src={hlProfile.pfp} alt="" draggable={false} className="settings-pfp-photo" /> : <span>Upload</span>}
                            </button>
                            <input type="file" accept="image/*" ref={hlFileRef} style={{ display: 'none' }} onChange={handleHlUpload} />
                        </div>
                    </div>
                )}
            </div>

            <div className="settings-section" id="settings-save">
                <h2 className="settings-section-title"><SectionIcon src={saveSectionIcon} />Save Data</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Last Saved</span>
                        <span className="settings-label-desc">{formatLastSaved()}</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playSaveConfirmSound(); handleManualSave(); }}>
                        {manualSaved ? <>{savedCheckEl}Saved</> : 'Save now'}
                    </button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Export Save</span>
                        <span className="settings-label-desc">Download your save as a file to back it up or move it to another device.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onExportSave(); }}>Export</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Import Save</span>
                        <span className="settings-label-desc">Load a save file you exported. It replaces your current game.</span>
                        {importError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>{importError}</span>}
                    </div>
                    <input type="file" accept=".json" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImport} />
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); fileInputRef.current.click(); }}>Import</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Reset Settings</span>
                        <span className="settings-label-desc">Puts sound and alerts, graphics, accessibility and units back to their defaults, then reloads the game. Your progress, names and pictures are kept.</span>
                    </div>
                    {confirmReset ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { if (resetGuard.tooSoon()) return; playClickSound2(); handleResetSettings() }}>Reset now</button>
                            <button className="settings-save-btn" style={{ background: '#888', color: '#fff' }} onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setConfirmReset(false) }}>Cancel</button>
                        </div>
                    ) : (
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); resetGuard.shown(); setConfirmReset(true) }}>Reset</button>
                    )}
                </div>
                <div className="settings-row settings-row-danger">
                    <div className="settings-label">
                        <span className="settings-label-title">Delete Save</span>
                        <span className="settings-label-desc">Permanently delete your save and start a new game. This cannot be undone.</span>
                    </div>
                    {confirmDelete ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                className="settings-save-btn"
                                onMouseEnter={() => { playHoverSound(); setConfirmDeleteHover(true) }}
                                onMouseLeave={() => setConfirmDeleteHover(false)}
                                style={{ background: confirmDeleteHover ? '#a93226' : '#c0392b', color: '#fff' }}
                                onClick={() => { if (deleteGuard.tooSoon()) return; playClickSound2(); onDeleteSave(); }}
                            >
                                Confirm Delete
                            </button>
                            <button
                                className="settings-save-btn"
                                onMouseEnter={() => { playHoverSound(); setCancelHover(true) }}
                                onMouseLeave={() => setCancelHover(false)}
                                style={{ background: cancelHover ? '#666' : '#888', color: '#fff' }}
                                onClick={() => { playClickSound2(); setConfirmDelete(false); }}
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            className="settings-save-btn"
                            onMouseEnter={() => { playHoverSound(); setDeleteHover(true) }}
                            onMouseLeave={() => setDeleteHover(false)}
                            style={{ background: deleteHover ? '#a93226' : '#c0392b', color: '#fff' }}
                            onClick={() => { playClickSound2(); deleteGuard.shown(); setConfirmDelete(true); }}
                        >
                            Delete
                        </button>
                    )}
                </div>
            </div>

            <div className="settings-section" id="settings-info">
                <h2 className="settings-section-title"><SectionIcon src={infoIcon} />Info</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Game Guide</span>
                        <span className="settings-label-desc">Learn how to play Hyperloop Empire.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowGuide(true); }}>Guide</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Keyboard Shortcuts</span>
                        <span className="settings-label-desc">Number keys for the tabs, Esc, / to search Settings, and the press conference keys.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowShortcuts(true); }}>View</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Report a Bug</span>
                        <span className="settings-label-desc">Found something broken? Let us know.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); window.open('https://github.com/CathalEoghan/HyperloopGame/issues/new', '_blank', 'noopener,noreferrer'); }}>Report</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Credits</span>
                        <span className="settings-label-desc">Photo and sound attribution.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowCredits(true); }}>Credits</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Legal & Privacy</span>
                        <span className="settings-label-desc">Data storage, content licensing and disclaimer.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); setShowLegal(true); }}>View</button>
                </div>
            </div>

            <div className="settings-section">
                <button
                    className={`version-log-toggle ${logOpen ? 'version-log-toggle-open' : ''}`}
                    aria-expanded={logOpen}
                    onMouseEnter={() => playHoverSound()}
                    onClick={() => { playClickSound2(); setLogOpen(o => !o) }}
                >
                    <span className="version-log-toggle-title">Update History</span>
                    <span className="version-log-toggle-current">{VERSION_LOG[0].version}</span>
                    <span className="version-log-toggle-arrow"><MaskIcon src={caretIcon} size="1em" style={{ verticalAlign: "-0.15em" }} /></span>
                </button>
                <div className={`version-log-drop ${logOpen ? 'version-log-drop-open' : ''}`}>
                <div className="version-log-drop-inner">
                {VERSION_LOG.map(entry => (
                    <div key={entry.version} className="version-log-entry">
                        <div className="version-log-header">
                            <span className="version-log-tag">{entry.version}</span>
                            {entry.major && <span className="version-log-major-badge">MAJOR UPDATE</span>}
                            <span className="version-log-label">{entry.label}</span>
                            <span className="version-log-date">{entry.date}</span>
                        </div>
                        <ul className="version-log-notes">
                            {entry.notes.map((note, i) => (
                                <li key={i}>{note}</li>
                            ))}
                        </ul>
                    </div>
                ))}
                </div>
                </div>
            </div>
        </div>
    )
}

export default SettingsPage