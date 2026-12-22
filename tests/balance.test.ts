import { describe, expect, it } from 'vitest'
import { TYRES } from '../src/sim/config'
import { advance, createRace, result } from '../src/sim/race'
import { pickInt, stream } from '../src/sim/rng'
import type { Difficulty, Plan, Tyre } from '../src/sim/types'
import { allPlans, planTime } from '../src/strategy/plans'
import { createField } from '../src/strategy/robot'

const tyres: Tyre[] = ['S', 'M', 'H']

it('üç başlangıç lastiği de en iyinin 5 saniye içindedir (SC-006)', () => {
  const time = (p: Plan) => planTime(p, { safetyCarLap: null })
  const best = Math.min(...allPlans().map(time))
  for (const t of tyres) expect(Math.min(...allPlans().filter(p => p.start === t).map(time)) - best).toBeLessThanOrEqual(5000)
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
      const ms = planTime({ start, stops: [{ lap, tyre: next }] }, r.conditions)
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
