import '@fontsource/saira-condensed/500.css'
import '@fontsource/saira-condensed/600.css'
import '@fontsource/saira-condensed/700.css'
import '@fontsource/saira-condensed/800.css'
import './style.css'
import { PLAYBACK_SPEED } from '../sim/config'
import { advance, allCars, choose, createRace, result, view, type Race } from '../sim/race'
import { breakdown, comparePlans, explain } from '../strategy/explain'
import { createField } from '../strategy/robot'
import { setLights, setPaused, showRace, showResult, showStart, updateRace, type Setup } from './panels'
import { nextSeed, rivalNames } from './rivals'
import { TrackScene } from './track'

const LIGHTS_MS = 2600
const FINISH_HOLD_MS = 900

const scene = new TrackScene(document.getElementById('world') as HTMLCanvasElement)

let setup: Setup = { difficulty: 'easy', tyre: 'M', seed: nextSeed(Math.random) }
let race: Race | null = null
let paused = false
let countdown = 0
let hold = 0
let carry = 0
let last = 0

function layout(): void {
  const wide = window.innerWidth
  const screen = document.body.dataset.screen
  if (screen === 'race') {
    const top = document.querySelector('.top')!.getBoundingClientRect().bottom
    const dock = window.innerHeight - document.querySelector('.dock')!.getBoundingClientRect().top
    const narrow = wide < 720
    // Güvenlik aracı bandı pisti örtmesin diye üstte yeri baştan ayrılır.
    scene.layout({ top: top + (narrow ? 92 : 60), right: narrow ? 12 : 36, bottom: dock + (narrow ? 14 : 54), left: narrow ? 12 : 262 })
  } else {
    const box = document.querySelector('.start, .result')?.getBoundingClientRect()
    if (box && box.width >= wide) {
      // Dikey telefonda panel alttadır; pist üstte kalan yere sığar, yer yoksa panelin arkasında kalır.
      scene.layout({ top: 14, right: 14, bottom: window.innerHeight - Math.max(140, box.top - 10), left: 14 })
      return
    }
    const panel = box?.right ?? 0
    scene.layout({ top: 40, right: 40, bottom: 40, left: Math.min(panel + 30, wide * 0.55) })
  }
}

function openStart(next: Setup): void {
  race = null
  setup = next
  showStart(setup, begin)
  layout()
}

function begin(s: Setup): void {
  setup = s
  race = createRace({
    seed: s.seed, difficulty: s.difficulty, startTyre: s.tyre,
    rivals: createField(s.difficulty, s.seed),
  })
  paused = false
  countdown = LIGHTS_MS
  hold = FINISH_HOLD_MS
  carry = 0
  scene.reset()
  // Yabancı adlarda i harfi İ olmasın diye Türkçe büyütme kullanılmaz
  scene.names = ['Sen', ...rivalNames(s.seed)].map(n => n.toLocaleUpperCase('en'))
  showRace(s, {
    choose: t => { if (race) { choose(race, t); updateRace(view(race)) } },
    togglePause: () => { paused = !paused; setPaused(paused) },
  })
  updateRace(view(race))
  layout()
}

function finish(r: Race): void {
  const res = result(r)!
  const cars = allCars(r)
  // Birinciyle, kullanıcı birinciyse ikinciyle karşılaştırılır.
  const other = cars[res.order[res.position === 1 ? 1 : 0]!]!
  showResult({
    result: res, plans: cars, names: ['Sen', ...rivalNames(r.seed)], otherId: other.id,
    advice: res.position === 1 ? null : explain(r.user, res.times.slice(1), r.conditions),
    parts: breakdown(r.user, other, r.conditions),
    safetyCarLap: r.conditions.safetyCarLap,
    compare: () => comparePlans(r.conditions, r.user),
    onNew: () => openStart({ ...setup, seed: nextSeed(Math.random, setup.seed) }),
    onRepeat: () => openStart(setup),
  })
  layout()
}

function frame(now: number): void {
  // Sekme arka plandayken kare gelmez; dönüşte aradaki süre sayılmaz.
  const dt = Math.min(50, now - last)
  last = now
  const racing = race !== null && document.body.dataset.screen === 'race'
  if (race && racing && !paused) {
    if (countdown > 0) {
      countdown -= dt
      setLights(countdown > 0 ? Math.min(5, Math.floor((LIGHTS_MS - countdown) / 420)) : null)
    } else {
      carry += dt * PLAYBACK_SPEED
      const step = Math.floor(carry)
      carry -= step
      advance(race, step)
      updateRace(view(race))
      if (result(race) && (hold -= dt) <= 0) finish(race)
    }
  }
  scene.draw(race ? view(race) : null, paused ? 0 : dt, now)
  requestAnimationFrame(frame)
}

let resizeTimer = 0
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(layout, 80)
})

openStart(setup)
document.fonts.ready.then(layout)
requestAnimationFrame(t => { last = t; frame(t) })
