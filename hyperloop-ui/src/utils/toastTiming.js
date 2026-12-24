// How long a toast (components/AchievementToast.jsx) stays up: long enough to read. A short achievement ("Globetrotter" and
// a line) keeps the old 4.5 seconds; a long announcement ("People travelling to the Grand Prix in Monaco are flocking to
// your loops!" and its income line) gets more - a second for every 20 characters past the first 60, up to 10 seconds. It
// used to be 4.5 seconds for everything, and a long one was gone before it could be read.
const SHOW_MS = 4500
const MAX_SHOW_MS = 10000
export function toastShowMs(toast) {
    const chars = String(toast?.title ?? '').length + String(toast?.subtitle ?? '').length
    return Math.min(MAX_SHOW_MS, SHOW_MS + Math.max(0, chars - 60) * 50)
}
// With the mouse over a toast it waits; once the mouse leaves, it gives this long to finish reading
export const TOAST_AFTER_HOVER_MS = 2000
