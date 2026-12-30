import './PopupKit.css'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'
import rocketIcon from '../assets/misc/rocket.png'
import portfolioIcon from '../assets/misc/portfolio.png'
import progressIcon from '../assets/misc/progress.png'
import cityIcon from '../assets/misc/city.png'
import constructionIcon from '../assets/misc/construction.png'
import increaseIcon from '../assets/misc/increase.png'
import welcomeIcon from '../assets/misc/welcome.png'
import delayIcon from '../assets/misc/delay.png'
import reputationIcon from '../assets/misc/reputation.png'
import sleepIcon from '../assets/misc/sleep.png'
import successIcon from '../assets/misc/success.png'
import graduationIcon from '../assets/misc/graduation.png'
import eventIcon from '../assets/misc/event.png'
import guideIcon from '../assets/misc/guide.png'
import emailIcon from '../assets/misc/email.png'
import giftIcon from '../assets/misc/gift.png'
import phoneIcon from '../assets/misc/phone.png'
import shoppingIcon from '../assets/misc/shopping.png'
import planetIcon from '../assets/misc/planet-earth.png'
import monitorIcon from '../assets/misc/monitor.png'
import { withCashIcon } from '../utils/cashText.js'
import { FEATURES } from '../utils/featureUnlocks.js'
import { QUESTION_REP, QUESTION_SECONDS, READING_QUESTION_SECONDS, MAP_REP_BEST, MAX_REP, mapBands, bandLabel } from '../utils/pressMeeting.js'
import { getDistanceUnit } from '../utils/units.js'
import pressIcon from '../assets/achievement-logos-thumb/pressChampion.webp'
import './GuideModal.css'
import { useScrollFade } from './useScrollFade.js'

// Kept deliberately loose: the core rules and base numbers a player needs to decide things, without naming the
// upgrades that change them (the Upgrades and Prestige pages describe those, and finding them is part of the game).
// Keep it accurate - when a mechanic changes, update it here and in utils/tips.js.
// The rank a feature opens at, read from utils/featureUnlocks.js so the Guide can never name a different one
const unlockRank = id => FEATURES.find(f => f.id === id).rank

