import { describe, expect, it } from 'vitest'
import type { Tyre } from '../src/sim/types'
import { isSafetyCarLap, isValid, lapTime, pitLoss, rankCars, tyrePercent } from '../src/sim/rules'

const tyres: Tyre[] = ['S', 'M', 'H']

describe('lastikler', () => {
  it('yeniyken Soft en hızlı, Hard en yavaştır (FR-002)', () => {
    expect(lapTime('S', 0, false)).toBeLessThan(lapTime('M', 0, false))
    expect(lapTime('M', 0, false)).toBeLessThan(lapTime('H', 0, false))
  })
  it('Soft en çabuk, Hard en geç aşınır (FR-002)', () => {
    expect(tyrePercent('S', 8)).toBeLessThan(tyrePercent('M', 8))
    expect(tyrePercent('M', 8)).toBeLessThan(tyrePercent('H', 8))
  })
  it('aşındıkça tur süresi uzar, ömrü bitince sabit kalır (FR-003)', () => {
    for (const t of tyres) for (let a = 0; a < 30; a++) {
      const d = lapTime(t, a + 1, false) - lapTime(t, a, false)
      if (tyrePercent(t, a) > 0) expect(d).toBeGreaterThan(0)
      else expect(d).toBe(0)
    }
  })
  it('yüzde 100 ile 0 arasındadır (FR-018)', () => {
    for (const t of tyres) {
      expect(tyrePercent(t, 0)).toBe(100)
      expect(tyrePercent(t, 99)).toBe(0)
    }
  })
})

describe('sürüş tarzı (FR-032)', () => {
  const styles = [-1, -0.45, 0.1, 0.45, 1]
  it('atak yeni lastikte hızlı, eskiyende yavaştır; koruyucu tersidir', () => {
    for (const t of tyres) {
      const old = 12
      expect(lapTime(t, 0, false, 1)).toBeLessThan(lapTime(t, 0, false))
      expect(lapTime(t, old, false, 1)).toBeGreaterThan(lapTime(t, old, false))
      expect(lapTime(t, 0, false, -1)).toBeGreaterThan(lapTime(t, 0, false))
      expect(lapTime(t, old, false, -1)).toBeLessThan(lapTime(t, old, false))
    }
  })
  it('hiçbir tarzda aşınma süreyi kısaltmaz, süreler tam sayıdır (FR-003)', () => {
    for (const t of tyres) for (const s of styles) for (let age = 0; age < 20; age++) {
      expect(lapTime(t, age + 1, false, s)).toBeGreaterThanOrEqual(lapTime(t, age, false, s))
      expect(Number.isInteger(lapTime(t, age, false, s))).toBe(true)
    }
  })
})

describe('güvenlik aracı', () => {
  it('çıktığı tur dahil 3 tur sürer (FR-010)', () => {
    const laps = Array.from({ length: 20 }, (_, i) => i + 1).filter(l => isSafetyCarLap(l, { safetyCarLap: 8 }))
    expect(laps).toEqual([8, 9, 10])
    expect(isSafetyCarLap(8, { safetyCarLap: null })).toBe(false)
  })
  it('her lastiği aynı ölçüde yavaşlatır (FR-010)', () => {
    for (const t of tyres) expect(lapTime(t, 3, true) - lapTime(t, 3, false)).toBe(30000)
  })
  it('değişim kaybını 20 saniyeden 10 saniyeye indirir (FR-004, FR-010)', () => {
    expect(pitLoss(false)).toBe(20000)
    expect(pitLoss(true)).toBe(10000)
  })
})

describe('sıralama', () => {
  it('iki farklı tür şarttır (FR-006)', () => {
    expect(isValid({ start: 'S', stops: [] })).toBe(false)
    expect(isValid({ start: 'S', stops: [{ lap: 5, tyre: 'S' }] })).toBe(false)
    expect(isValid({ start: 'S', stops: [{ lap: 5, tyre: 'M' }] })).toBe(true)
  })
  const car = (ms: number, valid = true) => ({ ms, valid })
  it('kurala uymayan, daha hızlı olsa da herkesin arkasındadır (FR-006)', () => {
    expect(rankCars([car(1, false), car(9), car(8)])).toEqual([2, 1, 0])
  })
  it('kurala uymayanlar kendi aralarında süreyle sıralanır (FR-006)', () => {
    expect(rankCars([car(2, false), car(1, false), car(5)])).toEqual([2, 1, 0])
  })
  it('kısa süre öndedir, eşitlikte kullanıcı öndedir (FR-007)', () => {
    expect(rankCars([car(3), car(2), car(4)])).toEqual([1, 0, 2])
    expect(rankCars([car(2), car(2), car(1)])).toEqual([2, 0, 1])
  })
})
