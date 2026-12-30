// The Settings search box. A plain "does the text contain what was typed" missed a lot: "color blind" (the game spells it
// Colour-Blind), "dark", "font size", "volume", "keybinds", and it matched every switch for "on" or "off". So both sides
// are tidied the same way (lower case, accents and hyphens gone, American spellings made British), the words can come
// in any order, and each row has a few extra words people might search for instead of its name.

import { AMERICAN_TO_BRITISH } from './search.js'

export function normaliseSearch(text) {
    return String(text || '')
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .split(' ')
        .map(w => AMERICAN_TO_BRITISH[w] || w)
        .join(' ')
}

// Extra words for each row, by its title. Only words someone might type instead of the name - the row's own title and
// description are searched anyway.
export const SETTINGS_KEYWORDS = {
    'Terminal Name': 'rename station',
    'Manager Name': 'player my name',
    'Birthday': 'birth date age',
    'Auto-Claim Rank-Ups': 'automatic level up rank up popup',
    'Sounds': 'audio volume mute sfx sound effects music',
    'Sounds in Background': 'audio mute tab hidden minimised',
    'Station Announcements': 'voice tannoy pa announcer',
    'Announcer Voice': 'voice tannoy pa',
    'Announcer': 'voice tannoy pa',
    'Browser Notifications': 'alerts push notify',
    'All Pop-Ups': 'popups toasts notifications alerts banners quiet disable hide recording streaming',
    'Achievement Pop-Ups': 'popups toasts notifications alerts',
    'Hyper-Link Pop-Ups': 'popups toasts notifications alerts post social',
    'Terminal Event Pop-Ups': 'popups toasts notifications alerts events positive negative modal',
    'Global Event Pop-Ups': 'popups toasts notifications alerts',
    'Email Pop-Ups': 'popups toasts notifications alerts inbox mail',
    'Globe Texture Quality': 'graphics resolution performance fps lag slow 4k 8k 16k',
    'Globe Night Mode': 'dark night side city lights',
    'Globe Clouds': 'weather',
    'Live Clouds': 'weather real time',
    'Global Event Rings': 'circles markers',
    'Idle Globe Spin': 'rotate rotation auto spin',
    'Split-Flap Animation': 'departure board flip',
    'Fullscreen': 'full screen f11 window',
    'Text Size': 'font size bigger larger smaller zoom scale readability accessibility',
    'Reduce Motion': 'animations motion sickness accessibility',
    'Colour-Blind Friendly': 'colourblind colour blindness deuteranopia protanopia tritanopia accessibility',
    'Camera Flashes': 'flash photosensitive epilepsy strobe accessibility',
    'Event Screen Glow': 'colour overlay tint vignette edge red green blue events delays',
    'Distance': 'units miles kilometres km metric imperial',
    'Time': 'clock 12 hour 24 hour am pm format',
    'Profile Picture': 'avatar photo pfp',
    'Username': 'hyper link hyperlink social',
    'User Handle': 'hyper link hyperlink social',
    'Export Save': 'backup download',
    'Import Save': 'restore load upload backup',
    'Reset Settings': 'default defaults',
    'Delete Save': 'reset progress start over new game wipe restart',
    'Game Guide': 'help tutorial how to play',
    'Keyboard Shortcuts': 'hotkeys keybinds keys controls',
    'Report a Bug': 'feedback issue problem contact',
    'Credits': 'attribution licences thanks',
    'Legal & Privacy': 'privacy policy terms cookies gdpr data',
}

// Everything a row can be found by: its text (the On/Off on its switch left out, or "on" would find every row) and its
// extra words, tidied
export function rowSearchText(row) {
    // The title's own words: some titles have a small Reset button inside them, whose text isn't part of the name
    const titleEl = row.querySelector?.('.settings-label-title')
    const title = titleEl ? [...titleEl.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : ''
    let text = ''
    const walk = node => {
        if (node.nodeType === 3) text += ' ' + node.textContent
        else if (node.nodeType === 1 && !node.classList?.contains('settings-switch-state')) node.childNodes.forEach(walk)
    }
    walk(row)
    return normaliseSearch(text + ' ' + (SETTINGS_KEYWORDS[title] || ''))
}

// Whether tidied text matches what was typed: every word typed is the start of a word in it, in any order ("notif" finds
// Browser Notifications; "on" no longer finds everything with "on" somewhere inside a word). Words run together
// ("colourblind", "fullscreen") also match the same words written apart, and the other way round.
export function searchMatches(haystack, query) {
    const q = normaliseSearch(query)
    if (!q) return true
    const words = haystack.split(' ')
    if (q.split(' ').every(w => words.some(h => h.startsWith(w)))) return true
    const compact = q.replace(/ /g, '')
    return compact.length >= 5 && haystack.replace(/ /g, '').includes(compact)
}
