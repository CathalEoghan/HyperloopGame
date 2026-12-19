import { reduceMotion } from './reduceMotion.js'

// The "Camera Flashes" setting: the soft flashes at the press conference as the player moves on from each question (components/PressMeeting.jsx).
// On unless switched off in Settings, and never while Reduce Motion is on. Kept gentle whatever the setting (see
// CameraFlashes there): two small, soft glints at the popup's edge, well under three a second, never a full-screen flash.
const KEY = 'cameraFlashes'

export function cameraFlashesSetting() {
    try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}
export function setCameraFlashes(on) {
    try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* storage blocked: stays as it was for this visit */ }
}
// Whether to show them right now
export const cameraFlashesOn = () => cameraFlashesSetting() && !reduceMotion()
