import type { Route } from '../data/routes.ts'
import { formatDuration } from '../data/routes.ts'
import type { Passport } from '../store.ts'
import BoardingPass from './BoardingPass.tsx'

export default function Ticket({
  passport,
  route,
  seat,
  issuedAt,
  onSeat,
  onBoard,
  onBack,
}: {
  passport: Passport
  route: Route
  seat: string | null
  issuedAt: Date
  onSeat: () => void
  onBoard: () => void
  onBack: () => void
}) {
  return (
    <main className="shell counter">
      <button className="link-back" onClick={onBack}>← 전광판</button>
      <p className="eyebrow">{seat ? '탑승 준비 완료' : '발권 창구 · CHECK-IN'}</p>
      <h1 className="counter-title">
        {seat
          ? `${seat} 좌석으로 ${route.city}까지 ${formatDuration(route.minutes)} 날아가요`
          : `${route.city}행 탑승권이 나왔어요`}
      </h1>

      {/* 좌석이 바뀔 때마다 발권기가 새로 뽑아 준다 */}
      <div className="printer" key={seat ?? 'blank'}>
        <div className="printer-slot" aria-hidden="true" />
        <div className="printer-out">
          <BoardingPass passport={passport} route={route} seat={seat} issuedAt={issuedAt} />
        </div>
      </div>

      <div className="counter-actions">
        {seat ? (
          <>
            <button className="btn-ghost" onClick={onSeat}>좌석 바꾸기</button>
            <button className="btn-primary" onClick={onBoard}>탑승하기 · 집중 시작</button>
          </>
        ) : (
          <button className="btn-primary" onClick={onSeat}>좌석 고르기</button>
        )}
      </div>
    </main>
  )
}
