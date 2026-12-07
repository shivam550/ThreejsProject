import { useEffect, useState } from 'react'
import { useStore, currentShareHash } from '../store'
import * as Icon from './icons'

function Btn({ label, onClick, disabled, children, active, kbd, wide }) {
  return (
    <button className={`tool ${active ? 'tool--on' : ''} ${wide ? 'tool--wide' : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {children}
      <span className="tool-tip">
        {label}
        {kbd && <kbd>{kbd}</kbd>}
      </span>
    </button>
  )
}

export function Toolbar() {
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const angle = useStore((s) => s.cameraAngle)
  const showLabels = useStore((s) => s.showLabels)
  const autoFocus = useStore((s) => s.autoFocus)
  const sound = useStore((s) => s.sound)
  const [fs, setFs] = useState(false)
  const st = useStore.getState

  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // ⌘/Ctrl+Z, ⇧⌘Z for view history
  useEffect(() => {
    const k = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.code !== 'KeyZ') return
      e.preventDefault()
      e.shiftKey ? st().redoView() : st().undoView()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [st])

  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }
  const copyLink = async () => {
    const url = window.location.href.split('#')[0] + currentShareHash()
    try {
      await navigator.clipboard.writeText(url)
      st().showToast('Link copied: it opens this page, part and view')
    } catch {
      window.prompt('Copy this link', url)
    }
  }
  const rotate = (dir) => {
    const v = st().view
    st().setView({ ...v, angle: v.angle + (dir * Math.PI) / 2 })
  }

  // needle points to world "north" (−Z) as the camera rotates
  const deg = ((angle - Math.PI / 4) * 180) / Math.PI

  return (
    <div className="card p-1 sm:p-1.5 flex flex-row sm:flex-col gap-0.5 sm:gap-1 pointer-events-auto">
      <Btn label="Undo view" kbd="⌘Z" onClick={() => st().undoView()} disabled={!canUndo}>
        <Icon.Undo />
      </Btn>
      <Btn label="Redo view" kbd="⇧⌘Z" onClick={() => st().redoView()} disabled={!canRedo}>
        <Icon.Redo />
      </Btn>
      <span className="tool-sep" />
      <Btn label="Zoom in" kbd="scroll" onClick={() => st().zoomBy(1.25)}>
        <Icon.Plus />
      </Btn>
      <Btn label="Zoom out" kbd="scroll" onClick={() => st().zoomBy(0.8)}>
        <Icon.Minus />
      </Btn>
      <Btn wide label="Rotate left" kbd="Q" onClick={() => rotate(-1)}>
        <Icon.RotateL />
      </Btn>
      <Btn wide label="Rotate right" kbd="E" onClick={() => rotate(1)}>
        <Icon.RotateR />
      </Btn>
      <span className="tool-sep" />
      <Btn label="Reset view" onClick={() => st().resetView()}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: '12px 12px', transition: 'transform 60ms linear' }}>
            <path d="M12 4 15 12H9Z" fill="#E5533D" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M12 20 9 12H15Z" fill="#FBF7EE" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        </svg>
      </Btn>
      <Btn label={showLabels ? 'Hide labels' : 'Show labels'} onClick={() => st().toggleLabels()} active={showLabels}>
        <Icon.Tag />
      </Btn>
      <Btn wide label={autoFocus ? 'Zoom to selected part: on' : 'Zoom to selected part: off'} onClick={() => st().toggleAutoFocus()} active={autoFocus}>
        <Icon.Focus />
      </Btn>
      <Btn label={sound ? 'Sound: on' : 'Sound: off'} onClick={() => st().toggleSound()} active={sound}>
        <Icon.Sound on={sound} />
      </Btn>
      <Btn label="Copy share link" onClick={copyLink}>
        <Icon.Link />
      </Btn>
      <Btn wide label={fs ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFs}>
        {fs ? <Icon.Shrink /> : <Icon.Expand />}
      </Btn>
    </div>
  )
}
