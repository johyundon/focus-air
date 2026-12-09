import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// 크롬 앱으로 설치할 수 있게: 배포본에서만 저장 도우미(service worker)를 켠다.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // 클로드 아티팩트처럼 막힌 곳에서는 그냥 웹페이지로 쓴다
  })
}
