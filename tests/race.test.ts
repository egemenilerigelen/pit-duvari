import { describe, expect, it } from 'vitest'
import type { Plan, RobotBrain } from '../src/sim/types'
import { advance, choose, createRace, result, view, type Race } from '../src/sim/race'
import { drawSafetyCar, stream } from '../src/sim/rng'

const robotPlan: Plan = { start: 'S', stops: [{ lap: 9, tyre: 'M' }] }
const fixed: RobotBrain = { plan: () => robotPlan, reason: () => ({ kind: 'wear', percent: 25 }) }
const scOf = (seed: number) => drawSafetyCar(stream(seed, 'safetyCar'))
const seedWhere = (f: (l: number | null) => boolean) => { let s = 1; while (!f(scOf(s))) s++; return s }
const calm = seedWhere(l => l === null)
const race = (seed = calm, robot = fixed) => createRace({ seed, difficulty: 'hard', startTyre: 'M', robot })
const toLap = (r: Race, lap: number) => { while (r.cars.user.lap < lap || r.cars.user.phase === 'pit') advance(r, 100) }
const finish = (r: Race) => { while (!result(r)) advance(r, 5000); return result(r)! }

describe('yarış', () => {
  it('iki araç birlikte başlar ve 20 tur atar (FR-001)', () => {
    const r = race()
    expect([r.cars.user.lap, r.cars.robot.lap, r.clock]).toEqual([1, 1, 0])
    finish(r)
    expect(r.cars.user.log).toHaveLength(20)
    expect(r.cars.robot.log).toHaveLength(20)
  })
  it('karar tur sonunda uygulanır, 20 sn ekler, lastik yenilenir (FR-004)', () => {
    const r = race()
    toLap(r, 5); choose(r, 'H')
    expect(r.cars.user.tyre).toBe('M')
    const end = r.cars.user.phaseEnd
    advance(r, end - r.clock)
    expect(r.cars.user).toMatchObject({ phase: 'pit', tyre: 'H', tyreAge: 0, pending: null, phaseEnd: end + 20000 })
    expect(view(r).user.percent).toBe(100)
  })
  it('karar değiştirilebilir ve iptal edilebilir (FR-005)', () => {
    const r = race()
    choose(r, 'H'); choose(r, 'S'); toLap(r, 2)
    expect(r.cars.user.stops).toEqual([{ lap: 1, tyre: 'S' }])
    choose(r, 'H'); choose(r, null); toLap(r, 3)
    expect(r.cars.user.stops).toHaveLength(1)
  })
  it('20. turda karar verilemez (FR-005)', () => {
    const r = race()
    toLap(r, 20); choose(r, 'S')
    expect(view(r).canChoose).toBe(false)
    expect(r.cars.user.pending).toBeNull()
  })
  it('19. turun sonundaki duruşta 20. tur için karar verilemez (FR-005)', () => {
    const r = race()
    toLap(r, 19); choose(r, 'S'); advance(r, r.cars.user.phaseEnd - r.clock)
    expect(r.cars.user.phase).toBe('pit')
    choose(r, 'H')
    expect(r.cars.user.pending).toBeNull()
  })
  it('aynı türün yenisi takılabilir ama kuralı sağlamaz', () => {
    const r = race()
    choose(r, 'M'); toLap(r, 2)
    expect(view(r).needsSecondTyre).toBe(true)
    expect(finish(r)).toMatchObject({ winner: 'robot', reason: 'ruleBroken' })
  })
  it('araçlar birbirini etkilemez (FR-008)', () => {
    const a = race(), b = race()
    choose(b, 'S')
    finish(a); finish(b)
    expect(a.cars.robot.totalMs).toBe(b.cars.robot.totalMs)
  })
  it('sonuç adım boyundan bağımsızdır (FR-024)', () => {
    const run = (step: number) => { const r = race(); choose(r, 'H'); for (let t = 0; t < 2200000; t += step) advance(r, step); return r }
    expect(run(100)).toEqual(run(1000))
  })
  it('100 tekrarın 100\'ü aynı sonucu verir (SC-004)', () => {
    const run = () => { const r = race(77); toLap(r, 9); choose(r, 'S'); return JSON.stringify(finish(r)) }
    const first = run()
    for (let i = 0; i < 100; i++) expect(run()).toBe(first)
  })
  it('fark, gerideki aracın konumundan geçiş zamanıdır', () => {
    const r = race()
    finish(r)
    expect(view(r).gapMs).toBe(r.cars.robot.totalMs - r.cars.user.totalMs)
  })
})

