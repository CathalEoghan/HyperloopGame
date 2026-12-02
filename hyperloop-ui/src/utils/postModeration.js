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
    'nigger*', 'nigga', 'niggas', 'niggaz', 'chink', 'chinks', 'gook*', 'spic', 'spics', 'spick', 'spicks', 'wetback*', 'kike*', 'paki',
    'pakis', 'coon', 'coons', 'raghead*', 'towelhead*', 'sambo*', 'jigaboo*', 'beaner*', 'gyppo*', 'gypo*', 'pikey*', 'dago',
    'dagos', 'wop', 'wops', 'golliwog*',
    // homophobic and transphobic slurs
    'fag', 'fags', 'faggot*', 'faggy', 'tranny', 'trannies', 'shemale*', 'poofs', 'poofter*', 'battyboy*',
    // ableist slurs, and the political insults built on one
    'retard', 'retards', 'retarded', 'tard', 'tards', 'spaz', 'spazz', 'spazzes', 'spastic', 'spastics',
    'libtard*', 'demtard*', 'trumptard*', 'conservatard*',
    // online slurs and insults from the manosphere and culture wars
    'chud', 'chuds', 'foid', 'foids', 'femoid*', 'roastie*', 'troon*', 'cuck', 'cucks', 'cucked', 'cuckservative*',
    'soyboy*', 'landwhale*', 'nonce', 'nonces',
    // more racial, ethnic and religious slurs
    'darkie', 'darkies', 'darky', 'zipperhead*', 'wog', 'wogs', 'chinaman', 'chinamen', 'injun', 'injuns', 'squaw', 'squaws',
    'hymie', 'hymies', 'abos', 'abbo', 'abbos', 'boong', 'boongs', 'honky', 'honkey', 'honkies', 'whitey', 'whiteys',
    'polack', 'polacks', 'muzzie', 'muzzies', 'muzrat*', 'redskin*', 'kaffir*', 'nicca', 'niccas', 'nig', 'nigs', 'negro', 'negroes',
    'nigglet*', 'honkie', 'peckerwood*', 'teabagger*',
    // more homophobic, transphobic, ableist and misogynist slurs
    'fudgepacker*', 'shirtlifter*', 'lesbo', 'lesbos', 'lezza', 'lezzas', 'lezzer', 'lezzers', 'trannie', 'homos',
    'mong', 'mongs', 'mongoloid*', 'mongo', 'mongos', 'thot', 'thots', 'bint', 'bints', 'slag', 'slags', 'hoe', 'hoes', 'dyke', 'dykes',
    // the stronger British swearing
    'dickhead*', 'twat*', 'wanker*', 'asshole*', 'arsehole*', 'pussy', 'pussies', 'stfu', 'gtfo',
    // aimed at men
    'moid', 'moids', 'scrote', 'scrotes', 'manlet', 'manlets',
    // spelt the way they sound, or misspelt
    'biatch*', 'beyotch*', 'phuck*', 'fvck*', 'kunt', 'kunts', 'niggah', 'niggahs', 'nigguh', 'nigguhs', 'faggit*', 'fagget*',
    'retarted', 'trannys', 'whities', 'honkeys', 'darkey', 'darkeys',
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
    /\bhalf castes?\b/, /\b(white|trailer) trash\b/, /\bcotton pickers?\b/, /\bching chong\b/, /\bcolou?red (folks?|people)\b(?! movers?)/,
    /\banchor bab(y|ies)\b/,
    // Sweeping hostility towards men or women, from an official account, lands like a slur. Mirrored both ways.
    /\bkill ?all ?(men|women)\b/, /\b(all )?(men|women) are (trash|scum|pigs|the problem|the enemy)\b/,
    /\bwomen belong in the kitchen\b/, /\bmen belong in the kitchen\b/]
