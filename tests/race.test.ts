import { describe, expect, it } from 'vitest'
import type { Plan, RobotBrain } from '../src/sim/types'
import { advance, allCars, choose, createRace, result, view, type Race } from '../src/sim/race'
import { drawSafetyCar, stream } from '../src/sim/rng'

const robotPlan: Plan = { start: 'S', stops: [{ lap: 9, tyre: 'M' }] }
const fixed: RobotBrain = { style: 0, plan: () => robotPlan, reason: () => ({ kind: 'wear', percent: 25 }) }
const scOf = (seed: number) => drawSafetyCar(stream(seed, 'safetyCar'))
const seedWhere = (f: (l: number | null) => boolean) => { let s = 1; while (!f(scOf(s))) s++; return s }
const calm = seedWhere(l => l === null)
const race = (seed = calm, robot = fixed) => createRace({ seed, difficulty: 'hard', startTyre: 'M', rivals: Array.from({ length: 9 }, () => robot) })
const toLap = (r: Race, lap: number) => { while (r.user.lap < lap || r.user.phase === 'pit') advance(r, 100) }
const finish = (r: Race) => { while (!result(r)) advance(r, 5000); return result(r)! }

describe('yarış', () => {
  it('10 araç aynı anda kalkar, arka sıradaki çizgiye daha geç varır (FR-001)', () => {
    const r = race()
    expect(allCars(r).map(c => [c.id, c.lap, c.phaseStart])).toEqual(Array.from({ length: 10 }, (_, i) => [i, 1, i * 250]))
    finish(r)
    expect(allCars(r).map(c => c.log.length)).toEqual(Array(10).fill(20))
  })
  it('gridde koruyucular önde, ataklar arkada, kullanıcı aradadır (FR-001, FR-032)', () => {
    const r = createRace({ seed: calm, difficulty: 'hard', startTyre: 'M', rivals: [1, -0.5, 0.3, -1].map(style => ({ ...fixed, style })) })
    expect(view(r).order).toEqual([4, 2, 0, 3, 1])
    expect(allCars(r).map(c => c.gridMs)).toEqual([500, 1000, 250, 750, 0])
    expect(view(r).cars.every(c => c.percent === 100)).toBe(true)
    finish(r)
    for (const c of allCars(r)) expect(c.totalMs).toBe(c.log[19]!.end)
  })
  it('karar tur sonunda uygulanır, 20 sn ekler, lastik yenilenir (FR-004)', () => {
    const r = race()
    toLap(r, 5); choose(r, 'H')
    expect(r.user.tyre).toBe('M')
    const end = r.user.phaseEnd
    advance(r, end - r.clock)
    expect(r.user).toMatchObject({ phase: 'pit', tyre: 'H', tyreAge: 0, pending: null, phaseEnd: end + 20000 })
    expect(view(r).cars[0]!.percent).toBe(100)
  })
  it('karar değiştirilebilir ve iptal edilebilir (FR-005)', () => {
    const r = race()
    choose(r, 'H'); choose(r, 'S'); toLap(r, 2)
    expect(r.user.stops).toEqual([{ lap: 1, tyre: 'S' }])
    choose(r, 'H'); choose(r, null); toLap(r, 3)
    expect(r.user.stops).toHaveLength(1)
  })
  it('20. turda karar verilemez (FR-005)', () => {
    const r = race()
    toLap(r, 20); choose(r, 'S')
    expect(view(r).canChoose).toBe(false)
    expect(r.user.pending).toBeNull()
  })
  it('19. turun sonundaki duruşta 20. tur için karar verilemez (FR-005)', () => {
    const r = race()
    toLap(r, 19); choose(r, 'S'); advance(r, r.user.phaseEnd - r.clock)
    expect(r.user.phase).toBe('pit')
    choose(r, 'H')
    expect(r.user.pending).toBeNull()
  })
  it('aynı türün yenisi takılabilir ama kuralı sağlamaz', () => {
    const r = race()
    choose(r, 'M'); toLap(r, 2)
    expect(view(r).needsSecondTyre).toBe(true)
    expect(finish(r)).toMatchObject({ position: 10, reason: 'ruleBroken' })
  })
  it('araçlar birbirini etkilemez (FR-008)', () => {
    const a = race(), b = race()
    choose(b, 'S')
    finish(a); finish(b)
    expect(a.rivals.map(x => x.car.totalMs)).toEqual(b.rivals.map(x => x.car.totalMs))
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
  it('canlı sıralama konuma göredir; farklar geçiş zamanıdır (FR-031)', () => {
    const plans: Plan[] = [robotPlan, { start: 'H', stops: [{ lap: 12, tyre: 'S' }] }, { start: 'M', stops: [{ lap: 3, tyre: 'S' }] }]
    const r = createRace({ seed: calm, difficulty: 'hard', startTyre: 'M', rivals: plans.map(p => ({ ...fixed, plan: () => p })) })
    toLap(r, 2)
    expect(view(r).order[0]).toBe(1) // tek Soft
    expect(view(r).order[3]).toBe(2) // tek Hard
    while (!result(r)) {
      advance(r, 7000)
      const v = view(r), at = (id: number) => { const c = v.cars[id]!; return c.lap - 1 + c.progress }
      expect([...v.order].sort()).toEqual([0, 1, 2, 3])
      for (let i = 1; i < 4; i++) {
        expect(at(v.order[i]!)).toBeLessThanOrEqual(at(v.order[i - 1]!))
        expect(v.cars[v.order[i]!]!.behindMs).toBeGreaterThanOrEqual(0)
      }
      expect(v.order[v.position - 1]).toBe(0)
      expect(v.rivalId).toBe(v.order[v.position === 1 ? 1 : v.position - 2])
      expect(v.position === 1 ? v.gapMs : -v.gapMs).toBeGreaterThanOrEqual(0)
    }
    const { times } = result(r)!, v = view(r)
    expect(v.cars.map(c => c.behindMs)).toEqual(times.map(t => t - Math.min(...times)))
    expect(v.gapMs).toBe(times[v.rivalId]! - times[0]!)
  })
  it('değişimler, hangi araç yaptıysa oluş sırasıyla verilir (FR-015)', () => {
    const plans: Plan[] = [12, 4, 8].map(lap => ({ start: 'S', stops: [{ lap, tyre: 'M' }] }))
    const r = createRace({ seed: calm, difficulty: 'hard', startTyre: 'M', rivals: plans.map(p => ({ ...fixed, plan: () => p })) })
    finish(r)
    expect(view(r).notes.map(n => [n.car, n.lap])).toEqual([[2, 4], [3, 8], [1, 12]])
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
    const dur = (r: Race) => r.user.log.map(x => x.end - x.start)
    expect(dur(a).map((d, i) => d - dur(b)[i]!)).toEqual(Array.from({ length: 20 }, (_, i) => (i >= 6 && i <= 8 ? 30000 : 0)))
  })
  it('çıkmadan önce ekrana ve robota verilmez (FR-014)', () => {
    const seen: (number | null)[] = []
    const spy: RobotBrain = { ...fixed, plan: k => { seen.push(k.safetyCarLap); return robotPlan } }
    const r = race(seedWhere(l => l === 9), spy)
    toLap(r, 7)
    expect(view(r).safetyCar).toBe('none')
    expect(JSON.stringify(view(r))).not.toContain('safetyCarLap')
    expect(seen).toEqual(Array(9).fill(null))
    toLap(r, 12)
    expect(seen).toEqual([...Array(9).fill(null), ...Array(9).fill(9)])
  })
  it('robot önce girerse kullanıcı aynı anda görür (FR-020)', () => {
    const r = race(seedWhere(l => l === 6))
    choose(r, 'H')
    while (r.rivals[0]!.car.lap < 6) { expect(view(r).safetyCar).toBe('none'); advance(r, 100) }
    expect(r.user.lap).toBe(5)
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
      const laps = allCars(r).map(c => c.lap)
      if (laps.some(l => l >= 6 && l <= 8)) expect(view(r).safetyCar).not.toBe('none')
      if (view(r).safetyCar === 'leaving') leaving++
      if (laps.every(l => l > 8)) expect(view(r).safetyCar).toBe('none')
    }
    expect(leaving).toBeGreaterThan(0)
  })
  it('gösterilen kayıp, o an verilen kararın gerçek kaybıdır (FR-020)', () => {
    const r = race(seedWhere(l => l === 6))
    toLap(r, 8)
    expect(view(r).pitLossMs).toBe(10000)
    choose(r, 'H')
    advance(r, r.user.phaseEnd - r.clock)
    expect(r.user.phase).toBe('pit')
    expect(view(r)).toMatchObject({ pitLossMs: 20000 })
    expect(view(r).safetyCar).not.toBe('active')
  })
  it('gösterilen kayıp, gelecek güvenlik aracını ele vermez (FR-014)', () => {
    const never: RobotBrain = { ...fixed, plan: () => ({ start: 'S', stops: [{ lap: 1, tyre: 'M' }] }) }
    const r = race(seedWhere(l => l === 6), never)
    toLap(r, 5); choose(r, 'H')
    advance(r, r.user.phaseEnd - r.clock)
    expect([r.user.phase, r.rivals[0]!.car.lap]).toEqual(['pit', 5])
    expect(view(r)).toMatchObject({ pitLossMs: 20000, safetyCar: 'none' })
  })
})