describe('güvenlik aracı', () => {
  it('1000 yarışın %65-75\'inde, 5-15. turlarda çıkar (FR-009, SC-005)', () => {
    const laps = Array.from({ length: 1000 }, (_, i) => scOf(i + 1)).filter(l => l !== null)
    expect(laps.length).toBeGreaterThanOrEqual(650)
    expect(laps.length).toBeLessThanOrEqual(750)
    expect(Math.min(...laps)).toBe(5)
    expect(Math.max(...laps)).toBe(15)
  })
  it('3 tur yavaşlatır, sonra normale döner (FR-010)', () => {
    const seed = seedWhere(l => l === 7), a = race(seed), b = race()
    finish(a); finish(b)
    const dur = (r: Race) => r.cars.user.log.map(x => x.end - x.start)
    expect(dur(a).map((d, i) => d - dur(b)[i]!)).toEqual(Array.from({ length: 20 }, (_, i) => (i >= 6 && i <= 8 ? 30000 : 0)))
  })
  it('çıkmadan önce ekrana ve robota verilmez (FR-014)', () => {
    const seen: (number | null)[] = []
    const spy: RobotBrain = { ...fixed, plan: k => { seen.push(k.safetyCarLap); return robotPlan } }
    const r = race(seedWhere(l => l === 9), spy)
    toLap(r, 7)
    expect(view(r).safetyCar).toBe('none')
    expect(JSON.stringify(view(r))).not.toContain('safetyCarLap')
    expect(seen).toEqual([null])
    toLap(r, 12)
    expect(seen).toEqual([null, 9])
  })
  it('robot önce girerse kullanıcı aynı anda görür (FR-020)', () => {
    const r = race(seedWhere(l => l === 6))
    choose(r, 'H')
    while (r.cars.robot.lap < 6) { expect(view(r).safetyCar).toBe('none'); advance(r, 100) }
    expect(r.cars.user.lap).toBe(5)
    expect(view(r).safetyCar).toBe('soon')
    toLap(r, 6)
    expect(view(r).safetyCar).toBe('active')
    toLap(r, 9)
    expect(view(r).safetyCar).toBe('none')
  })
  it('rakip hâlâ yavaşken pistte görünmeye devam eder (FR-020)', () => {
    const early: RobotBrain = { ...fixed, plan: () => ({ start: 'S', stops: [{ lap: 1, tyre: 'M' }] }) }
    const r = race(seedWhere(l => l === 6), early)
    let leaving = 0
    while (!result(r)) {
      advance(r, 100)
      const { user, robot } = r.cars, inSc = (l: number) => l >= 6 && l <= 8
      if (inSc(user.lap) || inSc(robot.lap)) expect(view(r).safetyCar).not.toBe('none')
      if (view(r).safetyCar === 'leaving') leaving++
      if (user.lap > 8 && robot.lap > 8) expect(view(r).safetyCar).toBe('none')
    }
    expect(leaving).toBeGreaterThan(0)
  })
  it('gösterilen kayıp, o an verilen kararın gerçek kaybıdır (FR-020)', () => {
    const r = race(seedWhere(l => l === 6))
    toLap(r, 8)
    expect(view(r).pitLossMs).toBe(10000)
    choose(r, 'H')
    advance(r, r.cars.user.phaseEnd - r.clock)
    expect(r.cars.user.phase).toBe('pit')
    expect(view(r)).toMatchObject({ pitLossMs: 20000 })
    expect(view(r).safetyCar).not.toBe('active')
  })
  it('gösterilen kayıp, gelecek güvenlik aracını ele vermez (FR-014)', () => {
    const never: RobotBrain = { ...fixed, plan: () => ({ start: 'S', stops: [{ lap: 1, tyre: 'M' }] }) }
    const r = race(seedWhere(l => l === 6), never)
    toLap(r, 5); choose(r, 'H')
    advance(r, r.cars.user.phaseEnd - r.clock)
    expect([r.cars.user.phase, r.cars.robot.lap]).toEqual(['pit', 5])
    expect(view(r)).toMatchObject({ pitLossMs: 20000, safetyCar: 'none' })
  })
})
