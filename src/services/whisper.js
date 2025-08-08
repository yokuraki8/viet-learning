import axios from 'axios'
export async function transcribeYouTubeToSRT(videoId, lang='vi'){
  const res = await axios.post('/api/transcribe-srt', { videoId, language: lang })
  return res.data
}
export async function transcribeUploadToSRT(file, lang='vi'){
  const formData = new FormData()
  formData.append('file', file)
  formData.append('language', lang)
  const res = await fetch('/api/transcribe-upload', { method: 'POST', body: formData })
  if (!res.ok) throw new Error('upload transcribe failed')
  return await res.text()
}
