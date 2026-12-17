# Everything the announcer can say: the sentences its pieces are cut from, delays, special-day wishes, and how cities
# are pronounced where the voices get them wrong.
# record.py records them; hyperloop-ui/src/utils/announcerScript.js asks for them by id, and announcer.test.js checks
# every one it can ask for exists.

# The wishes are the same lines as the ticker's (utils/hyperLinkEngine.js specialDayWishes), keyed by their text
WISHES = [
    "a happy St. Patrick's Day!", 'a happy Pancake Day!', 'a safe and happy Bonfire Night!', 'a happy Thanksgiving!',
    'a very happy Diwali!', 'a happy Lunar New Year!', 'a lucky Friday the 13th!', 'a happy Halloween!',
    'a happy holiday season!', 'a happy New Year!', "a happy Valentine's Day!", 'a happy Fourth of July!',
    'a happy Easter!', 'a blessed Ramadan!', 'a happy Eid!',
]
WISH_SPOKEN = {'a lucky Friday the 13th!': 'a lucky Friday the thirteenth!', "a happy St. Patrick's Day!": "a happy Saint Patrick's Day!"}

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
        'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = {20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty'}
def number_words(n):
    if n < 20: return ONES[n]
    t, o = divmod(n, 10)
    return TENS[t * 10] + ('' if o == 0 else '-' + ONES[o])
