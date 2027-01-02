import { canonicalName, displayName, nameTag } from '../i18n/index.ts'
import { balance, signature, spell, supply } from './balance.ts'
import './arena.css'
import { portrait } from '../ui/characters.ts'
import { heroNames } from '../maps.ts'
import { colors, presets, type Match, type Player, type Rules } from './model.ts'
import { weapons } from './weapons.ts'
import { sign } from './gear.ts'
import { supplyNow, MYSTERY, type Bench } from './practice.ts'
import { stages } from './maps.ts'
import { abilities } from './power.ts'
import { bindings, label, using } from '../input.ts'
import { levels, recruit } from './bot.ts'
import { preview } from './draw.ts'

export type UI = {
  modal: (type: string, html: string, cls?: string) => void
  close: () => void
  home: (msg?: string) => void
  toast: (s: string) => void
  show: () => void
  music: () => void
  classic: (kind: string) => void
  leave?: () => void
  canvas: HTMLCanvasElement
  prefs: { motion: boolean; labels: boolean; contrast: boolean; shake: boolean; reduced: boolean }
}
export const el = (id: string) => document.getElementById(id)!
export const key = (i: number, k: keyof (typeof bindings)[number]) => label(bindings[i][k][0])
const heroes = heroNames.flat()
const face = (i: number) => portrait(+(i >= 3), i % 3)
const thumbGuide = (local: boolean) =>
  (local
    ? '<b>Arrows</b> move · <b>Jump</b> twice · <b>Fire</b> aims at the nearest opponent by itself.<br>'
    : '<b>Left thumb</b> · Slide to move, push up to jump, pull down to drop through a ledge.<br> <b>Right thumb</b> · Slide to aim and fire. Tap to fire at the nearest opponent.<br>') +
  ' Empty hands pick up what you walk over. Press Collect to swap weapons or to open a Mystery Box.<br>'
