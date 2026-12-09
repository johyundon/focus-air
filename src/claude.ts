// 클로드 앱에 올렸을 때만 켜지는 기능들. 개발 서버나 일반 브라우저에서는 모두 조용히 꺼진다.
import { applySnapshot, onLocalChange, snapshot, type Snapshot } from './store.ts'

/* eslint-disable @typescript-eslint/no-explicit-any */
// 클로드가 넣어 주는 window.claude를 쓰는 순간에 찾는다(페이지보다 늦게 준비될 수 있어서).
function use(name: string): Promise<any> | null {
  const c = (globalThis as any).claude
  return c && typeof c.use === 'function' ? c.use(name) : null
}

// ---------- 기록을 클로드 서버에도 저장 ----------
let docRef: any = null
let writing: Promise<void> = Promise.resolve()
let pushTimer: ReturnType<typeof setTimeout> | undefined

function push() {
  if (!docRef) return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    const body = JSON.parse(JSON.stringify(snapshot())) as Record<string, unknown>
    writing = writing.then(() => docRef.set(body)).catch(() => {})
  }, 400)
}

/** 서버의 기록이 이 브라우저보다 새것이면 받아 와서 onRemote를 부른다. */
export async function startCloudSync(onRemote: () => void) {
  const dbP = use('db')
  const userP = use('user')
  if (!dbP || !userP) return
  try {
    const [db, user] = await Promise.all([dbP, userP])
    const id = db && user ? await user.id() : null
    if (!id) return
    const ref = db.doc(`data/users/${id}/focus-air`)
    const snap = await ref.get()
    const local = snapshot()
    const remote = snap.exists ? (snap.data() as Snapshot) : null
    docRef = ref
    onLocalChange(push)
    if (remote && remote.savedAt > local.savedAt) {
      applySnapshot(remote)
      onRemote()
    } else if (local.passport && (!remote || local.savedAt > remote.savedAt)) {
      push()
    }
  } catch {
    // 서버에 닿지 못해도 이 브라우저의 기록으로 계속 쓴다
  }
}

// ---------- 데스크톱 앱 ----------
let desktopPromise: Promise<any> | null = null
function desktop(): Promise<any> {
  if (desktopPromise) return desktopPromise
  const p = use('desktop')
  if (!p) return Promise.resolve(null)
  desktopPromise = p.catch(() => null)
  return desktopPromise
}

/** 설치 버튼 상태: 'available'이면 설치, 'installed'면 열기, 그 밖에는 숨김. 앱 창 안이면 'inApp'. */
export async function installState(): Promise<'available' | 'installed' | 'inApp' | 'none'> {
  const d = await desktop()
  if (!d) return 'none'
  if (d.app) return 'inApp'
  try {
    const state = await d.install.state()
    if (state === 'installed' && !d.install.open) return 'none'
    return state === 'available' || state === 'installed' ? state : 'none'
  } catch {
    return 'none'
  }
}

/** 클릭에서 바로 불러야 한다. */
export async function installOrOpen(state: 'available' | 'installed') {
  const d = await desktop()
  if (!d) return
  try {
    await (state === 'installed' ? d.install.open() : d.install.request())
  } catch {
    // 설치 창을 띄우지 못하면 아무것도 하지 않는다
  }
}

function drawIcon(): string {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#1f3a5f'
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#d9b86a'
  g.lineWidth = 7
  g.beginPath()
  g.arc(128, 128, 78, 0, Math.PI * 2)
  g.stroke()
  g.beginPath()
  g.ellipse(128, 128, 36, 78, 0, 0, Math.PI * 2)
  g.stroke()
  g.beginPath()
  g.moveTo(50, 128)
  g.lineTo(206, 128)
  g.stroke()
  // 지구본 위를 지나는 비행기
  g.save()
  g.translate(178, 78)
  g.rotate(Math.PI / 4)
  g.scale(4.2, 4.2)
  g.translate(-12, -12)
  g.fillStyle = '#f5c400'
  g.fill(new Path2D('M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z'))
  g.restore()
  return c.toDataURL('image/png')
}

/** 앱 창 안에서만: 아이콘을 그린다. */
export async function setupApp() {
  const d = await desktop()
  if (!d?.app) return
  d.app.dock.setIcon(drawIcon()).catch(() => {})
}

/** 비행 중 Dock 아이콘에 남은 분을 띄운다. 빈 글자면 지운다. */
export async function setBadge(text: string) {
  const d = await desktop()
  d?.app?.dock.setBadge(text).catch(() => {})
  // 크롬 앱으로 설치했을 때: Dock 아이콘에 숫자(남은 분)를 띄운다
  const nav = navigator as any
  const n = parseInt(text, 10)
  if (Number.isFinite(n)) nav.setAppBadge?.(n)?.catch?.(() => {})
  else nav.clearAppBadge?.()?.catch?.(() => {})
}

/** 탑승 버튼을 누를 때: 도착 알림을 보내도 되는지 한 번 묻는다. */
export async function askNotify() {
  // 크롬 앱·브라우저: 처음 한 번만 알림 허락을 묻는다
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {})
  }
  const d = await desktop()
  if (!d?.permissions) return
  try {
    if ((await d.permissions.state('notifications')) === 'prompt') await d.permissions.request(['notifications'])
  } catch {
    // 묻지 못하면 알림 없이 쓴다
  }
}

export async function notify(body: string) {
  const d = await desktop()
  if (d?.notification) {
    d.notification.show({ body }).catch(() => {})
    return
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification('집중 항공', { body, icon: './icon-192.png' })
    else new Notification('집중 항공', { body, icon: './icon-192.png' })
  } catch {
    // 알림을 못 보내도 도착 화면은 그대로 뜬다
  }
}
