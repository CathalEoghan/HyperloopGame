import '../components/PopupKit.css'
import { reduceMotion, setReduceMotion } from '../utils/reduceMotion.js'
import { cameraFlashesSetting, setCameraFlashes } from '../utils/cameraFlashes.js'
import { globeEventRingsOn, setGlobeEventRings } from '../utils/globeEventRings.js'
import MaskIcon from '../components/MaskIcon.jsx'
import caretIcon from '../assets/misc/caret.png'
import { useState, useRef, useEffect } from 'react'
import { getDistanceUnit, setDistanceUnit, getTimeFormat, setTimeFormat, formatClock } from '../utils/units.js'
import { fullscreenSupported, isFullscreen, setFullscreen, onFullscreenChange } from '../utils/display.js'
import { playHoverSound, playClickSound2, playSaveConfirmSound, SOUND_CATEGORIES, SOUND_GROUPS, getCategoryVolume, setCategoryVolume, isCategoryMuted, setCategoryMuted, setSoundEnabled as saveSoundEnabled } from '../utils/sound.js'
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
import { PLAYER_TITLE_KEY, PLAYER_TITLES, DEFAULT_SIGN_OFF, SIGN_OFF_MAX_LENGTH, getSignOff, JOB_TITLE_MAX_LENGTH, getJobTitle, saveSignOff, saveJobTitle, EMAIL_SETTINGS_EVENT, getEmailPfpId, saveEmailPfp, getEmailUpload } from '../utils/emailEngine.js'
import { getManagerProfile, defaultUsername, defaultHandle, setUsername, setHandle, setPfpPreset, uploadPfp, shrinkPicture, cleanHandle, PFP_PRESETS, USERNAME_MAX_LENGTH, HANDLE_MAX_LENGTH, HL_USERNAME_KEY, HL_HANDLE_KEY, HL_PROFILE_EVENT } from '../utils/hyperLinkProfile.js'
import phoneIcon from '../assets/misc/phone.png'
import emailIcon from '../assets/misc/email.png'
import './SettingsPage.css'
import { useDoubleClickGuard } from '../utils/doubleClick.js'
import { useScrollFade } from '../components/useScrollFade.js'

// Shown next to "Saved" wherever a Settings save button flips to its confirmed state, in place of a plain tick
const savedCheckEl = <img src={checkIcon} alt="" style={{ width: '12px', height: '12px', verticalAlign: 'middle', marginRight: '4px', border: 'none' }} />

// Small icon shown to the left of each settings section's subheading (Terminal, Audio, Alerts, ...)
const SectionIcon = ({ src }) => <img src={src} alt="" className="settings-section-icon" />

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

