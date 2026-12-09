import { useEffect, useState } from 'react'
import { ROUTES, formatDuration, type Route } from '../data/routes.ts'
import type { Passport } from '../store.ts'
import { installOrOpen, installState } from '../claude.ts'

// 전광판 글자판 한 칸씩 넘어가는 효과
function Flap({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span className="flap">
      <span className="sr-only">{text}</span>
      {text.split('').map((ch, i) => (
        <span key={i} aria-hidden="true" className="flap-ch" style={{ animationDelay: `${delay + i * 35}ms` }}>
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  )
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export default function Board({
  passport,
  onPick,
  onPassport,
}: {
  passport: Passport
  onPick: (r: Route) => void
  onPassport: () => void
}) {
  const now = useClock()
  const [install, setInstall] = useState<'available' | 'installed' | 'inApp' | 'none'>('none')
  useEffect(() => {
    installState().then(setInstall)
  }, [])

  return (
    <main className="shell">
      <header className="sign">
        <div className="sign-left">
          <svg className="sign-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path transform="rotate(60 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="currentColor" />
          </svg>
          <div>
            <p className="sign-ko">출발</p>
            <p className="sign-en">DEPARTURES</p>
          </div>
        </div>
        <div className="sign-right">
          <p className="sign-clock">{hhmm(now)}</p>
          <button className="sign-passport" onClick={onPassport}>내 여권 · {passport.name}</button>
        </div>
      </header>

      <section className="board" aria-label="출발 노선">
        <div className="board-row board-head">
          <span>편명</span>
          <span>목적지</span>
          <span className="col-time">도착 예정</span>
          <span className="col-dur">비행 시간</span>
          <span className="col-status">상태</span>
        </div>
        {ROUTES.map((r, i) => {
          const arrive = new Date(now.getTime() + r.minutes * 60_000)
          return (
            <button key={r.flight} className="board-row board-item" onClick={() => onPick(r)}>
              <span className="mono amber"><Flap text={r.flight} delay={i * 60} /></span>
              <span className="dest">
                <span className="mono amber"><Flap text={r.cityEn} delay={i * 60 + 120} /></span>
                <span className="dest-ko">{r.city} · {r.from}→{r.to}</span>
              </span>
              <span className="mono col-time">{hhmm(arrive)}</span>
              <span className="col-dur">{formatDuration(r.minutes)}</span>
              <span className="col-status"><span className="status-go">탑승 가능</span></span>
            </button>
          )
        })}
      </section>

      <div className="board-foot">
        <p>노선을 누르면 발권 창구로 가요. 비행 시간이 곧 집중 시간이에요.</p>
        {(install === 'available' || install === 'installed') && (
          <button
            className="btn-ghost"
            onClick={() => installOrOpen(install).then(() => installState().then(setInstall))}
          >
            {install === 'available' ? '데스크톱 앱으로 설치' : '설치한 앱으로 열기'}
          </button>
        )}
      </div>
    </main>
  )
}
