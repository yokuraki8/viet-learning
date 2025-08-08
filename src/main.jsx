import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './styles/index.css'
import HomePage from './pages/HomePage'
import VideoPage from './pages/VideoPage'
import LearnPage from './pages/LearnPage'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/video/:id" element={<VideoPage />} />
        <Route path="/learn/:id" element={<LearnPage />} />
      </Routes>
    </Router>
  )
}

createRoot(document.getElementById('root')).render(<App />)
