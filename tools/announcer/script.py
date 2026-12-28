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
    # "KRAK-off", close to the Polish, rather than the voices' "CRA-cow"
    'Kraków': ('kɹˈakɒf', 'kɹˈækɑːf'),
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
    # the other closings of the welcome (utils/announcerScript.js WELCOMES)
    'close_thanks': 'Thank you for travelling with us today. We wish you a pleasant journey.',
    'close_hyperloop': 'Thank you for choosing to travel by hyperloop. We hope you have a comfortable journey.',
    'close_boards': 'Please check the departure boards for the latest information on your service.',
    'good_morning': 'Good morning, ladies and gentlemen.',
    'good_afternoon': 'Good afternoon, ladies and gentlemen.',
    'good_evening': 'Good evening, ladies and gentlemen.',
    **{f'greet{i}': f'From all of us here at the terminal, we wish you {WISH_SPOKEN.get(w, w)}' for i, w in enumerate(WISHES)},
    **{f'others{n}': f"and {number_words(n)} other {'destination' if n == 1 else 'destinations'}." for n in OTHERS},
    **{f'delay{d}': f'This service has been delayed by {duration_words(d)}.' for d in DELAYS},
}

# Boarding calls, as a loop starts boarding: "We are now boarding the thirteen thirty-five service to Helsinki. Please make
# your way to Gate twelve." Each opening runs into the time, and each gate lead-in into a gate number that ends the sentence
BOARDING_OPENINGS = {
    'b_now': 'We are now boarding the',
    'b_begun': 'Boarding has now begun for the',
    'b_trav': 'Passengers travelling on the',
}
BOARDING_GATES = {
    'bg_way': 'Please make your way to Gate',
    'bg_proceed': 'Passengers should proceed to Gate',
    'bg_taking': 'Boarding is now taking place at Gate',
}

# Filler announcements, said whole when the terminal is quiet (utils/announcerScript.js FILLERS says which need a
# facility built first, and which are rare)
FILLERS = {
    'f_luggage': 'Passengers are advised to report any unattended luggage to a member of our security team. We thank you for your co-operation.',
    'f_belongings': 'Passengers are reminded to keep their personal belongings with them at all times. Unattended items may be removed by security without warning.',
    'f_tickets': 'Please have your ticket ready for inspection before arriving at the gate. This helps to keep boarding on time for all passengers.',
    'f_boarding': 'Boarding closes promptly at the time shown on your ticket. Late arrivals cannot be accepted once boarding has closed.',
    'f_boards': 'Please check the departure boards regularly. Gate numbers may change at short notice, and any changes will be shown on the boards.',
    'f_smoking': 'Smoking, including electronic cigarettes and vaping devices, is not permitted anywhere inside the terminal building.',
    'f_children': 'Children must not be left unattended in the terminal. If you become separated from a member of your party, please contact the nearest member of staff.',
    'f_liquids': 'All liquids must be carried in a clear, resealable plastic bag and presented separately at security.',
    'f_ontime': 'All pods depart at their scheduled time. Boarding gates close five minutes before departure.',
    'f_suitcase': 'Would the owner of a large blue suitcase on the upper concourse please return to collect it immediately.',
    'f_lost': 'Lost property is held at the Lost and Found Office. Passengers who have misplaced an item should enquire there.',
    'f_wifi': 'Free Wi-Fi is available throughout the terminal. Connect to the terminal network and follow the instructions on screen.',
    'f_info': 'Passengers requiring travel information should visit the Information Centre on the main concourse.',
    'f_service': 'Passengers who require assistance should speak to a member of staff or visit the Customer Service Centre.',
    'f_access': 'Passengers who require mobility or accessibility assistance should contact a member of staff, who will arrange support to the gate.',
    'f_charging': "Free phone charging stations are available throughout the terminal for passengers' use.",
    'f_prayer': 'A prayer room is available on the upper concourse and is open to passengers of all faiths.',
    'f_quiet': 'A quiet room is available for passengers who wish to rest away from the main concourse.',
    'f_family': 'Family rooms with baby-changing facilities are located beside the main restrooms.',
    'f_currency': 'Foreign currency is available at the Currency Exchange Centre on the main concourse.',
    'f_dutyfree': 'Duty-free shopping is available to all departing passengers beyond security.',
    'f_taxi': 'Taxis are available from the rank outside the arrivals hall.',
    'f_train': 'Connecting rail services depart from the Train Station, accessible from the lower concourse.',
    'f_metro': 'Metro services to the city centre depart from the lower concourse. Please follow the signs for the metro.',
    'f_watertaxi': 'Water taxi transfers depart from the riverside pier. Please follow the signs from the arrivals hall.',
    'f_ferry': 'Passengers connecting to ferry services should follow the signs to the Ferry Terminal.',
    'f_rideshare': 'Ride share kiosks are located outside the arrivals hall. Please book your journey before leaving the terminal.',
    'f_airports': 'Passengers connecting to local airports should proceed to the airport link services on the lower concourse.',
    'f_tram': 'Tram services depart from the stop outside the main entrance.',
    'f_bus': 'Bus transfer services depart from the bus station outside the arrivals hall.',
    'f_rickshaw': 'A rickshaw service operates between the terminal buildings. Please ask a member of staff for details.',
    'f_cafe': 'The café on the upper concourse is now open.',
    # Airport-style lines any terminal can say: bag drop, security, clearance, gates and baggage reclaim
    'f_bagdrop': 'Bag drop closes forty-five minutes before departure. Passengers who have not yet checked in their luggage should proceed to bag drop now.',
    'f_labels': 'Please ensure your checked baggage is labelled with your name and contact details before reaching bag drop.',
    'f_weight': 'Passengers are reminded that each checked bag must not exceed the weight limit shown on your ticket. Excess baggage charges may apply.',
    'f_laptops': 'Laptops, tablets and other large electronic devices must be removed from your bag and placed in a separate tray for screening.',
    'f_screening': 'To help security move quickly, please remove coats, belts and any metal items before reaching the screening area.',
    'f_clearance': 'Passengers travelling internationally must pass through clearance checks before proceeding to the departure gates. Please have your passport ready.',
    'f_customs': 'Arriving passengers are reminded that all goods must be declared at customs. If in doubt, please use the red channel.',
    'f_groups': 'Boarding takes place by group number, as shown on your boarding pass. Please wait in the gate area until your group is called.',
    'f_late': 'Passengers are reminded that pods cannot wait for late passengers. Please make your way to your gate as soon as it is shown on the departure boards.',
    'f_gatearea': 'Please do not leave the gate area once boarding has begun.',
    'f_reclaim': 'Baggage from arriving pods can be collected from the reclaim belts in the arrivals hall. Please check the screens for your belt number.',
    'f_lookalike': 'Passengers are advised that many bags look alike. Please check the name tag before taking a bag from the belt.',
    'f_laptop': 'Would the passenger who left a laptop at security screening point three please return to collect it.',
}
