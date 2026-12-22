import type { CarView, RaceView } from '../sim/race'
import type { Tyre } from '../sim/types'

/* Pist bir dünya koordinatında çizilir; sabit manzara bir kez, araçlar her karede. */

type Pt = [number, number]
interface Sample { x: number; y: number; nx: number; ny: number; angle: number; curve: number }

export const TYRE_COLOR: Record<Tyre, string> = { S: '#ff4a42', M: '#ffcf33', H: '#f2f4f5' }
/** Araç numarasına göre; 0 kullanıcı. */
export const CAR_COLOR = ['#38a9ff', '#ff8a1f', '#ff5a5f', '#3ecf7a', '#bb86ff', '#f2f4f5', '#ff86c0', '#1fc7b6', '#c99468', '#c8e04a'] as const

const WIDTH = 40
const CAR_SCALE = 1.25
const PIT_OFFSET = 50
const SAMPLES = 1600
const BOUNDS = { x0: 70, y0: -28, x1: 1265, y1: 690 }
const CONTROL: Pt[] = [
  [640, 610], [800, 610], [960, 606], [1110, 588], [1205, 515], [1180, 425], [1080, 400], [985, 425], [895, 385],
  [905, 295], [1010, 250], [1130, 215], [1195, 140], [1140, 62], [1020, 52], [900, 95], [800, 175], [690, 215],
  [600, 165], [555, 85], [450, 42], [320, 58], [235, 140], [262, 240], [365, 285], [410, 365], [335, 428],
  [205, 430], [122, 505], [172, 594], [320, 612], [480, 611],
]

const samples: Sample[] = buildSamples()
const progressToIndex = buildSpeedProfile()

