// 비행 화면의 지도. 기내 화면처럼 카메라가 비행기를 따라간다.
// - 지도: OpenFreeMap(오픈스트리트맵 자료, 무료·키 없음)을 MapLibre로 그리고, 앱의 밤 색으로 다시 칠한다.
// - 비행기는 늘 앞(위)을 보고, 아래 지도가 항로를 따라 흘러간다. 지도는 비스듬히 눕혀 창밖을 내려다보는 느낌을 준다.
// - 이륙: 공항 가까이 확대된 지도에서 시작해 고도를 올리며 멀어진다. 착륙: 도착이 가까워지면 다시 가까워진다.
// - 인터넷이 없으면 지도 그림 없이 남색 바탕과 항로만 보인다.
import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// 지도 부품의 보조 작업 파일을 앱과 함께 묶어 두고, 그 주소를 알려 준다
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { geoInterpolate } from 'd3-geo'
import { AIRPORT_LONLAT } from '../data/airports.ts'
import { SPEED, flightProgress, headingDeg } from '../flight.ts'

maplibregl.setWorkerUrl(workerUrl)

const STYLE = 'https://tiles.openfreemap.org/styles/positron'
const Z_GROUND = 14.5 // 활주로 위: 크게 확대
const Z_CRUISE = 13 // 순항: 비행기가 1초에 120m쯤 가도 땅이 아래로 흘러가는 게 보일 만큼 가깝게
const PITCH = 58 // 지도를 눕히는 정도
const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

const PLANE_D =
  'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z'

// 밝은 기본 지도를 앱의 밤 색으로 다시 칠하고, 복잡한 길 이름·표지판은 숨긴다
function paintNight(map: maplibregl.Map) {
  const hide = /highway-name|shield|label_other|label_village|waterway_line_label|building|road_pier|railway/
  for (const l of map.getStyle().layers) {
    const set = (k: string, v: string | number) => map.setPaintProperty(l.id, k as keyof maplibregl.AllPaintProperties, v)
    if (hide.test(l.id)) {
      map.setLayoutProperty(l.id, 'visibility', 'none')
      continue
    }
    if (l.type === 'background') set('background-color', '#1b3157')
    else if (l.type === 'raster') {
      set('raster-saturation', -0.6)
      set('raster-brightness-max', 0.35)
      set('raster-opacity', 0.55)
    } else if (l.type === 'fill') {
      if (l.id === 'water') set('fill-color', '#0b1a33')
      else if (l.id.startsWith('aeroway')) set('fill-color', '#2b4a7a')
      else {
        set('fill-color', '#1f3a66')
        set('fill-opacity', 0.35)
      }
    } else if (l.type === 'line') {
      if (l.id === 'waterway') set('line-color', '#0b1a33')
      else if (l.id.startsWith('boundary')) {
        set('line-color', '#7f9fd0')
        set('line-opacity', 0.45)
      } else if (l.id.startsWith('aeroway')) set('line-color', '#c9a24a')
      else {
        set('line-color', '#3d64a0')
        set('line-opacity', 0.7)
      }
    } else if (l.type === 'symbol') {
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ko'], ['get', 'name']])
      set('text-color', l.id.startsWith('water') ? '#5f7fae' : '#c9d6ea')
      set('text-halo-color', '#0b1a33')
      set('text-halo-width', 1.4)
    }
  }
}

