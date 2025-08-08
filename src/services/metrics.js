import { db } from './db'
export const MASTER_STREAK = 2

export async function computeVideoMetrics(videoId){
  const v = await db.videos.get(videoId)
  const cards = v?.cards || []
  const prog = await db.progress.where('videoId').equals(videoId).toArray()

  const totalWords = cards.length
  const correctByWord = new Map(prog.map(p => [p.word, p.correctStreak || 0]))
  const wrongByWord = new Map(prog.map(p => [p.word, p.wrongCount || 0]))

  let answered = 0, correctHits = 0, mastered = 0
  const weakList = []

  for (const c of cards) {
    const streak = correctByWord.get(c.word) || 0
    const wrong = wrongByWord.get(c.word) || 0
    const tried = streak > 0 || wrong > 0
    if (tried) answered++
    correctHits += streak
    if (streak >= MASTER_STREAK) mastered++
    if (wrong >= 1 && streak < MASTER_STREAK) weakList.push({ word: c.word, ja: c.ja, timestamp: c.timestamp, wrong, streak })
  }

  const accuracy = answered ? Math.round((correctHits / answered) * 100) : 0

  const dailyMap = new Map()
  for (const p of prog) {
    if (!p.lastReviewed) continue
    const d = new Date(p.lastReviewed).toISOString().slice(0,10)
    dailyMap.set(d, (dailyMap.get(d) || 0) + 1)
  }
  const daily = [...dailyMap.entries()].sort(([a],[b]) => a < b ? -1 : 1).map(([date,count])=>({date,count}))

  return { totalWords, mastered, answered, accuracy, daily, weakList: weakList.slice(0,20) }
}
