import type { Route } from '../data/routes.ts'
import { formatDuration } from '../data/routes.ts'
import { AIRPORT_CITY } from '../data/airports.ts'
import { gateFor, seatKind } from '../data/seats.ts'
import type { Passport } from '../store.ts'

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

// 바코드: 편명·좌석으로 굵기가 정해지는 막대들
function Barcode({ seed }: { seed: string }) {
  const bars: number[] = []
  for (let i = 0; i < 46; i++) bars.push(((seed.charCodeAt(i % seed.length) * (i + 7)) % 3) + 1)
  const total = bars.reduce((a, b) => a + b, 0)
  let x = 0
  return (
    <svg className="barcode" viewBox={`0 0 ${total} 40`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((w, i) => {
        const rect = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="40" /> : null
        x += w
        return rect
      })}
    </svg>
  )
}

export default function BoardingPass({
  passport,
  route,
  seat,
  issuedAt,
}: {
  passport: Passport
  route: Route
  seat: string | null
  issuedAt: Date
}) {
  const arrive = new Date(issuedAt.getTime() + route.minutes * 60_000)
  const gate = gateFor(route.flight)

  return (
    <article className="pass" aria-label="탑승권">
      <div className="pass-main">
        <header className="pass-head">
          <span className="pass-airline">집중 항공 <b>FOCUS AIR</b></span>
          <span className="pass-kind">탑승권 BOARDING PASS</span>
        </header>

        <div className="pass-route">
          <div>
            <p className="pass-code">{route.from}</p>
            <p className="pass-city">{AIRPORT_CITY[route.from]}</p>
          </div>
          <div className="pass-line" aria-hidden="true">
            <span>{formatDuration(route.minutes)}</span>
          </div>
          <div className="pass-to">
            <p className="pass-code">{route.to}</p>
            <p className="pass-city">{AIRPORT_CITY[route.to]}</p>
          </div>
        </div>

        <dl className="pass-grid">
          <div><dt>성명 NAME</dt><dd>{passport.name}</dd></div>
          <div><dt>편명 FLIGHT</dt><dd>{route.flight}</dd></div>
          <div><dt>탑승 BOARDING</dt><dd>{hhmm(issuedAt)}</dd></div>
          <div><dt>도착 ARRIVAL</dt><dd>{hhmm(arrive)}</dd></div>
          <div><dt>게이트 GATE</dt><dd>{gate}</dd></div>
          <div className={seat ? 'pass-seat' : 'pass-seat empty'}>
            <dt>좌석 SEAT</dt>
            <dd>{seat ?? '— —'}</dd>
          </div>
        </dl>
      </div>

      <div className="pass-stub">
        <p className="stub-label">FLIGHT</p>
        <p className="stub-value">{route.flight}</p>
        <p className="stub-label">SEAT</p>
        <p className="stub-value">{seat ?? '—'}</p>
        {seat && <p className="stub-kind">{seatKind(seat.slice(-1))}석</p>}
        <Barcode seed={`${route.flight}${seat ?? ''}${passport.number}`} />
        <p className="stub-no">{passport.number}</p>
      </div>
    </article>
  )
}