// 바다 위에서도 볼거리가 있게: 공개 지형 자료(바다 깊이 포함)로 깊이에 따라 바다 색을 달리하고,
// 바다 밑 산·골짜기에 그림자를 넣고, 옅은 경위선(가로세로 눈금)을 깐다. 모두 지도와 함께 흘러간다.
// 지형 자료: AWS Terrain Tiles(Mapzen, 공개 자료)
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
function addSeaFloor(map: maplibregl.Map) {
  const before = 'waterway'
  map.addSource('dem', { type: 'raster-dem', tiles: [DEM], encoding: 'terrarium', tileSize: 256, maxzoom: 10 })
  map.addLayer(
    {
      id: 'sea-depth',
      type: 'color-relief',
      source: 'dem',
      paint: {
        'color-relief-color': [
          'interpolate', ['linear'], ['elevation'],
          -7000, '#020713', -4000, '#051229', -2000, '#08193a', -600, '#0d2550', -120, '#15356b', -10, '#1d4580',
          0, 'rgba(0,0,0,0)',
        ],
      },
    },
    before,
  )
  map.addLayer(
    {
      id: 'sea-shade',
      type: 'hillshade',
      source: 'dem',
      paint: {
        'hillshade-exaggeration': 0.55,
        'hillshade-shadow-color': '#01060f',
        'hillshade-highlight-color': '#4f7fc0',
        'hillshade-accent-color': '#0a1a38',
      },
    },
    before,
  )
  // 물결: 가까이 본 바다는 한 가지 색뿐이라 움직여도 티가 안 난다. 물 위에 잔물결 무늬를 깔면
  // 무늬가 땅에 붙어 함께 흘러가서, 바다 위에서도 나아가는 게 보인다.
  map.addImage('waves', wavePattern(), { pixelRatio: 2 })
  map.addLayer(
    {
      id: 'sea-waves',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      filter: map.getFilter('water') ?? true,
      paint: { 'fill-pattern': 'waves', 'fill-opacity': 0.55 },
    },
    before,
  )
  const grid: GeoJSON.Feature[] = []
  for (let lon = 90; lon <= 150; lon += 2) grid.push(line(Array.from({ length: 31 }, (_, i) => [lon, -5 + i * 2] as [number, number])))
  for (let lat = -4; lat <= 54; lat += 2) grid.push(line(Array.from({ length: 31 }, (_, i) => [90 + i * 2, lat] as [number, number])))
  map.addSource('grid', { type: 'geojson', data: { type: 'FeatureCollection', features: grid } })
  map.addLayer({ id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#9fc1f0', 'line-opacity': 0.12, 'line-width': 1 } }, before)
}

// 잔물결 무늬 한 장(가로세로 48칸). 짧은 곡선 몇 개를 흩어 그린다. 매번 같은 자리에 그려 무늬가 바뀌지 않게 한다.
function wavePattern() {
  const size = 96 // pixelRatio 2라 화면에선 48칸
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.strokeStyle = 'rgba(190, 215, 255, 0.55)'
  g.lineWidth = 2
  g.lineCap = 'round'
  const spots: [number, number, number][] = [[14, 18, 16], [58, 10, 12], [40, 44, 18], [80, 56, 14], [10, 72, 12], [62, 84, 16]]
  for (const [x, y, w] of spots) {
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + w / 2, y - 5, x + w, y)
    g.stroke()
  }
  return g.getImageData(0, 0, size, size)
}

const line = (coords: [number, number][]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString' as const, coordinates: coords },
})

