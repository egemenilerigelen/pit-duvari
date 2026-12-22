import { LAPS } from './config'
import { drawSafetyCar, stream } from './rng'
import { decideWinner, isSafetyCarLap, isValid, lapTime, pitLoss, tyrePercent } from './rules'
import type { Conditions, Difficulty, Owner, Plan, RobotBrain, RobotNote, Stop, Tyre } from './types'

export interface CarState {
  owner: Owner
  lap: number
  phase: 'running' | 'pit' | 'finished'
  phaseStart: number
  phaseEnd: number
  tyre: Tyre
  tyreAge: number
  start: Tyre
  stops: Stop[]
  pending: Tyre | null
  totalMs: number
  /** Tamamlanan ve süren turların başlangıç ve bitişi; fark hesabı için. */
  log: { start: number; end: number }[]
}

export interface Race {
  seed: number
  difficulty: Difficulty
  conditions: Conditions
  clock: number
  cars: Record<Owner, CarState>
  robotPlan: Plan
  robotNotes: RobotNote[]
  robot: RobotBrain
}

export interface RaceResult {
  winner: Owner
  marginMs: number
  reason: 'faster' | 'tie' | 'ruleBroken'
  userMs: number
  robotMs: number
}

export interface CarView {
  lap: number
  phase: CarState['phase']
  /** Turun ne kadarı bitti, 0-1. Duruşta 1. */
  progress: number
  tyre: Tyre
  percent: number
  start: Tyre
  stops: Stop[]
  /** Bu turun sonunda pite girecek (yalnızca pit yoluna sapınca görünür). */
  enteringPit: boolean
}

export interface RaceView {
  clock: number
  user: CarView
  robot: CarView
  pending: Tyre | null
  canChoose: boolean
  needsSecondTyre: boolean
  /** Artı: kullanıcı önde. */
  gapMs: number
  /** soon: yalnızca rakip o turda; active: şimdiki karar ucuz; leaving: kullanıcı için bitti, araç hâlâ pistte. */
  safetyCar: 'none' | 'soon' | 'active' | 'leaving'
  /** Şimdi verilecek kararın kaybı. */
  pitLossMs: number
  notes: RobotNote[]
}

const PIT_ENTRY = 0.92

export function createRace(o: { seed: number; difficulty: Difficulty; startTyre: Tyre; robot: RobotBrain }): Race {
  const conditions = { safetyCarLap: drawSafetyCar(stream(o.seed, 'safetyCar')) }
  const robotPlan = o.robot.plan({ lap: 1, done: null, safetyCarLap: null, avoidStart: o.startTyre })
  const car = (owner: Owner, tyre: Tyre): CarState => ({
    owner, lap: 0, phase: 'running', phaseStart: 0, phaseEnd: 0, tyre, tyreAge: 0,
    start: tyre, stops: [], pending: null, totalMs: 0, log: [],
  })
  const race: Race = {
    seed: o.seed, difficulty: o.difficulty, conditions, clock: 0,
    cars: { user: car('user', o.startTyre), robot: car('robot', robotPlan.start) },
    robotPlan, robotNotes: [], robot: o.robot,
  }
  startLap(race, race.cars.user, 0)
  startLap(race, race.cars.robot, 0)
  return race
}

