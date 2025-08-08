const VI_STOPWORDS = new Set(["và","là","của","cho","đã","đang","sẽ","một","những","các","được","trong","tại","với","không","có","này","kia","đó","thì","rằng","khi","đến","từ","như","về","hơn","rất","rồi","nữa","nếu","đều","đi","trên","dưới","cũng","hay","hoặc","theo","ngày","hôm","nay","qua","đầu","cuối","đây","kia","ấy"])
const VI_TITLES = ["ông","bà","anh","chị","cô","chú","bác","thủ","tổng","chủ","phó","bộ","sở","ubnd","bộ trưởng","thủ tướng","tổng thống","chủ tịch","bộ công an"]
const VI_ORG_HINT = ["bộ","sở","ubnd","công ty","tập đoàn","ngân hàng","đài","viện","trường","uỷ ban","ủy ban","vtv","vov","vnexpress"]
const VI_PLACE_HINT = ["tp.","tỉnh","quận","huyện","phường","xã","đà nẵng","hà nội","tp.hcm","hồ chí minh"]
const ACRONYM_RE = /^[A-Z][A-Z0-9]{1,5}$/
const WORD_RE = /^[\p{L}\p{M}][\p{L}\p{M}.'-]*$/u

function normalizeVi(text){
  return text.toLowerCase().replace(/[.,!?;:"()［］\[\]{}…—–~`“”‘’]/g," ").replace(/\s+/g," ").trim()
}
function toNorm(s){ return s.toLowerCase().normalize('NFC').trim() }
function tokenizeVi(text){
  const t = normalizeVi(text)
  return t.split(/\s+/).filter(w => w.length >= 2 && !VI_STOPWORDS.has(w) && !/^\d+$/.test(w))
}
function isCapitalizedToken(tok){
  if (!tok) return false
  const head = tok[0]
  return head === head.toUpperCase() && head !== head.toLowerCase()
}
function tokenizeRaw(text){
  return text.replace(/[^\p{L}\p{M}0-9'. -]/gu," ").split(/\s+/).filter(Boolean)
}
function nerCandidatesFromLine(text){
  const raw = tokenizeRaw(text)
  const norm = raw.map(toNorm)
  const out = []

  for (let i=0;i<norm.length;i++){
    const w = norm[i]
    if (VI_TITLES.includes(w)){
      const nameTokens = []
      for (let k=i+1;k<Math.min(i+4,raw.length);k++){
        const tok = raw[k]
        if (isCapitalizedToken(tok) && WORD_RE.test(tok)) nameTokens.push(tok)
        else break
      }
      if (nameTokens.length>=1) out.push({ surface: nameTokens.join(' '), type: 'PERSON' })
    }
  }
  for (let i=0;i<norm.length;i++){
    const span2 = toNorm((raw[i]||'') + ' ' + (raw[i+1]||'')).trim()
    const span3 = toNorm((raw[i]||'') + ' ' + (raw[i+1]||'') + ' ' + (raw[i+2]||'')).trim()
    const hasOrg3 = VI_ORG_HINT.some(h => span3.startsWith(h+' '))
    const hasOrg2 = VI_ORG_HINT.some(h => span2.startsWith(h+' '))
    if (hasOrg3){
      const surf = [raw[i],raw[i+1],raw[i+2]].filter(Boolean).join(' ')
      out.push({ surface: surf, type: 'ORG' })
    } else if (hasOrg2){
      const surf = [raw[i],raw[i+1]].filter(Boolean).join(' ')
      out.push({ surface: surf, type: 'ORG' })
    }
  }
  for (let i=0;i<norm.length;i++){
    if (["tp.","tỉnh","quận","huyện","phường","xã"].includes(norm[i])){
      const next = raw[i+1]
      if (next && isCapitalizedToken(next)) out.push({ surface: `${raw[i]} ${next}`, type: 'GPE' })
    }
    const two = toNorm((raw[i]||'') + ' ' + (raw[i+1]||'')).trim()
    if (VI_PLACE_HINT.includes(two)) out.push({ surface: [raw[i],raw[i+1]].join(' '), type: 'GPE' })
  }
  for (const tok of raw){
    if (ACRONYM_RE.test(tok)) out.push({ surface: tok, type: 'ACR' })
  }
  return out.filter(e => e.surface && e.surface.length>=2).map(e => ({...e, key: toNorm(e.surface)}))
}
function collectNER(cues){
  const map = new Map()
  for (const c of cues){
    const cand = nerCandidatesFromLine(c.text)
    for (const e of cand){
      const ex = map.get(e.key)
      if (!ex) map.set(e.key, { surface: e.surface, type: e.type, count: 1, firstTime: c.start, example: c.text })
      else ex.count += 1
    }
  }
  return [...map.values()]
}

export function extractKeywordsFromCues(cues, topK=50){
  // TF-IDF
  const docs = cues.map(c => tokenizeVi(c.text))
  const df = new Map(), tfList = []
  for (const tokens of docs){
    const tf = new Map(), seen = new Set()
    for (const t of tokens){
      tf.set(t, (tf.get(t)||0)+1)
      if (!seen.has(t)){ df.set(t, (df.get(t)||0)+1); seen.add(t) }
    }
    tfList.push({ map: tf, len: tokens.length || 1 })
  }
  const N = docs.length || 1
  const scores = new Map()
  for (const {map,len} of tfList){
    for (const [t,f] of map.entries()){
      const tf = f/len
      const idf = Math.log((N+1)/((df.get(t)||0)+1)) + 1
      scores.set(t, (scores.get(t)||0) + tf*idf)
    }
  }

  const ners = collectNER(cues)
  const BOOST = { PERSON: 1.8, ORG: 1.6, GPE: 1.5, ACR: 1.4 }
  const extra = new Map()
  for (const e of ners){
    const base = (e.count || 1) * (BOOST[e.type] || 1.3)
    extra.set(e.surface, { key: e.surface, score: base, firstTime: e.firstTime, example: e.example, type: e.type })
  }

  const rankedTF = [...scores.entries()].filter(([w]) => WORD_RE.test(w) && w.length>=2).map(([word,score])=>{
    let firstTime=0, example=''
    for (const c of cues){
      const txt = toNorm(c.text)
      if (txt.includes(toNorm(word))){ firstTime=c.start; example=c.text; break }
    }
    return { word, score, firstTime, example, kind:'TF' }
  })
  const rankedNER = [...extra.values()].map(e => ({ word:e.key, surface:e.key, score:e.score, firstTime:e.firstTime, example:e.example, nerType:e.type, kind:'NER' }))

  const tfMax = Math.max(1e-6, ...rankedTF.map(x=>x.score))
  const nerMax = Math.max(1e-6, ...rankedNER.map(x=>x.score))

  const merged = [
    ...rankedTF.map(x => ({ ...x, score: x.score / tfMax })),
    ...rankedNER.map(x => ({ ...x, word: x.surface, score: x.score / nerMax }))
  ]

  const byKey = new Map()
  for (const it of merged){
    const key = toNorm(it.word)
    const cur = byKey.get(key)
    if (!cur || it.score > cur.score) byKey.set(key, it)
  }

  const final = [...byKey.values()].sort((a,b)=>b.score-a.score).slice(0, topK).map(x => ({
    word: x.word, score: x.score, firstTime: x.firstTime || 0, example: x.example || '', nerType: x.nerType || null
  }))
  return final
}
