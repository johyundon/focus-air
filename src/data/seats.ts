// 좌석 배치: 20열 × A~F (3-3 배치). 이미 찬 좌석은 편명+날짜로 정해서 다시 열어도 같게 보인다.
export const ROWS = 20
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const

export function seatKind(letter: string): '창가' | '가운데' | '통로' {
  if (letter === 'A' || letter === 'F') return '창가'
  if (letter === 'C' || letter === 'D') return '통로'
  return '가운데'
}

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function takenSeats(flight: string, day: string): Set<string> {
  const taken = new Set<string>()
  for (let row = 1; row <= ROWS; row++) {
    for (const letter of LETTERS) {
      const id = `${row}${letter}`
      if (hash(`${flight}|${day}|${id}`) % 100 < 42) taken.add(id)
    }
  }
  return taken
}

export function gateFor(flight: string): string {
  const n = hash(flight)
  return `${String.fromCharCode(65 + (n % 4))}${(n % 27) + 1}`
}
