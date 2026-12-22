import { RIVALS } from '../sim/config'
import { pickInt, stream } from '../sim/rng'

/** style: -1 en koruyucu, 1 en atak; ada bağlıdır ve yarıştan yarışa değişmez (FR-032). */
export interface Driver { name: string; style: number }

/** Uydurma adlar (FR-028). Tarzların toplamı sıfırdır; hiçbir iki sürücü aynı değildir. */
export const DRIVERS: readonly Driver[] = [
  { name: 'Varga', style: 1 }, { name: 'Montero', style: 0.8 }, { name: 'Tarhan', style: 0.6 }, { name: 'Sorvino', style: 0.45 },
  { name: 'Karvel', style: 0.2 }, { name: 'Okaro', style: 0.1 }, { name: 'Duvrel', style: -0.1 }, { name: 'Nakari', style: -0.2 },
  { name: 'Brandis', style: -0.45 }, { name: 'Halden', style: -0.6 }, { name: 'Kellner', style: -0.8 }, { name: 'Lindqvist', style: -1 },
]

export type StyleKind = 'attack' | 'balanced' | 'save'
export const styleKind = (style: number): StyleKind => (style > 0.3 ? 'attack' : style < -0.3 ? 'save' : 'balanced')

/** Yarıştaki 9 rakip, en güçlüsünden başlayarak; bir yarışta sürücü tekrarlanmaz. */
export function rivalDrivers(seed: number): Driver[] {
  const random = stream(seed, 'rival')
  const left = [...DRIVERS]
  return Array.from({ length: RIVALS }, () => left.splice(pickInt(random, 0, left.length - 1), 1)[0]!)
}

/** En güçlü rakibi öncekinden farklı olan yeni yarış numarası. */
export function nextSeed(random: () => number, previous?: number): number {
  let seed: number
  do seed = 1 + Math.floor(random() * 9999)
  while (previous !== undefined && rivalDrivers(seed)[0] === rivalDrivers(previous)[0])
  return seed
}