const GUIDE_SECTIONS = [
    { icon: rocketIcon, title: 'Getting Started', content: "Name your terminal and pick a home city. Your terminal sits in your home city, so that city never earns income itself. Some upgrades favour cities in the same country, though, so it's worth choosing with that in mind." },
    { icon: portfolioIcon, title: 'Working', content: "Tap Work at the top of the screen to earn cash. Each tap pays more as your income grows, some upgrades raise it further, and events can push it up or down for a while. Every tap also has a small chance of earning you Reputation." },
    { icon: progressIcon, title: 'Ranking Up', content: "You earn XP from the cash your terminal makes: passive income (including while you're away) and Work. One-off payouts, like the Daily Bonus, Progress rewards and event lump sums, go straight to your balance and give no XP. Each time you rank up, you pick a new city from 3 on offer, and you can spend Reputation to re-roll the choices." },
    { icon: cityIcon, title: 'Connecting Cities', content: "Connect unlocked cities from the Cities tab. A city earns income based on its tier and population, but only while it has a departure on the Terminal Board. Departure times matter too: afternoon departures earn the most, and those between 2am and 8am the least. Higher-tier cities earn more, but cost more and take longer to build. Each city also unlocks a development or upgrade of its own. A connected city's line can be upgraded up to 10 times, for cash and a little Reputation, to raise its income. Disconnecting a city costs half its connection price and 20 Reputation, and its line upgrades are lost, though anything it unlocked that you've already built stays." },
    { icon: constructionIcon, title: 'Developments', content: "Build developments from the Development tab. Some earn income of their own, which rises and falls with how busy your terminal is: loops about to depart and loops that have just arrived bring people in. Others are upgrades that boost other parts of your network. Income developments can be upgraded up to 10 times, for cash and a little Reputation." },
    { icon: increaseIcon, title: 'How Boosts Stack', content: "Boosts written with a + (like +20%) add together, so +20% and +30% make +50%. Boosts written with an x (like x2) then multiply that total. Hover over the percentage in brackets next to a city's or development's income to see the full breakdown." },
    { icon: welcomeIcon, title: 'Farewells & Greetings', content: `Keep an eye on the Terminal Board. A farewell window opens 5 minutes before each loop departs: give the passengers a personal farewell to earn Reputation. Arriving loops can be greeted the same way, for the same reward. VIP passengers (from Rank ${unlockRank('vip')}) are worth 5 times as much.` },
    { icon: delayIcon, title: 'Delays', content: `From Rank ${unlockRank('delays')}, loops are occasionally delayed. You can compensate the passengers, which costs cash, or refuse, which costs Reputation. Both cost more as your terminal grows.` },
    { icon: reputationIcon, title: 'Reputation', content: "You earn Reputation from farewells and greetings, Progress rewards, emails, popular posts, good events, the daily press conference and more. You spend it on re-rolls, upgrades, automating your schedule, finishing builds early, the Shop and more. It can never drop below zero. Holding on to it pays too: every 2 Reputation you have adds +1% to city and development income, so spending it is always a trade-off." },
    { icon: sleepIcon, title: 'Offline Earnings', content: "Your terminal keeps earning while you're away, for up to 48 hours by default. When you come back, you can spend Reputation to double what you collect. Offline earnings count towards ranking up." },
    { icon: giftIcon, title: 'Daily Bonus', content: `From Rank ${unlockRank('dailyBonus')}, once a day you get a cash bonus based on your income, and you can spend Reputation to double it. It doesn't count towards ranking up, and a new one is ready every midnight. Checking in on consecutive days builds your daily streak, shown on the Daily Bonus and the Progress page. It's just for show.` },
    // The numbers come from utils/pressMeeting.js, so they can't drift from the quiz's own
    { icon: pressIcon, iconClass: 'guide-section-icon-press', title: 'Daily Press Conference', content: (unit) => `From Rank ${unlockRank('dailyBonus')}, the Daily Bonus also comes with an optional press conference: a quick geography quiz. Answer 4 questions against the clock (${QUESTION_SECONDS} to ${READING_QUESTION_SECONDS} seconds each) for ${QUESTION_REP} Reputation per right answer, then find a city on a globe for up to ${MAP_REP_BEST} more. The closer your pin, the more you get: the full ${MAP_REP_BEST} within ${bandLabel(mapBands(unit)[0][0], unit)}, and nothing beyond ${bandLabel(mapBands(unit).at(-1)[0], unit)}. That's up to ${MAX_REP} Reputation a day. Wrong answers and skips cost nothing, but once you collect the Daily Bonus, that day's press conference is gone.` },
    // Events start at App.jsx's EVENT_MIN_RANK
    { icon: eventIcon, title: 'Events', content: "From Rank 3, random events boost or hurt your income, Work or Reputation for a while, and some pay out a one-off lump sum. They only start once you have a loop scheduled to depart." },
    { icon: phoneIcon, title: 'Hyper-Link', content: `Hyper-Link, the phone icon on the Home screen, opens at Rank ${unlockRank('hyperlink')}. Once you have a loop scheduled, it shows what passengers are saying about your terminal, and you can like their posts. From Rank ${unlockRank('hyperlinkPosting')}, you can post from your own manager account with the + button, once every 10 minutes. The more attention a post gets, the more Reputation it earns, but one that bombs costs you some.` },
    { icon: emailIcon, title: 'Emails', content: `From Rank ${unlockRank('emails')}, up to 3 requests a day arrive in Mail (the envelope at the top), each with a goal and a deadline. Agreeing to one earns a little Reputation and fulfilling it earns much more, while refusing, ignoring or missing one costs you some.` },
    { icon: planetIcon, title: 'Global Events', content: `From Rank ${unlockRank('globalEvents')}, 25 events are always happening in cities around the world, each lasting a day or two: a Superstar Concert triples a city's income, Transit Strikes halve it. An event only changes the income of its own city, so it only matters to you in a city you've connected and scheduled a loop for, and each boost in one of those cities also brings in 10 Reputation (a boost elsewhere is a good reason to connect it). See them all with Global Events at the top; a city's card and popup show its event too, and events count towards your offline earnings.` },
    { icon: guideIcon, title: 'Journal', content: `The Journal opens at Rank ${unlockRank('journal')}, from the top bar. It records every city, country and development you come across, including upgrades and Prestige upgrades. Anything you've been offered or unlocked counts as found and gets a card with its name. Connecting a city or building a development logs it and fills in its page, and a country is logged once you've connected any of its cities. A city's page shows facts such as its population, time zone and distance from your terminal, plus what it unlocks and which upgrades boost it. A development's page shows which city unlocks it. When you rank up, Check the Journal on the city offer lets you look up each choice before you pick. Entries stay logged even after you retire, and logging all of them earns the Journalist achievement.` },
    { icon: successIcon, title: 'Achievements', content: "Achievements unlock as you play and are yours for good, even when you retire. Tap the trophy button on the Home screen to see them. Some upgrades reward you for each one you unlock." },
    { icon: shoppingIcon, title: 'Shop', content: `From Rank ${unlockRank('shop')}, spend Reputation in the Shop on themes, cursors and sounds. Everything you buy is yours to keep, even when you retire.` },
    { icon: graduationIcon, title: 'Prestige', content: `The Prestige tab opens at Rank ${unlockRank('prestige')}. At Rank 50 you can buy Early Retirement for 50 Reputation (in the Development tab, under Upgrades), then retire from the Prestige tab. Retiring resets your run and pays Prestige Points: 1 for every 50 ranks you reached, plus 1 for every £500 million you earned that run. Spend them on permanent Prestige upgrades that apply to every future run. Your Prestige Points, Prestige upgrades, Shop purchases and achievements are all kept.` },
    { icon: monitorIcon, title: 'Keyboard Shortcuts', content: "The number keys open the tabs along the bottom of the screen, in order: 1 for Home, through to 5 for Settings (6 once the Prestige tab has opened). Escape closes most popups, clears a search, and takes you back to Home from any other tab." },
]


function GuideModal({ onClose }) {
    const [bodyFade] = useScrollFade()
    useEscapeToClose(() => { playClickSound2(); onClose() })
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="guide-modal" onClick={e => e.stopPropagation()}>
                <p className="guide-heading"><img src={guideIcon} alt="" className="guide-heading-icon" />GUIDE</p>
                <div className="guide-body" ref={bodyFade}>
                    {GUIDE_SECTIONS.map(section => (
                        <div
                            key={section.title}
                            className="guide-section"
                            onMouseEnter={() => playHoverSound()}
                        >
                            <p className="guide-section-title"><img src={section.icon} alt="" className={`guide-section-icon${section.iconClass ? ` ${section.iconClass}` : ''}`} />{section.title}</p>
                            {/* A section that mentions distances is written in the unit Settings shows them in */}
                            <p className="guide-section-content">{withCashIcon(typeof section.content === 'function' ? section.content(getDistanceUnit()) : section.content)}</p>
                        </div>
                    ))}
                </div>
                <div className="pk-actions">
                    <button
                        className="pk-btn-secondary"
                        onMouseEnter={() => playHoverSound()}
                        onClick={() => { playClickSound2(); onClose() }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    )
}

export default GuideModal