import { describe, expect, it } from 'vitest'
import { advance, choose, createRace, result } from '../src/sim/race'
import { drawSafetyCar, stream } from '../src/sim/rng'
import { isValid } from '../src/sim/rules'
import type { Difficulty, Plan } from '../src/sim/types'
import { allPlans, allPlanTimes, planTime } from '../src/strategy/plans'
import { chooseRobotPlan, createField, errorRange, robotReason } from '../src/strategy/robot'

const calm = { safetyCarLap: null }
const best = (c: { safetyCarLap: number | null }) => Math.min(...allPlans().map(p => planTime(p, c)))
const scOf = (seed: number) => drawSafetyCar(stream(seed, 'safetyCar'))
const make = (seed: number, difficulty: Difficulty, startTyre: Plan['start'] = 'M') =>
  createRace({ seed, difficulty, startTyre, rivals: createField(difficulty, seed) })
const seeds = Array.from({ length: 60 }, (_, i) => i + 1)

describe('plan hesabı', () => {
  it('4218 geçerli plan vardır, hepsi en fazla 2 değişimlidir', () => {
    expect(allPlans()).toHaveLength(4218)
    expect(allPlans().every(p => isValid(p) && p.stops.length <= 2)).toBe(true)
  })
  it('bütün planların hesabı 50 ms altındadır', () => {
    best({ safetyCarLap: 8 })
    const t = performance.now()
    best({ safetyCarLap: 9 })
    expect(performance.now() - t).toBeLessThan(50)
  })
  it('hesaplanan süre canlı yarışla ms düzeyinde aynıdır', () => {
    for (const seed of seeds) {
      const plan = allPlans()[(seed * 397) % 4218]!
      const r = make(seed, 'hard', plan.start)
      while (!result(r)) {
        choose(r, plan.stops.find(s => s.lap === r.user.lap && r.user.phase === 'running')?.tyre ?? null)
        advance(r, 1000)
      }
      expect(r.user.stops).toEqual(plan.stops)
      expect(r.user.totalMs - r.user.gridMs).toBe(planTime(plan, r.conditions))
    }
  })
})

