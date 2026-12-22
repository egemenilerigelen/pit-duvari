import { GRID_STEP_MS, LAPS } from './config'
import { drawSafetyCar, stream } from './rng'
import { isSafetyCarLap, isValid, lapTime, pitLoss, rankCars, tyrePercent } from './rules'
import type { Conditions, Difficulty, Plan, RobotBrain, RobotNote, Stop, Tyre } from './types'

export interface CarState {
  /** 0 kullanıcı, 1-9 robotlar. */
  id: number
  /** Sürüş tarzı; kullanıcı 0 (FR-032). */
  style: number
  lap: number
  phase: 'running' | 'pit' | 'finished'
  phaseStart: number
  phaseEnd: number
  tyre: Tyre
  tyreAge: number
  start: Tyre
  /** Başlangıç çizgisine kaç ms geç vardığı; grid sırasından gelir. */
  gridMs: number
  stops: Stop[]
  pending: Tyre | null
  /** Başlangıç çizgisindeki gecikme dahil geçen süre. */
  totalMs: number
  /** Tamamlanan ve süren turların başlangıç ve bitişi; fark hesabı için. */
  log: { start: number; end: number }[]
}

export interface Rival { car: CarState; brain: RobotBrain; plan: Plan }

export interface Race {
  seed: number
  difficulty: Difficulty
  conditions: Conditions
  clock: number
  user: CarState
  rivals: Rival[]
  notes: RobotNote[]
}

export interface RaceResult {
  /** Araç numaraları, birinciden sonuncuya. */
  order: number[]
  /** Kullanıcının sırası, 1'den başlar. */
  position: number
  /** Birinciyle, kullanıcı birinciyse ikinciyle fark. */
  marginMs: number
  reason: 'faster' | 'tie' | 'ruleBroken'
  /** Araç numarasına göre toplam süreler. */
  times: number[]
}

export interface CarView {
  id: number
  lap: number
  phase: CarState['phase']
  /** Turun ne kadarı bitti, 0-1. Duruşta 1; başlangıç çizgisine varmadan önce eksi. */
  progress: number
  tyre: Tyre
  percent: number
  start: Tyre
  stops: Stop[]
  /** Bu turun sonunda pite girecek (yalnızca pit yoluna sapınca görünür). */
  enteringPit: boolean
  /** Güvenlik aracının arkasında yavaş gidiyor. */
  slowed: boolean
  /** Liderin kaç ms gerisinde. */
  behindMs: number
}

export interface RaceView {
  clock: number
  /** Araç numarasına göre; ilki kullanıcı. */
  cars: CarView[]
  /** Canlı sıralama, birinciden sonuncuya araç numaraları. */
  order: number[]
  /** Kullanıcının sırası, 1'den başlar. */
  position: number
  /** Öndeki rakip; kullanıcı birinciyse arkadaki. */
  rivalId: number
  /** O rakiple fark. Artı: kullanıcı önde. */
  gapMs: number
  pending: Tyre | null
  canChoose: boolean
  needsSecondTyre: boolean
  /** soon: yalnızca bir rakip o turda; active: şimdiki karar ucuz; leaving: kullanıcı için bitti, araç hâlâ pistte. */
  safetyCar: 'none' | 'soon' | 'active' | 'leaving'
  /** Şimdi verilecek kararın kaybı. */
  pitLossMs: number
  /** Robot değişimleri, oluş sırasıyla. */
  notes: RobotNote[]
}

const PIT_ENTRY = 0.92