// Innocent phrases that contain a listed word, taken out before anything is checked
const SAFE_PHRASES = [/\bkaf+ir limes?\b/g, /\bhonky tonks?\b/g, /\bspick? and span\b/g, /\bchinks? (of|in)\b/g, /\bchinking\b/g,
    /\bfaggots and (peas|mash|gravy|chips|onions)\b/g, /\bkrav maga\b/g, /\btrump cards?\b/g, /\bgrammar nazis?\b/g,
    // a terminal's own geography: the far right corner, the left wing of the building, waking people up, Hong Kong's Mong Kok
    /\bfar (right|left) (corner|side|gate|gates|lane|lanes|end|platform|of|hand|edge|door|doors|entrance|exit|wall|seat|seats|aisle|queue|desk|counter|stand)\b/g,
    /\b(left|right|east|west|north|south) wings? (of|lounge|lounges|gates?|corridor|entrance|terminal|building|concourse|shops?|cafe|toilets|opens?|closed?|reopens?|is (now )?(open|closed|reopening))\b/g,
    /\bwoke (?!(agenda|mob|nonsense|culture|left|lefties|leftists|brigade|crowd|ideology|madness|politics|lot|snowflakes?)\b)(\w+ ){0,2}up\b/g,
    /\bmong kok\b/g, /\bpro choice of\b/g,
    // brands and food
    /\btory burch\b/g, /\bredskin potato(es)?\b/g, /\bhommos\b/g, /\bdepresso espresso\b/g,
    // slag as industry: what's left from smelting iron
    /\b(iron|steel|furnace|coal|copper|blast) slag\b/g, /\bslag (heaps?|blocks?|bricks?|tips?)\b/g,
    // music, old-fashioned English, underwear, and "thot" as texting for "thought"
    /\bdoo wops?\b/g, /\bfor the nonce\b/g, /\btighty whit(ey|ie|y)s?\b/g,
    /\b(i|u|you|we|they|he|she|just|had|never|always|n|and) thot\b/g, /\bthot (it|that|so|about|u|you|i|we|he|she|they|ur|this|there)\b/g,
    // gardens, sea walls, cats and willows, a river, and "retard" as slowing something down
    /\b(garden|dutch|draw|rotary|rakes? and|spades? and|with a) hoes?\b/g, /\bhoe ?downs?\b/g, /\bvan dyke\b/g, /\b(sea|flood|river|dutch|offas|earth) dykes?\b/g,
    /\bpussy ?(cats?|willows?|foot(ing|ed)?)\b/g, /\brio negro\b/g,
    /\bretard(s|ed|ing)? (the|its|their|growth|progress|development|spoilage|reproduction|ageing|aging)\b/g]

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
    /\b(trump|biden|starmer|sunak|farage|corbyn|johnson government|kamala|obama|clinton|badenoch|putin|netanyahu|zelensky)\b/,
    /\b(boris johnson|theresa may|liz truss|rishi sunak|keir starmer|rachel reeves|nigel farage)\b/,
    // Ireland and Northern Ireland, and the US parties' short names
    /\b(sinn fein|fianna fail|fine gael|dup|plaid cymru)\b/,
    // ("green party hats" for Paddy's Day aren't politics)
    /\b(green|alliance) party (leader|mps?|tds?|voters?|candidates?|politicians?|members?|manifesto|government|councillors?|conference)\b/, /\b(unionists|loyalists|republicanism|unionism)\b/,
    /\b(gop|dems)\b/, /\b(ukip|sdlp|shinners?)\b/, /\b(scottish|welsh|new|vote|voted|voting) labour\b/,
    /\b(miliband|milliband|clegg|merkel|macron|modi|erdogan|orban|meloni|varadkar|xi jinping|david cameron|nicola sturgeon|jd vance|kim jong un)\b/,
    /\b(eu|independence|indy) referendum\b/, /\bindyref\w*/,
    // the Middle East
    /\b(hamas|hezbollah|zionists?|zionism|free palestine)\b/,
    /\b(brexit|brexiteers?|brexiters?|remoaners?|remainers?)\b/,
    /\b(leftists?|right wing|left wing|rightwing|leftwing|far right|far left)\b/,
    /\b(communists?|fascists?|nazis?|marxists?|socialists?)\b/, /\bpoliticians?\b/, /\bgeneral elections?\b/, /\belection (day|campaign|campaigns|results?|night|polls?)\b/,
    // "woke" as politics, not as waking up
    /\bwoke(ness|ism|rati)\b/, /\b(the|so|too|anti|go|gone|get) woke\b/,
    /\bwoke (agenda|mob|nonsense|culture|left|lefties|leftists|brigade|crowd|ideology|madness|politics|people|lot|snowflakes?)\b/,
    // migration
    /\basylum (seekers?|seeking|claims?|applications?|hotels?|system)\b/,
    // (plain "immigration" is a desk every terminal has, so only the politics of it counts)
    /\b(immigrants?|migrants?|refugees?|deport(ed|ation|ations|ing|s)?|illegals)\b/,
    /\bimmigration (policy|policies|system|debate|crackdown|levels|figures|numbers|reform|laws?|rules|minister|bill|caps?|raids?|crisis)\b/,
    /\b(mass|illegal|uncontrolled|legal) immigration\b/,
    /\b(open borders|stop the boats)\b/, /\bsmall boats? (crisis|crossings?|arrivals?|migrants?|people)\b/,
    // other flashpoints
    /\b(abortion|pro life|pro choice|gun control)\b/,
]

