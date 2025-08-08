import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import VideoPlayer from '../components/video/VideoPlayer'
import SubtitleList from '../components/video/SubtitleList'
import WordListTab from '../components/video/WordListTab'
import DashboardTab from '../components/video/DashboardTab'
import { parseSRT } from '../utils/parseSRT'
import { useYouTubePlayer } from '../hooks/useYouTubePlayer'
import { extractKeywordsFromCues } from '../services/nlp'
import { translateBatchViToJa } from '../services/translate'
import { db } from '../services/db'
import { transcribeYouTubeToSRT, transcribeUploadToSRT } from '../services/whisper'

export default function VideoPage() {
  const { id: videoId } = useParams()
  const nav = useNavigate()
  const { search } = useLocation()
  const urlParams = useMemo(() => new URLSearchParams(search), [search])
  const { iframeRef, currentTime, seekTo } = useYouTubePlayer(videoId)

  const [cues, setCues] = useState([])
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(false)
  const [genning, setGenning] = useState(false)
  const [tab, setTab] = useState('subtitle')

  useEffect(() => {
    const t = Number(urlParams.get('t') || 0)
    if (t > 0) {
      const h = setTimeout(() => seekTo(t), 800)
      return () => clearTimeout(h)
    }
  }, [urlParams, seekTo])

  useEffect(() => { (async () => {
    const v = await db.videos.get(videoId)
    if (v?.cues?.length) setCues(v.cues)
    if (v?.cards?.length) setCards(v.cards)
  })() }, [videoId])

  const handleGenerateFromYouTube = async () => {
    setLoading(true)
    try {
      const srtText = await transcribeYouTubeToSRT(videoId, 'vi')
      const parsed = parseSRT(srtText)
      setCues(parsed)
      await db.videos.put({ videoId, title: `Video ${videoId}`, cues: parsed, createdAt: Date.now() })
    } catch (e) {
      console.error(e)
      alert('YouTubeからの字幕生成に失敗しました（長尺/権限/タイムアウト等）')
    } finally {
      setLoading(false)
    }
  }

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)
    try {
      const srtText = await transcribeUploadToSRT(file, 'vi')
      const parsed = parseSRT(srtText)
      setCues(parsed)
      await db.videos.put({ videoId, title: `Video ${videoId}`, cues: parsed, createdAt: Date.now() })
    } catch (err) {
      console.error(err)
      alert('字幕生成に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateCards = async () => {
    if (!cues.length) return
    setGenning(true)
    try {
      const keys = extractKeywordsFromCues(cues, 30)
      const payload = keys.map(k => ({ word: k.word, example: k.example }))
      const dict = await translateBatchViToJa(payload)
      const built = keys.map(k => ({
        videoId, word: k.word, ja: dict[k.word]?.ja || '', pos: dict[k.word]?.pos || '',
        example: k.example, example_ja: dict[k.word]?.example_ja || '', timestamp: k.firstTime, nerType: k.nerType || null
      }))
      setCards(built)
      await db.videos.put({ videoId, title: `Video ${videoId}`, cues, cards: built, createdAt: Date.now() })
      setTab('words')
    } catch (e) {
      console.error(e)
      alert('単語カード生成に失敗しました')
    } finally {
      setGenning(false)
    }
  }

  const copyShareURL = async () => {
    const base = `${window.location.origin}/video/${videoId}`
    const t = Math.floor(currentTime)
    const url = `${base}?t=${t}`
    await navigator.clipboard.writeText(url)
    alert('現在時刻つきURLをコピーしました')
  }
  const goLearn = () => nav(`/learn/${videoId}`)

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button className={`px-3 py-1 rounded border ${tab==='subtitle'?'bg-black text-white':''}`} onClick={()=>setTab('subtitle')}>字幕</button>
          <button className={`px-3 py-1 rounded border ${tab==='words'?'bg-black text-white':''}`} onClick={()=>setTab('words')}>単語カード</button>
          <button className={`px-3 py-1 rounded border ${tab==='dashboard'?'bg-black text-white':''}`} onClick={()=>setTab('dashboard')}>ダッシュボード</button>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1 rounded border" onClick={copyShareURL}>共有URLコピー</button>
          <button className="px-3 py-1 rounded border" onClick={goLearn}>学習開始</button>
        </div>
      </div>

      <VideoPlayer iframeRef={iframeRef} />

      <div className="flex flex-wrap items-center gap-3">
        <button className="px-3 py-2 rounded border" onClick={handleGenerateFromYouTube} disabled={loading}>YouTubeから字幕生成</button>
        <input type="file" accept="audio/*,video/mp4" onChange={handleFile} />
        {loading && <span className="text-sm text-gray-600">変換中...</span>}
        <button className="px-3 py-2 rounded bg-black text-white disabled:bg-gray-400" onClick={handleGenerateCards} disabled={!cues.length || genning}>
          {genning ? '生成中...' : '単語カード生成'}
        </button>
      </div>

      {tab === 'subtitle' && cues.length > 0 && <SubtitleList cues={cues} currentTime={currentTime} onJump={seekTo} />}
      {tab === 'words' && <div className="mt-2">{cards.length ? <WordListTab items={cards} onJump={seekTo} /> : <div className="text-sm text-gray-500">単語カードがありません。先に生成してください。</div>}</div>}
      {tab === 'dashboard' && <DashboardTab videoId={videoId} onJump={seekTo} />}
    </div>
  )
}
