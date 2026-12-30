import { setAmbientHeld, setAmbientShopOpen } from './utils/ambient.js'
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import TopBanner from "./components/TopBanner";
import ExperienceBar from "./components/ExperienceBar";
import BottomNav from "./components/BottomNav";
import TickerBar from "./components/TickerBar";
import RankUpModal from "./components/RankUpModal";
import ClaimedCitiesModal from "./components/ClaimedCitiesModal";
import RepBonusToast from "./components/RepBonusToast";
import { upgradePicture } from "./utils/upgradePicture.js";
import ClaimedDevelopmentsModal from "./components/ClaimedDevelopmentsModal";
import CityPickerModal from "./components/CityPickerModal";
import CityChoiceModal from "./components/CityChoiceModal";
import CityRevealModal from "./components/CityRevealModal"
import CitiesPage from "./pages/CitiesPage"
import HomePage from "./pages/HomePage"
import ProgressPage from './pages/ProgressPage.jsx'
import DepartureBoard from "./pages/DepartureBoard"
import EventTint from './components/EventTint.jsx'
import { recordStreakDay } from './utils/dailyStreak.js'
import { clearMeeting, loadMeeting, MAX_REP as PRESS_MAX_REP, MAP_REP_BEST as PRESS_MAP_BEST } from './utils/pressMeeting.js'
import { recordShopPreview } from './utils/shopPreviews.js'
import FirstLoopModal from './components/FirstLoopModal.jsx'
import FeatureUnlockModal from './components/FeatureUnlockModal.jsx'
import FirstUnlockModal from './components/FirstUnlockModal.jsx'
import { useSeenUnlocks, primeSeenUnlocks, markUnlockSeen, isNewUnlock, cityKey, devKey } from './utils/newUnlocks.js'
import { isFeatureUnlocked, takeNewlyUnlocked, highestRankReached, FEATURES } from './utils/featureUnlocks.js'
import JournalModal from './components/JournalModal.jsx'
import { syncJournal } from './utils/journal.js'
import { ensureDepartures, departuresForDay, readTimetable, dropCityFromTimetable, autoScheduleExisting, markTimetableAutofilled, numberUnnumberedLoops, GATE_COOLDOWN } from './utils/timetable.js'
import { useKeepFocusInPagePopups } from './utils/pagePopupFocus.js'
import { loopCode } from './utils/loopCodes.js'
import { announce, startAnnouncer, setDailyBonusWaiting } from './utils/announcer.js'
const FINAL_CALLS_ANNOUNCED_KEY = 'hyperloop_final_calls_announced'
import DevelopmentPage from "./pages/DevelopmentPage";
import OpeningPage from './pages/OpeningPage'
import SettingsPage from './pages/SettingsPage'
import PrestigePage from './pages/PrestigePage.jsx'
import DelayModal from "./components/DelayModal"
import OfflineModal from "./components/OfflineModal"
import ConstructionScreen from "./components/ConstructionScreen"
import LoadingScreen from "./components/LoadingScreen"
import { preparePressConference } from "./utils/pressPreload.js"
import DevelopmentRevealModal from "./components/DevelopmentRevealModal"
import FarewellModal from "./components/FarewellModal"
import VideoMessageToast from "./components/VideoMessageToast"
import NotEnoughRepModal from "./components/NotEnoughRepModal"
import { NOT_ENOUGH_REP_EVENT, refuseForReputation } from './utils/notEnoughRep.js'
import ShopModal from "./components/ShopModal"
import { readCosmetics, writeCosmetics, applyCosmetics, getEquippedItem, isOwned, withPurchase, withEquipped, bundlePieces, isBundleOwned, isBundleEquipped, bundlePrice, bundleCounts } from "./utils/cosmetics.js"
import UpgradeRevealModal from "./components/UpgradeRevealModal"
import EventModal from "./components/EventModal"
import DailyLoginModal from "./components/DailyLoginModal"
import OnboardingModal from "./components/OnboardingModal"
import SecretCityModal from "./components/SecretCityModal"
import NetworkCompleteModal from "./components/NetworkCompleteModal.jsx"
import { claimAntarcticReward, antarcticRewardClaimed } from "./utils/antarcticReward.js"
import MilestoneModal from "./components/MilestoneModal"
import DevelopmentMilestoneModal from "./components/DevelopmentMilestoneModal"
import { DEVELOPMENT_MILESTONES, MILESTONE_CATEGORIES, CITY_MILESTONES, CONTINENT_MILESTONES, builtCount } from "./data/developmentMilestones.js"
import HyperLinkModal, { HyperLinkButton } from "./components/HyperLink.jsx"
import EmailsModal from "./components/Emails.jsx"
import GlobalEventsModal from "./components/GlobalEventsModal.jsx"
import { ensureGlobalEvents, nextGlobalEventChange, globalEventAt, currentGlobalEvents, formatEventTimeLeft } from "./utils/globalEvents.js"
import { globalEventIcon } from "./utils/globalEventIcons.js"
import planetIcon from "./assets/misc/planet-earth.png"
import giftIcon from './assets/misc/gift.png'
import increaseIcon from './assets/misc/increase.png'
import decreaseIcon from './assets/misc/decrease.png'
import { formatCompact } from './utils/formatCompact.js'
import * as emailEngine from "./utils/emailEngine.js"
import { SHOP_ITEMS, SHOP_CATEGORIES } from "./data/shopCatalog.js"
import { pickDelayReason } from "./data/delayReasons.js"
import { generateHyperLinkPost, generateOfficialEventPost, UPGRADE_KEY_MAP } from "./utils/hyperLinkEngine.js"
import { CAMEO_PFP_ID } from "./assets/hyperLinkAssets.js"
import { POSTS } from "./data/hyperLinkData.js"
import phoneIcon from "./assets/misc/phone.png"
import { makeManagerPost, isManagerPostId, outcomeOf } from "./utils/hyperLinkProfile.js"
import { playPhoneNotificationSound, playNewEmailSound, playNotEnoughFundsSound, playRequestDoneSound, playRequestFailedSound, playHyperLinkPostUpdateSound } from "./utils/sound.js"
import { formatEventEffect, promotedMultiplier } from "./data/globalEvents.js"
import requestFailedIcon from './assets/misc/requestFailed.png'
import emailIcon from './assets/misc/email.png'
import { useAttentionAlerts } from "./utils/attentionAlerts.js"
import { useEscapeToClose } from "./utils/useEscapeToClose.js"
import { RankManager, MAX_RANK } from "Managers/RankManager/RankManager.js";
import { ProgressionManager, MAX_DEV_LEVEL, MAX_LINE_LEVEL } from "Managers/ProgressionManager/ProgressionManager.js";
import { EconomyManager } from "Managers/EconomyManager/EconomyManager.js"
import { TimeManager } from "Managers/TimeManager/TimeManager.js";
import { ConstructionManager } from "Managers/ConstructionManager/ConstructionManager.js";
import { PrestigeManager, PRESTIGE_MIN_RANK } from "Managers/PrestigeManager/PrestigeManager.js";
import { RANK_MILESTONES } from "./utils/rankMilestones.js";
import { AUTO_WORK_INTERVAL_MS, workClicksDue, autoWorkEnabled } from "Managers/PrestigeManager/autoWork.js";
import { autoClaimRankUpsEnabled, AUTO_CLAIM_RANKUPS_KEY } from "./utils/autoClaimRankUps.js";
import { videoMessagePopupsEnabled } from "./utils/videoMessagePopups.js";
import { popupsOn } from "./utils/popupSettings.js";
import { bumpLivestreamClicks, livestreamRepFor } from "Managers/PrestigeManager/livestream.js";
import { isBirthday, BIRTHDAY_PAID_KEY } from "Managers/PrestigeManager/birthday.js";
import { PRESTIGE_VALUES, PRESTIGE_UPGRADES } from "Managers/PrestigeManager/prestigeUpgrades.js";
import { readGrantedCities, writeGrantedCities } from "./utils/grantedCities.js";
import { applyGovernmentGrant } from "Managers/PrestigeManager/governmentGrants.js";
import { perkActive } from "Managers/PrestigeManager/perkToggles.js";
import { AchievementManager } from "Managers/AchievementManager/AchievementManager.js";
import { startedBuildAchievements } from "Managers/AchievementManager/achievements.js";
import AchievementToast from "./components/AchievementToast.jsx";
import AchievementsModal, { AchievementsButton } from "./components/AchievementsModal.jsx";
import starterCities from "./data/starterCities.js"
import { allCities } from "../../CityManager/CityRegistry.js";
import { departureTimestamp, minutesUntilDeparture, skipMissingMinutes, gapAfterClockChange, markLastSeen } from './utils/time.js'
import { pickCelebrityDeparture } from './utils/celebrity.js'
import { NUM_GATES, ensureSchedules, tallyLoops, injectCityIntoSchedules, pruneSchedules, arrivalsKey, departuresKey, shiftDays, readSchedule, writeSchedule, entryTimestamp, entryDuration, farewellWindowMinutes, ARRIVAL_DELAY_MAX_MINUTES, pickDelayMinutes, getActiveLoops, getTerminalFootfallBreakdown, makeFootfallEstimator, distanceMiles, trafficBetween } from './utils/loops.js'
import { readStoredList, readPfpShown, PFP_SHOWN_KEY } from './utils/storedList.js'
import { waitingRewards } from './utils/progressRewards.js';
import { playRankUpSound, playReputationWorkBonusSound, playGlobalEventSound, playEventSound, playClickSound2, playClickSound3, playHoverSound, playOpeningAudio, resetSoundSettings, setEntered } from './utils/sound.js'
import { saveGame, buildSave, loadGame, hasSave, deleteSave, exportSave, importSave, clearGameState, clearSettings, startPrestigeRun, readRunStart, getLifetimeCreatedAt } from 'Managers/SaveManager.js'
import { getRandomEvent } from "./data/events.js"
import cityCoordinates from "./data/cityCoordinates.js"
import { allUpgrades } from "../../UpgradeManager/UpgradeRegistry.js"
import { allDevelopments } from "../../DevelopmentManager/DevelopmentRegistry.js"
import { isSecretDevelopment, markSecretFound, unlockFoundSecrets, readFoundSecrets, SECRET_FOUND_EVENT, BOARD_GAME_CAFE_REROLLS, DINER_HOUR, WITCHING_HOUR, PRETZEL_CITY, PRETZEL_LINE_LEVEL, BAGEL_HOME_CITY, BAGEL_RANK, RUN_FOOD_STARTED_KEY, SPORTS_BAR_THEME, SPORTS_BAR_EVENT, isTonys } from "../../DevelopmentManager/SecretDevelopments.js"
import monitorIcon from './assets/misc/monitor.png'
import savedIcon from './assets/misc/save.png'
import warningIcon from './assets/misc/warning.png'
import "./App.css";

// Random events (Under the Weather, bonuses and so on) only start from this Rank, so a new player isn't interrupted before they have found their feet (the Guide's Events section says so: change both)
const EVENT_MIN_RANK = 3
// Every city and every development or upgrade the game has, for the inbox's check that a "connect N new countries" or "build N"
// request can still be done (emailEngine.agreeBlocked)
const EMAIL_WORLD = {
  cities: allCities.map(c => ({ name: c.name, country: c.country, continent: c.continent, tier: c.tier })),
  buildable: Object.fromEntries(MILESTONE_CATEGORIES.map(c => [c, [...allDevelopments, ...allUpgrades].filter(d => d.category === c).map(d => d.name)])),
}
// A positive event's Reputation (the passive boost's own, Improved Accessibility Services' bonus, News Column's doubling) play the Reputation sound this long after the event's own
// chime starts: both are about two seconds long, and started together the chime would drown it out
const EVENT_REPUTATION_SOUND_DELAY_MS = 1000
// Opening Party only refires if it's been at least this long since the LAST OPENING PARTY. Tunnel Boring Machines
// finishes a Tier 3 city the moment it's bought, so mass-buying several - or just clicking "Connect all
// affordable" a few times in a row as cash refills - used to cut short and restart a fresh positive event, with
// its own instant-cash payout, on every single completion. This treats a burst of Tier 3 completions as one
// trigger instead of one per city (bug reported: "multiple lump payments"). It is measured against Opening Party
// itself, not against events in general: an ordinary build that happens to finish soon after the game opens or
// after some other event still gets its party.
const OPENING_PARTY_COOLDOWN_MS = 5000
// Set while the game loads if a Tier 3 city finished building during an absence (it finishes before the first tick
// can see it); the tick turns it into a pending Opening Party the same way a build finishing live does.
const openingPartyOffline = { pending: false, cities: [] }
// Each city throws its Opening Party once per run. Without this, Amicable Breakups (a free disconnect with half the
// cost refunded) let one Tier 3 city be disconnected and reconnected over and over for a fresh positive event every
// few seconds. Part of the run: a retire or a new game clears it (SaveManager's AUX_KEYS).
const OPENING_PARTY_CITIES_KEY = 'hyperloop_opening_party_cities'
// Notes these finished cities as having had their party, and returns the names of those that had not had one yet this run
function recordOpeningPartyCities(cities) {
  if (cities.length === 0) return []
  let done
  try { done = new Set(JSON.parse(localStorage.getItem(OPENING_PARTY_CITIES_KEY)) || []) } catch { done = new Set() }
  const fresh = cities.filter(c => !done.has(c.name))
  if (fresh.length === 0) return []
  fresh.forEach(c => done.add(c.name))
  try { localStorage.setItem(OPENING_PARTY_CITIES_KEY, JSON.stringify([...done])) } catch { /* storage full */ }
  return fresh.map(c => c.name)
}

const OFFLINE_RATE = 1.0;
// Reputation for each Global Event boost the player has in a connected city (once per event: App's globalEventsExperienceTick)
const GLOBAL_EVENT_CAMPAIGN_REP = 10;

// The cities a rank-up is offering are kept in storage (with whether its free re-roll is unused) until one is
// picked, so reloading the page can't swap the offer for a fresh, free one. Anything that no longer matches
// what can be unlocked is dropped.
const CITY_OFFER_KEY = 'hyperloop_rankup_offer';
const FIRST_UNLOCK_KEY = 'hyperloop_first_unlock_nudge';
function readSavedCityOffer(progressionManager, waitingRankUps) {
  if (!(waitingRankUps > 0)) return null;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(CITY_OFFER_KEY)); } catch { return null; }
  if (!saved || !Array.isArray(saved.names) || saved.names.length === 0) return null;
  const unlockable = progressionManager.getUnlockableCities(allCities);
  const cities = saved.names.map(name => unlockable.find(city => city.name === name));
  if (cities.some(city => !city)) return null;
  return { cities, freeReroll: saved.freeReroll === true };
}
// A brand-new game is "onboarding pending" from the moment the home city is picked until the welcome popup is closed.
// Nothing is earned in that time (income, offline pay, daily bonus, Work clicks), so no rank-up or reward popup can
// pile up behind the welcome popup.
const onboardingPending = () => localStorage.getItem('hyperloop_onboarding_pending') === '1';
const SECONDS_IN_A_DAY = 86400;
// A positive instant-cash event (Government Grant, Prestigious Award, Insurance Payout) pays 5% of a day's income
// (it was 10%, which with how often these fire made lump payments a major income source; Pizza Parties still doubles it).
const INSTANT_CASH_DAY_FRACTION = 0.05;
// That is £0 if nothing is earning yet (e.g. a freshly unlocked city with no developments built). A reward that
// gives nothing reads as broken, so it never pays out less than this floor.
const MIN_INSTANT_CASH_BONUS = 10000;
// Same problem in reverse for the negative instant-cash-loss events (Lawsuit Filed, Regulatory Fine, Emergency
// Repairs): they cost 2% of a day's income, which is £0 for a new or quiet terminal and reads as a broken event.
const MIN_INSTANT_CASH_LOSS = 2500;
// Same reasoning again for the Daily Bonus: 25% (or 50% with Commemorative Displays) of a day's income is £0
// for a new or quiet terminal, which reads as a broken reward rather than a login bonus.
const MIN_DAILY_BONUS = 25000;
// A delayed loop's compensation used to be a flat delayMinutes*£1000 regardless of how much the terminal
// actually earns - fine early on, but trivial once income has grown, unlike the instant-cash-loss events
// above which scale with a day's income. Instead this pays out DELAY_COMPENSATION_MULTIPLIER times whatever
// income that delay's share of a day would have earned - angry passengers expect more than just their fare
// back - floored the same way as the other instant-cash effects so it's never £0 for a new/quiet terminal.
const DELAY_COMPENSATION_MULTIPLIER = 3;
const MIN_DELAY_COMPENSATION = 2500;
// The Antarctic finale unlocks once every regular city is connected (bug #115).
const REGULAR_CITY_COUNT = allCities.filter(c => c.continent !== 'Antarctica').length;
// The Global Events now (the same for every player: utils/globalEvents.js), brought up to date only when one of them is
// due to end (city income asks for them many times a second)
let globalEventsState = null;
function globalEventsNow() {
  const now = Date.now();
  if (!globalEventsState || now >= nextGlobalEventChange() || now < globalEventsState.at) globalEventsState = ensureGlobalEvents(now);
  return globalEventsState;
}
// An event as it works for this player: with Local Promoters (a Layer 3 Prestige upgrade), boosts are stronger and cuts
// gentler (data/globalEvents.js promotedMultiplier). Used for their income and wherever a city's effect is shown; the
// achievements still go by the kind of event (Jackpot is "a x3 Global Event", not a x2.5 one promoted).
function forPlayer(e) {
  return e && PrestigeManager.owns('localPromoters') ? { ...e, multiplier: promotedMultiplier(e.multiplier) } : e;
}
// Global Events used to be rolled for each player and saved; they're worked out from the time now, so that's not needed
try { localStorage.removeItem('hyperloop_global_events'); } catch { /* nothing to tidy */ }
// And when new events were last announced, from when every event starting in your cities had a toast (only boosts do now,
// with their Reputation)
try { localStorage.removeItem('hyperloop_global_events_announced'); } catch { /* nothing to tidy */ }

// A gap between ticks longer than this (laptop asleep, tab frozen) is treated as offline time.
// Shorter gaps are normal for background tabs, which browsers slow to about one tick a minute.
const LONG_GAP_SECONDS = 120;

// ---- Single active tab (bug #83) ----
// Only one tab may run the game. Any other tab shows a notice and never ticks or saves,
// otherwise each tab's autosave overwrites the other's progress.
const TAB_LOCK_KEY = 'hyperloop_active_tab';
const TAKEOVER_REQUEST_KEY = 'hyperloop_takeover_request';
// Hidden tabs can be throttled to about one tick a minute, so a lock only counts as
// abandoned after 90 seconds without a heartbeat.
const TAB_LOCK_STALE_MS = 90000;

function readTabLock() {
  try { return JSON.parse(localStorage.getItem(TAB_LOCK_KEY)); } catch { return null; }
}

function claimTabLock(id, force = false) {
  const lock = readTabLock();
  // A lock stamped ahead of now is from before the computer's clock was put back, not from a tab running now (tabs share
  // the clock, and a live one restamps it every tick): it used to count as fresh until real time caught up with it
  const age = Date.now() - lock?.at;
  if (!force && lock && lock.id !== id && age > -2000 && age < TAB_LOCK_STALE_MS) return false;
  localStorage.setItem(TAB_LOCK_KEY, JSON.stringify({ id, at: Date.now() }));
  releaseTabLockOnLeave(id);
  return true;
}

// Lets go of the lock as the page goes, from the moment it's taken. App's own leaving handler does this too (along with
// saving), but it's only set up once the game's first render is on screen: reloading before then (a quick double F5
// while the game was still starting) left this page's lock behind, and the reloaded page then said the game was
// "already running in another tab" - itself - until the lock went stale 90 seconds later.
let releaseRegistered = false;
function releaseTabLockOnLeave(id) {
  if (releaseRegistered) return;
  releaseRegistered = true;
  const release = () => { if (readTabLock()?.id === id) { try { localStorage.removeItem(TAB_LOCK_KEY); } catch { /* storage unavailable */ } } };
  window.addEventListener('pagehide', release);
  window.addEventListener('beforeunload', release);
}

// ---- Farewell queue (bug #65) ----
// Departures whose farewell window is open wait in a queue, so one opening while another is on
// screen waits its turn instead of replacing it. Stored under the old key (as a list).
const DEPARTURE_KEY = 'hyperloop_active_departure';
const FIRST_LOOP_PROMPT_KEY = 'hyperloop_first_loop_prompt';
// Arrivals share the queue (their greeting uses the same popup), so their ids are kept apart from departures'.
const departureId = dep => `${dep.kind === 'arrival' ? 'arr_' : ''}${dep.time}_${dep.name}`;
// A farewell whose window closed more than a minute ago is dropped, however it got left behind.
// True while a popup overlay is on screen: a direct child of .App whose class says "overlay" and that isn't hidden
const popupIsCoveringApp = () => {
  const app = document.querySelector('.App');
  return !!app && Array.from(app.children).some(el => typeof el.className === 'string' && el.className.includes('overlay') && el.style.display !== 'none');
};
// Tells React when that might have changed: an element added or removed, or a style (the hidden popups) changed
const watchForPopups = (onChange) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  return () => observer.disconnect();
};
// Wraps the page behind the popups without adding a box of its own, so layout stays exactly as it was
const BEHIND_POPUPS_STYLE = { display: 'contents' };
// Stepping into the game (see enterFade below): a backstop for removing the black in case the fade's own end is never
// reported (the fade itself is 1s, plus a 0.15s rest, on .enter-fade-out in App.css)
const ENTER_FADE_BACKSTOP_MS = 2500;
// A Celebrity Sighting marks one departure in the next few hours as the celebrity's: it is always a VIP (see the tick)
const CELEBRITY_DEPARTURE_KEY = 'hyperloop_celebrity_departure';
const stillOpen = dep => !dep.expiresAt || Date.now() < dep.expiresAt + 60000;
// A departure that waited its turn still gets at least 30 seconds on screen.
const withMinimumWindow = dep => ({ ...dep, expiresAt: Math.max(dep.expiresAt || 0, Date.now() + 30000) });
function saveDepartureQueue(queue) {
  if (queue.length > 0) localStorage.setItem(DEPARTURE_KEY, JSON.stringify(queue));
  else localStorage.removeItem(DEPARTURE_KEY);
}

function takeOverAndReload() {
  sessionStorage.setItem('hyperloop_takeover', '1');
  window.location.reload();
}

// Reads like a ref: .current is the oldest waiting trigger that is ready, assigning one queues it, assigning null
// removes the one that was read. At most 6 wait; the oldest is dropped beyond that. A trigger with a `readyAt` time
// (a farewell or greeting, which should be posted about a little later) isn't ready until then.
function makeTriggerQueue() {
  const queue = []
  let served = null
  const isReady = t => !t.readyAt || t.readyAt <= Date.now()
  return {
    get current() { served = queue.find(isReady) ?? null; return served },
    // A trigger that was waiting for its time and is ready now
    get hasDue() { return queue.some(t => t.readyAt && isReady(t)) },
    set current(value) {
      if (value === null || value === undefined) {
        const i = served ? queue.indexOf(served) : queue.findIndex(isReady)
        if (i >= 0) queue.splice(i, 1)
        served = null
      } else { queue.push(value); if (queue.length > 6) queue.shift() }
    },
  }
}

// Passengers don't post about a farewell or a greeting the moment it happens: between 1 and 5 minutes later
const socialPostDelay = () => Date.now() + 60000 + Math.floor(Math.random() * 240000)
// A press conference's Hyper-Link post comes about five minutes after it (4.5 to 5.5), and 15 Reputation or less of the
// 50 on offer counts as a poor showing
const PRESS_POST_DELAY_MS = 270000
const PRESS_POOR_REP = 15
// After Collect, how long before the press conference's Reputation (and the Daily Bonus's own) lands on the counter with
// the Reputation sound: long enough that it follows the collect sound and the popup closing, rather than playing over them
const DAILY_REP_ARRIVAL_MS = 700

// Press conference Reputation already won for a Daily Bonus that hasn't been collected yet: the answers so far of the
// saved meeting, while a bonus is waiting. Only read as the game opens (a reload part-way through), to keep it off the
// counter until Collect, the same as it is when it's won
function pendingPressRep() {
  try {
    if (!localStorage.getItem('hyperloop_pending_daily')) return 0;
    const meeting = loadMeeting();
    return Array.isArray(meeting?.answers) ? meeting.answers.reduce((sum, a) => sum + (Number.isFinite(a?.rep) && a.rep > 0 ? a.rep : 0), 0) : 0;
  } catch { return 0; }
}

