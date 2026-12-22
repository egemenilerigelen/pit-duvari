import { expect, it } from 'vitest'
import { stream } from '../src/sim/rng'
import { DRIVERS, nextSeed, rivalDrivers, styleKind } from '../src/strategy/drivers'

const NAMES = DRIVERS.map(d => d.name)
const rivalNames = (seed: number) => rivalDrivers(seed).map(d => d.name)

it('aynı yarış numarası aynı 9 farklı adı verir, bütün adlar kullanılır (FR-028)', () => {
  const names = Array.from({ length: 500 }, (_, i) => rivalNames(i + 1))
  expect(names).toEqual(Array.from({ length: 500 }, (_, i) => rivalNames(i + 1)))
  expect(names.every(n => n.length === 9 && new Set(n).size === 9)).toBe(true)
  expect(new Set(names.map(n => n[0])).size).toBe(NAMES.length)
})

it('telefondaki üç harfli kısaltmalar karışmaz (FR-031)', () => {
  expect(new Set(NAMES.map(n => n.slice(0, 3))).size).toBe(NAMES.length)
})

it('yeni yarışta en güçlü rakip her zaman değişir (FR-028)', () => {
  const random = stream(1, 'robot')
  let seed = nextSeed(random)
  for (let i = 0; i < 300; i++) {
    const next = nextSeed(random, seed)
    expect(rivalNames(next)[0]).not.toBe(rivalNames(seed)[0])
    seed = next
  }
})

it('gerçek yarışçı adı kullanılmaz (FR-028)', () => {
  const real = ['Hamilton', 'Verstappen', 'Leclerc', 'Norris', 'Alonso', 'Russell', 'Piastri', 'Sainz', 'Vettel', 'Räikkönen', 'Button', 'Rosberg']
  expect(NAMES.filter(r => real.includes(r))).toEqual([])
})

it('tarzlar -1 ile 1 arasında, birbirinden farklı ve toplamda dengelidir (FR-032)', () => {
  const styles = DRIVERS.map(d => d.style)
  expect(new Set(styles).size).toBe(DRIVERS.length)
  expect(styles).not.toContain(0) // tam orta kullanıcınındır
  expect(Math.max(...styles.map(Math.abs))).toBeLessThanOrEqual(1)
  expect(styles.reduce((a, b) => a + b, 0)).toBeCloseTo(0)
  for (const kind of ['attack', 'balanced', 'save']) expect(DRIVERS.filter(d => styleKind(d.style) === kind)).toHaveLength(4)
})
