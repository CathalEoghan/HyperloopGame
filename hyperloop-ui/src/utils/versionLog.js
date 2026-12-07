// The single source of truth for the game's version history. VERSION_LOG[0] is always the current
// version - both the Settings page's Update History drop-down and the Loading screen's version tag
// read from here, so the two can never drift out of sync with each other.
export const VERSION_LOG = [
    {
        version: 'v4.2',
        label: 'Atmosphere & Polish Update',
        date: 'December 2026',
        notes: [
            '20 new cities, bringing the total to 400, each with a new development, including Luxor, Ushuaia, Zanzibar City, Queenstown, Hallstatt, Rovaniemi, Tromsø, AlUla, Fez, Valparaíso, Cartagena and Iquitos. Denpasar is now Bali',
            'An ambient soundtrack: rotating tracks with gaps between them, their own volume slider, and quieter under popups and notifications',
            'A real night sky behind the globe on the 8K and 16K settings, with the Milky Way, turning as you drag the globe',
            'The Shop redesigned: theme photos on every card, bundle cards showing which pieces you own, a whole-bundle preview with Buy in it, real cursors on the Cursors tab, and sound cards that show what is playing and how long it is',
            'Home screen: countries and cities connected chips that open the Cities page, a Departing and Arriving key on Active Loops, tooltips on the Hyper-Link and Achievements buttons, and your terminal name now takes you back Home',
            'A Reduce Motion setting, starting out matching your computer\'s own setting: no pulsing, sliding, numbers rolling up, flip tiles or cards lifting on hover',
            'Redesigned popups for connecting a city, building or launching a development, upgrades and not having enough cash, which now shows how much more you need and ways to earn it',
            'The Development search understands other spellings and names (chilli, donut, theater, football...), shop or store, plurals and "and" for "&"',
            'Entering the game no longer shows a black screen while the globe gets ready, even on the highest globe quality',
            'Events now tint the screen the same gold or red whatever theme you have on',
            'The departure board is now the Terminal Board everywhere, and Route Improvements is now the Map Room (old saves carried over)',
            'Themed cursors, the XP bar and unread badges are easier to see on every theme, and volume changes now apply to sounds already playing',
            'Many bug fixes, wording corrections and UI polish',
        ]
    },

    {
        version: 'v4.1',
        label: 'Emails & Expansion Update',
        date: 'November 2026',
        notes: [
            'Emails: a new inbox, next to the Shop, with over 100 written emails from a recurring cast of staff and the public. Three arrive a day, you can Agree or Refuse, and requests have deadlines and pay Reputation when you deliver',
            'Emails now address you by name, with a Manager Title setting, and replying plays a keyboard typing sound with its own volume',
            '25 new cities, each with a new development, including Mykonos, Leipzig, Lijiang, Edmonton, Newcastle, Odesa, Kazan, Incheon, Rennes, Lviv, Pune, Sendai, Daejeon, Phuket and Santorini',
            '33 new achievements, and Reputation milestones for the first, 5th, 10th... development of each category, and for cities and continents',
            'Three new themes in the Shop, Wartime, Gingerbread and Dystopia, each with its own cursor, Work click sound, opening audio and Terminal Board, and a Classic bundle that is always yours',
            'Themes are now legible: text on an accent colour is near-black, or white on a dark accent, and light accents are darkened where they are used as text',
            'Loops now have flight-number-style codes on the boards, the ticker and Active Loops, and you can pick your own departure loop number',
            'Live satellite clouds that drift across the globe (with an On/Off setting), softer day and night lighting, pods with a pointed nose that bank along the route, and round tapering routes',
            'Stepping into the game now fades in from black instead of cutting straight to the globe, and a long terminal name shrinks to fit the header',
            'A redesigned Welcome back screen, Daily Bonus and rank-up moment, with a wider gap above Collect',
            'Settings: a search bar, alphabetical sections, a 12 or 24-hour clock, and a Delete Save that also puts every setting back to its default',
            'Reputation passive income, Experimental Technology doubling tiers, a Founders\' Hall lifetime clock, and VIP Pods now unlock at Rank 200',
            'Features now unlock as you rank up, each with its own welcome popup: Hyper-Link at Rank 3, the Daily Bonus at 5, Delays at 8, Hyper-Link posting at 10, VIP passengers at 12, Emails at 15, the Shop at 20 and Prestige at 40',
            'Redesigned popups for rank-ups, city choices, events, first loops, reveals and rewards, and tidier Cities and Development pages with one toolbar of totals and Ready to connect/build at the top',
            'Country advertising campaigns now give +100% instead of +25%, and Arctic Tourism +500% income from cities north of 60°',
            'Prestige Points now include 1 for every 500 million earned in a run, and the Prestige page, Guide and tips say so',
            'Offline earnings are worked out step by step across your absence at each moment\'s own footfall and boosts',
            'Press Escape to close popups one layer at a time and return Home; Space or Enter to enter from the loading and construction screens',
            'Many more Hyper-Link posts and profiles, local greetings and farewells, bug fixes, text corrections and UI polish',
        ]
    },

    {
        version: 'v4.0',
        label: 'Economy & Shop Update',
        major: true,
        date: 'October 2026',
        notes: [
            'Economy overhaul - departing loops now need to be scheduled, with ticket sales dependent on time of day',
            'Development income now closely follows how many loops are departing soon or have just arrived',
            'Added the shop with 14 starting bundles',
            'Added new maximum-quality globe texture',
            'Added new Prestige upgrades',
            'Added new cities and developments',
            'Economy balancing changes',
            'Countless bug fixes, QoL updates and UI changes for a more fun overall experience',
        ]
    },

    {
        version: 'v3.0',
        label: 'Prestige & Achievements',
        major: true,
        date: 'October 2026',
        notes: [
            'Prestige: at Rank 50, buy Early Retirement (250 Reputation) and retire from the new Prestige tab to earn Prestige Points',
            '30 permanent Prestige upgrades in four layers, kept in every future run',
            '51 achievements, kept for good, with a trophy button on the home screen',
            '"Claim all" buttons for waiting rank-ups and development reveals',
            'Work is now worth about 10 seconds of base income per click, and income has been rebalanced',
            'VIP passengers, worth five times the Reputation at farewells',
            'Hyper-Link can be muted',
            'Country flags are now bundled with the game, so they appear straight away instead of loading in one by one',
            'Spend Reputation to build a city or development instantly: 1 Reputation per 5 seconds left, at least 2',
            'Income boost breakdowns now show the upgrades added together, then the Prestige perks and Founders\' Hall that multiply them, and the Guide explains how boosts stack',
            'Many bug fixes and text corrections',
        ]
    },

    {
        version: 'v2.1',
        label: 'Bug Fixes & UI Polish',
        date: 'October 2026',
        notes: [
            'The Founders\' Hall bonus is now included in the income shown for each city and development',
            'Fixed big number formatting, removed the treasury cap, and numbers now look the same on every screen',
            'Corrected text that contradicted the mechanics: Duty-Free, the +2.5% upgrades, the Guide, loop delays and the construction screen',
            'The globe now works on touchscreens: drag to spin, pinch to zoom, tap to select',
            'The globe and the Hyper-Link phone button are now switched off while a popup is open',
            'Double-clicking Claim City no longer skips a reveal',
            'Connecting a city you cannot afford no longer plays the construction sound',
            'Daily login and offline double bonuses now use your current Reputation and cannot be charged twice',
            'Event countdowns now follow the real time left, with no more stale timers',
            'Seasons now work correctly for every home city',
            'Fixed the midnight departure bug, the Sleeping tab, and cities that were not unlocked appearing unlockable',
            'Developments are no longer removed if their city disconnects while they are under construction',
            'Import and save fixes, with safeguards around outside asset imports',
            'Hyper-Link now has over 500 posts, new surnames and more official terminal posts, with fresher post styles and photos shown first',
            'More Work flavour text',
            'The Owned only button now fills gold and plays a sound on hover',
            'The Departure Board only shows a scrollbar when the list is longer than the window',
            'Update history added to Settings as a drop-down',
        ]
    },
    {
    version: 'v2.0',
    label: 'Hyper-Link Social Media',
    major: true,
    date: 'September 2026',
    notes: [
        'Introduced Hyper-Link — a fully simulated in-game social media platform',
        'Posts generate dynamically every 1–3 minutes based on game context',
        'Over 300 unique posts across 50+ categories including time of day, day of week, departures, delays, developments, events and more',
        'Official terminal account posts announcements, event responses and delay updates in real time',
        'Double-tap or click ❤ to like posts — counts grow dynamically over time',
        'Profile pictures drawn from a pool of 300 real photographs',
        'Departure board converted to a floating modal above the globe',
        'Split-flap animation and sound can now be toggled in Settings',
        'Development and city page scrollbars fixed — no longer overlap the ticker bar',
        'Cloudinary images now preloaded before reveal modals open',
        'Hyper-Link feed auto-cleans posts older than 2 days',
        '5 new cities: Ibiza, Jeddah, Jeju City, Memphis, Rhodes',
    ]
},
    {
        version: 'v1.2',
        label: 'Bug Fixes & Polish',
        date: 'September 2026',
        notes: [
            'Development build-cost discounts now correctly applied at point of purchase',
            'Development upgrade-cost discounts now correctly applied at point of upgrade',
            'Guaranteed-tier city reroll now picks randomly from all eligible cities',
            'Home city displayed beneath terminal name in top banner',
            'Clicking owned city flags on globe opens city info modal',
            'Rank/Level terminology unified to Rank throughout',
            'Upgrade confirmation now plays distinct sound',
            'Farewell modal background matches departure board styling',
            'isSouthern flag corrected for Astana, Nairobi and Kigali',
            'Christchurch re-tiered to match its population',
            'City tiers standardised: Tier 1 under 1M, Tier 2 1M–10M, Tier 3 over 10M',
            'Intro audio now respects sound settings',
        ]
    },
    {
        version: 'v1.1',
        label: 'Economy & Polish',
        date: 'September 2026',
        notes: [
            'Linear economy system — all bonuses now stack additively',
            'Seasonal and monthly boosts now apply correctly to the current season/month only',
            'Time of day, business week and weekend boosts now apply to developments',
            'Easter bonus now calculated algorithmically',
            'City and development income tooltips showing full boost breakdown',
            'Progress page overhauled with full active bonus tracking',
            'Events system fully wired up — tint, indicator and modal now in sync',
            'Departure board now generates on startup, not just when opened',
            'Home city developments no longer appear in the reveal queue',
            'Farewell countdown now uses actual remaining time',
            'Accent-insensitive city and country search',
            'Balance and reputation flash red on decrease',
            'Version log added to settings',
        ]
    },
    {
        version: 'v1.0',
        label: 'Initial Release',
        major: true,
        date: 'September 2026',
        notes: [
            '335 cities across 150 countries to collect',
            'Real-time economy with 181 developments and 157 upgrades',
            'Departure board with farewell mechanic',
            'Rank progression and city unlock system',
            'Random events system',
            'Offline earnings and full save/export support',
            'Secret city 👀',
        ]
    }
]