export function guide(local: boolean) {
  return `<div class="rules-tip"><b>Last player standing</b> · One life. Win the most rounds. Stay inside the ring in overtime. A tie for first place is settled by one more round.<br>
 ${using[0] === 'touch' ? thumbGuide(local) : `<b>${key(0, 'left')} / ${key(0, 'right')}</b> move · <b>${key(0, 'jump')}</b> jump twice · <b>${key(0, 'roll')}</b> dash · <b>Mouse</b> aim &amp; fire · <b>${key(0, 'attack')}</b> pick up · <b>${key(0, 'act')}</b> drop through · <b>${key(0, 'spell')} / R</b> reload<br>
 ${local ? 'P2 uses the first controller, or ' + key(1, 'left') + ' / ' + key(1, 'right') + ' to move, ' + key(1, 'jump') + ' to jump, ' + key(1, 'roll') + ' to dash, ' + key(1, 'attack') + ' to fire with facing assist, ' + key(1, 'act') + ' to collect, ' + key(1, 'spell') + ' to reload and ' + key(1, 'ability') + ' to drop.<br>' : ''}
 <b>Controller</b> · Right stick aims · RT fires · A jumps · B dashes · X collects · Y reloads · LB drops<br>
 Throw your weapon with ${key(0, 'ability')}${local ? ' (P2 uses U)' : ''} or LT. It hurts, staggers, and leaves you the pistol.<br>`}
 Swing an axe, pickaxe or spear just before a shot lands to send it back.</div>
 <h4>Abilities</h4><p class="rules-tip">${using[0] === 'touch' ? 'Press its button, or pull it to aim.' : `<b>Right click</b>, C or RB${local ? ' (P2 uses I)' : ''}.`} Every ability returns after ${spell.cool / 60} seconds.</p>
 <div class="ar-list">${abilities.map((a, i) => `<div><canvas data-sign="${i}" width="56" height="56"></canvas><span><b>${a.name}</b><small>${a.tip}</small></span></div>`).join('')}</div>
 <h4>Weapons</h4><div class="ar-list">${weaponTips.map(([i, tip]) => `<div><i style="--marker:${weapons[i].color}"></i><span><b>${weapons[i].name}</b><small>${tip}</small></span></div>`).join('')}</div>
 <h4>Supplies</h4><div class="rules-tip">The first weapon falls after ${supply.first / 60} seconds, then another every ${supply.gap[0] / 60} to ${supply.gap[1] / 60} seconds. Catch it in the air or pick it up from the ground.<br>
 A Mystery Box comes down at ${supply.boxes[0] / 60} and at ${supply.boxes[1] / 60} seconds. It holds a strong weapon, a large heal, or an explosion.<br>
 ${balance.hp} HP · Tonics heal up to ${balance.tonic}. Weapons last ${balance.power / 60}s. A new power replaces your old one.<br>
 Tideguard absorbs ${balance.shield} damage. Gale Feather gives a third jump. Forge Spark grants a second dash.</div>
 <h4>Battlegrounds</h4><div class="rules-tip">Aqua ledges let shots through. Brass lifts, stone and crates block fire. Break crates with attacks.<br>
 Sand crates are loose: push them, stand on them or shoot the bottom one away. Ice breaks, and it is slippery.<br>
 Volcano Core: get off the vent when it glows. Laser Trap: the wall lamp shows which floor the beam takes.<br>
 Dodge the marked lane for Fang and Wisp. Jump above the Golem’s ground slam.</div>`
}
// What each weapon is for, in one line.
const weaponTips: [number, string][] = [
  [0, 'Always with you. Never runs out'],
  [1, 'Fast and close. Tap it for a tighter spread'],
  [2, 'Eight pellets. Strong at arm’s length, and it kicks you back'],
  [3, 'One heavy shot after a short wind-up'],
  [5, 'Three quick shots at any range'],
  [4, 'Slow, wide and heavy. Breaks crates and ice'],
  [6, 'A quick swing that turns shots back'],
  [7, 'Long reach in a straight line'],
  [8, 'A rocket with a wide blast. Mind your own feet'],
  [9, 'Arrows become snakes that hunt along the ground'],
  [10, 'Snowballs that slow whoever they hit'],
  [11, 'Bounces, then goes off after a second and a half'],
  [12, 'Spins up, then never stops. Aim down to hover'],
]
// The eleven abilities. The one that belongs to the chosen courier carries a dot.
function kits(p: Player) {
  return `<div class="ar-kits" role="group" aria-label="Ability">${abilities.map((a, i) => `<button id="kit${p.id}-${i}" data-owner="${p.id}" data-kit="${i}" title="${a.name}" aria-label="${a.name}" aria-pressed="${p.kit === i}" ${signature[p.skin] === i ? 'class="own"' : ''}><canvas data-sign="${i}" width="56" height="56"></canvas></button>`).join('')}</div>
 <p class="ar-power"><b>${abilities[p.kit].name}</b> ${abilities[p.kit].tip}</p>`
}
export function signs(panel: HTMLElement) {
  for (const v of panel.querySelectorAll<HTMLCanvasElement>('canvas[data-sign]')) {
    const c = v.getContext('2d')!,
      i = Number(v.dataset.sign)
    c.setTransform(1.55, 0, 0, 1.55, 28, 28)
    sign(c, i, abilities[i].color)
  }
}
const pool = [
  ['Core arsenal', 'All weapons', 'Heavy weapons', 'Melee', 'Pistols only'],
  ['standard', 'all', 'heavy', 'melee', 'pistols'],
]
type Send = (type: string, data?: object) => void
export function lobby(ui: UI, s: Match, me: number, code: string, send: Send, leave: () => void, solo = false) {
  const local = !code,
    host = s.host === me,
    r = s.rules,
    mine = s.players.find((p) => p.id === me)!
  const most = local ? 5 : r.limit
  const ready = s.players.length >= 2 && s.players.every((p) => p.ready && p.online)
  const select = (title: string, k: keyof Rules, items: (string | number)[], values: (string | number)[] = items) =>
    `<label>${title}<select id="ar-${k}" ${host ? '' : 'disabled'}>${items.map((v, i) => `<option value="${values[i]}" ${r[k] === values[i] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
  const toggle = (k: keyof Rules, title: string) =>
    `<label><input type="checkbox" id="ar-${k}" ${r[k] ? 'checked' : ''} ${host ? '' : 'disabled'}>${title}</label>`
  const name = document.activeElement?.id,
    scroll = el('panel').scrollTop
  const panel = el('panel')
  const openGuide = !!panel.querySelector('.ar-guide[open]')
  const pending = Array.from(panel.querySelectorAll<HTMLInputElement>('.ar-nick')).map((v) => [v.id, v.value])
  ui.modal(
    'arena-lobby',
    `<div class="ar-top"><div><small>ARENA &nbsp; / &nbsp; ${solo ? 'SOLO PRACTICE' : local ? 'LOCAL DUEL' : 'PRIVATE ROOM'}</small><h2>Last player standing</h2></div>
 ${local ? '' : `<button id="ar-copy" title="Copy invite link"><span class="code">${code}</span>Copy invite</button>`}</div>
 <section class="ar-grid"><div><h3>Fighters <span>${s.players.length} / ${most}</span></h3>
 ${s.players
   .map(
     (
       p,
     ) => `<div class="ar-seat" style="--marker:${colors[p.slot]}">${face(p.skin)}<strong>P${p.slot + 1} &nbsp; ${nameTag(p.name)} ${!local && p.id === me ? '· You' : ''}</strong>
 ${p.bot ? `<select class="ar-level" id="level${p.id}" aria-label="Bot skill" ${host ? '' : 'disabled'}>${levels.map((v, i) => `<option value="${i + 1}" ${p.bot === i + 1 ? 'selected' : ''}>${v}</option>`).join('')}</select>${host ? `<button class="ar-drop" id="drop${p.id}" aria-label="Remove bot">✕</button>` : ''}</div>` : `<span>${local ? (using[0] === 'touch' ? 'Touch' : p.id === 1 ? 'Mouse' : 'Keys / pad') : !p.online ? 'Away · ' + p.away + 's' : p.ready ? '✓ Ready' : p.id === s.host ? 'Host' : 'Choosing'}</span></div>`}`,
   )
   .join('')}
 ${host && s.players.length < most ? '<button id="ar-bot">+ Add a bot</button>' : ''}
 ${s.players
   .filter((p) => !p.bot && (local || p.id === me))
   .map(
     (
       p,
     ) => `<div class="ar-hero"><label>P${p.slot + 1} <input class="ar-nick" id="nick${p.id}" dir="auto" value="${displayName(p.name)}" maxlength="12" aria-label="Player ${p.slot + 1} codename"></label>
 <div>${heroes.map((v, i) => `<button id="skin${p.id}-${i}" title="${v}" aria-label="${v}" aria-pressed="${p.skin === i}" data-id="${p.id}" data-skin="${i}">${face(i)}</button>`).join('')}</div>${r.abilities ? kits(p) : ''}</div>`,
   )
   .join('')}</div>
 <div><h3>Match rules <span>${host ? '' : 'Host chooses'}</span></h3>
 <div class="ar-presets">${['Competitive', 'Party'].map((v, i) => `<button id="preset${i}" aria-pressed="${r.party === !!i}" ${host ? '' : 'disabled'}>${v}</button>`).join('')}</div>
 <div class="ar-select">${local ? '' : select('Players', 'limit', [2, 3, 4, 5])}${select('Rounds', 'rounds', [3, 5, 7, 9])}${select('Time', 'seconds', ['45 sec', '60 sec', '90 sec', '120 sec'], [45, 60, 90, 120])}
 ${select('Battleground', 'map', ['Rotate maps', ...stages.map((a) => a.name)], [-1, ...stages.map((_, i) => i)])}
 ${select('Weapon drops', 'pool', pool[0], pool[1])}</div>
 <div class="ar-maps" role="group" aria-label="Battleground">${stages.map((a, i) => `<button data-map="${i}" title="${a.name}" aria-label="${a.name}" aria-pressed="${r.map === i}" ${host ? '' : 'disabled'}><canvas width="160" height="90"></canvas></button>`).join('')}</div>
 <p class="ar-about">${r.map < 0 ? 'A new battleground every round.' : stages[r.map].about}</p>
 <div class="ar-checks">${toggle('abilities', 'Abilities')}${toggle('monsters', 'Ambushes')}${toggle('hazards', 'Hazards')}${toggle('healing', 'Healing')}${toggle('boxes', 'Mystery boxes')}${toggle('bonuses', 'Bonuses')}${toggle('moments', 'Map events')}</div>
 <div class="ar-sub">${balance.hp} HP · Weapons fall from the sky every ${supply.gap[0] / 60} to ${supply.gap[1] / 60} seconds</div></div></section>
 <details class="ar-guide" ${openGuide ? 'open' : ''}><summary>Controls &amp; field guide</summary>${guide(local)}</details>
 <div class="ar-actions"><button id="ar-leave">Leave</button>
 ${local ? '' : `<button id="ar-ready" class="action ${host ? '' : 'gold'}">${mine.ready ? 'Ready ✓ · Undo' : 'Ready up'}</button>`}
 ${host ? `<button id="ar-start" class="action gold" ${local || ready ? '' : 'disabled'}>Start match</button>` : ''}</div>`,
    'arena-panel',
  )
  el('ar-leave').onclick = leave
  if (!local) {
    el('ar-copy').onclick = async () => {
      const url = location.origin + location.pathname + '#arena-' + code
      try {
        await navigator.clipboard.writeText(url)
        ui.toast('Invite link copied')
      } catch {
        ui.toast('Share room code ' + code)
      }
    }
    el('ar-ready').onclick = () => send('ready')
  }
  thumbs(panel)
  signs(panel)
  if (host) {
    if (el('ar-bot')) el('ar-bot').onclick = () => send('bot', { op: 'add', level: s.players.filter((p) => p.bot).at(-1)?.bot || 2 })
    for (const p of s.players.filter((p) => p.bot)) {
      el('drop' + p.id).onclick = () => send('bot', { op: 'drop', id: p.id })
      el('level' + p.id).onchange = () => send('bot', { op: 'level', id: p.id, level: Number((el('level' + p.id) as HTMLSelectElement).value) })
    }
    panel.querySelectorAll<HTMLButtonElement>('.ar-maps button').forEach(
      (b) =>
        (b.onclick = () => {
          const n = Number(b.dataset.map)
          send('rules', { rules: { ...r, map: r.map === n ? -1 : n } })
        }),
    )
    el('ar-start').onclick = () => send('start')
    for (const [i, preset] of [presets.competitive, presets.party].entries())
      el('preset' + i).onclick = () => send('rules', { rules: { ...preset, limit: r.limit } })
    panel
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>('.ar-select select,.ar-grid input[type="checkbox"]')
      .forEach((v) => {
        v.onchange = () => {
          const k = v.id.slice(3)
          send('rules', {
            rules: {
              ...r,
              [k]: v instanceof HTMLInputElement ? v.checked : k === 'pool' ? v.value : Number(v.value),
            },
          })
        }
      })
  }
  for (const p of s.players.filter((p) => !p.bot && (local || p.id === me))) {
    const field = el('nick' + p.id) as HTMLInputElement
    // The ability goes with the courier until somebody picks another one. Then it stays.
    const change = (skin: number, kit = p.kit === signature[p.skin] ? signature[skin] : p.kit) => send('hero', { id: p.id, name: canonicalName(field.value), skin, kit })
    panel.querySelectorAll<HTMLButtonElement>('button[data-owner="' + p.id + '"]').forEach((b) => (b.onclick = () => change(p.skin, Number(b.dataset.kit))))
    field.onchange = () => change(p.skin)
    panel.querySelectorAll<HTMLButtonElement>('button[data-id="' + p.id + '"]').forEach(
      (b) =>
        (b.onclick = () => {
          if (heroes.includes(canonicalName(field.value))) field.value = displayName(heroes[Number(b.dataset.skin)])
          change(Number(b.dataset.skin))
        }),
    )
  }
  for (const [id, value] of pending) if (name === id && el(id)) (el(id) as HTMLInputElement).value = value
  if (name && panel.contains(el(name))) el(name).focus({ preventScroll: true })
  panel.scrollTop = scroll
}
// The pictures are painted one per frame, so opening the lobby never stalls. The chosen one comes first.
function thumbs(panel: HTMLElement) {
  const wait = [...panel.querySelectorAll<HTMLCanvasElement>('.ar-maps canvas')].map((c, map) => ({ c, map }))
  const chosen = wait.findIndex(({ c }) => c.parentElement!.getAttribute('aria-pressed') === 'true')
  if (chosen > 0) wait.unshift(...wait.splice(chosen, 1))
  let tries = 0
  const next = () => {
    if (!wait.length || !wait[0].c.isConnected || tries > 400) return
    const im = preview(wait[0].map)
    if (im) wait.shift()!.c.getContext('2d')!.drawImage(im, 0, 0, 160, 90)
    else tries++
    requestAnimationFrame(next)
  }
  requestAnimationFrame(next)
}
const rateOf = (p: Player) => (p.shots ? Math.min(100, Math.round((100 * p.hits) / p.shots)) : 0)
// Up to four awards, each to a different fighter, from numbers the match already keeps.
function awards(s: Match) {
  const given = new Set<number>(),
    list: { p: Player; title: string; note: string }[] = []
  const give = (title: string, score: (p: Player) => number, note: (p: Player) => string) => {
    const best = s.players.filter((p) => !given.has(p.id) && score(p) > 0).sort((a, b) => score(b) - score(a))[0]
    if (!best || list.length > 3) return
    given.add(best.id)
    list.push({ p: best, title, note: note(best) })
  }
  give('Finisher', (p) => p.kills, (p) => p.kills + (p.kills === 1 ? ' KO' : ' KOs'))
  give('Force of nature', (p) => (p.nature > 1 ? p.nature : 0), (p) => p.nature + ' by the arena')
  give('Sharpshooter', (p) => (p.shots >= 8 ? rateOf(p) : 0), (p) => rateOf(p) + '% hits')
  give('Iron wall', (p) => (p.blocked >= 60 ? p.blocked : 0), (p) => p.blocked + ' blocked')
  give('Box hunter', (p) => (p.boxes > 1 ? p.boxes : 0), (p) => p.boxes + ' boxes')
  give('Heavy hitter', (p) => p.damage, (p) => p.damage + ' damage')
  give('Hard to put down', (p) => p.taken, (p) => p.taken + ' received')
  return list
}
export function results(ui: UI, s: Match, me: number, send: Send, leave: () => void) {
  const champ = s.players.find((p) => p.id === s.winner),
    title = !!champ?.crown,
    order = [...s.players].sort((a, b) => Number(b === champ) - Number(a === champ) || b.wins - a.wins || b.damage - a.damage)
  ui.modal(
    'arena-final',
    `<small>ARENA &nbsp; / &nbsp; ${s.reason}</small><h2>${champ ? 'P' + (champ.slot + 1) + ' · ' + nameTag(champ.name) + ' wins!' : 'Winner left the room'}</h2>
 ${title ? '<p class="ar-title">Arena champion</p>' : ''}
 <div class="ar-podium ${title ? 'crowned' : ''}">${[1, 0, 2]
   .filter((i) => order[i])
   .map(
     (i) =>
       `<div class="ar-step s${i + 1}" style="--marker:${colors[order[i].slot]}">${face(order[i].skin)}<strong>${nameTag(order[i].name)}</strong><span>${i + 1}</span></div>`,
   )
   .join('')}</div>
 <div class="ar-awards">${awards(s)
   .map((a) => `<div style="--marker:${colors[a.p.slot]}"><b>${a.title}</b>${nameTag(a.p.name)}<small>${a.note}</small></div>`)
   .join('')}</div>
 <div class="ar-table"><table class="ar-stats"><thead><tr><th>Fighter</th><th>Rounds</th>${title ? '<th>Title round</th>' : ''}<th>KOs</th><th>Damage</th><th>Received</th><th>Hits</th><th>Blocked</th><th>By the arena</th><th>Abilities</th><th>Boxes</th></tr></thead><tbody>
 ${order
   .map(
     (p) =>
       `<tr class="${p === champ ? 'first' : ''}"><th style="color:${colors[p.slot]}">P${p.slot + 1} · ${nameTag(p.name)}${p.bot ? ' · ' + levels[p.bot - 1] : ''}${p.online ? '' : ' · Away ' + p.away + 's'}</th><td>${p.wins}</td>${title ? '<td>' + (p.crown ? 'Won' : s.leaders.includes(p.id) ? 'Lost' : '—') + '</td>' : ''}<td>${p.kills}</td><td>${p.damage}</td><td>${p.taken}</td><td>${p.shots ? rateOf(p) + '%' : '—'}</td><td>${p.blocked}</td><td>${p.nature}</td><td>${p.casts}</td><td>${p.boxes}</td></tr>`,
   )
   .join('')}</tbody></table></div>
 <div class="ar-actions"><button id="ar-leave">Leave</button>${s.host === me ? `<button class="action" id="ar-lobby">Return to lobby</button><button id="ar-rematch" class="action gold" ${s.players.length < 2 || s.players.some((p) => !p.online) ? 'disabled' : ''}>Rematch</button>` : 'Waiting for the host…'}</div>`,
    'arena-panel',
  )
  el('ar-leave').onclick = leave
  if (s.host === me) {
    el('ar-lobby').onclick = () => send('lobby')
    el('ar-rematch').onclick = () => send('rematch')
    // Enter starts the next match straight away.
    el('ar-rematch').focus({ preventScroll: true })
  }
}
// The switches of the practice range. What changes the stage or a fighter starts it again when the panel closes.
export function range(ui: UI, s: Match, me: number, b: Bench, done: (again: boolean) => void) {
  const p = s.players.find((p) => p.id === me)!,
    bots = s.players.filter((v) => v.bot),
    pick = (id: string, title: string, items: readonly string[], value: number) =>
      `<label>${title}<select id="${id}">${items.map((v, i) => `<option value="${i}" ${value === i ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`,
    check = (id: string, title: string, on: boolean) => `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${title}</label>`
  let again = false
  ui.modal(
    'practice',
    `<small>ARENA &nbsp; / &nbsp; PRACTICE</small><h2>Practice range</h2>
 <section class="ar-grid"><div><h3>Ability</h3><div class="ar-hero">${kits(p)}</div>
 <div class="ar-checks">${check('pr-endless', 'Infinite ammo', b.endless)}${check('pr-quick', 'No cooldown', b.quick)}${check('pr-shapes', 'Show hit areas', b.shapes)}</div></div>
 <div><h3>Range</h3><div class="ar-select">${pick('pr-gun', 'Weapon', ['Whatever I find', ...weapons.slice(1, 13).map((w) => w.name)], b.gun)}${pick('pr-map', 'Battleground', stages.map((v) => v.name), s.map)}${pick('pr-count', 'Bots', ['0', '1', '2', '3', '4'], bots.length)}${pick('pr-level', 'Bot skill', levels, (bots[0]?.bot ?? 5) - 1)}</div>
 <div class="ar-presets pr-send"><button id="pr-weapon">Send a weapon</button><button id="pr-box">Send a Mystery Box</button></div></div></section>
 <div class="ar-actions"><button id="ar-leave">Leave</button><button id="pr-ok" class="action gold">Back to the range</button></div>`,
    'arena-panel',
  )
  const panel = el('panel')
  signs(panel)
  const box = (id: string, set: (on: boolean) => void) => (el(id).onchange = () => set((el(id) as HTMLInputElement).checked))
  const list = (id: string, set: (n: number) => void) => (el(id).onchange = () => set(Number((el(id) as HTMLSelectElement).value)))
  box('pr-endless', (v) => (b.endless = v))
  box('pr-quick', (v) => (b.quick = v))
  box('pr-shapes', (v) => (b.shapes = v))
  list('pr-gun', (v) => (b.gun = v))
  list('pr-map', (v) => {
    s.rules.map = v
    again = true
  })
  const crowd = () => {
    const n = Number((el('pr-count') as HTMLSelectElement).value),
      level = Number((el('pr-level') as HTMLSelectElement).value) + 1
    s.players = s.players.filter((v) => !v.bot)
    for (let k = 0; k < n; k++) recruit(s, k + 2, level)
    again = true
  }
  list('pr-count', crowd)
  list('pr-level', crowd)
  panel.querySelectorAll<HTMLButtonElement>('button[data-owner]').forEach(
    (v) =>
      (v.onclick = () => {
        p.kit = Number(v.dataset.kit)
        again = true
        const back = () => range(ui, s, me, b, (k) => done(k || again))
        back()
      }),
  )
  const close = () => {
    ui.close()
    done(again)
  }
  el('pr-weapon').onclick = () => {
    supplyNow(s, b.gun || 1 + Math.floor(Math.random() * 12))
    close()
  }
  el('pr-box').onclick = () => {
    supplyNow(s, MYSTERY)
    close()
  }
  el('pr-ok').onclick = close
  el('ar-leave').onclick = () => {
    ui.close()
    ui.leave?.()
  }
}
