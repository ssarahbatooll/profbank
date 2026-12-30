'use client'

import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'

const MIN = 1
const MAX = 5
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value))

function Viewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const titleId = useId()
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [natural, setNatural] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(1)
  const zoomRef = useRef(1)
  const anchor = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef({ moved: 0, pinch: 0, start: 1 })

  function zoomTo(next: number, x?: number, y?: number) {
    const el = stage.current
    const value = clamp(next)
    if (!el || value === zoomRef.current) return
    const px = x ?? el.clientWidth / 2
    const py = y ?? el.clientHeight / 2
    anchor.current = {
      x: px, y: py,
      fx: (el.scrollLeft + px) / Math.max(1, el.scrollWidth),
      fy: (el.scrollTop + py) / Math.max(1, el.scrollHeight),
    }
    zoomRef.current = value
    setZoom(value)
  }

  useLayoutEffect(() => {
    const el = stage.current
    const a = anchor.current
    if (!el || !a) return
    el.scrollLeft = a.fx * el.scrollWidth - a.x
    el.scrollTop = a.fy * el.scrollHeight - a.y
    anchor.current = null
  }, [zoom])

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = el.getBoundingClientRect()
      zoomTo(zoomRef.current * Math.exp(-event.deltaY * 0.002), event.clientX - rect.left, event.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', onWheel)
    }
  }, [])

  const fit = natural.w && box.w ? Math.min(box.w / natural.w, box.h / natural.h) : 0
  const width = natural.w * fit * zoom
  const height = natural.h * fit * zoom
  const distance = () => {
    const [a, b] = [...pointers.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const release = (id: number) => { pointers.current.delete(id) }

  return (
    <Dialog titleId={titleId} className="pb-viewer" onClose={onClose}>
      <div className="pb-viewer__bar">
        <h2 id={titleId} className="sr-only">{alt}</h2>
        <button type="button" className="pb-icon-button" aria-label="Zoom out" disabled={zoom <= MIN} onClick={() => zoomTo(zoom - 0.5)}><Minus aria-hidden="true" /></button>
        <output aria-live="polite">{Math.round(zoom * 100)}%</output>
        <button type="button" className="pb-icon-button" aria-label="Zoom in" disabled={zoom >= MAX} onClick={() => zoomTo(zoom + 0.5)}><Plus aria-hidden="true" /></button>
        <button type="button" className="pb-icon-button" aria-label="Reset zoom" disabled={zoom === MIN} onClick={() => zoomTo(1)}><RotateCcw aria-hidden="true" /></button>
        <button type="button" className="pb-icon-button pb-viewer__close" aria-label="Close picture" onClick={onClose}><X aria-hidden="true" /></button>
      </div>
      <div
        ref={stage}
        className={`pb-viewer__stage${zoom > 1 ? ' is-zoomed' : ''}`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
          if (pointers.current.size === 1) gesture.current.moved = 0
          if (pointers.current.size === 2) gesture.current = { moved: 99, pinch: distance(), start: zoomRef.current }
        }}
        onPointerMove={(event) => {
          const prev = pointers.current.get(event.pointerId)
          if (!prev) return
          const dx = event.clientX - prev.x
          const dy = event.clientY - prev.y
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
          gesture.current.moved += Math.abs(dx) + Math.abs(dy)
          const el = event.currentTarget
          if (pointers.current.size === 2 && gesture.current.pinch) {
            const [a, b] = [...pointers.current.values()]
            const rect = el.getBoundingClientRect()
            zoomTo(gesture.current.start * (distance() / gesture.current.pinch), (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top)
          } else if (pointers.current.size === 1) {
            el.scrollLeft -= dx
            el.scrollTop -= dy
          }
        }}
        onPointerUp={(event) => {
          if (pointers.current.has(event.pointerId) && gesture.current.moved < 8) {
            const rect = event.currentTarget.getBoundingClientRect()
            zoomTo(zoomRef.current > 1 ? 1 : 2.5, event.clientX - rect.left, event.clientY - rect.top)
          }
          release(event.pointerId)
        }}
        onPointerCancel={(event) => release(event.pointerId)}
      >
        <div className="pb-viewer__canvas" style={fit ? { width: Math.max(box.w, width), height: Math.max(box.h, height) } : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={fit ? { width, height } : { visibility: 'hidden' }}
            ref={(img) => { if (img?.complete && img.naturalWidth && !natural.w) setNatural({ w: img.naturalWidth, h: img.naturalHeight }) }}
            onLoad={(event) => setNatural({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })}
          />
        </div>
      </div>
    </Dialog>
  )
}

export function ZoomableImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="pb-zoom-trigger" aria-label={`Open picture: ${alt}`} onClick={() => setOpen(true)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={className} src={src} alt={alt} />
      </button>
      {open && <Viewer src={src} alt={alt} onClose={() => setOpen(false)} />}
    </>
  )
}
