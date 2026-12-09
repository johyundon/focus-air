export const AIRPORT_CITY: Record<string, string> = {
  GMP: '서울/김포',
  ICN: '서울/인천',
  PUS: '부산/김해',
  CJU: '제주',
  FUK: '후쿠오카',
  KIX: '오사카/간사이',
  PVG: '상하이/푸둥',
  NRT: '도쿄/나리타',
  TPE: '타이베이',
  DAD: '다낭',
  BKK: '방콕',
}

// 출발 도시 이름에 맞는 "로/으로": 김포로, 인천으로
export function homeWithRo(from: string): string {
  const name = AIRPORT_CITY[from].split('/').pop() ?? from
  const code = name.charCodeAt(name.length - 1) - 0xac00
  const jong = code >= 0 && code < 11172 ? code % 28 : 0
  return `${name}${jong === 0 || jong === 8 ? '로' : '으로'}`
}

// 공항 위치 [경도, 위도]: 비행 지도에서 항로를 그릴 때 쓴다
export const AIRPORT_LONLAT: Record<string, [number, number]> = {
  GMP: [126.79, 37.56],
  ICN: [126.44, 37.46],
  PUS: [128.94, 35.18],
  CJU: [126.49, 33.51],
  FUK: [130.45, 33.59],
  KIX: [135.23, 34.43],
  PVG: [121.81, 31.14],
  NRT: [140.39, 35.77],
  TPE: [121.23, 25.08],
  DAD: [108.2, 16.04],
  BKK: [100.75, 13.69],
}

