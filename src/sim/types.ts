export type Tyre = 'S' | 'M' | 'H'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type Random = () => number

export interface Stop { lap: number; tyre: Tyre }
export interface Plan { start: Tyre; stops: Stop[] }
export interface Conditions { safetyCarLap: number | null }

/** Robotun karar verirken bildiği her şey. Seed ve kullanıcının kararları bilerek yoktur (FR-014). */
export interface RobotKnowledge {
  lap: number
  done: Plan | null
  safetyCarLap: number | null
  /** Yalnızca en güçlü robotun ilk planında: kullanıcının başlangıç lastiği; aynısıyla başlamaz (FR-029). */
  avoidStart?: Tyre
}

export type RobotReason =
  | { kind: 'safetyCar' }
  | { kind: 'secondTyre'; percent: number }
  | { kind: 'wear'; percent: number }

export interface ReasonInput {
  safetyCar: boolean
  usedTyres: Tyre[]
  nextTyre: Tyre
  stopsLeftAfter: number
  percent: number
}

export interface RobotBrain {
  /** Sürüş tarzı, -1 ile 1 arası (FR-032). */
  style: number
  plan(known: RobotKnowledge): Plan
  reason(input: ReasonInput): RobotReason
}

/** car: araç numarası (1-9), at: değişimin yarış saati. */
export interface RobotNote { car: number; at: number; lap: number; tyre: Tyre; reason: RobotReason }
