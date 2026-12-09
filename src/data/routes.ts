// 실제 비행 시간(이륙~착륙)에 가깝게 맞춘 노선. 집중 시간 = 비행 시간.
export type Route = {
  flight: string
  from: string
  to: string
  city: string
  cityEn: string
  minutes: number
}

export const ROUTES: Route[] = [
  { flight: 'FA 101', from: 'GMP', to: 'PUS', city: '부산', cityEn: 'BUSAN', minutes: 45 },
  { flight: 'FA 103', from: 'GMP', to: 'CJU', city: '제주', cityEn: 'JEJU', minutes: 50 },
  { flight: 'FA 201', from: 'ICN', to: 'FUK', city: '후쿠오카', cityEn: 'FUKUOKA', minutes: 80 },
  { flight: 'FA 205', from: 'ICN', to: 'KIX', city: '오사카', cityEn: 'OSAKA', minutes: 100 },
  { flight: 'FA 301', from: 'ICN', to: 'PVG', city: '상하이', cityEn: 'SHANGHAI', minutes: 110 },
  { flight: 'FA 207', from: 'ICN', to: 'NRT', city: '도쿄', cityEn: 'TOKYO', minutes: 140 },
  { flight: 'FA 401', from: 'ICN', to: 'TPE', city: '타이베이', cityEn: 'TAIPEI', minutes: 150 },
  { flight: 'FA 501', from: 'ICN', to: 'DAD', city: '다낭', cityEn: 'DA NANG', minutes: 270 },
  { flight: 'FA 503', from: 'ICN', to: 'BKK', city: '방콕', cityEn: 'BANGKOK', minutes: 330 },
]

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}분`
  if (m === 0) return `${h}시간`
  return `${h}시간 ${m}분`
}
