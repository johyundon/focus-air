// 브라우저 저장 공간(localStorage)에 내 여권과 여행 기록을 둔다.
// 클로드 앱에 올린 뒤에는 cloud.ts가 같은 내용을 클로드 서버에도 저장해,
// 브라우저와 설치한 앱이 같은 여권을 보게 한다.
export type Passport = {
  name: string
  number: string
  issuedAt: string // ISO 날짜
}

const PASSPORT_KEY = 'focus-air:passport'
const SAVED_AT_KEY = 'focus-air:savedAt'

// 저장 공간이 막힌 곳에서도 화면은 돌아가게: 실패하면 이번 방문 동안만 메모리에 둔다.
const memory = new Map<string, string>()
function getItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}
function setItem(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    if (value === null) memory.delete(key)
    else memory.set(key, value)
  }
}

const listeners = new Set<() => void>()
export function onLocalChange(fn: () => void) {
  listeners.add(fn)
}
function changed() {
  setItem(SAVED_AT_KEY, String(Date.now()))
  listeners.forEach((fn) => fn())
}

export type Snapshot = {
  passport: Passport | null
  active: Trip | null
  trips: Trip[]
  savedAt: number
}

export function snapshot(): Snapshot {
  return {
    passport: loadPassport(),
    active: loadActiveTrip(),
    trips: loadTrips(),
    savedAt: Number(getItem(SAVED_AT_KEY)) || 0,
  }
}

// 서버에서 받은 내용으로 이 브라우저의 기록을 바꾼다(알림은 보내지 않는다).
export function applySnapshot(s: Snapshot) {
  setItem(PASSPORT_KEY, s.passport ? JSON.stringify(s.passport) : null)
  setItem(ACTIVE_KEY, s.active ? JSON.stringify(s.active) : null)
  setItem(TRIPS_KEY, JSON.stringify(s.trips ?? []))
  setItem(SAVED_AT_KEY, String(s.savedAt))
}

export function loadPassport(): Passport | null {
  return readJson<Passport | null>(PASSPORT_KEY, null)
}

export function createPassport(name: string): Passport {
  const digits = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('')
  const passport: Passport = {
    name: name.trim().toUpperCase(),
    number: `M${digits}`,
    issuedAt: new Date().toISOString(),
  }
  setItem(PASSPORT_KEY, JSON.stringify(passport))
  changed()
  return passport
}

// ---------- 여행 기록 ----------
export type TripStatus = 'flying' | 'arrived' | 'diverted'

export type Trip = {
  id: string
  flight: string
  from: string
  to: string
  city: string
  cityEn: string
  minutes: number // 예정 비행 시간
  seat: string
  startedAt: number
  status: TripStatus
  endedAt?: number
  flownMinutes?: number // 실제로 집중한 분
}

const ACTIVE_KEY = 'focus-air:active'
const TRIPS_KEY = 'focus-air:trips'

function readJson<T>(key: string, fallback: T): T {
  const raw = getItem(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function loadActiveTrip(): Trip | null {
  return readJson<Trip | null>(ACTIVE_KEY, null)
}

export function loadTrips(): Trip[] {
  return readJson<Trip[]>(TRIPS_KEY, [])
}

export function startTrip(trip: Omit<Trip, 'id' | 'status' | 'startedAt'>): Trip {
  const active: Trip = { ...trip, id: crypto.randomUUID(), status: 'flying', startedAt: Date.now() }
  setItem(ACTIVE_KEY, JSON.stringify(active))
  changed()
  return active
}

export function endTrip(trip: Trip, status: 'arrived' | 'diverted', flownMinutes: number): Trip {
  const done: Trip = { ...trip, status, endedAt: Date.now(), flownMinutes }
  // 같은 비행이 두 번 기록되지 않게: 진행 중인 비행이 이 비행일 때만 기록한다.
  if (loadActiveTrip()?.id !== trip.id) return done
  setItem(TRIPS_KEY, JSON.stringify([...loadTrips(), done]))
  setItem(ACTIVE_KEY, null)
  changed()
  return done
}

export function passportStats(trips: Trip[]) {
  return {
    totalMinutes: trips.reduce((sum, t) => sum + (t.flownMinutes ?? 0), 0),
    arrived: trips.filter((t) => t.status === 'arrived').length,
    diverted: trips.filter((t) => t.status === 'diverted').length,
  }
}

// 여권 쪽 나누기: 첫 장은 신원 면, 그 뒤로 한 쪽에 도장 6개씩
export const STAMPS_PER_PAGE = 6
export function stampPages(trips: Trip[]): Trip[][] {
  const pages: Trip[][] = []
  for (let i = 0; i < trips.length; i += STAMPS_PER_PAGE) pages.push(trips.slice(i, i + STAMPS_PER_PAGE))
  if (pages.length === 0 || pages[pages.length - 1].length === STAMPS_PER_PAGE) pages.push([])
  return pages
}
