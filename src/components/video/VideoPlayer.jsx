import React from 'react'
export default function VideoPlayer({ iframeRef }) {
  return (
    <div className="w-full aspect-video border rounded overflow-hidden bg-black">
      <div ref={iframeRef} id="yt-player" className="w-full h-full" />
    </div>
  )
}
