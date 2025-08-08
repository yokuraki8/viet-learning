import React from 'react'
export default function WordCard({ item, onJump }) {
  const { word, ja, pos, example, example_ja, timestamp, nerType } = item
  return (
    <div className="border rounded p-3 bg-white">
      <div className="flex items-baseline gap-2">
        <h3 className="text-lg font-semibold">{word}</h3>
        <span className="text-xs text-gray-500">{pos || '-'}</span>
        {nerType && (
          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">{nerType}</span>
        )}
      </div>
      <div className="mt-1 text-sm"><span className="text-gray-500">日本語:</span> {ja}</div>
      <div className="mt-2 text-sm">
        <div className="text-gray-500">例文（VI）</div>
        <div>{example}</div>
      </div>
      {example_ja && (
        <div className="mt-1 text-sm">
          <div className="text-gray-500">例文（JA）</div>
          <div>{example_ja}</div>
        </div>
      )}
      <div className="mt-3">
        <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={() => onJump?.(timestamp)}>
          出典へ
        </button>
      </div>
    </div>
  )
}
