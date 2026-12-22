import { BASE_LAP_MS, PIT_LOSS_MS, PIT_LOSS_SAFETY_CAR_MS, SAFETY_CAR, STYLE, TYRES } from './config'
import type { Conditions, Plan, Tyre } from './types'

function wearLoss(tyre: Tyre, age: number): number {
  const t = TYRES[tyre]
  const wear = Math.min(age, t.life)
  return t.linear * wear + t.quadratic * wear * wear
}

const averageLoss = (tyre: Tyre): number =>
  Array.from({ length: STYLE.stintLaps }, (_, age) => wearLoss(tyre, age)).reduce((a, b) => a + b) / STYLE.stintLaps
const AVERAGE_LOSS: Record<Tyre, number> = { S: averageLoss('S'), M: averageLoss('M'), H: averageLoss('H') }

/**
 * Yaş: lastiğin tur başlarken tamamlamış olduğu tur sayısı (FR-002, FR-003).
 * style: -1 en koruyucu, 0 kullanıcı, 1 en atak (FR-032).
 */
export function lapTime(tyre: Tyre, age: number, safetyCar: boolean, style = 0): number {
  const loss = wearLoss(tyre, age)
  const pace = (style > 0 ? STYLE.attack : STYLE.save) * AVERAGE_LOSS[tyre]
  return BASE_LAP_MS + TYRES[tyre].offset + loss + Math.round(style * STYLE.strength * (loss - pace)) +
    (safetyCar ? SAFETY_CAR.slowdownMs : 0)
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
