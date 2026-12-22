import { LAPS } from '../sim/config'
import type { CarView, RaceResult, RaceView } from '../sim/race'
import type { Difficulty, Plan, RobotNote, Tyre } from '../sim/types'
import { rivalDrivers, styleKind, type StyleKind } from '../strategy/drivers'
import type { Advice, ComparedPlan } from '../strategy/explain'
import { CAR_COLOR, TYRE_COLOR } from './track'

export const TYRE_NAME: Record<Tyre, string> = { S: 'Soft', M: 'Medium', H: 'Hard' }
const TYRE_TEXT: Record<Tyre, string> = { S: 'hızlı, çabuk biter', M: 'dengeli', H: 'yavaş, uzun ömürlü' }
const STYLE_TEXT: Record<StyleKind, [name: string, text: string]> = {
  attack: ['Atak', 'hızlı başlar, çabuk yavaşlar'],
  balanced: ['Dengeli', 'ne hızlı başlar ne çabuk yavaşlar'],
  save: ['Koruyucu', 'yavaş başlar, hızını uzun korur'],
}
const LEVELS: [Difficulty, string][] = [['easy', 'Kolay'], ['medium', 'Orta'], ['hard', 'Zor']]
const TYRES: Tyre[] = ['S', 'M', 'H']

export interface Setup { difficulty: Difficulty; tyre: Tyre; seed: number }

const seconds = (ms: number, digits = 1) => (Math.abs(ms) / 1000).toFixed(digits).replace('.', ',')
/** Küçük farklar sıfır gibi görünmesin diye gerekirse binde bire iner. */
const margin = (ms: number) => seconds(ms, Math.abs(ms) < 100 && ms !== 0 ? 3 : 1)
const app = document.getElementById('app')!
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => app.querySelector<T>(sel)!

function setText(el: HTMLElement, text: string): void { if (el.textContent !== text) el.textContent = text }

