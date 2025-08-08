import { db } from './db'

function shuffle(arr){ return [...arr].sort(()=>Math.random()-0.5) }
function pickN(arr,n){ return shuffle(arr).slice(0,n) }

export async function loadCardsForQuiz(videoId){
  const v = await db.videos.get(videoId)
  return v?.cards || []
}

function buildQuestion(card, dir='vn-to-ja'){
  if (dir==='vn-to-ja') {
    return { question: card.word, answer: card.ja || '', displayKey: 'ja' }
  } else {
    return { question: card.ja || '', answer: card.word, displayKey: 'word' }
  }
}

export function generateQuizSet(cards, count=20){
  const pool = cards.filter(c => c.word && c.ja)
  const sample = pickN(pool, Math.min(count, pool.length))
  const mid = Math.ceil(sample.length/2)
  const vnPart = sample.slice(0, mid).map(c => ({ card:c, dir:'vn-to-ja' }))
  const jaPart = sample.slice(mid).map(c => ({ card:c, dir:'ja-to-vn' }))
  return shuffle([...vnPart, ...jaPart]).map(({card, dir}) => {
    const q = buildQuestion(card, dir)
    const poolOthers = pool.filter(p => (dir==='vn-to-ja' ? p.ja : p.word) && p.word !== card.word)
    const distractors = pickN(poolOthers, 3).map(p => dir==='vn-to-ja' ? p.ja : p.word)
    const options = shuffle([q.answer, ...distractors])
    return { videoId: card.videoId, word: card.word, ja: card.ja, timestamp: card.timestamp, dir, question: q.question, options, answer: q.answer }
  })
}

export async function updateProgress(videoId, word, isCorrect){
  const key = [videoId, word]
  const cur = await db.progress.get(key)
  const next = {
    videoId, word,
    correctStreak: isCorrect ? (cur?.correctStreak || 0) + 1 : 0,
    wrongCount: isCorrect ? (cur?.wrongCount || 0) : (cur?.wrongCount || 0) + 1,
    lastReviewed: Date.now(),
  }
  await db.progress.put(next)
  return next
}
