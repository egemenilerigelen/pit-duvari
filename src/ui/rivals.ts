import { pickInt, stream } from '../sim/rng'

/** Uydurma adlar, yalnızca ekranda görünür; robotun kararlarını etkilemez (FR-028). */
export const RIVALS = [
  'Karvel', 'Montero', 'Varga', 'Duvrel', 'Okaro', 'Kellner',
  'Lindqvist', 'Brandis', 'Sorvino', 'Tarhan', 'Nakari', 'Halden',
] as const

export function rivalName(seed: number): string {
  return RIVALS[pickInt(stream(seed, 'rival'), 0, RIVALS.length - 1)]!
}

/** Önceki yarıştakinden farklı bir rakip getiren yeni yarış numarası. */
export function nextSeed(random: () => number, previous?: number): number {
  let seed: number
  do seed = 1 + Math.floor(random() * 9999)
  while (previous !== undefined && rivalName(seed) === rivalName(previous))
  return seed
}