describe('robot', () => {
  it('Zor seviyede en güçlü robot güvenlik aracı yokken en iyi süreyi yapar (FR-011, SC-003)', () => {
    for (const seed of seeds.filter(s => scOf(s) === null)) for (const tyre of ['S', 'M', 'H'] as const) {
      const r = make(seed, 'hard', tyre)
      while (!result(r)) advance(r, 60000)
      const style = r.rivals[0]!.car.style
      const own = allPlans().filter(p => p.start !== tyre).map(p => planTime(p, calm, style))
      expect(r.rivals[0]!.car.totalMs - r.rivals[0]!.car.gridMs).toBe(Math.min(...own))
    }
  })
  it.each([['easy', 5000, 10000], ['medium', 0, 5000], ['hard', 0, 0]] as const)(
    '%s robot en iyiden %i-%i ms yavaş plan seçer, aynı seed aynı plandır (FR-012)', (difficulty, min, max) => {
      for (const seed of seeds) for (const avoidStart of ['S', 'M', 'H'] as const) {
        const pick = () => chooseRobotPlan({ lap: 1, done: null, safetyCarLap: null, avoidStart }, errorRange(difficulty, 0), stream(seed, 'robot'))
        const loss = planTime(pick(), calm) - best(calm)
        expect(loss).toBeGreaterThanOrEqual(min)
        expect(loss).toBeLessThanOrEqual(max)
        expect(pick()).toEqual(pick())
      }
    })
  it('sonraki robotların aralığı giderek yavaşlar, planları aralığın içindedir (FR-012)', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) for (const seed of seeds.slice(0, 20)) {
      make(seed, difficulty).rivals.slice(1).forEach(({ plan, car }, i) => {
        const [min, max] = errorRange(difficulty, i + 1)
        expect(min).toBeGreaterThan(errorRange(difficulty, i)[0])
        const loss = planTime(plan, calm, car.style) - Math.min(...allPlanTimes(calm, car.style))
        expect(loss).toBeGreaterThanOrEqual(min)
        expect(loss).toBeLessThanOrEqual(max)
      })
    }
  })
  it('güvenlik aracında kalan en iyi plana döner, yaptığı değişimleri korur (FR-013)', () => {
    const done: Plan = { start: 'S', stops: [{ lap: 6, tyre: 'M' }] }
    const p = chooseRobotPlan({ lap: 10, done, safetyCarLap: 10 }, errorRange('hard', 0), stream(1, 'robot'))
    expect(p.stops[0]).toEqual(done.stops[0])
    const options = allPlans().filter(x => x.start === 'S' && x.stops[0]!.lap === 6 && x.stops[0]!.tyre === 'M' && (!x.stops[1] || x.stops[1].lap >= 10))
    expect(planTime(p, { safetyCarLap: 10 })).toBe(Math.min(...options.map(x => planTime(x, { safetyCarLap: 10 }))))
  })
  it('robotun süresi kendi tarzıyla hesaplanan plan süresidir (FR-032)', () => {
    for (const seed of seeds.slice(0, 20)) {
      const r = make(seed, 'medium')
      while (!result(r)) advance(r, 60000)
      for (const { car } of r.rivals) expect(car.totalMs - car.gridMs).toBe(planTime(car, r.conditions, car.style))
    }
  })
  it('aralıkta plan kalmadıysa en yakınını seçer (FR-012)', () => {
    const done: Plan = { start: 'S', stops: [{ lap: 6, tyre: 'M' }, { lap: 9, tyre: 'S' }] }
    expect(chooseRobotPlan({ lap: 12, done, safetyCarLap: 12 }, errorRange('easy', 0), stream(1, 'robot'))).toEqual(done)
  })
  it('her zaman kullanıcıdan farklı lastikle başlar (FR-029)', () => {
    for (const seed of seeds) for (const difficulty of ['easy', 'medium', 'hard'] as const) for (const tyre of ['S', 'M', 'H'] as const) {
      expect(make(seed, difficulty, tyre).rivals[0]!.car.start).not.toBe(tyre)
    }
  })
  it('kullanıcının yarış içi kararlarından etkilenmez (FR-014)', () => {
    for (const seed of seeds.slice(0, 20)) {
      const a = make(seed, 'easy'), b = make(seed, 'easy')
      choose(b, 'S')
      while (!result(a)) advance(a, 60000)
      while (!result(b)) advance(b, 60000)
      expect(a.rivals.map(x => x.car.stops)).toEqual(b.rivals.map(x => x.car.stops))
    }
  })
})

describe('robotun nedeni (FR-015)', () => {
  const base = { safetyCar: false, usedTyres: ['S'] as Plan['start'][], nextTyre: 'M' as const, stopsLeftAfter: 0, percent: 25 }
  it('sırayla ilk doğru nedeni verir', () => {
    expect(robotReason({ ...base, safetyCar: true })).toEqual({ kind: 'safetyCar' })
    expect(robotReason(base)).toEqual({ kind: 'secondTyre', percent: 25 })
    expect(robotReason({ ...base, stopsLeftAfter: 1 })).toEqual({ kind: 'wear', percent: 25 })
    expect(robotReason({ ...base, usedTyres: ['S', 'M'] })).toEqual({ kind: 'wear', percent: 25 })
  })
  it('her değişim için bir neden kaydedilir ve yüzde gerçektir', () => {
    const r = make(seeds.find(s => scOf(s) === null)!, 'medium')
    while (!result(r)) advance(r, 60000)
    for (const { car } of r.rivals) expect(r.notes.filter(n => n.car === car.id).map(n => n.lap)).toEqual(car.stops.map(s => s.lap))
  })
})
