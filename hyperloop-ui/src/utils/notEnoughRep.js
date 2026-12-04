import { playNotEnoughFundsSound } from './sound.js'

// Something priced in Reputation was refused. The not-enough sound always plays; the first time in a session (each load
// of the game) the "Not enough Reputation" popup also opens, to say where Reputation comes from. After that it's just the
// sound, so a player who's a little short isn't nagged on every click. App.jsx listens for the event and shows the popup.
export const NOT_ENOUGH_REP_EVENT = 'hyperloop:not-enough-rep'
let helpShown = false

// reputationShort: whether Reputation is what's missing (false for a shortfall of cash, which only gets the sound)
export function refuseForReputation(reputationShort = true) {
    playNotEnoughFundsSound()
    if (!reputationShort || helpShown) return
    helpShown = true
    window.dispatchEvent(new Event(NOT_ENOUGH_REP_EVENT))
}
