import axios from 'axios'
export async function translateBatchViToJa(wordsWithContext){
  const system = `あなたはベトナム語→日本語の辞書作成ツールです。出力は必ずJSON。各語について「ja」「pos」「example_ja」を返してください。`
  const res = await axios.post('/api/translate', {
    system,
    wordsWithContext
  })
  return res.data.entries || {}
}
