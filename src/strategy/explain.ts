import { LAPS } from '../sim/config'
import { isSafetyCarLap, isValid, pitLoss } from '../sim/rules'
import type { Conditions, Plan, Tyre } from '../sim/types'
import { allPlans, planTime, samePlan } from './plans'

export type Advice =
  | { kind: 'shift'; plan: Plan; marginMs: number; tyre: Tyre; fromLap: number; toLap: number }
  | { kind: 'plan'; plan: Plan; marginMs: number }

/**
 * Kaybeden kullanıcıya, aynı yarışta kazandıracağı hesaplanmış bir karar.
 * Robot yalnızca kullanıcının başlangıç lastiğine bakar (FR-029); öneri onu değiştirmediği
 * için robotun süresi sabittir (FR-021).
 */
export function explain(user: Plan, robotMs: number, conditions: Conditions): Advice | null {
  let shift: Advice | null = null
  user.stops.forEach((stop, i) => {
    const from = (user.stops[i - 1]?.lap ?? 0) + 1
    const to = (user.stops[i + 1]?.lap ?? LAPS) - 1
    for (let lap = from; lap <= to; lap++) {
      const plan = { start: user.start, stops: user.stops.map((s, j) => (j === i ? { ...s, lap } : s)) }
      const marginMs = robotMs - planTime(plan, conditions)
      if (lap !== stop.lap && isValid(plan) && marginMs >= 0 && marginMs > (shift?.marginMs ?? -1)) {
        shift = { kind: 'shift', plan, marginMs, tyre: stop.tyre, fromLap: stop.lap, toLap: lap }
      }
    }
  })
  if (shift) return shift

  let best: Plan | null = null
  let bestMs = Infinity
  for (const plan of allPlans()) {
    if (plan.start !== user.start) continue
    const ms = planTime(plan, conditions)
    if (ms < bestMs) [best, bestMs] = [plan, ms]
  }
  return best && bestMs <= robotMs ? { kind: 'plan', plan: best, marginMs: robotMs - bestMs } : null
}

/** Süre farkının ne kadarı duruşlardan, ne kadarı pistteki hızdan. Artı: kullanıcı daha yavaş. */
export function breakdown(user: Plan, robot: Plan, conditions: Conditions): { pitMs: number; driveMs: number } {
  const pit = (p: Plan) => p.stops.reduce((sum, s) => sum + pitLoss(isSafetyCarLap(s.lap, conditions)), 0)
  const pitMs = pit(user) - pit(robot)
  return { pitMs, driveMs: planTime(user, conditions) - planTime(robot, conditions) - pitMs }
}

export interface ComparedPlan { plan: Plan; ms: number; isUser: boolean; valid: boolean }

/** Bütün planlar kısadan uzuna; kullanıcının planı her durumda listededir (FR-022). */
export function comparePlans(conditions: Conditions, user: Plan): ComparedPlan[] {
  const rows = allPlans().map(plan => ({ plan, ms: planTime(plan, conditions), isUser: samePlan(plan, user), valid: true }))
  if (!rows.some(r => r.isUser)) rows.push({ plan: user, ms: planTime(user, conditions), isUser: true, valid: isValid(user) })
  return rows.sort((a, b) => a.ms - b.ms)
}