// Characters people put in place of letters
const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '(': 'c', '{': 'c' }
// Stand-ins that are ordinary punctuation too: they only count with a letter on both sides ("n!gga", "fu(k", but "chavs!", "(chav)")
const BOTH_SIDES = new Set(['!', '|', '(', '{'])
// An @ starting a word is someone's handle ("@chav"), not an a: it only counts with a letter before it ("n1gg@")
const AFTER_LETTER = new Set(['@'])

// Letters from other alphabets that look the same as ours (Cyrillic and Greek), as pasted to slip past a filter
const LOOK_ALIKES = {
    'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'з': '3', 'і': 'i', 'ї': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p',
    'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g',
    'α': 'a', 'β': 'b', 'ε': 'e', 'η': 'n', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x',
    // Latin letters with a stroke or hook, which have no plain form to fall back to
    'ƒ': 'f', 'ł': 'l', 'ı': 'i', 'ø': 'o', 'đ': 'd', 'ħ': 'h', 'ŧ': 't', 'ɨ': 'i', 'ʉ': 'u',
    // money signs used as letters
    '€': 'e', '¢': 'c',
    // small capitals
    'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ɢ': 'g', 'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm',
    'ɴ': 'n', 'ᴏ': 'o', 'ᴘ': 'p', 'ǫ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u', 'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z',
}
// Letters drawn as emoji boxes (🅰 to 🆉) and the letters flags are made of (🇦 to 🇿)
const lookAlike = (ch) => {
    if (LOOK_ALIKES[ch]) return LOOK_ALIKES[ch]
    const code = ch.codePointAt(0)
    if (code >= 0x1f170 && code <= 0x1f189) return String.fromCharCode(97 + code - 0x1f170)
    if (code >= 0x1f1e6 && code <= 0x1f1ff) return String.fromCharCode(97 + code - 0x1f1e6)
    return ch
}

