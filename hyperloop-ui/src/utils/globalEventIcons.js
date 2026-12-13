// Each Global Event's icon (data/globalEvents.js), picked up from assets/globalEvents: a file named after the event's id
// (superstarConcert.png, transitStrikes.webp, ...) is used wherever that event is shown. An event without one simply shows
// no icon, so they can be added one at a time. See assets/globalEvents/README.md for the names.
const files = import.meta.glob('../assets/globalEvents/*.{png,webp,svg,jpg,jpeg}', { eager: true, import: 'default' })
const ICONS = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, ''), url]))

// The icon for an event type id (an event's `type`), or null
export const globalEventIcon = (type) => ICONS[type] || null
