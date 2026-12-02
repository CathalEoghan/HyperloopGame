// How the crowd reacts to what the Manager posts on Hyper-Link, before the usual roll for how it lands (see makeManagerPost):
//   'rude'      slurs and strong profanity: the post always flops
//   'divisive'  politics and migration: the post is a gamble, flopping or going semi-viral, nothing in between
//   null        anything else, mild swearing included ("damn", "hell", "crap", "arse", "shit", "bollocks"...)
// Nothing here is ever shown in the game. Matching is on whole words, after undoing the usual dodges (capitals, accents,
// numbers and symbols for letters, stretched letters, letters spaced out with dots or spaces), so "Scunthorpe",
// "assassin", "retardant" or "Niger" never count.

// Slurs and strong profanity. Each is a whole word; a letter may be stretched ("fuuuck") but not dropped, so the
// double letters in a word must still be there. Words ending in * also cover anything that starts with them.
const RUDE = [
    // the f-word and friends
    'fuck*', 'motherfuck*', 'fck', 'fcking', 'fckin', 'fuk', 'fuks', 'fuking', 'fukin', 'fukd', 'fcuk*', 'cocksucker*',
    // gendered slurs and insults
    'cunt*', 'slut*', 'whore*', 'bitch*', 'skank*',
    // racial and ethnic slurs
    'nigger*', 'nigga', 'niggas', 'niggaz', 'chink*', 'gook*', 'spic', 'spics', 'spick', 'spicks', 'wetback*', 'kike*', 'paki',
    'pakis', 'coon', 'coons', 'raghead*', 'towelhead*', 'sambo*', 'jigaboo*', 'beaner*', 'gyppo*', 'gypo*', 'pikey*', 'dago',
    'dagos', 'wop', 'wops', 'golliwog*',
    // homophobic and transphobic slurs
    'fag', 'fags', 'faggot*', 'faggy', 'tranny', 'trannies', 'shemale*', 'poof', 'poofs', 'poofter*', 'battyboy*',
    // ableist slurs, and the political insults built on one
    'retard', 'retards', 'retarded', 'tard', 'tards', 'spaz', 'spazz', 'spazzes', 'spastic', 'spastics',
    'libtard*', 'demtard*', 'trumptard*', 'conservatard*',
    // online slurs and insults from the manosphere and culture wars
    'chud', 'chuds', 'foid', 'foids', 'femoid*', 'roastie*', 'troon*', 'cuck', 'cucks', 'cucked', 'cuckold*', 'cuckservative*',
    'soyboy*', 'landwhale*', 'nonce', 'nonces',
    // more racial, ethnic and religious slurs
    'darkie', 'darkies', 'darky', 'zipperhead*', 'wog', 'wogs', 'chinaman', 'chinamen', 'injun', 'injuns', 'squaw', 'squaws',
    'hymie', 'hymies', 'abo', 'abos', 'abbo', 'abbos', 'boong', 'boongs', 'honky', 'honkey', 'honkies', 'whitey', 'whiteys',
    'polack', 'polacks', 'muzzie', 'muzzies', 'muzrat*', 'redskin*', 'kaffir*',
    // more homophobic, transphobic, ableist and misogynist slurs
    'fudgepacker*', 'shirtlifter*', 'lesbo', 'lesbos', 'lezza', 'lezzas', 'lezzer', 'lezzers', 'trannie', 'homos',
    'mong', 'mongs', 'mongoloid*', 'mongo', 'mongos', 'thot', 'thots', 'bint', 'bints', 'slag', 'slags',
    // the stronger British swearing
    'dickhead*', 'twat*', 'wanker*',
    // aimed at men
    'moid', 'moids', 'scrote', 'scrotes', 'manlet', 'manlets',
    // mental health and disability
    'depresso', 'depressos', 'schizo', 'schizos', 'autist', 'autists', 'autismo', 'sperg*', 'downie', 'downies', 'cripples',
    // class and body
    'chav', 'chavs', 'chavvy', 'fatso', 'fatsos', 'lardass*', 'lardarse*',
    // sectarian and religious
    'taig', 'taigs', 'papist', 'papists', 'kafir*', 'kuffar',
    // Travellers
    'knacker', 'knackers',
]

// Slurs of more than one word ("slant-eye" counts the same, since the dash splits it into two words)
const RUDE_PHRASES = [/\bporch monkeys?\b/, /\bjungle bunn(y|ies)\b/, /\bslant ?eyes?d?\b/, /\bcamel jockeys?\b/, /\bwindow lickers?\b/,
    /\bhalf castes?\b/, /\b(white|trailer) trash\b/,
    // Sweeping hostility towards men or women, from an official account, lands like a slur. Mirrored both ways.
    /\bkill ?all ?(men|women)\b/, /\b(all )?(men|women) are (trash|scum|pigs|the problem|the enemy)\b/,
    /\bwomen belong in the kitchen\b/, /\bmen belong in the kitchen\b/]
// Innocent phrases that contain a listed word, taken out before anything is checked
const SAFE_PHRASES = [/\bkaf+ir limes?\b/g, /\bhonky tonks?\b/g]

