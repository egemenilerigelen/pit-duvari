import { describe, expect, it } from 'vitest'
import type { Tyre } from '../src/sim/types'
import { decideWinner, isSafetyCarLap, isValid, lapTime, pitLoss, tyrePercent } from '../src/sim/rules'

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

describe('kazanan', () => {
  it('iki farklı tür şarttır (FR-006)', () => {
    expect(isValid({ start: 'S', stops: [] })).toBe(false)
    expect(isValid({ start: 'S', stops: [{ lap: 5, tyre: 'S' }] })).toBe(false)
    expect(isValid({ start: 'S', stops: [{ lap: 5, tyre: 'M' }] })).toBe(true)
  })
  it('kurala uymayan, daha hızlı olsa da kaybeder (FR-006)', () => {
    expect(decideWinner({ ms: 1, valid: false }, { ms: 9, valid: true })).toBe('robot')
    expect(decideWinner({ ms: 9, valid: true }, { ms: 1, valid: false })).toBe('user')
  })
  it('ikisi de uymazsa süre belirler (FR-006)', () => {
    expect(decideWinner({ ms: 2, valid: false }, { ms: 1, valid: false })).toBe('robot')
  })
  it('kısa süre kazanır, eşitlikte kullanıcı kazanır (FR-007)', () => {
    expect(decideWinner({ ms: 1, valid: true }, { ms: 2, valid: true })).toBe('user')
    expect(decideWinner({ ms: 3, valid: true }, { ms: 2, valid: true })).toBe('robot')
    expect(decideWinner({ ms: 2, valid: true }, { ms: 2, valid: true })).toBe('user')
  })
})
