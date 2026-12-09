import { useId } from 'react'
import { formatDuration } from '../data/routes.ts'
import type { Trip } from '../store.ts'

type Shape = 'circle' | 'oval' | 'rect' | 'octagon' | 'hexagon'

// 도시마다 도장 모양과 잉크 색이 다르다
const LOOK: Record<string, { shape: Shape; ink: string }> = {
  PUS: { shape: 'circle', ink: '#2b4f8c' },
  CJU: { shape: 'oval', ink: '#1f7a6a' },
  FUK: { shape: 'rect', ink: '#6a3d8f' },
  KIX: { shape: 'octagon', ink: '#9a4a1f' },
  PVG: { shape: 'circle', ink: '#a8322a' },
  NRT: { shape: 'rect', ink: '#22386b' },
  TPE: { shape: 'hexagon', ink: '#2f6b3a' },
  DAD: { shape: 'oval', ink: '#b0602a' },
  BKK: { shape: 'octagon', ink: '#7a2f6b' },
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
function stampDate(ms: number) {
  const d = new Date(ms)
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`
}

function seeded(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0
  return Math.abs(h)
}

function Frame({ shape }: { shape: Shape }) {
  switch (shape) {
    case 'circle':
      return (
        <>
          <circle cx="80" cy="80" r="70" />
          <circle cx="80" cy="80" r="62" strokeWidth="1.5" />
        </>
      )
    case 'oval':
      return (
        <>
          <ellipse cx="80" cy="80" rx="76" ry="56" />
          <ellipse cx="80" cy="80" rx="68" ry="48" strokeWidth="1.5" />
        </>
      )
    case 'rect':
      return (
        <>
          <rect x="6" y="26" width="148" height="108" rx="8" />
          <rect x="13" y="33" width="134" height="94" rx="4" strokeWidth="1.5" />
        </>
      )
    case 'octagon':
      return <polygon points="52,8 108,8 152,52 152,108 108,152 52,152 8,108 8,52" />
    case 'hexagon':
      return <polygon points="80,6 148,44 148,116 80,154 12,116 12,44" />
  }
}

export default function Stamp({ trip, fresh = false }: { trip: Trip; fresh?: boolean }) {
  const filterId = useId().replace(/:/g, '')
  const seed = seeded(trip.id)
  const tilt = (seed % 23) - 11
  const arrived = trip.status === 'arrived'
  const look = arrived ? LOOK[trip.to] ?? { shape: 'circle', ink: '#2b4f8c' } : { shape: 'rect' as Shape, ink: '#b8352a' }
  const when = trip.endedAt ?? trip.startedAt

  return (
    <div className={`stamp ${fresh ? 'fresh' : ''}`} style={{ ['--tilt' as string]: `${tilt}deg` }}>
      <svg
        viewBox="0 0 160 160"
        role="img"
        aria-label={
          arrived
            ? `${trip.city} 도착 도장, ${stampDate(when)}, ${formatDuration(trip.flownMinutes ?? trip.minutes)}`
            : `${trip.city}행 회항 도장, ${trip.flownMinutes ?? 0}분 비행`
        }
      >
        <defs>
          {/* 잉크가 고르게 묻지 않은 느낌: 가장자리를 살짝 흔들고 군데군데 빠지게 */}
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed % 97} result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed={(seed % 53) + 3} result="blotch" />
            <feColorMatrix in="blotch" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.55" result="mask" />
            <feComposite in="rough" in2="mask" operator="in" />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`} fill="none" stroke={look.ink} strokeWidth="3" color={look.ink}>
          <Frame shape={look.shape} />
          {arrived ? (
            <g fill={look.ink} stroke="none" textAnchor="middle">
              <text x="80" y="58" className="st-city">{trip.cityEn}</text>
              <text x="80" y="84" className="st-date">{stampDate(when)}</text>
              <text x="80" y="106" className="st-ko">{trip.city} 도착</text>
              <text x="80" y="122" className="st-small">{trip.flownMinutes ?? trip.minutes} MIN</text>
            </g>
          ) : (
            <g fill={look.ink} stroke="none" textAnchor="middle">
              <text x="80" y="62" className="st-city">RETURNED</text>
              <text x="80" y="86" className="st-ko">회항 · {trip.city}행</text>
              <text x="80" y="108" className="st-date">{stampDate(when)}</text>
              <line x1="30" y1="116" x2="130" y2="116" stroke={look.ink} strokeWidth="1.5" />
              <text x="80" y="128" className="st-small">{trip.flownMinutes ?? 0} / {trip.minutes} MIN</text>
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}
