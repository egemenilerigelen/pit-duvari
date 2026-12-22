import { BASE_LAP_MS, PIT_LOSS_MS, PIT_LOSS_SAFETY_CAR_MS, SAFETY_CAR, TYRES } from './config'
import type { Conditions, Plan, Tyre } from './types'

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

/** Araç numaraları birinciden sonuncuya: önce kural uyumu, sonra süre, eşitlikte küçük numara (FR-006, FR-007). */
export function rankCars(cars: readonly { ms: number; valid: boolean }[]): number[] {
  return cars.map((_, id) => id).sort((a, b) =>
    Number(cars[b]!.valid) - Number(cars[a]!.valid) || cars[a]!.ms - cars[b]!.ms || a - b)
}
