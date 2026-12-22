import { describe, expect, it } from 'vitest'
import { TYRES } from '../src/sim/config'
import { advance, createRace, result } from '../src/sim/race'
import { pickInt, stream } from '../src/sim/rng'
import type { Difficulty, Plan, Tyre } from '../src/sim/types'
import { allPlans, planTime } from '../src/strategy/plans'
import { createRobot } from '../src/strategy/robot'

const tyres: Tyre[] = ['S', 'M', 'H']

it('üç başlangıç lastiği de en iyinin 5 saniye içindedir (SC-006)', () => {
  const time = (p: Plan) => planTime(p, { safetyCarLap: null })
  const best = Math.min(...allPlans().map(time))
  for (const t of tyres) expect(Math.min(...allPlans().filter(p => p.start === t).map(time)) - best).toBeLessThanOrEqual(5000)
})

describe('örnek acemi oyuncu (SC-008, research.md §4)', () => {
  const winRate = (difficulty: Difficulty) => {
    const N = 600
    let wins = 0
    for (let seed = 1; seed <= N; seed++) {
      const rnd = stream(seed + 100000, 'robot')
      const start = tyres[pickInt(rnd, 0, 2)]!
      const r = createRace({ seed, difficulty, startTyre: start, robot: createRobot(difficulty, stream(seed, 'robot')) })
      while (!result(r)) advance(r, 200000)
      const sc = r.conditions.safetyCarLap
      const next = tyres.filter(t => t !== start)[pickInt(rnd, 0, 1)]!
      let lap = Math.max(3, Math.min(17, Math.round(TYRES[start].life * 0.65) + pickInt(rnd, -2, 2)))
      if (sc !== null && lap >= sc && rnd() < 0.5) lap = sc
      if (planTime({ start, stops: [{ lap, tyre: next }] }, r.conditions) <= r.cars.robot.totalMs) wins++
    }
    return (100 * wins) / N
  }
  it('Kolay %45-70, Orta %20-45, Zor Ortadan düşük kazandırır', () => {
    const [easy, medium, hard] = [winRate('easy'), winRate('medium'), winRate('hard')]
    console.log(`kazanma oranı: Kolay %${easy.toFixed(0)}, Orta %${medium.toFixed(0)}, Zor %${hard.toFixed(0)}`)
    expect(easy).toBeGreaterThanOrEqual(45)
    expect(easy).toBeLessThanOrEqual(70)
    expect(medium).toBeGreaterThanOrEqual(20)
    expect(medium).toBeLessThanOrEqual(45)
    expect(hard).toBeLessThan(medium)
  }, 30_000)
})