export function createRace(o: { seed: number; difficulty: Difficulty; startTyre: Tyre; rivals: RobotBrain[] }): Race {
  const race: Race = {
    seed: o.seed, difficulty: o.difficulty, clock: 0, notes: [],
    conditions: { safetyCarLap: drawSafetyCar(stream(o.seed, 'safetyCar')) },
    user: newCar(0, 0, o.startTyre),
    rivals: o.rivals.map((brain, i) => {
      const plan = brain.plan({ lap: 1, done: null, safetyCarLap: null, ...(i === 0 && { avoidStart: o.startTyre }) })
      return { car: newCar(i + 1, brain.style, plan.start), brain, plan }
    }),
  }
  // En koruyucu önde, en atak arkada kalkar; tarzı tam orta olan kullanıcı ortalarda yer alır (FR-001).
  const grid = [...allCars(race)].sort((a, b) => a.style - b.style || a.id - b.id)
  grid.forEach((car, i) => { car.gridMs = car.totalMs = i * GRID_STEP_MS; startLap(race, car, car.gridMs) })
  return race
}

const newCar = (id: number, style: number, tyre: Tyre): CarState => ({
  id, style, lap: 0, phase: 'running', phaseStart: 0, phaseEnd: 0, tyre, tyreAge: 0,
  start: tyre, gridMs: 0, stops: [], pending: null, totalMs: 0, log: [],
})

/** Araç numarasına göre bütün araçlar. */
export const allCars = (race: Race): CarState[] => [race.user, ...race.rivals.map(r => r.car)]

function startLap(race: Race, car: CarState, at: number): void {
  car.lap++
  car.phase = 'running'
  car.phaseStart = at
  car.phaseEnd = at + lapTime(car.tyre, car.tyreAge, isSafetyCarLap(car.lap, race.conditions), car.style)
  car.log.push({ start: at, end: car.phaseEnd })
  const rival = race.rivals[car.id - 1]
  if (!rival) return
  if (car.lap === race.conditions.safetyCarLap) {
    rival.plan = rival.brain.plan({
      lap: car.lap, done: { start: car.start, stops: [...car.stops] }, safetyCarLap: car.lap,
    })
  }
  car.pending = rival.plan.stops.find(s => s.lap === car.lap)?.tyre ?? null
}

function endPhase(race: Race, car: CarState): void {
  const at = car.phaseEnd
  car.totalMs += car.phaseEnd - car.phaseStart
  if (car.phase === 'pit') return startLap(race, car, at)

  car.tyreAge++
  if (car.lap === LAPS) {
    car.phase = 'finished'
    car.phaseStart = at
    return
  }
  if (!car.pending) return startLap(race, car, at)

  const safetyCar = isSafetyCarLap(car.lap, race.conditions)
  const rival = race.rivals[car.id - 1]
  if (rival) {
    race.notes.push({
      car: car.id,
      at,
      lap: car.lap,
      tyre: car.pending,
      reason: rival.brain.reason({
        safetyCar,
        usedTyres: [car.start, ...car.stops.map(s => s.tyre)],
        nextTyre: car.pending,
        stopsLeftAfter: rival.plan.stops.filter(s => s.lap > car.lap).length,
        percent: tyrePercent(car.tyre, car.tyreAge),
      }),
    })
  }
  car.stops.push({ lap: car.lap, tyre: car.pending })
  car.tyre = car.pending
  car.tyreAge = 0
  car.pending = null
  car.phase = 'pit'
  car.phaseStart = at
  car.phaseEnd = at + pitLoss(safetyCar)
}

/** Yarış saatini ilerletir. Sonuç adım boyundan bağımsızdır. */
export function advance(race: Race, ms: number): void {
  race.clock += ms
  for (const car of allCars(race)) {
    while (car.phase !== 'finished' && car.phaseEnd <= race.clock) endPhase(race, car)
  }
}

function canChoose(car: CarState): boolean {
  return car.phase !== 'finished' && car.lap + (car.phase === 'pit' ? 1 : 0) < LAPS
}

/** Kullanıcının tur sonunda uygulanacak kararı; null iptal eder (FR-005). */
export function choose(race: Race, tyre: Tyre | null): void {
  if (canChoose(race.user)) race.user.pending = tyre
}

const distance = (car: CarState, clock: number): number =>
  car.phase === 'running' ? car.lap - 1 + (clock - car.phaseStart) / (car.phaseEnd - car.phaseStart) : car.lap