export default function FlightMap({ from, to, startedAt, minutes }: { from: string; to: string; startedAt: number; minutes: number }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const planeRef = useRef<HTMLDivElement>(null)
  const [hud, setHud] = useState({ phase: '이륙 중', altitude: 0, speed: 260, leftKm: 0 })

  useEffect(() => {
    const a = AIRPORT_LONLAT[from]
    const b = AIRPORT_LONLAT[to]
    const at = geoInterpolate(a, b)
    const route = Array.from({ length: 65 }, (_, i) => at(i / 64) as [number, number])

    const state = () => {
      const p = flightProgress(startedAt, minutes, Date.now(), SPEED)
      const realElapsed = p.elapsedMs / SPEED
      const realLeft = p.remainingMs / SPEED
      const realTotal = realElapsed + realLeft
      // 고도(0=땅, 1=순항): 처음 30초 동안 올라가고 마지막 45초 동안 내려온다(짧은 비행은 앞뒤 20%씩)
      const up = Math.min(30_000, realTotal * 0.2)
      const down = Math.min(45_000, realTotal * 0.2)
      const alt = smooth(clamp01(Math.min(realElapsed / up, realLeft / down)))
      const here = at(p.ratio) as [number, number]
      const ahead = at(Math.min(1, p.ratio + 0.002)) as [number, number]
      const behind = at(Math.max(0, p.ratio - 0.002)) as [number, number]
      const phase = realElapsed < up ? '이륙 중' : realLeft < down ? '착륙 준비' : '순항 중'
      return { ratio: p.ratio, alt, here, ahead, behind, phase }
    }

    const s0 = state()
    const map = new maplibregl.Map({
      container: boxRef.current!,
      style: STYLE,
      center: s0.here,
      zoom: Z_GROUND + (Z_CRUISE - Z_GROUND) * s0.alt,
      pitch: PITCH,
      bearing: headingDeg(s0.behind, s0.ahead),
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    })

    let ready = false
    map.on('style.load', () => {
      paintNight(map)
      addSeaFloor(map)
      map.addSource('route', { type: 'geojson', data: line(route) })
      map.addSource('done', { type: 'geojson', data: line([a, s0.here]) })
      map.addSource('ports', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', properties: { code: from, to: 0 }, geometry: { type: 'Point', coordinates: a } },
            { type: 'Feature', properties: { code: to, to: 1 }, geometry: { type: 'Point', coordinates: b } },
          ],
        },
      })
      map.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#ffffff', 'line-opacity': 0.55, 'line-width': 2.5, 'line-dasharray': [0.5, 3] } })
      map.addLayer({ id: 'done-glow', type: 'line', source: 'done', paint: { 'line-color': '#f2b632', 'line-width': 10, 'line-opacity': 0.25, 'line-blur': 6 } })
      map.addLayer({ id: 'done', type: 'line', source: 'done', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#f2b632', 'line-width': 4 } })
      map.addLayer({
        id: 'ports',
        type: 'circle',
        source: 'ports',
        paint: {
          'circle-radius': 6,
          'circle-color': '#0b1a33',
          'circle-stroke-width': 3,
          'circle-stroke-color': ['case', ['==', ['get', 'to'], 1], '#f2b632', '#f1eadb'],
        },
      })
      map.addLayer({
        id: 'ports-code',
        type: 'symbol',
        source: 'ports',
        layout: { 'text-field': ['get', 'code'], 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-offset': [0, 1.4], 'text-anchor': 'top', 'text-allow-overlap': true },
        paint: { 'text-color': '#fff5de', 'text-halo-color': '#0b1a33', 'text-halo-width': 2 },
      })
      ready = true
    })

    // 초당 30번 정도 카메라를 비행기 위치로 옮긴다
    let raf = 0
    let last = 0
    let lastHud = 0
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 33) return
      last = t
      const s = state()
      // 진행 방향이 화면 위쪽을 향하도록 지도를 돌린다
      map.jumpTo({
        center: s.here,
        zoom: Z_GROUND + (Z_CRUISE - Z_GROUND) * s.alt,
        bearing: headingDeg(s.behind, s.ahead),
        padding: { top: map.getContainer().clientHeight * 0.3, bottom: 0, left: 0, right: 0 },
      })
      const pt = map.project(s.here)
      if (planeRef.current) {
        planeRef.current.style.left = `${pt.x}px`
        planeRef.current.style.top = `${pt.y}px`
      }
      stageRef.current?.style.setProperty('--alt', String(s.alt))
      if (ready) (map.getSource('done') as maplibregl.GeoJSONSource).setData(line([...route.filter((_, i) => i / 64 < s.ratio), s.here]))
      if (t - lastHud > 250) {
        lastHud = t
        setHud({
          phase: s.phase,
          altitude: Math.round((s.alt * 10_600) / 100) * 100,
          speed: Math.round(260 + s.alt * 590),
          leftKm: Math.round(distanceKm(s.here, b)),
        })
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      map.remove()
    }
  }, [from, to, startedAt, minutes])

  return (
    <div className="fm-stage" ref={stageRef}>
      <div className="fm-map" ref={boxRef} aria-hidden="true" />

      {/* 구름: 하늘에 떠 있을 때만 아래로 흘러가며 앞으로 나아가는 느낌을 준다 */}
      <div className="fm-clouds" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`fm-cloud c${i}`} />
        ))}
      </div>
      <div className="fm-haze" aria-hidden="true" />

      <div className="fm-plane" ref={planeRef} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="fm-plane-shadow"><path d={PLANE_D} /></svg>
        <svg viewBox="0 0 24 24" className="fm-plane-body"><path d={PLANE_D} /></svg>
      </div>

      <p className="fm-credit">© OpenFreeMap · OpenStreetMap · 지형 Mapzen</p>
      <dl className="fm-hud">
        <div><dt>상태</dt><dd>{hud.phase}</dd></div>
        <div><dt>고도</dt><dd className="mono">{hud.altitude.toLocaleString()} m</dd></div>
        <div><dt>속도</dt><dd className="mono">{hud.speed} km/h</dd></div>
        <div><dt>남은 거리</dt><dd className="mono">{hud.leftKm.toLocaleString()} km</dd></div>
      </dl>
    </div>
  )
}

// 두 지점 사이의 땅 위 거리(km)
function distanceKm(p: [number, number], q: [number, number]) {
  const rad = Math.PI / 180
  const dLat = (q[1] - p[1]) * rad
  const dLon = (q[0] - p[0]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p[1] * rad) * Math.cos(q[1] * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