/** Yandan görünen lastik; renkli bant türünü gösterir. */
export function tyreSvg(t: Tyre): string {
  const arc = (r: number, w: number, color: string, dash = '') =>
    `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" ${dash}/>`
  const spokes = Array.from({ length: 10 }, (_, i) =>
    `<path d="M50 44 L48 24 L52 24 Z" fill="#9aa4aa" transform="rotate(${i * 36} 50 50)"/>`).join('')
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#15191d"/>
    ${arc(46, 2, '#2c3339', 'stroke-dasharray="3 3"')}${arc(37, 5, TYRE_COLOR[t], 'stroke-dasharray="86 30.2" stroke-dashoffset="-14"')}
    <circle cx="50" cy="50" r="28" fill="#23292e"/>${spokes}<circle cx="50" cy="50" r="7" fill="#c9d0d3"/><circle cx="50" cy="50" r="3" fill="#15191d"/></svg>`
}

/** 20 turluk şerit: hangi turlarda hangi lastik. */
function planStrip(plan: Plan, laps = LAPS): string {
  let tyre = plan.start
  let html = ''
  for (let lap = 1; lap <= LAPS; lap++) {
    const stop = plan.stops.find(s => s.lap === lap)
    html += `<i class="${lap <= laps ? tyre : ''}${stop && lap <= laps ? ' stop' : ''}"></i>`
    if (stop) tyre = stop.tyre
  }
  return `<span class="strip" aria-hidden="true">${html}</span>`
}

export function planText(plan: Plan): string {
  return [TYRE_NAME[plan.start], ...plan.stops.map(s => `${s.lap}. tur ${TYRE_NAME[s.tyre]}`)].join(' → ')
}

function reasonText(n: RobotNote, rival: string): string {
  const r = n.reason
  const why = r.kind === 'safetyCar' ? 'güvenlik aracı varken değişim 10 saniye ucuz'
    : r.kind === 'secondTyre' ? `ikinci lastik türünü kullanması gerekiyordu, lastiğinde %${Math.round(r.percent)} kalmıştı`
    : `lastiğinde %${Math.round(r.percent)} kalmıştı`
  return `${rival} ${TYRE_NAME[n.tyre]} taktı: ${why}`
}

function wearColor(p: number): string {
  return `hsl(${Math.round(4 + Math.max(0, Math.min(1, (p - 8) / 70)) * 138)} 78% 56%)`
}

// ───────────────────────── açılış ─────────────────────────

export function showStart(setup: Setup, onStart: (s: Setup) => void): void {
  document.body.dataset.screen = 'start'
  app.innerHTML = `<form class="start">
    <h1>Pit Duvarı</h1>
    <p class="lead">Lastiğin aşındıkça yavaşlarsın, değiştirmek 20 saniye kaybettirir: doğru anı seç, 9 rakibini geç!</p>
    <fieldset><legend>Başlangıç lastiğin</legend><div class="tyre-choice">
      ${TYRES.map(t => `<label><input type="radio" name="tyre" value="${t}" ${t === setup.tyre ? 'checked' : ''}>
        <span>${tyreSvg(t)}<b>${TYRE_NAME[t]}</b><small>${TYRE_TEXT[t]}</small></span></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Rakiplerin seviyesi</legend><div class="levels">
      ${LEVELS.map(([v, n]) => `<label><input type="radio" name="level" value="${v}" ${v === setup.difficulty ? 'checked' : ''}><span>${n}</span></label>`).join('')}
    </div></fieldset>
    <button class="go">Yarışı başlat</button>
    <label class="seed">Yarış numarası <input name="seed" inputmode="numeric" pattern="[0-9]{1,9}" maxlength="9" required value="${setup.seed}">
      <small>Aynı numara, aynı yarışı tekrar açar.</small></label>
  </form>`
  $<HTMLFormElement>('form').addEventListener('submit', e => {
    e.preventDefault()
    const f = new FormData(e.target as HTMLFormElement)
    onStart({ tyre: f.get('tyre') as Tyre, difficulty: f.get('level') as Difficulty, seed: Number(f.get('seed')) })
  })
}

// ───────────────────────── yarış ─────────────────────────

export interface RaceActions { choose(t: Tyre | null): void; togglePause(): void }

const card = (id: 'user' | 'rival') => `<section class="card ${id}" aria-label="${id === 'user' ? 'Sen' : 'En yakın rakip'}">
  <div class="tyre-icon"></div>
  <div class="tyre-info"><h2>${id === 'user' ? 'Sen' : ''}</h2><p class="tyre-name"></p>
    <div class="wear"><div class="bar"><i></i></div><strong></strong></div></div>
  <div class="laps"></div><p class="note"></p></section>`

/** Kısa ad yalnızca dar ekranda görünür. */
const towerRow = (name: string, id: number) => `<li data-id="${id}" class="${id === 0 ? 'me' : ''}" style="--c:${CAR_COLOR[id]}">
  <span class="rank"></span><i class="swatch"></i><span class="name">${name}</span><span class="short" aria-hidden="true">${name.slice(0, 3).toLocaleUpperCase('en')}</span>
  <span class="tyre"></span><span class="diff"></span></li>`

export function showRace(setup: Setup, actions: RaceActions): void {
  document.body.dataset.screen = 'race'
  const drivers = rivalDrivers(setup.seed)
  names = ['Sen', ...drivers.map(d => d.name)]
  styles = drivers.map(d => styleKind(d.style))
  shownNotes = 0
  noteUntil = 0
  app.innerHTML = `<div class="yellow-edge" hidden></div>
  <header class="top">
    <div class="lap"><span>Tur</span><b></b><span>/ ${LAPS}</span></div>
    <div class="gap"><strong class="place"></strong><span class="who"></span><b></b><span class="where"></span></div>
    <div class="tools"><span>${LEVELS.find(l => l[0] === setup.difficulty)![1]} seviye, yarış ${setup.seed}</span><button class="pause">Duraklat</button></div>
  </header>
  <p class="flag" role="status" hidden><b></b><span></span></p>
  <div class="lights" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
  <p class="paused" hidden>Duraklatıldı</p>
  <footer class="dock">
    <ol class="tower" aria-label="Sıralama">${names.map(towerRow).join('')}</ol>
    <p class="feed" role="status"></p>
    ${card('user')}
    <section class="action">
      <p class="rule">En az iki farklı lastik kullanmalısın, yoksa kaybedersin</p>
      <button class="change"><b>Lastik değiştir</b><small></small></button>
      <div class="options" hidden>${TYRES.map(t => `<button data-tyre="${t}">${tyreSvg(t)}<b>${TYRE_NAME[t]}</b><small>${TYRE_TEXT[t]}</small></button>`).join('')}
        <button class="close" aria-label="Kapat">Kapat</button></div>
      <div class="pending" hidden><p></p><button class="edit">Değiştir</button><button class="cancel">Vazgeç</button></div>
    </section>
    ${card('rival')}
  </footer>`
  open = false
  $('.change').onclick = () => { open = true; refreshAction() }
  $('.edit').onclick = () => { open = true; refreshAction() }
  $('.close').onclick = () => { open = false; refreshAction() }
  $('.cancel').onclick = () => { actions.choose(null); refreshAction() }
  $('.pause').onclick = () => actions.togglePause()
  app.querySelectorAll<HTMLElement>('.options [data-tyre]').forEach(b => {
    b.onclick = () => { open = false; actions.choose(b.dataset.tyre as Tyre); refreshAction() }
  })
}

let open = false
let current: RaceView | null = null
let names: string[] = []
/** Rakiplerin tarzı; ilk öğe 1 numaralı araç. */
let styles: StyleKind[] = []
/** Son değişim satırında gösterilen not sayısı ve en erken sonraki notun zamanı. */
let shownNotes = 0
let noteUntil = 0

function refreshAction(): void {
  const v = current
  if (!v) return
  if (!v.canChoose) open = false
  $('.options').hidden = !open
  $('.pending').hidden = open || !v.pending
  $('.change').hidden = open || !!v.pending
  $<HTMLButtonElement>('.change').disabled = !v.canChoose
  if (v.pending) setText($('.pending p'), `Tur sonunda: ${TYRE_NAME[v.pending]}`)
  setText($('.change small'), !v.canChoose ? 'Son turda değiştirilemez' : `${v.safetyCar === 'active' ? 'Şu an yalnızca ' : ''}${v.pitLossMs / 1000} saniye kaybettirir`)
}

function updateCard(kind: 'user' | 'rival', car: CarView): void {
  const el = $(`.card.${kind}`)
  if (el.dataset.car !== String(car.id)) {
    el.dataset.car = String(car.id)
    el.style.setProperty('--c', CAR_COLOR[car.id]!)
    setText(el.querySelector('h2')!, names[car.id]!)
  }
  if (el.dataset.tyre !== car.tyre) {
    el.dataset.tyre = car.tyre
    el.querySelector('.tyre-icon')!.innerHTML = tyreSvg(car.tyre)
    setText(el.querySelector('.tyre-name')!, TYRE_NAME[car.tyre])
  }
  const p = Math.round(car.percent)
  const bar = el.querySelector<HTMLElement>('.bar i')!
  bar.style.transform = `scaleX(${car.percent / 100})`
  bar.style.background = wearColor(car.percent)
  setText(el.querySelector('.wear strong')!, `%${p}`)
  const key = `${car.id}-${car.lap}-${car.stops.length}`
  if (el.dataset.laps !== key) {
    el.dataset.laps = key
    el.querySelector('.laps')!.innerHTML = planStrip({ start: car.start, stops: car.stops }, car.lap)
  }
  el.classList.toggle('in-pit', car.phase === 'pit')
}

function updateTower(v: RaceView): void {
  v.order.forEach((id, i) => {
    const li = $(`.tower [data-id="${id}"]`), car = v.cars[id]!
    if (li.dataset.at !== String(i)) {
      li.dataset.at = String(i)
      li.style.setProperty('--i', String(i))
      li.style.setProperty('--col', String(i % 5))
      li.style.setProperty('--row', String(Math.floor(i / 5)))
      li.setAttribute('aria-posinset', String(i + 1))
      li.setAttribute('aria-setsize', String(v.order.length))
      setText(li.querySelector('.rank')!, String(i + 1))
    }
    const tyre = li.querySelector<HTMLElement>('.tyre')!
    if (tyre.textContent !== car.tyre) {
      tyre.textContent = car.tyre
      tyre.title = TYRE_NAME[car.tyre]
      tyre.style.setProperty('--t', TYRE_COLOR[car.tyre])
    }
    li.classList.toggle('in-pit', car.phase === 'pit')
    setText(li.querySelector('.diff')!, car.phase === 'pit' ? 'duruyor' : i === 0 ? 'lider' : `+${seconds(car.behindMs)}`)
  })
}

/** Art arda gelen değişimler sırayla, her biri en az 1,2 saniye görünür (FR-015). */
function updateFeed(v: RaceView): void {
  const now = performance.now()
  if (shownNotes < v.notes.length && now >= noteUntil) {
    const n = v.notes[shownNotes++]!
    noteUntil = now + 1200
    const el = $('.feed')
    el.style.setProperty('--c', CAR_COLOR[n.car]!)
    setText(el, reasonText(n, names[n.car]!))
  }
}

const FLAG_TEXT = {
  soon: ['Güvenlik aracı pistte! Lastik değiştirmek birazdan ucuzlayacak', 'Bir araç bozuldu, pist temizlenene kadar herkes yavaş gider.'],
  active: ['Güvenlik aracı pistte! Lastik değiştirmek şu an daha ucuz', 'Bir araç bozuldu, pist temizlenene kadar herkes yavaş gider.'],
  leaving: ['Güvenlik aracı pistten ayrılıyor', 'Lastik değiştirmek yeniden 20 saniye kaybettirir.'],
}

export function updateRace(v: RaceView): void {
  current = v
  const user = v.cars[0]!, rival = v.cars[v.rivalId]!
  setText($('.lap b'), String(user.lap))
  const even = Math.abs(v.gapMs) < 50
  setText($('.gap .place'), `${v.position}. sıradasın`)
  setText($('.gap .who'), names[rival.id]!)
  setText($('.gap b'), even ? '' : `${seconds(v.gapMs)} sn`)
  setText($('.gap .where'), even ? 'ile başa baş' : v.gapMs > 0 ? 'arkanda' : 'önünde')
  $('.gap').dataset.first = String(v.position === 1)
  updateTower(v)
  updateFeed(v)
  updateCard('user', user)
  updateCard('rival', rival)
  setText($('.card.user .note'), user.phase === 'pit' ? 'Durdun, yeni lastiğin takılıyor' : user.phase === 'finished' ? 'Yarışı bitirdin' : '')
  const el = $('.card.rival .note')
  const [name, text] = STYLE_TEXT[styles[rival.id - 1]!]
  if (el.dataset.style !== name) {
    el.dataset.style = name
    el.innerHTML = `<b>${name}</b><span>: ${text}</span>`
  }
  $('.rule').style.visibility = v.needsSecondTyre ? 'visible' : 'hidden'
  const flag = $('.flag')
  flag.hidden = v.safetyCar === 'none'
  if (v.safetyCar !== 'none') {
    const [title, text] = FLAG_TEXT[v.safetyCar]
    setText(flag.querySelector('b')!, title)
    setText(flag.querySelector('span')!, text)
  }
  $('.yellow-edge').hidden = v.safetyCar === 'none'
  refreshAction()
}

export function setPaused(paused: boolean): void {
  $('.paused').hidden = !paused
  setText($('.pause'), paused ? 'Devam et' : 'Duraklat')
}

/** 0-5 arası yanan ışık; null hepsini gizler. */
export function setLights(n: number | null): void {
  const el = $('.lights')
  el.hidden = n === null
  el.querySelectorAll('i').forEach((light, i) => light.classList.toggle('on', n !== null && i < n))
}

// ───────────────────────── sonuç ─────────────────────────

export interface ResultInfo {
  result: RaceResult
  /** Araç numarasına göre planlar ve adlar. */
  plans: Plan[]
  names: string[]
  /** Kullanıcının karşılaştırıldığı rakip: birinci, kullanıcı birinciyse ikinci. */
  otherId: number
  advice: Advice | null
  parts: { pitMs: number; driveMs: number }
  safetyCarLap: number | null
  compare(): ComparedPlan[]
  onNew(): void
  onRepeat(): void
}

function whyText({ result, parts, names, otherId }: ResultInfo): string {
  if (result.reason === 'ruleBroken') return 'Yarış boyunca tek tür lastik kullandın. En az iki farklı tür şarttı.'
  if (result.reason === 'tie') return `${names[otherId]} ile süreleriniz tamamen eşit, eşitlikte sen kazanırsın.`
  const part = (ms: number, where: string) =>
    ms === 0 ? `${where} fark olmadı` : `${where} ${margin(ms)} saniye ${ms < 0 ? 'kazandın' : 'kaybettin'}`
  return `${names[otherId]} karşısında ${part(parts.pitMs, 'lastik değişimlerinde')}, ${part(parts.driveMs, 'pistte')}.`
}

function adviceText(a: Advice | null, start: Tyre): string {
  if (!a) return `${TYRE_NAME[start]} ile başlayınca daha iyi bir sıra getiren plan yoktu.`
  const how = a.marginMs === 0 ? 'eşitlikle' : `${margin(a.marginMs)} saniyeyle`
  if (a.kind === 'shift') return `${TYRE_NAME[a.tyre]} lastiğe ${a.fromLap}. tur yerine ${a.toLap}. turda geçseydin ${how} kazanırdın.`
  return a.position === 1 ? `Şu planla ${how} kazanırdın: ${planText(a.plan)}.` : `Şu planla ${a.position}. olurdun: ${planText(a.plan)}.`
}

function standings({ result, plans, names }: ResultInfo): string {
  const best = result.times[result.order[0]!]!
  return `<ol class="standings" aria-label="Yarış sonucu">${result.order.map((id, i) => {
    const broken = id === 0 && result.reason === 'ruleBroken'
    const diff = broken ? 'tek tür lastik' : i === 0 ? 'birinci' : `+${margin(result.times[id]! - best)} sn`
    return `<li class="${id === 0 ? 'mine' : ''}" style="--c:${CAR_COLOR[id]}"><span class="rank">${i + 1}</span><b>${names[id]}</b>${planStrip(plans[id]!)}<span class="diff">${diff}</span></li>`
  }).join('')}</ol>`
}

export function showResult(info: ResultInfo): void {
  document.body.dataset.screen = 'result'
  const { result, names } = info
  const won = result.position === 1
  const winner = result.order[0]!
  const ahead = result.times[0]! < result.times[info.otherId]!
  app.innerHTML = `<div class="chequer" aria-hidden="true"></div>
  <section class="result ${won ? 'won' : 'lost'}" aria-live="polite">
    <h1>${won ? 'Kazandın!' : `${result.position}. oldun`}</h1>
    <p class="margin">${won ? '' : `${names[winner]} kazandı, `}${result.marginMs === 0 ? 'süreler eşit' : `<b>${margin(result.marginMs)}</b> saniye ${ahead ? 'öndeydin' : 'gerisindeydin'}`}</p>
    <p class="why">${whyText(info)}</p>
    ${won ? '' : `<p class="advice">${adviceText(info.advice, info.plans[0]!.start)}</p>`}
    <div class="buttons"><button class="go new">Yeni yarış</button><button class="repeat">Aynı yarışı tekrarla</button>
      <button class="compare" aria-expanded="false">Stratejileri karşılaştır</button></div>
    <div class="table" hidden></div>
    ${standings(info)}
    <p class="sc">${info.safetyCarLap ? `Güvenlik aracı ${info.safetyCarLap}. turda çıktı.` : 'Bu yarışta güvenlik aracı çıkmadı.'}</p>
  </section>`
  $('.new').onclick = info.onNew
  $('.repeat').onclick = info.onRepeat
  $('.compare').onclick = () => {
    const box = $('.table')
    if (!box.innerHTML) box.innerHTML = compareTable(info.compare())
    box.hidden = !box.hidden
    $('.compare').setAttribute('aria-expanded', String(!box.hidden))
    if (!box.hidden) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  $('.new').focus({ preventScroll: true })
}

function compareTable(rows: ComparedPlan[]): string {
  const best = rows[0]!.ms
  const mine = rows.findIndex(r => r.isUser)
  const shown = rows.slice(0, 10).map((r, i) => ({ r, i }))
  if (mine >= 10) shown.push({ r: rows[mine]!, i: mine })
  return `<p>Bu yarışın koşullarında en hızlı 10 plan ve seninki (${rows.length} plan içinde).</p><ol>${shown.map(({ r, i }) => `
    <li class="${r.isUser ? 'mine' : ''}"><span class="rank">${i + 1}</span>${planStrip(r.plan)}
      <span class="text">${r.isUser ? '<b>Sen:</b> ' : ''}${planText(r.plan)}${r.valid ? '' : ' (kurala uymadı)'}</span>
      <span class="diff">${r.ms === best ? 'en hızlı' : `+${margin(r.ms - best)} sn`}</span></li>`).join('')}</ol>`
}