function App() {
    // One id per page. It's kept on window rather than in state, so a hot reload while developing
  // (which restarts App with fresh state in the same page) isn't mistaken for a second tab.
  const [tabId] = useState(() => (window.__hyperloopTabId ??= Math.random().toString(36).slice(2) + Date.now().toString(36)));
  const [blockedByOtherTab, setBlockedByOtherTab] = useState(() => {
    const takeover = sessionStorage.getItem('hyperloop_takeover') === '1';
    sessionStorage.removeItem('hyperloop_takeover');
    return !claimTabLock(tabId, takeover);
  });
  const blockedRef = useRef(blockedByOtherTab);
  // Set just before Delete Save or Import reloads the page, so the save-on-close below can't write the old game back over the result.
  const leavingRef = useRef(false);
  const [rankManager] = useState(() => new RankManager());
  const [progressionManager] = useState(() => new ProgressionManager(rankManager));
  const [economyManager] = useState(() => {
    const em = new EconomyManager(progressionManager);
    em.coordinates = cityCoordinates;
    // Global Events (utils/globalEvents.js): a city's own event multiplies its income once the feature has opened
    em.cityEventAt = (name, ms) => (isFeatureUnlocked('globalEvents', rankManager.rank) ? forPlayer(globalEventAt(globalEventsNow(), name, ms)) : null);
    return em;
  });
  const [timeManager] = useState(() => new TimeManager());
  const [constructionManager] = useState(() => new ConstructionManager(progressionManager, timeManager));

  const [savedData] = useState(() => {
    if (!hasSave()) return null;
    const data = loadGame(progressionManager, rankManager);
    // Departures from before loop numbers existed get theirs now, before anything reads the boards (the ticker reads
    // them as it mounts, ahead of the mount effect that also does this)
    if (!blockedByOtherTab) numberUnnumberedLoops(progressionManager.purchasedCities);
    return data;
  });
  // The press conference's Reputation is saved as each answer is won, but held off the counter until the Daily Bonus
  // is collected, when it arrives all at once with the Reputation sound (pressHeldRef, below)
  const [initialPressRep] = useState(() => pendingPressRep());

  // The terminal's own lifetime creation date - unlike createdAt below (this run's own start, reset by every
  // prestige), this never resets, so Founders' Hall and the Progress page's Terminal Age stat both read this
  // instead. Declared here (ahead of offlineData's own useState below) because calculateFreshOffline, called
  // synchronously inside that initializer, needs it in scope before createdAt itself exists.
  const [lifetimeCreatedAt] = useState(() => getLifetimeCreatedAt(savedData?.createdAt || Date.now()));

  // Achievements are kept apart from the run, so a prestige doesn't touch them. A game from before achievements
  // starts its farewell total from the farewells already given.
  const [achievements] = useState(() => {
    const am = new AchievementManager();
    am.seedCounter('farewells', savedData?.farewellsGiven || 0);
    // The best rank so far: this run, or any finished run
    am.raiseCounter('highestRank', Math.max(rankManager.rank, ...PrestigeManager.getHistory().map(r => Number(r.rank) || 0)));
    // Upgrades already made in this run count too (a game from before this achievement)
    am.seedCounter('devUpgrades', Object.values(progressionManager.developmentUpgradeLevels || {}).reduce((sum, n) => sum + (Number(n) || 0), 0));
    am.seedCounter('cityUpgrades', Object.values(progressionManager.cityLineLevels || {}).reduce((sum, n) => sum + (Number(n) || 0), 0));
    // The Manager's own posts still in the feed count, for a game from before the posting achievements, and one that went
    // semi-viral or flopped there earns its achievement (also covers a reload before its announcement came)
    const ownPosts = readStoredList('hyperloop_hyperlink_feed').filter(p => p && p.isManager && isManagerPostId(p.id));
    am.seedCounter('posts', ownPosts.length);
    am.seedCounter('postFlops', ownPosts.filter(p => p.outcome === 'flop').length);
    am.seedCounter('postVirals', ownPosts.filter(p => p.outcome === 'viral').length);
    if (ownPosts.some(p => p.outcome === 'viral')) am.unlock('fiveMinutesOfFame');
    if (ownPosts.some(p => p.outcome === 'flop')) am.unlock('bombed');
    return am;
  });
  const [achievementQueue, setAchievementQueue] = useState([]);
  // Prestige Points an upgrade has just paid (Experimental Technology): announced on the achievement banner, with what
  // multiplied them (Five-Star Researchers, Quick Learner), instead of arriving silently. Also picks up any paid while the
  // game was loading.
  useEffect(() => {
    const announce = () => {
      const awards = PrestigeManager.unannounced.splice(0);
      if (!awards.length || !popupsOn('all')) return;
      setAchievementQueue(prev => [...prev, ...awards.map((a, i) => {
        const factor = a.boosts.reduce((total, [, f]) => total * f, 1);
        return {
          key: `prestige-award-${Date.now()}-${i}`,
          label: a.source || 'Prestige Points',
          icon: (a.source && upgradePicture(a.source)) || undefined,
          title: `+${a.points.toLocaleString('en-GB')} Prestige ${a.points === 1 ? 'Point' : 'Points'}`,
          subtitle: factor > 1 ? `×${factor} from ${a.boosts.map(([n]) => n).join(' and ')}` : undefined,
          boosted: factor > 1,
        };
      })]);
    };
    announce();
    window.addEventListener('hyperloop-prestige-award', announce);
    return () => window.removeEventListener('hyperloop-prestige-award', announce);
  }, []);
  // While the daily press conference is on, nothing pops up over it: achievement and Hyper-Link announcements wait in their
  // queue, and the Hyper-Link and email notifications (sound and bubble) are saved up, all shown once it's over
  const [quizOn, setQuizOn] = useState(false);
  const quizOnRef = useRef(false);
  const heldDuringQuiz = useRef({ achievementBubble: false, hyperlink: false, email: false });
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  // The achievement to open the page on, from the "View" on its unlock popup
  const [achievementsFocus, setAchievementsFocus] = useState(null);
  const [unseenAchievements, setUnseenAchievements] = useState(() => achievements.unseenCount);
  // 0 = no bubble; each new announcement gets a new number, so the bubble restarts
  const [achievementBubble, setAchievementBubble] = useState(0);
  const achievementBubbleTimer = useRef(null);
  // Announces newly unlocked achievements. Several at once (e.g. a game from before achievements) become one toast.
  const announceAchievements = (ids) => {
    if (!ids.length) return;
    const items = ids.length > 3
      ? [{ key: `batch-${Date.now()}`, title: `${ids.length} achievements unlocked!`, subtitle: 'Click the medal button at the bottom right to see them.' }]
      : ids.map(id => ({ key: id, id, achievement: true, title: AchievementManager.byId(id).name, subtitle: AchievementManager.byId(id).description }));
    // Not with Achievement Pop-Ups off (Settings): the red count on the medal button still shows they're there
    if (popupsOn('achievements')) setAchievementQueue(prev => [...prev, ...items]);
    // Same indications as the Hyper-Link button: pulse and red count (from the unseen total), and a bubble for 3 seconds
    setUnseenAchievements(achievements.unseenCount);
    if (!popupsOn('achievements')) return;
    if (quizOnRef.current) { heldDuringQuiz.current.achievementBubble = true; return; }
    setAchievementBubble(n => n + 1);
    clearTimeout(achievementBubbleTimer.current);
    achievementBubbleTimer.current = setTimeout(() => setAchievementBubble(0), 3000);
  };
  const markAchievementSeen = (id) => { if (achievements.markSeen(id)) setUnseenAchievements(achievements.unseenCount); };
  const unlockAchievement = (id) => { if (achievements.unlock(id)) announceAchievements([id]); };

  // Hyper-Link can be muted: no notification sound or bubble for new posts (they still arrive).
  const [hyperLinkMuted, setHyperLinkMuted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hyperloop_hyperlink_muted')) === true; } catch { return false; }
  });
  const hyperLinkMutedRef = useRef(hyperLinkMuted);
  const toggleHyperLinkMute = () => {
    const next = !hyperLinkMutedRef.current;
    hyperLinkMutedRef.current = next;
    setHyperLinkMuted(next);
    try { localStorage.setItem('hyperloop_hyperlink_muted', JSON.stringify(next)); } catch { /* storage full */ }
    if (next) unlockAchievement('shutUp');
  };

  // Emails can be muted the same way: no sound or bubble for new emails (they still arrive).
  const [emailsMuted, setEmailsMuted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hyperloop_emails_muted')) === true; } catch { return false; }
  });
  const emailsMutedRef = useRef(emailsMuted);
  const toggleEmailsMute = () => {
    const next = !emailsMutedRef.current;
    emailsMutedRef.current = next;
    setEmailsMuted(next);
    try { localStorage.setItem('hyperloop_emails_muted', JSON.stringify(next)); } catch { /* storage full */ }
  };

  // After a prestige: the terminal name carries over and the starter city is drawn for the player (null otherwise).
  const [runStart] = useState(() => hasSave() ? null : readRunStart());

  const [offlineData, setOfflineData] = useState(() => {
    if (blockedByOtherTab) return null;
    // Offline earnings are kept in storage until the player presses Collect, so closing
    // or reloading the page before then doesn't lose them (bug #84).
    let pending;
    try { pending = JSON.parse(localStorage.getItem('hyperloop_pending_offline')); } catch { pending = null; }
    const fresh = calculateFreshOffline();
    if (!pending && !fresh) return null;
    const combined = {
      offlineSeconds: (pending?.offlineSeconds || 0) + (fresh?.offlineSeconds || 0),
      awaySeconds: awaySecondsOf(pending) + awaySecondsOf(fresh),
      offlineIncome: (pending?.offlineIncome || 0) + (fresh?.offlineIncome || 0),
      ...mergeTraffic(pending, fresh),
    };
    localStorage.setItem('hyperloop_pending_offline', JSON.stringify(combined));
    return combined;
  });

  // Hands the economy the two live inputs it can't read for itself: the terminal footfall that decides what
  // developments earn, and each city's timetabled departure hour that decides what its connection earns. The tick
  // does this every second, but the offline payout and the daily bonus are worked out on load, BEFORE the first
  // tick - so without this they ran at the 10% footfall floor and at the hour the game was opened, paying
  // developments 3.5-10x too little compared with the same absence spent in a sleeping tab.
  function primeIncomeInputs() {
    const footfall = getTerminalFootfallBreakdown(progressionManager.purchasedCities);
    economyManager.setBoardLoopCount(footfall.total, footfall);
    const scheduleHours = {};
    readTimetable().forEach(entry => { scheduleHours[entry.name] = Math.floor(entry.minuteOfDay / 60); });
    economyManager.setCityScheduleHours(scheduleHours);
  }

  // What the terminal earned while the game was closed or asleep, from `startMs` for `seconds`: stepped through
  // the absence using the timetable and each day's own capacity roll, rather than from the single moment the
  // player came back (see EconomyManager.calculateOfflineIncome and makeFootfallEstimator).
  function offlineIncomeFor(startMs, seconds, bonusCreatedAt) {
    primeIncomeInputs();
    const footfallAt = makeFootfallEstimator(progressionManager.purchasedCities, readTimetable());
    return economyManager.calculateOfflineIncome(startMs, startMs + seconds * 1000, footfallAt, bonusCreatedAt) * OFFLINE_RATE;
  }
  // What Global Events added to and took from the offline pay just worked out by offlineIncomeFor, kept with the pending
  // payout and added to the Progress page's lifetime totals when it's collected (so it's counted once, however often the
  // payout is worked out or merged)
  function offlineEventEffect() {
    const effect = economyManager.lastOfflineEventEffect || { gained: 0, lost: 0 };
    return { eventGained: effect.gained * OFFLINE_RATE, eventLost: effect.lost * OFFLINE_RATE };
  }

  // The loops and passengers that passed through while away, added up across the absences waiting to be collected
  // How long the player was really away. offlineSeconds is only the part that's paid for (it stops at the offline cap),
  // so the time away is kept beside it for the Welcome back screen. A payout saved before this was kept has only the
  // paid-for time, which is then the best there is.
  function awaySecondsOf(o) {
    return o ? (o.awaySeconds ?? o.offlineSeconds ?? 0) : 0;
  }
  function mergeTraffic(a, b) {
    return {
      arrived: (a?.arrived || 0) + (b?.arrived || 0),
      departed: (a?.departed || 0) + (b?.departed || 0),
      passengers: (a?.passengers || 0) + (b?.passengers || 0),
    };
  }
  function offlineTrafficFor(startMs, seconds) {
    try { return trafficBetween(progressionManager.purchasedCities, readTimetable(), startMs, startMs + seconds * 1000); }
    catch { return { arrived: 0, departed: 0, passengers: 0 }; }
  }

  function calculateFreshOffline() {
    // Use the most recent sign of life: a stale hidden_at left by another tab must not
    // override a newer heartbeat.
    const hiddenAt = Math.max(
      parseInt(localStorage.getItem('hyperloop_hidden_at') || '0') || 0,
      parseInt(localStorage.getItem('hyperloop_heartbeat_at') || '0') || 0
    ) || null;
    localStorage.removeItem('hyperloop_hidden_at');
    // The page is open from now on, so "last seen" starts now (a crash soon after loading must not lose the gap)
    markLastSeen();
    localStorage.removeItem('hyperloop_accumulated_offline');
    if (!hiddenAt || onboardingPending()) return null;
    const awaySeconds = (Date.now() - parseInt(hiddenAt)) / 1000;
    const totalSeconds = Math.min(awaySeconds, economyManager.calculateOfflineCap());
    if (totalSeconds < 60) return null;
    // Finish any builds that completed while the player was away, so they count towards
    // offline income instead of being treated as unbuilt for the whole absence (bug #85). A Tier 3 city that
    // finishes here is noted for Opening Party, which the first tick fires once the game is entered.
    const tier3WhileAway = PrestigeManager.owns('openingParty')
      ? progressionManager.citiesUnderConstruction.filter(c => c.tier === 3 && c.underConstruction)
      : [];
    constructionManager.update();
    const partiedAway = recordOpeningPartyCities(tier3WhileAway.filter(c => !c.underConstruction));
    if (partiedAway.length > 0) { openingPartyOffline.pending = true; openingPartyOffline.cities = partiedAway; }
    // A game from before cities needed a scheduled departure to earn gets its timetable filled in first, so its
    // offline income isn't worked out from an empty timetable.
    autoScheduleExisting(progressionManager.purchasedCities);
    // Today's boards may not exist yet after a night away (the mount effect makes them, but only after this runs),
    // and the footfall below is read from them.
    ensureSchedules(progressionManager.purchasedCities);
    ensureDepartures(progressionManager.purchasedCities);
    primeIncomeInputs();
    // Paid from the moment the player left; if the absence passes the cap, it is the first stretch that counts.
    // Founders' Hall counts from the terminal's lifetime creation - lifetimeCreatedAt above is already set up by
    // this point (it's declared ahead of offlineData's own useState, unlike createdAt below, which isn't).
    const offlineIncome = offlineIncomeFor(parseInt(hiddenAt), totalSeconds, lifetimeCreatedAt);
    if (offlineIncome < 1) return null;
    return { offlineSeconds: totalSeconds, awaySeconds, offlineIncome, ...offlineEventEffect(), ...offlineTrafficFor(parseInt(hiddenAt), totalSeconds) };
  }

  const [isLoading, setIsLoading] = useState(() => hasSave() && progressionManager.purchasedCities.length > 0);
  // Whether the globe (built behind the Loading or Construction screen below, not after it) is ready to show - textures
  // decoded and sent to the graphics card, star map included, shaders compiled. Both screens' "Ready" waits on it,
  // however long it takes, so the moment either is clicked through there's nothing left to load or build.
  const [globeBuilt, setGlobeBuilt] = useState(false);
  // Stepping into the game is a fade out and a fade in, not one sudden swap: the Loading or Construction screen fades
  // its own contents away to plain black when clicked, then hands over to this black screen, which fades away to show
  // the terminal (true until the fade has ended). The fade is a CSS animation (App.css), not a timer, so a busy first
  // frame can't hold it up.
  const [enterFade, setEnterFade] = useState(false);
  useEffect(() => {
    if (!enterFade) return;
    const t = setTimeout(() => setEnterFade(false), ENTER_FADE_BACKSTOP_MS);
    return () => clearTimeout(t);
  }, [enterFade]);
  const [constructionReady, setConstructionReady] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(!!offlineData);
  const [terminalName, setTerminalName] = useState(() => savedData?.terminalName || runStart?.terminalName || 'Hyperloop Empire');
  const [createdAt] = useState(() => savedData?.createdAt || Date.now());
  economyManager.createdAt = lifetimeCreatedAt; // so the income figures on screen include the Founders' Hall bonus
  const [farewellsGiven, setFarewellsGiven] = useState(() => savedData?.farewellsGiven || 0);
  const [lastSaved, setLastSaved] = useState(() => savedData?.lastSaved || null);
  const [showSaved, setShowSaved] = useState(false);
  // True while the browser is refusing to save (storage full or blocked). Saving used to throw out of the game tick
  // every 30 seconds with nothing on screen, so progress quietly stopped being kept.
  const [saveFailed, setSaveFailed] = useState(false);
  const [balance, setBalance] = useState(() => progressionManager.balance);
  const [totalCashEarned, setTotalCashEarned] = useState(() => progressionManager.totalCashEarned);
  const [rankSet, setRankSet] = useState(() => rankManager.rank);
  // Features that open up with rank (utils/featureUnlocks.js): read live, so the tick's closures always see the current rank
  const featureOn = (id) => isFeatureUnlocked(id, rankManager.rank);
  // Whether a press conference will be waiting once the game is entered: a Daily Bonus still to collect whose press
  // conference isn't over, or today's bonus not given yet. Its questions are then picked, and everything they show and
  // play downloaded, while the Loading screen is up (utils/pressPreload.js)
  const pressConferenceDue = () => {
    try {
      if (localStorage.getItem('hyperloop_pending_daily')) return !loadMeeting()?.done;
      if (!featureOn('dailyBonus') || !hasSave()) return false;
      const lastLogin = localStorage.getItem('hyperloop_last_login');
      return lastLogin !== new Date().toDateString() && !(Date.parse(lastLogin) > Date.parse(new Date().toDateString()));
    } catch { return false; }
  };
  // The "You've unlocked ...!" popups waiting to be shown (each entry is the features one rank-up opened). The first read
  // also marks what this save has already reached as announced, so loading an old save shows nothing (see takeNewlyUnlocked).
  const [featureUnlockQueue, setFeatureUnlockQueue] = useState(() => { takeNewlyUnlocked(rankManager.rank); return []; });
  const [reputation, setReputation] = useState(() => progressionManager.reputation - initialPressRep);
  const [purchasedCitiesCount, setPurchasedCitiesCount] = useState(() => progressionManager.purchasedCities.length);
  const [activeTab, setActiveTab] = useState("Home");
  // The once-a-game "Congratulations on your first new city!" nudge (FirstUnlockModal): done once it's been answered,
  // the Cities page has been visited with a city waiting, or a second city is connected. Kept across a retire
  const [firstUnlockDone, setFirstUnlockDone] = useState(() => localStorage.getItem(FIRST_UNLOCK_KEY) === '1');
  const markFirstUnlockDone = () => { try { localStorage.setItem(FIRST_UNLOCK_KEY, '1') } catch { /* storage full: it may show once more */ } };
  const finishFirstUnlock = () => { markFirstUnlockDone(); setFirstUnlockDone(true); };
  // What's been seen of the unlocked cities and developments, for the NEW counts on the tabs (utils/newUnlocks.js). A save
  // with no list yet (from before this, or a new run) counts what's already unlocked as seen
  const seenUnlocks = useSeenUnlocks();
  useEffect(() => {
    if (seenUnlocks !== null) return;
    primeSeenUnlocks([
      ...progressionManager.unlockedCities.map(c => cityKey(c.name)),
      ...[...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades].map(d => devKey(d.name)),
    ]);
  }, [seenUnlocks]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pickedCity, setPickedCity] = useState(null);
  // Forces a re-render once pickedCity's construction timer (started by startTutorialConstruction) elapses, so
  // the Construction screen's isComplete prop (read fresh each render from purchasedCities.length) picks the
  // change up. This can't wait for the main tick below: that tick returns immediately while hasEnteredRef is
  // false, which it always is here (set the moment a city is picked) - so without this, nothing would ever call
  // constructionManager.update() to let the city finish building in the first place, and the Construction
  // screen would be stuck on "Building your terminal in <city>..." forever, for every new game and every
  // prestige run alike.
  const [, forceConstructionPulse] = useState(0);
  useEffect(() => {
    if (!pickedCity || constructionReady) return;
    const id = setInterval(() => {
      constructionManager.update();
      forceConstructionPulse(p => p + 1);
    }, 250);
    return () => clearInterval(id);
  }, [pickedCity, constructionReady, constructionManager]);
  // Tracks whether the player has actually pressed "click anywhere to enter" - on the Loading screen for a
  // returning player, or the Construction screen for a new city. Read inside the tick interval (whose closure
  // is set up once on mount, so a plain state variable would be stale there) to stop income, random events,
  // Hyper-Link posts, departure/farewell notifications and their sounds from running in the background before
  // then. Starts false whenever there's a Loading screen to get through first (see isLoading above); true only
  // for the rare case of neither screen applying (no save, or no cities yet) - isLoading starting true already
  // implies the Opening/Construction screens don't apply this session, so the two never fight over this ref.
  const hasEnteredRef = useRef(!isLoading);
  // sound.js can't read this ref, so it keeps its own copy for the one thing it needs to know: whether to play
  // anything at all right now. Set once here to start in step with hasEnteredRef above - the Loading screen then
  // flips it the moment it's actually clicked (not 500ms later, once its own fade-out finishes and onComplete
  // below fires), so the click's own opening-audio sound isn't the one thing this silences.
  useState(() => { setEntered(!isLoading, false); return null });
  // Station announcements' welcome each time the player steps in, and the once-a-day special-day greeting, from now on
  // (utils/announcer.js); like every other sound they wait until the player is in
  useEffect(() => {
    startAnnouncer(
      () => progressionManager.purchasedCities[0]?.name,
      (name) => progressionManager.purchasedUpgrades.some(u => u.name === name) || progressionManager.purchasedDevelopments.some(d => d.name === name),
    )
  }, [progressionManager]);
  const [pendingRankUps, setPendingRankUps] = useState(() => parseInt(localStorage.getItem('hyperloop_pending_rankups') || '0') || 0);
  // Persist unclaimed rank-ups so a reload before pressing Claim doesn't lose them.
  useEffect(() => { if (!blockedRef.current) localStorage.setItem('hyperloop_pending_rankups', pendingRankUps) }, [pendingRankUps]);
  const [claimedCity, setClaimedCity] = useState(null);
  // The cities unlocked by "Claim all", while their summary is on screen
  const [claimAllCities, setClaimAllCities] = useState(null);
  // Upgrade Reputation bonuses waiting to be shown after the reveal they belong to ({ title, banner, amount,
  // afterUpgradeReveal }): Passenger Appreciation Initiatives (city reveal) and Expanded Family Rooms (milestone reveal).
  // The next one up is paBonus (derived below, once revealedUpgradeQueue exists), shown as a banner at the top.
  const [bonusQueue, setBonusQueue] = useState([]);
  const paBonusPending = useRef(null);
  // Reputation already in the save for an upgrade bonus whose banner hasn't shown yet. The counter leaves it out
  // (the game loop re-syncs the counter every tick, so it would otherwise pay out before the banner says so).
  // Also the press conference's Reputation until its Daily Bonus is collected (pressHeldRef is how much of this is that).
  const heldRepRef = useRef(initialPressRep);
  const pressHeldRef = useRef(initialPressRep);
  // The same, for the Daily Bonus popup: Double can still be paid for with what the press conference has won
  const [pressHeld, setPressHeld] = useState(initialPressRep);
  const shownReputation = () => progressionManager.reputation - heldRepRef.current;
  // Set after "Claim all developments": the list of everything that was waiting in the reveal queue
  const [claimAllDevs, setClaimAllDevs] = useState(null);
  const [departureQueue, setDepartureQueue] = useState(() => {
    let queue;
    try {
      const saved = JSON.parse(localStorage.getItem(DEPARTURE_KEY));
      queue = Array.isArray(saved) ? saved : saved ? [saved] : [];   // older saves stored just one
    } catch { queue = []; }
    // The farewell that was on screen ran out while the game was closed. Only real entries (a city and a time) are kept:
    // a damaged one holding null stopped the game loading
    queue = queue.filter(d => d !== null && typeof d === 'object' && typeof d.name === 'string' && typeof d.time === 'string').filter(stillOpen);
    if (queue[0]) queue[0] = withMinimumWindow(queue[0]);
    return queue;
  });
  const activeDeparture = departureQueue[0] || null;
  // Video Message: a purely cosmetic queue. The farewell/greeting itself is credited the instant it fires (see
  // giveFarewellRef below), never queued here, so nothing in this list can expire or be missed - this is only
  // what VideoMessageToast shows once nothing more important is already on screen. Not persisted: if the game
  // closes before it's shown, the credit already happened, so there's nothing left to show it for.
  const [videoMessageFlashQueue, setVideoMessageFlashQueue] = useState([]);
  // Video Message's banner is up: an achievement's waits for it (and it waits for theirs), so neither cuts the other off
  const [videoBannerUp, setVideoBannerUp] = useState(false);
  // While an upgrade's Reputation bonus banner is up (RepBonusToast), for the same turn-taking
  const [bonusBannerUp, setBonusBannerUp] = useState(false);
  // The bonuses whose Reputation has already landed on the counter, so a banner shown twice can't pay it out twice
  const landedBonuses = useRef(new WeakSet());
  // Removes this particular departure (not just "the first one"), so running twice is harmless.
  const finishDeparture = (dep) => setDepartureQueue(queue => {
    const next = queue.filter(d => departureId(d) !== departureId(dep));
    if (next[0] && departureId(next[0]) !== departureId(queue[0])) next[0] = withMinimumWindow(next[0]);
    saveDepartureQueue(next);
    return next;
  });
  // Everything a farewell pays out and records. Used by the farewell popup's button, and by Video Message, which sends
  // it straight from the tick so a popup that is open (the daily bonus overnight, say) can't make the farewell expire.
  function giveFarewell(dep, repGain) {
    // Personal Styling Retinue's first-loop-of-the-day bonus (see getFarewellRepGain/isFirstLoopToday in
    // EconomyManager) is spent the moment a greet or farewell is actually credited - checked and marked here, the
    // one place every path (the farewell popup, Video Message for both departures and arrivals) funnels through,
    // so it can never pay out twice in the same day. An arrival counts for this (unlike the farewell total below).
    if (economyManager.hasUpgrade('firstLoopTripleRep') && economyManager.isFirstLoopToday()) {
      localStorage.setItem('hyperloop_last_farewell_date', new Date().toDateString());
    }
    // Greeting an arrival pays the same Reputation (and VIP bonus, and Personal Image Branding cash) as a farewell.
    // It doesn't count towards the farewell total, and it sets off its own kind of post.
    if (dep?.kind === 'arrival') {
      progressionManager.addReputation(repGain ?? 5);
      const arrivalCity = allCities.find(c => c.name === dep.name);
      const greetCash = arrivalCity ? economyManager.getFarewellCityIncomeBonus(arrivalCity) : 0;
      if (greetCash > 0) {
        progressionManager.addBonusCash(greetCash);
        setBalance(progressionManager.balance);
      }
      achievements.addCounter('greetings');
      progressionManager.greetingsGiven += 1;
      if (dep?.vip) { achievements.addCounter('vips'); unlockAchievement('veryImportantPassenger'); }
      triggerSave();
      finishDeparture(dep);
      // A VIP's greeting has its own posts (vipArrival in hyperLinkData.js), and an ordinary greeting's while that list is empty
      const greetingKind = dep?.vip && POSTS.vipArrival?.length ? 'vipArrival' : 'arrivalGiven';
      const greetingPost = { type: greetingKind, data: { city: dep?.name }, readyAt: socialPostDelay() };
      hyperLinkTriggerRef.current = greetingPost;
      return;
    }
    progressionManager.addReputation(repGain ?? 5);
    // Personal Image Branding: +10% of the departing city's daily income per farewell. A bonus rather than income, so it
    // goes in as bonus cash and doesn't count towards XP (several farewells a day were a steady extra source of ranks).
    const farewellCity = allCities.find(c => c.name === dep?.name);
    const farewellCash = farewellCity ? economyManager.getFarewellCityIncomeBonus(farewellCity) : 0;
    if (farewellCash > 0) {
      progressionManager.addBonusCash(farewellCash);
      setBalance(progressionManager.balance);
    }
    const newCount = farewellsRef.current + 1;
    farewellsRef.current = newCount;
    achievements.addCounter('farewells');
    if (dep?.vip) { achievements.addCounter('vips'); unlockAchievement('veryImportantPassenger'); }
    // A farewell to a loop leaving Casablanca for Paris
    if (dep?.name === 'Paris' && progressionManager.purchasedCities[0]?.name === 'Casablanca') unlockAchievement('wellAlwaysHaveParis');
    // A farewell to a loop leaving Los Angeles for Tokyo
    if (dep?.name === 'Tokyo' && progressionManager.purchasedCities[0]?.name === 'Los Angeles') unlockAchievement('soFancy');
    setFarewellsGiven(newCount);
    triggerSave(newCount);
    finishDeparture(dep);
    // The celebrity's farewell gets its own kind of post: passengers wondering who it was, never saying. A VIP's gets its
    // own too (vipFarewell in hyperLinkData.js), and an ordinary farewell's posts while that list is empty
    const farewellKind = dep?.celebrity ? 'celebrityFarewell' : dep?.vip && POSTS.vipFarewell?.length ? 'vipFarewell' : 'farewellGiven';
    const farewellPost = { type: farewellKind, data: { city: dep?.name }, readyAt: socialPostDelay() };
    hyperLinkTriggerRef.current = farewellPost;
  }
  // The tick is set up once, so it calls the newest copy through this
  const giveFarewellRef = useRef(null);
  giveFarewellRef.current = giveFarewell;

  // A delay popup that hasn't been answered survives a reload, so it can't be skipped for free (bug #94).
  const [activeDelay, setActiveDelay] = useState(() => {
    try {
      const d = JSON.parse(localStorage.getItem('hyperloop_pending_delay'));
      const ok = d && typeof d.name === 'string' && typeof d.originalTime === 'string' && typeof d.newTime === 'string'
        && Number.isFinite(d.delayMinutes) && Number.isFinite(d.compensation);
      return ok ? d : null;
    } catch { return null; }
  });
  const [devRevealQueue, setDevRevealQueue] = useState(() => {
    // Mark home city rewards as shown BEFORE building the queue
    if (progressionManager.purchasedCities.length > 0) {
      const homeCity = progressionManager.purchasedCities[0];
      const shownEarly = readStoredList('hyperloop_shown_reveals');
      homeCity.rewards.forEach(r => {
        if (!shownEarly.includes(r.name)) shownEarly.push(r.name);
      });
      localStorage.setItem('hyperloop_shown_reveals', JSON.stringify(shownEarly));
    }
    const shown = readStoredList('hyperloop_shown_reveals')
    const allUnlocked = [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades]
    if (progressionManager.purchasedCities.length <= 1) return []
    const homeCityRewardNames = new Set((progressionManager.purchasedCities[0]?.rewards || []).map(r => r.name));
    return allUnlocked.filter(d => !shown.includes(d.name) && !homeCityRewardNames.has(d.name))
  });
    // A new game is marked "onboarding pending" as soon as the home city is picked, so a reload
  // at any point before the welcome popup is closed still shows it.
  const [showOnboarding, setShowOnboarding] = useState(() =>
    localStorage.getItem('hyperloop_onboarding_pending') === '1' && progressionManager.purchasedCities.length > 0);
  const [hasFreeReroll, setHasFreeReroll] = useState(() => readSavedCityOffer(progressionManager, pendingRankUps)?.freeReroll ?? false);
  const [showNotEnoughRep, setShowNotEnoughRep] = useState(false);
  // Opened by refuseForReputation (utils/notEnoughRep.js) the first time something priced in Reputation is refused
  useEffect(() => {
    const open = () => setShowNotEnoughRep(true);
    window.addEventListener(NOT_ENOUGH_REP_EVENT, open);
    return () => window.removeEventListener(NOT_ENOUGH_REP_EVENT, open);
  }, []);
  // The Shop (opened from the top bar) and what the player owns and has equipped from it
  const [showShop, setShowShop] = useState(false);
  const [showGlobalEvents, setShowGlobalEvents] = useState(false);
  // The Journal: null when closed, or { offered } - the cities on offer, when it was opened from the city choice
  const [showJournal, setShowJournal] = useState(null);
  const [cosmetics, setCosmetics] = useState(() => readCosmetics());
  const [revealedUpgradeQueue, setRevealedUpgradeQueue] = useState([]);
  // The bonus banner due next: a milestone's waits until the upgrade reveal queue is empty
  const paBonus = (bonusQueue[0] && !(bonusQueue[0].afterUpgradeReveal && revealedUpgradeQueue.length > 0)) ? bonusQueue[0] : null;
  const [activeEvent, setActiveEvent] = useState(() => {
    const saved = localStorage.getItem('hyperloop_active_event')
    if (!saved) return null
    try {
      const event = JSON.parse(saved)
      if (Date.now() > event.expiresAt) {
        localStorage.removeItem('hyperloop_active_event')
        return null
      }
      // Round up so an event with under a second left still counts down and ends (bug #99)
      return { ...event, durationSeconds: Math.max(1, Math.ceil((event.expiresAt - Date.now()) / 1000)) }
    } catch { return null }
  });
  const [showEventModal, setShowEventModal] = useState(false);
  const [dailyLoginData, setDailyLoginData] = useState(null);
  // No station announcements while the daily bonus is waiting to be collected, or for two minutes after (utils/announcer.js)
  useEffect(() => { setDailyBonusWaiting(!!dailyLoginData) }, [dailyLoginData]);
  const [showMobileWarning, setShowMobileWarning] = useState(() => window.innerWidth < 900);
  const [showSecretCityModal, setShowSecretCityModal] = useState(false);
  // The Antarctic Peninsula connected: the finale's payoff popup, with the Aurora reward it gave (utils/antarcticReward.js)
  const [networkComplete, setNetworkComplete] = useState(null);
  const [preSelectedCity, setPreSelectedCity] = useState(null);
  const [milestoneQueue, setMilestoneQueue] = useState([]);
  // Development-count milestones waiting to be shown (see checkDevelopmentMilestones and data/developmentMilestones.js)
  const [devMilestoneQueue, setDevMilestoneQueue] = useState([]);
  // Categories a rank milestone has just handed an item to (Commemorative Displays, Anniversary Sales, ...), so a development
  // milestone that item reaches says "You now have" rather than "You've built" (see checkDevelopmentMilestones)
  const rankGiftCategories = useRef(new Set());
  const [cityClaimPending, setCityClaimPending] = useState(false);
  // The very first city of a first game, picked by the player: Accept on its "You've unlocked ...!" card goes straight to the
  // Cities page, where it's waiting to be connected (and its intro explains what to do), rather than a "Congratulations on
  // your first new city! Take me there" popup first (FirstUnlockModal, still there if the first city comes any other way)
  const [firstCityToCities, setFirstCityToCities] = useState(false);
  // The Progress page's "You've collected N rewards!" popup is up: milestones and other popups wait for it
  const [progressClaimOpen, setProgressClaimOpen] = useState(false);
  // The Prestige page's "Go to Early Retirement": the Development page opens with Early Retirement's popup up
  const [openRetirementOnDev, setOpenRetirementOnDev] = useState(false);
  const [showDepartureBoard, setShowDepartureBoard] = useState(false)
  // The prompt after the first city is connected (nothing departs until it is scheduled), and whether the board opens
  // straight onto the Schedule loop screen
  const [showFirstLoop, setShowFirstLoop] = useState(false)
  // Read by the game tick (which can't see the state itself), and whether the prompt's own Automate button was used - then
  // it stays up to show what was scheduled
  const showFirstLoopRef = useRef(false)
  useEffect(() => { showFirstLoopRef.current = showFirstLoop }, [showFirstLoop])
  const firstLoopAutomatedRef = useRef(false)
  // The first-loop prompt is answered (scheduled, automated, or put off with Later), so it isn't shown again
  const markFirstLoopSeen = () => { try { localStorage.setItem(FIRST_LOOP_PROMPT_KEY, '1') } catch { /* storage blocked */ } }
  const [boardOpensSchedule, setBoardOpensSchedule] = useState(false)
  useEffect(() => { if (!showDepartureBoard) setBoardOpensSchedule(false); }, [showDepartureBoard]);
  const topOffset = activeEvent ? 145 : 113
  // Posts older than two days are dropped as soon as the game loads, so after days away the phone
  // doesn't show week-old posts or an old unread count (bug #135).
  const [hyperLinkFeed, setHyperLinkFeed] = useState(() => {
    try {
      const stored = readStoredList('hyperloop_hyperlink_feed')
      // Posts from older versions also carried their whole picture; drop it, the id is enough (bug #134)
      const fresh = stored.filter(p => p.timestamp > Date.now() - 172800000).map(p => { const rest = { ...p }; delete rest.pfp; return rest })
      if (fresh.length !== stored.length || stored.some(p => 'pfp' in p)) localStorage.setItem('hyperloop_hyperlink_feed', JSON.stringify(fresh))
      // The old picture table could never be read back and only grew
      localStorage.removeItem('hyperloop_hyperlink_user_pfps')
      return fresh
    } catch { return [] }
  })
  const [hyperLinkUnread, setHyperLinkUnread] = useState(() => {
    const unread = Math.min(parseInt(localStorage.getItem('hyperloop_hyperlink_unread') || '0') || 0, hyperLinkFeed.length)
    localStorage.setItem('hyperloop_hyperlink_unread', unread)
    return unread
  })
  const [hyperLinkOpen, setHyperLinkOpen] = useState(false)
  const [hyperLinkBubble, setHyperLinkBubble] = useState(false)
  // How many posts the badge was showing right as the phone opened - hyperLinkUnread itself gets zeroed in the
  // same click, so the modal needs its own copy to know which posts to open as still "new" (see HyperLink.jsx).
  const [hyperLinkOpenUnread, setHyperLinkOpenUnread] = useState(0)

  // Keep ref in sync so tick loop can check without stale closure
  useEffect(() => { hyperLinkOpenRef.current = hyperLinkOpen }, [hyperLinkOpen])
  useEffect(() => { terminalNameRef.current = terminalName }, [terminalName])
  // Triggers wait in a short queue, so two things happening close together each get their post (bug #135).
  // (There used to be a parallel `hyperLinkTrigger` React state mirroring this ref on every assignment below -
  // nothing ever read the state itself, only the ref, so it did nothing but force a full re-render of App and
  // every mounted child, including the always-mounted 3D globe, each time - often once a second.)
  const [hyperLinkTriggerRef] = useState(makeTriggerQueue)
  const hyperLinkOpenRef = useRef(false)
  const nextPostTick = useRef(60 + Math.floor(Math.random() * 120))
  // When a farewell or greeting post comes due it goes out at once, not at the next scheduled post. If nothing could be
  // posted, this holds it back for 30 seconds so it isn't retried every second.
  const dueRetryTick = useRef(0)
  // Shared between every kind of post (the regular random-interval ones and the official reaction posts fired
  // straight from delay/event handlers) so two of them can never land on top of each other: an official post used
  // to go straight into the feed with no spacing at all, so handling two delays in quick succession (or a delay
  // landing right as an event closes) could post twice within the same second. This holds the next moment a post
  // is allowed to actually appear - each call reserves the next 5-second slot in order, so a burst of triggers
  // queues up cleanly instead of racing to the same moment. Nothing about this changes the regular posts' own
  // much coarser 60-180s cadence (nextPostTick, above) - it only stops the visible appearance of any two posts
  // from being less than 5 seconds apart.
  const MIN_POST_GAP_MS = 5000
  const nextAllowedPostTimeRef = useRef(0)
  // The single place any post - regular or official - is actually appended to the feed. Nothing about the sound,
  // notification bubble or unread badge happens until the post actually lands (never for a delayed one in advance),
  // so a queued post reads as arriving exactly when it appears, not when it was generated.
  const pushHyperLinkPost = (post) => {
    const now = Date.now()
    const runAt = Math.max(now, nextAllowedPostTimeRef.current)
    nextAllowedPostTimeRef.current = runAt + MIN_POST_GAP_MS
    const run = () => {
      post.timestamp = Date.now()
      const newFeed = [...readStoredList('hyperloop_hyperlink_feed'), post]
      localStorage.setItem('hyperloop_hyperlink_feed', JSON.stringify(newFeed))
      setHyperLinkFeed(newFeed)
      if (!hyperLinkOpenRef.current) {
        setHyperLinkUnread(prev => {
          const n = prev + 1
          localStorage.setItem('hyperloop_hyperlink_unread', n)
          return n
        })
        if (!hyperLinkMutedRef.current) {
          if (quizOnRef.current) { heldDuringQuiz.current.hyperlink = true; return }
          playPhoneNotificationSound()
          setHyperLinkBubble(true)
          setTimeout(() => setHyperLinkBubble(false), 3000)
        }
      }
    }
    const wait = runAt - now
    if (wait > 0) setTimeout(run, wait)
    else run()
  }

  // ---- Emails (utils/emailEngine.js): requests to the Manager. Kept in storage; the tick below sends new ones, checks
  // the agreed ones against the game, and applies the Reputation. A ref holds the latest list so the tick never reads a stale one.
  const [emails, setEmailsState] = useState(() => emailEngine.readEmails())
  const emailsRef = useRef(emails)
  const [emailsOpen, setEmailsOpen] = useState(false)
  const [emailBubble, setEmailBubble] = useState(false)
  // From the Global Events popup: { city, nonce } for the Home page to turn the globe to the city and open it
  const [globeFocus, setGlobeFocus] = useState(null)
  // Called every tick: counts each Global Event the player experiences - one on in a city they have loops running to (on
  // the timetable: an active connection, so not the home terminal, or a city connected but not scheduled, which earn
  // nothing from it), at any point while it's on, once - towards the Progress page's totals and
  // the Global Events achievements (achievement counters positiveGlobalEvents/negativeGlobalEvents, kept for good).
  // Each boost also pays GLOBAL_EVENT_CAMPAIGN_REP Reputation, with a Global Event Campaign toast and its own sound (one
  // toast for several). That's the only toast events have: one for every event starting would be too many.
  // Events in the player's cities while the game was closed count on coming back (looked for hour by hour: every event
  // lasts at least a day), for as long a stretch as offline earnings cover. Which have been counted is kept (hyperloop_global_events_experienced) until each one ends,
  // so one counts once even if its city is taken off and put back. The moment counted up to only ever moves forward: with
  // the computer's clock put back, nothing more is counted until it's past that moment again (the events come from the
  // time, so winding the clock back and forward would otherwise pay for the same ones twice).
  // The badge on the Global Events button: events in the player's cities they haven't looked at yet. Opening the popup
  // marks every one on in their cities as seen (hyperloop_global_events_badge_seen, only those still on are kept), so the
  // badge goes until another reaches one of their cities - a new event, or a city connected while one is on there.
  const globalEventKey = (e) => `${e.city}@${e.start}`
  // What the state achievements need beyond the managers: the Shop's bundles (Cart Blanche, Matching Set, In Season), and
  // the Global Events on now in the cities earning for the terminal (Holy Smoke!, Jackpot, Perfect Storm, Mixed Fortunes)
  const achievementExtras = () => {
    let globalEventsMine = []
    if (featureOn('globalEvents')) {
      const earning = new Set(progressionManager.purchasedCities.filter(c => economyManager.isCityEarning(c)).map(c => c.name))
      globalEventsMine = currentGlobalEvents(globalEventsNow()).filter(e => earning.has(e.city)).map(e => ({ type: e.type, multiplier: e.multiplier }))
    }
    return { ...bundleCounts(), globalEventsMine }
  }
  // The cities connected at the last check, so one that has just finished connecting can be told apart (Chasing the
  // Crowd, Bad Timing); null until the first check, which only notes them
  const connectedAtLastCheck = useRef(null)
  const checkNewConnections = () => {
    const names = progressionManager.purchasedCities.map(c => c.name)
    const before = connectedAtLastCheck.current
    connectedAtLastCheck.current = new Set(names)
    if (!before || !featureOn('globalEvents')) return
    const home = names[0]
    const fresh = []
    for (const name of names) {
      if (before.has(name) || name === home) continue
      const event = globalEventAt(globalEventsNow(), name, Date.now())
      const id = event ? (event.multiplier >= 1 ? 'chasingTheCrowd' : 'badTiming') : null
      if (id && achievements.unlock(id)) fresh.push(id)
    }
    if (fresh.length) announceAchievements(fresh)
  }
  const myGlobalEvents = () => currentGlobalEvents(globalEventsNow())
    .filter(e => e.city !== progressionManager.purchasedCities[0]?.name && progressionManager.purchasedCities.some(c => c.name === e.city))
  const [globalEventsBadgeSeen, setGlobalEventsBadgeSeen] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem('hyperloop_global_events_badge_seen')); return new Set(Array.isArray(v) ? v : []) } catch { return new Set() }
  })
  const markGlobalEventsSeen = () => {
    const keys = myGlobalEvents().map(globalEventKey)
    setGlobalEventsBadgeSeen(new Set(keys))
    try { localStorage.setItem('hyperloop_global_events_badge_seen', JSON.stringify(keys)) } catch { /* storage full: the badge comes back next time */ }
  }
  const globalEventsExperienced = useRef(null)
  // locked: Global Events aren't open (before their rank, or after a retire until it's reached again). Nothing is counted,
  // but the moment counted up to keeps moving: otherwise reaching the rank again counted - and paid a campaign's
  // Reputation for - the events in the player's cities through the hours it was locked, as if the game had been closed
  const globalEventsExperienceTick = (locked = false) => {
    const KEY = 'hyperloop_global_events_experienced'
    const now = Date.now()
    if (globalEventsExperienced.current === null) {
      let saved
      try { saved = JSON.parse(localStorage.getItem(KEY)) } catch { saved = null }
      globalEventsExperienced.current = saved && Number.isFinite(saved.since) && Array.isArray(saved.counted)
        ? { since: saved.since, counted: new Set(saved.counted), written: now }
        : { since: now, counted: new Set(), written: 0 }
    }
    const st = globalEventsExperienced.current
    if (now < st.since) return
    if (locked) {
      st.since = now
      if (now - st.written > 60000) {
        st.written = now
        try { localStorage.setItem(KEY, JSON.stringify({ since: now, counted: [...st.counted] })) } catch { /* storage full */ }
      }
      return
    }
    const mine = new Set(progressionManager.purchasedCities.filter(c => economyManager.isCityEarning(c)).map(c => c.name))
    const found = new Map()
    if (mine.size > 0) {
      const schedule = globalEventsNow()
      const look = (t) => currentGlobalEvents(schedule, t).forEach(e => { if (mine.has(e.city)) found.set(`${e.city}@${e.start}@${e.end}`, e) })
      // While away, only as long as offline earnings would count (the first stretch of the absence, up to the offline
      // limit: two days to start with), so a long absence - or a clock wound forward - pays no more than that
      const until = Math.min(now, st.since + Math.min(economyManager.calculateOfflineCap() * 1000, 60 * 86400000))
      for (let t = st.since; t < until; t += 3600000) look(t)
      look(now)
    }
    let changed = false
    const campaigns = []
    // Campaign Trail's total started after the campaigns did: a game from before then starts it from the boosts it has
    // already been paid for (each paid GLOBAL_EVENT_CAMPAIGN_REP)
    achievements.seedCounter('campaignReputation', achievements.counter('positiveGlobalEvents') * GLOBAL_EVENT_CAMPAIGN_REP)
    for (const [key, e] of found) {
      if (st.counted.has(key)) continue
      st.counted.add(key)
      achievements.addCounter(e.multiplier >= 1 ? 'positiveGlobalEvents' : 'negativeGlobalEvents')
      if (e.multiplier >= 1) campaigns.push(e)
      changed = true
    }
    if (campaigns.length > 0) {
      const rep = GLOBAL_EVENT_CAMPAIGN_REP * campaigns.length
      progressionManager.addReputation(rep)
      achievements.addCounter('campaignReputation', rep)
      setReputation(shownReputation())
      triggerSave()
      // One: "People travelling to the Grand Prix in Monaco are flocking to your loops!" / "+10 Reputation · ×2 income
      // from Monaco for the next 1d 20h". Two or more at once (several starting together, or on coming back): one toast
      // for them all
      const still = (e) => (e.end > now ? ` · ${formatEventEffect(forPlayer(e).multiplier)} income from ${e.city} for the next ${formatEventTimeLeft(e.end, now).replace(' left', '').replace(' ', '\u00a0')}` : '')   // "1d 13h" kept on one line
      const toasts = campaigns.length > 1
        ? [{ key: `global-campaigns-${now}`, label: 'Global Event Campaigns', icon: planetIcon, sound: playGlobalEventSound,
            title: 'Your terminal is bustling with so many active global event campaigns!', subtitle: `+${rep} Reputation` }]
        : campaigns.map(e => ({
            key: `global-campaign-${e.city}-${e.start}`, label: 'Global Event Campaign', icon: globalEventIcon(e.type) || planetIcon,
            sound: playGlobalEventSound,
            title: `People travelling to the ${e.name} in ${e.city} are flocking to your loops!`,
            subtitle: `+${GLOBAL_EVENT_CAMPAIGN_REP} Reputation${still(e)}`,
          }))
      if (popupsOn('globalEvents')) setAchievementQueue(prev => [...prev, ...toasts])
    }
    // Forget the ones that have ended: nothing can find them again
    for (const key of st.counted) if (Number(key.split('@').pop()) <= now) { st.counted.delete(key); changed = true }
    st.since = now
    if (changed || now - st.written > 60000) {
      st.written = now
      try { localStorage.setItem(KEY, JSON.stringify({ since: now, counted: [...st.counted] })) } catch { /* storage full */ }
    }
  }
  const globalEventsExperienceRef = useRef(null)
  globalEventsExperienceRef.current = globalEventsExperienceTick
  // Birthday Gift (a Layer 1 Prestige upgrade): on the player's birthday, its Reputation once that year and a toast. The
  // day's x2 income is EconomyManager's (prestigeMultipliers), so it needs nothing here.
  const birthdayTick = () => {
    if (!PrestigeManager.owns('birthdayGift')) return
    const today = new Date()
    if (!isBirthday(today)) return
    const year = today.getFullYear()
    let paid = 0
    try { paid = parseInt(localStorage.getItem(BIRTHDAY_PAID_KEY) || '0') || 0 } catch { /* storage unavailable */ }
    if (paid === year) return
    try { localStorage.setItem(BIRTHDAY_PAID_KEY, String(year)) } catch { return }
    const rep = PRESTIGE_VALUES.birthdayGiftRep
    progressionManager.addReputation(rep)
    setReputation(shownReputation())
    triggerSave()
    const name = playerName().trim().split(' ')[0]
    if (popupsOn('all')) setAchievementQueue(prev => [...prev, {
      key: `birthday-${year}`, label: 'Birthday Gift', icon: giftIcon, sound: playGlobalEventSound,
      title: `Happy birthday${name ? `, ${name}` : ''}! The whole terminal is celebrating.`,
      subtitle: `+${rep} Reputation · ×${PRESTIGE_VALUES.birthdayGiftIncome} income all day`,
    }])
  }
  const birthdayTickRef = useRef(null)
  birthdayTickRef.current = birthdayTick
  const emailsOpenRef = useRef(false)
  useEffect(() => { emailsOpenRef.current = emailsOpen }, [emailsOpen])
  const setEmails = (list) => { const kept = emailEngine.writeEmails(list); emailsRef.current = kept; setEmailsState(kept) }
  const playerName = () => { try { return localStorage.getItem(emailEngine.PLAYER_NAME_KEY) || '' } catch { return '' } }
  const playerTitle = () => { try { const t = localStorage.getItem(emailEngine.PLAYER_TITLE_KEY); return emailEngine.PLAYER_TITLES.includes(t) ? t : '' } catch { return '' } }
  const applyEmailRep = (change) => {
    if (!change) return
    progressionManager.addReputation(change)
    setReputation(shownReputation())
    triggerSave()
    // Only a gain is heard; a penalty stays quiet
    if (change > 0) playReputationWorkBonusSound()
  }
  // { Food: { 'Pizza Place': 2, ... }, ... }: the upgrade level of every finished development, by category
  const devLevelsByCategory = (pm) => {
    const out = {}
    pm.purchasedDevelopments.forEach(d => { (out[d.category] ||= {})[d.name] = pm.getDevelopmentUpgradeLevel(d) })
    return out
  }
  // Milestones reached so far (development counts, city counts, whole continents, rank gifts) and whether a new one is close
  // (within two developments or cities that can be built or connected now, see emailEngine.milestoneWithinReach), for the
  // emails that ask the player to reach one
  const milestoneState = (pm) => {
    let claimed = {}
    try { const saved = JSON.parse(localStorage.getItem('hyperloop_dev_milestones')); if (saved && typeof saved === 'object' && !Array.isArray(saved)) claimed = saved } catch { /* none saved yet */ }
    let reached = 0, near = false
    const buildable = [...pm.unlockedDevelopments, ...pm.unlockedUpgrades].reduce((o, d) => ({ ...o, [d.category]: (o[d.category] || 0) + 1 }), {})
    MILESTONE_CATEGORIES.forEach(category => {
      const tiers = DEVELOPMENT_MILESTONES[category] || []
      const built = builtCount(category, pm.purchasedDevelopments, pm.purchasedUpgrades)
      const paid = Number(claimed[category]) || 0
      reached += tiers.filter(t => t.count <= paid).length
      if (emailEngine.milestoneWithinReach(tiers, built, paid, buildable[category] || 0)) near = true
    })
    const cities = pm.purchasedCities.length
    const citiesPaid = Number(claimed.Cities) || 0
    reached += CITY_MILESTONES.filter(t => t.count <= citiesPaid).length
    if (emailEngine.milestoneWithinReach(CITY_MILESTONES, cities, citiesPaid, pm.unlockedCities.length)) near = true
    reached += Object.keys(claimed).filter(k => k.startsWith('continent:')).length
    reached += claimedMilestones.current.size
    return { reached, near }
  }
  // Every number a request can be measured by, read fresh from the game
  const emailSnapshot = () => {
    const pm = progressionManager
    const continentCities = {}
    pm.purchasedCities.forEach(c => { continentCities[c.continent] = (continentCities[c.continent] || 0) + 1 })
    const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0)
    return {
      // Intimidating Aura: agreed requests to reach something have no time limit (emailEngine.updateAgreed)
      noTimeLimit: PrestigeManager.owns('intimidatingAura'),
      built: Object.fromEntries(MILESTONE_CATEGORIES.map(c => [c, builtCount(c, pm.purchasedDevelopments, pm.purchasedUpgrades)])),
      cities: pm.purchasedCities.length, continentCities,
      tier3Cities: pm.purchasedCities.filter(c => c.tier === 3).length,
      countries: new Set(pm.purchasedCities.map(c => c.country).filter(Boolean)).size,
      milestones: milestoneState(pm).reached,
      continentsConnected: Object.keys(continentCities).length,
      countryCities: pm.purchasedCities.reduce((o, c) => (c.country ? { ...o, [c.country]: (o[c.country] || 0) + 1 } : o), {}),
      morningLoops: readStoredList('hyperloop_timetable').filter(e => Number.isFinite(e?.minuteOfDay) && e.minuteOfDay >= 6 * 60 && e.minuteOfDay < 10 * 60).length,
      nightLoops: readStoredList('hyperloop_timetable').filter(e => Number.isFinite(e?.minuteOfDay) && (e.minuteOfDay >= 20 * 60 || e.minuteOfDay < 2 * 60)).length,
      rewardsClaimed: readStoredList('hyperloop_progress_rewards').length + readStoredList('hyperloop_prestige_upgrade_rewards').length,
      farewells: farewellsRef.current, greetings: pm.greetingsGiven || 0,
      timetable: readStoredList('hyperloop_timetable').length,
      // Developments removed this run (rebuilding one isn't new), and the country of the home terminal
      removedDevs: readStoredList('hyperloop_removed_developments'), homeCountry: pm.purchasedCities[0]?.country || null,
      // What is built and connected, by name, and every upgrade level: the requests count what is new since the player agreed,
      // so removing a development or disconnecting a city that was already there doesn't count against them
      builtNames: Object.fromEntries(MILESTONE_CATEGORIES.map(c => [c, [...pm.purchasedDevelopments, ...pm.purchasedUpgrades].filter(d => d.category === c).map(d => d.name)])),
      cityList: pm.purchasedCities.map(c => ({ name: c.name, country: c.country, continent: c.continent, tier: c.tier })),
      devUpgradeLevels: { ...(pm.developmentUpgradeLevels || {}) }, cityLevels: { ...(pm.cityLineLevels || {}) },
      // Which cities are on the timetable and when they leave, and how many connected cities (not the home city) aren't on it yet
      timetableEntries: readStoredList('hyperloop_timetable').filter(e => typeof e?.name === 'string').map(e => ({ name: e.name, minuteOfDay: e.minuteOfDay })),
      unscheduled: (() => { const on = new Set(readStoredList('hyperloop_timetable').map(e => e?.name)); return pm.purchasedCities.slice(1).filter(c => !on.has(c.name)).length })(),
      // Earned income and lump sums alike (Progress rewards, cash events, the daily bonus)
      cash: pm.totalCashEarned + (pm.bonusCashEarned || 0), balance: pm.balance, answered: achievements.counter('emailsAnswered'),
      waitingEmails: emailsRef.current.filter(e => e.state === 'new').length,
      // Which emails are still waiting for an answer, and which went unanswered, for the request to answer the inbox
      waitingIds: emailsRef.current.filter(e => e.state === 'new').map(e => e.id), ignoredIds: emailsRef.current.filter(e => e.state === 'ignored').map(e => e.id),
      delaysCompensated: achievements.counter('delaysCompensated'), delaysRefused: achievements.counter('delaysRefused'),
      negativeEvents: achievements.counter('negativeEvents'), positiveEvents: achievements.counter('positiveEvents'),
      repEarned: pm.lifetimeReputationEarned, reputation: pm.reputation,
      devLevels: devLevelsByCategory(pm),
      rank: rankManager.rank, devUpgrades: sum(pm.developmentUpgradeLevels), cityUpgrades: sum(pm.cityLineLevels),
      shopOwned: readCosmetics().owned.length, work: achievements.counter('work'),
      likes: readStoredList('hyperloop_hyperlink_liked').filter(id => !isManagerPostId(id)).length, renames: Object.keys(pm.developmentNames || {}).length, renamesDone: achievements.counter('devRenames'),
      // The level a new development or city line opens at (Colour Theory hands over Level 1 for free), so building or
      // connecting something new isn't counted as upgrading it
      devStartLevel: PrestigeManager.owns('colourTheory') ? 1 : 0, cityStartLevel: PrestigeManager.owns('colourTheory') ? 1 : 0,
    }
  }
  // What the terminal earns in an hour, on average over the next day and with no event running. Falls back to the income
  // right now (with any event switched off) if the day can't be worked out.
  const usualIncomePerHour = () => {
    try {
      const day = offlineIncomeFor(Date.now(), 24 * 3600, lifetimeCreatedAt) / 24
      if (Number.isFinite(day) && day > 0) return day
    } catch { /* fall back below */ }
    const saved = economyManager.activeEvent
    economyManager.activeEvent = null
    try { return economyManager.calculateDailyIncome(null, lifetimeCreatedAt) * 3600 } finally { economyManager.activeEvent = saved }
  }
  // What a new request may ask for right now: only things the player can actually do
  const emailContext = (snap) => {
    const pm = progressionManager
    const cats = new Set([...pm.unlockedDevelopments, ...pm.unlockedUpgrades].map(d => d.category).filter(c => MILESTONE_CATEGORIES.includes(c)))
    const continents = {}
    pm.unlockedCities.forEach(c => { continents[c.continent] = (continents[c.continent] || 0) + 1 })
    const owned = readCosmetics()
    let cheapest = Infinity
    Object.entries(SHOP_ITEMS).forEach(([category, items]) => items.forEach(item => {
      if (item.tier === 'supporter' || !(item.cost > 0) || isOwned(owned, category, item.id)) return
      cheapest = Math.min(cheapest, item.cost)
    }))
    return {
      snap, waitingEmails: emailsRef.current.filter(e => e.state === 'new').length, waitingIds: emailsRef.current.filter(e => e.state === 'new').map(e => e.id),
      // Roughly the chance that any one random event is a negative one that is not held back (events start at EVENT_MIN_RANK)
      negativeEventChance: (perkActive('crisisAvoidanceSpecialists') || rankManager.rank < EVENT_MIN_RANK || !hasScheduledLoop()) ? 0
        : (1 - Math.min(1, economyManager.getUpgradeSum('positiveEventBoost'))) * 0.5 * (1 - economyManager.getNegativeEventReduction()),
      // Delayed loops come up at random (never with Bulletproof Planning)
      delaysPossible: !PrestigeManager.owns('bulletproofPlanning'),
      // Good events happen from EVENT_MIN_RANK on (and are the only kind with Crisis Avoidance)
      positiveEventChance: (rankManager.rank < EVENT_MIN_RANK || !hasScheduledLoop()) ? 0 : (perkActive('crisisAvoidanceSpecialists') ? 1 : 0.5),
      // The terminal's usual income: the next day's earnings averaged, with no event running (an income event can multiply it
      // eight times for a few minutes, and the evening rush is a third above the day's average), for the cash and rank requests
      incomePerHour: usualIncomePerHour(),
      // How many loops arrive and leave a day (one per connected city, one per timetabled loop), for greetings and farewells
      arrivalsPerDay: Math.max(0, pm.purchasedCities.length - 1),
      departuresPerDay: (() => { const connected = new Set(pm.purchasedCities.slice(1).map(c => c.name)); return readTimetable().filter(e => connected.has(e.name)).length })(),
      // Upgrade levels still to be bought: on the developments that earn money, and on the lines that can be upgraded
      devLevelsLeft: pm.purchasedDevelopments.filter(d => d.revenue).reduce((n, d) => n + Math.max(0, MAX_DEV_LEVEL - pm.getDevelopmentUpgradeLevel(d)), 0),
      cityLevelsLeft: pm.purchasedCities.filter(c => pm.getCityLineUpgradeCostInfo(c)).reduce((n, c) => n + Math.max(0, MAX_LINE_LEVEL - pm.getCityLineLevel(c)), 0),
      available: { categories: [...cats], continents, citiesTotal: pm.unlockedCities.length, countries: pm.unlockedCities.reduce((o, c) => (c.country ? { ...o, [c.country]: (o[c.country] || 0) + 1 } : o), {}) },
      // Hyper-Link only posts while a loop is scheduled; without one, the unliked posts already in the feed are all there is to like
      postsComing: hasScheduledLoop(),
      unlikedPosts: (() => { const liked = new Set(readStoredList('hyperloop_hyperlink_liked')); return readStoredList('hyperloop_hyperlink_feed').filter(p => p && !p.isManager && !liked.has(p.id)).length })(),
      // A development or city milestone is within reach, and how many Progress rewards are waiting to be claimed
      milestoneNear: milestoneState(pm).near,
      rewardsWaiting: waitingRewards(pm).total,
      // Tier 3 cities still waiting to be connected
      tier3Available: pm.unlockedCities.filter(c => c.tier === 3).length,
      // Countries the terminal has no city in yet, among the cities that can still be connected
      newCountriesAvailable: new Set(pm.unlockedCities.map(c => c.country).filter(c => c && !pm.purchasedCities.some(p => p.country === c))).size,
      // How many developments of each category can still be built (they leave these lists once bought)
      // (not counting ones removed earlier this run, which wouldn't be new)
      buildableByCategory: (() => { const removed = new Set(readStoredList('hyperloop_removed_developments')); return [...pm.unlockedDevelopments, ...pm.unlockedUpgrades].reduce((o, d) => (MILESTONE_CATEGORIES.includes(d.category) && !removed.has(d.name) ? { ...o, [d.category]: (o[d.category] || 0) + 1 } : o), {}) })(),
      // No "buy something from the Shop" request until the Shop has opened up (utils/featureUnlocks.js)
      shopCheapest: cheapest === Infinity || !featureOn('shop') ? 0 : cheapest,
      // The XP (cash earned) still needed for the next rank; Infinity at the top rank
      rankXpToNext: rankManager.rank >= MAX_RANK ? Infinity : rankManager.getCumulativeXP(rankManager.rank) - rankManager.xp,
      // The XP still needed to go up 1, 2 and 3 ranks (Infinity past the top rank)
      rankXpToRanks: [1, 2, 3].map(n => rankManager.rank + n > MAX_RANK ? Infinity : rankManager.getCumulativeXP(rankManager.rank + n - 1) - rankManager.xp),
      unrenamed: pm.purchasedDevelopments.filter(d => !pm.developmentNames?.[d.name]).length,
      // Any built development can be renamed (again), and every rename counts
      renamable: pm.purchasedDevelopments.length,
      devsWithUpgrade: pm.purchasedDevelopments.filter(d => d.revenue).length,
      // How many finished developments of each category can still be upgraded (not at the top level yet)
      // (with the player's own name for it, when it has one, for the emails that name it)
      upgradableDevs: pm.purchasedDevelopments.filter(d => pm.getDevelopmentUpgradeCostInfo(d)).map(d => ({ name: d.name, category: d.category, customName: pm.hasCustomDevelopmentName(d) ? pm.getDevelopmentName(d) : null })),
      upgradableByCategory: pm.purchasedDevelopments.reduce((o, d) => (pm.getDevelopmentUpgradeCostInfo(d) ? { ...o, [d.category]: (o[d.category] || 0) + 1 } : o), {}),
    }
  }
  // How the player treated a character's request is remembered, and mentioned in their next email
  const noteEmailOutcome = (email) => {
    if (!email.character) return
    emailEngine.writeCast(emailEngine.noteOutcome(emailEngine.readCast(), email.character, email.state))
  }
  const announceEmail = () => {
    if (emailsMutedRef.current) return
    if (quizOnRef.current) { heldDuringQuiz.current.email = true; return }
    playNewEmailSound()
    // The sound plays wherever the player is, including in the inbox; the bubble only when it isn't open, and Email
    // Pop-Ups are on (Settings)
    if (emailsOpenRef.current || !popupsOn('emails')) return
    setEmailBubble(true)
    setTimeout(() => setEmailBubble(false), 3000)
  }
  // Called every tick (about once a second) from the game tick, once the player is in the game
  const emailTick = () => {
    const now = Date.now()
    const fulfilledToasts = []
    const settledUnread = []
    const snap = emailSnapshot()
    let list = emailsRef.current
    let changed = false
    let announced = false
    list = list.map(e => {
      let next = e
      // A sender's reply to a finished request arrives a few minutes after it, and counts as a new email when it does
      if (e.state !== 'new' && e.state !== 'agreed') {
        next = emailEngine.deliverOutcome(e, now)
        if (next !== e) { changed = true; announced = true }
        // A reply left unopened for a day settles itself (emailEngine.settleUnread): paid now, with a toast below
        const settled = emailEngine.settleUnread(next, now)
        if (settled !== next) { changed = true; settledUnread.push(settled); next = settled }
        return next
      }
      if (e.state === 'new' && now - e.createdAt >= emailEngine.IGNORE_AFTER_MS) {
        next = emailEngine.refuse(e, playerName(), PrestigeManager.owns('toneChecker'), now, true)
        // (the Reputation it carries is paid when the reply is opened, see readEmail)
        noteEmailOutcome(next)
      } else if (e.state === 'agreed') {
        next = emailEngine.updateAgreed(e, snap, now)
        if (next.state !== 'agreed') {
          noteEmailOutcome(next)
          if (next.state === 'fulfilled') {
            achievements.addCounter('emailsFulfilled')
            // Announced at once, like an achievement; the sender's reply follows a few minutes later
            fulfilledToasts.push({ key: `email-${next.id}`, id: 'atYourService', label: null, sound: playRequestDoneSound, title: 'Request fulfilled!', subtitle: 'A response should arrive shortly' })
          }
          // A missed request (deadline passed, or a "keep above" number dipped) is announced the same way
          if (next.state === 'failed') {
            fulfilledToasts.push({ key: `email-failed-${next.id}`, label: null, icon: requestFailedIcon, sound: playRequestFailedSound, title: 'Request failed!', subtitle: 'A response should arrive shortly' })
          }
        }
      }
      if (next !== e) { changed = true; if (next.state !== e.state && !next.read) announced = true }
      return next
    })
    // The schedule only runs while the game is open and the terminal has two cities. A tab in the background is slowed to about
    // one tick a minute, which still counts in full; a longer gap (a sleeping laptop) counts for at most ten minutes
    const prev = emailLastTickRef.current
    emailLastTickRef.current = now
    if (progressionManager.purchasedCities.length >= 2) {
      const step = emailEngine.stepMeta(emailEngine.readMeta(), prev ? Math.min(now - prev, emailEngine.MAX_STEP_MS) : 0, now)
      let meta = step.meta
      // Nothing is chosen while a city or development is being built (20 seconds to a few minutes): until it is finished it counts as
      // neither there nor still to do, so an email picked now could ask for what the build is about to do ("Expanding into Africa"
      // while the first African city goes up) or count on what it is about to use up. The email waits for the build to finish.
      const building = progressionManager.citiesUnderConstruction.some(c => c.underConstruction) || progressionManager.developmentsUnderConstruction.some(d => d.underConstruction)
      if (step.due && !building) {
        // No limit on how many can be open at once: only MAX_PER_DAY a day (stepMeta)
        const cast = emailEngine.ensureCast(emailEngine.readCast())
        emailEngine.writeCast(cast)
        const email = emailEngine.generateEmail(emailContext(snap), { now, playerName: playerName(), playerTitle: playerTitle(), cast, used: emailEngine.readUsed(), today: meta.senders || [], open: list.filter(emailEngine.isOpen).map(e => e.templateKey).filter(Boolean) })
        if (email) {
          // The cast names every character at the first email, so a character's first email of their own is noted: the
          // press conference's Journalist cameo (pressCorps.js cameoReporter) waits until she has actually written
          const metCast = emailEngine.noteMet(cast, email.character)
          if (metCast !== cast) emailEngine.writeCast(metCast)
          // Having mentioned how they were last treated, the character doesn't say it again
          if (email.referredBack) emailEngine.writeCast(emailEngine.forgetOutcome(metCast, email.character))
          // Remembered as sent; when every email that could be done had been sent, the list starts again from this one
          if (email.templateKey) emailEngine.writeUsed(email.usedRestart ? [email.templateKey] : emailEngine.markUsed(emailEngine.readUsed(), email.templateKey, email.templateGroup))
          list = [...list, email]
          meta = emailEngine.afterArrival(meta, email.character || 'public')
          changed = true
          announced = true
        } else meta = emailEngine.retryLater(meta)
      }
      emailEngine.writeMeta(meta)
    }
    // Finished emails leave the Inbox a day after they finish - never while it is open, so nothing vanishes from under the player
    if (!emailsOpenRef.current) { const fresh = emailEngine.dropOld(list, now); if (fresh !== list) { list = fresh; changed = true } }
    if (changed) { setEmails(list); if (announced) announceEmail() }
    if (settledUnread.length) settleUnreadReplies(settledUnread, now)
    if (fulfilledToasts.length && popupsOn('emails')) setAchievementQueue(prev => [...prev, ...fulfilledToasts])
  }
  // Pays the replies that settled unopened, with one toast for them all ("Unopened reply settled", "Rashid Aziz: −25 Reputation").
  // The toast brings the sound: the Reputation sound for a gain, nothing for a loss (as when a reply is opened)
  const settleUnreadReplies = (settled, now) => {
    const total = settled.reduce((sum, e) => sum + (e.repChange || 0), 0)
    if (total) { progressionManager.addReputation(total); setReputation(shownReputation()); triggerSave() }
    const rep = `${total > 0 ? '+' : total < 0 ? '−' : ''}${Math.abs(total)} Reputation`
    if (!popupsOn('emails')) return
    setAchievementQueue(prev => [...prev, {
      key: `email-settled-${now}`, label: 'Mail', icon: emailIcon, sound: total > 0 ? playReputationWorkBonusSound : () => {},
      title: settled.length === 1 ? 'Unopened reply settled' : `${settled.length} unopened replies settled`,
      subtitle: settled.length === 1 ? `${settled[0].sender.name}: ${rep}` : `${rep} in all`,
    }])
  }
  const emailTickRef = useRef(null)
  const emailLastTickRef = useRef(0)
  emailTickRef.current = emailTick
  // Run just before money from while the game was closed lands (the Daily Bonus, offline earnings): a request whose deadline passed
  // while the game was closed is judged on what was done by then, not on that money. The game tick runs it within a second of
  // entering anyway; this covers a Collect pressed sooner
  const checkEmailDeadlines = () => { if (!blockedRef.current && featureOn('emails')) emailTickRef.current?.() }
  // What emailEngine.agreeBlocked needs, read live (the inbox asks on every render)
  const emailAgreeSnap = () => {
    const pm = progressionManager
    return {
      balance: pm.balance, reputation: pm.reputation, devUpgradeLevels: pm.developmentUpgradeLevels, maxDevLevel: MAX_DEV_LEVEL,
      // For "connect N new countries" and the like: what the player has, and what the whole game holds (EMAIL_WORLD)
      cityList: pm.purchasedCities.map(c => ({ name: c.name, country: c.country, continent: c.continent, tier: c.tier })),
      builtNames: Object.fromEntries(MILESTONE_CATEGORIES.map(c => [c, [...pm.purchasedDevelopments, ...pm.purchasedUpgrades].filter(d => d.category === c).map(d => d.name)])),
      removedDevs: readStoredList('hyperloop_removed_developments'), world: EMAIL_WORLD,
      // The most a "keep at least ... in the bank" request already agreed to asks to keep (paying up front mustn't break it)
      holdCashTarget: Math.max(0, ...emailsRef.current.filter(e => e.state === 'agreed' && e.type === 'holdCash').map(e => e.target)),
    }
  }
  // Returns false when nothing was answered (so the inbox keeps the Agree and Refuse buttons)
  const respondToEmail = (id, agree) => {
    const e = emailsRef.current.find(x => x.id === id)
    if (!e || e.state !== 'new') return false
    // A request that can no longer be done can't be agreed to (the money to pay up front is gone, a number to keep above has already
    // dropped below it, the development to upgrade is maxed): the inbox says why
    if (agree && emailEngine.agreeBlocked(e, emailAgreeSnap())) { playNotEnoughFundsSound(); return false }
    // Paying upfront takes the money the moment the player agrees
    if (agree && e.type === 'payUpfront') {
      progressionManager.addCash(-e.target)
      setBalance?.(progressionManager.balance)
    }
    achievements.addCounter('emailsAnswered')
    const next = agree
      ? emailEngine.agree(e, emailSnapshot(), playerName())
      : emailEngine.refuse(e, playerName(), PrestigeManager.owns('toneChecker'))
    // Agreeing pays its small bonus now; refusing costs Reputation when the sender's reply is opened
    if (agree) applyEmailRep(next.repChange)
    if (!agree) { noteEmailOutcome(next); unlockAchievement('stopAsking') }
    setEmails(emailsRef.current.map(x => x.id === id ? next : x))
    return true
  }
  // Opening a sender's reply is when the Reputation it carries (a reward, a penalty) actually comes in
  const readEmail = (id) => {
    const e = emailsRef.current.find(x => x.id === id)
    if (!e || e.read) return
    if (e.repPending) applyEmailRep(e.repChange)
    setEmails(emailsRef.current.map(x => x.id === id ? { ...x, read: true, repPending: false } : x))
  }
  const unreadEmails = emails.filter(e => !e.read).length
  const secretCityTriggered = useRef(false);
  // Claims are remembered by the upgrade's name. Saves from before Early Retirement and Founders' Hall swapped ranks
  // remember them by rank (rank_50 was Founders' Hall, rank_100 was Early Retirement), so those are turned into names.
  const LEGACY_MILESTONE_CLAIMS = { rank_10: 'Commemorative Displays', rank_25: 'Anniversary Sales', rank_50: "Founders' Hall", rank_100: 'Early Retirement' };
  const milestoneKey = (milestone) => `milestone_${milestone.upgradeName}`;
  const claimedMilestones = useRef(new Set(
    readStoredList('hyperloop_claimed_milestones')
      .flatMap(key => LEGACY_MILESTONE_CLAIMS[key] ? [key, `milestone_${LEGACY_MILESTONE_CLAIMS[key]}`] : [key])
  ));
  // utils/rankMilestones.js (the Journal reads the same list)
  const MILESTONES = RANK_MILESTONES;
  // What the XP bar shows at its right-hand end: the nearest rank above this one that opens a feature (one never reached
  // on any run) or hands over a rank milestone's upgrade (each run). Two on the same rank are named together
  const nextRankReward = (() => {
    const highest = highestRankReached(rankSet);
    const upcoming = [
      ...FEATURES.filter(f => f.rank > highest && !f.silent).map(f => ({ rank: f.rank, text: f.name })),
      ...MILESTONES.filter(m => m.rank > rankSet).map(m => ({ rank: m.rank, text: m.upgradeName })),
    ];
    if (upcoming.length === 0) return null;
    const rank = Math.min(...upcoming.map(u => u.rank));
    return { rank, text: upcoming.filter(u => u.rank === rank).map(u => u.text).join(' and ') };
  })();
  // The Journal (utils/journal.js) notes every city and development as it's first offered, unlocked, connected or built.
  // Checked after each render, but only written when something has changed (the counts and the offer, compared first)
  const journalSig = useRef('');
  useEffect(() => {
    const pm = progressionManager;
    const sig = [pm.unlockedCities.length, pm.purchasedCities.length, pm.citiesUnderConstruction.length, pm.unlockedDevelopments.length,
      pm.unlockedUpgrades.length, pm.purchasedDevelopments.length, pm.purchasedUpgrades.length, (cityChoices || []).map(c => c.name).join(','),
      PrestigeManager.getHistory().length, rankSet >= 40].join('|') + '|' + PRESTIGE_UPGRADES.filter(u => PrestigeManager.owns(u.id)).length;
    if (sig === journalSig.current) return;
    journalSig.current = sig;
    syncJournal({
      seenCities: [...pm.unlockedCities, ...pm.purchasedCities, ...pm.citiesUnderConstruction, ...(cityChoices || [])].map(c => c.name),
      connectedCities: pm.purchasedCities.map(c => c.name),
      // Every Prestige upgrade is on show once the Prestige tab is open
      seenDevs: [...pm.unlockedDevelopments, ...pm.unlockedUpgrades, ...pm.developmentsUnderConstruction, ...pm.purchasedDevelopments, ...pm.purchasedUpgrades].map(d => d.name)
        .concat(highestRankReached(rankSet) >= 40 ? PRESTIGE_UPGRADES.map(u => u.name) : []),
      builtDevs: [...pm.purchasedDevelopments, ...pm.purchasedUpgrades].map(d => d.name)
        .concat(PRESTIGE_UPGRADES.filter(u => PrestigeManager.owns(u.id)).map(u => u.name)),
      // When this run connected or built each one, so those from before the Journal keep their real dates
      dates: { cities: pm.cityConnectedDates || {}, devs: pm.developmentBuiltDates || {} },
    });
  });
  // A milestone can be noticed by more than one path (the load check, a rank-up while playing, a skipped rank), so it
  // goes into the queue once however often it is asked for: a second entry handed the reward over twice.
  const queueMilestone = (milestone) => setMilestoneQueue(prev => prev.some(m => m.rank === milestone.rank) ? prev : [...prev, milestone]);

  // Hands a milestone's reward straight to the player and marks it claimed - the same thing MilestoneModal's own
  // "Continue" does. `silent` skips the reveal popup (and Expanded Family Rooms' bonus popup) entirely instead of
  // queueing it: Government Grants uses this for every milestone its rank jump skips past (giveGovernmentGrant,
  // below), since popping up a "Continue" screen for Rank 10 and another for Rank 25 right as a fresh run starts
  // would get in the way of the grant itself rather than feel like an earned reward.
  const claimMilestone = (milestone, { silent = false } = {}) => {
    const upgrade = allUpgrades.find(u => u.name === milestone.upgradeName);
    // Already handed over (a duplicate queue entry, or already owned some other way): mark it claimed, pay nothing twice
    if (claimedMilestones.current.has(milestoneKey(milestone)) || (upgrade && progressionManager.purchasedUpgrades.some(u => u.name === upgrade.name))) {
      claimedMilestones.current.add(milestoneKey(milestone));
      localStorage.setItem('hyperloop_claimed_milestones', JSON.stringify([...claimedMilestones.current]));
      return;
    }
    if (upgrade && upgrade.effectType === 'earlyRetirement') {
      // Unlocked, not owned: the reveal popup comes from the unlock itself
      if (!progressionManager.unlockedUpgrades.includes(upgrade) && !progressionManager.hasEarlyRetirement()) {
        progressionManager.unlockedUpgrades.push(upgrade);
      }
    } else if (upgrade) {
      progressionManager.purchasedUpgrades.push(upgrade);
      rankGiftCategories.current.add(upgrade.category);
      // Dated like anything bought, so its card shows when it arrived instead of no date at all
      progressionManager.recordBuiltDate(upgrade);
      prevUpgradesCount.current = progressionManager.purchasedUpgrades.length;
      // It is an upgrade the player now owns, so it gets the upgrade popup with its effect (bug #172)
      if (!silent) setRevealedUpgradeQueue(prev => [...prev, upgrade]);
    }
    // Expanded Family Rooms (Bologna): every rank-based milestone also pays a flat reputation bonus on top of its usual
    // special-unlock reward.
    if (progressionManager.purchasedUpgrades.some(u => u.effectType === 'milestoneReputationBonus')) {
      const bonus = progressionManager.purchasedUpgrades
        .filter(u => u.effectType === 'milestoneReputationBonus')
        .reduce((sum, u) => sum + u.effectValue, 0);
      // Into the save now; the counter and sound wait for the banner that follows the upgrade reveal. Silent: no banner,
      // so it isn't held back either (it used to be, and stayed off the counter until the next reload)
      progressionManager.addReputation(bonus);
      if (!silent) {
        heldRepRef.current += bonus;
        setBonusQueue(prev => [...prev, {
          title: 'Expanded Family Rooms', upgrade: 'Expanded Family Rooms',
          banner: 'Families are joining the milestone celebrations',
          amount: bonus, afterUpgradeReveal: true, id: `efr-${Date.now()}-${Math.random()}`,
        }]);
      }
    }
    claimedMilestones.current.add(milestoneKey(milestone));
    localStorage.setItem('hyperloop_claimed_milestones', JSON.stringify([...claimedMilestones.current]));
  };
  // Reputation for building the first, 5th, 10th... development of a category this run (data/developmentMilestones.js).
  // The highest tier already reached in each category is remembered for the run in hyperloop_dev_milestones, so removing a
  // development and building it again can't pay twice. Reaching several tiers in one go (a save from before milestones
  // existed, or a bulk claim) shows one popup per category for the highest tier, paying every tier passed. The Reputation
  // goes into the save at once and is held back from the counter until the popup's button, the way Passenger Appreciation does.
  // `silent` pays at once with no popup: for Government Grants' jump, whose rank-milestone items are handed over quietly too.
  const checkDevelopmentMilestones = ({ silent = false } = {}) => {
    let claimed = {};
    try {
      const saved = JSON.parse(localStorage.getItem('hyperloop_dev_milestones'));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) claimed = saved;
    } catch { /* nothing saved yet, or damaged: start from none */ }
    const reachedNow = [];
    MILESTONE_CATEGORIES.forEach(category => {
      const built = builtCount(category, progressionManager.purchasedDevelopments, progressionManager.purchasedUpgrades);
      const done = Number.isFinite(claimed[category]) ? claimed[category] : 0;
      const reached = DEVELOPMENT_MILESTONES[category].filter(t => t.count <= built && t.count > done);
      if (reached.length === 0) return;
      const top = reached[reached.length - 1];
      claimed[category] = top.count;
      // Reached because a rank milestone just handed over an item of this category: the popup says "You now have"
      const gifted = rankGiftCategories.current.has(category);
      reachedNow.push({ category, count: top.count, reputation: reached.reduce((sum, t) => sum + t.reputation, 0), gifted });
    });
    rankGiftCategories.current.clear();
    // Cities connected, and whole continents (see CITY_MILESTONES / CONTINENT_MILESTONES)
    const ownedNames = new Set(progressionManager.purchasedCities.map(c => c.name));
    const cityDone = Number.isFinite(claimed.Cities) ? claimed.Cities : 0;
    const cityTiers = CITY_MILESTONES.filter(t => t.count <= ownedNames.size && t.count > cityDone);
    if (cityTiers.length > 0) {
      const top = cityTiers[cityTiers.length - 1];
      claimed.Cities = top.count;
      reachedNow.push({ kind: 'cities', category: 'Cities', count: top.count, reputation: cityTiers.reduce((sum, t) => sum + t.reputation, 0) });
    }
    Object.entries(CONTINENT_MILESTONES).forEach(([continent, tier]) => {
      const key = `continent:${continent}`;
      if (claimed[key]) return;
      const cities = allCities.filter(c => c.continent === continent);
      if (cities.length === 0 || !cities.every(c => ownedNames.has(c.name))) return;
      claimed[key] = 1;
      reachedNow.push({ kind: 'continent', category: continent, count: cities.length, reputation: tier.reputation });
    });
    if (reachedNow.length === 0) return;
    localStorage.setItem('hyperloop_dev_milestones', JSON.stringify(claimed));
    if (silent) {
      reachedNow.forEach(m => progressionManager.addReputation(m.reputation));
      setReputation(shownReputation());
    } else {
      reachedNow.forEach(m => { progressionManager.addReputation(m.reputation); heldRepRef.current += m.reputation; });
      setDevMilestoneQueue(prev => [...prev, ...reachedNow]);
    }
    triggerSave();
  };
  const claimedCityRef = useRef(null);

  const activeEventRef = useRef((() => {
    const saved = localStorage.getItem('hyperloop_active_event')
    if (!saved) return null
    try {
      const event = JSON.parse(saved)
      if (Date.now() > event.expiresAt) return null
      return event
    } catch { return null }
  })());
  // Bumped every time fireEvent starts a new event, so a still-pending expiry setTimeout from an event Opening
  // Party cut short can tell it is no longer the current one and skip clearing the event that replaced it.
  const eventGenerationRef = useRef(0);
  // A timed event's tally, for the pop-up when it ends ("Profits Through the Roof earned you +£1.2 million"): the boost or
  // cut makes passive income and Work earnings change on their own, which nobody can feel unless they're told the total.
  // Work: the extra (or lost) from each click, added up as it's earned. Passive: the event's own figures (its usual income
  // per second, kept on the event when it fired, times the time it ran), so a reload partway through still counts it all.
  const eventWorkTallyRef = useRef(0);
  const eventsSummarised = useRef(new Set());
  const summariseTimedEvent = (ev) => {
    if (!ev || !(ev.durationSeconds > 0) || !ev.effect || eventsSummarised.current.has(ev.expiresAt)) return;
    eventsSummarised.current.add(ev.expiresAt);
    const mult = ev.effect.multiplier;
    let amount = 0;
    if (ev.effectType === 'passiveBoost' || ev.effectType === 'passivePenalty') {
      const ran = Math.max(0, (Math.min(Date.now(), ev.expiresAt) - (ev.startedAt || ev.expiresAt)) / 1000);
      amount = (ev.baseIncome || 0) * (mult - 1) * ran;
    } else if (ev.effectType === 'workBoost' || ev.effectType === 'workPenalty') {
      amount = eventWorkTallyRef.current;
    }
    eventWorkTallyRef.current = 0;
    amount = Math.round(amount);
    if (!amount || !popupsOn('terminalEvents')) return;
    const positive = amount > 0;
    const what = ev.effectType.startsWith('work') ? 'your Work earnings' : 'passive income';
    setAchievementQueue(prev => [...prev, {
      key: `event-over-${ev.expiresAt}`, label: 'Event over', icon: positive ? increaseIcon : decreaseIcon,
      title: `${ev.title} is over`,
      subtitle: positive ? `It earned you an extra £${formatCompact(amount)} in ${what}` : `It cost you £${formatCompact(-amount)} in ${what}`,
    }]);
  };

  // Tracks which unlocked development/upgrade names have already been queued
  // for a reveal popup (whether or not the player has dismissed it yet).
  // Name-based, not count-based, because unlockedDevelopments/unlockedUpgrades
  // can shrink (e.g. disconnectCity removes unbuilt rewards) as well as grow —
  // a length/slice comparison desyncs the moment that happens and silently
  // drops later reveals. Seeded from the queue the component already computed
  // above so nothing already pending gets re-added.
  const queuedRevealNames = useRef(null);
  if (queuedRevealNames.current === null) {
    queuedRevealNames.current = new Set(devRevealQueue.map(d => d.name));
  }
  const triggeredDepartures = useRef(new Set(
    readStoredList('hyperloop_triggered_departures').filter(key => typeof key === 'string')
  ));
  // Departures whose final call has been put to the station announcer (today's, as for the farewells above)
  const finalCallsAnnounced = useRef(new Set(
    readStoredList(FINAL_CALLS_ANNOUNCED_KEY).filter(key => typeof key === 'string')
  ));
  const triggeredDelays = useRef(new Set());
  const tickCount = useRef(0);
  const prevPurchasedCount = useRef(progressionManager.purchasedCities.length);
  // Which developments were built at the last check. Names, not a count: one can be removed as another finishes.
  const prevDevNames = useRef(new Set(progressionManager.purchasedDevelopments.map(d => d.name)));
  const prevUpgradesCount = useRef(progressionManager.purchasedUpgrades.length);
  const prevRank = useRef(rankManager.rank);
  const farewellsRef = useRef(savedData?.farewellsGiven || 0);
  const lastTickTimeRef = useRef(Date.now());
  // Seconds the clock has been turned back while playing, taken off the next long gap (see the tick)
  const clockOwedRef = useRef(0);
  const playtimePending = useRef(0);
  const lastModalClearedAt = useRef(Date.now() + 180000);
  const lastEventTime = useRef(Date.now());
  const lastOpeningPartyTime = useRef(0);
  // An Opening Party owed but not yet shown: it waits for the player to have entered and for any other popup to close
  const openingPartyPendingRef = useRef(false);
  // The cities the owed party is for, so its event popup can say whose party it is
  const openingPartyCitiesRef = useRef([]);
  // See the otherPopupOpen effect below, which keeps this in sync each render - read by the tick's
  // event-firing checks so a new event can't start counting down while its own modal couldn't show yet.
  const otherPopupOpenRef = useRef(false);
  const rankSetRef = useRef(rankManager.rank);
  const terminalNameRef = useRef(terminalName);
  const gameStartTime = useRef(Date.now());


  // Lobbying Suavity turns the rank-up's random city into a choice
  const lobbying = PrestigeManager.owns('lobbyingSuavity');
  const [showCityPicker, setShowCityPicker] = useState(false);
  // The cities a rank-up currently offers to choose from (null when none is on offer)
  const [cityChoices, setCityChoices] = useState(() => readSavedCityOffer(progressionManager, pendingRankUps)?.cities ?? null);
  useEffect(() => {
    if (blockedRef.current) return;
    if (cityChoices) localStorage.setItem(CITY_OFFER_KEY, JSON.stringify({ names: cityChoices.map(city => city.name), freeReroll: hasFreeReroll }));
    else localStorage.removeItem(CITY_OFFER_KEY);
  }, [cityChoices, hasFreeReroll]);
  const queuePassengerBonus = ({ amount, cityNames }) => setBonusQueue(prev => [...prev, {
    title: 'Passenger Appreciation Initiative', upgrade: 'Passenger Appreciation Initiatives',
    banner: `Loyal passengers can win tickets to ${cityNames.length === 1 ? cityNames[0] : `${cityNames.length} new cities`}`,
    amount, id: `pa-${Date.now()}-${Math.random()}`,
  }]);
  // Takes the rank-up: unlocks the city (drawn at random, or chosen) and pays the rank-up bonuses.
  const claimRankUp = (newCity, chosen) => {
    if (claimedCityRef.current) return;
    if (newCity) {
      progressionManager.unlockCity(newCity);
      claimedCityRef.current = newCity;
      setCityClaimPending(true);
      setTimeout(() => setClaimedCity(newCity), 300);
      if (chosen && !firstUnlockDone && localStorage.getItem(FIRST_UNLOCK_KEY) !== '1' && PrestigeManager.getHistory().length === 0
          && progressionManager.purchasedCities.length === 1) {
        finishFirstUnlock();
        setFirstCityToCities(true);
      }
    }
    // A chosen city is final, so a free re-roll has nothing to act on
    if (!chosen && economyManager.hasUpgrade('freeRerollOnRankUp')) setHasFreeReroll(true);
    // Ranking up pays no Reputation of its own; only the Passenger Appreciation Initiatives upgrade adds some
    // The Reputation goes into the save now (so a reload can't lose it), but the counter and the sound wait for the
    // Passenger Appreciation popup that follows the reveal.
    const freeRep = economyManager.getUpgradeSum('freeRepOnRankUp');
    if (freeRep > 0) {
      progressionManager.addReputation(freeRep);
      if (newCity) { paBonusPending.current = { amount: freeRep, cityNames: [newCity.name] }; heldRepRef.current += freeRep }
      else setReputation(shownReputation());
    }
    setPendingRankUps(prev => prev - 1);
    triggerSave();
  };

  // A city picked from an offer (CityChoiceModal's onPick, below): the picked city is claimed, and every other
  // city that was on offer counts as skipped (Most Claimed/Skipped City on the Progress page) - same definition
  // as a whole offer being skipped via onReroll above. Kept as its own top-level function, rather than inlined
  // into the onPick prop, so claimRankUp's ref read isn't buried in a multi-statement closure built during render.
  const pickCityFromOffer = (city) => {
    progressionManager.recordCityClaim(city.name);
    cityChoices.filter(c => c.name !== city.name).forEach(c => progressionManager.recordCitySkip(c.name));
    setCityChoices(null);
    claimRankUp(city, true);
  };

  // "Claim all": one random city for every waiting rank-up, and one summary instead of a reveal for each.
  // There is no re-roll here; the single Claim button is still there for that. If the cities run out, the rest
  // of the ranks still pay their Reputation.
  const claimAllRankUps = (silent = false) => {
    if (claimedCityRef.current || pendingRankUps < 1) return;
    const gained = [];
    for (let i = 0; i < pendingRankUps; i++) {
      const city = progressionManager.getRandomUnlockedCity(allCities);
      if (!city) break;
      progressionManager.unlockCity(city);
      gained.push(city);
    }
    const freeRep = economyManager.getUpgradeSum('freeRepOnRankUp') * pendingRankUps;
    if (freeRep > 0) {
      progressionManager.addReputation(freeRep);
      // Silent (auto-claim): no Passenger Appreciation banner either, the Reputation just goes straight in
      if (gained.length > 0 && !silent) { paBonusPending.current = { amount: freeRep, cityNames: gained.map(c => c.name) }; heldRepRef.current += freeRep }
      else setReputation(shownReputation());
    }
    setPendingRankUps(0);
    // Silent: the cities are simply unlocked, with no summary popup
    if (gained.length > 0 && !silent) setClaimAllCities(gained);
    triggerSave();
  };

  // Auto-claim rank-ups (Settings): the Claim all above, run as soon as the rank-up popup would have appeared, i.e. when
  // no other popup is up. Runs after every render on purpose: it only acts when there is something to claim, and the
  // checks are the same ones the rank-up popup waits on.
  useEffect(() => {
    if (pendingRankUps < 1 || !hasEnteredRef.current || !autoClaimRankUpsEnabled()) return;
    if (dailyLoginData || showOfflineModal || activeDelay || activeDeparture || devRevealQueue.length > 0) return;
    if (claimedCity || claimAllCities || claimAllDevs || cityChoices || showCityPicker) return;
    // Next tick rather than inside the effect itself: claiming sets state, and the popup state above must settle first
    const id = setTimeout(() => claimAllRankUps(true), 0);
    return () => clearTimeout(id);
  });

  // Government Grants: the first tick after a new run's starter city is connected (and only then).
  const grantPending = useRef(!!runStart && perkActive('governmentGrants'));
  // Sign-On Bonus: extra cash once the new run's starter city is connected. Put straight into the balance, not
  // earned, so it can't count towards XP or the cash-earned total.
  const signOnPending = useRef(!!runStart && PrestigeManager.owns('signOnBonus'));
  const giveGovernmentGrant = () => {
    // The 24 cities are unlocked, not connected: the player still picks when (and whether) to actually build each
    // one from the Cities page, same as any other unlocked city - Government Grants' own reward is the rank head
    // start and having that many choices waiting, not 24 free connections. So there is nothing to pre-schedule
    // here, and nothing for Amicable Breakups to treat specially later (writeGrantedCities, used to flag these as
    // "connected for free" for its refund rule, no longer applies).
    applyGovernmentGrant(progressionManager, rankManager, allCities);
    // Dozens of developments arrive at once for a city the instant it's unlocked (some city reveals come with an
    // unlocked development or two of their own), so they count as already seen instead of each getting a popup
    const seen = new Set(readStoredList('hyperloop_shown_reveals'));
    [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades].forEach(d => {
      seen.add(d.name);
      queuedRevealNames.current.add(d.name);
    });
    localStorage.setItem('hyperloop_shown_reveals', JSON.stringify([...seen]));
    // The milestone upgrades for the ranks skipped (Rank 10 and 25) are handed over immediately, with no
    // "Continue" popup - the jump itself is the moment, not two more screens before the player even sees
    // their new cities (see claimMilestone's silent option).
    MILESTONES.forEach(milestone => {
      if (milestone.rank <= rankManager.rank && !claimedMilestones.current.has(milestoneKey(milestone))) {
        claimMilestone(milestone, { silent: true });
      }
    });
    // The development milestones those items reach are paid quietly as well, rather than as popups straight after the jump
    checkDevelopmentMilestones({ silent: true });
    triggerSave();
  };

  // One press of Work. A manual press counts towards the Work achievements and plays the bonus sound;
  // Best P.A. Ever's presses (auto) earn the same money and Reputation, quietly - except that a Livestream
  // Everything / Streaming Mastery payout still plays the Reputation sound. Those bonuses count every press either
  // way (only the achievement counter stays manual-only).
  const [autoWorkTick, setAutoWorkTick] = useState(null);
  const performWork = (onRepGain, { auto = false } = {}) => {
    // Nothing is earned until the welcome popup is closed (bug #159)
    if (onboardingPending()) return;
    const earned = economyManager.calculateWorkClickEarnings();
    // What a running Work event added to (or took off) this click, for its pop-up when it ends (summariseTimedEvent)
    const workEvent = activeEventRef.current;
    if ((workEvent?.effectType === 'workBoost' || workEvent?.effectType === 'workPenalty') && workEvent.effect?.multiplier > 0) {
      eventWorkTallyRef.current += earned - earned / workEvent.effect.multiplier;
    }
    if (!auto) achievements.addCounter('work');
    // Livestream Everything / Streaming Mastery: a guaranteed bonus every so many clicks this run, manual or auto
    const livestreamRep = livestreamRepFor(bumpLivestreamClicks(), id => PrestigeManager.owns(id));
    progressionManager.addCash(earned);
    setBalance(progressionManager.balance);
    const gotRep = Math.random() < economyManager.getWorkRepChance();
    const repEarned = (gotRep ? 5 : 0) + livestreamRep;
    if (repEarned > 0) {
      progressionManager.addReputation(repEarned);
      setReputation(shownReputation());
      // Best P.A. Ever's ordinary Reputation procs stay silent, but a Livestream Everything / Streaming Mastery payout is rare enough to deserve the sound
      if (!auto || livestreamRep > 0) playReputationWorkBonusSound();
    }
    // The fourth argument says this press paid the Livestream bonus, so the Work button can shout about it
    onRepGain?.(earned, repEarned > 0, repEarned, livestreamRep > 0);
  };

  // Best P.A. Ever: Work clicks itself every 500 ms, making up clicks a throttled background tab missed.
  useEffect(() => {
    let lastClickAt = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      // Not while the game hasn't started, another tab is running it, or this tab is on its way out for
      // Delete Save/Import (stopTick() only stops the main tick; this interval is separate and a stray
      // auto-click here would otherwise still call progressionManager/performWork against the run that's
      // about to be wiped, same family of bug as #184).
      if (!PrestigeManager.owns('bestPAEver') || !autoWorkEnabled() || blockedRef.current || leavingRef.current || progressionManager.purchasedCities.length === 0 || onboardingPending() || !hasEnteredRef.current) {
        lastClickAt = now;
        return;
      }
      const due = workClicksDue(now, lastClickAt);
      lastClickAt = due.lastClickAt;
      // The Work button pulses and shows a message for these clicks, silently. Clicks made up after a background
      // tab was throttled arrive together, so they show as one message with the total.
      let clicks = 0, earned = 0, reps = 0, livestreamed = false;
      for (let i = 0; i < due.clicks; i++) {
        performWork((e, gotRep, repAmount, ls) => { clicks++; earned += e; reps += repAmount || 0; if (ls) livestreamed = true; }, { auto: true });
      }
      if (clicks > 0) setAutoWorkTick({ clicks, earned, reps, livestreamed });
    }, AUTO_WORK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  // Make today's departures and arrivals (and tomorrow's arrivals, which set off today) if they don't exist yet.
  // Runs on load and again when the date changes while the game is open (bug #66).
  function ensureTodaySchedule() {
    if (blockedRef.current) return;
    ensureSchedules(progressionManager.purchasedCities);
    autoScheduleExisting(progressionManager.purchasedCities);
    numberUnnumberedLoops(progressionManager.purchasedCities);
    ensureDepartures(progressionManager.purchasedCities);
    countLoops();
  }
  // Adds the departures and arrivals that have happened since the last count (including while the game was closed)
  // to the lifetime totals on the Progress page.
  function countLoops() {
    const gained = tallyLoops(progressionManager.purchasedCities);
    if (gained.departure > 0) achievements.addCounter('departures', gained.departure);
    if (gained.arrival > 0) achievements.addCounter('arrivals', gained.arrival);
    if (gained.passengers > 0) achievements.addCounter('passengers', gained.passengers);
    if (gained.miles >= 1) achievements.addCounter('miles', Math.round(gained.miles));
  }
  useEffect(() => { ensureTodaySchedule(); }, []);
  // Closing the game keeps the playtime since the last 10-second write. Not while leaving for Delete Save or
  // Import: the achievements instance's in-memory counters are already stale once clearGameState() or an
  // import has rewritten storage underneath it, and writing them back would undo the reset (bug #184: a new
  // game had last run's achievement counters, because this still-pending flush wrote them straight back).
  useEffect(() => {
    const flush = () => {
      if (blockedRef.current || leavingRef.current) return;
      const whole = Math.floor(playtimePending.current);
      if (whole > 0) { playtimePending.current -= whole; achievements.addCounter('playtime', whole); }
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, [achievements]);

  // Immediate rank detection on load (catches offline rank ups)
  useEffect(() => {
    if (blockedRef.current) return;
    rankManager.convertCashToXP(progressionManager.totalCashEarned);
    const startRank = rankManager.rank;
    rankManager.verifyRank();
    const rankUpsGained = rankManager.rank - startRank;
    if (rankUpsGained > 0) {
      playRankUpSound();
      setPendingRankUps(prev => prev + rankUpsGained);
    }
    // Queue every milestone at or below the current rank that hasn't been claimed yet —
    // not just ones reached since the last save — so a reload can't lose one.
    MILESTONES.forEach(milestone => {
      if (milestone.rank <= rankManager.rank && !claimedMilestones.current.has(milestoneKey(milestone))) {
        queueMilestone(milestone);
      }
    });
  }, []);

   // Daily login check. Runs on load and again when the date changes while the game is open (bug #66).
  function checkDailyLogin() {
    if (blockedRef.current || !hasSave() || progressionManager.purchasedCities.length === 0 || onboardingPending()) return;
    // A bonus offered on an earlier load but never collected is still owed (bug #84).
    let pendingDaily;
    try { pendingDaily = JSON.parse(localStorage.getItem('hyperloop_pending_daily')); } catch { pendingDaily = null; }
    // Its press conference gets ready in the background too (already done behind the Loading screen when the game opens
    // with a bonus due; this covers one that comes due while the game is open, when the date changes)
    if (pendingDaily) { setDailyLoginData(pendingDaily); preparePressConference(); return; }
    // Not until the Daily Bonus has opened up (and the day isn't marked as paid, so the first one comes the moment it does)
    if (!featureOn('dailyBonus')) return;
    const today = new Date().toDateString();
    const lastLogin = localStorage.getItem('hyperloop_last_login');
    if (lastLogin === today) return;
    // Only a day after the last bonus pays a new one. Turning the computer's clock back used to pay it again (the
    // stored date just had to differ from today's), and turning it forward and back again repeated that endlessly.
    // A bonus dated in the future stays as it is, so nothing is paid until the real date has passed it.
    const lastLoginMs = Date.parse(lastLogin);
    if (Number.isFinite(lastLoginMs) && lastLoginMs > Date.parse(today)) return;
    localStorage.setItem('hyperloop_last_login', today);
    // Today counts towards the daily streak (utils/dailyStreak.js: only shown, it changes nothing)
    recordStreakDay();
    const hasCommemorativeDisplays = progressionManager.purchasedUpgrades.some(u => u.name === 'Commemorative Displays');
    // The bonus is worked out without any running event, so an event can't double or halve it
    primeIncomeInputs();
    const savedEvent = economyManager.activeEvent;
    economyManager.activeEvent = null;
    const dailyIncome = economyManager.calculateDailyIncome(null, lifetimeCreatedAt) * 86400;
    economyManager.activeEvent = savedEvent;
    const interestFactor = PrestigeManager.owns('betterInterestRates') ? PRESTIGE_VALUES.betterInterestRates : 1;
    const rawCashBonus = Math.floor(dailyIncome * (hasCommemorativeDisplays ? 0.5 : 0.25)) * interestFactor;
    const cashBonus = Math.max(rawCashBonus, MIN_DAILY_BONUS);
    // Whether Better Interest Rates' multiplier is what the player is actually being paid: not when the minimum floor
    // above paid more anyway (a new run's first days), or the popup would credit it for a number it didn't make.
    // Decided here and kept with the pending bonus, so a reload shows the same thing.
    const interestBoosted = PrestigeManager.owns('betterInterestRates') && rawCashBonus > MIN_DAILY_BONUS;
    // Passenger Loyalty Scheme's +20 (the only dailyLoginRep upgrade; Personal Styling Retinue triples the day's first loop instead)
    const repBonus = economyManager.getUpgradeSum('dailyLoginRep');
    // What the popup tells the player the cash is: a share of a day's income, or the new-terminal minimum
    const basis = rawCashBonus > MIN_DAILY_BONUS ? (hasCommemorativeDisplays ? 'half' : 'quarter') : 'minimum';
    // The day it's for goes with it: if it's still waiting the next day, the popup says it's yesterday's
    // The multiplier goes with it (x10 until December 2026, x4 now), so a bonus rolled before a change is explained right
    const pending = { cashBonus, repBonus, interestBoosted, interestFactor: interestBoosted ? interestFactor : 1, basis, day: today };
    localStorage.setItem('hyperloop_pending_daily', JSON.stringify(pending));
    setDailyLoginData(pending);
    preparePressConference();
  }
  useEffect(() => { checkDailyLogin(); }, []);

  // Reputation spent on "Double" is only taken when the reward is collected, so it can't be
  // lost if the page closes first.
  const dailyDoubleRep = useRef(0);
  const offlineDoubleRep = useRef(0);

  const [workRange, setWorkRange] = useState(() => economyManager.calculateWorkClickRange());

  // Writes the save, and says whether the browser accepted it
  const writeSaveSafely = (farewells) => {
    try {
      saveGame(progressionManager, rankManager, terminalNameRef.current, farewells ?? farewellsRef.current);
      // Every save is also a sign of life, so offline time is counted from the newest save (never moved back by a clock
      // turned back, so that time isn't paid twice)
      markLastSeen();
      return true;
    } catch (err) {
      console.warn('Hyperloop Empire: the browser refused to save', err);
      return false;
    }
  };

  const triggerSave = (farewells) => {
    if (blockedRef.current || leavingRef.current) return;
    const ok = writeSaveSafely(farewells);
    setSaveFailed(!ok);
    if (!ok) return;
    setLastSaved(Date.now());
    setShowSaved(true);
    setTimeout(() => setShowSaved(false), 2000);
  };

  // Secret developments (DevelopmentManager/SecretDevelopments.js): found by doing something in the game, not by a city.
  // Finding one unlocks it there and then; the tick's reveal check then shows its popup (DevelopmentRevealModal, which
  // says it's a secret). Found again later, nothing happens: it's already in Ready to develop, or built.
  const discoverSecretRef = useRef(null);
  // Re-rolls of the rank-up offer on screen (the Board Game Café, below): starts again with each new offer
  const rerollsThisOfferRef = useRef(0);
  useEffect(() => { if (!cityChoices) rerollsThisOfferRef.current = 0; }, [cityChoices]);
  // Secret developments already found come back in every run, put back quietly: their popup was shown the time they were found
  const secretRunChecksAtRef = useRef(0);
  const restoreFoundSecretsQuietly = () => {
    const back = unlockFoundSecrets(progressionManager);
    if (back.length === 0) return;
    const shownList = readStoredList('hyperloop_shown_reveals');
    back.forEach(d => { if (!shownList.includes(d.name)) shownList.push(d.name) });
    localStorage.setItem('hyperloop_shown_reveals', JSON.stringify(shownList));
  };
  discoverSecretRef.current = (name) => {
    // Not before the new game's welcome walkthrough is dismissed: at 3am the 24-Hour Diner's popup came up ahead of it
    if (blockedRef.current || !isSecretDevelopment(name) || progressionManager.purchasedCities.length === 0 || onboardingPending()) return;
    // The ones found in earlier runs go back first, quietly, so only this one gets a popup: found in a new run's first
    // tick (the 24-Hour Diner at 3am), it used to put them all back unannounced-yet and bring up every one's popup again
    restoreFoundSecretsQuietly();
    const isNew = markSecretFound(name);
    unlockFoundSecrets(progressionManager);
    // Password Please and Insider follow from the found list (their checks in achievements.js, within a second)
    if (isNew) triggerSave();
  };
  useEffect(() => {
    const onFound = e => discoverSecretRef.current?.(e.detail);
    // The Speakeasy: its password, "swordfish", typed into any search box (spaces, capitals and punctuation don't matter)
    const onInput = e => {
      const el = e.target;
      if (!(el instanceof HTMLInputElement)) return;
      const isSearch = el.type === 'search' || /search/i.test(`${el.placeholder} ${el.className} ${el.getAttribute('aria-label') || ''}`);
      if (isSearch && el.value.toLowerCase().replace(/[^a-z]/g, '') === 'swordfish') discoverSecretRef.current?.('Speakeasy');
    };
    window.addEventListener(SECRET_FOUND_EVENT, onFound);
    document.addEventListener('input', onInput, true);
    return () => {
      window.removeEventListener(SECRET_FOUND_EVENT, onFound);
      document.removeEventListener('input', onInput, true);
    };
  }, []);

    // The official post about an event waits until the event popup has closed, then arrives a
  // moment later, so its notification sound doesn't play on top of the event sound.
  const pendingEventPostRef = useRef(null);
  // Free Wi-Fi: set true by onLikeReward below when a like's roll succeeds, consumed by the tick loop so the
  // resulting event still goes through the normal active-event/rank/modal guards rather than firing mid-click.
  const likeEventPendingRef = useRef(false);
  useEffect(() => {
    if (showEventModal || !pendingEventPostRef.current) return;
    const timer = setTimeout(() => {
      const trigger = pendingEventPostRef.current;
      pendingEventPostRef.current = null;
      // Skip it if the event has already ended, e.g. the popup stayed open, or hidden behind
      // another popup, for the whole event.
      if (trigger && (!trigger.until || activeEventRef.current?.expiresAt === trigger.until)) fireOfficialHyperLinkPost(trigger);
    }, 2500);
    return () => clearTimeout(timer);
  }, [showEventModal]);

  // The flight-number-style code (see loopCodes.js) for a delayed loop, so the official Hyper-Link post about
  // it can name the service the same way a real terminal board would ("Service DUB098 to Munich is delayed"),
  // not just the city. A departure's number is whichever one that entry was actually given (delay.loopNumber,
  // carried over from the schedule entry when the delay was created); an arrival's is looked up live by city
  // name, the same as every other arrival code in the game - see loopCodes.js's file header for why.
  const delayLoopCode = (delay) => delay
    ? loopCode(delay.name, delay.kind === 'arrival' ? 'arrival' : 'departure', progressionManager.purchasedCities, terminalNameRef.current, delay.loopNumber)
    : ''

  // Random events and Hyper-Link posts only start once a connected city has a scheduled departure: with nothing leaving,
  // nothing is happening at the terminal for passengers to post about or for an event to hit
  const hasScheduledLoop = () => {
    const connected = new Set(progressionManager.purchasedCities.slice(1).map(c => c.name))
    return readTimetable().some(e => connected.has(e.name))
  }
  const fireOfficialHyperLinkPost = (trigger) => {
    // No updates at all for the phone until a city is connected, or before the player has actually entered
    // (construction can finish, and purchasedCities go non-empty, while they're still on the "click
    // anywhere to enter" screen).
    if (progressionManager.purchasedCities.length === 0 || !hasEnteredRef.current || !hasScheduledLoop() || !featureOn('hyperlink')) return
    const post = generateOfficialEventPost({
      terminalName: terminalNameRef.current,
      homeCity: progressionManager.purchasedCities[0],
      purchasedCities: progressionManager.purchasedCities,
      trigger,
    })
    if (post) pushHyperLinkPost(post)
  }

  // Picks the departure a celebrity is travelling on: one of today's departures that leaves within the next 6 hours (utils/celebrity.js)
  // and whose farewell hasn't opened yet. Stored as the same key the tick uses, with the rest of the day's temporary
  // state. Returns false when nothing qualifies (a young terminal, or a quiet end of the day), and then no hint is shown.
  const markCelebrityDeparture = () => {
    const now = new Date();
    const todayKey = now.toDateString();
    const key = pickCelebrityDeparture(readSchedule(`departures_${todayKey}`), {
      nowMs: now.getTime(),
      todayKey,
      farewellWindowMs: farewellWindowMinutes(progressionManager.purchasedUpgrades) * 60000,
      alreadyTriggered: triggeredDepartures.current,
    });
    if (!key) return false;
    localStorage.setItem(CELEBRITY_DEPARTURE_KEY, JSON.stringify({ key }));
    return true;
  };

  // Fires an already-chosen event (Pizza Parties strength doubling, duration, the three effectType branches,
  // and the event popup/sound/post-trigger bookkeeping). Shared by the regular random-interval trigger below
  // and by Free Wi-Fi's like-triggered roll, so both go through the exact same logic - including Improved
  // Accessibility Services' flat reputation bonus on every positive event, regardless of what triggered it.
  // Upgrading a city's line: shared by the Cities page card and the globe's city card, so both count the achievement and save
  const upgradeCityLine = (city) => {
    const success = progressionManager.upgradeCityLine(city);
    if (success) {
      achievements.addCounter('cityUpgrades');
      triggerSave();
    }
    return success;
  };

  // Builds that earn an event achievement the moment they start: a Dance Studio during a Security Incident (Priorities), and a
  // Gaming Arcade with no Food development built or being built (Hunger Games). ConstructionManager calls this for every
  // build however it was started (the Build button, or Develop all).
  useEffect(() => {
    constructionManager.onDevelopmentStart = (development) => {
      const isFood = d => d.category === 'Food';
      // Noted for the Bagel Shop secret: a Food development started this run, even if it's later removed
      if (isFood(development)) { try { localStorage.setItem(RUN_FOOD_STARTED_KEY, '1'); } catch { /* storage full */ } }
      const foodBuilt = progressionManager.purchasedDevelopments.filter(isFood).length + progressionManager.developmentsUnderConstruction.filter(d => d !== development && isFood(d)).length;
      startedBuildAchievements(development, { activeEventId: activeEventRef.current?.id ?? null, foodBuilt }).forEach(unlockAchievement);
    };
    return () => { constructionManager.onDevelopmentStart = null; };
  });

  // extra: added to the event as it's kept and shown (openingParty: { cities, cutShort }, for its popup to say so)
  const fireEvent = (rawEvent, extra = null) => {
    // A Celebrity Sighting is a VIP's visit: until VIP passengers have opened up, another positive event takes its place
    for (let i = 0; i < 10 && rawEvent?.id === 'celebrity_visit' && !featureOn('vip'); i++) rawEvent = getRandomEvent(true);
    if (extra) rawEvent = { ...rawEvent, ...extra };
    // This event's own generation number, so its expiry setTimeout below can tell later whether it is still
    // the current event by the time it fires (Opening Party can replace an event before its timer runs out).
    const myGeneration = ++eventGenerationRef.current;
    const pizza = PrestigeManager.owns('pizzaParties') && rawEvent.type === 'positive';
    const scaledEvent = (pizza && rawEvent.effect)
      ? { ...rawEvent, effect: { ...rawEvent.effect, multiplier: 1 + (rawEvent.effect.multiplier - 1) * PRESTIGE_VALUES.pizzaParties } }
      : rawEvent;
    // A Celebrity Sighting quietly marks one of the next few departures as the celebrity's. The popup only drops its
    // hint ("Keep an eye on the departure board...") when there really is one to find.
    const celebrityMarked = rawEvent.id === 'celebrity_visit' && markCelebrityDeparture();
    const event = celebrityMarked ? { ...scaledEvent, celebrityHint: true } : scaledEvent;
    const bonusExtension = event.type === 'positive'
      ? 1 + economyManager.getUpgradeSum('bonusDurationExtension')
      : 1;
    // Resilience: a negative event with a duration (passivePenalty/workPenalty - the instant-loss ones have none
    // to shorten) lasts half as long.
    const resilienceFactor = (event.type === 'negative' && PrestigeManager.owns('resilience')) ? PRESTIGE_VALUES.resilienceDurationFactor : 1;
    const durationSeconds = Math.floor(event.duration() * bonusExtension * resilienceFactor);
    // What the event popup shows next to the countdown - "(+x% longer)" when a positive event's duration
    // upgrades stretched it, "(x% shorter)" when Resilience cut a negative one short. Computed from the actual
    // multiplier applied above, not a fixed number, so it stays correct however the two upgrades are stacked.
    const durationModifier = bonusExtension > 1
      ? { percent: Math.round((bonusExtension - 1) * 100), direction: 'longer' }
      : resilienceFactor < 1
        ? { percent: Math.round((1 - resilienceFactor) * 100), direction: 'shorter' }
        : null;

    // One tally per event fired, win or lose - kept forever, feeds the Progress page's lifetime
    // Positive/Negative events stats.
    if (event.type === 'positive') achievements.addCounter('positiveEvents');
    else if (event.type === 'negative') achievements.addCounter('negativeEvents');

    // Reputation a positive event pays on top of its effect: Improved Accessibility Services' bonus, doubled by News Column,
    // however the event fired (the regular roll, Opening Party, a like-triggered roll). Computed
    // before the popup below so it can show "+N Reputation" there too, instead of only playing a sound for it.
    let eventRep = 0;
    if (event.type === 'positive' && economyManager.hasUpgrade('positiveEventReputationBonus')) eventRep += economyManager.getUpgradeSum('positiveEventReputationBonus');
    // Passive income events carry Reputation of their own: a boost pays it, a penalty takes it (Legal Loopholes spares you the
    // penalty). Reputation can't go below zero, so what the popup shows is what was actually taken.
    if (event.effectType === 'passiveBoost') eventRep += PRESTIGE_VALUES.passiveEventRep;
    // News Column doubles everything a positive event awards (the passive boost's own 10 and Improved Accessibility Services' bonus alike)
    if (event.type === 'positive' && PrestigeManager.owns('newsColumn')) eventRep *= PRESTIGE_VALUES.newsColumnFactor;
    const eventRepLoss = event.effectType === 'passivePenalty' && !PrestigeManager.owns('legalLoopholes')
      ? Math.min(PRESTIGE_VALUES.passiveEventRep, Math.max(0, Math.floor(progressionManager.reputation)))
      : 0;

    if (event.effectType === 'instantCash') {
      const rawBonus = Math.floor(economyManager.calculateDailyIncome(null, lifetimeCreatedAt) * SECONDS_IN_A_DAY * INSTANT_CASH_DAY_FRACTION) * (pizza ? PRESTIGE_VALUES.pizzaParties : 1);
      const bonus = Math.max(rawBonus, MIN_INSTANT_CASH_BONUS);
      // A lump sum, so balance only (see addBonusCash): earned income is what moves ranks, not a one-off payout
      progressionManager.addBonusCash(bonus);
      setBalance(progressionManager.balance);
      // Pizza Parties doubled this already (see rawBonus above) - flagged the same way the duration
      // upgrades and News Column's Reputation bonus are, so the amount isn't the only boosted thing on this
      // popup with nothing saying why. Not when the minimum floor paid more anyway: the x2 didn't make that number.
      const fullEvent = { ...event, durationSeconds: 0, instantCashAmount: bonus, expiresAt: Date.now() + 8000, eventRepBonus: eventRep, pizzaBoosted: pizza && rawBonus > MIN_INSTANT_CASH_BONUS };
      activeEventRef.current = fullEvent;
      try { localStorage.setItem('hyperloop_active_event', JSON.stringify(fullEvent)); } catch { /* storage full: the event still runs this session */ }
      playEventSound();
      setActiveEvent(fullEvent);
      // Settings > Terminal Event Pop-Ups off: the event still runs, shown by the strip under the top bar and the screen glow
      setShowEventModal(popupsOn('terminalEvents'));
      if (POSTS.officialEvent?.[event.id]) pendingEventPostRef.current = { type: 'officialEvent', data: { eventId: event.id, occasion: event.occasion } };
      // Also clears the React state keeping the popup on screen (not just the ref the next event check gates
      // on) - without this, a player who left the "cash added" popup open past 8 seconds would see it silently
      // swapped out from under them the moment the next random event fired, having never pressed Continue.
      setTimeout(() => {
        if (eventGenerationRef.current !== myGeneration) return;
        activeEventRef.current = null;
        setActiveEvent(null);
        setShowEventModal(false);
        localStorage.removeItem('hyperloop_active_event');
      }, 8000);
    } else if (event.effectType === 'instantCashLoss') {
      const rawLoss = Math.round(economyManager.calculateDailyIncome(null, lifetimeCreatedAt) * SECONDS_IN_A_DAY * 0.02 / 100) * 100;
      // The balance can't go below zero, so the popup says what was actually taken, not the full amount a nearly empty
      // balance never had
      const loss = Math.min(Math.max(rawLoss, MIN_INSTANT_CASH_LOSS), Math.floor(progressionManager.balance));
      progressionManager.addCash(-loss);
      const fullEvent = { ...event, durationSeconds: 0, instantCashAmount: -loss, expiresAt: Date.now() + 8000, eventRepBonus: eventRep };
      activeEventRef.current = fullEvent;
      // Persisted like every other branch (this one alone used to skip it) - without it, a reload during the
      // 8-second window loses all memory the event ever happened, even though nothing removes it either.
      try { localStorage.setItem('hyperloop_active_event', JSON.stringify(fullEvent)); } catch { /* storage full: the event still runs this session */ }
      playEventSound();
      setActiveEvent(fullEvent);
      // Settings > Terminal Event Pop-Ups off: the event still runs, shown by the strip under the top bar and the screen glow
      setShowEventModal(popupsOn('terminalEvents'));
      if (POSTS.officialEvent?.[event.id]) pendingEventPostRef.current = { type: 'officialEvent', data: { eventId: event.id, occasion: event.occasion } };
      // See the instantCash branch above for why the React state and localStorage are cleared here too, not
      // just the ref.
      setTimeout(() => {
        if (eventGenerationRef.current !== myGeneration) return;
        activeEventRef.current = null;
        setActiveEvent(null);
        setShowEventModal(false);
        localStorage.removeItem('hyperloop_active_event');
      }, 8000);
    } else {
      // Pizza Parties already doubled event.effect.multiplier above (scaledEvent) - flagged the same way
      // the duration upgrades are, so the percentage isn't the only boosted thing on this popup with
      // nothing saying why.
      // The terminal's usual income per second with no event running, and when this one began, for what it earned or cost
      // when it ends (summariseTimedEvent)
      const runningEvent = economyManager.activeEvent;
      economyManager.activeEvent = null;
      let baseIncome;
      try { baseIncome = economyManager.calculateDailyIncome(null, lifetimeCreatedAt) || 0; } finally { economyManager.activeEvent = runningEvent; }
      eventWorkTallyRef.current = 0;
      const fullEvent = { ...event, durationSeconds, durationModifier, expiresAt: Date.now() + durationSeconds * 1000, startedAt: Date.now(), baseIncome, eventRepBonus: eventRep, eventRepLoss, pizzaBoosted: pizza };
      activeEventRef.current = fullEvent;
      try { localStorage.setItem('hyperloop_active_event', JSON.stringify(fullEvent)); } catch { /* storage full: the event still runs this session */ }
      playEventSound();
      setActiveEvent(fullEvent);
      // Settings > Terminal Event Pop-Ups off: the event still runs, shown by the strip under the top bar and the screen glow
      setShowEventModal(popupsOn('terminalEvents'));
      if (POSTS.officialEvent?.[event.id]) pendingEventPostRef.current = { type: 'officialEvent', data: { eventId: event.id, occasion: event.occasion }, until: fullEvent.expiresAt };
      setTimeout(() => {
        if (eventGenerationRef.current !== myGeneration) return;
        summariseTimedEvent(activeEventRef.current);
        activeEventRef.current = null;
        setActiveEvent(null);
        setShowEventModal(false);
        localStorage.removeItem('hyperloop_active_event');
      }, durationSeconds * 1000);
    }

    // Paid and (after a short delay, so it doesn't collide with the event's own sound) announced with the usual
    // Reputation sound; the popup above now shows the amount too, instead of this being its only sign anything happened.
    if (eventRep > 0) {
      progressionManager.addReputation(eventRep);
      setReputation(shownReputation());
      setTimeout(playReputationWorkBonusSound, EVENT_REPUTATION_SOUND_DELAY_MS);
    }
    if (eventRepLoss > 0) {
      progressionManager.addReputation(-eventRepLoss);
      setReputation(shownReputation());
    }
  };

  useState(() => {
    if (!savedData) {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('departures_') || key.startsWith('arrivals_')) localStorage.removeItem(key)
      })
    }
  });

  // A city connected during the day joins today's departures and arrivals. With no schedule yet (the first city
  // connected on a new game's first day), it starts today's schedule on its own, so its departure and farewell don't
  // wait for the Terminal Board to be opened (bug #144).
  const injectCityIntoSchedule = (city, batchIndex = 0, batchSize = 1) =>
    injectCityIntoSchedules(city, progressionManager.purchasedCities, Date.now(), batchIndex, batchSize);

  const tickIntervalRef = useRef(null);
  const lastWaitCheckRef = useRef(Date.now());
  // Until when a tab that has just handed over to another ignores the lock being empty: the other tab reloads before
  // it claims the lock, and taking it back in between would bounce the game straight back here
  const handoverGraceUntilRef = useRef(0);

  const startTick = () => {
    if (tickIntervalRef.current) return;
    tickIntervalRef.current = setInterval(() => {
      const lock = readTabLock();
      if (blockedRef.current) {
        // Waiting tab: take over automatically once the active tab has gone away.
        const checkedAt = Date.now();
        const sinceLastCheck = checkedAt - lastWaitCheckRef.current;
        lastWaitCheckRef.current = checkedAt;
        // If this tab itself was asleep, the lock only looks old because of that; give the playing tab
        // a moment to refresh it before deciding it has gone away.
        if (sinceLastCheck > TAB_LOCK_STALE_MS) return;
        if (!lock && checkedAt < handoverGraceUntilRef.current) return;
        // A lock stamped ahead of now has gone away too (see claimTabLock): a playing tab restamps it every second
        if (!lock || checkedAt - lock.at > TAB_LOCK_STALE_MS || checkedAt - lock.at < -2000) takeOverAndReload();
        return;
      }
      if (lock && lock.id !== tabId) {
        // Another tab has taken over: stop touching the save.
        blockedRef.current = true;
        setBlockedByOtherTab(true);
        return;
      }
      // Guarded: with storage full this threw every second and stopped the whole tick (no income, no autosave)
      try { localStorage.setItem(TAB_LOCK_KEY, JSON.stringify({ id: tabId, at: Date.now() })); } catch { /* storage full */ }
      // Nothing below this point should run, or make noise, before the player has actually entered (see
      // hasEnteredRef above) - the tab-lock heartbeat above still needs to run regardless, so another tab
      // doesn't wrongly conclude this one has gone away while it's sitting on the Loading screen. Without
      // this, real-time-scheduled departures (and their farewell sound) could already be firing in the
      // background during loading, since that detection runs off the wall clock, not simulated playtime.
      if (!hasEnteredRef.current) return;
      tickCount.current += 1;

      // Loops literally in the air right now, read once per tick and reused below for the achievements check.
      const activeLoopsNow = getActiveLoops(progressionManager.purchasedCities);
      // Terminal footfall for development income: people actually standing in the building - a loop counts from
      // 3 hours before it departs until it leaves, or for an hour after it lands, but not while mid-flight (see
      // getTerminalFootfallBreakdown) - so this is deliberately not activeLoopsNow.length.
      // A connected city earns at the demand of its own timetabled slot, not whatever hour it is right now
      // (bug report: a city set to depart in the afternoon was showing Night-level capacity at night) - so the
      // economy manager is also fed each tick's scheduled hour per city, read from the timetable the UI owns.
      primeIncomeInputs();

            const now2 = Date.now();
      // Turning the computer's clock back and then forward again used to pay the hours in between as offline time
      // (utils/time.js gapAfterClockChange)
      const { gap, owed } = gapAfterClockChange(lastTickTimeRef.current, now2, clockOwedRef.current, LONG_GAP_SECONDS);
      clockOwedRef.current = owed;
      lastTickTimeRef.current = now2;
      // Founders' Hall counts from the terminal's lifetime creation, not this run's own start
      const savedCreatedAt = lifetimeCreatedAt;
      // Credit the real time since the last tick, so a background tab earns in full. A long gap
      // is offline time instead: it's paid through the offline popup, capped like offline
      // income, and added to any offline reward that's still waiting (bug #57).
      // Nothing is earned until the welcome popup has been closed; the time in between is simply not counted.
      // Also true before the player has pressed "enter" at all (a prestige run skips the onboarding-pending
      // flag, but must not start earning - or triggering rank-ups, events, etc. below - while still on the
      // Construction screen).
      const onboarding = onboardingPending() || !hasEnteredRef.current;
      let elapsed = onboarding ? 0 : gap;
      // Total playtime: the time the game is open, kept for good (a long gap is the game being closed, not played).
      // Written every 10 seconds rather than every tick.
      if (!onboarding && gap <= LONG_GAP_SECONDS) {
        playtimePending.current += gap;
        if (playtimePending.current >= 10) {
          const whole = Math.floor(playtimePending.current);
          playtimePending.current -= whole;
          achievements.addCounter('playtime', whole);
        }
      }
      if (tickCount.current % 10 === 0 && !blockedRef.current) countLoops();
      // Opening Party: which Tier 3 cities are mid-build right now, before this tick may finish one of them.
      // Only a normal connection counts (not Government Grants' free bulk cities, which never go through
      // construction at all). Taken before the long-gap branch below, which finishes builds too: a Tier 3 city
      // that completed while the laptop slept used to finish there first, so the check further down never saw it.
      const tier3BuildingBefore = PrestigeManager.owns('openingParty')
        ? progressionManager.citiesUnderConstruction.filter(c => c.tier === 3 && c.underConstruction)
        : [];
      if (gap > LONG_GAP_SECONDS && !onboarding) {
        elapsed = 0;
        constructionManager.update();
        const offlineSeconds = Math.min(gap, economyManager.calculateOfflineCap());
        const offlineIncome = offlineIncomeFor(now2 - gap * 1000, offlineSeconds, savedCreatedAt);
        const eventEffect = offlineEventEffect();
        if (offlineIncome >= 1) {
          let pending;
          try { pending = JSON.parse(localStorage.getItem('hyperloop_pending_offline')); } catch { pending = null; }
          const combined = {
            offlineSeconds: (pending?.offlineSeconds || 0) + offlineSeconds,
            awaySeconds: awaySecondsOf(pending) + gap,
            offlineIncome: (pending?.offlineIncome || 0) + offlineIncome,
            eventGained: (pending?.eventGained || 0) + eventEffect.eventGained,
            eventLost: (pending?.eventLost || 0) + eventEffect.eventLost,
            ...mergeTraffic(pending, offlineTrafficFor(now2 - gap * 1000, offlineSeconds)),
          };
          try { localStorage.setItem('hyperloop_pending_offline', JSON.stringify(combined)); } catch { /* storage full */ }
          setOfflineData(combined);
          setShowOfflineModal(true);
        }
        // The gap is now paid for, so move "last seen" forward; a crash soon after must not pay it again
        triggerSave();
      }
      const incomePerSecond = economyManager.calculateDailyIncome(null, savedCreatedAt);
      progressionManager.addCash(incomePerSecond * elapsed);
      // The share of that which Global Events added or took away, for the Progress page's lifetime totals
      if (elapsed > 0 && featureOn('globalEvents')) {
        const eventEffect = economyManager.globalEventEffectPerSecond(savedCreatedAt);
        progressionManager.recordGlobalEventIncome(eventEffect.gained * elapsed, eventEffect.lost * elapsed);
      }
      rankManager.convertCashToXP(progressionManager.totalCashEarned);
      const previousRank = rankManager.rank;
      rankManager.verifyRank();
      if (rankManager.rank > previousRank) {
        playRankUpSound();
        const gained = rankManager.rank - previousRank;
        setPendingRankUps(prev => prev + gained);
        // Check for milestone ranks
        for (let r = previousRank + 1; r <= rankManager.rank; r++) {
          const milestone = MILESTONES.find(m => m.rank === r);
          if (milestone && !claimedMilestones.current.has(milestoneKey(milestone))) {
            queueMilestone(milestone);
          }
        }
      }
      constructionManager.update();
      // A Tier 3 city finishing owes a party, unless one has just been thrown (that is the mass-building guard:
      // a burst of Tier 3 completions is one party, not one each). An owed party is not dropped when something
      // else is in the way: it stays owed until the player has entered and no other popup is open, so its
      // countdown can't run out behind the Shop or the Offline popup.
      if (openingPartyOffline.pending) {
        openingPartyOffline.pending = false; openingPartyPendingRef.current = true;
        openingPartyCitiesRef.current = [...openingPartyCitiesRef.current, ...openingPartyOffline.cities]; openingPartyOffline.cities = [];
      }
      // Every finished city is noted, even one inside the cooldown, so it can't come back for a party later
      const newPartyCities = recordOpeningPartyCities(tier3BuildingBefore.filter(c => !c.underConstruction));
      if (newPartyCities.length > 0 && Date.now() - lastOpeningPartyTime.current > OPENING_PARTY_COOLDOWN_MS) {
        openingPartyPendingRef.current = true;
        openingPartyCitiesRef.current = [...openingPartyCitiesRef.current, ...newPartyCities];
      }
      if (openingPartyPendingRef.current && hasEnteredRef.current && !otherPopupOpenRef.current) {
        openingPartyPendingRef.current = false;
        // Cut short whatever event is running (positive or negative) and start a fresh positive one, ignoring
        // the usual rank gate - this is a deliberate trigger, not the regular random roll. Ended here, before
        // firing, rather than left for the tick's own "Sync active event to EconomyManager" line further below:
        // fireEvent's instant-cash math reads economyManager.activeEvent, and without this it would still see
        // the event being cut short (that sync only runs once a tick), so an Insurance Payout that interrupted a
        // Pizza-Parties-doubled passive-income event used to take its 10% out of that boosted rate instead of
        // the normal one - a normal roll never hits this because it never fires while an event is still running.
        // The cooldown check above (Opening Party's own clock, lastOpeningPartyTime) is what keeps a burst of
        // several Tier 3 completions - one bulk-buy, or a few clicks of "Connect all affordable" in a row as
        // cash refills - down to a single positive event instead of one per city. lastEventTime is still reset
        // so the normal random roll waits its turn after the party.
        lastOpeningPartyTime.current = Date.now();
        lastEventTime.current = Date.now();
        // Said on the new event's popup: whose party it is, and the bad event it cut short, if there was one
        const cutShort = activeEventRef.current?.type === 'negative' && (activeEventRef.current.durationSeconds ?? 0) > 0 ? activeEventRef.current.title : null;
        const openingParty = { cities: openingPartyCitiesRef.current, cutShort };
        openingPartyCitiesRef.current = [];
        activeEventRef.current = null;
        economyManager.activeEvent = null;
        fireEvent(getRandomEvent(true), { openingParty });
      }
      if (grantPending.current && progressionManager.purchasedCities.length > 0) {
        grantPending.current = false;
        giveGovernmentGrant();
      }
      if (signOnPending.current && progressionManager.purchasedCities.length > 0) {
        signOnPending.current = false;
        progressionManager.balance += PRESTIGE_VALUES.signOnBonus;
        setBalance(progressionManager.balance);
        triggerSave();
      }

      // Secret developments already found come back in every run (DevelopmentManager/SecretDevelopments.js). Put back
      // quietly: their popup was shown the time they were found
      // The 24-Hour Diner, a secret development: found by having the game open in the small hours (the player's own clock)
      if (hasEnteredRef.current && new Date().getHours() === DINER_HOUR) discoverSecretRef.current?.('24-Hour Diner');
      // The secrets found by how the run is going, checked every few seconds (each reads the save's side data)
      if (hasEnteredRef.current && progressionManager.purchasedCities.length > 0 && Date.now() - secretRunChecksAtRef.current >= 5000) {
        secretRunChecksAtRef.current = Date.now();
        const found = new Set(readFoundSecrets());
        // The Pretzel Stand: Philadelphia's line upgraded to Level 5
        if (!found.has('Pretzel Stand') && (progressionManager.cityLineLevels?.[PRETZEL_CITY] ?? 0) >= PRETZEL_LINE_LEVEL) discoverSecretRef.current?.('Pretzel Stand');
        // The Bagel Shop: Rank 10 from a New York terminal, with no Food development started all run
        if (!found.has('Bagel Shop') && progressionManager.purchasedCities[0]?.name === BAGEL_HOME_CITY && rankManager.rank >= BAGEL_RANK) {
          const isFood = d => d.category === 'Food';
          const foodThisRun = localStorage.getItem(RUN_FOOD_STARTED_KEY) === '1'
            || progressionManager.purchasedDevelopments.some(isFood) || progressionManager.developmentsUnderConstruction.some(isFood);
          if (!foodThisRun) discoverSecretRef.current?.('Bagel Shop');
        }
        // The Sports Bar: a piece of the Varsity theme equipped while a loop still to leave today goes to a city with a
        // Sports Final on (once Global Events have opened up)
        if (!found.has('Sports Bar') && featureOn('globalEvents')) {
          const cosmetics = readCosmetics();
          const varsity = SHOP_CATEGORIES.some(c => getEquippedItem(c.id, cosmetics)?.id === SPORTS_BAR_THEME);
          if (varsity) {
            const now = Date.now();
            const connected = new Set(progressionManager.purchasedCities.map(c => c.name));
            const toFinal = readSchedule(departuresKey(now)).some(e => connected.has(e?.name) && entryTimestamp(e, now) >= now
              && globalEventAt(globalEventsNow(), e.name, now)?.type === SPORTS_BAR_EVENT);
            if (toFinal) discoverSecretRef.current?.('Sports Bar');
          }
        }
      }
      if (progressionManager.purchasedCities.length > 0) {
        restoreFoundSecretsQuietly();
      }

      const currentUnlocked = [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades];
      // Only once a second city is connected (the home city's own unlocks aren't announced) - except a secret development,
      // which has its popup the moment it's found, however early (DevelopmentManager/SecretDevelopments.js)
      if (progressionManager.purchasedCities.length > 0 && !claimedCityRef.current) {
        const homeCityRewardNames = new Set((progressionManager.purchasedCities[0]?.rewards || []).map(r => r.name));
        const alreadyShown = new Set(readStoredList('hyperloop_shown_reveals'));
        const newOnes = currentUnlocked.filter(d =>
          (progressionManager.purchasedCities.length > 1 || isSecretDevelopment(d.name)) &&
          !homeCityRewardNames.has(d.name) &&
          !alreadyShown.has(d.name) &&
          !queuedRevealNames.current.has(d.name)
        );
        if (newOnes.length > 0) {
          newOnes.forEach(d => {
            queuedRevealNames.current.add(d.name)
          })
          setDevRevealQueue(q => [...q, ...newOnes]);
        }
      }

      if (progressionManager.purchasedUpgrades.length > prevUpgradesCount.current) {
        const newUpgrades = progressionManager.purchasedUpgrades.slice(prevUpgradesCount.current);
                newUpgrades.forEach(upgrade => {
          if (upgrade.effectType) setRevealedUpgradeQueue(q => [...q, upgrade]);
          // Upgrades with their own Hyper-Link posts get one as the next post (bug #70).
          const key = UPGRADE_KEY_MAP[upgrade.name];
          if (key) {
            hyperLinkTriggerRef.current = { type: key };
          }
        });
        prevUpgradesCount.current = progressionManager.purchasedUpgrades.length;
      }

      checkDevelopmentMilestones();

      const nonSecretPurchased = progressionManager.purchasedCities.filter(c => c.continent !== 'Antarctica');
      // Already unlocked counts too: after a disconnect it waits on the Cities page to be reconnected, without the popup (bug #165)
      const secretCityOwned = progressionManager.purchasedCities.some(c => c.continent === 'Antarctica') ||
        progressionManager.citiesUnderConstruction.some(c => c.continent === 'Antarctica') ||
        progressionManager.unlockedCities.some(c => c.continent === 'Antarctica');
      if (nonSecretPurchased.length === REGULAR_CITY_COUNT && !secretCityOwned && !secretCityTriggered.current) {
        secretCityTriggered.current = true;
        setShowSecretCityModal(true);
      }
      // The Antarctic Peninsula is connected (built, not just paid for): its Aurora reward, once per save. This also
      // catches a save that connected it before the reward existed, the first time it's loaded.
      if (!antarcticRewardClaimed() && !onboardingPending() && progressionManager.purchasedCities.some(c => c.continent === 'Antarctica')) {
        const reward = claimAntarcticReward();
        if (reward) {
          if (reward.reputation > 0) progressionManager.addReputation(reward.reputation);
          setCosmetics(readCosmetics());
          setNetworkComplete(reward);
        }
      }

      if (progressionManager.purchasedCities.length > prevPurchasedCount.current) {
        const newCities = progressionManager.purchasedCities.slice(prevPurchasedCount.current);
        const homeCity = progressionManager.purchasedCities[0];
        markTimetableAutofilled();
        // A bulk buy ("Connect all affordable") can land many of these in one tick - batchSize tells
        // injectCityIntoSchedule to spread their first loops across the day instead of bunching them all
        // into the same near-term window (see the comment on injectCityIntoSchedules).
        const batchSize = newCities.filter(city => !homeCity || city.name !== homeCity.name).length;
        let batchIndex = 0;
        newCities.forEach(city => {
          if (homeCity && city.name === homeCity.name) return;
          injectCityIntoSchedule(city, batchIndex++, batchSize);
          const newCityTrigger = { type: city.tier === 1 ? 'newCityTier1' : city.tier === 3 ? 'newCityTier3' : 'newCity', data: { city: city.name } }
          hyperLinkTriggerRef.current = newCityTrigger
        });
      }

      // The first-loop prompt: nothing leaves until a departure is scheduled, so a connected city with an empty timetable
      // gets it, until the player has answered it once. Checked every tick rather than only when a city finishes building,
      // so a first city that finished while the game was closed still gets it; and it is only marked as seen once answered
      // (see markFirstLoopSeen), so closing or reloading the game with it open shows it again. Once anything has been on the
      // timetable it is never needed, so it is marked as seen then too.
      if (hasEnteredRef.current && progressionManager.purchasedCities.length > 1) {
        try {
          if (localStorage.getItem(FIRST_LOOP_PROMPT_KEY) === null) {
            // A player who has put a loop on the timetable, or has ever had one leave, never needs it - even with the
            // timetable cleared later (a game from before the prompt existed has no record of it being shown)
            if (readTimetable().length > 0 || achievements.counter('departures') > 0) markFirstLoopSeen();
            else setShowFirstLoop(true);
          }
          // A loop scheduled some other way (on the Terminal Board) while the prompt was waiting: it has nothing left to ask
          if (showFirstLoopRef.current && !firstLoopAutomatedRef.current && readTimetable().length > 0) setShowFirstLoop(false);
        } catch { /* storage blocked: no prompt */ }
      }

      const citiesChanged = progressionManager.purchasedCities.length !== prevPurchasedCount.current;
      const newDevelopments = progressionManager.purchasedDevelopments.filter(d => !prevDevNames.current.has(d.name));
      const devsChanged = newDevelopments.length > 0 || progressionManager.purchasedDevelopments.length !== prevDevNames.current.size;
      const rankChanged = rankManager.rank !== prevRank.current;

      if (rankChanged) achievements.raiseCounter('highestRank', rankManager.rank);
      if (citiesChanged || devsChanged || rankChanged) {
        if (devsChanged) {
          const devCatMap = { Shopping: 'newDevelopmentShopping', Recreation: 'newDevelopmentRecreation', Service: 'newDevelopmentService', Food: 'newDevelopmentFood' }
          newDevelopments.forEach(dev => {
            const key = devCatMap[dev.category]
            if (key) {
              hyperLinkTriggerRef.current = { type: key, data: { store: dev.name, recreation: dev.name, service: dev.name, food: dev.name } }
            }
          })
        }
        prevPurchasedCount.current = progressionManager.purchasedCities.length;
        prevDevNames.current = new Set(progressionManager.purchasedDevelopments.map(d => d.name));
        prevRank.current = rankManager.rank;
        triggerSave();
      }

      if (tickCount.current % 30 === 0) {
        triggerSave();
      }

      // Emails: new requests, and progress on the ones the player agreed to
      // Every tick (about once a second), so a fulfilled request is announced as soon as it happens
      if (!blockedRef.current && !onboarding && featureOn('emails')) emailTickRef.current?.();
      // Counted whatever is on screen (it shows nothing itself; any achievement it brings waits its turn like the rest)
      if (!onboarding) globalEventsExperienceRef.current?.(!featureOn('globalEvents'));
      if (!onboarding) birthdayTickRef.current?.();

      // Hyper-Link post generation every 1-3 minutes, from the first connected city on (it used to wait for a second city,
      // which left a one-city network with only the official account's posts)
      const postDue = tickCount.current >= nextPostTick.current || (hyperLinkTriggerRef.hasDue && tickCount.current >= dueRetryTick.current)
      if (postDue && tickCount.current > 0 && progressionManager.purchasedCities.length > 0 && hasScheduledLoop() && featureOn('hyperlink')) {
        // Clean up posts older than 2 days
        const twoDaysAgo = Date.now() - 172800000
        const storedFeed = readStoredList('hyperloop_hyperlink_feed')
        const cleanFeed = storedFeed.filter(p => p.timestamp > twoDaysAgo)
        // Only write when something was actually removed, not every second (bug #134)
        if (cleanFeed.length !== storedFeed.length) localStorage.setItem('hyperloop_hyperlink_feed', JSON.stringify(cleanFeed))
        // A template counts as used only for 3 hours, not the whole 2 days the posts stay in the feed:
        // there are about 110 usable templates and a post goes out every 2 minutes, so a 2-day
        // wait ran the feed dry after about 12 hours (bug #71)
        const reuseAfter = Date.now() - 3 * 3600000
        const validPostIds = new Set(cleanFeed.filter(p => p.timestamp > reuseAfter).map(p => p.usedPostId).filter(Boolean))
        const storedPostIds = readStoredList('hyperloop_hyperlink_used_posts')
        const cleanedPostIds = storedPostIds.filter(id => validPostIds.has(id))
        if (cleanedPostIds.length !== storedPostIds.length) localStorage.setItem('hyperloop_hyperlink_used_posts', JSON.stringify(cleanedPostIds))

        const usedPostIds = cleanedPostIds
        // Month posts (see hyperLinkEngine.js) stay "used" for the whole calendar year instead of
        // just the 2-day feed window, so the small monthly pools don't repeat constantly. Storage
        // holds {id, year} entries; only keep ones from the current year, so it naturally clears
        // itself out and each post becomes eligible again once that month comes back around.
        const currentYear = new Date().getFullYear()
        const usedMonthPostRecords = readStoredList('hyperloop_hyperlink_used_month_posts')
          .filter(e => e && e.year === currentYear)   // a bad entry must not stop the game loop (bug #178)
        const usedMonthPostIds = usedMonthPostRecords.map(e => e.id)
        // Special-day and home-city lines are used once per calendar day (see isOncePerDay in hyperLinkEngine.js):
        // storage holds {id, day} entries and only today's are kept
        const todayText = new Date().toDateString()
        const usedDailyPostRecords = readStoredList('hyperloop_hyperlink_used_daily_posts')
          .filter(e => e && e.day === todayText)
        const usedDailyPostIds = usedDailyPostRecords.map(e => e.id)
        // Only pictures used in the last 3 hours count as used, so they come round again instead of running out (bug #71)
        const feedPfpIds = new Set(cleanFeed.filter(p => p.timestamp > reuseAfter).map(p => p.usedPfpId).filter(Boolean))
        const usedPfps = readStoredList('hyperloop_hyperlink_used_pfps').filter(id => feedPfpIds.has(id))
        // Posts about owned developments/upgrades/prestige items (see OWNED_POSTS_WEIGHT in hyperLinkEngine.js):
        // once one has fired, it stays excluded for the rest of the run, not just the usual 3 hours - this list
        // only ever grows within a run and is wiped by startPrestigeRun/clearGameState (SaveManager.js), unlike
        // usedPostIds above which prunes itself back down as entries age out of the 3-hour window.
        const firedDevPostIds = readStoredList('hyperloop_hyperlink_fired_devposts')
        // The Global Events on now in the cities earning for the terminal (connected and scheduled), for their posts, and
        // the event posts already shown while their event is still on: once an event ends, its posts are free again
        const activeGlobalEvents = featureOn('globalEvents') ? (() => {
          const earning = new Set(progressionManager.purchasedCities.filter(c => economyManager.isCityEarning(c)).map(c => c.name))
          return currentGlobalEvents(globalEventsNow()).filter(e => earning.has(e.city)).map(e => ({ type: e.type, city: e.city, start: e.start }))
        })() : []
        const liveEventKeys = new Set(currentGlobalEvents(globalEventsNow()).map(globalEventKey))
        const usedEventPostRecords = readStoredList('hyperloop_hyperlink_used_event_posts').filter(r => r && liveEventKeys.has(r.key))
        // readSchedule never throws, so an unreadable schedule can't stop the rest of the tick (as bug #178)
        const sched = readSchedule(departuresKey())
        const todaysArrivals = readSchedule(arrivalsKey())
        // When each template and picture was last shown, so the engine can pick the one used longest ago. Pictures also
        // have a record of their own that outlasts the feed (hyperloop_hyperlink_pfp_shown): the feed forgets posts after
        // 2 days, and with only that to go on, someone playing an hour a day saw a few pictures again and again while
        // others never came up. With it, every picture is shown once before any is shown twice, however the game is played.
        const templateLastUsed = {}, pfpLastUsed = readPfpShown()
        cleanFeed.forEach(p => {
          if (p.usedPostId) templateLastUsed[p.usedPostId] = Math.max(templateLastUsed[p.usedPostId] || 0, p.timestamp)
          if (p.usedPfpId) pfpLastUsed[p.usedPfpId] = Math.max(pfpLastUsed[p.usedPfpId] || 0, p.timestamp)
        })
        const post = generateHyperLinkPost({
          terminalName: terminalNameRef.current,
          homeCity: progressionManager.purchasedCities[0],
          purchasedCities: progressionManager.purchasedCities,
          purchasedDevelopments: progressionManager.purchasedDevelopments,
          purchasedUpgrades: progressionManager.purchasedUpgrades,
          // The player's own names for developments, which posts about one sometimes use
          developmentNames: progressionManager.developmentNames,
          playerName: playerName(), playerTitle: playerTitle(),
          activeEvent: activeEventRef.current,
          rankSet: rankManager.rank,
          reputation: progressionManager.reputation,
          schedule: sched,
          arrivals: todaysArrivals,
          usedPostIds,
          usedMonthPostIds,
          usedDailyPostIds,
          usedPfps,
          templateLastUsed,
          pfpLastUsed,
          firedDevPostIds,
          activeGlobalEvents,
          usedEventPostIds: usedEventPostRecords.map(r => r.id),
          trigger: hyperLinkTriggerRef.current,
        })
        if (post) {
          // The template/picture/month bookkeeping below is about content variety, not about when the post
          // actually appears, so it's marked as used right away; only the visible feed entry itself (and its
          // sound/bubble/unread badge) goes through pushHyperLinkPost's shared 5-second spacing.
          usedPostIds.push(post.usedPostId)
          localStorage.setItem('hyperloop_hyperlink_used_posts', JSON.stringify(usedPostIds))
          if (post.usedPfpId && post.usedPfpId !== 'default' && post.usedPfpId !== 'official') {
            usedPfps.push(post.usedPfpId)
            localStorage.setItem('hyperloop_hyperlink_used_pfps', JSON.stringify(usedPfps))
            try { localStorage.setItem(PFP_SHOWN_KEY, JSON.stringify({ ...readPfpShown(), [post.usedPfpId]: Date.now() })) } catch { /* storage full: falls back to the feed's own record */ }
          }
          if (post.monthPostId) {
            usedMonthPostRecords.push({ id: post.monthPostId, year: currentYear })
            localStorage.setItem('hyperloop_hyperlink_used_month_posts', JSON.stringify(usedMonthPostRecords))
          }
          if (post.dailyPostId) {
            usedDailyPostRecords.push({ id: post.dailyPostId, day: todayText })
            localStorage.setItem('hyperloop_hyperlink_used_daily_posts', JSON.stringify(usedDailyPostRecords))
          }
          if (post.eventPost) {
            usedEventPostRecords.push(post.eventPost)
            localStorage.setItem('hyperloop_hyperlink_used_event_posts', JSON.stringify(usedEventPostRecords))
          }
          if (post.isOwnedPost) {
            firedDevPostIds.push(post.usedPostId)
            localStorage.setItem('hyperloop_hyperlink_fired_devposts', JSON.stringify(firedDevPostIds))
          }
          hyperLinkTriggerRef.current = null
          nextPostTick.current = tickCount.current + 60 + Math.floor(Math.random() * 120)
          pushHyperLinkPost(post)
        } else {
          // Nothing could be generated: try again in 30 seconds, not every second (bug #71)
          nextPostTick.current = tickCount.current + 30
          dueRetryTick.current = tickCount.current + 30
        }
      }

      const now = new Date();
      const todayKey = now.toDateString();
      const storedDeparturesDate = localStorage.getItem('hyperloop_departures_date');
            if (storedDeparturesDate !== todayKey) {
        localStorage.setItem('hyperloop_departures_date', todayKey);
        // Yesterday's farewells are forgotten, but not one for today opened just before midnight (an early
        // departure whose window starts the evening before), or it would open a second time now
        triggeredDepartures.current = new Set([...triggeredDepartures.current].filter(key => key.startsWith(`${todayKey}_`)));
        localStorage.setItem('hyperloop_triggered_departures', JSON.stringify([...triggeredDepartures.current]));
        finalCallsAnnounced.current = new Set([...finalCallsAnnounced.current].filter(key => key.startsWith(`${todayKey}_`)));
        localStorage.setItem(FINAL_CALLS_ANNOUNCED_KEY, JSON.stringify([...finalCallsAnnounced.current]));
        localStorage.removeItem(CELEBRITY_DEPARTURE_KEY);
        // Delays are noted by time and city, which repeat every day: kept, a loop delayed yesterday could never be
        // delayed again while the game stayed open
        triggeredDelays.current = new Set();
        // A new day while the game is open: build its schedule and offer the daily bonus (bug #66),
        // and drop earlier days' schedules so they don't pile up in storage (bug #78).
        // Yesterday's departures are kept: some of those loops are still travelling (they show on the globe).
        countLoops();   // before the old days are cleared away
        pruneSchedules(now.getTime());
        ensureTodaySchedule();
        checkDailyLogin();
      }
      const schedule = readSchedule(departuresKey(now.getTime()));

      const windowMinutes = farewellWindowMinutes(progressionManager.purchasedUpgrades);

        setDepartureQueue(queue => {
        if (queue.every(stillOpen)) return queue;
        const next = queue.filter(stillOpen);
        saveDepartureQueue(next);
        return next;
      });

      const checkDepartures = (list, dayKeyStr, dayMs) => list.forEach(entry => {
        // The city is part of the key, so two departures at the same minute both get a farewell.
        const key = `${dayKeyStr}_${entry.time}_${entry.name}`;
        // Real moments in time, so the clocks changing can't skip or repeat a departure
        const depTs = departureTimestamp(entry, dayMs);
        const windowStartTs = depTs - windowMinutes * 60000;
        const nowMinuteTs = Math.floor(now.getTime() / 60000) * 60000;
        // The boarding call over the speakers (utils/announcer.js), as the loop enters the board's BOARDING stage, 30 minutes
        // before it leaves; not said once its final call is due
        const finalCallTs = depTs - 10 * 60000;
        const boardingKey = `${key}_boarding`;
        if (nowMinuteTs >= depTs - 30 * 60000 && now.getTime() < finalCallTs && !finalCallsAnnounced.current.has(boardingKey)) {
          finalCallsAnnounced.current.add(boardingKey);
          localStorage.setItem(FINAL_CALLS_ANNOUNCED_KEY, JSON.stringify([...finalCallsAnnounced.current]));
          announce({ kind: 'boarding', city: entry.name, time: entry.time, gate: entry.gate, until: finalCallTs });
        }
        // The final call over the speakers, as the loop enters the board's FINAL CALL stage, 10 minutes before it leaves;
        // not said once the gate has closed, 5 minutes before
        const gateClosesTs = depTs - 5 * 60000;
        if (nowMinuteTs >= depTs - 10 * 60000 && now.getTime() < gateClosesTs && !finalCallsAnnounced.current.has(key)) {
          finalCallsAnnounced.current.add(key);
          localStorage.setItem(FINAL_CALLS_ANNOUNCED_KEY, JSON.stringify([...finalCallsAnnounced.current]));
          announce({ kind: 'finalCall', city: entry.name, time: entry.time, gate: entry.gate, until: gateClosesTs });
        }
        if (nowMinuteTs >= windowStartTs && nowMinuteTs < depTs && !triggeredDepartures.current.has(key)) {
          triggeredDepartures.current.add(key);
          localStorage.setItem('hyperloop_triggered_departures', JSON.stringify([...triggeredDepartures.current]));
          const secondsElapsed = Math.max(0, Math.floor((now.getTime() - windowStartTs) / 1000));
          const secondsRemaining = Math.max(30, windowMinutes * 60 - secondsElapsed);
          const expiresAt = Date.now() + secondsRemaining * 1000;
          // Decided now, so Prestige upgrades bought earlier today count, and it's kept with the queued farewell.
          // The celebrity's departure (see markCelebrityDeparture) is always a VIP, without a roll
          let celebrity = false;
          try { celebrity = JSON.parse(localStorage.getItem(CELEBRITY_DEPARTURE_KEY))?.key === key; } catch { /* unreadable: no celebrity */ }
          if (celebrity) localStorage.removeItem(CELEBRITY_DEPARTURE_KEY);
          const depEntry = { ...entry, secondsRemaining, expiresAt, vip: celebrity || (featureOn('vip') && Math.random() < economyManager.getVipChance()), ...(celebrity ? { celebrity: true } : {}) };
          // Video Message sends the farewell on the spot, whatever popup is open, instead of queueing it behind them -
          // then queues the SAME entry on the purely cosmetic videoMessageFlashQueue, which VideoMessageToast's banner
          // at the top announces. The credit above can never be missed; the banner can be delayed.
          if (PrestigeManager.owns('videoMessage')) {
            // The Reputation confirm sound plays from VideoMessageToast's banner a moment after it appears, not here
            // at trigger time - it's meant to land on "sent", the way the real popup's plays on acceptance.
            const repGain = economyManager.getFarewellRepGain(5, !!depEntry.vip);
            // Read before giveFarewell spends it, so the toast can say the Personal Styling Retinue bonus is in this figure
            const retinue = economyManager.getFirstLoopBonus();
            giveFarewellRef.current(depEntry, repGain);
            // Settings can switch the toast off: it is still sent and paid above, just with nothing shown
            if (videoMessagePopupsEnabled() && popupsOn('all')) setVideoMessageFlashQueue(queue => [...queue, { ...depEntry, repGain, retinue, boosts: economyManager.getFarewellRepBoosts() }]);
            return;
          }
          setDepartureQueue(queue => {
            if (queue.some(d => departureId(d) === departureId(depEntry))) return queue;
            const next = [...queue, depEntry];
            saveDepartureQueue(next);
            return next;
          });
        }
      });
      checkDepartures(schedule, todayKey, now.getTime());
      // A departure just after midnight can have a farewell window that opens before it (00:05 with a 10-minute
      // window opens at 23:55), and its boarding and final calls come before it too (00:05 boards from 23:35), while
      // today's board is still the one being read. Tomorrow's first departures are checked too in the last half hour,
      // so those come on time rather than at midnight, part-way through or too late. Tomorrow's board isn't written until
      // the day starts, so it comes from the timetable.
      const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
      if (msToMidnight <= Math.max(windowMinutes, 30) * 60000) {
        const tomorrowMs = shiftDays(now.getTime(), 1);
        const tomorrowKey = departuresKey(tomorrowMs);
        const tomorrowList = localStorage.getItem(tomorrowKey) !== null
          ? readSchedule(tomorrowKey)
          : departuresForDay(progressionManager.purchasedCities, tomorrowMs);
        checkDepartures(tomorrowList, new Date(tomorrowMs).toDateString(), tomorrowMs);
      }

      // Arrivals: the greeting opens as the loop gets in, and stays open as long as a farewell window would.
      // The city is part of the key, so two arrivals at the same minute both get a greeting.
      const homeName = progressionManager.purchasedCities[0]?.name;
      const connectedNames = new Set(progressionManager.purchasedCities.map(c => c.name));
      const arrivals = readSchedule(arrivalsKey(now.getTime()));
      arrivals.forEach(entry => {
        if (!connectedNames.has(entry.name)) return;
        const key = `${todayKey}_arr_${entry.time}_${entry.name}`;
        const arriveTs = entryTimestamp(entry, now.getTime());
        const windowEndTs = arriveTs + windowMinutes * 60000;
        const nowMinuteTs = Math.floor(now.getTime() / 60000) * 60000;
        if (nowMinuteTs >= arriveTs && nowMinuteTs < windowEndTs && !triggeredDepartures.current.has(key)) {
          triggeredDepartures.current.add(key);
          localStorage.setItem('hyperloop_triggered_departures', JSON.stringify([...triggeredDepartures.current]));
          const secondsRemaining = Math.max(30, Math.floor((windowEndTs - now.getTime()) / 1000));
          const expiresAt = Date.now() + secondsRemaining * 1000;
          const arrEntry = { ...entry, kind: 'arrival', secondsRemaining, expiresAt, vip: featureOn('vip') && Math.random() < economyManager.getVipChance() };
          // Video Message welcomes them on the spot too - same cosmetic-flash pattern as the departure branch above
          if (PrestigeManager.owns('videoMessage')) {
            const repGain = economyManager.getFarewellRepGain(5, !!arrEntry.vip);
            const retinue = economyManager.getFirstLoopBonus();
            giveFarewellRef.current(arrEntry, repGain);
            if (videoMessagePopupsEnabled() && popupsOn('all')) setVideoMessageFlashQueue(queue => [...queue, { ...arrEntry, repGain, retinue, boosts: economyManager.getFarewellRepBoosts() }]);
            return;
          }
          setDepartureQueue(queue => {
            if (queue.some(d => departureId(d) === departureId(arrEntry))) return queue;
            const next = [...queue, arrEntry];
            saveDepartureQueue(next);
            return next;
          });
        }
      });

      // A delay popup that hasn't been answered yet blocks the next one, or the new delay would replace it unpaid (bug #158).
      // Departures and arrivals share the one chance, so adding arrivals doesn't make delays more frequent.
      if (featureOn('delays') && !PrestigeManager.owns('bulletproofPlanning') && !localStorage.getItem('hyperloop_pending_delay') && Math.random() < 0.0002) {
        // Require at least 10 minutes of headroom before the 23:55 cutoff — the
        // random delay below is always at least 10 minutes, so a loop with
        // less room than that would otherwise get its delay silently capped down
        // to 0 minutes (and £0 compensation) while still popping the delay modal.
        const canDelay = (entry, delayKey) => {
          const diff = minutesUntilDeparture(entry, now.getTime());
          const maxDelay = (23 * 60 + 55) - (entry.hour * 60 + entry.minute);
          return diff > 60 && diff <= 120 && maxDelay >= 10 && !triggeredDelays.current.has(delayKey) && !entry.delayed;
        };
        const eligible = [
          ...schedule.filter(entry => canDelay(entry, `${entry.time}_${entry.name}`)).map(entry => ({ entry, kind: 'departure' })),
          ...arrivals.filter(entry => connectedNames.has(entry.name) && canDelay(entry, `arr_${entry.time}_${entry.name}`)).map(entry => ({ entry, kind: 'arrival' })),
        ];
        if (eligible.length > 0) {
          const { entry, kind } = eligible[Math.floor(Math.random() * eligible.length)];
          const isArrival = kind === 'arrival';
          const oldMinuteOfDay = entry.hour * 60 + entry.minute;
          // A departure can be held back up to 4 hours; an arrival, already on its way, up to an hour
          const longest = isArrival ? ARRIVAL_DELAY_MAX_MINUTES : 240;
          const delayMinutes = pickDelayMinutes(oldMinuteOfDay, longest);
          // Never into the hour the clocks skip (bug #176)
          const oldTotalMins = entry.hour * 60 + entry.minute;
          const newTotalMins = Math.min(skipMissingMinutes(oldTotalMins + delayMinutes), 23 * 60 + 55);
          const newHour = Math.floor(newTotalMins / 60) % 24;
          const newMinute = newTotalMins % 60;
          const newTime = `${String(newHour).padStart(2, '0')}:${String(newMinute).padStart(2, '0')}`;
          // What this delay's share of a day would have earned the terminal, times the goodwill multiplier,
          // rounded to the nearest £100 the same way the instant-cash-loss events are, and floored so it's
          // never trivial for a new/quiet terminal (see DELAY_COMPENSATION_MULTIPLIER/MIN_DELAY_COMPENSATION above).
          // Worked out with any running income event switched off, the way the daily bonus and offline pay do, so a
          // delay during "Profits Through the Roof" isn't compensated at 6-11x while refusing still costs a flat 20.
          const savedDelayEvent = economyManager.activeEvent;
          economyManager.activeEvent = null;
          const incomePerSecond = economyManager.calculateDailyIncome(null, lifetimeCreatedAt);
          economyManager.activeEvent = savedDelayEvent;
          const rawCompensation = Math.round(incomePerSecond * SECONDS_IN_A_DAY * (delayMinutes / 1440) * DELAY_COMPENSATION_MULTIPLIER / 100) * 100;
          const compensation = Math.max(rawCompensation, MIN_DELAY_COMPENSATION);
          triggeredDelays.current.add(`${isArrival ? 'arr_' : ''}${entry.time}_${entry.name}`);
          // The delayed loop takes its new place in the day's order (bug #103).
          // Matched on the city too: a delayed loop can land on another's time, and only this one moves (bug #171)
          const list = isArrival ? arrivals : schedule;
          // A gate takes no other loop within GATE_COOLDOWN minutes of its last one, the same rule the timetable uses, so a
          // delayed loop that lands next to another loop on its own gate moves to a free gate (any gate, if none is free)
          const isThisLoop = e => e.time === entry.time && e.name === entry.name;
          const gateBusy = gate => list.some(e => !isThisLoop(e) && e.gate === gate && Math.abs((e.hour * 60 + e.minute) - newTotalMins) < GATE_COOLDOWN);
          let newGate = entry.gate;
          if (gateBusy(newGate)) {
            const freeGates = Array.from({ length: NUM_GATES }, (_, i) => i + 1).filter(gate => !gateBusy(gate));
            if (freeGates.length > 0) newGate = freeGates[Math.floor(Math.random() * freeGates.length)];
          }
          const updated = list.map(e => isThisLoop(e)
            ? {
                ...e, hour: newHour, minute: newMinute, time: newTime, minuteOfDay: newTotalMins, delayed: true, gate: newGate,
                // Kept so the loop's passenger count stays the same after the delay
                originalTime: e.originalTime || e.time,
                // An arrival set off at the same time as before, so its journey is longer by the delay
                ...(isArrival ? { durationMin: entryDuration(e, 'arrival', homeName, now.getTime()) + (newTotalMins - oldTotalMins) } : {}),
              }
            : e).sort((a, b) => (a.hour * 60 + a.minute) - (b.hour * 60 + b.minute));
          if (isArrival) writeSchedule(arrivalsKey(now.getTime()), updated);
          else {
            writeSchedule(departuresKey(now.getTime()), updated);
            // The celebrity's departure is marked by its time, so a delay would have left the mark on the old time and
            // the celebrity's loop would leave as an ordinary one (no VIP, no celebrity post). The mark moves with it.
            try {
              const mark = JSON.parse(localStorage.getItem(CELEBRITY_DEPARTURE_KEY));
              if (mark?.key === `${todayKey}_${entry.time}_${entry.name}`) localStorage.setItem(CELEBRITY_DEPARTURE_KEY, JSON.stringify({ ...mark, key: `${todayKey}_${newTime}_${entry.name}` }));
            } catch { /* unreadable: no celebrity */ }
          }
          // loopNumber is only meaningful for a departure (an arrival's code is looked up live by city name
          // instead - see delayLoopCode/loopCodes.js), but carrying it either way is harmless.
          const delay = { name: entry.name, originalTime: entry.time, newTime, delayMinutes, compensation, loopNumber: entry.loopNumber, reason: pickDelayReason(isArrival), ...(isArrival ? { kind: 'arrival' } : {}) };
          localStorage.setItem('hyperloop_pending_delay', JSON.stringify(delay));
          setActiveDelay(delay);
          // Over the speakers too, for a departure (an arriving loop's delay isn't announced)
          if (!isArrival) announce({
            kind: 'delay', city: entry.name, originalTime: entry.time, time: newTime, minutes: delayMinutes,
            until: now.getTime() + 30 * 60000,
          });
        }
      }

      // Sync active event to EconomyManager
      economyManager.activeEvent = activeEventRef.current;

      // Event trigger — rank 3+, 1 min into game, 3 min after modals, guaranteed every 5 min. Also nothing
      // before the player has actually entered (see hasEnteredRef above) - a returning, high-rank player can
      // easily sit on the Construction screen past the 1-minute mark otherwise.
      const timeSinceLastEvent = Date.now() - lastEventTime.current;
      const forceEvent = timeSinceLastEvent > 300000;
      // otherPopupOpenRef also gates firing, not just the modal's render (see its declaration) - the roll and
      // the 5-minute guarantee both just keep re-checking every tick, so holding off here only delays the event
      // until the blocking popup clears, it never skips one.
      if (hasEnteredRef.current && hasScheduledLoop() && (Math.random() < 0.002 || forceEvent) && !activeEventRef.current && rankSetRef.current >= EVENT_MIN_RANK && Date.now() > lastModalClearedAt.current && Date.now() - gameStartTime.current > 60000 && !otherPopupOpenRef.current) {
        const noNegatives = perkActive('crisisAvoidanceSpecialists');
        const positiveOnly = noNegatives || Math.random() < Math.min(1, economyManager.getUpgradeSum('positiveEventBoost'));
        const event = getRandomEvent(positiveOnly);

        const skipEvent = event.type === 'negative' && (noNegatives || Math.random() < economyManager.getNegativeEventReduction());
        // The 5-minute timer only restarts when an event actually fires. A negative event that gets skipped
        // (Crisis Avoidance, or a negative-event reduction) leaves it running, so the roll is tried again next tick.
        if (!skipEvent) { lastEventTime.current = Date.now(); fireEvent(event); }
      }

      // Free Wi-Fi (Vientiane): liking a Hyper-Link post has a small chance of triggering a positive event of
      // its own, independent of the regular random-interval roll above - queued by onLikeReward below and
      // picked up here on the next tick, so it still goes through the same rank/cooldown/active-event guards.
      if (likeEventPendingRef.current && hasScheduledLoop() && !activeEventRef.current && rankSetRef.current >= EVENT_MIN_RANK && Date.now() > lastModalClearedAt.current && Date.now() - gameStartTime.current > 60000 && !otherPopupOpenRef.current) {
        likeEventPendingRef.current = false;
        lastEventTime.current = Date.now();
        fireEvent(getRandomEvent(true));
      }

      setWorkRange(economyManager.calculateWorkClickRange());
      setBalance(progressionManager.balance);
      setRankSet(rankManager.rank);
      const freshFeatures = takeNewlyUnlocked(rankManager.rank);
      if (freshFeatures.length) setFeatureUnlockQueue(q => [...q, freshFeatures]);
      rankSetRef.current = rankManager.rank;
      setTotalCashEarned(progressionManager.totalCashEarned);
      setReputation(shownReputation());
      setPurchasedCitiesCount(progressionManager.purchasedCities.length);

      // Achievements: check the game once a second (balance and the like change between the events that trigger a save)
      if (progressionManager.purchasedCities.length > 0) {
        // How long each loop travelling right now is, for Are We There Yet? and Just Take the Bus
        const activeLoopKm = activeLoopsNow
          .map(l => (distanceMiles(l.from, l.to) || 0) * 1.609344)
          .filter(km => km > 0);
        checkNewConnections();
        const fresh = achievements.evaluate(progressionManager, rankManager, { activeLoopKm, ...achievementExtras() });
        if (fresh.length) announceAchievements(fresh);
      }
    }, 1000);
  };

  const stopTick = () => {
    if (tickIntervalRef.current) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
  };

  // Early Retirement: end the run, pay out the Prestige Points, log the run, wipe everything but what a prestige keeps,
  // and reload into the new-run screen (the same fresh start Delete Save gives).
  const handlePrestige = () => {
    if (!progressionManager.hasEarlyRetirement() || rankManager.rank < PRESTIGE_MIN_RANK) return;
    if (leavingRef.current) return;
    leavingRef.current = true;
    stopTick();
    achievements.unlock('happyRetirement');
    PrestigeManager.completeRun({
      rank: rankManager.rank,
      cash: progressionManager.totalCashEarned,
      cities: progressionManager.purchasedCities.length,
      developments: progressionManager.purchasedDevelopments.length,
      farewells: farewellsRef.current,
      startedAt: createdAt,
      home: progressionManager.purchasedCities[0]?.name || null,
    });
    // Continue from the same home city the retiring run had, rather than handing the player a random one -
    // OpeningPage still offers a "Change home terminal" button if they'd rather pick a different one.
    const previousHome = progressionManager.purchasedCities[0]?.name;
    const starterName = previousHome || starterCities[Math.floor(Math.random() * starterCities.length)].name;
    startPrestigeRun(terminalNameRef.current, starterName);
    localStorage.removeItem('hyperloop_heartbeat_at');
    localStorage.removeItem('hyperloop_hidden_at');
    window.location.reload();
  };

  useEffect(() => {
    startTick();
    return () => stopTick();
  }, [rankManager, progressionManager, economyManager, constructionManager]);

  useEffect(() => {
    if (savedData) triggerSave();
  }, [terminalName]);

  useEffect(() => {
    // Save what happened since the last timed save, so closing or reloading the page loses nothing (bug #94).
    const saveNow = () => {
      if (blockedRef.current || leavingRef.current) return;
      writeSaveSafely();
    };
    const handleHidden = () => { if (document.visibilityState === 'hidden') saveNow(); };
    const handleUnload = () => {
      if (blockedRef.current) return;
      if (!leavingRef.current) {
        saveNow();
        markLastSeen('hyperloop_hidden_at');
      }
      if (readTabLock()?.id === tabId) localStorage.removeItem(TAB_LOCK_KEY);
    };
    // Another tab asked to take over: save everything now, then step aside.
    const handleStorage = (e) => {
      if (e.key !== TAKEOVER_REQUEST_KEY || !e.newValue || e.newValue === tabId || blockedRef.current) return;
      writeSaveSafely();
      blockedRef.current = true;
      // The tick keeps running, as a waiting tab's does (it does nothing else while blocked), so this tab takes the game
      // back by itself once the other one is closed. It used to stop here, leaving "Play here instead" as the only way back.
      handoverGraceUntilRef.current = Date.now() + 30000;
      lastWaitCheckRef.current = Date.now();
      localStorage.removeItem(TAB_LOCK_KEY);
      setBlockedByOtherTab(true);
    };
    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleHidden);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      document.removeEventListener('visibilitychange', handleHidden);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // True while any popup is, or is about to be, on screen - has to be computed (and the ref below kept in sync)
  // up here, before the blocked-tab and Opening/Construction early returns below, not after them: a hook can't
  // be skipped on some renders and not others, but those returns ARE skipped in a normal playing tab. The
  // blocked-tab return flips on mid-session when a second tab takes over, which is "fewer hooks" on that render.
  // A brand-new save (or one straight after retiring) renders through them for real on its first few frames,
  // then stops taking that path the moment Construction's "enter" is clicked - which was exactly "fewer hooks,
  // then more hooks" on the very next render, and crashed the app right as a new run or a prestige's fresh run
  // was getting started (bug #189).
  // With Auto-claim rank-ups on, a waiting rank-up is claimed silently within a tick, so it must not draw anything (the
  // popup, the busy-screen state, the notification) even for that one frame - it used to flash up before being claimed
  const autoClaimOn = autoClaimRankUpsEnabled()
  const firstLoopVisible = showFirstLoop && !showDepartureBoard && !claimedCity && !claimAllCities && !claimAllDevs
    && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !dailyLoginData && !(showOfflineModal && !!offlineData)
    && !activeDeparture && !activeDelay && pendingRankUps === 0 && milestoneQueue.length === 0 && devMilestoneQueue.length === 0;
  // Every OTHER blocking popup, i.e. everything that isn't the event modal itself - used below to decide whether
  // a random event is allowed to actually show its popup right now. Without this, the event-firing check (which
  // only looks at its own small set of guards) could fire while, say, the Shop, Achievements, Schedule or a
  // Departure/Delay popup was already open: the event becomes "active" and starts counting down, but its modal
  // never gets a turn on screen (it's not hidden *behind* the other popup - with no shared z-index, which one of
  // two simultaneously-mounted overlays wins is arbitrary/inconsistent - it just never renders at all over it, per
  // the render guard below), so the player sees whatever popup they already had open, with no sign an event even
  // started, until it quietly expires unseen (bug report finding #1).
  const otherPopupOpenBase = firstLoopVisible || showOnboarding || showDepartureBoard || showMobileWarning || showNotEnoughRep || showShop
    || !!dailyLoginData || (showOfflineModal && !!offlineData) || !!activeDelay || !!activeDeparture
    || revealedUpgradeQueue.length > 0 || devRevealQueue.length > 0 || !!claimedCity || !!claimAllCities || !!claimAllDevs || (pendingRankUps > 0 && !autoClaimOn)
    || milestoneQueue.length > 0 || devMilestoneQueue.length > 0 || showSecretCityModal || !!networkComplete
    // The Achievements panel and the Hyper-Link phone sit above the event popup, so an event fired while either was
    // open ran its course hidden (and Escape closed the hidden event instead of the panel or phone)
    || achievementsOpen || hyperLinkOpen || showGlobalEvents || !!showJournal
    // The inbox too: an event fired while it was open ran its course behind it
    || emailsOpen || progressClaimOpen
  // A "You've unlocked ...!" popup waits its turn behind every other popup (and the rank-up's own city choice)
  // (cityClaimPending covers the moment between picking a city and its "You've unlocked ...!" card: the card follows 300ms
  // later, and the feature popup used to slip into that gap)
  const showFeatureUnlock = featureUnlockQueue.length > 0 && hasEnteredRef.current && !otherPopupOpenBase && !(showEventModal && !!activeEvent)
    && !cityClaimPending && !showCityPicker && !(cityChoices && pendingRankUps > 0 && !autoClaimOn)
  // After the first city is unlocked, before it's connected: where to go next (FirstUnlockModal). Only in a first game
  // (no runs retired), never on the Cities page itself, and after every other popup
  const showFirstUnlock = !firstUnlockDone && localStorage.getItem(FIRST_UNLOCK_KEY) !== '1' && hasEnteredRef.current && PrestigeManager.getHistory().length === 0
    && progressionManager.purchasedCities.length === 1 && progressionManager.unlockedCities.length > 0 && activeTab !== 'Cities'
    && !otherPopupOpenBase && !showFeatureUnlock && !(showEventModal && !!activeEvent) && !cityClaimPending && !showCityPicker
    && !(cityChoices && pendingRankUps > 0 && !autoClaimOn)
  useEffect(() => {
    if (firstUnlockDone) return;
    const pm = progressionManager;
    // Only the stored flag here (showFirstUnlock reads it too): setting state in an effect would draw everything twice
    if (pm.purchasedCities.length > 1 || (activeTab === 'Cities' && pm.unlockedCities.length > 0)) markFirstUnlockDone();
  });
  // How many unlocked cities and developments the player hasn't looked at yet: the counts on the Cities and Development tabs
  const purchasedDevNames = new Set([...progressionManager.purchasedDevelopments, ...progressionManager.purchasedUpgrades].map(d => d.name));
  // A city being connected counts as seen, whether it was connected on its own or with Connect all affordable
  const newCityCount = progressionManager.unlockedCities.filter(c => isNewUnlock(seenUnlocks, cityKey(c.name))
    && !progressionManager.purchasedCities.some(p => p.name === c.name)
    && !progressionManager.citiesUnderConstruction.some(u => u.name === c.name)).length;
  const newDevelopmentCount = [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades]
    .filter(d => isNewUnlock(seenUnlocks, devKey(d.name)) && !purchasedDevNames.has(d.name)
      && !progressionManager.developmentsUnderConstruction.some(u => u.name === d.name)).length;
  // How many Progress rewards are waiting to be claimed: the count on the Progress tab
  const progressRewardCount = waitingRewards(progressionManager).total;
  const otherPopupOpen = otherPopupOpenBase || showFeatureUnlock || showFirstUnlock
  const popupOpen = otherPopupOpen || (showEventModal && !!activeEvent)
  // The big popups that wait for a click (and mostly bring their own fanfare) fade the ambient music right out while
  // they're up, and it fades back in a moment after they close (utils/ambient.js). Quick toasts only dip it (sound.js).
  const ambientHeld = !!dailyLoginData || (showOfflineModal && !!offlineData) || !!activeDelay
    || revealedUpgradeQueue.length > 0 || devRevealQueue.length > 0 || !!claimedCity || !!claimAllCities || !!claimAllDevs
    || (pendingRankUps > 0 && !autoClaimOn) || (!!cityChoices && pendingRankUps > 0) || showCityPicker || milestoneQueue.length > 0 || devMilestoneQueue.length > 0
    || showSecretCityModal || !!networkComplete || showFeatureUnlock || (showEventModal && !!activeEvent)
  useEffect(() => { setAmbientHeld(ambientHeld) }, [ambientHeld])
  // No soundtrack while the Shop is open: it's where sounds are tried out (utils/ambient.js)
  useEffect(() => { setAmbientShopOpen(showShop) }, [showShop])
  // Mirrored into a ref so the tick's event-firing checks (a stale closure set up once by startTick, same
  // reason every other thing it reads is a ref) see this render's up-to-date value instead of whatever
  // otherPopupOpen happened to be when that closure was created. Without this, an event could still fire (and
  // start counting down) while blocked behind a common popup like a farewell or rank-up - the render guard
  // below stops its modal appearing, but nothing stopped the clock, so by the time the blocking popup cleared
  // the event had little time left or had already silently expired, which read as events "leaving quickly".
  useEffect(() => { otherPopupOpenRef.current = otherPopupOpen }, [otherPopupOpen])

  // What needs the player right now, for the browser-tab title and the opt-in notifications while the game is in a
  // background tab (utils/attentionAlerts.js). Most important first. Farewells and greetings the video-message
  // prestige upgrade sends by itself need nobody, so they aren't listed. Like every hook here, this has to stay above
  // the early returns below.
  const attentionItems = []
  if (!blockedByOtherTab) {
    if (!PrestigeManager.owns('videoMessage')) {
      departureQueue.forEach(dep => {
        const arrival = dep.kind === 'arrival'
        attentionItems.push({
          key: `dep:${departureId(dep)}`,
          title: arrival ? (dep.vip ? 'VIP arrival' : 'Passengers arrived') : (dep.vip ? 'VIP final call' : 'Final call'),
          body: arrival ? `The loop from ${dep.name} has arrived at Gate ${dep.gate}. Greet the passengers.` : `The loop to ${dep.name} is about to leave from Gate ${dep.gate}. Give the passengers a farewell.`,
        })
      })
    }
    if (activeDelay) {
      attentionItems.push({
        key: `delay:${activeDelay.kind || ''}_${activeDelay.originalTime}_${activeDelay.name}`,
        title: 'Loop delayed',
        body: `The ${activeDelay.originalTime} loop ${activeDelay.kind === 'arrival' ? 'from' : 'to'} ${activeDelay.name} is running late. You can compensate the passengers.`,
      })
    }
    if (showEventModal && activeEvent) {
      attentionItems.push({
        key: `event:${activeEvent.id}-${activeEvent.expiresAt}`,
        title: activeEvent.title,
        body: activeEvent.type === 'positive' ? 'Something good has happened at your terminal.' : 'Something has gone wrong at your terminal.',
      })
    }
    if (pendingRankUps > 0 && !autoClaimOn) {
      attentionItems.push({ key: `rank:${pendingRankUps}`, title: 'Rank up', body: 'You have ranked up. A new city is waiting to be claimed.' })
    }
  }
  useAttentionAlerts(attentionItems)

  // While a popup covers the screen, nothing behind it can be reached from the keyboard either. The popups' overlays
  // already stop the mouse, but Tab still walked into the buttons underneath and Enter pressed them (the Shop opening
  // over a popup, a rank-up claim re-rolling the city offer - R2-M1). Rather than keep a list of every popup, this looks
  // at what is actually on screen: a popup is a direct child of the app whose class name says "overlay".
  const popupCoversApp = useSyncExternalStore(watchForPopups, popupIsCoveringApp)
  // ...and Tab in a popup opened from a page stays in it too
  useKeepFocusInPagePopups()

  // Escape on Cities / Development / Progress / Prestige / Settings goes back to Home, like clicking the tab you are on.
  // It only does so when nothing else wants the key: any dialog that closes on Escape is above this one in the stack, and
  // with a popup on screen it is switched off altogether - so Escape can never skip past a delay, a farewell or greeting,
  // or the city choice, or move the page behind them. In a search box or other field, Escape just leaves the field.
  useEscapeToClose(() => {
    const el = document.activeElement
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { el.blur(); return }
    // A card or dialog open on the page (a city or development card, a connect/develop dialog, a full-size picture...)
    // gets Escape first - the ones that close on it are above this in the stack. This catches any that doesn't, so Escape
    // never takes the page away from behind an open card.
    const cardOpen = [...document.querySelectorAll('[class*="modal-overlay"]')].some(e => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none')
    if (cardOpen) return
    playClickSound3()
    setActiveTab('Home')
  }, activeTab !== 'Home' && !popupCoversApp && !showDepartureBoard)

  // Number keys open the bottom bar's tabs in its order: 1 is Home, and Settings is always last (5, or 6 once Prestige is
  // on the bar). Only on the game itself: not while typing, not with a popup, a card or the board open, and not before the
  // terminal has been entered, so a key can never move the page from behind something waiting for an answer.
  const prestigeOnBar = featureOn('prestige');
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
      const tab = ['Home', 'Cities', 'Development', 'Progress', ...(prestigeOnBar ? ['Prestige'] : []), 'Settings'][Number(e.key) - 1];
      if (!tab || tab === activeTab) return;
      if (!hasEnteredRef.current || blockedRef.current || leavingRef.current || showDepartureBoard || popupCoversApp) return;
      const el = document.activeElement;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      // Popups that live outside the game's own box (some are portalled onto the page), and cards opened on a page
      const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      if ([...document.querySelectorAll('[class*="overlay"], [role="dialog"]')].some(shown)) return;
      e.preventDefault();
      playClickSound2();
      setActiveTab(tab);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, showDepartureBoard, popupCoversApp, prestigeOnBar]);

  // Settings > All Pop-Ups off: nothing waiting slides in afterwards, and a Reputation bonus whose banner won't show lands
  // straight away (with its sound) instead of waiting on the counter for it
  const allPopups = popupsOn('all');
  useEffect(() => {
    if (allPopups) return;
    const t = setTimeout(() => { setAchievementQueue(q => q.length ? [] : q); setVideoMessageFlashQueue(q => q.length ? [] : q) });
    return () => clearTimeout(t);
  }, [allPopups]);
  useEffect(() => {
    if (allPopups || !paBonus || landedBonuses.current.has(paBonus)) return;
    landedBonuses.current.add(paBonus);
    heldRepRef.current = Math.max(0, heldRepRef.current - paBonus.amount);
    setReputation(shownReputation());
    playReputationWorkBonusSound();
    setBonusQueue(prev => prev.slice(1));
    triggerSave();
  }, [allPopups, paBonus]); // eslint-disable-line react-hooks/exhaustive-deps

  if (blockedByOtherTab) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111', padding: '24px', boxSizing: 'border-box' }}>
        {/* The shared popup frame (components/PopupKit.css) */}
        <div className="pk-panel" style={{ width: '380px' }} role="dialog" aria-label="Open in another tab">
          <img src={monitorIcon} alt="" className="notenoughrep-icon" />
          <p className="pk-tag">Already playing</p>
          <h2 className="pk-title">Open in another tab</h2>
          <p className="pk-sub">
            Hyperloop Empire is already running in another tab. Only one tab can play at a time, so your progress isn&#39;t overwritten.
          </p>
          <div className="pk-actions">
          <button className="pk-btn" onClick={() => {
            // Ask the active tab to save and step aside; take over anyway if it doesn't answer.
            localStorage.setItem(TAKEOVER_REQUEST_KEY, tabId);
            const started = Date.now();
            const wait = setInterval(() => {
              if (!readTabLock() || Date.now() - started > 3000) {
                clearInterval(wait);
                localStorage.removeItem(TAKEOVER_REQUEST_KEY);
                takeOverAndReload();
              }
            }, 200);
          }}>
            Play here instead
          </button>
          </div>
        </div>
      </div>
    );
  }

  // isLoading only ever starts true alongside an existing save with at least one city (see its useState above),
  // which is exactly the case the two checks below don't apply to - so letting isLoading fall through to them
  // instead of returning the Loading screen on its own never collides with the Opening/Construction screens.
  // It's rendered as an overlay further down instead, on top of the real dashboard (including the globe) as
  // they build behind it, so there's nothing left to build - no stutter - by the time it's clicked through.
  if (progressionManager.purchasedCities.length === 0 && pickedCity === null) {
    return <OpeningPage constructionManager={constructionManager} runStart={runStart}
      // The first screen's "Have a save file? Import it" - the same import as Settings', then a reload into the save
      onImportSave={async (file) => {
        stopTick();
        try { await importSave(file); } catch (err) { startTick(); throw err; }
        leavingRef.current = true;
        window.location.reload();
      }}
      setPickedCity={city => {
      // A prestige run skips the first-time walkthrough
      if (!runStart) localStorage.setItem('hyperloop_onboarding_pending', '1');
      if (city?.name === 'Palikir' || city?.name === 'Apia') unlockAchievement('islander');
      // The Construction screen is up from here until onEnter below - nothing should run or make noise
      // behind it, even for a prestige run (which skips the onboarding-pending flag above). The game itself is built
      // behind it once the city is (globe and all), like behind the Loading screen.
      hasEnteredRef.current = false;
      setEntered(false);
      setGlobeBuilt(false);
      setPickedCity(city);
    }} setTerminalName={setTerminalName} />;
  }

  // A new terminal's Construction screen: on its own while the city is being built, then over the real game (built
  // behind it, globe included, like the Loading screen) until it's clicked through. Rendered first in both returns below,
  // under the same key, so it's the same screen throughout and doesn't restart when the game appears behind it.
  const constructionScreen = pickedCity !== null && !constructionReady ? (
    <ConstructionScreen
      key="construction"
      city={pickedCity}
      terminalName={terminalName}
      isComplete={progressionManager.purchasedCities.length > 0}
      globeReady={globeBuilt}
      onEnter={() => {
        setEntered(true)
        playOpeningAudio()
        setConstructionReady(true)
        setEnterFade(true)
        setShowOnboarding(!runStart)
        hasEnteredRef.current = true;
        // Restart the "quiet period" before random events can fire from the moment the player actually
        // enters, instead of from whenever this component happened to mount while they were still reading
        // the Opening/Construction screens.
        gameStartTime.current = Date.now();
      }}
    />
  ) : null;
  if (constructionScreen && progressionManager.purchasedCities.length === 0) return <>{constructionScreen}</>;
  // The Loading or Construction screen is over the game: the popups behind it wait (their clocks, Enter keys and toasts)
  const coverUp = isLoading || !!constructionScreen;
  // The bonus banner waits out the press conference, the loading screen and the daily and offline bonuses
  const bonusBannerReady = !!paBonus && !quizOn && !coverUp && !dailyLoginData && !showOfflineModal;

  // The globe and the Hyper-Link phone button ignore input while any popup is, or is about to be, on screen
  // (bugs #80, #122) - firstLoopVisible/otherPopupOpen/popupOpen are computed further up now (see the comment
  // there), before the Opening/Construction early returns, so they're still in scope here same as before.
  // Opens the Terminal Board the way its own button does (its crowd sound is now the station announcements')
  const openBoardFromPrompt = () => {
    setShowDepartureBoard(true);
  };

  // Shop: buying costs Reputation and equips the item straight away. Returns false when the player can't afford it.
  const updateCosmetics = (next) => { writeCosmetics(next); setCosmetics(next); applyCosmetics(next); };
  // Both buy handlers read what's owned from storage, not from the last render: two quick clicks on Buy could otherwise
  // both see it as not owned yet and pay for it twice
  const handleShopBuy = (category, item) => {
    const cosmetics = readCosmetics();
    if (isOwned(cosmetics, category, item.id)) return true;
    // Supporter-tier items aren't for sale with Reputation (0 cost or not) - they unlock with the Supporter's
    // Set DLC. The Shop never shows a Buy button for them, but refuse here too in case anything ever calls this.
    if (item.tier === 'supporter') return false;
    if (!progressionManager.spendReputation(item.cost)) return false;
    unlockAchievement('shoppingSpree');
    updateCosmetics(withEquipped(withPurchase(cosmetics, category, item.id), category, item.id));
    setReputation(shownReputation());
    triggerSave();
    return true;
  };
  const handleShopEquip = (category, item) => {
    const cosmetics = readCosmetics();
    if (!isOwned(cosmetics, category, item.id)) return;
    updateCosmetics(withEquipped(cosmetics, category, item.id));
    triggerSave();
  };

  // Bundles: buy/equip every not-yet-owned piece at once, at bundlePrice()'s already-discounted total. A
  // 'premium' bundle (future Supporter's Set DLC) can't be bought with Reputation - same rule as a tier:'supporter' item.
  const handleBundleBuy = (bundle) => {
    const cosmetics = readCosmetics();
    if (isBundleOwned(cosmetics, bundle)) return true;
    if (bundle.tier === 'premium') return false;
    const price = bundlePrice(cosmetics, bundle);
    if (!progressionManager.spendReputation(price)) return false;
    unlockAchievement('shoppingSpree');
    let next = cosmetics;
    bundlePieces(bundle).forEach(({ category, id }) => {
      if (!isOwned(next, category, id)) next = withPurchase(next, category, id);
      next = withEquipped(next, category, id);
    });
    updateCosmetics(next);
    setReputation(shownReputation());
    triggerSave();
    return true;
  };
  const handleBundleEquip = (bundle) => {
    const cosmetics = readCosmetics();
    if (!isBundleOwned(cosmetics, bundle)) return;
    let next = cosmetics;
    bundlePieces(bundle).forEach(({ category, id }) => { next = withEquipped(next, category, id); });
    updateCosmetics(next);
    triggerSave();
  };

  const openHyperLink = () => {
    setHyperLinkOpen(true)
    setHyperLinkOpenUnread(hyperLinkUnread)
    setHyperLinkUnread(0)
    localStorage.setItem('hyperloop_hyperlink_unread', '0')
  };
  // "Show me" on a new feature's popup (FeatureUnlockModal): takes the player straight to it. Features with nowhere to go
  // (the Daily Bonus, Delays, VIPs) just have "Got it"
  const FEATURE_SHOW_ME = {
    hyperlink: () => { setActiveTab('Home'); openHyperLink() },
    hyperlinkPosting: () => { setActiveTab('Home'); openHyperLink() },
    emails: () => setEmailsOpen(true),
    globalEvents: () => { markGlobalEventsSeen(); setShowGlobalEvents(true) },
    journal: () => setShowJournal({}),
    shop: () => setShowShop(true),
    prestige: () => setActiveTab('Prestige'),
  };

  return (
    <>
    {constructionScreen}
    <div className="App" key="app">
      <div className="behind-popups" style={BEHIND_POPUPS_STYLE} inert={popupCoversApp}>
      <TopBanner
        onOpenShop={featureOn('shop') ? () => setShowShop(true) : undefined}
        onOpenEmails={featureOn('emails') ? () => setEmailsOpen(true) : undefined}
        onOpenGlobalEvents={featureOn('globalEvents') ? () => { markGlobalEventsSeen(); setShowGlobalEvents(true) } : undefined}
        onOpenJournal={featureOn('journal') ? () => setShowJournal({}) : undefined}
        globalEventsMine={featureOn('globalEvents') ? myGlobalEvents().filter(e => !globalEventsBadgeSeen.has(globalEventKey(e))) : []}
        unreadEmails={unreadEmails}
        emailBubble={emailBubble}
        terminalName={terminalName}
        balance={balance}
        rank={rankSet}
        homeCity={progressionManager.purchasedCities[0]}
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab === "DepartureBoard") {
            setShowDepartureBoard(prev => !prev);
          } else {
            setShowDepartureBoard(false);
            setActiveTab(tab);
          }
        }}
        reputation={reputation}
        hasFarewellPending={!!activeDeparture}
        activeEvent={activeEvent}
        onEventExpire={() => {
          summariseTimedEvent(activeEventRef.current);
          activeEventRef.current = null;
          setActiveEvent(null);
          setShowEventModal(false);
          localStorage.removeItem('hyperloop_active_event');
        }}
        onWork={(onRepGain) => performWork(onRepGain)}
        // Popups block the mouse, but a focused Work button could still be pressed from the keyboard behind them (bug #159)
        workDisabled={popupOpen || hyperLinkOpen || achievementsOpen}
        autoWork={PrestigeManager.owns('bestPAEver') && autoWorkEnabled()}
        autoWorkTick={autoWorkTick}
        workRange={workRange}
      />
      <ExperienceBar
        // XP is the cash earned plus Government Grants' bonus XP (RankManager.bonusXp), which the cash total no longer includes
        current={totalCashEarned + rankManager.bonusXp - rankManager.getCumulativeXP(rankSet - 1)}
        max={rankManager.calculateNextRankXP(rankSet)}
        nextRank={rankSet + 1}
        activeEvent={activeEvent}
        nextReward={nextRankReward}
      />
      {/* Mounted for the whole session, not just while this tab is open: building the globe (scene, renderer,
          the day/night textures) is real CPU/GPU work, and re-running it on every single visit to Home - which is
          what conditionally mounting it used to do - meant the "Loading globe..." flash came back every time,
          even at 2K. It's hidden with `active` (via CSS display, inside the component) instead of unmounted, so
          that work happens once per session and switching tabs back to Home is instant. */}
      <HomePage
        active={activeTab === "Home"}
        purchasedCities={progressionManager.purchasedCities}
        unlockedCities={progressionManager.unlockedCities}
        purchasedCitiesCount={purchasedCitiesCount}
        disabled={hyperLinkOpen || popupOpen || achievementsOpen}
        economyManager={economyManager}
        balance={balance}
        constructionManager={constructionManager}
        terminalName={terminalName}
        onConnectCity={triggerSave}
        onSave={triggerSave}
        onUpgradeCityLine={upgradeCityLine}
        onGlobeReady={() => setGlobeBuilt(true)}
        onOpenCities={() => setActiveTab('Cities')}
        globalEvents={featureOn('globalEvents') ? currentGlobalEvents(globalEventsNow()).map(forPlayer) : null}
        focusRequest={globeFocus}
      />
      </div>
      {isLoading && (
        <LoadingScreen
          globeReady={globeBuilt}
          prepare={pressConferenceDue() ? preparePressConference : null}
          welcome={{
            terminalName,
            managerName: emailEngine.getPlayerName(),
            city: progressionManager.purchasedCities[0]?.name,
            country: progressionManager.purchasedCities[0]?.country,
            rank: rankManager.rank,
          }}
          onComplete={() => {
            hasEnteredRef.current = true;
            // Restart the "quiet period" before random events can fire from the moment the player actually
            // enters, instead of from whenever this component happened to mount while they were still on
            // the Loading screen (same reasoning as the Construction screen's onEnter, further up).
            gameStartTime.current = Date.now();
            setIsLoading(false);
            setEnterFade(true);
          }}
        />
      )}
      {/* The black that stepping into the game fades up from (see enterFade above). Above everything, popups included,
          and it only takes clicks while fully black. */}
      {enterFade && <div className="enter-fade enter-fade-out" aria-hidden="true"
        onAnimationEnd={(e) => { if (e.target === e.currentTarget) setEnterFade(false); }} />}
      <div className="behind-popups" style={BEHIND_POPUPS_STYLE} inert={popupCoversApp}>
      {activeTab === "Cities" && (
        <CitiesPage
          topOffset={topOffset}
          purchasedCities={progressionManager.purchasedCities}
          terminalName={terminalName}
          constructionManager={constructionManager}
          unlockedCities={progressionManager.unlockedCities}
          balance={balance}
          economyManager={economyManager}
          reputation={reputation}
          homeCity={progressionManager.purchasedCities[0]}
          preSelectedCity={preSelectedCity}
          onPreSelectedCityHandled={() => setPreSelectedCity(null)}
          onSave={triggerSave}
          onDisconnect={(city) => {
            // Rounded down, the same as the figure on the Confirm button (it used to charge or refund the unrounded half)
            const disconnectCost = Math.floor(constructionManager.calculateTierConnectionCost(city) / 2);
            // A city an older Government Grants connected for free has nothing to refund
            const grantedNames = readGrantedCities();
            const wasGranted = grantedNames.includes(city.name);
            if (wasGranted) writeGrantedCities(grantedNames.filter(n => n !== city.name));
            if (PrestigeManager.owns('amicableBreakups')) {
              // Amicable Breakups: no cost, and half the connection cost comes back (a refund, not earnings)
              if (!wasGranted) progressionManager.balance += disconnectCost;
            } else {
              progressionManager.spendCash(disconnectCost);
              progressionManager.addReputation(-20);
            }
            progressionManager.disconnectCity(city);
            // Back on the cities to connect, but not as a NEW one: it's been connected before (a city connected without
            // ever being looked at on the Cities page, a Government Grants one say, came back with a NEW tag)
            markUnlockSeen(cityKey(city.name));
            dropCityFromTimetable(city.name);
            // Passengers react on Hyper-Link (the disconnected_city posts)
            hyperLinkTriggerRef.current = { type: 'disconnected_city', data: { city: city.name } };
            if (achievements.unlock('noConnectionForYou')) announceAchievements(['noConnectionForYou']);
            if (city.country === 'France') unlockAchievement('theFrenchDisconnection');
            // Its loops still to come are taken off the timetable: today's departures, and today's and tomorrow's
            // arrivals (otherwise the ticker still announced them, and reconnecting today brought the old ones back)
            const nowMs = Date.now();
            [departuresKey(nowMs), arrivalsKey(nowMs), arrivalsKey(shiftDays(nowMs, 1))].forEach(key => {
              if (localStorage.getItem(key) === null) return;
              writeSchedule(key, readSchedule(key).filter(e => e.name !== city.name));
            });
            // Its waiting farewell/greeting popups go too, the way an arrival from a city no longer connected is skipped,
            // and so does an unanswered delay for one of its loops (otherwise you could still pay compensation for it)
            setDepartureQueue(queue => {
              if (!queue.some(d => d.name === city.name)) return queue;
              const next = queue.filter(d => d.name !== city.name);
              saveDepartureQueue(next);
              return next;
            });
            if (activeDelay?.name === city.name) { localStorage.removeItem('hyperloop_pending_delay'); setActiveDelay(null); }
            triggerSave();
          }}
          onUpgradeCityLine={upgradeCityLine}
        />
      )}
      {activeTab === "Development" && (
        <DevelopmentPage
          topOffset={topOffset}
          openRetirementOnMount={openRetirementOnDev}
          onRetirementOpened={() => setOpenRetirementOnDev(false)}
          purchasedDevelopments={progressionManager.purchasedDevelopments}
          unlockedDevelopments={progressionManager.unlockedDevelopments}
          unlockedUpgrades={progressionManager.unlockedUpgrades}
          developmentsUnderConstruction={progressionManager.developmentsUnderConstruction}
          constructionManager={constructionManager}
          balance={balance}
          reputation={reputation}
          purchasedCities={progressionManager.purchasedCities}
          purchasedUpgrades={progressionManager.purchasedUpgrades}
          economyManager={economyManager}
          onSave={triggerSave}
          onRename={(development) => {
            unlockAchievement('underNewManagement')
            // Every rename to a new name counts for the emails that ask for one (putting the original name back doesn't)
            if (progressionManager.hasCustomDevelopmentName(development)) achievements.addCounter('devRenames')
            // development is the original category (e.g. "Pharmacy"); developmentName is the player's new name
            const renamedData = { development: development.name, developmentName: progressionManager.hasCustomDevelopmentName(development) ? progressionManager.getDevelopmentName(development) : undefined }
            hyperLinkTriggerRef.current = { type: 'development_renamed', data: renamedData }
            // The Italian Restaurant, a secret development: a Pizzeria renamed Tony's
            if (development.name === 'Pizzeria' && isTonys(progressionManager.getDevelopmentName(development))) discoverSecretRef.current?.('Italian Restaurant')
          }}
          onRemove={(development) => {
            // Back in Ready to develop, but not as a NEW one: it's been built before
            markUnlockSeen(devKey(development.name));
            unlockAchievement('hereTodayGoneTomorrow')
            // Since the Ducks Left: checked at the moment of removal, not as a state check, since once the
            // Petting Zoo is gone there's no way to tell "removed" from "never built" from the saved state alone.
            if (development.name === 'Petting Zoo' && progressionManager.purchasedCities[0]?.name === 'New York' && isOwned(cosmetics, 'generalTheme', 'duck')) {
              unlockAchievement('sinceTheDucksLeft')
            }
            // Remembered for the emails: building it again later isn't a new development
            try { const removed = readStoredList('hyperloop_removed_developments'); if (!removed.includes(development.name)) localStorage.setItem('hyperloop_removed_developments', JSON.stringify([...removed, development.name])) } catch { /* storage full */ }
            // development is the category (e.g. "Pharmacy"); a removed development's custom name may already be gone, so it isn't used
            const removedData = { development: development.name }
            hyperLinkTriggerRef.current = { type: 'development_removed', data: removedData }
          }}
          onUpgrade={(development, discountMultiplier = 1.0) => {
            const success = progressionManager.upgradeDevelopment(development, discountMultiplier);
            if (success) {
              achievements.addCounter('devUpgrades');
              triggerSave();
              // A "got upgraded!" HyperLink post only ever fires once per development per run - without this,
              // buying several levels in quick succession each pushed their own trigger, so a dev upgraded 10
              // times in a row could flood the feed with several near-identical posts about the very same place.
              const firedDevUpgrades = readStoredList('hyperloop_hyperlink_fired_dev_upgrades')
              if (!firedDevUpgrades.includes(development.name)) {
                firedDevUpgrades.push(development.name)
                localStorage.setItem('hyperloop_hyperlink_fired_dev_upgrades', JSON.stringify(firedDevUpgrades))
                // developmentName is sent only for a development the player renamed; otherwise the engine falls back to "the <category>"
                const upgradedDevData = { development: development.name, developmentName: progressionManager.hasCustomDevelopmentName(development) ? progressionManager.getDevelopmentName(development) : undefined };
                hyperLinkTriggerRef.current = { type: 'developmentUpgraded', data: upgradedDevData }
              }
            }
            return success;
          }}
        />
      )}
      {activeTab === "Progress" && (
        <ProgressPage
          topOffset={topOffset}
          terminalName={terminalName}
          onRefreshCounts={() => { if (!blockedRef.current) countLoops() }}
          onClaimedSummaryOpen={setProgressClaimOpen}
          purchasedCities={progressionManager.purchasedCities}
          unlockedCities={progressionManager.unlockedCities}
          economyManager={economyManager}
          purchasedDevelopments={progressionManager.purchasedDevelopments}
          purchasedUpgrades={progressionManager.purchasedUpgrades}
          unlockedDevelopments={progressionManager.unlockedDevelopments}
          unlockedUpgrades={progressionManager.unlockedUpgrades}
          farewellsGiven={farewellsGiven}
          achievementManager={achievements}
          createdAt={createdAt}
          lifetimeCreatedAt={lifetimeCreatedAt}
          onCollectReward={(reward) => {
            if (reward.type === 'cash') {
              // Balance only: not earned, so it can't jump ranks or inflate the Prestige cash points
              progressionManager.addBonusCash(reward.amount);
              setBalance(progressionManager.balance);
            } else {
              progressionManager.addReputation(reward.amount);
              setReputation(shownReputation());
            }
            triggerSave();
          }}
        />
      )}
      </div>
      {firstLoopVisible && (
        <FirstLoopModal
          purchasedCities={progressionManager.purchasedCities}
          reputation={reputation}
          progressionManager={progressionManager}
          onSave={triggerSave}
          onSchedule={() => { markFirstLoopSeen(); setShowFirstLoop(false); setBoardOpensSchedule(true); openBoardFromPrompt(); }}
          onViewBoard={() => { markFirstLoopSeen(); setShowFirstLoop(false); openBoardFromPrompt(); }}
          onAutomated={() => { firstLoopAutomatedRef.current = true; markFirstLoopSeen(); unlockAchievement('beepBoop'); }}
          onClose={() => { markFirstLoopSeen(); setShowFirstLoop(false); triggerSave(); }}
        />
      )}
      {showDepartureBoard && (
        // "overlay" in its class makes the game behind inert while it's open (popupIsCoveringApp), as for the other
        // popups: Tab stays on the board instead of wandering onto the buttons behind it
        <div className="board-overlay" style={{
          position: 'fixed', inset: 0, zIndex: 250,
          background: 'rgba(0,0,0,0.82)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px',
        }}
          onClick={() => {
            setShowDepartureBoard(false);
          }}
        >
          <div style={{
            background: '#0a0a0a',
            border: '2px solid var(--board-accent, #f5a623)',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '98vw',
            maxHeight: 'calc(100vh - 100px)', // at least as tall as the board's own minimum height, so it only scrolls when the list is longer (bug #122)
            overflowY: 'auto',
            boxShadow: '0 0 60px color-mix(in srgb, var(--board-accent, #f5a623) 15%, transparent), 0 24px 80px rgba(0,0,0,0.9)',
            animation: 'boardModalIn 0.25s ease-out',
          }}
            onClick={e => e.stopPropagation()}
          >
            <DepartureBoard
              purchasedCities={progressionManager.purchasedCities}
              homeCity={progressionManager.purchasedCities[0]}
              terminalName={terminalName}
              purchasedUpgrades={progressionManager.purchasedUpgrades}
              openScheduleOnMount={boardOpensSchedule}
              reputation={reputation}
              progressionManager={progressionManager}
              // The Schedule's income estimate with the player's boosts on it, the way the city cards show it
              incomeMultiplier={(city) => { const base = economyManager.getCityBaseIncome(city); return base > 0 ? economyManager.withFoundersHall(economyManager.calculateCityIncome(city)) / base : 1 }}
              onSave={triggerSave}
              onAutomated={() => unlockAchievement('beepBoop')}
              preSelectedCity={preSelectedCity}
              onPreSelectedCityHandled={() => setPreSelectedCity(null)}
              onClose={() => {
                setShowDepartureBoard(false);
              }}
            />
          </div>
        </div>
      )}
      <div className="behind-popups" style={BEHIND_POPUPS_STYLE} inert={popupCoversApp}>
      {activeTab === "Prestige" && (
        <PrestigePage
          rank={rankSet}
          hasEarlyRetirement={progressionManager.hasEarlyRetirement()}
          runStats={{
            rank: rankSet,
            cash: totalCashEarned,
            cities: purchasedCitiesCount,
            developments: progressionManager.purchasedDevelopments.length,
            // The upgrades bought this run, which reset too (the Retire screen lists them with the developments)
            upgrades: progressionManager.purchasedUpgrades.length,
            farewells: farewellsGiven,
            greets: progressionManager.greetingsGiven ?? 0,
            reputation,
            milestones: claimedMilestones.current.size,
            home: progressionManager.purchasedCities[0]?.name,
            underConstruction: progressionManager.citiesUnderConstruction.length + progressionManager.developmentsUnderConstruction.length,
            startedAt: createdAt,
          }}
          onPrestige={handlePrestige}
          onGoToEarlyRetirement={() => { setOpenRetirementOnDev(true); setActiveTab('Development') }}
        />
      )}
      {activeTab === "Settings" && (
        <SettingsPage
          prestigeOnBar={prestigeOnBar}
          topOffset={topOffset}
          terminalName={terminalName}
          connectedCities={progressionManager.purchasedCities}
          onTerminalNameChange={setTerminalName}
          lastSaved={lastSaved}
                    onDeleteSave={() => {
            leavingRef.current = true;
            stopTick();
            deleteSave();
            clearGameState();
            clearSettings();   // every Settings-page toggle and view preference back to its default (a retire keeps them)
            resetSoundSettings();
            localStorage.removeItem('hyperloop_heartbeat_at');
            localStorage.removeItem('hyperloop_hidden_at');
            window.location.reload();
          }}
          onExportSave={() => { triggerSave(); exportSave(buildSave(progressionManager, rankManager, terminalNameRef.current, farewellsRef.current)); }}
          onImportSave={async (file) => {
            stopTick();
            try { await importSave(file); } catch (err) { startTick(); throw err; }
            leavingRef.current = true;
            window.location.reload();
          }}
          onManualSave={triggerSave}
          // Saved straight away, like every other reward: the Credits screen marks its bonus as claimed in storage the moment it's
          // clicked, so a close before the next autosave used to lose the Reputation while keeping the claim
          onReputationBonus={(amount) => { progressionManager.addReputation(amount); setReputation(shownReputation()); triggerSave(); }}
          onSurprise={() => unlockAchievement('surprise')}
        />
      )}
      </div>
      {/* Held back while the first-game welcome is up, so an achievement earned in the first seconds (Night Owl, say) waits
          until it's been read */}
      {!quizOn && !coverUp && !videoBannerUp && !bonusBannerUp && !showOnboarding && <AchievementToast queue={achievementQueue} onShift={() => setAchievementQueue(q => q.slice(1))} onView={(id) => {
        setAchievementQueue(q => q.slice(1));
        setAchievementsFocus(id);
        setAchievementsOpen(true);
      }} />}
      <div className="behind-popups" style={BEHIND_POPUPS_STYLE} inert={popupCoversApp}>
      <TickerBar terminalName={terminalName} purchasedCities={progressionManager.purchasedCities} />
      <BottomNav activeTab={activeTab} showPrestige={featureOn('prestige')} newCities={newCityCount} newDevelopments={newDevelopmentCount} progressRewards={progressRewardCount} onSelect={(tab) => {
        setShowDepartureBoard(false);
        setActiveTab(tab);
      }} />
      </div>

      {saveFailed && (
        <div role="alert" style={{
          position: 'fixed', bottom: '108px', left: '50%', transform: 'translateX(-50%)',
          background: '#7a1010', color: '#fff', maxWidth: '560px', textAlign: 'center',
          fontFamily: "'Inter', sans-serif", fontSize: '0.8rem', lineHeight: 1.4,
          padding: '6px 14px', borderRadius: '6px', zIndex: 200, pointerEvents: 'none',
        }}>
          <img src={warningIcon} alt="" style={{ width: '14px', height: '14px', verticalAlign: 'middle', marginRight: '4px', border: 'none' }} />
          Your progress isn't being saved: this browser's storage is full or blocked. Export your save from Settings to keep it.
        </div>
      )}
      {showSaved && !saveFailed && (
        <div style={{
          position: 'fixed', bottom: '108px', left: '50%', transform: 'translateX(-50%)',
          background: '#222', color: 'var(--ui-accent-on-dark, var(--ui-accent, #f5a623))',
          fontFamily: "'Inter', sans-serif", fontSize: '0.75rem',
          padding: '4px 12px', borderRadius: '6px',
          // Under every popup, the lowest being the Retire dialog at 90: above them it sat on the Guide's and other popups'
          // Close buttons
          zIndex: 85, pointerEvents: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
        }}>
          <img src={savedIcon} alt="" style={{ width: '13px', height: '13px', border: 'none' }} />
          Saved
        </div>
      )}

      {showFeatureUnlock && (
        <FeatureUnlockModal
          key={featureUnlockQueue[0].map(f => f.id).join()}
          features={featureUnlockQueue[0]}
          showMe={featureUnlockQueue[0].length === 1 ? FEATURE_SHOW_ME[featureUnlockQueue[0][0].id] : undefined}
          onClose={() => {
            const shown = featureUnlockQueue[0];
            setFeatureUnlockQueue(q => q.slice(1));
            // The first Daily Bonus comes straight away, rather than waiting for tomorrow (a new game marks its first day
            // as welcomed, see the onboarding's onDismiss, which would otherwise hold it back until midnight)
            if (shown.some(f => f.id === 'dailyBonus')) {
              if (localStorage.getItem('hyperloop_last_login') === new Date().toDateString()) localStorage.removeItem('hyperloop_last_login');
              setTimeout(() => checkDailyLogin(), 0);
            }
          }}
        />
      )}

      {showFirstUnlock && (
        <FirstUnlockModal
          onLater={finishFirstUnlock}
          onGo={() => {
            finishFirstUnlock();
            setShowDepartureBoard(false);
            setActiveTab('Cities');
          }}
        />
      )}

      {dailyLoginData && (
        <DailyLoginModal
          cashBonus={dailyLoginData.cashBonus}
          repBonus={dailyLoginData.repBonus}
          repSources={progressionManager.purchasedUpgrades.filter(u => u.effectType === 'dailyLoginRep').map(u => u.name)}
          pressStats={{ attended: achievements.counter('pressConferences'), perfect: achievements.counter('perfectPressConferences') }}
          // Better Interest Rates: cashBonus here already has its multiplier baked in (see where it's rolled, rawCashBonus
          // above) - flagged the same way the player's own "double bonus" choice is, so it isn't the only
          // multiplier on this number with nothing explaining it. A bonus saved before the multiplier was stored with it
          // was rolled at x10; before the flag existed, it falls back to whether the upgrade is owned.
          interestFactor={Number.isFinite(dailyLoginData.interestFactor) ? dailyLoginData.interestFactor
            : (dailyLoginData.interestBoosted ?? PrestigeManager.owns('betterInterestRates')) ? 10 : 1}
          basis={dailyLoginData.basis ?? null}
          day={typeof dailyLoginData.day === 'string' ? dailyLoginData.day : null}
          reputation={reputation + pressHeld}
          onSpendRep={(amount) => { dailyDoubleRep.current = amount; }}
          onEarnRep={(amount) => {
            // Saved now, so a reload can't lose it, but kept off the counter until Collect (see onCollect)
            progressionManager.addReputation(amount);
            heldRepRef.current += amount;
            pressHeldRef.current += amount;
            setPressHeld(pressHeldRef.current);
            triggerSave();
          }}
          live={!coverUp}
          onQuizChange={(on) => {
            if (on === quizOnRef.current) return;
            quizOnRef.current = on;
            setQuizOn(on);
            if (on) return;
            // Over: what was held back arrives now, one after another (the achievement toasts show from their queue)
            const held = heldDuringQuiz.current;
            heldDuringQuiz.current = { achievementBubble: false, hyperlink: false, email: false };
            if (held.achievementBubble) {
              setAchievementBubble(n => n + 1);
              clearTimeout(achievementBubbleTimer.current);
              achievementBubbleTimer.current = setTimeout(() => setAchievementBubble(0), 3000);
            }
            if (held.hyperlink && !hyperLinkMutedRef.current) setTimeout(() => {
              playPhoneNotificationSound();
              setHyperLinkBubble(true);
              setTimeout(() => setHyperLinkBubble(false), 3000);
            }, 800);
            if (held.email) setTimeout(announceEmail, 1600);
          }}
          onFinishMeeting={(earned, mapAnswer) => {
            // Pressure Cooker, Press Champion, Top of the Class and Old Reliable unlock from these at the next achievement check
            achievements.addCounter('pressConferences');
            if (earned >= PRESS_MAX_REP) achievements.addCounter('perfectPressConferences');
            achievements.recordDayInARow('pressConferenceDays');
            // The map question (mapAnswer: its answer, with km from the target, or none for no pin) and the clock
            const pressIds = [
              mapAnswer && !mapAnswer.skipped && mapAnswer.rep >= PRESS_MAP_BEST && 'bullseye',
              mapAnswer && !mapAnswer.skipped && mapAnswer.km != null && mapAnswer.km > 5000 && 'wrongContinent',
              earned <= 0 && 'noComment',
              new Date().getHours() < 7 && 'earlyBird',
            ].filter(id => id && achievements.unlock(id));
            if (pressIds.length) announceAchievements(pressIds);
            // About five minutes later, someone posts about it on Hyper-Link: about a perfect or a poor showing more often
            // than not, otherwise about press conferences in general
            const verdict = earned >= PRESS_MAX_REP ? 'pressConferencePerfect' : earned <= PRESS_POOR_REP ? 'pressConferencePoor' : null;
            hyperLinkTriggerRef.current = {
              type: verdict && Math.random() < 0.7 ? verdict : 'pressConference',
              readyAt: Date.now() + PRESS_POST_DELAY_MS + Math.floor(Math.random() * 60000),
            };
          }}
          onCollect={(finalBonus) => {
            checkEmailDeadlines();
            clearMeeting(); // the next Daily Bonus gets a new press conference
            progressionManager.addReputation(-dailyDoubleRep.current);
            dailyDoubleRep.current = 0;
            setReputation(shownReputation()); // so the next popup does not offer a double the player can no longer afford (bug #122)
            localStorage.removeItem('hyperloop_pending_daily');
            achievements.addCounter('dailyBonus');
            // Straight into the balance: the daily bonus doesn't count towards XP or the cash-earned totals
            progressionManager.addBonusCash(finalBonus);
            // The Daily Bonus's own Reputation and what the press conference won arrive together once the popup has
            // gone: onto the counter, with the Reputation sound
            const repBonus = dailyLoginData.repBonus > 0 ? dailyLoginData.repBonus : 0;
            if (repBonus > 0) { progressionManager.addReputation(repBonus); heldRepRef.current += repBonus; }
            const arriving = pressHeldRef.current + repBonus;
            pressHeldRef.current = 0;
            setPressHeld(0);
            if (arriving > 0) setTimeout(() => {
              heldRepRef.current = Math.max(0, heldRepRef.current - arriving);
              setReputation(shownReputation());
              playReputationWorkBonusSound();
            }, DAILY_REP_ARRIVAL_MS);
            setDailyLoginData(null);
            lastModalClearedAt.current = Date.now() + 180000;
            triggerSave();
            // A bonus still owed from an earlier day (it waits until it's collected, bug #84) leaves today's to come: it's
            // offered now, once this one has gone, not only after a reload (or never, if the game stayed open past midnight)
            setTimeout(() => checkDailyLogin(), 800);
          }}
        />
      )}

      {!otherPopupOpen && showEventModal && activeEvent && (
        <EventModal
          key={`${activeEvent.id}-${activeEvent.expiresAt}-${activeEvent.instantCashAmount}`}
          event={activeEvent}
          terminalName={terminalName}
          onContinue={() => {
            setShowEventModal(false);
            if (activeEvent?.durationSeconds === 0) setActiveEvent(null);
          }}
        />
      )}

      {/* The reveals wait while a delay or a farewell/greeting is up, as the rank-up and milestone popups do: they used to open
          together, one stacked on the other */}
      {!dailyLoginData && !showOfflineModal && !activeDelay && !activeDeparture && revealedUpgradeQueue.length > 0 && devRevealQueue.length === 0 && !claimedCity && !cityClaimPending && !claimAllCities && !claimAllDevs && (
        <UpgradeRevealModal
          key={revealedUpgradeQueue[0].name}
          upgrade={revealedUpgradeQueue[0]}
          owned={progressionManager.purchasedUpgrades.includes(revealedUpgradeQueue[0])}
          waiting={revealedUpgradeQueue.length}
          onContinueAll={() => setRevealedUpgradeQueue([])}
          onContinue={() => setRevealedUpgradeQueue(q => q.slice(1))}
        />
      )}

      {showShop && (
        <ShopModal reputation={reputation} cosmetics={cosmetics} onBuy={handleShopBuy} onEquip={handleShopEquip}
          onBuyBundle={handleBundleBuy} onEquipBundle={handleBundleEquip} onClose={() => setShowShop(false)}
          onPreview={(category, item) => achievements.raiseCounter('shopPreviews', recordShopPreview(category, item.id))} />
      )}
      {showNotEnoughRep && (
        <NotEnoughRepModal emails={featureOn('emails')} posting={featureOn('hyperlinkPosting')} onClose={() => setShowNotEnoughRep(false)} />
      )}

      {showOnboarding && (
        <OnboardingModal
                    onDismiss={() => {
            localStorage.removeItem('hyperloop_onboarding_pending');
            // A new game's first day counts as already welcomed: the daily bonus ("Hello!") starts tomorrow,
            // rather than on the first reload of day one (bug #181)
            localStorage.setItem('hyperloop_last_login', new Date().toDateString());
            setShowOnboarding(false);
          }}
        />
      )}

      {!dailyLoginData && showOfflineModal && offlineData && (
        <OfflineModal
          live={!coverUp}
          offlineSeconds={offlineData.offlineSeconds}
          awaySeconds={offlineData.awaySeconds}
          offlineIncome={offlineData.offlineIncome}
          arrived={offlineData.arrived}
          departed={offlineData.departed}
          passengers={offlineData.passengers}
          bonusFactor={PrestigeManager.owns('eliteAccountants') ? 3 : 2}
          ranksFor={(amount) => {
            // The ranks this much more earned cash would reach (XP is the cash earned, plus any bonus XP)
            const xp = Math.floor(progressionManager.totalCashEarned + amount) + rankManager.bonusXp;
            let r = rankManager.rank;
            while (r < MAX_RANK && xp >= rankManager.getCumulativeXP(r)) r++;
            return r - rankManager.rank;
          }}
          reputation={reputation}
          onSpendRep={(amount) => { offlineDoubleRep.current = amount; }}
          onCollect={(finalIncome) => {
            checkEmailDeadlines();
            progressionManager.addReputation(-offlineDoubleRep.current);
            offlineDoubleRep.current = 0;
            setReputation(shownReputation());
            localStorage.removeItem('hyperloop_pending_offline');
            progressionManager.addCash(finalIncome);
            progressionManager.recordGlobalEventIncome(offlineData.eventGained || 0, offlineData.eventLost || 0);
            setShowOfflineModal(false);
            lastModalClearedAt.current = Date.now() + 180000;
            triggerSave();
          }}
        />
      )}

      {!dailyLoginData && !showOfflineModal && activeDelay && (
        <DelayModal
          delay={activeDelay}
          economyManager={economyManager}
          balance={balance}
          rank={rankSet}
          firstDelay={achievements.counter('delaysCompensated') + achievements.counter('delaysRefused') === 0}
          onCompensate={(cost) => { if (progressionManager.balance < cost) { playNotEnoughFundsSound(); return; } unlockAchievement('sorry'); achievements.addCounter('delaysCompensated'); progressionManager.addCash(-cost); localStorage.removeItem('hyperloop_pending_delay'); setActiveDelay(null); triggerSave(); hyperLinkTriggerRef.current = { type: activeDelay?.kind === 'arrival' ? 'arrivalDelayCompensated' : 'delayCompensated', data: { delayedCity: activeDelay?.name } }; fireOfficialHyperLinkPost({ type: activeDelay?.kind === 'arrival' ? 'officialDelayCompensatedArrival' : 'officialDelayCompensated', data: { delayedCity: activeDelay?.name, loopCode: delayLoopCode(activeDelay) } }); }}
          onDismiss={(repCost) => { unlockAchievement('toughLuck'); achievements.addCounter('delaysRefused'); progressionManager.addReputation(-repCost); setReputation(shownReputation()); localStorage.removeItem('hyperloop_pending_delay'); setActiveDelay(null); triggerSave(); hyperLinkTriggerRef.current = { type: activeDelay?.kind === 'arrival' ? 'arrivalDelayNotCompensated' : 'delayNotCompensated', data: { delayedCity: activeDelay?.name, terminalName } }; fireOfficialHyperLinkPost({ type: activeDelay?.kind === 'arrival' ? 'officialDelayArrival' : 'officialDelay', data: { delayedCity: activeDelay?.name, loopCode: delayLoopCode(activeDelay) } }); }}
        />
      )}

      {!dailyLoginData && !showOfflineModal && !activeDelay && activeDeparture && !claimedCity && !cityClaimPending && !claimAllCities && !claimAllDevs && (
        <FarewellModal
          key={departureId(activeDeparture)}
          departure={activeDeparture}
          economyManager={economyManager}
          onFarewell={(repGain) => giveFarewell(activeDeparture, repGain)}
          onMiss={() => { finishDeparture(activeDeparture); if (activeDeparture.kind !== 'arrival') { const missedPost = { type: 'farewellMissed', data: { city: activeDeparture.name }, readyAt: socialPostDelay() }; hyperLinkTriggerRef.current = missedPost; } }}
        />
      )}

      {/* Video Message: the farewell/greeting is already credited by the time this shows (see the tick effect above), so
          it's a banner at the top that never takes a click, like an achievement's. It takes turns with them, waits out
          the press conference and the loading screen, and shows everything queued at once on one banner. */}
      {!quizOn && !coverUp && ((achievementQueue.length === 0 && !bonusBannerReady) || videoBannerUp) && !bonusBannerUp && videoMessageFlashQueue.length > 0 && (
        <VideoMessageToast
          key={departureId(videoMessageFlashQueue[0])}
          queue={videoMessageFlashQueue}
          onDone={(n) => setVideoMessageFlashQueue(queue => queue.slice(n))}
          onShowing={setVideoBannerUp}
        />
      )}

      {/* Rank-ups and milestones wait while the Shop, the inbox or the Terminal Board is open, instead of popping up over them */}
      {!dailyLoginData && !showOfflineModal && !activeDelay && !activeDeparture && pendingRankUps > 0 && !autoClaimOn && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !claimedCity && !cityClaimPending && !claimAllCities && !claimAllDevs && !cityChoices && !showCityPicker && !showShop && !emailsOpen && !showDepartureBoard && (
        <RankUpModal key={rankSet} rank={rankSet} waiting={pendingRankUps} onClaimAll={claimAllRankUps} onEnableAuto={() => { try { localStorage.setItem(AUTO_CLAIM_RANKUPS_KEY, 'true') } catch { /* storage blocked: this one still claims */ } claimAllRankUps(true) }} choose={progressionManager.getUnlockableCities(allCities).length > 0} onClaim={() => {
         // A second click before the first city's reveal appears would unlock another city and skip the first reveal (bug #122)
         if (claimedCityRef.current) return;
         // The city offer or picker is already open: claiming again would swap in a fresh offer without the re-roll cost
         if (cityChoices || showCityPicker) return;
         // Lobbying Suavity: the player picks the city (once none are left to unlock, there is nothing to pick)
         if (lobbying && progressionManager.getUnlockableCities(allCities).length > 0) { setShowCityPicker(true); return; }
         // Otherwise the rank-up offers a few random cities to choose from (one free re-roll with Advanced Terminal Planning)
         const offer = progressionManager.getCityChoices(allCities, economyManager.getCityChoiceCount());
         if (offer.length === 0) { claimRankUp(null, false); return; }
         setHasFreeReroll(economyManager.hasUpgrade('freeRerollOnRankUp'));
         setCityChoices(offer);
        }} />
      )}

      {showCityPicker && pendingRankUps > 0 && !claimedCity && (
        <CityPickerModal
          // Hidden, not removed, while another popup is on top, so the search and the chosen city survive it (bug #142)
          hidden={!!dailyLoginData || showOfflineModal || !!activeDelay || !!activeDeparture || devRevealQueue.length > 0 || revealedUpgradeQueue.length > 0}
          cities={progressionManager.getUnlockableCities(allCities)}
          waiting={pendingRankUps}
          onClaimAll={() => { setShowCityPicker(false); claimAllRankUps(); }}
          onCancel={() => setShowCityPicker(false)}
          onPick={(city) => { progressionManager.recordCityClaim(city.name); setShowCityPicker(false); claimRankUp(city, true); }}
        />
      )}

      {cityChoices && pendingRankUps > 0 && !claimedCity && (() => {
        const canReroll = progressionManager.getUnlockableCities(allCities).length > cityChoices.length;
        const rerollCost = hasFreeReroll ? 0 : economyManager.getRerollRepCost(15);
        return (
          <CityChoiceModal
            // Hidden, not removed, while another popup is on top, so the offer survives it
            hidden={!!dailyLoginData || showOfflineModal || !!activeDelay || !!activeDeparture || devRevealQueue.length > 0 || revealedUpgradeQueue.length > 0 || !!showJournal}
            cities={cityChoices}
            onOpenJournal={featureOn('journal') ? () => setShowJournal({ offered: cityChoices }) : undefined}
            waiting={pendingRankUps}
            reputation={reputation}
            rerollCost={rerollCost}
            rerollDiscount={hasFreeReroll ? 0 : economyManager.getUpgradeSum('rerollRepDiscount')}
            onReroll={canReroll ? () => {
              if (progressionManager.reputation < rerollCost) { refuseForReputation(); return; }
              progressionManager.addReputation(-rerollCost);
              setReputation(shownReputation());
              setHasFreeReroll(false);
              // The Board Game Café, a secret development: found by re-rolling one rank-up's offer enough times
              rerollsThisOfferRef.current += 1;
              if (rerollsThisOfferRef.current >= BOARD_GAME_CAFE_REROLLS) discoverSecretRef.current?.('Board Game Café');
              // The whole offer is being replaced without any of it being chosen - each of these cities is
              // skipped (Most Skipped City on the Progress page), same as the cities passed over in pickCityFromOffer.
              cityChoices.forEach(c => progressionManager.recordCitySkip(c.name));
              setCityChoices(progressionManager.getCityChoices(allCities, economyManager.getCityChoiceCount(), cityChoices));
              triggerSave();
            } : undefined}
            onClaimAll={() => { setCityChoices(null); claimAllRankUps(); }}
            onPick={pickCityFromOffer}
          />
        );
      })()}

      {!dailyLoginData && devRevealQueue.length > 0 && !showOfflineModal && !activeDelay && !activeDeparture && !claimedCity && !claimAllCities && !claimAllDevs && (
        <DevelopmentRevealModal
          key={devRevealQueue[0].name}
          development={devRevealQueue[0]}
          waiting={devRevealQueue.length}
          onClaimAll={() => {
            const all = devRevealQueue
            const shown = readStoredList('hyperloop_shown_reveals')
            all.forEach(d => { if (!shown.includes(d.name)) shown.push(d.name) })
            localStorage.setItem('hyperloop_shown_reveals', JSON.stringify(shown))
            setDevRevealQueue([])
            setClaimAllDevs([...all].sort((a, b) => (a.category || '').localeCompare(b.category || '') || a.name.localeCompare(b.name)))
          }}
          onContinue={() => {
            const shown = readStoredList('hyperloop_shown_reveals')
            shown.push(devRevealQueue[0].name)
            localStorage.setItem('hyperloop_shown_reveals', JSON.stringify(shown))
            setDevRevealQueue(q => q.slice(1))
          }}
        />
      )}

      {!dailyLoginData && !showOfflineModal && claimedCity && (
        <CityRevealModal
          key={claimedCity.name}
          city={claimedCity}
          reputation={reputation}
          onClose={() => {
            if (progressionManager.purchasedCities.length > 1) {
              const shown = readStoredList('hyperloop_shown_reveals')
              const allUnlocked = [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades]
              const homeCityRewardNames = new Set((progressionManager.purchasedCities[0]?.rewards || []).map(r => r.name));
              const unshown = allUnlocked.filter(d => !shown.includes(d.name) && !homeCityRewardNames.has(d.name))
              setDevRevealQueue(prev => {
                const prevNames = new Set(prev.map(p => p.name))
                const newItems = unshown.filter(d => !prevNames.has(d.name))
                                newItems.forEach(d => {
                  queuedRevealNames.current.add(d.name)
                })
                return newItems.length > 0 ? [...prev, ...newItems] : prev
              })
            }
            claimedCityRef.current = null;
            setCityClaimPending(false);
            setClaimedCity(null)
            if (paBonusPending.current) { queuePassengerBonus(paBonusPending.current); paBonusPending.current = null }
            if (firstCityToCities) { setFirstCityToCities(false); setShowDepartureBoard(false); setActiveTab('Cities') }
          }}
        />
      )}

      {claimAllDevs && !dailyLoginData && !showOfflineModal && (
        <ClaimedDevelopmentsModal developments={claimAllDevs} onClose={() => setClaimAllDevs(null)} />
      )}

      {/* An upgrade's Reputation bonus (Passenger Appreciation Initiatives, Expanded Family Rooms): a banner at the top that
          never takes a click, rather than a "Cool!" popup after every rank-up. It takes turns with the achievement and Video
          Message banners, going before Video Message's (whose queue can be busy in a big network). The Reputation lands
          as it appears - once, even if the banner is cut off by the press conference and shown again after it. */}
      {allPopups && bonusBannerReady && (achievementQueue.length === 0 || bonusBannerUp) && !videoBannerUp && (
        <RepBonusToast
          key={paBonus.id}
          bonus={paBonus}
          onShowing={(up) => {
            setBonusBannerUp(up);
            if (!up || landedBonuses.current.has(paBonus)) return;
            landedBonuses.current.add(paBonus);
            heldRepRef.current = Math.max(0, heldRepRef.current - paBonus.amount);
            setReputation(shownReputation());
            playReputationWorkBonusSound();
          }}
          onDone={() => { setBonusQueue(prev => prev.slice(1)); triggerSave(); }}
        />
      )}

      {claimAllCities && !dailyLoginData && !showOfflineModal && (
        <ClaimedCitiesModal cities={claimAllCities} onClose={() => { setClaimAllCities(null); if (paBonusPending.current) { queuePassengerBonus(paBonusPending.current); paBonusPending.current = null } }} />
      )}

      {!dailyLoginData && !showOfflineModal && !progressClaimOpen && milestoneQueue.length > 0 && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !claimedCity && !claimAllCities && !claimAllDevs && !cityClaimPending && pendingRankUps === 0 && !showShop && !emailsOpen && !showDepartureBoard && (
        <MilestoneModal
          milestone={milestoneQueue[0]}
          onContinue={() => {
            const milestone = milestoneQueue[0];
            claimMilestone(milestone);
            setMilestoneQueue(prev => prev.filter(m => m.rank !== milestone.rank));
            triggerSave();
          }}
        />
      )}

      {/* A development milestone (Reputation for the first, 5th, 10th... of a category) waits for everything else on screen,
          including a rank milestone still waiting, and lands before the secret-city finale */}
      {!dailyLoginData && !showOfflineModal && !progressClaimOpen && !activeDelay && !activeDeparture && devMilestoneQueue.length > 0 && milestoneQueue.length === 0 && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !claimedCity && !claimAllCities && !claimAllDevs && !cityClaimPending && pendingRankUps === 0 && !cityChoices && !showCityPicker && !showShop && !emailsOpen && !showDepartureBoard && (
        <DevelopmentMilestoneModal
          key={devMilestoneQueue[0].category + devMilestoneQueue[0].count}
          milestone={devMilestoneQueue[0]}
          onContinue={() => {
            const milestone = devMilestoneQueue[0];
            heldRepRef.current = Math.max(0, heldRepRef.current - milestone.reputation);
            setReputation(shownReputation());
            playReputationWorkBonusSound();
            setDevMilestoneQueue(prev => prev.slice(1));
            triggerSave();
          }}
        />
      )}

      {/* The finale's payoff, once the Antarctic Peninsula is built: waits for its own reveal and anything else it brought, as the popup below does */}
      {!dailyLoginData && !showOfflineModal && networkComplete && !showSecretCityModal && milestoneQueue.length === 0 && devMilestoneQueue.length === 0 && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !claimedCity && !claimAllCities && !claimAllDevs && !cityClaimPending && (() => {
        const aurora = networkComplete.bundle;
        const owned = readCosmetics();
        const expTech = [...progressionManager.unlockedDevelopments, ...progressionManager.unlockedUpgrades].some(d => d.name === 'Experimental Technology');
        return (
          <NetworkCompleteModal
            reward={networkComplete}
            expTechWaiting={expTech}
            canEquip={!!aurora && isBundleOwned(owned, aurora) && !isBundleEquipped(owned, aurora)}
            onEquip={() => handleBundleEquip(aurora)}
            onClose={() => { setNetworkComplete(null); setReputation(shownReputation()); triggerSave(); }}
          />
        );
      })()}
      {/* Waits for everything the last city brought with it (its reveal, the developments it unlocked, the Passenger Appreciation popup)
          and for any milestone still waiting, so the finale lands last and never on top of another popup */}
      {!dailyLoginData && !showOfflineModal && showSecretCityModal && milestoneQueue.length === 0 && devMilestoneQueue.length === 0 && devRevealQueue.length === 0 && revealedUpgradeQueue.length === 0 && !claimedCity && !claimAllCities && !claimAllDevs && !cityClaimPending && (
        <SecretCityModal onContinue={() => {
          setShowSecretCityModal(false);
          const antarcticCity = allCities.find(c => c.name === 'Antarctic Peninsula');
          if (antarcticCity) {
            // Only unlocked, like every other city a rank-up hands out: the player connects it from the Cities page
            // when they choose to (and can afford it), rather than it being connected and paid for automatically
            progressionManager.unlockCity(antarcticCity);
            triggerSave();
            setClaimedCity(antarcticCity);
          }
        }} />
      )}

      {activeTab === "Home" && !popupOpen && featureOn('hyperlink') && (
        <HyperLinkButton
          unread={hyperLinkUnread}
          showBubble={hyperLinkBubble}
          onClick={openHyperLink}
        />
      )}

      {activeTab === "Home" && !popupOpen && (
        <AchievementsButton
          unseen={unseenAchievements}
          showBubble={achievementBubble > 0}
          bubbleKey={achievementBubble}
          onClick={() => { setAchievementsFocus(null); setAchievementsOpen(true); }}
        />
      )}

      {achievementsOpen && (
        <AchievementsModal
          achievementManager={achievements}
          purchasedUpgrades={progressionManager.purchasedUpgrades}
          getContext={() => achievements.buildContext(progressionManager, rankManager, achievementExtras())}
          focusId={achievementsFocus}
          onSeen={markAchievementSeen}
          onSeenAll={() => { achievements.markAllSeen(); setUnseenAchievements(achievements.unseenCount); }}
          onClose={() => setAchievementsOpen(false)}
        />
      )}

      {showJournal && (
        <JournalModal offered={showJournal.offered || null} homeCity={progressionManager.purchasedCities[0]?.name || null} onClose={() => setShowJournal(null)} />
      )}

      {showGlobalEvents && (
        <GlobalEventsModal
          events={globalEventsNow()}
          connected={new Set(progressionManager.purchasedCities.map(c => c.name))}
          unlocked={new Set(progressionManager.unlockedCities.map(c => c.name))}
          homeCity={progressionManager.purchasedCities[0]?.name}
          adjust={forPlayer}
          insider={PrestigeManager.owns('insiderKnowledge')}
          scheduled={new Set(progressionManager.purchasedCities.filter(c => economyManager.isCityEarning(c)).map(c => c.name))}
          onShow={(city) => { setShowGlobalEvents(false); setActiveTab('Home'); setGlobeFocus({ city, nonce: Date.now() }); }}
          onClose={() => setShowGlobalEvents(false)}
        />
      )}

      {emailsOpen && (
        <EmailsModal
          emails={emails}
          toneChecker={PrestigeManager.owns('toneChecker')}
          noTimeLimit={PrestigeManager.owns('intimidatingAura')}
          muted={emailsMuted}
          onToggleMute={toggleEmailsMute}
          onRespond={respondToEmail}
          agreeBlocked={(e) => emailEngine.agreeBlocked(e, emailAgreeSnap())}
          onRead={readEmail}
          onClose={() => setEmailsOpen(false)}
        />
      )}

      {hyperLinkOpen && (
        <HyperLinkModal
          feed={hyperLinkFeed}
          terminalName={terminalName}
          muted={hyperLinkMuted}
          onToggleMute={toggleHyperLinkMute}
          initialUnread={hyperLinkOpenUnread}
          // With no loop scheduled nothing is posted, and the phone says what to do about it
          needsLoop={hyperLinkOpen && !hasScheduledLoop()}
          // So the like itself shows the Reputation it's about to pay, instead of only the heart animation
          // with the gain landing silently (see onLikeReward below).
          repPerLike={PrestigeManager.owns('cultOfCelebrity') ? 1 : 0}
          // Cult of Celebrity: liking a post gives 1 Reputation (likes are permanent, so it can't be farmed)
          // The Manager's own post (Settings > Hyper-Link): it goes straight into the feed, with no notification, since the
          // player has the phone open and just wrote it
          onPost={!featureOn('hyperlinkPosting') ? undefined : (text) => {
            const post = makeManagerPost(text);
            if (!post.text) return;
            const newFeed = [...readStoredList('hyperloop_hyperlink_feed'), post];
            try { localStorage.setItem('hyperloop_hyperlink_feed', JSON.stringify(newFeed)); } catch { /* storage full: it still shows */ }
            setHyperLinkFeed(newFeed);
            // The Fortune Teller, a secret development: a post made in the witching hour (the player's own clock)
            if (new Date().getHours() === WITCHING_HOUR) discoverSecretRef.current?.('Fortune Teller');
            // How it landed: its Reputation, and the announcement at the top of the screen a moment later (after the post
            // has had a little time "out there")
            const outcome = outcomeOf(post.outcome);
            if (!outcome) return;
            // Cult of Celebrity doubles what a post that lands well wins; a flop still costs the same
            const cult = post.repChange > 0 && PrestigeManager.owns('cultOfCelebrity');
            if (cult) post.repChange *= PRESTIGE_VALUES.cultPostFactor;
            // The Reputation is settled and saved now, with the post: only the announcement waits. (Waiting with it too meant a
            // reload in those 2.5 seconds dropped it, so a flop - plain to see from its like count staying at 0 - could be dodged.)
            if (post.repChange) { progressionManager.addReputation(post.repChange); triggerSave(); }
            achievements.addCounter('posts');
            // For Progress > Lifetime Stats
            if (post.outcome === 'flop') achievements.addCounter('postFlops');
            if (post.outcome === 'viral') achievements.addCounter('postVirals');
            setTimeout(() => {
              // The counter catches up as the announcement (and its sound) arrives
              if (post.repChange) setReputation(shownReputation());
              // "Bombed" / "Your post is getting virtually no attention… how embarrassing! (-5 Reputation)"
              // Nothing for a post that changed nothing ("Meh" used to end "(+0 Reputation)")
              const rep = post.repChange ? ` (${post.repChange > 0 ? '+' : ''}${post.repChange} Reputation${cult ? ', Cult of Celebrity' : ''})` : '';
              if (popupsOn('hyperLink')) setAchievementQueue(prev => [...prev, {
                key: `post-${post.id}`, label: 'Hyper-Link', icon: phoneIcon,
                sound: playHyperLinkPostUpdateSound,
                title: outcome.title, subtitle: `${outcome.subtitle}${rep}`,
              }]);
              // After the announcement, so the achievement's own toast follows it rather than giving the result away
              if (post.outcome === 'viral') unlockAchievement('fiveMinutesOfFame');
              if (post.outcome === 'flop') unlockAchievement('bombed');
            }, 2500);
          }}
          onLikeReward={(postId) => {
            // Liking your own post is allowed, but pays nothing and counts for nothing (it would be free Reputation)
            if (isManagerPostId(postId)) return;
            // A post from the account with the developer's photo: liking it is the Cameo achievement.
            // Orange is the New Jack: the poster's displayName is a random "<first name> <surname>" (see
            // hyperLinkEngine.js) - only the first name counts, so "Jackson"/"Jackie" don't also qualify.
            // Too Much Screamtime: any like on Halloween, by the player's own calendar
            const today = new Date();
            if (today.getMonth() === 9 && today.getDate() === 31) unlockAchievement('tooMuchScreamtime');
            try {
              const liked = readStoredList('hyperloop_hyperlink_feed').find(p => p.id === postId);
              if (liked?.usedPfpId === CAMEO_PFP_ID) unlockAchievement('cameo');
              if (liked?.displayName?.split(' ')[0] === 'Jack') unlockAchievement('orangeIsTheNewJack');
            } catch { /* feed unreadable: no achievement check this time */ }
            // Free Wi-Fi: this like is now in the running for a positive event (a post won't trigger one on
            // its own - liking is what gives it a chance). Likes are permanent, so this can't be farmed either.
            if (economyManager.hasUpgrade('likePositiveEventChance') && Math.random() < economyManager.getUpgradeSum('likePositiveEventChance')) {
              likeEventPendingRef.current = true;
            }
            if (!PrestigeManager.owns('cultOfCelebrity')) return;
            progressionManager.addReputation(1);
            setReputation(shownReputation());
            triggerSave();
          }}
          onClose={() => setHyperLinkOpen(false)}
        />
      )}

      {localStorage.getItem('hyperloop_event_tint') !== 'false' && (activeDelay
        ? <EventTint positive={false} above />
        : activeEvent && <EventTint key={activeEvent.expiresAt} positive={activeEvent.type === 'positive'} />)}

      {showMobileWarning && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.85)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '24px', boxSizing: 'border-box'
        }}>
          <div className="pk-panel" style={{ width: '340px' }} role="dialog" aria-label="Desktop recommended">
            <img src={monitorIcon} alt="" className="notenoughrep-icon" />
            <p className="pk-tag">Small screen</p>
            <h2 className="pk-title">Desktop recommended</h2>
            <p className="pk-sub">
              Hyperloop Empire is designed for desktop browsers. On smaller screens some features may not display correctly.
            </p>
            <div className="pk-actions">
              <button
                className="pk-btn"
                onMouseEnter={() => playHoverSound()}
                onClick={() => { playClickSound2(); setShowMobileWarning(false); }}
              >
                Continue anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
export default App;