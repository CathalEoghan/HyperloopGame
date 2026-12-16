// Shared by every name and short text the player types (terminal and manager names, development names, the Hyper-Link
// name and posts, the email sign-off and job title).
//
// Characters that show as nothing, or that change the direction of the text around them: zero-width spaces and marks,
// the right-to-left and left-to-right overrides and isolates, the soft hyphen and the byte-order mark. A name made only
// of these looked filled in but showed blank, and an override turned the rest of the ticker line round. The two joiners
// (U+200C, U+200D) stay: emoji such as 👩‍💻 and some scripts are built with them.
const INVISIBLE = /[­؜᠎​‎‏‪-‮⁠-⁤⁦-⁩﻿]/g
// What's left when nothing in a text can be seen: only joiners and emoji variation selectors
const NOTHING_VISIBLE = /^[\s‌‍︀-️]*$/

export function dropInvisible(text) {
    return String(text ?? '').replace(INVISIBLE, '')
}

// One line: control characters and invisible ones out, runs of spaces made one, trimmed. '' if nothing visible is left.
export function tidyLine(raw) {
    const text = dropInvisible(raw).replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim()
    return NOTHING_VISIBLE.test(text) ? '' : text
}

// Cut to `max` characters (as the inputs count them) without splitting an emoji or other two-part character in half,
// which left a broken "?" box at the end
export function cutText(text, max) {
    let cut = String(text ?? '').slice(0, max)
    if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1)
    return cut.trim()
}
