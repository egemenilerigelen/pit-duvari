import { describe, expect, it } from 'vitest'
import { TYRES } from '../src/sim/config'
import { advance, createRace, result, view } from '../src/sim/race'
import { pickInt, stream } from '../src/sim/rng'
import type { Difficulty, Plan, Tyre } from '../src/sim/types'
import { DRIVERS, rivalDrivers } from '../src/strategy/drivers'
import { allPlans, allPlanTimes, planTime } from '../src/strategy/plans'
import { createField } from '../src/strategy/robot'

const tyres: Tyre[] = ['S', 'M', 'H']

it('üç başlangıç lastiği de en iyinin 5 saniye içindedir (SC-006)', () => {
  const time = (p: Plan) => planTime(p, { safetyCarLap: null })
  const best = Math.min(...allPlans().map(time))
  for (const t of tyres) expect(Math.min(...allPlans().filter(p => p.start === t).map(time)) - best).toBeLessThanOrEqual(5000)
})

it('hiçbir sürüş tarzı genelde üstün değildir (SC-009)', () => {
  const best = (safetyCarLap: number | null, style: number) => allPlanTimes({ safetyCarLap }, style).reduce((a, b) => Math.min(a, b))
  const laps = Array.from({ length: 11 }, (_, i) => i + 5)
  // Sürücünün, yer aldığı yarışlarda gridde kullanıcıya göre ortalama yeri
  const grid = new Map<string, number[]>()
  for (let seed = 1; seed <= 300; seed++) {
    const r = createRace({ seed, difficulty: 'easy', startTyre: 'M', rivals: createField('easy', seed) })
    rivalDrivers(seed).forEach((d, i) => grid.set(d.name, [...(grid.get(d.name) ?? []), r.rivals[i]!.car.gridMs - r.user.gridMs]))
  }
  for (const { name, style } of DRIVERS) {
    const start = grid.get(name)!.reduce((a, b) => a + b) / grid.get(name)!.length
    const calm = start + best(null, style) - best(null, 0)
    const mean = start + laps.reduce((sum, l) => sum + best(l, style) - best(l, 0), 0) / laps.length
    console.log('tarz', name, style, Math.round(calm), Math.round(mean))
    expect(Math.abs(calm), name).toBeLessThanOrEqual(1000)
    expect(Math.abs(mean), name).toBeLessThanOrEqual(1000)
  }
})

it('aynı lastikteki araçlar değişim beklemeden yer değiştirir (SC-010)', () => {
  let moved = 0
  const N = 100
  for (let seed = 1; seed <= N; seed++) {
    const r = createRace({ seed, difficulty: 'easy', startTyre: 'M', rivals: createField('easy', seed) })
    const seen = new Set<string>()
    let swapped = false
    while (r.user.lap <= 4) {
      advance(r, 2000)
      const v = view(r)
      const fresh = v.order.filter(id => v.cars[id]!.stops.length === 0)
      fresh.forEach((a, i) => fresh.slice(i + 1).forEach(b => {
        if (v.cars[a]!.start !== v.cars[b]!.start) return
        if (seen.has(`${b}>${a}`)) swapped = true
        seen.add(`${a}>${b}`)
      }))
    }
    if (swapped) moved++
  }
  console.log('yer değiştirme', moved)
  expect(moved).toBeGreaterThanOrEqual(90)
})

describe('örnek acemi oyuncu (SC-008, research.md §4)', () => {
  const play = (difficulty: Difficulty) => {
    const N = 600
    let wins = 0, podiums = 0, positions = 0
    for (let seed = 1; seed <= N; seed++) {
      const rnd = stream(seed + 100000, 'robot')
      const start = tyres[pickInt(rnd, 0, 2)]!
      const r = createRace({ seed, difficulty, startTyre: start, rivals: createField(difficulty, seed) })
      while (!result(r)) advance(r, 200000)
      const sc = r.conditions.safetyCarLap
      const next = tyres.filter(t => t !== start)[pickInt(rnd, 0, 1)]!
      let lap = Math.max(3, Math.min(17, Math.round(TYRES[start].life * 0.65) + pickInt(rnd, -2, 2)))
      if (sc !== null && lap >= sc && rnd() < 0.5) lap = sc
      const ms = r.user.gridMs + planTime({ start, stops: [{ lap, tyre: next }] }, r.conditions)
      const position = 1 + r.rivals.filter(x => x.car.totalMs < ms).length
      if (position === 1) wins++
      if (position <= 3) podiums++
      positions += position
    }
    return { win: (100 * wins) / N, podium: (100 * podiums) / N, mean: positions / N }
  }
  it('kazanma oranı ve ortalama sıra zorluğa göre kötüleşir', () => {
    const [easy, medium, hard] = [play('easy'), play('medium'), play('hard')]
    console.log('acemi', JSON.stringify({ easy, medium, hard }))
    expect(easy.win).toBeGreaterThanOrEqual(35)
    expect(easy.win).toBeLessThanOrEqual(60)
    expect(easy.podium).toBeGreaterThanOrEqual(60)
    expect(medium.win).toBeGreaterThanOrEqual(12)
    expect(medium.win).toBeLessThanOrEqual(35)
    expect(hard.win).toBeLessThan(medium.win)
    expect(medium.mean).toBeGreaterThan(easy.mean)
    expect(hard.mean).toBeGreaterThan(medium.mean)
  }, 30_000)
})
