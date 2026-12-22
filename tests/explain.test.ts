import { describe, expect, it } from 'vitest'
import { advance, choose, createRace, result, type Race } from '../src/sim/race'
import type { Difficulty, Plan } from '../src/sim/types'
import { breakdown, comparePlans, explain } from '../src/strategy/explain'
import { planTime } from '../src/strategy/plans'
import { createField } from '../src/strategy/robot'

function play(seed: number, difficulty: Difficulty, plan: Plan): Race {
  const r = createRace({ seed, difficulty, startTyre: plan.start, rivals: createField(difficulty, seed) })
  while (!result(r)) {
    if (r.user.phase === 'running') choose(r, plan.stops.find(s => s.lap === r.user.lap)?.tyre ?? null)
    advance(r, 1000)
  }
  return r
}

describe('öneri (FR-021, SC-007)', () => {
  it('aynı yarışta tekrar oynanınca söylenen sırayı ve farkı verir', () => {
    let checked = 0
    const kinds = new Set<string>()
    for (let seed = 1; seed <= 120; seed++) {
      // Bir kısmında tek tür lastik var; öneri o zaman yeni bir plan olmak zorunda.
      const start = (['S', 'M', 'H'] as const)[seed % 3]!
      const mine: Plan = { start, stops: [{ lap: 4 + (seed % 14), tyre: seed % 5 < 2 ? start : start === 'M' ? 'S' : 'M' }] }
      const lost = play(seed, 'medium', mine)
      const before = result(lost)!
      if (before.position === 1) continue
      const advice = explain(mine, before.times.slice(1), lost.conditions, lost.user.gridMs)
      if (!advice) continue
      expect(advice.position).toBeLessThan(before.position)
      expect(advice.plan.start).toBe(start)
      kinds.add(advice.kind)
      const again = result(play(seed, 'medium', advice.plan))!
      expect(again).toMatchObject({ position: advice.position, marginMs: Math.abs(advice.marginMs) })
      checked++
    }
    expect(checked).toBeGreaterThan(20)
    expect(kinds).toEqual(new Set(['shift', 'plan']))
  })
  it('önce kullanıcının değişimini kaydırmayı dener', () => {
    const mine: Plan = { start: 'S', stops: [{ lap: 16, tyre: 'M' }] }
    const c = { safetyCarLap: null }
    const a = explain(mine, [planTime({ start: 'S', stops: [{ lap: 9, tyre: 'M' }] }, c) + 3000, 1_950_000], c)
    expect(a).toMatchObject({ kind: 'shift', position: 1, fromLap: 16, toLap: 9, marginMs: 3000 })
  })
  it('kurala uymayan plana geçerli bir plan önerir', () => {
    const a = explain({ start: 'S', stops: [] }, [1_900_000], { safetyCarLap: null })
    expect(a?.kind).toBe('plan')
  })
  it('birincilik olmuyorsa daha iyi sıra önerir', () => {
    const a = explain({ start: 'S', stops: [{ lap: 16, tyre: 'M' }] }, [1_000_000, 1_862_000, 1_863_000], { safetyCarLap: null })
    expect(a).toMatchObject({ kind: 'plan', position: 2 })
    expect(a!.marginMs).toBeLessThan(0)
  })
  it('sırayı yükselten plan yoksa null verir', () => {
    expect(explain({ start: 'S', stops: [{ lap: 16, tyre: 'M' }] }, [1_000_000], { safetyCarLap: null })).toBeNull()
  })
})

it('farkın kaynağı toplam farka eşittir', () => {
  const r = play(3, 'easy', { start: 'S', stops: [{ lap: 9, tyre: 'M' }] })
  const b = breakdown(r.user, r.rivals[0]!.car, r.conditions)
  expect(b.pitMs + b.driveMs).toBe(r.user.totalMs - r.rivals[0]!.car.totalMs)
})

describe('karşılaştırma (FR-022)', () => {
  const c = { safetyCarLap: 8 }
  it('kısadan uzuna sıralar ve kullanıcının planını işaretler', () => {
    const rows = comparePlans(c, { start: 'S', stops: [{ lap: 9, tyre: 'M' }] })
    expect(rows).toHaveLength(4218)
    for (let i = 1; i < rows.length; i++) expect(rows[i]!.ms).toBeGreaterThanOrEqual(rows[i - 1]!.ms)
    expect(rows.filter(x => x.isUser)).toHaveLength(1)
  })
  it('3 değişimli ve kurala uymayan planı da ekler', () => {
    const three: Plan = { start: 'S', stops: [{ lap: 4, tyre: 'M' }, { lap: 9, tyre: 'S' }, { lap: 14, tyre: 'M' }] }
    expect(comparePlans(c, three).find(x => x.isUser)).toMatchObject({ valid: true, ms: planTime(three, c) })
    expect(comparePlans(c, { start: 'H', stops: [] }).find(x => x.isUser)?.valid).toBe(false)
  })
})
