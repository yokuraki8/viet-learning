import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function HomePage() {
  const [url, setUrl] = useState('')
  const nav = useNavigate()

  const toVideoId = (input) => {
    try {
      // Accept full URL or direct ID
      if (/^[-_a-zA-Z0-9]{8,}$/.test(input)) return input
      const u = new URL(input)
      const id = u.searchParams.get('v') || u.pathname.split('/').pop()
      return id
    } catch {
      return input
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const id = toVideoId(url.trim())
    if (!id) return alert('YouTubeのURLまたはIDを入力してください')
    nav(`/video/${id}`)
  }

  return (
    <div className="max-w-xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold">ベトナム語ニュース学習（MVP）</h1>
      <form onSubmit={submit} className="flex gap-2">
        <input className="flex-1 border rounded px-3 py-2" placeholder="YouTubeのURLまたはID" value={url} onChange={e=>setUrl(e.target.value)} />
        <button className="px-3 py-2 rounded bg-black text-white">解析開始</button>
      </form>
      <p className="text-sm text-gray-600">URLまたは動画IDを入力して開始します。</p>
    </div>
  )
}
