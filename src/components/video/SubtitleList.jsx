import React, { useMemo, useRef, useEffect } from 'react'

export default function SubtitleList({ cues, currentTime, onJump }) {
  const activeIndex = useMemo(() => {
    if (!cues?.length) return -1
    return cues.findIndex(c => currentTime >= c.start && currentTime < c.end)
  }, [cues, currentTime])

  const containerRef = useRef(null)
  useEffect(() => {
    if (activeIndex < 0) return
    const el = containerRef.current?.querySelector(`[data-i='${activeIndex}']`)
    if (el) el.scrollIntoView({ block: 'center' })
  }, [activeIndex])

  return (
    <div ref={containerRef} className="h-80 overflow-y-auto border rounded p-2 bg-white">
      {cues.map((c, i) => (
        <div
          key={`${c.start}-${i}`}
          data-i={i}
          className={`p-2 cursor-pointer rounded mb-1 ${i===activeIndex? 'bg-yellow-100' : 'hover:bg-gray-50'}`}
          onClick={() => onJump?.(c.start)}
        >
          <div className="text-xs text-gray-500">{formatTime(c.start)} → {formatTime(c.end)}</div>
          <div className="leading-6">{c.text}</div>
        </div>
      ))}
    </div>
  )
}

function formatTime(sec) {
  const s = Math.floor(sec % 60).toString().padStart(2, '0')
  const m = Math.floor((sec / 60) % 60).toString().padStart(2, '0')
  const h = Math.floor(sec / 3600).toString().padStart(2, '0')
  return h !== '00' ? `${h}:${m}:${s}` : `${m}:${s}`
}
