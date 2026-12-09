# 집중 항공 · Focus Air ✈️

여행처럼 떠나는 집중 타이머예요.

👉 **바로 써 보기: https://johyundon.github.io/focus-air/**

탑승권을 뽑고, 좌석을 고르고, 비행하는 동안 집중하고, 도착하면 여권에 도장을 받아요.

비행 시간은 실제 노선 시간과 같아요. 김포→부산은 45분, 인천→도쿄는 2시간 20분이에요.

```
출발 전광판 → 탑승권 발권 → 좌석 고르기 → 비행(집중) → 도착 → 여권 도장
                                        └ 중간에 그만두면 회항(RETURNED 도장)
```

## 화면

| 출발 전광판 | 탑승권 |
|---|---|
| ![출발 전광판](docs/screenshots/1-board.jpg) | ![탑승권](docs/screenshots/2-ticket.jpg) |

| 이륙 (인천공항 위) | 순항 (동해 위, 바다 밑 지형) |
|---|---|
| ![이륙](docs/screenshots/3-flight-takeoff.jpg) | ![순항](docs/screenshots/3-flight-sea.jpg) |

| 도착 | 내 여권 |
|---|---|
| ![도착](docs/screenshots/4-landed.jpg) | ![여권](docs/screenshots/5-passport.jpg) |

<img src="docs/screenshots/6-mobile-flight.jpg" alt="휴대폰 비행 화면" width="260">

## 무엇을 할 수 있나요

- **출발 전광판**: 부산·제주·후쿠오카·오사카·상하이·도쿄·타이베이·다낭·방콕, 9개 노선 중 하나를 골라요.
- **탑승권 발권**: 발권기에서 탑승권이 덜컥덜컥 뽑혀 나와요. 좌석을 고르면 좌석 번호가 도장처럼 찍혀요.
- **좌석 고르기**: 비행기 좌석표에서 창가·통로 자리를 골라요.
- **비행 = 집중 시간**
  - 기내 화면처럼 지도가 비행기를 따라가요. 출발 공항에서 이륙해서 항로를 따라 도착 공항에 내려요.
  - 처음 30초는 이륙해요. 지도가 점점 멀어지며 고도가 올라가요.
  - 마지막 45초는 착륙해요. 다시 지도가 가까워져요.
  - 고도, 속도, 남은 거리를 실시간으로 보여 줘요.
- **회항**: 중간에 그만두면 회항으로 기록되고, 여권에 빨간 RETURNED 도장이 찍혀요.
- **여권**: 이름을 넣은 여권에 다녀온 도시 도장이 모여요. 총 비행 시간도 보여 줘요.
- **크롬 앱**: 크롬에서 앱으로 설치할 수 있어요. 도착하면 알림이 오고, Dock 아이콘에 남은 분이 떠요.
- **로그인 없음**: 기록은 내 브라우저(localStorage)에만 저장돼요.

## 실행하기

```bash
npm install
npm run dev
```

크롬 앱처럼 쓰려면 아래 명령으로 빌드한 뒤 열어요. 주소창 오른쪽의 설치 버튼을 누르면 앱으로 설치돼요.

```bash
npm run app
```

`http://localhost:5181`에서 열려요.

개발 서버에서는 주소 끝에 `?speed=60`을 붙이면 60배 빠르게 날아서, 확인하기 편해요.

```bash
npm test
```

## 만든 재료

- React 19, TypeScript, Vite, Vitest
- [MapLibre GL JS](https://maplibre.org): 지도를 3D로 눕혀 그리는 부품
- [d3-geo](https://d3js.org/d3-geo): 두 공항 사이의 가장 짧은 하늘길 계산

## 지도 출처

비행 지도는 인터넷이 연결돼 있어야 보여요. 지도가 없어도 타이머는 그대로 돌아가요.

- 지도: [OpenFreeMap](https://openfreemap.org) · © [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자
- 지형·바다 깊이: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen)

## 폴더

```
src/
  App.tsx            화면 전환
  flight.ts          남은 시간 계산
  store.ts           여권·비행 기록 저장
  data/              노선, 공항 위치, 좌석
  screens/
    Board.tsx        출발 전광판
    Ticket.tsx       탑승권 발권
    SeatMap.tsx      좌석 고르기
    Flight.tsx       비행(집중) 화면
    FlightMap.tsx    비행기를 따라가는 지도
    Landed.tsx       도착
    PassportBook.tsx 여권
public/
  manifest.webmanifest, sw.js   크롬 앱 설치·오프라인
```