# How each city should sound where the voices' own reading is wrong: (British, American); one string for both
FIXES = {
    'Gdańsk': ('ɡədˈansk', 'ɡədˈɑːnsk'), 'Tbilisi': 'təbɪlˈiːsi', 'Lviv': 'ləvˈiːv', 'Phuket': 'puːkˈɛt', 'Nice': 'nˈiːs',
    'Ho Chi Minh City': ('hˈəʊ tʃˈiː mˈɪn sˈɪti', 'hˈoʊ tʃˈiː mˈɪn sˈɪɾi'),
    'Marrakech': ('mˌaɹəkˈɛʃ', 'mˌæɹəkˈɛʃ'), 'Medellín': 'mˌɛdəjˈiːn', 'Cancún': ('kankˈuːn', 'kænkˈuːn'),
    'Busan': ('bˈuːsan', 'bˈuːsɑːn'), 'Daegu': 'dˈeɪɡuː', 'Daejeon': ('dˈeɪdʒɒn', 'dˈeɪdʒɑːn'),
    'Belo Horizonte': ('bˈɛləʊ ˌɒɹiːzˈɒntʃi', 'bˈɛloʊ ˌɔːɹiːzˈɑːntʃi'), 'Recife': 'hɛsˈiːfi',
    'Fortaleza': ('fˌɔːtəlˈeɪzə', 'fˌɔːɹtəlˈeɪzə'), 'Hilo': ('hˈiːləʊ', 'hˈiːloʊ'), 'Hallstatt': ('hˈalʃtat', 'hˈɑːlʃtɑːt'),
    'Windhoek': 'vˈɪnthʊk', 'Wrocław': ('vɹˈɒtswɑːf', 'vɹˈɑːtswɑːf'), 'Chișinău': 'kˌiːʃiːnˈaʊ',
    "N'Djamena": 'ˌɛndʒəmˈeɪnə', 'Ibadan': 'iːbˈɑːdən', 'Abuja': 'ɐbˈuːdʒə', 'Kumasi': 'kuːmˈɑːsi',
    'Maputo': ('mɐpˈuːtəʊ', 'mɐpˈuːɾoʊ'), 'Fukuoka': ('fˌuːkuːˈəʊkə', 'fˌuːkuːˈoʊkə'), 'Puebla': 'pwˈɛblə',
    "Xi'an": 'ʃiːˈɑːn', 'Chongqing': ('tʃˌɒŋtʃˈɪŋ', 'tʃˌɔːŋtʃˈɪŋ'), 'Taichung': 'taɪtʃˈʊŋ', 'Macau': 'məkˈaʊ',
    'Cebu City': ('sɛbˈuː sˈɪti', 'sɛbˈuː sˈɪɾi'), 'Surabaya': 'sˌʊɹəbˈaɪə', 'Nadi': ('nˈandi', 'nˈɑːndi'),
    'Apia': 'ɑːpˈiːə', 'Thimphu': 'tˈɪmpuː', 'Niamey': 'niːˈɑːmeɪ', 'Gaborone': ('hˌabəɹˈəʊni', 'hˌɑːbəɹˈoʊni'),
    'Arusha': 'ɐɹˈuːʃə', 'Dar es Salaam': 'dˌɑːɹ ɛs səlˈɑːm', "Sana'a": 'sɐnˈɑː', 'Tangier': ('tandʒˈɪə', 'tændʒˈɪɹ'),
    'Monterrey': ('mˌɒntəɹˈeɪ', 'mˌɑːntəɹˈeɪ'), 'Montpellier': ('mˌɒnpɛljˈeɪ', 'mˌɑːnpɛljˈeɪ'),
    'Lyon': ('liːˈɒn', 'liːˈoʊn'), 'Bruges': 'bɹˈuːʒ', 'Lublin': 'lˈuːblɪn', 'Bergen': ('bˈɛəɡən', 'bˈɛɹɡən'),
    'Novosibirsk': ('nˌɒvəsɪbˈɪəsk', 'nˌoʊvəsɪbˈɪɹsk'), 'Kazan': 'kəzˈɑːn', 'Odesa': ('əʊdˈɛsə', 'oʊdˈɛsə'),
    'Palermo': ('pəlˈɛəməʊ', 'pəlˈɛɹmoʊ'), 'Cagliari': ('kˈaljəɹi', 'kˈɑːljəɹi'), 'Málaga': ('mˈaləɡə', 'mˈæləɡə'),
    'Córdoba': ('kˈɔːdəbə', 'kˈɔːɹdəbə'), 'Ibiza': 'ɪbˈiːθə', 'Mykonos': ('mˈɪkənɒs', 'mˈɪkənɑːs'),
    'Tucson': ('tˈuːsɒn', 'tˈuːsɑːn'), 'Cusco': ('kˈuːskəʊ', 'kˈuːskoʊ'), 'Guayaquil': 'ɡwˌaɪəkˈiːl',
    'Cartagena': ('kˌɑːtəhˈeɪnə', 'kˌɑːɹtəhˈeɪnə'), 'Valparaíso': ('vˌalpəɹəˈiːsəʊ', 'vˌælpəɹəˈiːsoʊ'),
    'Ushuaia': 'uːswˈaɪə', 'Manaus': 'mɐnˈaʊs', 'Nuremberg': ('njˈʊəɹəmbɜːɡ', 'nˈʊɹəmbɜːɡ'),
    'Stuttgart': ('ʃtˈʊtɡɑːt', 'ʃtˈʊtɡɑːɹt'), 'St. Louis': 'sˈeɪnt lˈuːɪs', 'Birmingham': 'bˈɜːmɪŋəm',
    'Managua': 'mɐnˈɑːɡwə', 'Dubai': 'duːbˈaɪ', 'Karachi': 'kəɹˈɑːtʃi',
    # The smaller slips
    'Abidjan': ('ˌabɪdʒˈɑːn', 'ˌæbɪdʒˈɑːn'), 'Almaty': ('ˌalmˈɑːti', 'ˌɑːlmˈɑːɾi'),
    'Antananarivo': ('ˌantənˌanəɹˈiːvəʊ', 'ˌæntənˌɑːnəɹˈiːvoʊ'), 'Bamako': ('bˈaməkəʊ', 'bˈɑːməkoʊ'),
    'Kyoto': ('kjˈəʊtəʊ', 'kjˈoʊɾoʊ'), 'Nagoya': 'nˈɑːɡəjə', 'Malé': 'mˈɑːleɪ', 'Praia': 'pɹˈaɪə', 'Riyadh': 'ɹiːjˈɑːd',
    'Reykjavik': 'ɹˈeɪkjəvˌɪk', 'Genoa': ('dʒˈɛnəʊə', 'dʒˈɛnoʊə'), 'Kabul': 'kˈɑːbʊl', 'Rabat': 'ɹəbˈɑːt',
    'Tunis': ('tjˈuːnɪs', 'tˈuːnɪs'), 'Tirana': 'tɪɹˈɑːnə', 'Thessaloniki': 'θˌɛsələnˈiːki',
    'Dubrovnik': ('dˈuːbɹɒvnɪk', 'dˈuːbɹɑːvnɪk'), 'Antalya': ('antˈaljə', 'æntˈɑːljə'), 'Chennai': 'tʃɛnˈaɪ',
    'Heraklion': ('hɪɹˈakliɒn', 'hɪɹˈækliɑːn'), 'Curitiba': 'kˌʊɹɪtʃˈiːbə', 'Rovaniemi': ('ɹˈɒvənjˌɛmi', 'ɹˈoʊvənjˌɛmi'),
    'Rennes': 'ɹˈɛn', 'Iquitos': ('iːkˈiːtɒs', 'iːkˈiːtoʊs'), 'Łódź': 'wˈʊdʒ',
    'Guangzhou': ('ɡwˌaŋdʒˈəʊ', 'ɡwˌɑːŋdʒˈoʊ'),
}
# Only one accent got these wrong: the other keeps its own reading
FIX_ONLY = {'Birmingham': 'us', 'Karachi': 'us', 'Managua': 'gb'}

