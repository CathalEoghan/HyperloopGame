import { useEffect, useRef, useState } from 'react'
import './PopupKit.css'
import './ShareCardModal.css'
import { drawTerminalCard } from '../utils/terminalCard.js'
import { playClickSound2, playHoverSound } from '../utils/sound.js'
import { useEscapeToClose } from '../utils/useEscapeToClose.js'

// "Share my terminal" (from the Progress page): the card (utils/terminalCard.js) drawn in the browser, with three ways
// to send it on - copy the image to paste straight into a chat, download it, or (where the browser can, mostly phones)
// the device's own share menu. Nothing leaves the computer unless the player sends it.
export default function ShareCardModal({ data, onClose }) {
    const canvasRef = useRef(null)
    const [url, setUrl] = useState(null)
    const [blob, setBlob] = useState(null)
    const [status, setStatus] = useState(null)
    const close = () => { playClickSound2(); onClose() }
    useEscapeToClose(close)

    useEffect(() => {
        let cancelled = false
        const canvas = document.createElement('canvas')
        canvasRef.current = canvas
        drawTerminalCard(canvas, data).then(() => {
            if (cancelled) return
            setUrl(canvas.toDataURL('image/png'))
            canvas.toBlob(b => { if (!cancelled) setBlob(b) }, 'image/png')
        }).catch(() => { if (!cancelled) setStatus('The card couldn\'t be drawn. Try again in a moment.') })
        return () => { cancelled = true }
    }, [data])

    const fileName = `${(data.terminalName || 'terminal').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'terminal'}-hyperloop-empire.png`
    const file = blob ? new File([blob], fileName, { type: 'image/png' }) : null
    const canCopy = typeof window !== 'undefined' && !!window.ClipboardItem && !!navigator.clipboard?.write
    const canShare = !!file && !!navigator.canShare?.({ files: [file] })

    const copy = async () => {
        playClickSound2()
        try { await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]); setStatus('Copied. Paste it into a chat or post.') }
        catch { setStatus('Your browser wouldn\'t copy the image. Download it instead.') }
    }
    const share = async () => {
        playClickSound2()
        try { await navigator.share({ files: [file], title: data.terminalName, text: `My terminal in Hyperloop Empire` }) }
        catch { /* closed the share menu */ }
    }

    return (
        <div className="sharecard-overlay" onClick={close}>
            <div className="pk-panel sharecard-panel" role="dialog" aria-label="Share my terminal" onClick={e => e.stopPropagation()}>
                <div className="sharecard-head">
                    <div>
                        <p className="pk-tag">Share</p>
                        <h2 className="pk-title sharecard-title">Your terminal card</h2>
                    </div>
                    <button className="sharecard-close" aria-label="Close" onMouseEnter={() => playHoverSound()} onClick={close}>×</button>
                </div>
                <div className="sharecard-preview">
                    {url ? <img src={url} alt={`A card showing ${data.terminalName}'s rank, cities and network`} /> : <span className="sharecard-loading">Drawing your card…</span>}
                </div>
                <div className="sharecard-actions">
                    {canCopy && <button className="pk-btn sharecard-btn" disabled={!blob} onMouseEnter={() => playHoverSound()} onClick={copy}>Copy image</button>}
                    <a className={`pk-btn-secondary sharecard-btn${url ? '' : ' sharecard-btn-off'}`} href={url || undefined} download={fileName}
                        onMouseEnter={() => playHoverSound()} onClick={() => { playClickSound2(); if (url) setStatus('Saved to your downloads.') }}>Download</a>
                    {canShare && <button className="pk-btn-secondary sharecard-btn" onMouseEnter={() => playHoverSound()} onClick={share}>Share…</button>}
                </div>
                <p className="sharecard-status" aria-live="polite">{status || 'Only shared if you send it: nothing is uploaded.'}</p>
            </div>
        </div>
    )
}
