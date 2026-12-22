import { expect, it } from 'vitest'
import { stream } from '../src/sim/rng'
import { nextSeed, RIVALS, rivalName } from '../src/ui/rivals'

it('aynı yarış numarası aynı yarışçıyı verir, hepsi kullanılır (FR-028)', () => {
  const names = Array.from({ length: 500 }, (_, i) => rivalName(i + 1))
  expect(names).toEqual(Array.from({ length: 500 }, (_, i) => rivalName(i + 1)))
  expect(new Set(names).size).toBe(RIVALS.length)
})

it('yeni yarışta rakip her zaman değişir (FR-028)', () => {
  const random = stream(1, 'robot')
  let seed = nextSeed(random)
  for (let i = 0; i < 300; i++) {
    const next = nextSeed(random, seed)
    expect(rivalName(next)).not.toBe(rivalName(seed))
    seed = next
  }
})

it('gerçek yarışçı adı kullanılmaz (FR-028)', () => {
  const real = ['Hamilton', 'Verstappen', 'Leclerc', 'Norris', 'Alonso', 'Russell', 'Piastri', 'Sainz', 'Vettel', 'Räikkönen', 'Button', 'Rosberg']
  expect(RIVALS.filter(r => real.includes(r))).toEqual([])
})
