import { ROBOT_ERROR_MS } from '../sim/config'
import type { Difficulty, Plan, Random, ReasonInput, RobotBrain, RobotKnowledge, RobotReason } from '../sim/types'
import { allPlans, planTime } from './plans'

/** Yapılmış değişimleri koruyan ve kalanları henüz gelmemiş turlarda olan planlar. */
function possiblePlans({ done, lap, avoidStart }: RobotKnowledge): readonly Plan[] {
  if (!done) return allPlans().filter(p => p.start !== avoidStart)
  return allPlans().filter(p =>
    p.start === done.start &&
    done.stops.every((s, i) => p.stops[i]?.lap === s.lap && p.stops[i]?.tyre === s.tyre) &&
    p.stops.slice(done.stops.length).every(s => s.lap >= lap))
}

/** En iyi planı hesaplar, sonra zorluğun hata aralığından birini seçer (FR-011, FR-012). */
export function chooseRobotPlan(known: RobotKnowledge, difficulty: Difficulty, random: Random): Plan {
  const plans = possiblePlans(known)
  // Kural sağlanamayacak kadar geç kalındıysa yapılmış plan sürer.
  if (plans.length === 0) return known.done!
  const conditions = { safetyCarLap: known.safetyCarLap }
  const times = plans.map(p => planTime(p, conditions))
  const best = times.reduce((a, b) => Math.min(a, b))
  const [min, max] = ROBOT_ERROR_MS[difficulty]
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

export function createRobot(difficulty: Difficulty, random: Random): RobotBrain {
  return { plan: known => chooseRobotPlan(known, difficulty, random), reason: robotReason }
}
