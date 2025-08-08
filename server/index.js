import express from 'express'
import ytdl from 'ytdl-core'
import FormData from 'form-data'
import fetch from 'node-fetch'

const app = express()
app.use(express.json())

const OPENAI_API_KEY = process.env.OPENAI_API_KEY

app.get('/', (req,res)=> res.send('API OK'))

// YouTube -> Whisper (SRT)
app.post('/api/transcribe-srt', async (req, res) => {
  try {
    const { videoId, language='vi' } = req.body || {}
    if (!videoId) return res.status(400).json({ error: 'videoId is required' })

    const audioStream = ytdl(`https://www.youtube.com/watch?v=${videoId}`, {
      filter: 'audioonly',
      quality: 'highestaudio',
      highWaterMark: 1 << 25,
    })

    const form = new FormData()
    form.append('file', audioStream, { filename: `${videoId}.mp3`, contentType: 'audio/mpeg' })
    form.append('model', 'whisper-1')
    form.append('response_format', 'srt')
    form.append('language', language)

    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
      body: form
    })

    const text = await r.text()
    if (!r.ok) return res.status(r.status).send(text)
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    return res.status(200).send(text)
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'server error', detail: String(e) })
  }
})

// Upload file -> Whisper (SRT)
app.post('/api/transcribe-upload', async (req, res) => {
  try {
    // read the raw body
    const chunks = []
    for await (const c of req) chunks.push(c)
    const bodyBuffer = Buffer.concat(chunks)
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': req.headers['content-type'] || '' },
      body: bodyBuffer
    })
    const ct = r.headers.get('content-type') || 'application/json'
    const text = await r.text()
    res.setHeader('Content-Type', ct)
    return res.status(r.ok ? 200 : r.status).send(text)
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'server error', detail: String(e) })
  }
})

// Translate batch via Chat Completions
app.post('/api/translate', async (req, res) => {
  try {
    const { system, wordsWithContext } = req.body || {}
    const messages = [
      { role: 'system', content: system || 'You are a translator.' },
      { role: 'user', content: '以下のベトナム語の語と、その語を含む文を日本語に訳し、posも推定してJSONで返してください。\n' + JSON.stringify(wordsWithContext || [], null, 2) }
    ]
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4o-mini', temperature: 0.2, response_format: { type:'json_object' }, messages })
    })
    const text = await r.text()
    if (!r.ok) return res.status(r.status).send(text)
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    return res.status(200).send(text)
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'server error', detail: String(e) })
  }
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log('Server running on ' + PORT))
