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
import { withCashIcon } from '../utils/cashText.js'
import { FEATURES } from '../utils/featureUnlocks.js'
import { QUESTION_REP, QUESTION_SECONDS, READING_QUESTION_SECONDS, MAP_BANDS, MAP_REP_BEST, MAX_REP } from '../utils/pressMeeting.js'
import pressIcon from '../assets/achievement-logos-thumb/pressChampion.webp'
import './GuideModal.css'

// Kept deliberately loose: the core rules and base numbers a player needs to decide things, without naming the
// upgrades that change them (the Upgrades and Prestige pages describe those, and finding them is part of the game).
// Keep it accurate - when a mechanic changes, update it here and in utils/tips.js.
// The rank a feature opens at, read from utils/featureUnlocks.js so the Guide can never name a different one
const unlockRank = id => FEATURES.find(f => f.id === id).rank

const GUIDE_SECTIONS = [
    { icon: rocketIcon, title: 'Getting Started', content: 'Name your terminal and choose your home city. Some upgrades favour your home country, so choose with that in mind.' },
    { icon: portfolioIcon, title: 'Working', content: 'Tap the Work button at the top of the screen to earn cash. Each tap earns more as your network grows, certain upgrades raise it further, and events can push it up or down for a while. There is also a small chance of earning Reputation.' },
    { icon: progressIcon, title: 'Ranking Up', content: 'You gain XP from the cash your terminal earns: passive income (including while you are away) and Work. One-off payouts - the daily bonus, Progress page rewards and event lump sums - go straight to your balance and give no XP. Every rank up offers 3 new cities to choose from, and you can spend Reputation to re-roll them.' },
    { icon: cityIcon, title: 'Connecting Cities', content: 'Connect unlocked cities from the Cities tab. A city earns income based on its tier and population, but only while it has a departure scheduled on the Terminal Board. Departure times matter: afternoons earn the most, late nights and early mornings the least. Higher-tier cities earn more but cost more and take longer to build. Each city also unlocks a development or upgrade of its own.' },
    { icon: constructionIcon, title: 'Developments', content: 'Build developments from the Development tab. Some earn income of their own, scaled by how busy your terminal is - departures about to leave and loops that have just arrived bring people in. Others are upgrades that boost other parts of your network. Income developments can be upgraded up to 10 times.' },
    { icon: increaseIcon, title: 'How Boosts Stack', content: 'Boosts shown as + (like +20%) add together: +20% and +30% make +50%. Boosts shown as x (like x2) multiply that total. Hover over the orange percentage next to a city\'s or development\'s income to see the full breakdown.' },
    { icon: welcomeIcon, title: 'Farewells & Greetings', content: `Keep an eye on the Terminal Board. A few minutes before a loop departs, a farewell window opens - give a personal farewell to earn Reputation. Greet arriving loops for the same reward. VIP passengers (from Rank ${unlockRank('vip')}) are worth much more.` },
    { icon: delayIcon, title: 'Delays', content: `From Rank ${unlockRank('delays')}, now and then a loop is delayed. You can compensate the passengers (costs cash) or refuse (costs Reputation).` },
    { icon: reputationIcon, title: 'Reputation', content: 'You earn Reputation from farewells and greetings, Progress rewards, email requests, well-received posts, positive events and more. You spend it on re-rolls, upgrades, automating your schedule, finishing builds early, the Shop and more. It never drops below zero. Holding it pays too: every 2 Reputation adds +1% to city and development income, so spending it is a trade-off.' },
    { icon: sleepIcon, title: 'Offline Earnings', content: 'Your terminal keeps earning while you are away, up to 48 hours by default. When you come back you can spend Reputation to double what you collect. Offline earnings count towards ranking up.' },
    { icon: giftIcon, title: 'Daily Bonus', content: `From Rank ${unlockRank('dailyBonus')}, once a day you get a cash bonus based on your income, and you can spend Reputation to double it. It does not count towards ranking up. A new one is ready each midnight. Checking in on days in a row builds your daily streak, shown on the Daily Bonus and the Progress page (it's just for show).` },
    // The numbers come from utils/pressMeeting.js, so they can't drift from the quiz's own
    { icon: pressIcon, iconClass: 'guide-section-icon-press', title: 'Daily Press Conference', content: `The Daily Bonus comes with an optional press conference: a quick geography quiz. Answer 4 questions against the clock (${QUESTION_SECONDS} to ${READING_QUESTION_SECONDS} seconds each) for ${QUESTION_REP} Reputation per right answer, then find a city on a globe for up to ${MAP_REP_BEST} more, the closer your pin the better (within ${MAP_BANDS[0][0]} km for the full ${MAP_REP_BEST}, nothing beyond ${MAP_BANDS[MAP_BANDS.length - 1][0].toLocaleString('en-GB')} km). That's up to ${MAX_REP} Reputation a day. A wrong answer or a skip costs nothing, but once you collect the Daily Bonus, that day's press conference is gone.` },
    { icon: eventIcon, title: 'Events', content: 'Random events boost or hurt your income, Work or Reputation for a while, and some pay a one-off lump sum. They only start once you have a loop scheduled for departure.' },
    { icon: phoneIcon, title: 'Hyper-Link', content: `Hyper-Link, the phone icon on the home screen, opens at Rank ${unlockRank('hyperlink')} and shows what passengers are saying about your terminal once you have a loop scheduled. You can like posts and, from Rank ${unlockRank('hyperlinkPosting')}, every so often post from your own manager account with the + button. The more attention a post gets, the more Reputation it earns, and one that bombs costs you some.` },
    { icon: emailIcon, title: 'Emails', content: `From Rank ${unlockRank('emails')}, a few requests arrive in Mail (the envelope at the top) each day, each with a goal and a deadline. Agree or refuse - fulfilling a request earns Reputation, and refusing or missing one costs it.` },
    { icon: successIcon, title: 'Achievements', content: 'Achievements unlock as you play and are kept for good, even when you retire. Open the trophy button on the home screen to see them. Certain upgrades reward you for every one you unlock.' },
    { icon: shoppingIcon, title: 'Shop', content: `From Rank ${unlockRank('shop')}, spend Reputation in the Shop on themes, cursors and sounds. Everything you buy is kept when you retire.` },
    { icon: graduationIcon, title: 'Prestige', content: `The Prestige tab opens at Rank ${unlockRank('prestige')}. At Rank 50 you can buy Early Retirement (Development, Upgrades), then retire from the Prestige tab. Retiring resets your run and pays Prestige Points based on your rank and the cash you earned. Spend them on permanent Prestige upgrades that apply to every future run. Your Prestige Points, Prestige upgrades, Shop purchases and achievements are kept.` },
]


function GuideModal({ onClose }) {
    useEscapeToClose(() => { playClickSound2(); onClose() })
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="guide-modal" onClick={e => e.stopPropagation()}>
                <p className="guide-heading"><img src={guideIcon} alt="" className="guide-heading-icon" />GUIDE</p>
                <div className="guide-body">
                    {GUIDE_SECTIONS.map(section => (
                        <div
                            key={section.title}
                            className="guide-section"
                            onMouseEnter={() => playHoverSound()}
                        >
                            <p className="guide-section-title"><img src={section.icon} alt="" className={`guide-section-icon${section.iconClass ? ` ${section.iconClass}` : ''}`} />{section.title}</p>
                            <p className="guide-section-content">{withCashIcon(section.content)}</p>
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