/** Aracın verilen konuma ilk vardığı an. */
function timeAt(car: CarState, d: number): number {
  const lap = car.log[Math.max(0, Math.ceil(d) - 1)]!
  return lap.start + (d - Math.max(0, Math.ceil(d) - 1)) * (lap.end - lap.start)
}

/** a, b'nin ne kadar önünde (ms); eksi: gerisinde. */
function gap(a: CarState, b: CarState, clock: number): number {
  if (a.phase === 'finished' && b.phase === 'finished') return b.totalMs - a.totalMs
  const x = distance(a, clock)
  const y = distance(b, clock)
  if (x === y) return Math.round(timeAt(b, y) - timeAt(a, x))
  return x > y ? Math.round(clock - timeAt(a, y)) : -Math.round(clock - timeAt(b, x))
}

function carView(race: Race, car: CarState, leader: CarState): CarView {
  const progress = car.phase === 'running' ? distance(car, race.clock) - (car.lap - 1) : 1
  return {
    id: car.id, lap: car.lap, phase: car.phase, progress, tyre: car.tyre,
    percent: tyrePercent(car.tyre, car.tyreAge + (car.phase === 'running' ? Math.max(0, progress) : 0)),
    start: car.start, stops: car.stops,
    enteringPit: car.phase === 'running' && car.pending !== null && progress > PIT_ENTRY,
    slowed: inSafetyCar(race, car),
    behindMs: car === leader ? 0 : gap(leader, car, race.clock),
  }
}

const inSafetyCar = (race: Race, car: CarState): boolean =>
  car.phase !== 'finished' && isSafetyCarLap(car.lap, race.conditions)

/** Arayüzün görebileceği her şey. Gelecekteki olaylar ve robotların planları burada yoktur (FR-014). */
export function view(race: Race): RaceView {
  const { user, clock } = race
  const cars = allCars(race)
  // Önce konum, sonra oraya önce varan, sonra küçük numara (FR-007).
  const ranked = [...cars].sort((a, b) => distance(b, clock) - distance(a, clock) || -gap(a, b, clock) || a.id - b.id)
  const at = ranked.indexOf(user)
  const rival = ranked[at === 0 ? 1 : at - 1]!
  const start = race.conditions.safetyCarLap
  // Araçlardan biri o tura girmeden hiçbir şey belli edilmez.
  const known = start !== null && cars.some(c => c.lap >= start)
  const decisionLap = user.lap + (user.phase === 'pit' ? 1 : 0)
  const cheap = known && user.phase !== 'finished' && isSafetyCarLap(decisionLap, race.conditions)
  const onTrack = cars.some(c => inSafetyCar(race, c))
  return {
    clock,
    cars: cars.map(c => carView(race, c, ranked[0]!)),
    order: ranked.map(c => c.id),
    position: at + 1,
    rivalId: rival.id,
    gapMs: gap(user, rival, clock),
    pending: user.pending,
    canChoose: canChoose(user),
    needsSecondTyre: !isValid(user),
    safetyCar: cheap ? 'active' : !onTrack ? 'none' : decisionLap < start! ? 'soon' : 'leaving',
    pitLossMs: pitLoss(cheap),
    // Araçlar sırayla ilerletildiği için kayıt sırası adım boyuna bağlıdır; burada düzeltilir.
    notes: [...race.notes].sort((a, b) => a.at - b.at || a.car - b.car),
  }
}

export function result(race: Race): RaceResult | null {
  const cars = allCars(race)
  if (cars.some(c => c.phase !== 'finished')) return null
  const entries = cars.map(c => ({ ms: c.totalMs, valid: isValid(c) }))
  const order = rankCars(entries)
  const position = order.indexOf(0) + 1
  const other = entries[order[position === 1 ? 1 : 0]!]!
  const me = entries[0]!
  return {
    order, position,
    marginMs: Math.abs(me.ms - other.ms),
    reason: me.valid !== other.valid ? 'ruleBroken' : me.ms === other.ms ? 'tie' : 'faster',
    times: entries.map(e => e.ms),
  }
}
