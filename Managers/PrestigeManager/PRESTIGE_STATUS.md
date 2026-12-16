# Prestige upgrades: what is live and what is not

The source of truth is `NOT_IMPLEMENTED` at the top of `prestigeUpgrades.js`. An upgrade not listed
there is live. Un-listed ones show a "Coming soon" badge on the Prestige page. When you finish one,
delete its line from `NOT_IMPLEMENTED` and move it to the live table below.

The income, Work, farewell and Progress perks are true multipliers: they apply after the normal boosts have been added up, and multiply each other (bug #147). Their strengths live in `PRESTIGE_VALUES`, prestigeUpgrades.js, and the descriptions are built from them.

## Live (44 of 44)

| Layer | Upgrade | Effect in the game | Where |
|---|---|---|---|
| 1 | Staff Feedback Forms | x2 city and development income | EconomyManager `prestigeMultipliers`, `getPrestigeDevMultiplier` / `getPrestigeCityMultiplier` |
| 1 | Livestream Everything | Guaranteed +5 Reputation every 100 Work clicks in a run, manual or Best P.A. Ever's auto-clicks alike (the count starts again with each run) | `livestream.js` (`livestreamRepFor`), App.jsx `performWork` |
| 1 | Amicable Breakups | Disconnect costs nothing and refunds half the connection cost | App.jsx `onDisconnect`, CitiesPage |
| 1 | News Column | Doubles the Reputation a positive event awards (a passive boost's own 10 plus anything Improved Accessibility Services gives; x2 of nothing is nothing, so an instant-cash or Work boost event without Accessibility pays none) | App.jsx `fireEvent` |
| 1 | Resilience | A negative event with a duration (passivePenalty/workPenalty - the three instant-loss ones have none to shorten) lasts half as long | App.jsx `fireEvent` |
| 1 | Festive Freak | Doubles the six single-day boosts (Halloween, July 4th, New Year's, Christmas, Valentine's, Easter) and the currently-active season/month `seasonBoost` upgrade's effect; does not touch weekday/weekend or time-of-day boosts | EconomyManager `getSpecialDayBonus`, `_applyFestiveFreak` (used by `getCurrentSeasonUpgrade`/`getCurrentMonthUpgrade`) |
| 1 | Legal Loopholes | Renaming a development costs 10 Reputation instead of 20, and a negative passive income event no longer takes its 10 Reputation (`PRESTIGE_VALUES.passiveEventRep`) | ProgressionManager `getRenameRepCost`, DevelopmentPage |
| 1 | Tone Checker | Refusing or ignoring an email request costs no Reputation (Cult of Celebrity's until December 2026) | `emailEngine.refuse` via App.jsx `respondToEmail`/`emailTick`; Emails "No penalty" chip |
| 1 | Birthday Gift | On the player's birthday (day and month, set in a popup when bought or in Settings > Profile; one free change, then one every 183 days): x2 city and development income all day, and +100 Reputation once that year with a toast | `birthday.js`; EconomyManager `prestigeMultipliers`; App.jsx `birthdayTick`; BirthdayModal, BirthdayPicker |
| 1 | Community Note | A Manager post that would bomb gets a second roll half the time (1 in 10 bomb rather than 1 in 5) | `makeManagerPost` (hyperLinkProfile.js) |
| 1 | Sign-On Bonus | +£1,500,000 when a new run's starter city connects (added to the balance directly, so it is not earned cash and gives no XP) | App.jsx `signOnPending` |
| 2 | Opening Party | Finishing construction on a Tier 3 city clears any active event (positive or negative) and starts a new positive one, ignoring the usual rank gate - once per city per run (so disconnecting and reconnecting a city with Amicable Breakups can't repeat it), and at most once every 5 seconds, so mass-buying several Tier 3 cities at once with Advanced Engineering grants one positive event, not one per city | App.jsx tick loop, around `constructionManager.update()` - calls `fireEvent(getRandomEvent(true))`, gated by `recordOpeningPartyCities` (`hyperloop_opening_party_cities`) and by `OPENING_PARTY_COOLDOWN_MS` against Opening Party's own `lastOpeningPartyTime` | (Layer 1 until December 2026)
| 2 | Colour Theory | A development that earns money, or a newly connected city, opens at Level 1 (no cash or Reputation paid; not applied to developments/cities already built) | ProgressionManager `purchaseDevelopment`, `purchaseCity` |
| 2 | Oral Hygiene | x2 farewell Reputation (x4 with the x2 upgrade) | `getFarewellRepGain` |
| 2 | Better Interest Rates | Daily bonus cash x4 (`PRESTIGE_VALUES.betterInterestRates`; x10 until December 2026). The multiplier is stored with a waiting bonus (`interestFactor`), so one rolled at x10 is still explained as x10 | App.jsx `checkDailyLogin`, DailyLoginModal |
| 2 | Elite Accountants | Offline "double" becomes x3, same 20 Rep | OfflineModal `bonusFactor` |
| 2 | Cult of Celebrity | +1 Rep for each Hyper-Link post liked (likes are permanent), and x2 the Reputation a Manager post wins. Refusing emails for free moved to Tone Checker in December 2026 | HyperLink `onLikeReward`; App.jsx Manager posts |
| 2 | Good Standing | Developments and cities upgrade for half the Rep | ProgressionManager `getDevelopmentUpgradeCostInfo`, `getCityLineUpgradeCostInfo` |
| 2 | Advanced Engineering | Developments build immediately (finish on the next tick). Cities did too until December 2026: that's Tunnel Boring Machines now | ConstructionManager `startDevelopmentConstruction` |
| 2 | Insider Knowledge | The Global Events popup also lists the events starting in the next 24 hours ("Coming up"): the player's cities first, then ones they can connect | `upcomingGlobalEvents` (utils/globalEvents.js), GlobalEventsModal `insider` |
| 2 | Video Message | Farewell is sent automatically after 2.5 s | FarewellModal |
| 2 | Viral Superstar | x3 Progress rewards (x6 with the x2 upgrade); the cash goes to the balance only, like a positive event's lump sum, so it gives no XP | ProgressPage `handleCardClick` |
| 3 | Skeleton Staff | No cap on offline earnings | `calculateOfflineCap` returns Infinity |
| 3 | Personal Favours | After a prestige you choose your starter city from the six starters or any city in the world (city picker); without it the city is drawn for you | OpeningPage `runStart` |
| 3 | Pizza Parties | Positive events twice as strong (x2 effect and instant cash) | App.jsx event trigger |
| 3 | Irresistible Discounts | x3 development income | `getPrestigeDevMultiplier` |
| 3 | Bulletproof Planning | No delays | App.jsx delay block |
| 3 | Founders' Hall Expansion | Founders' Hall flat rate 5% to 10% per day the terminal has existed (lifetime, not reset by a prestige) | `getFoundersHallMultiplier` |
| 3 | Trophy Cabinet | City and development income x(1 + 2% per unique achievement), x2 at 50 (passive income only, not Work) | `getTrophyCabinetMultiplier` |
| 3 | Delivery Drones | Development footfall never drops below 50% (10% without it) and starts there, so each loop's +5% adds on top: 10 loops fill the terminal instead of 18 | `getDevelopmentBusyFloor` |
| 3 | Manager's Discount | Shop bundles an extra 40% off (60% off their pieces in all); the usual price is shown crossed out | `bundleDiscount` (cosmetics.js), ShopModal |
| 3 | Tunnel Boring Machines | Cities connect immediately (finish on the next tick). Advanced Engineering's until December 2026 | ConstructionManager `startStationConstruction` |
| 3 | Five-Star Researchers | Doubles Experimental Technology's Prestige Point reward (whatever tier it's currently on) | `PrestigeManager.award` |
| 4 | Quick Learner | Prestige Points gained are doubled (applied after Five-Star) | `PrestigeManager.award` |
| 4 | Speedy Conveyor Belts | x2 Work earnings, on top of the Work upgrades and Anniversary Sales | `getWorkMultiplier` |
| 4 | Global Ticket Cuts | x3 city income | `getPrestigeCityMultiplier` |
| 4 | Crisis Avoidance Specialists | No negative events | App.jsx event trigger |
| 4 | Government Grants | A new run starts at Rank 25, with 24 random cities (besides the starter) already unlocked - not connected; the player still pays to connect each one | `applyGovernmentGrant` (governmentGrants.js), called from App.jsx on the first tick after the starter is connected |
| 4 | Generational Wisdom | City and development income x(1 + 5% per Prestige Point currently held, unspent), x1.5 with 10 | EconomyManager `getGenerationalWisdomMultiplier`, `PrestigeManager.pointsHeld` |
| 4 | Lobbying Suavity | Claiming a rank-up opens a searchable city picker instead of drawing a random city (no re-roll) | `CityPickerModal`, `claimRankUp` in App.jsx, `getUnlockableCities` |
| 4 | Best P.A. Ever | Work clicks itself every 500 ms (silent, not counted for the Work achievements); a background tab makes up missed clicks, up to 150 | `workClicksDue` (autoWork.js), `performWork` in App.jsx |
| 4 | Intimidating Aura | x2 the time for every press conference question (15 s becomes 30, the map 30 s becomes 60); agreed email requests to reach something never run out of time (ones to keep something up until a deadline still end then, and paying upfront is settled at once) | PressMeeting `timeFactor`; `emailEngine.updateAgreed` (`snap.noTimeLimit`), `hasNoTimeLimit`, Emails |
| 4 | Local Promoters | Global Events in the player's cities: a boost +0.5 (x2 becomes x2.5), a cut half as harsh to the nearest 0.05 (x0.5 becomes x0.75, x0.75 becomes x0.9). Shown that way everywhere the player sees an effect; achievements still go by the kind of event | `promotedMultiplier` (data/globalEvents.js), App.jsx `forPlayer` |
| 4 | Streaming Mastery | Livestream Everything pays double (10 Reputation) and every 50 Work clicks instead of 100 | `livestreamSettings` (livestream.js) |

## Not live yet

None: all 44 upgrades are live. `NOT_IMPLEMENTED` in `prestigeUpgrades.js` is empty; add an id there to show a new upgrade as "Coming soon".

## December 2026: eight new upgrades

Two in each layer (eleven a layer: rows of six and five on the Prestige page): Tone Checker, Insider Knowledge, Tunnel
Boring Machines, Local Promoters, then Birthday Gift, Community Note, Manager's Discount, Intimidating Aura. Two came out of upgrades that did two things: Tunnel Boring Machines from Advanced Engineering,
Tone Checker from Cult of Celebrity. `migratePrestige` (PrestigeManager.js) runs once on a stored state from before
(no `v`): it gives the new half to anyone owning the old upgrade, and records in `openUpTo` every layer that was
open, so a layer reached before doesn't lock again behind the new upgrades in the layer under it. A state at `v: 2`
(the first four only) just has its open layers worked out again; `v: 3` is current.

## Milestone upgrades

- **Early Retirement** (Rank 50, built): arrives unlocked under Development > Upgrades and costs 50 Reputation (no cash, no build time). Owning it enables **Retire** on the Prestige page. Re-earned every run.
- **Anniversary Sales** (Rank 25, built, live): +5% Work earnings per unique achievement (additive).
- **VIP Pods** (Rank 200, built, live): x10 VIP chance (2% becomes 20%). It used to be a Prestige upgrade; Delivery Drones took its place in layer 3, and anyone who owned the old one was refunded its 3 points (`RETIRED_UPGRADES` in `PrestigeManager.js`).

## Prestige runs

- Points for a run: 1 per 50 ranks reached (2 at Rank 100) plus 1 per £500M of cash earned that run (`CASH_PER_PRESTIGE_POINT`), both doubled by Quick Learner. Five-Star Researchers only affects Experimental Technology.
- Retire resets: cash, rank, Reputation, cities, developments, upgrades, milestones, farewell count, and the Livestream click count (`hyperloop_livestream_clicks`; the Work button total on the Progress page is a separate lifetime count that a prestige keeps). Founders' Hall's own clock (the terminal's lifetime creation date) and Experimental Technology's claim tier are not reset either - see `getLifetimeCreatedAt` in SaveManager.js and ProgressionManager's `lifetimeExperimentalTechClaims`.
- Retire keeps: Prestige Points and upgrades, Shop purchases, achievements, Settings-page choices, run history, terminal name, Hyper-Link likes, and the daily-bonus and first-farewell date stamps (so a new run can't be handed today's bonuses twice).
- New run: a fresh start screen; the starter city is drawn (Personal Favours lets you choose any city). No first-time walkthrough.
- Each finished run is logged (`hyperloop_prestige_history`) and shown under Past runs.
- Experimental Technology is a reward of the Antarctic Peninsula, which only opens once every regular city is connected, so claiming it needs a complete run. It starts at 10 Prestige Points for £10,000,000 and doubles both figures (always £1,000,000 per point) every time it's actually claimed, lifetime across every run - see `lifetimeExperimentalTechClaims` and `UpgradeManager/ExperimentalTechnology.js`.

## Achievements

- 129 achievements in `Managers/AchievementManager/achievements.js`. Unlocked ids are stored in `hyperloop_achievements`, running totals (Work presses, farewells, greetings, departures, arrivals, playtime) in `hyperloop_achievement_counters`, the Hyper-Link mute in `hyperloop_hyperlink_muted`.
- They are permanent: a prestige keeps all three, only Delete Save clears them. Importing a save replaces them with the file's.
- State achievements (cities, builds, balance, rank, likes, counters, Prestige) are checked every second; event ones are unlocked where they happen (mute, credits portrait, retiring).
- Upgrades count as developments (the Enterprise and Infrastructure categories only exist as upgrades). Milestone upgrades (Anniversary Sales, Early Retirement, Founders' Hall, Commemorative Displays) do not count for achievements. The development milestones (data/developmentMilestones.js) are different: they count everything in a category, milestone upgrades included, to match the category pills on the Development page.
- Only manual Work presses count (Best P.A. Ever will not). Treasury achievements check the balance at any moment.
- Truly Global = every regular city; Top Secret = the Antarctic Peninsula.
- **Very Important Person** is earned by giving a farewell or a greeting to a VIP passenger (see below).
- Achievements already earned count for Trophy Cabinet and Anniversary Sales from the moment they unlock.

## VIP passengers

- When a departure's farewell window opens, `App.jsx` rolls `economyManager.getVipChance()` (2%, x10 with VIP Pods, the Rank 200 milestone upgrade) and stores `vip: true` on the queued departure, so it survives a reload.
- A VIP uses the normal Farewell modal with VIP wording and plays `specialChime.mp3` instead of the leaving sound. The farewell is worth x5 Reputation on top of every other bonus (`getFarewellRepGain(base, isVip)`), and unlocks Very Important Person. Arrivals can be VIPs too, with the same chance, reward and achievement.
- Tuning: `VIP_BASE_CHANCE` and `VIP_REP_MULTIPLIER` at the top of `EconomyManager.js`.

## Government Grants, Lobbying Suavity, Best P.A. Ever

- **Government Grants:** only for a run started by retiring (the "fresh start" screen). Rank comes from XP, which is the total cash earned, so the grant sets that total to what Rank 25 needs; the balance is untouched. The 24 cities are random regular cities (never the Antarctic Peninsula) and are only unlocked, the same as a rank-up's usual reward - the player still connects each one normally, paying its cost and waiting for it to build. Any developments that come unlocked with a city are marked as already seen so the game does not show a popup for each. The Rank 10 and Rank 25 milestone upgrades are handed over immediately, with no "Continue" popup for either (`claimMilestone(milestone, { silent: true })` in App.jsx). Tuning: `GRANT_RANK` and `GRANT_CITIES` in `governmentGrants.js`.
- **Lobbying Suavity:** the rank-up button says "Choose a City". The picker lists every city that is not connected or unlocked, best tier first, with search and tier filters, and asks for a confirmation because the choice is final. Back leaves the rank-up waiting. A chosen city has no re-roll, and the free re-roll from "freeRerollOnRankUp" is not stored for it.
- **Best P.A. Ever:** one shared `performWork` in `App.jsx` serves both the Work button and the auto-clicker. Auto-clicks earn the same money and Reputation chance, play no sound and do not count towards Hard Worker and Industrious. The button pulses every 500 ms while the upgrade is owned. Tuning: `AUTO_WORK_INTERVAL_MS` and `AUTO_WORK_MAX_CATCHUP` in `autoWork.js`.
