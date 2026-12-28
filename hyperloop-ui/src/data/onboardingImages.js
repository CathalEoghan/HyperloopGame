// The welcome popup's pictures (components/OnboardingModal.jsx), in one list so the screens before it can fetch them
// ahead of time: ConstructionScreen while a new terminal is built, and LoadingScreen when the welcome is still due
// after a reload. Small copies of the usual icons (assets/misc/welcome/): those are 512px for a 30px picture, slow to
// download and decode on a slow device, so the welcome could open with its icons blank for a moment. These are sized for
// what's shown (the logo 58px, the icons 30px) with room for a high-resolution screen.
import hyperloopLogo from '../assets/misc/welcome/hyperloop.png'
import portfolioIcon from '../assets/misc/welcome/portfolio.png'
import growthIcon from '../assets/misc/welcome/growth.png'
import planetEarthIcon from '../assets/misc/welcome/planet-earth.png'
import constructionIcon from '../assets/misc/welcome/construction.png'

export { hyperloopLogo, portfolioIcon, growthIcon, planetEarthIcon, constructionIcon }
export const ONBOARDING_IMAGES = [hyperloopLogo, portfolioIcon, growthIcon, planetEarthIcon, constructionIcon]
