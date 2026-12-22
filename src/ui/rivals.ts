import { RIVALS } from '../sim/config'
import { pickInt, stream } from '../sim/rng'

/** Uydurma adlar, yalnızca ekranda görünür; robotun kararlarını etkilemez (FR-028). */
export const NAMES = [
  'Karvel', 'Montero', 'Varga', 'Duvrel', 'Okaro', 'Kellner',
  'Lindqvist', 'Brandis', 'Sorvino', 'Tarhan', 'Nakari', 'Halden',
] as const

/** Yarıştaki 9 rakibin adları, en güçlüsünden başlayarak; bir yarışta ad tekrarlanmaz. */
export function rivalNames(seed: number): string[] {
  const random = stream(seed, 'rival')
  const left: string[] = [...NAMES]
  return Array.from({ length: RIVALS }, () => left.splice(pickInt(random, 0, left.length - 1), 1)[0]!)
}

/** En güçlü rakibi öncekinden farklı olan yeni yarış numarası. */
export function nextSeed(random: () => number, previous?: number): number {
  let seed: number
  do seed = 1 + Math.floor(random() * 9999)
  while (previous !== undefined && rivalNames(seed)[0] === rivalNames(previous)[0])
  return seed
}
