import { useEffect, useState } from 'react'
import { homeWithRo } from '../data/airports.ts'
import { SPEED, flightProgress, formatClock } from '../flight.ts'
import type { Trip } from '../store.ts'
import { setBadge } from '../claude.ts'
import FlightMap from './FlightMap.tsx'

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export default function Flight({
  trip,
  onArrive,
  onDivert,
}: {
  trip: Trip
  onArrive: () => void
  onDivert: (flownMinutes: number) => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const [asking, setAsking] = useState(false)
  const p = flightProgress(trip.startedAt, trip.minutes, now, SPEED)
  const flownMinutes = Math.floor(p.elapsedMs / 60_000)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (p.done) onArrive()
  }, [p.done, onArrive])

  const leftMinutes = Math.ceil(p.remainingMs / 60_000)
  useEffect(() => {
    setBadge(`${leftMinutes}분`)
  }, [leftMinutes])
  useEffect(() => () => void setBadge(''), [])

  // 탭 제목은 비행하는 동안 바뀌지 않게 둔다(매초 바뀌면 눈에 거슬린다)
  useEffect(() => {
    document.title = `${trip.city}행 비행 중 · 집중 항공`
    return () => {
      document.title = '집중 항공 · Focus Air'
    }
  }, [trip.city])

  const arrive = new Date(trip.startedAt + (trip.minutes * 60_000) / SPEED)

  return (
    <main className="flight">
      <header className="flight-strip">
        <span className="mono">{trip.flight}</span>
        <span className="mono">{trip.from} → {trip.to}</span>
        <span>좌석 <b className="mono">{trip.seat}</b></span>
        {SPEED !== 1 && <span className="speed-tag">확인용 ×{SPEED}</span>}
      </header>

      <section className="flight-main">
        <p className="flight-label">{trip.city} 도착까지</p>
        <p className="flight-clock mono" aria-live="off">{formatClock(p.remainingMs)}</p>
        <p className="flight-eta">도착 예정 <b className="mono">{hhmm(arrive)}</b> · 지금까지 {flownMinutes}분 집중</p>
      </section>

      <section className="flight-stage">
        {p.elapsedMs < 20_000 && <p className="takeoff-tag">이륙합니다</p>}
        <FlightMap from={trip.from} to={trip.to} startedAt={trip.startedAt} minutes={trip.minutes} />
      </section>

      <footer className="flight-foot">
        <p>창밖은 구름뿐이에요. 도착할 때까지 하던 일에 집중해요.</p>
        <button className="btn-divert" onClick={() => setAsking(true)}>회항하기</button>
      </footer>

      {asking && (
        <div className="dialog-back" role="dialog" aria-modal="true" aria-labelledby="divert-title">
          <div className="dialog">
            <p className="eyebrow">기장 안내 방송</p>
            <h2 id="divert-title">정말 {homeWithRo(trip.from)} 회항할까요?</h2>
            <p>
              지금까지 {flownMinutes}분 날았어요. 회항하면 {trip.city}에 가지 못하고 여권에 회항 도장이 찍혀요.
            </p>
            <div className="dialog-actions">
              <button className="btn-ghost" onClick={() => onDivert(flownMinutes)}>회항하기</button>
              <button className="btn-primary" autoFocus onClick={() => setAsking(false)}>계속 비행할게요</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
