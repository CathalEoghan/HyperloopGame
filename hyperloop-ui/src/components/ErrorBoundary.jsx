import { Component } from 'react'
import { exportSave, clearSettings } from 'Managers/SaveManager.js'
import { resetSoundSettings } from '../utils/sound.js'
import { tooSoonAfter } from '../utils/doubleClick.js'
import './PopupKit.css'

// Last line of defence (bug #88): if the game crashes while drawing the screen, show a way out
// instead of a blank page. The player can download their save and, if the crash keeps
// happening, reset the game without having to clear site data by hand.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, confirmReset: false }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Hyperloop Empire crashed:', error, info?.componentStack)
  }

  // "Yes, delete everything" can show where "Reset game" was: a double-click on that is one click, not the confirmation
  askedAt = 0

  resetGame = () => {
    if (tooSoonAfter(this.askedAt)) return
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('hyperloop_') || key.startsWith('departures_') || key.startsWith('arrivals_')) localStorage.removeItem(key)
    })
    // The settings that don't start with hyperloop_ (Globe Night Mode, Split Flap, sound ...) too: "delete everything" means everything
    clearSettings()
    resetSoundSettings()
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    const { confirmReset } = this.state
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111', padding: '24px', boxSizing: 'border-box' }}>
        {/* The shared popup frame (PopupKit.css), like every other notice */}
        <div className="pk-panel" style={{ width: '400px' }} role="alertdialog" aria-label="Something went wrong">
          <p className="pk-tag" style={confirmReset ? { color: '#c0392b' } : undefined}>{confirmReset ? 'Reset game' : 'Error'}</p>
          <h2 className="pk-title">{confirmReset ? 'Delete everything?' : 'Something went wrong'}</h2>
          <p className="pk-sub">
            {confirmReset
              ? 'This deletes your terminal and all progress on this browser. It can\'t be undone. Download your save first if you might want it back.'
              : this.state.error?.name === 'SaveLoadError'
                ? 'Your saved game couldn\'t be read, so it\'s been left untouched rather than replaced. Download it to keep a copy, then reset the game to start again.'
                : 'Hyperloop Empire hit an error. Try reloading. If it keeps happening, download your save, then reset the game.'}
          </p>
          <div className="pk-actions">
            {confirmReset
              ? <>
                  <button className="pk-btn info-danger-btn" onClick={this.resetGame}>Yes, delete everything</button>
                  <button className="pk-btn-secondary" onClick={() => exportSave()}>Download my save</button>
                  <button className="pk-btn-secondary" onClick={() => this.setState({ confirmReset: false })}>Cancel</button>
                </>
              : <>
                  <button className="pk-btn" onClick={() => window.location.reload()}>Reload</button>
                  <button className="pk-btn-secondary" onClick={() => exportSave()}>Download my save</button>
                  <button className="info-remove-link" onClick={() => { this.askedAt = Date.now(); this.setState({ confirmReset: true }) }}>Reset game</button>
                </>}
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