function buildSamples(): Sample[] {
  const raw: Pt[] = []
  const n = CONTROL.length
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => CONTROL[(i + k + n) % n]!) as [Pt, Pt, Pt, Pt]
    for (let j = 0; j < 80; j++) {
      const t = j / 80
      const at = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
      raw.push([at(p0[0], p1[0], p2[0], p3[0]), at(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  // Eşit aralıklı örnekleme
  const len = [0]
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1]!, b = raw[i % raw.length]!
    len.push(len[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const total = len[raw.length]!
  const pts: Pt[] = []
  let k = 0
  for (let i = 0; i < SAMPLES; i++) {
    const target = (i / SAMPLES) * total
    while (len[k + 1]! < target) k++
    const f = (target - len[k]!) / (len[k + 1]! - len[k]!)
    const a = raw[k]!, b = raw[(k + 1) % raw.length]!
    pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
  }
  const angles = pts.map((_, i) => {
    const a = pts[(i - 3 + SAMPLES) % SAMPLES]!, b = pts[(i + 3) % SAMPLES]!
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  return pts.map(([x, y], i) => {
    const angle = angles[i]!
    let d = angles[(i + 12) % SAMPLES]! - angles[(i - 12 + SAMPLES) % SAMPLES]!
    d = Math.atan2(Math.sin(d), Math.cos(d))
    return { x, y, angle, nx: -Math.sin(angle), ny: Math.cos(angle), curve: d }
  })
}

/** Araçlar virajda yavaşlar, düzlükte hızlanır; toplam tur süresi değişmez. */
function buildSpeedProfile(): Float32Array {
  const slow = samples.map(s => 1 + Math.min(1.5, Math.abs(s.curve) * 2.6))
  const smooth = slow.map((_, i) => {
    let sum = 0
    for (let k = -28; k <= 28; k++) sum += slow[(i + k + SAMPLES) % SAMPLES]!
    return sum / 57
  })
  const total = smooth.reduce((a, b) => a + b, 0)
  const table = new Float32Array(1025)
  let i = 0, acc = 0
  for (let q = 0; q <= 1024; q++) {
    const target = (q / 1024) * total
    while (i < SAMPLES && acc + smooth[i]! < target) acc += smooth[i++]!
    table[q] = i >= SAMPLES ? SAMPLES : i + (target - acc) / smooth[i]!
  }
  return table
}

function indexAt(progress: number): number {
  const q = Math.max(0, Math.min(1, progress)) * 1024
  const a = Math.floor(q)
  return progressToIndex[a]! + (progressToIndex[Math.min(1024, a + 1)]! - progressToIndex[a]!) * (q - a)
}

function pose(index: number, offset: number) {
  const i = ((index % SAMPLES) + SAMPLES) % SAMPLES
  const a = samples[Math.floor(i)]!, b = samples[(Math.floor(i) + 1) % SAMPLES]!, f = i % 1
  const da = Math.atan2(Math.sin(b.angle - a.angle), Math.cos(b.angle - a.angle))
  return {
    x: a.x + (b.x - a.x) * f + a.nx * offset,
    y: a.y + (b.y - a.y) * f + a.ny * offset,
    angle: a.angle + da * f,
  }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Pit yolunun pistten uzaklığı; start çizgisinin iki yanında. */
function pitLane(index: number): number {
  const d = index > SAMPLES / 2 ? index - SAMPLES : index
  return -PIT_OFFSET * smoothstep(-150, -95, d) * (1 - smoothstep(95, 150, d))
}

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

/** Yakın araçlar arasında bırakılan görsel aralık (örnek sayısı); şeritler dönüşümlüdür (FR-031). */
const SPACING = 17

interface CarMemory { trail: { x: number; y: number }[]; offset: number; index: number; coast: number; shift: number; box: number }

export class TrackScene {
  private ctx: CanvasRenderingContext2D
  private backdrop = document.createElement('canvas')
  private scale = 1
  private ox = 0
  private oy = 0
  private dpr = 1
  private inset = { top: 0, right: 0, bottom: 0, left: 0 }
  private cars: CarMemory[] = freshField()
  private safety = { alpha: 0, index: 60 }

  /** Araç numarasına göre etiketlerde yazan adlar. */
  names: string[] = []

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
  }

  /** Pisti, panellerin kaplamadığı alana sığdırır. */
  layout(inset: { top: number; right: number; bottom: number; left: number }): void {
    this.inset = inset
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = window.innerWidth, h = window.innerHeight
    for (const c of [this.canvas, this.backdrop]) {
      c.width = Math.round(w * this.dpr)
      c.height = Math.round(h * this.dpr)
    }
    const aw = w - this.inset.left - this.inset.right, ah = h - this.inset.top - this.inset.bottom
    const bw = BOUNDS.x1 - BOUNDS.x0, bh = BOUNDS.y1 - BOUNDS.y0
    this.scale = Math.min(aw / bw, ah / bh)
    this.ox = this.inset.left + (aw - bw * this.scale) / 2 - BOUNDS.x0 * this.scale
    this.oy = this.inset.top + (ah - bh * this.scale) / 2 - BOUNDS.y0 * this.scale
    this.paintBackdrop()
  }

  reset(): void {
    this.cars = freshField()
    this.safety = { alpha: 0, index: 60 }
  }

  /** Küçük ekranda etiket yazısı en az 13 piksel kalır (FR-030). */
  private get tagZoom(): number { return Math.max(1 / Math.max(0.75, this.scale), 13 / 16 / this.scale) }
  /** Küçük ekranda araçlar pistten biraz daha yavaş küçülür (FR-030). */
  private get carZoom(): number { return Math.max(1, Math.min(1.5, 0.45 / this.scale)) }

  private world(ctx: CanvasRenderingContext2D): void {
    const k = this.scale * this.dpr
    ctx.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr)
  }

  // ───────────────────────── sabit manzara ─────────────────────────

  private paintBackdrop(): void {
    const c = this.backdrop.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#10221c'
    c.fillRect(0, 0, this.backdrop.width, this.backdrop.height)
    this.world(c)
    const view = {
      x0: -this.ox / this.scale, y0: -this.oy / this.scale,
      x1: (window.innerWidth - this.ox) / this.scale, y1: (window.innerHeight - this.oy) / this.scale,
    }
    const rnd = seeded(20261222)

    // Biçilmiş çim şeritleri
    c.save()
    c.translate(640, 340)
    c.rotate(-0.42)
    for (let i = -40; i < 40; i++) {
      c.fillStyle = i % 2 ? 'rgba(120,190,140,.045)' : 'rgba(0,0,0,.05)'
      c.fillRect(i * 62, -2400, 62, 4800)
    }
    c.restore()

    const coast = (y: number) => 1300 + Math.sin(y / 95) * 24 + Math.sin(y / 41 + 1) * 9 + Math.max(0, y - 520) * 0.3
    this.paintSea(c, view, coast, rnd)
    this.paintCircuit(c)
    this.paintBuildings(c, rnd)
    this.paintTrees(c, view, coast, rnd)
    this.paintLights(c)

    // Kenarlara doğru kararma
    c.setTransform(1, 0, 0, 1, 0, 0)
    const { width: w, height: h } = this.backdrop
    const v = c.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h * 0.45, Math.max(w, h) * 0.72)
    v.addColorStop(0, 'rgba(4,8,10,0)')
    v.addColorStop(1, 'rgba(4,8,10,.72)')
    c.fillStyle = v
    c.fillRect(0, 0, w, h)
  }

  private paintSea(c: CanvasRenderingContext2D, v: { x0: number; y0: number; x1: number; y1: number }, coast: (y: number) => number, rnd: () => number): void {
    const edge = (shift: number) => {
      c.beginPath()
      c.moveTo(v.x1 + 50, v.y0 - 20)
      for (let y = v.y0 - 20; y <= v.y1 + 20; y += 8) c.lineTo(coast(y) + shift, y)
      c.lineTo(v.x1 + 50, v.y1 + 20)
      c.closePath()
    }
    edge(-13); c.fillStyle = '#4b4536'; c.fill()
    edge(0); c.fillStyle = '#123a4a'; c.fill()
    edge(16); c.fillStyle = '#0e2f40'; c.fill()
    edge(46); c.fillStyle = '#0a2433'; c.fill()
    c.save()
    edge(8); c.clip()
    c.lineCap = 'round'
    for (let i = 0; i < 260; i++) {
      const y = v.y0 + rnd() * (v.y1 - v.y0), x = coast(y) + 14 + rnd() * Math.max(60, v.x1 - 1300)
      c.strokeStyle = `rgba(150,215,230,${0.05 + rnd() * 0.13})`
      c.lineWidth = 1.4
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 7, y - 3, x + 14 + rnd() * 14, y); c.stroke()
    }
    c.restore()
    // İskele ve tekneler
    c.fillStyle = '#6a6250'
    c.fillRect(coast(330) - 16, 326, 120, 8)
    for (let i = 0; i < 6; i++) {
      const up = i % 2 === 0, x = coast(330) + 22 + Math.floor(i / 2) * 30
      c.save()
      c.translate(x, up ? 308 : 352)
      if (!up) c.rotate(Math.PI)
      c.fillStyle = 'rgba(0,0,0,.35)'; boat(c, 3, 3)
      c.fillStyle = ['#e9ecec', '#cfd6d8', '#b9483f'][i % 3]!; boat(c, 0, 0)
      c.fillStyle = '#39434a'; c.fillRect(-3.5, -4, 7, 9)
      c.restore()
    }
  }

  private path(c: CanvasRenderingContext2D, offset = 0, from = 0, to = SAMPLES): void {
    c.beginPath()
    for (let i = from; i <= to; i += 2) {
      const s = samples[((i % SAMPLES) + SAMPLES) % SAMPLES]!
      c.lineTo(s.x + s.nx * offset, s.y + s.ny * offset)
    }
  }

  private paintCircuit(c: CanvasRenderingContext2D): void {
    c.lineJoin = 'round'
    c.lineCap = 'butt'
    const corners: [number, number, number][] = []
    for (let i = 0; i < SAMPLES; i++) {
      const sign = Math.abs(samples[i]!.curve) > 0.13 ? Math.sign(samples[i]!.curve) : 0
      const last = corners[corners.length - 1]
      if (sign && last && last[1] === i - 1 && last[2] === sign) last[1] = i
      else if (sign) corners.push([i, i, sign])
    }
    // Çakıl kaçış alanları virajın dışında
    for (const [a, b, sign] of corners) {
      if (b - a < 24) continue
      this.path(c, -sign * 26, a - 6, b + 10)
      c.strokeStyle = '#4d4737'; c.lineWidth = 50; c.lineCap = 'round'; c.stroke()
      c.strokeStyle = '#5b5441'; c.lineWidth = 40; c.setLineDash([2, 7]); c.stroke(); c.setLineDash([])
    }
    c.lineCap = 'butt'

    // Pit yolu
    const lane = () => {
      c.beginPath()
      for (let i = -152; i <= 152; i += 2) {
        const idx = (i + SAMPLES) % SAMPLES, p = pose(idx, pitLane(idx))
        c.lineTo(p.x, p.y)
      }
    }
    lane(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 34; c.stroke()
    lane(); c.strokeStyle = '#c9ced0'; c.lineWidth = 27; c.stroke()
    lane(); c.strokeStyle = '#3a4047'; c.lineWidth = 24; c.stroke()

    // Asfalt, gölge ve kenar çizgisi
    c.save(); c.translate(3, 6)
    this.path(c); c.closePath(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = WIDTH + 12; c.stroke()
    c.restore()
    this.path(c); c.closePath(); c.strokeStyle = '#1b2a26'; c.lineWidth = WIDTH + 12; c.stroke()
    for (const [a, b, sign] of corners) {
      for (const side of [sign, -sign]) {
        const from = side === sign ? a - 4 : a + Math.round((b - a) * 0.35), to = side === sign ? b + 4 : b + 14
        if (to - from < 14) continue
        this.path(c, side * (WIDTH / 2 + 3), from, to)
        c.strokeStyle = '#e9ecec'; c.lineWidth = 7; c.stroke()
        c.strokeStyle = '#d0302b'; c.setLineDash([8, 8]); c.stroke(); c.setLineDash([])
      }
    }
    this.path(c); c.closePath(); c.strokeStyle = '#dfe4e6'; c.lineWidth = WIDTH + 1.5; c.stroke()
    this.path(c); c.closePath(); c.strokeStyle = '#343a41'; c.lineWidth = WIDTH - 1.5; c.stroke()
    // Lastik izinin koyulttuğu yarış çizgisi
    c.beginPath()
    for (let i = 0; i <= SAMPLES; i += 2) {
      const s = samples[i % SAMPLES]!, o = Math.max(-9, Math.min(9, s.curve * 26))
      c.lineTo(s.x + s.nx * o, s.y + s.ny * o)
    }
    c.closePath()
    c.strokeStyle = 'rgba(12,15,18,.34)'; c.lineWidth = 17; c.stroke()
    c.strokeStyle = 'rgba(12,15,18,.3)'; c.lineWidth = 7; c.stroke()

    // Start: damalı çizgi ve grid
    const start = samples[0]!
    c.save()
    c.translate(start.x, start.y); c.rotate(start.angle)
    for (let col = 0; col < 3; col++) for (let row = 0; row < 8; row++) {
      c.fillStyle = (col + row) % 2 ? '#14181b' : '#f2f4f5'
      c.fillRect(col * 5 - 7, row * 5 - 20, 5, 5)
    }
    c.strokeStyle = 'rgba(235,240,242,.75)'; c.lineWidth = 1.6
    for (let i = 0; i < 8; i++) {
      const x = -26 - i * 27, y = i % 2 ? 9 : -9
      c.beginPath(); c.moveTo(x - 5, y - 8); c.lineTo(x, y - 8); c.lineTo(x, y + 8); c.lineTo(x - 5, y + 8); c.stroke()
    }
    c.restore()
  }

  private paintBuildings(c: CanvasRenderingContext2D, rnd: () => number): void {
    // Garajlar, pit yolunun iç tarafında
    const shadow = (x: number, y: number, w: number, h: number) => { c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(x + 6, y + 9, w, h) }
    shadow(452, 488, 380, 44)
    c.fillStyle = '#c4cacd'; c.fillRect(452, 488, 380, 44)
    c.fillStyle = '#aeb6ba'; c.fillRect(452, 488, 380, 13)
    for (let i = 0; i < 12; i++) {
      const x = 459 + i * 31
      c.fillStyle = '#1a2025'; c.fillRect(x, 520, 25, 12)
      c.fillStyle = CAR_COLOR[i - 1] ?? '#5d676e'; c.fillRect(x, 514, 25, 5)
      c.fillStyle = 'rgba(255,240,205,.5)'; c.fillRect(x + 3, 529, 19, 3)
      c.fillStyle = 'rgba(40,50,56,.35)'; c.fillRect(x + 6, 492, 13, 6)
    }
    // Tribünler
    const stand = (x: number, y: number, w: number, h: number, angle: number) => {
      c.save()
      c.translate(x, y); c.rotate(angle)
      shadow(-w / 2, -h / 2, w, h)
      c.fillStyle = '#29333a'; c.fillRect(-w / 2, -h / 2, w, h)
      const colors = ['#d8dee0', '#ff8a1f', '#38a9ff', '#ffcf33', '#d0302b', '#7f8b92']
      for (let row = 4; row < h - 9; row += 5) for (let col = 4; col < w - 3; col += 4.6) {
        if (rnd() < 0.2) continue
        c.fillStyle = colors[Math.floor(rnd() * colors.length)]!
        c.globalAlpha = 0.55 + rnd() * 0.4
        c.fillRect(-w / 2 + col + rnd(), -h / 2 + row, 2.5, 2.7)
      }
      c.globalAlpha = 1
      c.fillStyle = '#e4e8e9'; c.fillRect(-w / 2, h / 2 - 8, w, 8)
      c.fillStyle = '#b9c1c5'; for (let i = 0; i < w; i += 24) c.fillRect(-w / 2 + i, h / 2 - 8, 1.5, 8)
      c.restore()
    }
    stand(560, 672, 210, 42, 0)
    stand(785, 671, 210, 42, 0)
    stand(1010, 326, 120, 36, Math.PI - 0.32)
    stand(330, -10, 130, 34, Math.PI - 0.06)
    // Gölet
    c.fillStyle = '#0c2a36'
    c.beginPath(); c.ellipse(640, 345, 128, 52, -0.12, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#3d4a3a'; c.lineWidth = 4; c.stroke()
    c.strokeStyle = 'rgba(150,215,230,.16)'; c.lineWidth = 1.5
    for (const [x, y, w] of [[590, 335, 40], [660, 352, 56], [610, 364, 28], [690, 326, 30]] as const) {
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 4, x + w, y); c.stroke()
    }
  }

  private paintTrees(c: CanvasRenderingContext2D, v: { x0: number; y0: number; x1: number; y1: number }, coast: (y: number) => number, rnd: () => number): void {
    const blocked = (x: number, y: number) =>
      x > coast(y) - 34 || (x > 425 && x < 910 && y > 470 && y < 712) ||
      ((x - 640) / 150) ** 2 + ((y - 345) / 72) ** 2 < 1 ||
      (Math.abs(x - 1010) < 85 && Math.abs(y - 326) < 48) || (Math.abs(x - 330) < 88 && y > -46 && y < 26) ||
      samples.some((s, i) => i % 6 === 0 && Math.hypot(s.x - x, s.y - y) < 60)
    const trees: [number, number, number][] = []
    const area = (v.x1 - v.x0) * (v.y1 - v.y0)
    for (let i = 0; i < area / 700; i++) {
      const x = v.x0 + rnd() * (v.x1 - v.x0), y = v.y0 + rnd() * (v.y1 - v.y0)
      const forest = Math.sin(x / 130 + 1.3) + Math.sin(y / 95 + x / 260) + (x < 60 || y < -20 ? 0.9 : 0)
      if (forest < 0.45 + rnd() * 0.8 || blocked(x, y)) continue
      trees.push([x, y, 7 + rnd() * 9])
    }
    trees.sort((a, b) => a[1] - b[1])
    for (const [x, y, r] of trees) {
      c.fillStyle = 'rgba(0,0,0,.34)'
      c.beginPath(); c.ellipse(x + r * 0.45, y + r * 0.6, r, r * 0.9, 0, 0, Math.PI * 2); c.fill()
      const g = rnd()
      c.fillStyle = `rgb(${24 + g * 14},${58 + g * 22},${44 + g * 10})`
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
      c.fillStyle = `rgba(120,180,120,${0.16 + g * 0.12})`
      c.beginPath(); c.arc(x - r * 0.28, y - r * 0.3, r * 0.55, 0, Math.PI * 2); c.fill()
    }
  }

  private paintLights(c: CanvasRenderingContext2D): void {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < SAMPLES; i += 76) {
      const s = samples[i]!
      const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, 118)
      g.addColorStop(0, 'rgba(255,226,170,.15)')
      g.addColorStop(1, 'rgba(255,226,170,0)')
      c.fillStyle = g
      c.fillRect(s.x - 118, s.y - 118, 236, 236)
    }
    c.restore()
    for (let i = 38; i < SAMPLES; i += 76) {
      if (i < 170 || i > SAMPLES - 170) continue
      const s = samples[i]!, side = i % 152 === 38 ? 1 : -1
      const x = s.x + s.nx * side * 37, y = s.y + s.ny * side * 37
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9, y + 13); c.stroke()
      c.fillStyle = '#fff3d2'; c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill()
    }
  }

  // ───────────────────────── hareketli kısım ─────────────────────────

  draw(view: RaceView | null, dt: number, now: number): void {
    const c = this.ctx
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.backdrop, 0, 0)
    if (!view) return
    this.world(c)

    const at: { x: number; y: number; angle: number }[] = []
    const zoom = this.carZoom
    let ahead = Infinity
    view.order.forEach((id, rank) => {
      const car = view.cars[id]!, mem = this.cars[id]!
      const last = car.stops[car.stops.length - 1]
      const leaving = car.phase === 'running' && last?.lap === car.lap - 1 && car.progress < 0.08
      let p = car.progress
      if (car.enteringPit) { const q = (p - 0.92) / 0.08; p = 0.92 + 0.08 * (q + q * q - q * q * q) }
      if (leaving) { const q = 1 - p / 0.08; p = 0.08 * (1 - (q + q * q - q * q * q)) }
      if (car.phase === 'finished') { // Bitişten sonra sıraya göre dizilerek yavaşlar
        mem.coast += ((view.order.length - rank) * SPACING * zoom + 20 - mem.coast) * Math.min(1, dt / 380)
      }
      const inPit = car.enteringPit || leaving || car.phase === 'pit'
      const raw = car.phase === 'running' ? indexAt(p) : SAMPLES + mem.coast
      // Üst üste binmesinler diye yakın araçlar öndekinin biraz arkasında çizilir; sıra hiç değişmez.
      const free = inPit || car.phase === 'finished'
      const along = (car.lap - 1) * SAMPLES + raw
      const wanted = free ? 0 : Math.max(0, along - (ahead - SPACING * zoom))
      mem.shift += (wanted - mem.shift) * (view.clock === 0 ? 1 : Math.min(1, dt / 260))
      if (!free) ahead = along - wanted
      const index = raw - mem.shift
      const lane = rank % 2 === 0 ? 9.5 : -9.5
      const target = inPit ? Math.min(-9.5, pitLane(((index % SAMPLES) + SAMPLES) % SAMPLES)) : lane
      mem.offset += (target - mem.offset) * (view.clock === 0 ? 1 : Math.min(1, dt / (inPit ? 45 : 220)))
      mem.index = index
      mem.box += ((car.phase === 'pit' ? 74 - id * 16 : 0) - mem.box) * Math.min(1, dt / 130)
      const pos = pose(index + mem.box, mem.offset)
      at[id] = pos
      if (dt > 0) {
        mem.trail.push({ x: pos.x, y: pos.y })
        if (mem.trail.length > (id === 0 ? 26 : 14)) mem.trail.shift()
      }
      this.drawTrail(c, mem.trail, CAR_COLOR[id]!)
    })

    this.drawSafetyCar(c, view, dt, now)
    // Kullanıcının aracı en üstte kalır
    for (const id of [...view.order].reverse().filter(i => i !== 0).concat(0)) {
      const car = view.cars[id]!
      drawCar(c, at[id]!, CAR_COLOR[id]!, TYRE_COLOR[car.tyre], car.phase === 'pit', zoom)
    }
    const me = at[0]!, near = at[view.rivalId]!
    const close = Math.hypot(me.x - near.x, me.y - near.y) < 90 * Math.max(1, this.tagZoom)
    this.drawTag(c, near, this.names[view.rivalId] ?? '', CAR_COLOR[view.rivalId]!, -1)
    this.drawTag(c, me, 'SEN', CAR_COLOR[0], close ? 1 : -1)
  }

  private drawTrail(c: CanvasRenderingContext2D, trail: { x: number; y: number }[], color: string): void {
    c.fillStyle = color
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1]!, b = trail[i]!
      const d = Math.hypot(b.x - a.x, b.y - a.y)
      if (d < 0.5 || d > 160) continue
      const nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d
      const w0 = 1 + ((i - 1) / trail.length) * 6, w1 = 1 + (i / trail.length) * 6
      c.globalAlpha = (i / trail.length) ** 2 * 0.55
      c.beginPath()
      c.moveTo(a.x + nx * w0, a.y + ny * w0); c.lineTo(b.x + nx * w1, b.y + ny * w1)
      c.lineTo(b.x - nx * w1, b.y - ny * w1); c.lineTo(a.x - nx * w0, a.y - ny * w0)
      c.fill()
    }
    c.globalAlpha = 1
  }

  private drawSafetyCar(c: CanvasRenderingContext2D, view: RaceView, dt: number, now: number): void {
    const on = view.safetyCar !== 'none'
    const s = this.safety
    // Hâlâ yavaşlayan araçların en öndekinin önünde gider
    const slowed = view.order.find(id => (view.cars[id] as CarView).slowed)
    const leader = slowed === undefined ? s.index - 84 : this.cars[slowed]!.index
    const target = leader + 84
    if (s.alpha < 0.02) s.index = target
    let d = (((target - s.index) % SAMPLES) + SAMPLES) % SAMPLES
    if (d > SAMPLES / 2) d -= SAMPLES
    s.index += d * Math.min(1, dt / 120)
    s.alpha += ((on ? 1 : 0) - s.alpha) * Math.min(1, dt / 220)
    if (s.alpha < 0.02) return
    const p = pose(s.index, 0)
    c.save()
    c.globalAlpha = s.alpha
    c.translate(p.x, p.y); c.rotate(p.angle); c.scale(this.carZoom, this.carZoom)
    const blink = Math.floor(now / 160) % 2
    for (const side of [-1, 1]) {
      const g = c.createRadialGradient(0, side * 5, 0, 0, side * 5, 44)
      g.addColorStop(0, `rgba(255,190,40,${(side > 0) === (blink > 0) ? 0.75 : 0.12})`)
      g.addColorStop(1, 'rgba(255,190,40,0)')
      c.fillStyle = g; c.fillRect(-44, -44, 88, 88)
    }
    c.fillStyle = 'rgba(0,0,0,.4)'; round(c, -21, -8, 46, 22, 7)
    c.fillStyle = '#eef1f2'; round(c, -24, -11, 47, 22, 7)
    c.fillStyle = '#20282e'; round(c, -13, -8.5, 25, 17, 5)
    c.fillStyle = '#eef1f2'; round(c, -8, -7.5, 13, 15, 3)
    c.fillStyle = '#ffbe28'; c.fillRect(-3.5, -8, 4, 16)
    c.fillStyle = '#d0302b'; c.fillRect(-24, -9, 2.5, 5); c.fillRect(-24, 4, 2.5, 5)
    c.restore()
    this.drawTag(c, p, 'GÜVENLİK ARACI', '#ffcf33', -1, s.alpha)
  }

  private drawTag(c: CanvasRenderingContext2D, p: { x: number; y: number }, text: string, color: string, dir: number, alpha = 1): void {
    const k = this.tagZoom
    c.save()
    c.globalAlpha = alpha
    c.translate(p.x, p.y + dir * Math.max(40, 26 * k))
    c.scale(k, k)
    c.font = '700 16px "Saira Condensed", sans-serif'
    const w = c.measureText(text).width + 14
    c.fillStyle = color
    c.fillRect(-w / 2, -11, w, 22)
    c.beginPath()
    c.moveTo(-5, -dir * 10); c.lineTo(5, -dir * 10); c.lineTo(0, -dir * 17); c.fill()
    c.fillStyle = '#0b0e11'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(text, 0, 1)
    c.restore()
  }
}

