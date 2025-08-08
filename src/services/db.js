import Dexie from 'dexie'
export const db = new Dexie('viet-learning-app')
db.version(1).stores({
  videos: 'videoId',
  progress: '[videoId+word], videoId, lastReviewed',
})
