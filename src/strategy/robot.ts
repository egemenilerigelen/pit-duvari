import { FIELD_STEP_MS, FIELD_WIDTH_MS, ROBOT_ERROR_MS } from '../sim/config'
import { stream } from '../sim/rng'
import type { Difficulty, Plan, Random, ReasonInput, RobotBrain, RobotKnowledge, RobotReason } from '../sim/types'
import { rivalDrivers } from './drivers'
import { allPlans, allPlanTimes } from './plans'

export type ErrorRange = readonly [min: number, max: number]

/** Robotun en iyi plandan ne kadar yavaş plan seçeceği; index 0 en güçlü robot (FR-011, FR-012). */
export function errorRange(difficulty: Difficulty, index: number): ErrorRange {
  const [min, max] = ROBOT_ERROR_MS[difficulty]
  const slower = min + index * FIELD_STEP_MS
  return index === 0 ? [min, max] : [slower, slower + FIELD_WIDTH_MS]
}

/** Yapılmış değişimleri koruyan ve kalanları henüz gelmemiş turlarda olan plan mı? */
function isPossible(p: Plan, { done, lap, avoidStart }: RobotKnowledge): boolean {
  if (!done) return p.start !== avoidStart
  return p.start === done.start &&
    done.stops.every((s, i) => p.stops[i]?.lap === s.lap && p.stops[i]?.tyre === s.tyre) &&
    p.stops.slice(done.stops.length).every(s => s.lap >= lap)
}

/** Kendi tarzıyla en iyi planı hesaplar, sonra hata aralığından birini seçer (FR-011, FR-012). */
export function chooseRobotPlan(known: RobotKnowledge, [min, max]: ErrorRange, random: Random, style = 0): Plan {
  const allTimes = allPlanTimes({ safetyCarLap: known.safetyCarLap }, style)
  const plans: Plan[] = []
  const times: number[] = []
  allPlans().forEach((p, i) => { if (isPossible(p, known)) { plans.push(p); times.push(allTimes[i]!) } })
  // Kural sağlanamayacak kadar geç kalındıysa yapılmış plan sürer.
  if (plans.length === 0) return known.done!
  const best = times.reduce((a, b) => Math.min(a, b))
  const outside = times.map(t => Math.max(min - (t - best), t - best - max, 0))
  const nearest = outside.reduce((a, b) => Math.min(a, b))
  const options = plans.filter((_, i) => outside[i] === nearest)
  return options[Math.floor(random() * options.length)]!
}

/** Sırayla ilk doğru neden (FR-015). */
export function robotReason(i: ReasonInput): RobotReason {
  if (i.safetyCar) return { kind: 'safetyCar' }
  const needsSecond = i.usedTyres.every(t => t === i.usedTyres[0]) && i.nextTyre !== i.usedTyres[0]
  if (needsSecond && i.stopsLeftAfter === 0) return { kind: 'secondTyre', percent: i.percent }
  return { kind: 'wear', percent: i.percent }
}

export function createRobot(range: ErrorRange, random: Random, style = 0): RobotBrain {
  return { style, plan: known => chooseRobotPlan(known, range, random, style), reason: robotReason }
}

/** Yarıştaki 9 robot, en güçlüsünden başlayarak; her birinin rastgeleliği ayrıdır (FR-024). */
export function createField(difficulty: Difficulty, seed: number): RobotBrain[] {
  return rivalDrivers(seed).map((d, i) => createRobot(errorRange(difficulty, i), stream(seed, 'robot', i), d.style))
}
