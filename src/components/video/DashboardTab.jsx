import React, { useEffect, useState } from 'react'
import { computeVideoMetrics } from '../../services/metrics'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend } from 'chart.js'
ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend)

export default function DashboardTab({ videoId, onJump }) {
  const [m, setM] = useState(null)
  useEffect(() => { (async () => setM(await computeVideoMetrics(videoId)))() }, [videoId])
  if (!m) return <div className="text-sm text-gray-500">集計中...</div>
  const data = { labels: m.daily.map(d=>d.date), datasets: [{ label: '日別学習アクション数', data: m.daily.map(d=>d.count) }] }
  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat title="総単語数" value={m.totalWords} />
        <Stat title="習得語数" value={m.mastered} />
        <Stat title="回答済み語（のべ）" value={m.answered} />
        <Stat title="正答率（概算）" value={`${m.accuracy}%`} />
      </section>
      <section className="border rounded p-3 bg-white">
        <h3 className="font-semibold mb-2">学習履歴（直近）</h3>
        {m.daily.length ? <Line data={data} /> : <div className="text-sm text-gray-500">まだ履歴がありません。</div>}
      </section>
      <section className="border rounded p-3 bg-white">
        <h3 className="font-semibold mb-2">苦手単語（再学習）</h3>
        {m.weakList.length ? (
          <ul className="space-y-2">
            {m.weakList.map((w,i)=>(
              <li key={i} className="flex items-center justify-between border rounded p-2">
                <div>
                  <div className="font-medium">{w.word} <span className="text-gray-500 text-sm">/ {w.ja}</span></div>
                  <div className="text-xs text-gray-500">誤答:{w.wrong} / 連続正解:{w.streak}</div>
                </div>
                <button className="px-2 py-1 text-sm rounded bg-gray-100 hover:bg-gray-200" onClick={()=>onJump?.(w.timestamp)}>出典へ</button>
              </li>
            ))}
          </ul>
        ) : <div className="text-sm text-gray-500">苦手単語はありません。</div>}
      </section>
    </div>
  )
}

function Stat({ title, value }) {
  return (
    <div className="border rounded p-3 bg-white">
      <div className="text-xs text-gray-500">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  )
}
