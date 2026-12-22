import { LAPS } from '../sim/config'
import { isSafetyCarLap, isValid, lapTime, pitLoss } from '../sim/rules'
import type { Conditions, Plan, Tyre } from '../sim/types'

const TYRE_LIST: Tyre[] = ['S', 'M', 'H']
let cache: Plan[] | null = null

/** En fazla 2 değişimli bütün geçerli planlar. */
export function allPlans(): readonly Plan[] {
  if (cache) return cache
  const plans: Plan[] = []
  for (const start of TYRE_LIST) for (let a = 1; a < LAPS; a++) for (const t1 of TYRE_LIST) {
    plans.push({ start, stops: [{ lap: a, tyre: t1 }] })
    for (let b = a + 1; b < LAPS; b++) for (const t2 of TYRE_LIST) {
      plans.push({ start, stops: [{ lap: a, tyre: t1 }, { lap: b, tyre: t2 }] })
    }
  }
  return (cache = plans.filter(isValid))
}

/** Planın toplam yarış süresi; canlı yarışla aynı kuralları kullanır. */
export function planTime(plan: Plan, conditions: Conditions, style = 0): number {
  let total = 0
  let tyre = plan.start
  let age = 0
  let next = 0
  for (let lap = 1; lap <= LAPS; lap++) {
    const safetyCar = isSafetyCarLap(lap, conditions)
    total += lapTime(tyre, age, safetyCar, style)
    age++
    const stop = plan.stops[next]
    if (stop?.lap === lap) {
      total += pitLoss(safetyCar)
      tyre = stop.tyre
      age = 0
      next++
    }
  }
  return total
}

const timeCache = new Map<string, readonly number[]>()

/** `allPlans()` ile aynı sırada bütün planların süreleri; aynı koşul ve tarz bir kez hesaplanır. */
export function allPlanTimes(conditions: Conditions, style = 0): readonly number[] {
  const key = `${conditions.safetyCarLap}/${style}`
  let times = timeCache.get(key)
  if (!times) timeCache.set(key, (times = allPlans().map(p => planTime(p, conditions, style))))
  return times
}

export function samePlan(a: Plan, b: Plan): boolean {
  return a.start === b.start && a.stops.length === b.stops.length &&
    a.stops.every((s, i) => s.lap === b.stops[i]!.lap && s.tyre === b.stops[i]!.tyre)
}
