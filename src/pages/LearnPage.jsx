import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { loadCardsForQuiz, generateQuizSet, updateProgress } from '../services/quiz'
import { db } from '../services/db'

export default function LearnPage() {
  const { id: videoId } = useParams()
  const nav = useNavigate()
  const [cards, setCards] = useState([])
  const [quiz, setQuiz] = useState([])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState('')
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const c = await loadCardsForQuiz(videoId)
      if (!c.length) { alert('この動画の単語カードがありません。先にVideoページで生成してください。'); nav(`/video/${videoId}`); return }
      c.forEach(k => k.videoId = videoId)
      setCards(c)
      setQuiz(generateQuizSet(c, 20))
      setLoading(false)
    })()
  }, [videoId, nav])

  const q = quiz[idx]
  const progress = useMemo(() => ({ current: idx + 1, total: quiz.length || 0 }), [idx, quiz])

  const answer = async (opt) => {
    if (!q) return
    setPicked(opt)
    const isCorrect = opt === q.answer
    setScore(s => s + (isCorrect ? 1 : 0))
    await updateProgress(videoId, q.word, isCorrect)
    setTimeout(() => {
      if (idx + 1 >= quiz.length) setDone(true)
      else { setPicked(''); setIdx(i => i + 1) }
    }, 600)
  }

  const jumpToSource = () => { if (!q) return; nav(`/video/${videoId}?t=${Math.floor(q.timestamp)}`) }

  const finish = async () => {
    const prog = await db.progress.where('videoId').equals(videoId).toArray()
    const mastered = prog.filter(p => (p.correctStreak || 0) >= 2).length
    alert(`正答 ${score}/${quiz.length}\n習得見込み語数（連続2正解以上）: ${mastered}`)
    nav(`/video/${videoId}`)
  }

  if (loading) return <div className="p-4">読み込み中...</div>

  if (done) {
    return (
      <div className="p-6 max-w-xl mx-auto space-y-4">
        <h2 className="text-xl font-semibold">結果</h2>
        <div>正答：{score} / {quiz.length}</div>
        <div className="flex gap-3">
          <button className="px-4 py-2 rounded bg-black text-white" onClick={() => window.location.reload()}>もう一度</button>
          <button className="px-4 py-2 rounded bg-gray-200" onClick={finish}>動画ページへ戻る</button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">進捗：{progress.current} / {progress.total}</div>
        <Link to={`/video/${videoId}`} className="text-sm underline">動画へ戻る</Link>
      </div>
      <div className="border rounded p-4 bg-white">
        <div className="text-xs text-gray-500 mb-1">{q.dir === 'vn-to-ja' ? 'ベトナム語 → 日本語' : '日本語 → ベトナム語'}</div>
        <div className="text-xl font-semibold mb-3">{q.question}</div>
        <div className="space-y-2">
          {q.options.map((opt,i)=>{
            const isCorrect = picked && opt === q.answer
            const isWrong = picked === opt && opt !== q.answer
            return (
              <button key={i} disabled={!!picked} onClick={()=>answer(opt)}
                className={`w-full text-left px-3 py-2 rounded border ${picked ? (isCorrect ? 'bg-green-100 border-green-400' : isWrong ? 'bg-red-100 border-red-400' : 'bg-gray-50') : 'hover:bg-gray-50'}`}>
                {opt}
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex gap-3">
          <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200" onClick={jumpToSource}>出典へ</button>
          <div className="text-sm text-gray-600">正答数：{score}</div>
        </div>
      </div>
    </div>
  )
}