function freshField(): CarMemory[] {
  return CAR_COLOR.map(() => ({ trail: [], offset: 0, index: 0, coast: 0, shift: 0, box: 0 }))
}

function round(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
}

function boat(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.beginPath(); c.moveTo(x, y - 15); c.quadraticCurveTo(x + 8, y - 5, x + 6, y + 12); c.lineTo(x - 6, y + 12)
  c.quadraticCurveTo(x - 8, y - 5, x, y - 15); c.fill()
}

/** Üstten açık tekerlekli yarış aracı; burnu +x yönünde. */
function drawCar(c: CanvasRenderingContext2D, p: { x: number; y: number; angle: number }, color: string, tyre: string, pit: boolean, zoom: number): void {
  c.save()
  c.translate(p.x + 3, p.y + 5); c.rotate(p.angle); c.scale(CAR_SCALE * zoom, CAR_SCALE * zoom)
  c.fillStyle = 'rgba(0,0,0,.42)'; round(c, -26, -10, 54, 20, 6)
  c.restore()
  c.save()
  c.translate(p.x, p.y); c.rotate(p.angle); c.scale(CAR_SCALE * zoom, CAR_SCALE * zoom)
  if (pit) { // Pit ekibi
    c.fillStyle = color
    for (const [x, y] of [[-17, -19], [15, -19], [-17, 19], [15, 19], [-9, -20], [-9, 20], [36, 0]] as const) {
      c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill()
    }
  }
  for (const [x, y, w, h] of [[-22, -12, 13, 7], [-22, 5, 13, 7], [11, -11.5, 11, 6], [11, 5.5, 11, 6]] as const) {
    c.fillStyle = '#0d1013'; round(c, x, y, w, h, 2)
    c.fillStyle = tyre; c.fillRect(x + 2, y + h / 2 - 1.1, w - 4, 2.2)
  }
  c.fillStyle = '#12171b'; c.fillRect(-29, -9, 5, 18)
  c.fillStyle = color; c.fillRect(-29, -10, 6, 2.5); c.fillRect(-29, 7.5, 6, 2.5)
  c.fillStyle = '#12171b'; round(c, 24, -11, 5.5, 22, 2)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(28, -1.8); c.lineTo(10, -3.6); c.lineTo(3, -8); c.lineTo(-12, -7); c.lineTo(-25, -3)
  c.lineTo(-25, 3); c.lineTo(-12, 7); c.lineTo(3, 8); c.lineTo(10, 3.6); c.lineTo(28, 1.8)
  c.closePath(); c.fill()
  c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(-24, -0.9, 20, 1.8); c.fillRect(11, -0.8, 16, 1.6)
  c.fillStyle = '#0d1013'; c.beginPath(); c.ellipse(2, 0, 6, 3.6, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#f2f4f5'; c.beginPath(); c.arc(1, 0, 2.5, 0, Math.PI * 2); c.fill()
  c.restore()
}