VOICES = {'emma': ('bf_emma', 'en-gb'), 'george': ('bm_george', 'en-gb'), 'nova': ('af_nova', 'en-us'), 'liam': ('am_liam', 'en-us')}

import unicodedata, re
def slug(name):
    s = unicodedata.normalize('NFD', name)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = s.replace('ł', 'l').replace('Ł', 'L').replace('ı', 'i').replace('İ', 'I')
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def hour_words(h):   # 0 -> zero zero, 9 -> oh nine, 13 -> thirteen
    return 'zero zero' if h == 0 else f'oh {ONES[h]}' if h < 10 else number_words(h)
def minute_words(m): # 0 -> hundred, 5 -> oh five, 35 -> thirty-five
    return 'hundred' if m == 0 else f'oh {ONES[m]}' if m < 10 else number_words(m)
def duration_words(total):
    h, r = divmod(total, 60)
    parts = []
    if h: parts.append('one hour' if h == 1 else f'{number_words(h)} hours')
    if r: parts.append(f'{number_words(r)} minutes')
    return ' and '.join(parts)

DELAYS = list(range(5, 245, 5))          # delays are whole multiples of 5 minutes, up to 4 hours
OTHERS = range(1, 60)                    # "and N other destinations"

# Whole sentences, said as they are
WHOLE = {
    'proceed_gates': 'Please proceed to your gates immediately.',
    'apologise': 'We apologise for any inconvenience.',
    # said on its own, so "to the" is said clearly rather than run into the time
    'delay_to_the': 'We regret to announce a delay to the',
    'safe_journey': 'We wish all passengers travelling through today a safe and peaceful journey.',
    'good_morning': 'Good morning, ladies and gentlemen.',
    'good_afternoon': 'Good afternoon, ladies and gentlemen.',
    'good_evening': 'Good evening, ladies and gentlemen.',
    **{f'greet{i}': f'From all of us here at the terminal, we wish you {WISH_SPOKEN.get(w, w)}' for i, w in enumerate(WISHES)},
    **{f'others{n}': f"and {number_words(n)} other {'destination' if n == 1 else 'destinations'}." for n in OTHERS},
    **{f'delay{d}': f'This service has been delayed by {duration_words(d)}.' for d in DELAYS},
}
