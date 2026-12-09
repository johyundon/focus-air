import { useState } from 'react'
import { formatDuration } from '../data/routes.ts'
import { STAMPS_PER_PAGE, loadTrips, passportStats, stampPages, type Passport } from '../store.ts'
import Stamp from './Stamp.tsx'

const ymd = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

// 여권 맨 아래 기계 판독 줄 흉내
function mrz(p: Passport) {
  const name = p.name.replace(/[^A-Z ]/g, '').trim().replace(/\s+/g, '<') || 'TRAVELER'
  const line1 = `P<FCS${name}`.padEnd(44, '<').slice(0, 44)
  const line2 = `${p.number}<0FCS${p.issuedAt.slice(2, 10).replace(/-/g, '')}`.padEnd(44, '<').slice(0, 44)
  return [line1, line2]
}

export default function PassportBook({
  passport,
  freshId,
  onBack,
}: {
  passport: Passport
  freshId: string | null
  onBack: () => void
}) {
  const [trips] = useState(() => loadTrips())
  const stats = passportStats(trips)
  const pages = stampPages(trips)
  // 쪽 0 = 신원 면, 쪽 1부터 도장 쪽. 두 쪽씩 펼쳐 본다.
  const totalPages = pages.length + 1
  const spreads = Math.ceil(totalPages / 2)
  const freshIndex = freshId ? trips.findIndex((t) => t.id === freshId) : -1
  const freshPage = freshIndex >= 0 ? Math.floor(freshIndex / STAMPS_PER_PAGE) + 1 : 0
  const [spread, setSpread] = useState(() => Math.floor((freshIndex >= 0 ? freshPage : totalPages - 1) / 2))

  const renderPage = (n: number) => {
    if (n === 0) {
      return (
        <div className="pp-page pp-data" key="data">
          <p className="pp-head">여권 PASSPORT <span>집중 항공 FOCUS AIR</span></p>
          <div className="pp-id">
            <div className="pp-photo" aria-hidden="true">
              <span>{passport.name.slice(0, 1)}</span>
            </div>
            <dl>
              <div><dt>성명 / Name</dt><dd>{passport.name}</dd></div>
              <div><dt>여권 번호 / Passport No.</dt><dd className="mono">{passport.number}</dd></div>
              <div><dt>발급일 / Date of issue</dt><dd className="mono">{ymd(passport.issuedAt)}</dd></div>
            </dl>
          </div>
          <dl className="pp-stats">
            <div><dt>총 비행 시간</dt><dd>{formatDuration(stats.totalMinutes)}</dd></div>
            <div><dt>도착</dt><dd>{stats.arrived}번</dd></div>
            <div><dt>회항</dt><dd>{stats.diverted}번</dd></div>
          </dl>
          <div className="pp-mrz mono" aria-hidden="true">
            {mrz(passport).map((l) => <p key={l}>{l}</p>)}
          </div>
        </div>
      )
    }
    const list = pages[n - 1]
    if (!list) return <div className="pp-page pp-blank" key={`blank-${n}`} />
    return (
      <div className="pp-page pp-visas" key={`p-${n}`}>
        <p className="pp-head">사증 VISAS <span className="mono">{String(n).padStart(2, '0')}</span></p>
        <div className="pp-stamps">
          {list.map((t) => (
            <Stamp key={t.id} trip={t} fresh={t.id === freshId} />
          ))}
          {list.length === 0 && n === pages.length && (
            <p className="pp-empty">
              {trips.length === 0 ? '아직 도장이 없어요. 첫 비행을 떠나 보세요.' : '다음 도장 자리예요.'}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <main className="shell passport-view">
      <button className="link-back" onClick={onBack}>← 전광판</button>
      <p className="eyebrow">내 여권</p>
      <h1 className="counter-title">
        {freshIndex >= 0
          ? trips[freshIndex].status === 'arrived'
            ? `${trips[freshIndex].city} 도착 도장이 찍혔어요`
            : `회항 도장이 찍혔어요`
          : `지금까지 ${formatDuration(stats.totalMinutes)} 날았어요`}
      </h1>

      <div className="pp-book">
        {renderPage(spread * 2)}
        {renderPage(spread * 2 + 1)}
      </div>

      <nav className="pp-nav" aria-label="여권 넘기기">
        <button className="btn-ghost" disabled={spread === 0} onClick={() => setSpread(spread - 1)}>← 앞 장</button>
        <span className="mono">{spread + 1} / {spreads}</span>
        <button className="btn-ghost" disabled={spread >= spreads - 1} onClick={() => setSpread(spread + 1)}>다음 장 →</button>
      </nav>
    </main>
  )
}
