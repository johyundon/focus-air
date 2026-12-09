import { describe, expect, it } from 'vitest'
import { passportStats, stampPages, type Trip } from './store.ts'

const trip = (status: Trip['status'], flownMinutes: number, i = 0): Trip => ({
  id: `t${i}`, flight: 'FA 103', from: 'GMP', to: 'CJU', city: '제주', cityEn: 'JEJU',
  minutes: 50, seat: '12A', startedAt: 0, status, flownMinutes,
})

describe('passportStats', () => {
  it('도착 50분 + 회항 22분 = 총 72분, 도착 1번, 회항 1번', () => {
    expect(passportStats([trip('arrived', 50), trip('diverted', 22)])).toEqual({ totalMinutes: 72, arrived: 1, diverted: 1 })
  })
})

describe('stampPages', () => {
  it('기록이 없으면 빈 도장 쪽 하나', () => {
    expect(stampPages([])).toEqual([[]])
  })
  it('도장 7개면 6개 + 1개 두 쪽', () => {
    const pages = stampPages(Array.from({ length: 7 }, (_, i) => trip('arrived', 50, i)))
    expect(pages.map((p) => p.length)).toEqual([6, 1])
  })
  it('딱 6개로 쪽이 꽉 차면 다음 도장 자리로 빈 쪽을 하나 더 둔다', () => {
    const pages = stampPages(Array.from({ length: 6 }, (_, i) => trip('arrived', 50, i)))
    expect(pages.map((p) => p.length)).toEqual([6, 0])
  })
})
