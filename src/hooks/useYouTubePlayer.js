import { useEffect, useRef, useState } from 'react'

export function useYouTubePlayer(videoId) {
  const iframeRef = useRef(null)
  const playerRef = useRef(null)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    if (window.YT && window.YT.Player) return
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    document.body.appendChild(tag)
    window.onYouTubeIframeAPIReady = () => {}
  }, [])

  useEffect(() => {
    if (!videoId) return
    const timer = setInterval(() => {
      if (window.YT && window.YT.Player && iframeRef.current && !playerRef.current) {
        playerRef.current = new window.YT.Player(iframeRef.current, {
          videoId,
          playerVars: { playsinline: 1 },
          events: { onReady: () => {} }
        })
      }
    }, 200)
    return () => clearInterval(timer)
  }, [videoId])

  useEffect(() => {
    const h = setInterval(() => {
      const p = playerRef.current
      if (p && p.getCurrentTime) setCurrentTime(p.getCurrentTime())
    }, 250)
    return () => clearInterval(h)
  }, [])

  const seekTo = (sec) => {
    const p = playerRef.current
    if (p && p.seekTo) p.seekTo(sec, true)
  }

  return { iframeRef, currentTime, seekTo }
}
