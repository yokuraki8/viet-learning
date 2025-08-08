import React from 'react'
import WordCard from './WordCard'
export default function WordListTab({ items, onJump }) {
  if (!items?.length) return <div className="text-sm text-gray-500">単語カードがまだありません。</div>
  return (
    <div className="grid md:grid-cols-2 gap-3">
      {items.map((it, i) => <WordCard key={i} item={it} onJump={onJump} />)}
    </div>
  )
}
