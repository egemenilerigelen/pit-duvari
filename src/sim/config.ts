import type { Difficulty, Tyre } from './types'

/** Bütün sayılar burada. Gerekçeleri: specs/001-pit-strategy-race/research.md */
export const LAPS = 20
export const BASE_LAP_MS = 90_000

export const TYRES: Record<Tyre, { offset: number; linear: number; quadratic: number; life: number }> = {
  S: { offset: 0, linear: 100, quadratic: 60, life: 12 },
  M: { offset: 600, linear: 60, quadratic: 40, life: 18 },
  H: { offset: 1800, linear: 30, quadratic: 15, life: 28 },
}

export const PIT_LOSS_MS = 20_000
export const PIT_LOSS_SAFETY_CAR_MS = 10_000

export const SAFETY_CAR = { chance: 0.7, firstLap: 5, lastLap: 15, duration: 3, slowdownMs: 30_000 }

export const RIVALS = 9

/** En güçlü robotun en iyi plana göre ne kadar yavaş plan seçeceği (ms). */
export const ROBOT_ERROR_MS: Record<Difficulty, [min: number, max: number]> = {
  easy: [5_000, 10_000],
  medium: [0, 5_000],
  hard: [0, 0],
}
/** Sonraki her robotun aralığı bu kadar daha yavaş başlar ve WIDTH kadar geniştir (ms). */
export const FIELD_STEP_MS = 2_500
export const FIELD_WIDTH_MS = 5_000

/** 1 saniye oynatma = 20 saniye yarış. */
export const PLAYBACK_SPEED = 20

/**
 * Sürüş tarzı (FR-032). Aşınma tarzla `strength` oranında artar veya azalır; karşılığında her tur
 * lastiğin ortalama aşınmasının `attack` veya `save` katı kadar hız kazanılır veya kaybedilir.
 * Katsayılar, bütün tarzların en iyi planları denk olacak biçimde ölçülerek seçildi (SC-009).
 */
export const STYLE = { strength: 0.4, attack: 0.55, save: 1.02, stintLaps: 10 }

/** Kalkışta art arda iki sıra arasındaki zaman farkı (FR-001). */
export const GRID_STEP_MS = 250
