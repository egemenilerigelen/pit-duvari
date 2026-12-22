import { SAFETY_CAR } from './config'
import type { Random } from './types'

function mulberry32(seed: number): Random {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SALT = { safetyCar: 0x5afe, robot: 0x0b07, rival: 0x71fa }

/** Aynı seed'den birbirini etkilemeyen ayrı rastgelelik akışları (FR-024). */
export function stream(seed: number, name: keyof typeof SALT, index = 0): Random {
  const r = mulberry32(Math.imul(seed, 0x9e3779b1) ^ SALT[name] ^ Math.imul(index, 0x85ebca6b))
  r()
  return r
}

export function pickInt(random: Random, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1))
}

/** Güvenlik aracının çıkacağı tur veya null (FR-009). */
export function drawSafetyCar(random: Random): number | null {
  if (random() >= SAFETY_CAR.chance) return null
  return pickInt(random, SAFETY_CAR.firstLap, SAFETY_CAR.lastLap)
}
