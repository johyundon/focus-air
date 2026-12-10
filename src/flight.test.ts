import { describe, expect, it } from 'vitest'
import { flightProgress, formatClock, headingDeg } from './flight.ts'

const MIN = 60_000
const start = Date.UTC(2026, 11, 7, 11, 0) // 20:00 KST

describe('flightProgress', () => {
  it('제주 50분 비행: 20분 지나면 30분 남는다', () => {
    const p = flightProgress(start, 50, start + 20 * MIN)
    expect(p.remainingMs).toBe(30 * MIN)
    expect(p.ratio).toBeCloseTo(0.4)
    expect(p.done).toBe(false)
  })

  it('탭을 닫았다가 1시간 뒤 다시 열어도 도착으로 처리된다', () => {
    const p = flightProgress(start, 50, start + 60 * MIN)
    expect(p.done).toBe(true)
    expect(p.remainingMs).toBe(0)
    expect(p.ratio).toBe(1)
  })

  it('컴퓨터 시계가 출발보다 앞서 있어도 음수가 되지 않는다', () => {
    const p = flightProgress(start, 50, start - 5 * MIN)
    expect(p.elapsedMs).toBe(0)
    expect(p.remainingMs).toBe(50 * MIN)
  })

  it('확인용 빠르게 감기(60배)에서는 1분에 50분 비행이 끝난다', () => {
    expect(flightProgress(start, 50, start + 49 * 1000, 60).done).toBe(false)
    expect(flightProgress(start, 50, start + 50 * 1000, 60).done).toBe(true)
  })
})

describe('formatClock', () => {
  it('1시간이 안 되면 분:초', () => {
    expect(formatClock(30 * MIN + 5000)).toBe('30:05')
  })
  it('1시간이 넘으면 시:분:초', () => {
    expect(formatClock(2 * 60 * MIN + 19 * MIN + 59_000)).toBe('2:19:59')
  })
  it('남은 1.5초는 2초로 올려서 보여 준다', () => {
    expect(formatClock(1500)).toBe('00:02')
  })
})

describe('headingDeg', () => {
  // 지도는 화면 위쪽이 진행 방향이 되도록 이 값만큼 돌린다.
  // 2026-12-10: 눕힌 화면에서 각도를 재다 보니 이륙 직후 0°→125°→157°→132°…로 흔들렸다.
  it('김포→부산은 첫 순간부터 남동쪽(약 143°)이다', () => {
    expect(headingDeg([126.79, 37.56], [128.94, 35.18])).toBeCloseTo(143.3, 0)
  })

  it('정북은 0°, 정동은 90°, 정서는 270°로 0~360 사이 값이다', () => {
    expect(headingDeg([127, 37], [127, 38])).toBeCloseTo(0, 5)
    expect(headingDeg([127, 0], [128, 0])).toBeCloseTo(90, 5)
    expect(headingDeg([127, 0], [126, 0])).toBeCloseTo(270, 5)
  })
})
