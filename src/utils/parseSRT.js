function timeToSec(t){
  const [h,m,rest] = t.split(':')
  const [s,ms] = rest.split(',')
  return (+h)*3600 + (+m)*60 + (+s) + (+ms)/1000
}
export function parseSRT(srtText){
  const blocks = srtText.replace(/\r/g,'').trim().split('\n\n')
  const cues = []
  for (const b of blocks){
    const lines = b.split('\n')
    if (lines.length >= 2){
      const timing = lines[1]
      const m = timing.match(/(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/)
      if (!m) continue
      const start = timeToSec(m[1])
      const end = timeToSec(m[2])
      const text = lines.slice(2).join('\n').trim()
      cues.push({ start, end, text })
    }
  }
  return cues
}