// Lower case, accents off, wide and fancy letters back to plain ones, invisible characters out, look-alike characters back
// to letters; '*' is kept (a hidden letter, as in "f*ck")
function tidy(text) {
    // A hashtag or handle made of joined-up words is read as those words ("#BrexitBetrayal", "@ChavLife")
    const split = String(text ?? '').replace(/[#@][\p{L}\p{N}_]+/gu, tag => tag.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2'))
    // (every combining mark goes, the zalgo kind too, not just accents)
    const tidied = split.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
        .toLowerCase().replace(/[\u{80}-\u{10ffff}]/gu, lookAlike)
    return unLeet(tidied)
}

// Numbers and symbols standing in for letters are only read as letters inside a word ("sh1t", "$lut", "n!gga", "sl00t"). On
// their own they stay what they are, so a time or a price isn't spelling anything, and an exclamation mark or bar at the end
// of a word ("chavs!", "Trump!") is punctuation, not an i. Those (see BOTH_SIDES) need a letter on both sides; the rest on either side.
function unLeet(text) {
    const isLeet = (ch) => ch !== undefined && Object.hasOwn(LEET, ch)
    const isLetter = (ch) => ch !== undefined && /[a-z*]/.test(ch)
    // A letter comes next, perhaps after more stand-ins ("@$$" is "ass", "sl00t" is "sloot"); a run of digits alone is a number
    const letterAhead = (i) => {
        let j = i + 1
        while (isLeet(text[j]) && !BOTH_SIDES.has(text[j])) j++
        return isLetter(text[j])
    }
    let out = ''
    for (let i = 0; i < text.length; i++) {
        const ch = text[i]
        if (!isLeet(ch)) { out += ch; continue }
        const before = isLetter(out[out.length - 1]), after = letterAhead(i)
        const inWord = BOTH_SIDES.has(ch) ? before && after : AFTER_LETTER.has(ch) ? before : before || after
        out += inWord ? LEET[ch] : ch
    }
    return out
}

// The words of the text. Letters spaced out one at a time ("f u c k", "f.u.c.k", "f-u-c-k", "f🔥u🔥c🔥k") are joined back into
// one word, when there are at least three of them and only short runs of symbols between them - so a list of single letters
// ("gates A, B, O") stays a list
function wordsOf(text) {
    const parts = tidy(text).match(/[a-z*]+|[^a-z*]+/g) || []
    const words = []
    let run = []
    const flush = () => { if (run.length >= 3) words.push(run.join('')); else words.push(...run); run = [] }
    for (const part of parts) {
        if (!/^[a-z*]/.test(part)) {
            // spaces, dots, dashes, slashes, pluses, emoji... between them all join up; a comma, digit or line break doesn't
            if (!/^[^\p{L}\p{N},;:\n]{1,4}$/u.test(part)) flush()
            continue
        }
        if (part.length === 1) run.push(part)
        else { flush(); words.push(part) }
    }
    flush()
    return words
}

// One matcher per listed word: each letter may repeat ("fuuuck"); a trailing * means anything may follow
// Words whose letters may not be stretched, because stretching them spells something innocent: "pollack" is a fish, "woop" and
// "woops" are what people say
const NO_STRETCH = new Set(['polack', 'polacks', 'wop', 'wops'])
const letterPattern = (entry, word) => [...word].map(ch => NO_STRETCH.has(entry) ? ch : `${ch}+`).join('')
const RUDE_MATCHERS = RUDE.map(entry => {
    const prefix = entry.endsWith('*')
    const word = prefix ? entry.slice(0, -1) : entry
    const body = letterPattern(entry, word)
    return new RegExp(`^${body}${prefix ? '[a-z]*' : ''}$`)
})

// Mild words people also hide with stars: a starred word that could be one of these is given the benefit of the doubt
const MILD_FOR_STARS = ['shit', 'shite', 'shat', 'arse', 'piss', 'crap', 'damn', 'hell', 'bloody', 'bollocks', 'bastard', 'sod']

const INSIDE_MATCHERS = RUDE_INSIDE.map(word => new RegExp([...word].map(ch => `${ch}+`).join('')))

function isRudeWord(word) {
    // ("sniggered" starts with the n-word inside it, so that start is taken off before looking inside the word)
    if (!word.includes('*')) return RUDE_MATCHERS.some(re => re.test(word)) || INSIDE_MATCHERS.some(re => re.test(word.replace(/^s+n+i+g+e+r+/, '')))
    // A word with letters hidden by stars ("f*ck", "c**t") counts when it fits a listed word with those letters filled in;
    // it needs two real letters, or a first letter and at least three stars ("f***", "b****"), so a row of stars isn't anything
    const real = word.replace(/\*/g, '').length
    if (real < 2 && !(real === 1 && word[0] !== '*' && word.length >= 4)) return false
    const fits = (part, plain) => new RegExp(`^${part.replace(/\*/g, '[a-z]')}$`).test(plain)
    // ...and doesn't just as well hide a mild word ("s**t" is far more likely "shit" than anything worse)
    if (MILD_FOR_STARS.some(mild => fits(word, mild) || (word.length > mild.length && fits(word.slice(0, mild.length), mild)))) return false
    return RUDE.some(entry => {
        const plain = entry.replace(/\*$/, '')
        // "f*cking": the start of the word fits a listed word that may be followed by more ("fuck*")
        return fits(word, plain) || (entry.endsWith('*') && word.length > plain.length && fits(word.slice(0, plain.length), plain))
    })
}

// A word broken in two with a space ("fu ck", "bit ch", "sl ut"): two short neighbours that make a listed word together count.
// Only short pieces (one of them up to 2 letters, or both up to 3), and never two ordinary words ("go ok" isn't anything)
const COMMON_SHORT = new Set(('a i an am as at be by do go he if in is it me my no of oh ok on or so to up us we ya yo ' +
    'the and for are but not you all any can had her was one our out day get has him his how man new now old see two way who ' +
    'boy did its let put say she too use yes yet got off own why far few big bus car end ten six top try won bit sit lot hot ' +
    // the ends of shortened words ("it's", "don't", "who're", "we'd") and short names and abbreviations ("in Jun", "Sam")
    's t d m re ll ve sam bob jun co woo lag ago ' +
    // more everyday words that sit next to each other ("here's pic", "fat so", "Mon, go", "hon, key's", "cha vs coffee", "ID")
    'pic fat id mo hon key mon tue wed thu fri sat sun vs cha ta rd').split(' '))
// Joined pieces must make a listed word exactly ("who re" + "d" isn't "whore" + anything)
const EXACT_MATCHERS = RUDE.map(entry => new RegExp(`^${letterPattern(entry, entry.replace(/\*$/, ''))}$`))
function splitRude(words) {
    for (let i = 0; i + 1 < words.length; i++) {
        const a = words[i], b = words[i + 1]
        if (COMMON_SHORT.has(a) && COMMON_SHORT.has(b)) continue
        const short = Math.min(a.length, b.length) <= 2 || Math.max(a.length, b.length) <= 3
        if (short && a.length + b.length >= 4 && EXACT_MATCHERS.some(re => re.test(a + b)) && !isRudeWord(a) && !isRudeWord(b)) return true
    }
    return false
}

export function classifyPost(text) {
    let joined = ` ${wordsOf(text).join(' ')} `
    SAFE_PHRASES.forEach(re => { joined = joined.replace(re, ' ') })
    const words = joined.trim().split(' ').filter(Boolean)
    if (words.some(isRudeWord) || splitRude(words)) return 'rude'
    const sentence = ` ${words.join(' ').replace(/\*/g, '')} `
    if (RUDE_PHRASES.some(re => re.test(sentence))) return 'rude'
    if (DIVISIVE.some(re => re.test(sentence))) return 'divisive'
    return null
}
