import { BASE_LAP_MS, PIT_LOSS_MS, PIT_LOSS_SAFETY_CAR_MS, SAFETY_CAR, TYRES } from './config'
import type { Conditions, Owner, Plan, Tyre } from './types'

/** Yaş: lastiğin tur başlarken tamamlamış olduğu tur sayısı (FR-002, FR-003). */
export function lapTime(tyre: Tyre, age: number, safetyCar: boolean): number {
  const t = TYRES[tyre]
  const wear = Math.min(age, t.life)
  return BASE_LAP_MS + t.offset + t.linear * wear + t.quadratic * wear * wear + (safetyCar ? SAFETY_CAR.slowdownMs : 0)
}

export function pitLoss(safetyCar: boolean): number {
  return safetyCar ? PIT_LOSS_SAFETY_CAR_MS : PIT_LOSS_MS
}

export function isSafetyCarLap(lap: number, { safetyCarLap }: Conditions): boolean {
  return safetyCarLap !== null && lap >= safetyCarLap && lap < safetyCarLap + SAFETY_CAR.duration
}

export function tyrePercent(tyre: Tyre, age: number): number {
  return Math.max(0, 100 * (1 - age / TYRES[tyre].life))
}

/** En az iki farklı lastik türü kullanılmalı (FR-006). */
export function isValid(plan: Plan): boolean {
  return plan.stops.some(s => s.tyre !== plan.start)
}

/** Önce kural uyumu, sonra süre; eşitlikte kullanıcı (FR-006, FR-007). */
export function decideWinner(user: { ms: number; valid: boolean }, robot: { ms: number; valid: boolean }): Owner {
  if (user.valid !== robot.valid) return user.valid ? 'user' : 'robot'
  return user.ms <= robot.ms ? 'user' : 'robot'
}