function startLap(race: Race, car: CarState, at: number): void {
  car.lap++
  car.phase = 'running'
  car.phaseStart = at
  car.phaseEnd = at + lapTime(car.tyre, car.tyreAge, isSafetyCarLap(car.lap, race.conditions))
  car.log.push({ start: at, end: car.phaseEnd })
  if (car.owner !== 'robot') return
  if (car.lap === race.conditions.safetyCarLap) {
    race.robotPlan = race.robot.plan({
      lap: car.lap, done: { start: car.start, stops: [...car.stops] }, safetyCarLap: car.lap,
    })
  }
  car.pending = race.robotPlan.stops.find(s => s.lap === car.lap)?.tyre ?? null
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
  if (car.owner === 'robot') {
    race.robotNotes.push({
      lap: car.lap,
      tyre: car.pending,
      reason: race.robot.reason({
        safetyCar,
        usedTyres: [car.start, ...car.stops.map(s => s.tyre)],
        nextTyre: car.pending,
        stopsLeftAfter: race.robotPlan.stops.filter(s => s.lap > car.lap).length,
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
  for (const car of [race.cars.user, race.cars.robot]) {
    while (car.phase !== 'finished' && car.phaseEnd <= race.clock) endPhase(race, car)
  }
}

function canChoose(car: CarState): boolean {
  return car.phase !== 'finished' && car.lap + (car.phase === 'pit' ? 1 : 0) < LAPS
}

/** Kullanıcının tur sonunda uygulanacak kararı; null iptal eder (FR-005). */
export function choose(race: Race, tyre: Tyre | null): void {
  if (canChoose(race.cars.user)) race.cars.user.pending = tyre
}

const distance = (car: CarState, clock: number): number =>
  car.phase === 'running' ? car.lap - 1 + (clock - car.phaseStart) / (car.phaseEnd - car.phaseStart) : car.lap

/** Aracın verilen konuma ilk vardığı an. */
function timeAt(car: CarState, d: number): number {
  const lap = car.log[Math.max(0, Math.ceil(d) - 1)]!
  return lap.start + (d - Math.max(0, Math.ceil(d) - 1)) * (lap.end - lap.start)
}

function gap(race: Race): number {
  const { user, robot } = race.cars
  if (user.phase === 'finished' && robot.phase === 'finished') return robot.totalMs - user.totalMs
  const u = distance(user, race.clock)
  const r = distance(robot, race.clock)
  if (u === r) return Math.round(timeAt(robot, r) - timeAt(user, u))
  return u > r ? Math.round(race.clock - timeAt(user, r)) : -Math.round(race.clock - timeAt(robot, u))
}

function carView(race: Race, car: CarState): CarView {
  const progress = car.phase === 'running' ? distance(car, race.clock) - (car.lap - 1) : 1
  return {
    lap: car.lap, phase: car.phase, progress, tyre: car.tyre,
    percent: tyrePercent(car.tyre, car.tyreAge + (car.phase === 'running' ? progress : 0)),
    start: car.start, stops: car.stops,
    enteringPit: car.phase === 'running' && car.pending !== null && progress > PIT_ENTRY,
  }
}

const inSafetyCar = (race: Race, car: CarState): boolean =>
  car.phase !== 'finished' && isSafetyCarLap(car.lap, race.conditions)

/** Arayüzün görebileceği her şey. Gelecekteki olaylar ve robotun planı burada yoktur (FR-014). */
export function view(race: Race): RaceView {
  const { user, robot } = race.cars
  const start = race.conditions.safetyCarLap
  // Araçlardan biri o tura girmeden hiçbir şey belli edilmez.
  const known = start !== null && (user.lap >= start || robot.lap >= start)
  const decisionLap = user.lap + (user.phase === 'pit' ? 1 : 0)
  const cheap = known && user.phase !== 'finished' && isSafetyCarLap(decisionLap, race.conditions)
  const onTrack = inSafetyCar(race, user) || inSafetyCar(race, robot)
  return {
    clock: race.clock,
    user: carView(race, user),
    robot: carView(race, robot),
    pending: user.pending,
    canChoose: canChoose(user),
    needsSecondTyre: !isValid(user),
    gapMs: gap(race),
    safetyCar: cheap ? 'active' : !onTrack ? 'none' : decisionLap < start! ? 'soon' : 'leaving',
    pitLossMs: pitLoss(cheap),
    notes: race.robotNotes,
  }
}

export function result(race: Race): RaceResult | null {
  const { user, robot } = race.cars
  if (user.phase !== 'finished' || robot.phase !== 'finished') return null
  const u = { ms: user.totalMs, valid: isValid(user) }
  const r = { ms: robot.totalMs, valid: isValid(robot) }
  return {
    winner: decideWinner(u, r),
    marginMs: Math.abs(u.ms - r.ms),
    reason: u.valid !== r.valid ? 'ruleBroken' : u.ms === r.ms ? 'tie' : 'faster',
    userMs: u.ms, robotMs: r.ms,
  }
}