function SettingsPage({ terminalName, connectedCities = [], onTerminalNameChange, lastSaved, onDeleteSave, onExportSave, onImportSave, onManualSave, onReputationBonus, onSurprise, topOffset = 113 }) {
    const [logOpen, setLogOpen] = useState(false)
    const [globeQuality, setGlobeQuality] = useState(savedGlobeQuality() || 'auto')
    const [globeClouds, setGlobeClouds] = useState(getGlobeClouds())
    const [globeLiveClouds, setGlobeLiveClouds] = useState(getGlobeLiveClouds())
    const [settingsQuery, setSettingsQuery] = useState('')
    const pageRef = useRef(null)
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
    useEffect(() => onFullscreenChange(setFullscreenState), [])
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
    const handleEmailPfp = (id) => { setEmailUploadError(false); setEmailPfpId(saveEmailPfp(id)) }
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
    const [confirmDelete, setConfirmDelete] = useState(false)
    // "Confirm Delete" can show where "Delete" was: a double-click on that is one click, not the confirmation
    const deleteGuard = useDoubleClickGuard()
    const [importError, setImportError] = useState(null)
    const [showCredits, setShowCredits] = useState(false)
    const [showGuide, setShowGuide] = useState(false)
    const [showLegal, setShowLegal] = useState(false)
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
        const q = settingsQuery.trim().toLowerCase()
        let anyShown = false
        root.querySelectorAll('.settings-section').forEach(section => {
            const titleMatch = (section.querySelector('.settings-section-title')?.textContent || '').toLowerCase().includes(q)
            let shown = 0
            section.querySelectorAll('.settings-row').forEach(row => {
                const show = !q || titleMatch || row.textContent.toLowerCase().includes(q)
                row.style.display = show ? '' : 'none'
                if (show) shown++
            })
            // Sound Volumes isn't a settings row: it counts as one, found by its own title or by the name of any sound in
            // it - showing just the sounds that match (the search box opens it)
            const volumes = section.querySelector('.sound-volumes-toggle')
            if (volumes) {
                const volumesMatch = titleMatch || volumes.textContent.toLowerCase().includes(q)
                let soundsMatched = 0
                section.querySelectorAll('.sound-volume-row').forEach(row => {
                    const show = !q || volumesMatch || row.textContent.toLowerCase().includes(q)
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
        <div className="settings-page" ref={pageRef} style={{ height: `calc(100vh - ${topOffset + 141}px)`, overflowY: "auto" }}>
            {showCredits && <CreditsModal onClose={() => setShowCredits(false)} onReputationBonus={onReputationBonus} onSurprise={onSurprise} />}
            {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
            {pendingImport && <ImportSaveModal fileName={pendingImport.fileName} file={pendingImport.summary} current={pendingImport.current}
                onConfirm={confirmImport} onCancel={() => setPendingImport(null)} />}
            {showLegal && <LegalModal onClose={() => setShowLegal(false)} />}

            <h1 className="settings-title">
                <svg className="settings-title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
                Settings
            </h1>

            <div className="settings-search">
                <input
                    type="search"
                    className="settings-search-input"
                    placeholder="Search settings..."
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
                <div className="settings-search-empty" ref={searchEmptyRef} style={{ display: 'none' }}>No settings match "{settingsQuery.trim()}".</div>
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={profileIcon} />Profile</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Terminal Name</span>
                        <span className="settings-label-desc">The name displayed in the top banner.</span>
                    </div>
                    <div className="settings-name-input-row">
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={nameInput}
                            maxLength={32}
                            aria-label="Terminal name"
                            onChange={e => { setNameInput(e.target.value); setNameSaved(false) }}
                            onKeyDown={e => e.key === 'Enter' && handleNameSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleNameSave(); }}>
                            {nameSaved ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Manager Name</span>
                        <span className="settings-label-desc">What emails and greetings call you. Left empty, emails call you Manager.</span>
                    </div>
                    <div className="settings-name-input-row">
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={playerNameInput}
                            maxLength={32}
                            placeholder="Manager"
                            aria-label="Manager name"
                            onChange={e => { setPlayerNameInput(e.target.value); setPlayerNameSaved(false) }}
                            onKeyDown={e => e.key === 'Enter' && handlePlayerNameSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handlePlayerNameSave(); }}>
                            {playerNameSaved ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Manager Title</span>
                        <span className="settings-label-desc">How emails address you: a title uses your surname ("Dear Dr. Smith"), None uses your first name.</span>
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

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={rocketIcon} />Gameplay</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Auto-Claim Rank-Ups</span>
                        <span className="settings-label-desc">Claims every rank-up for you with a random city, with no pop-ups. You give up choosing and re-rolling.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={autoClaimRankUps} onClick={() => handleAutoClaimToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!autoClaimRankUps} onClick={() => handleAutoClaimToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                {PrestigeManager.owns('bestPAEver') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Best P.A. Ever</span>
                            <span className="settings-label-desc">Your assistant presses Work for you. Turn it off to press Work yourself.</span>
                        </div>
                        <div className="settings-options">
                            <OptionBtn active={autoWork} onClick={() => handleAutoWorkToggle(true)}>On</OptionBtn>
                            <OptionBtn active={!autoWork} onClick={() => handleAutoWorkToggle(false)}>Off</OptionBtn>
                        </div>
                    </div>
                )}
                {PrestigeManager.owns('crisisAvoidanceSpecialists') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Crisis Avoidance Specialists</span>
                            <span className="settings-label-desc">Your specialists keep every negative event away. Switch them off to let negative events happen again.</span>
                        </div>
                        <div className="settings-options">
                            <OptionBtn active={perkOn.crisisAvoidanceSpecialists} onClick={() => handlePerkToggle('crisisAvoidanceSpecialists', true)}>On</OptionBtn>
                            <OptionBtn active={!perkOn.crisisAvoidanceSpecialists} onClick={() => handlePerkToggle('crisisAvoidanceSpecialists', false)}>Off</OptionBtn>
                        </div>
                    </div>
                )}
                {PrestigeManager.owns('governmentGrants') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Government Grants</span>
                            <span className="settings-label-desc">Each new run starts at Rank 25 with 24 cities unlocked. Switch off to start from Rank 1 instead, from your next retirement.</span>
                        </div>
                        <div className="settings-options">
                            <OptionBtn active={perkOn.governmentGrants} onClick={() => handlePerkToggle('governmentGrants', true)}>On</OptionBtn>
                            <OptionBtn active={!perkOn.governmentGrants} onClick={() => handlePerkToggle('governmentGrants', false)}>Off</OptionBtn>
                        </div>
                    </div>
                )}
                {PrestigeManager.owns('videoMessage') && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Video Message Banners</span>
                            <span className="settings-label-desc">Video Message still sends every farewell and welcome for you. Off just hides the banner at the top, and its sound.</span>
                        </div>
                        <div className="settings-options">
                            <OptionBtn active={videoMessagePopups} onClick={() => handleVideoMessagePopupsToggle(true)}>On</OptionBtn>
                            <OptionBtn active={!videoMessagePopups} onClick={() => handleVideoMessagePopupsToggle(false)}>Off</OptionBtn>
                        </div>
                    </div>
                )}
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={soundIcon} />Sound & Alerts</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Sounds</span>
                        <span className="settings-label-desc">Enable or disable all in-game sound effects.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={soundEnabled} onClick={() => handleSoundToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!soundEnabled} onClick={() => handleSoundToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Station Announcements</span>
                        <span className="settings-label-desc">A voice over the terminal's speakers for final calls. All adds boarding calls, departure delays, a welcome when you come in, special-day greetings and the terminal's general announcements.</span>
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
                    <span className="version-log-toggle-title">Sound Volumes</span>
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
                        <span className="settings-label-desc">Get a notification when a departure, arrival, delay, event or rank-up needs you while this tab is in the background.</span>
                        {notifyMessage && <span className="settings-label-desc" style={{ color: '#c0392b' }}>{notifyMessage}</span>}
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={notify} onClick={() => handleNotifyToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!notify} onClick={() => handleNotifyToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={imageIcon} />Graphics</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Globe Texture Quality</span>
                        <span className="settings-label-desc">Sharper globes take longer to load. Auto picks for your device. Applies next time you open the Home screen.</span>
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
                        <span className="settings-label-title">Globe Night Mode</span>
                        <span className="settings-label-desc">Day and night shading on the globe.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={globeNightMode} onClick={() => handleNightModeChange(true)}>On</OptionBtn>
                        <OptionBtn active={!globeNightMode} onClick={() => handleNightModeChange(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Globe Clouds</span>
                        <span className="settings-label-desc">Soft, slowly drifting clouds over the globe that fade as you zoom in.{localStorage.getItem(GLOBE_CLOUDS_KEY) === null && (savedGlobeQuality() || autoGlobeQuality()) === '2k' ? ' Off at first on the Standard globe; turn them on if you like.' : ''}</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={globeClouds} onClick={() => handleCloudsChange(true)}>On</OptionBtn>
                        <OptionBtn active={!globeClouds} onClick={() => handleCloudsChange(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Live Clouds</span>
                        <span className="settings-label-desc">Real cloud cover from a satellite picture updated every three hours. Needs Globe Clouds on and an internet connection.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={globeLiveClouds} onClick={() => handleLiveCloudsChange(true)}>On</OptionBtn>
                        <OptionBtn active={!globeLiveClouds} onClick={() => handleLiveCloudsChange(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Global Event Rings</span>
                        <span className="settings-label-desc">Green and red rings pulsing under cities with a Global Event on the globe.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={eventRings} onClick={() => handleEventRingsToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!eventRings} onClick={() => handleEventRingsToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Event Screen Tint</span>
                        <span className="settings-label-desc">Subtle gold or red tint when a positive or negative event is active.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={eventTint} onClick={() => handleEventTintToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!eventTint} onClick={() => handleEventTintToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Split-Flap Animation</span>
                        <span className="settings-label-desc">Animated flip tiles and mechanical sound on the Terminal Board.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={splitFlap} onClick={() => handleSplitFlapToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!splitFlap} onClick={() => handleSplitFlapToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Reduce Motion</span>
                        <span className="settings-label-desc">Stops pulsing and sliding animations, flip tiles and numbers rolling up. Starts out matching your computer's own setting.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={reduceMotionOn} onClick={() => handleReduceMotionToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!reduceMotionOn} onClick={() => handleReduceMotionToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Camera Flashes</span>
                        <span className="settings-label-desc">Soft camera flashes either side of the press conference each time you move on from a question. Never shown while motion is reduced.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={cameraFlashesOnState} onClick={() => handleCameraFlashesToggle(true)}>On</OptionBtn>
                        <OptionBtn active={!cameraFlashesOnState} onClick={() => handleCameraFlashesToggle(false)}>Off</OptionBtn>
                    </div>
                </div>
                {fullscreenSupported() && (
                    <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                        <div className="settings-label">
                            <span className="settings-label-title">Fullscreen</span>
                            <span className="settings-label-desc">Fill the whole screen. Press Esc to leave.</span>
                        </div>
                        <div className="settings-options">
                            <OptionBtn active={fullscreen} onClick={() => setFullscreen(true)}>On</OptionBtn>
                            <OptionBtn active={!fullscreen} onClick={() => setFullscreen(false)}>Off</OptionBtn>
                        </div>
                    </div>
                )}
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={rulerIcon} />Units</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Distance</span>
                        <span className="settings-label-desc">Show distances in miles or kilometres.</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={distanceUnit === 'mi'} onClick={() => handleDistanceUnit('mi')}>Miles</OptionBtn>
                        <OptionBtn active={distanceUnit === 'km'} onClick={() => handleDistanceUnit('km')}>Kilometres</OptionBtn>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Time</span>
                        <span className="settings-label-desc">Show times as 12-hour (02:46 pm) or 24-hour (14:46).</span>
                    </div>
                    <div className="settings-options">
                        <OptionBtn active={timeFormat === '12h'} onClick={() => handleTimeFormat('12h')}>12-hour</OptionBtn>
                        <OptionBtn active={timeFormat === '24h'} onClick={() => handleTimeFormat('24h')}>24-hour</OptionBtn>
                    </div>
                </div>
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={emailIcon} />Emails</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Profile Picture</span>
                        <span className="settings-label-desc">The picture beside your replies in Mail. Uploads are kept on this device only.</span>
                        {emailUploadError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>That picture couldn't be used. Try a JPG or PNG image.</span>}
                    </div>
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
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Job Title</span>
                        <span className="settings-label-desc">An optional line under your name when you sign a reply, such as "Head of Vibes".</span>
                    </div>
                    <div className="settings-name-input-row">
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={jobTitleInput}
                            maxLength={JOB_TITLE_MAX_LENGTH}
                            placeholder="None"
                            aria-label="Job title"
                            onChange={e => { setJobTitleInput(e.target.value); setJobTitleSaved(false) }}
                            onKeyDown={e => e.key === 'Enter' && handleJobTitleSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleJobTitleSave(); }}>
                            {jobTitleSaved ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Sign-Off</span>
                        <span className="settings-label-desc">How your replies end, above your name, such as "Best regards" or "Thanks".</span>
                    </div>
                    <div className="settings-name-input-row">
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={signOffInput}
                            maxLength={SIGN_OFF_MAX_LENGTH}
                            placeholder={DEFAULT_SIGN_OFF}
                            aria-label="Sign-off"
                            onChange={e => { setSignOffInput(e.target.value); setSignOffSaved(false) }}
                            onKeyDown={e => e.key === 'Enter' && handleSignOffSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleSignOffSave(); }}>
                            {signOffSaved ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
            </div>

            <div className="settings-section">
                <h2 className="settings-section-title"><SectionIcon src={phoneIcon} />Hyper-Link</h2>
                <div className="settings-row">
                    <div className="settings-label">
                        <span className="settings-label-title">Username</span>
                        <span className="settings-label-desc">The name on your Manager account's posts. Leave empty to use {defaultUsername()}.</span>
                    </div>
                    <div className="settings-name-input-row">
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={hlUsernameInput}
                            maxLength={USERNAME_MAX_LENGTH}
                            placeholder={defaultUsername()}
                            aria-label="Username"
                            onChange={e => { setHlUsernameInput(e.target.value); setHlSaved('') }}
                            onKeyDown={e => e.key === 'Enter' && handleHlUsernameSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleHlUsernameSave(); }}>
                            {hlSaved === 'username' ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">User Handle</span>
                        <span className="settings-label-desc">Letters, numbers and underscores. Leave empty to use @{defaultHandle(terminalName)}.</span>
                    </div>
                    <div className="settings-name-input-row">
                        <span className="settings-handle-at">@</span>
                        <input data-typing-sound
                            className="settings-name-input"
                            type="text"
                            value={hlHandleInput}
                            maxLength={HANDLE_MAX_LENGTH}
                            placeholder={defaultHandle(terminalName)}
                            aria-label="User handle"
                            onChange={e => { setHlHandleInput(cleanHandle(e.target.value)); setHlSaved('') }}
                            onKeyDown={e => e.key === 'Enter' && handleHlHandleSave()}
                        />
                        <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); handleHlHandleSave(); }}>
                            {hlSaved === 'handle' ? <>{savedCheckEl}Saved</> : 'Save'}
                        </button>
                    </div>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Profile Picture</span>
                        <span className="settings-label-desc">The picture on your Manager account's posts. Uploads are kept on this device only.</span>
                        {hlUploadError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>That picture couldn't be used. Try a JPG or PNG image.</span>}
                    </div>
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
            </div>

            <div className="settings-section">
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
                        <span className="settings-label-desc">Download your save as a JSON file to back it up or move to another device.</span>
                    </div>
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); onExportSave(); }}>Export</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
                    <div className="settings-label">
                        <span className="settings-label-title">Import Save</span>
                        <span className="settings-label-desc">Load a previously exported save file. This will overwrite your current save.</span>
                        {importError && <span className="settings-label-desc" style={{ color: '#c0392b' }}>{importError}</span>}
                    </div>
                    <input type="file" accept=".json" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImport} />
                    <button className="settings-save-btn" onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); fileInputRef.current.click(); }}>Import</button>
                </div>
                <div className="settings-row" style={{ borderTop: '1px solid #e8d8c8' }}>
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
                                style={{ background: confirmDeleteHover ? '#a93226' : '#c0392b' }}
                                onClick={() => { if (deleteGuard.tooSoon()) return; playClickSound2(); onDeleteSave(); }}
                            >
                                Confirm Delete
                            </button>
                            <button
                                className="settings-save-btn"
                                onMouseEnter={() => { playHoverSound(); setCancelHover(true) }}
                                onMouseLeave={() => setCancelHover(false)}
                                style={{ background: cancelHover ? '#666' : '#888' }}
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
                            style={{ background: deleteHover ? '#a93226' : '#c0392b' }}
                            onClick={() => { playClickSound2(); deleteGuard.shown(); setConfirmDelete(true); }}
                        >
                            Delete
                        </button>
                    )}
                </div>
            </div>

            <div className="settings-section">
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