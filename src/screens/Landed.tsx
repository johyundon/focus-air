import { formatDuration } from '../data/routes.ts'
import { AIRPORT_CITY, homeWithRo } from '../data/airports.ts'
import type { Trip } from '../store.ts'
import Stamp from './Stamp.tsx'

export default function Landed({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const arrived = trip.status === 'arrived'
  const home = AIRPORT_CITY[trip.from].split('/').pop() ?? trip.from
  const ro = homeWithRo(trip.from).slice(home.length)

  return (
    <main className={`shell landed ${arrived ? 'ok' : 'back'}`}>
      <div className="landed-text">
      <p className="eyebrow">{arrived ? '도착 ARRIVED' : '회항 RETURNED'}</p>
      <h1 className="landed-title">
        {arrived ? (
          <>
            <span className="landed-city">{trip.city}</span>에 도착했어요
          </>
        ) : (
          <>
            <span className="landed-city">{home}</span>{ro} 회항했어요
          </>
        )}
      </h1>
      <p className="landed-sub">
        {arrived
          ? `${formatDuration(trip.minutes)} 동안 한 번도 내리지 않고 집중했어요.`
          : (trip.flownMinutes ?? 0) < 1
            ? `${trip.city}행 ${formatDuration(trip.minutes)} 비행에서 이륙하자마자 돌아왔어요. 다음엔 끝까지 가 봐요.`
            : `${trip.city}행 ${formatDuration(trip.minutes)} 중 ${formatDuration(trip.flownMinutes ?? 0)}을 날았어요. 다음엔 끝까지 가 봐요.`}
      </p>

      <dl className="landed-log">
        <div><dt>편명</dt><dd className="mono">{trip.flight}</dd></div>
        <div><dt>구간</dt><dd className="mono">{trip.from} → {arrived ? trip.to : trip.from}</dd></div>
        <div><dt>좌석</dt><dd className="mono">{trip.seat}</dd></div>
        <div><dt>집중한 시간</dt><dd>{formatDuration(trip.flownMinutes ?? 0)}</dd></div>
      </dl>

      <button className="btn-primary" onClick={onDone}>여권에 도장 받으러 가기</button>
      </div>
      <div className="landed-stamp" aria-hidden="true">
        <Stamp trip={trip} fresh />
      </div>
    </main>
  )
}
