import { LAPS } from '../sim/config'
import { isSafetyCarLap, isValid, pitLoss } from '../sim/rules'
import type { Conditions, Plan, Tyre } from '../sim/types'
import { allPlans, allPlanTimes, planTime, samePlan } from './plans'

/** position: planın getireceği sıra. marginMs: en hızlı rakiple fark; artı: kullanıcı önde. */
export type Advice = { plan: Plan; position: number; marginMs: number } & (
  | { kind: 'shift'; tyre: Tyre; fromLap: number; toLap: number }
  | { kind: 'plan' })

/**
 * Birinci olamayan kullanıcıya, aynı yarışta birinci yapacak, yoksa sırasını yükseltecek hesaplanmış bir karar.
 * Robotlar yalnızca kullanıcının başlangıç lastiğine bakar (FR-029); öneri onu değiştirmediği
 * için robotların süreleri sabittir (FR-021).
 */
export function explain(user: Plan, rivals: readonly number[], conditions: Conditions, gridMs = 0): Advice | null {
  // Plan süreleri başlangıç çizgisinden sayılır; rakip süreleri de kullanıcının çizgiyi geçtiği ana göre alınır.
  const rivalMs = rivals.map(ms => ms - gridMs)
  const fastest = rivalMs.reduce((a, b) => Math.min(a, b))
  const position = (ms: number) => 1 + rivalMs.filter(r => r < ms).length
  let shift: Advice | null = null
  user.stops.forEach((stop, i) => {
    const from = (user.stops[i - 1]?.lap ?? 0) + 1
    const to = (user.stops[i + 1]?.lap ?? LAPS) - 1
    for (let lap = from; lap <= to; lap++) {
      const plan = { start: user.start, stops: user.stops.map((s, j) => (j === i ? { ...s, lap } : s)) }
      const marginMs = fastest - planTime(plan, conditions)
      if (lap !== stop.lap && isValid(plan) && marginMs >= 0 && marginMs > (shift?.marginMs ?? -1)) {
        shift = { kind: 'shift', plan, position: 1, marginMs, tyre: stop.tyre, fromLap: stop.lap, toLap: lap }
      }
    }
  })
  if (shift) return shift

  const times = allPlanTimes(conditions)
  let best: Plan | null = null
  let bestMs = Infinity
  allPlans().forEach((plan, i) => {
    if (plan.start === user.start && times[i]! < bestMs) [best, bestMs] = [plan, times[i]!]
  })
  const now = isValid(user) ? position(planTime(user, conditions)) : rivalMs.length + 1
  return best && position(bestMs) < now
    ? { kind: 'plan', plan: best, position: position(bestMs), marginMs: fastest - bestMs } : null
}

export interface Finished extends Plan { totalMs: number }

/** Süre farkının ne kadarı duruşlardan, ne kadarı grid sırası dahil pistten. Artı: kullanıcı daha yavaş. */
export function breakdown(user: Finished, rival: Finished, conditions: Conditions): { pitMs: number; driveMs: number } {
  const pit = (p: Plan) => p.stops.reduce((sum, s) => sum + pitLoss(isSafetyCarLap(s.lap, conditions)), 0)
  const pitMs = pit(user) - pit(rival)
  return { pitMs, driveMs: user.totalMs - rival.totalMs - pitMs }
}

export interface ComparedPlan { plan: Plan; ms: number; isUser: boolean; valid: boolean }

/** Bütün planlar kısadan uzuna; kullanıcının planı her durumda listededir (FR-022). */
export function comparePlans(conditions: Conditions, user: Plan): ComparedPlan[] {
  const times = allPlanTimes(conditions)
  const rows = allPlans().map((plan, i) => ({ plan, ms: times[i]!, isUser: samePlan(plan, user), valid: true }))
  if (!rows.some(r => r.isUser)) rows.push({ plan: user, ms: planTime(user, conditions), isUser: true, valid: isValid(user) })
  return rows.sort((a, b) => a.ms - b.ms)
}