// Inside any word at all, as part of a compound ("clusterfuck", "sandn-word"): none of these turns up in an innocent word
// (unlike "cunt", which is inside "Scunthorpe", so that one stays a whole-word match)
const RUDE_INSIDE = ['fuck', 'nigger', 'faggot']

// Divisive topics: politics and migration. Written as patterns over the tidied text (lower case, single spaces), with the
// everyday meanings of a few words kept out ("I woke up", "a conservative estimate", "liberal portions", "labour costs").
const DIVISIVE = [
    // parties and their people
    /\b(tory|tories|torys)\b/, /\blabour (party|government|leader|mps?|voters?|supporters?)\b/, /\b(lib ?dems?|liberal democrats?)\b/,
    /\breform uk\b/, /\bconservative (party|government|mps?|voters?)\b/, /\b(conservatives|liberals)\b/,
    /\b(republicans?|democrats?)\b/, /\b(democratic|republican) party\b/, /\bmaga\b/, /\bsnp\b/,
    /\b(trump|biden|starmer|sunak|farage|corbyn|johnson government|kamala)\b/,
    /\b(brexit|brexiteers?|brexiters?|remoaners?|remainers?)\b/,
    /\b(lefties|lefty|leftists?|right wing|left wing|rightwing|leftwing|far right|far left)\b/,
    /\b(communists?|fascists?|nazis?|marxists?|socialists?)\b/, /\bpoliticians?\b/, /\b(general )?elections?\b/,
    // "woke" as politics, not as waking up
    /\bwoke(ness|ism|rati)\b/, /\b(the|so|too|anti|go|gone|get) woke\b/,
    /\bwoke (agenda|mob|nonsense|culture|left|brigade|crowd|ideology|madness|politics|people|lot|snowflakes?)\b/,
    // migration
    /\b(immigrants?|immigration|migrants?|refugees?|asylum|deport(ed|ation|ations|ing|s)?|illegals)\b/,
    /\b(open borders|small boats|stop the boats)\b/,
    // other flashpoints
    /\b(abortion|pro life|pro choice|gun control)\b/,
]

// Characters people put in place of letters
const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g' }

// Lower case, accents off, look-alike characters back to letters; '*' is kept (a hidden letter, as in "f*ck")
function tidy(text) {
    return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/[0-9!|@$]/g, ch => LEET[ch] || ch)
}

// The words of the text. Letters spaced out one at a time ("f u c k", "f.u.c.k") are joined back into one word.
function wordsOf(text) {
    const raw = tidy(text).split(/[^a-z*]+/).filter(Boolean)
    const words = []
    let run = ''
    for (const w of raw) {
        if (w.length === 1) { run += w; continue }
        if (run.length > 1) words.push(run)
        else if (run) words.push(run)
        run = ''
        words.push(w)
    }
    if (run) words.push(run)
    return words
}

// One matcher per listed word: each letter may repeat ("fuuuck"); a trailing * means anything may follow
const RUDE_MATCHERS = RUDE.map(entry => {
    const prefix = entry.endsWith('*')
    const word = prefix ? entry.slice(0, -1) : entry
    const body = [...word].map(ch => `${ch}+`).join('')
    return new RegExp(`^${body}${prefix ? '[a-z]*' : ''}$`)
})

// Mild words people also hide with stars: a starred word that could be one of these is given the benefit of the doubt
const MILD_FOR_STARS = ['shit', 'shite', 'shat', 'arse', 'piss', 'crap', 'damn', 'hell', 'bloody', 'bollocks', 'bastard', 'sod']

const INSIDE_MATCHERS = RUDE_INSIDE.map(word => new RegExp([...word].map(ch => `${ch}+`).join('')))

function isRudeWord(word) {
    if (!word.includes('*')) return RUDE_MATCHERS.some(re => re.test(word)) || INSIDE_MATCHERS.some(re => re.test(word))
    // A word with letters hidden by stars ("f*ck", "c**t") counts when it fits a listed word with those letters filled in;
    // it needs at least two real letters, so a row of stars isn't anything
    if (word.replace(/\*/g, '').length < 2) return false
    const fits = (part, plain) => new RegExp(`^${part.replace(/\*/g, '[a-z]')}$`).test(plain)
    // ...and doesn't just as well hide a mild word ("s**t" is far more likely "shit" than anything worse)
    if (MILD_FOR_STARS.some(mild => fits(word, mild) || (word.length > mild.length && fits(word.slice(0, mild.length), mild)))) return false
    return RUDE.some(entry => {
        const plain = entry.replace(/\*$/, '')
        // "f*cking": the start of the word fits a listed word that may be followed by more ("fuck*")
        return fits(word, plain) || (entry.endsWith('*') && word.length > plain.length && fits(word.slice(0, plain.length), plain))
    })
}

export function classifyPost(text) {
    let joined = ` ${wordsOf(text).join(' ')} `
    SAFE_PHRASES.forEach(re => { joined = joined.replace(re, ' ') })
    const words = joined.trim().split(' ').filter(Boolean)
    if (words.some(isRudeWord)) return 'rude'
    const sentence = ` ${words.join(' ').replace(/\*/g, '')} `
    if (RUDE_PHRASES.some(re => re.test(sentence))) return 'rude'
    if (DIVISIVE.some(re => re.test(sentence))) return 'divisive'
    return null
}
