// 남은 시간은 "출발한 시각"을 기준으로 매번 다시 계산한다.
// 그래서 탭을 바꾸거나 노트북을 덮었다 열어도 시간이 밀리지 않는다.
export type Progress = {
  elapsedMs: number
  remainingMs: number
  ratio: number
  done: boolean
}

export function flightProgress(startedAt: number, minutes: number, now: number, speed = 1): Progress {
  const totalMs = minutes * 60_000
  const elapsedMs = Math.min(totalMs, Math.max(0, (now - startedAt) * speed))
  const remainingMs = totalMs - elapsedMs
  return { elapsedMs, remainingMs, ratio: totalMs === 0 ? 1 : elapsedMs / totalMs, done: remainingMs <= 0 }
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

// 확인용 빠르게 감기: 개발 서버에서 주소 끝에 ?speed=60 을 붙일 때만 켜진다. 실제 배포 화면에는 없다.
export const SPEED: number = (() => {
  if (!import.meta.env.DEV || typeof location === 'undefined') return 1
  const n = Number(new URLSearchParams(location.search).get('speed'))
  return n > 0 ? n : 1
})()

// 한 지점에서 다른 지점으로 가는 방향(나침반 각도, 북=0°, 동=90°). 지도를 이만큼 돌리면 진행 방향이 화면 위쪽이 된다.
// 눕힌 지도 화면에서 각도를 재면 실제보다 크게 재져서 지도가 좌우로 흔들리므로, 위도·경도로 바로 계산한다.
export function headingDeg([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const rad = Math.PI / 180
  const dLon = (lon2 - lon1) * rad
  const y = Math.sin(dLon) * Math.cos(lat2 * rad)
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos(dLon)
  return ((Math.atan2(y, x) / rad) + 360) % 360
}
