import { useMemo, useState, type CSSProperties } from 'react'
import type { Route } from '../data/routes.ts'
import { LETTERS, ROWS, seatKind, takenSeats } from '../data/seats.ts'

// A·B·C 다음에 통로 한 칸을 비운다: A=1 B=2 C=3 (통로 4) D=5 E=6 F=7
const lane = (i: number) => (i < 3 ? i + 1 : i + 2)

export default function SeatMap({
  route,
  initial,
  onPick,
  onBack,
}: {
  route: Route
  initial: string | null
  onPick: (seat: string) => void
  onBack: () => void
}) {
  const [chosen, setChosen] = useState<string | null>(initial)
  const taken = useMemo(() => {
    const t = takenSeats(route.flight, new Date().toDateString())
    if (initial) t.delete(initial)
    return t
  }, [route.flight, initial])
  const rows = Array.from({ length: ROWS }, (_, i) => i + 1)

  return (
    <main className="shell seats">
      <button className="link-back" onClick={onBack}>← 탑승권</button>
      <p className="eyebrow">좌석 선택 · {route.flight} {route.city}행</p>
      <h1 className="counter-title">어디 앉아서 집중할까요?</h1>

      <div className="cabin-wrap">
        <div className="cabin" role="grid" aria-label="좌석 배치도">
          <div className="cabin-nose" aria-hidden="true">
            <span>앞</span>
          </div>
          <div className="cabin-body">
            {LETTERS.map((letter, li) => (
              <span key={letter} className="cabin-letter" style={{ '--l': lane(li) } as CSSProperties} aria-hidden="true">
                {letter}
              </span>
            ))}
            {rows.map((row) => (
              <span key={row} className="cabin-rownum" style={{ '--r': row } as CSSProperties} aria-hidden="true">
                {row}
              </span>
            ))}
            {rows.map((row) => (
              <div key={row} className="cabin-row" role="row">
                {LETTERS.map((letter, li) => {
                  const id = `${row}${letter}`
                  const isTaken = taken.has(id)
                  const isChosen = chosen === id
                  return (
                    <button
                      key={id}
                      role="gridcell"
                      style={{ '--r': row, '--l': lane(li) } as CSSProperties}
                      className={`seat ${isTaken ? 'taken' : ''} ${isChosen ? 'chosen' : ''}`}
                      disabled={isTaken}
                      aria-label={`${id} ${seatKind(letter)}석${isTaken ? ' 이미 찬 좌석' : ''}`}
                      aria-pressed={isChosen}
                      onClick={() => setChosen(id)}
                    >
                      {isChosen ? letter : ''}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="seat-legend" aria-hidden="true">
        <span><i className="seat sample" /> 빈 좌석</span>
        <span><i className="seat sample taken" /> 이미 찬 좌석</span>
        <span><i className="seat sample chosen" /> 내 좌석</span>
      </div>

      <div className="seat-bar">
        <p>
          {chosen ? (
            <>
              <b className="mono">{chosen}</b> · {seatKind(chosen.slice(-1))}석
            </>
          ) : (
            '빈 좌석을 하나 눌러 주세요'
          )}
        </p>
        <button className="btn-primary" disabled={!chosen} onClick={() => chosen && onPick(chosen)}>
          이 좌석으로 할게요
        </button>
      </div>
    </main>
  )
}
