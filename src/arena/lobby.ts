import { canonicalName, displayName, nameTag } from '../i18n/index.ts'
import { balance, signature, spell, supply } from './balance.ts'
import './arena.css'
import { bust } from '../ui/characters.ts'
import { back, frame, section, segments, tabs, tile, type Tab } from '../ui/window.ts'
import { arms, greet, look } from '../ui/looks.ts'
import { champOf, CHAMPIONS, outfitOf, people, placeOf, roster, sideOf, wardrobes } from '../cast.ts'
import { champion } from '../lore.ts'
import { colors, presets, type Match, type Player, type Rules } from './model.ts'
import { pools, weapons } from './weapons.ts'
import { emblem, powers, type Emblem } from './emblems.ts'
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
// ---- the field guide -----------------------------------------------------------------------------------------
const line = (keys: string, does: string) => `<div class="g-key"><span>${keys}</span><b>${does}</b></div>`
const cap = (k: string) => `<kbd>${k}</kbd>`
function moves(local: boolean) {
  if (using[0] === 'touch')
    return local
      ? '<p><b>Arrows</b> move · <b>Jump</b> twice · <b>Fire</b> aims at the nearest opponent by itself.</p><p>Empty hands pick up what you walk over. Press Collect to swap weapons or to open a Mystery Box.</p>'
      : '<p><b>Left thumb</b> · Slide to move, push up to jump, pull down to drop through a ledge.</p><p><b>Right thumb</b> · Slide to aim and fire. Tap to fire at the nearest opponent.</p><p>Empty hands pick up what you walk over. Press Collect to swap weapons or to open a Mystery Box.</p>'
  return `<div class="g-keys">${line(cap(key(0, 'left')) + cap(key(0, 'right')), 'Move')}${line(cap(key(0, 'jump')), 'Jump, twice')}${line(cap(key(0, 'roll')), 'Dash')}${line(cap('Mouse'), 'Aim and fire')}${line(cap(key(0, 'attack')), 'Pick up')}${line(cap(key(0, 'act')), 'Drop through a ledge')}${line(cap(key(0, 'spell')) + cap('R'), 'Reload')}${line(cap('C') + '<small>Right click</small>', 'Ability')}${line(cap(key(0, 'ability')), 'Throw your weapon')}</div>
 ${local ? '<p>P2 uses the first controller, or ' + key(1, 'left') + ' / ' + key(1, 'right') + ' to move, ' + key(1, 'jump') + ' to jump, ' + key(1, 'roll') + ' to dash, ' + key(1, 'attack') + ' to fire with facing assist, ' + key(1, 'act') + ' to collect, ' + key(1, 'spell') + ' to reload and ' + key(1, 'ability') + ' to drop.</p>' : ''}
 <p><b>Controller</b> · Right stick aims · RT fires · A jumps · B dashes · X collects · Y reloads · LB drops</p>`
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
export function guide(local: boolean) {
  return `<div class="g-page">${section('How to win', `<div class="rules-tip"><p>One life. Win the most rounds. Stay inside the ring in overtime. A tie for first place is settled by one more round.</p><p>Swing an axe, pickaxe or spear just before a shot lands to send it back.</p></div>`, '', 'g-half')}
 ${section('Controls', `<div class="rules-tip">${moves(local)}</div>`, '', 'g-half')}
 ${section('Abilities', `<div class="g-list">${abilities.map((a, i) => `<div>${emblem(powers[i])}<span><b>${a.name}</b><small>${a.tip}</small></span></div>`).join('')}</div>`, `Every ability returns after ${spell.cool / 60} seconds.`)}
 ${section('Weapons', `<div class="g-list">${weaponTips.map(([i, tip]) => `<div>${arms([i])}<span><b>${weapons[i].name}</b><small>${tip}</small></span></div>`).join('')}</div>`)}
 ${section('Supplies', `<div class="rules-tip"><p>The first weapon falls after ${supply.first / 60} seconds, then another every ${supply.gap[0] / 60} to ${supply.gap[1] / 60} seconds. Catch it in the air or pick it up from the ground.</p>
 <p>A Mystery Box comes down at ${supply.boxes[0] / 60} and at ${supply.boxes[1] / 60} seconds. It holds a strong weapon, a large heal, or an explosion.</p>
 <p>${balance.hp} HP · Tonics heal up to ${balance.tonic}. Weapons last ${balance.power / 60}s. A new power replaces your old one.</p>
 <p>Tideguard absorbs ${balance.shield} damage. Gale Feather gives a third jump. Forge Spark grants a second dash.</p></div>`, '', 'g-half')}
 ${section('Battlegrounds', `<div class="rules-tip"><p>Aqua ledges let shots through. Brass lifts, stone and crates block fire. Break crates with attacks.</p>
 <p>Sand crates are loose: push them, stand on them or shoot the bottom one away. Ice breaks, and it is slippery.</p>
 <p>Volcano Core: get off the vent when it glows. Laser Trap: the wall lamp shows which floor the beam takes.</p>
 <p>Dodge the marked lane for Fang and Wisp. Jump above the Golem’s ground slam.</p></div>`, '', 'g-half')}</div>`
}

// ---- the parts of the setup ----------------------------------------------------------------------------------
// The eleven abilities. The one that belongs to the chosen champion carries a ribbon.
const kits = (p: Player) =>
  `<div class="k-grid" role="group" aria-label="Ability">${abilities.map((a, i) => `<button class="k-card" id="kit${p.id}-${i}" data-owner="${p.id}" data-kit="${i}" aria-pressed="${p.kit === i}" style="--power:${a.color}">${emblem(powers[i])}<span><b>${a.name}</b><small>${a.tip}</small></span>${signature[p.skin] === i ? '<em>Signature</em>' : ''}</button>`).join('')}</div>`
const maps = (at: number, turning: boolean, on = true) =>
  `<div class="ar-maps" role="group" aria-label="Battleground">${turning ? `<button data-map="-1" class="turning" aria-pressed="${at < 0}" ${on ? '' : 'disabled'}><i>${emblem('map')}</i><span>Rotate maps</span></button>` : ''}${stages.map((a, i) => `<button data-map="${i}" aria-pressed="${at === i}" ${on ? '' : 'disabled'}><canvas width="320" height="180"></canvas><span>${a.name}</span></button>`).join('')}</div>`
const view = (at: number) =>
  `<figure class="ar-view ${at < 0 ? 'turning' : ''}">${at < 0 ? [6, 10, 8].map((i) => `<canvas data-view="${i}" width="320" height="180"></canvas>`).join('') : `<canvas data-view="${at}" width="320" height="180"></canvas>`}<figcaption><b>${at < 0 ? 'Rotate maps' : stages[at].name}</b><span>${at < 0 ? 'A new battleground every round.' : stages[at].about}</span></figcaption></figure>`
const drops: [keyof typeof pools, string, number[]][] = [
  ['all', 'All weapons', [2, 8, 7, 12]],
  ['standard', 'Core arsenal', [1, 2, 3]],
  ['heavy', 'Heavy weapons', [8, 12]],
  ['melee', 'Melee', [4, 6, 7]],
  ['pistols', 'Pistols only', [0]],
]
const switches: [keyof Rules, string, string, Emblem][] = [
  ['abilities', 'Abilities', 'Every fighter brings one power', 'powers'],
  ['boxes', 'Mystery boxes', 'A strong weapon, a heal, or a blast', 'boxes'],
  ['healing', 'Healing', 'Tonics appear on the ledges', 'healing'],
  ['bonuses', 'Bonuses', 'Shield, third jump, second dash', 'bonuses'],
  ['monsters', 'Ambushes', 'Creatures cross the stage', 'monsters'],
  ['hazards', 'Hazards', 'Vents, beams and falling stone', 'hazards'],
  ['moments', 'Map events', 'Each stage has its own surprise', 'moments'],
]
function fighterPage(p: Player) {
  const who = champOf(p.skin),
    wear = outfitOf(p.skin),
    about = champion(sideOf(p.skin), placeOf(p.skin)),
    own = signature[p.skin]
  return `<div class="c-page" data-side="${sideOf(p.skin)}"><div class="c-stage">${look(p.skin, 'full')}
 <div class="c-who"><b>${about.name}</b><span>${about.title}</span></div>
 <label class="c-name">Codename<input class="ar-nick" id="nick${p.id}" dir="auto" value="${displayName(p.name)}" maxlength="12" autocomplete="off" aria-label="Player ${p.slot + 1} codename"></label></div>
 <div class="c-pick">${section(
   'Champion',
   `<div class="c-cards">${roster.map((i) => `<button class="c-card" id="skin${p.id}-${i}" data-id="${p.id}" data-skin="${i === who ? p.skin : i}" data-side="${sideOf(i)}" aria-pressed="${i === who}">${look(i === who ? p.skin : i)}<span>${people[i]}</span></button>`).join('')}</div>`,
 )}${section(
   'Outfit',
   `<div class="c-cards wear">${wardrobes[who].map((v, i) => `<button class="c-card" id="wear${p.id}-${i}" data-id="${p.id}" data-skin="${who + CHAMPIONS * i}" data-side="${sideOf(who)}" aria-pressed="${i === wear}">${look(who + CHAMPIONS * i)}<span>${v}</span></button>`).join('')}</div>`,
   'Looks only. Every outfit plays the same.',
 )}<div class="c-about"><p>${about.line}</p><div>${emblem(powers[own])}<span><small>Signature ability</small><b>${abilities[own].name}</b></span></div></div></div></div>`
}
type Send = (type: string, data?: object) => void
// Which page is open, and whose fighter it edits. Both start over when the window is opened afresh.
let page = 'fighter',
  editing = 0,
  drawn = ''
const field = (v: Element | null): v is HTMLInputElement => v instanceof HTMLInputElement
export function lobby(ui: UI, s: Match, me: number, code: string, send: Send, leave: () => void, solo = false) {
  const local = !code,
    host = s.host === me,
    r = s.rules,
    mine = s.players.find((p) => p.id === me)!,
    most = local ? 5 : r.limit,
    ready = s.players.length >= 2 && s.players.every((p) => p.ready && p.online),
    yours = (p: Player) => !p.bot && (local || p.id === me),
    panel = el('panel') as HTMLDialogElement
  const open = panel.open && !!panel.querySelector('.ar-line')
  if (!open) {
    page = 'fighter'
    editing = me
  }
  if (!s.players.some((p) => p.id === editing && yours(p))) editing = me
  if (page === 'ability' && !r.abilities) page = 'fighter'
  // The server repeats the lobby. A repaint that changes nothing would only take the button from under the pointer.
  const now = JSON.stringify([code, me, s.host, r, page, editing, using[0], s.players.map((p) => [p.id, p.slot, p.name, p.skin, p.kit, p.bot, p.ready, p.online, p.online ? 0 : p.away])])
  if (open && now === drawn) return
  drawn = now
  const again = () => lobby(ui, s, me, code, send, leave, solo)
  const hero = s.players.find((p) => p.id === editing) ?? mine
  const active = document.activeElement,
    focus = active?.id,
    typed = field(active) && active.classList.contains('ar-nick') ? active.value : undefined
  const state = (p: Player) => (local ? (using[0] === 'touch' ? 'Touch' : p.id === 1 ? 'Mouse' : 'Keys / pad') : !p.online ? 'Away · ' + p.away + 's' : p.ready ? '✓ Ready' : p.id === s.host ? 'Host' : 'Choosing')
  const seat = (p: Player) =>
    `<li class="ar-seat ${p.bot ? 'bot' : ''} ${p.id === editing ? 'on' : ''}" style="--marker:${colors[p.slot]}">${bust(p.skin)}<div><strong>P${p.slot + 1} &nbsp; ${nameTag(p.name)} ${!local && p.id === me ? '· You' : ''}</strong>
 ${p.bot ? `<select class="ar-level" id="level${p.id}" aria-label="Bot skill" ${host ? '' : 'disabled'}>${levels.map((v, i) => `<option value="${i + 1}" ${p.bot === i + 1 ? 'selected' : ''}>${v}</option>`).join('')}</select>` : `<span class="${p.ready && !local ? 'ready' : ''}">${state(p)}</span>`}</div>
 ${p.bot && host ? `<button class="ar-drop" id="drop${p.id}" aria-label="Remove bot">✕</button>` : ''}${local && !solo && !p.bot ? `<button class="ar-edit" id="edit${p.id}" data-edit="${p.id}" aria-pressed="${p.id === editing}">Edit</button>` : ''}</li>`
  const list: Tab[] = [
    { id: 'fighter', label: 'Champion', art: 'solo' },
    ...(r.abilities ? [{ id: 'ability', label: 'Ability', art: powers[hero.kit] }] : []),
    { id: 'map', label: 'Map', art: 'map' },
    { id: 'rules', label: 'Match rules', art: 'gear' },
    { id: 'guide', label: 'Field guide', art: 'guide' },
  ]
  const rules = () => `<div class="r-page"><div class="ar-presets">${(
    [
      ['Competitive', 'Even ground. Skill decides', 'rounds'],
      ['Party', 'Creatures, hazards and surprises', 'party'],
    ] as const
  )
    .map(([v, tip, art], i) => `<button class="w-choice" id="preset${i}" aria-pressed="${r.party === !!i}" ${host ? '' : 'disabled'}>${emblem(art)}<span><b>${v}</b><small>${tip}</small></span></button>`)
    .join('')}</div>
 ${section(
   'Length',
   `<div class="r-rows">${local ? '' : segments('ar-limit', 'Players', 'party', [2, 3, 4, 5], [2, 3, 4, 5], r.limit, host)}${segments('ar-rounds', 'Rounds', 'rounds', [3, 5, 7, 9], [3, 5, 7, 9], r.rounds, host)}${segments('ar-seconds', 'Time', 'time', ['45 sec', '60 sec', '90 sec', '120 sec'], [45, 60, 90, 120], r.seconds, host)}</div>`,
   host ? '' : 'Host chooses',
 )}
 ${section('Weapon drops', `<div class="r-pools" role="group" aria-label="Weapon drops">${drops.map(([id, v, guns]) => `<button id="ar-pool-${id}" data-for="ar-pool" data-value="${id}" aria-pressed="${r.pool === id}" ${host ? '' : 'disabled'}>${arms(guns)}<span>${v}</span></button>`).join('')}</div>`, `Every ${supply.gap[0] / 60} to ${supply.gap[1] / 60} seconds`)}
 ${section('On the stage', `<div class="r-tiles">${switches.map(([k, v, tip, art]) => tile('ar-' + k, v, tip, art, !!r[k], host)).join('')}</div>`)}</div>`
  const pages: Record<string, () => string> = {
    fighter: () => fighterPage(hero),
    ability: () => kits(hero),
    map: () => `<div class="m-page">${view(r.map)}${maps(r.map, true, host)}</div>`,
    rules,
    guide: () => guide(local && !solo),
  }
  const where = r.map < 0 ? 'Rotate maps' : stages[r.map].name
  ui.modal(
    'arena-lobby',
    frame({
      title: 'Last player standing',
      art: 'arena',
      sub: solo ? 'You against the bots' : local ? 'Two players, one screen' : 'Private room',
      back: back('ar-leave', 'Leave'),
      side: local ? '' : `<button id="ar-copy" title="Copy invite link"><span class="code">${code}</span><b>Copy invite</b></button>`,
      tabs: tabs(list, page),
      page: page + editing,
      body: `<aside class="ar-line"><h3>Fighters <span>${s.players.length} / ${most}</span></h3><ol>${s.players.map(seat).join('')}${host && s.players.length < most ? '<li><button id="ar-bot"><i aria-hidden="true">+</i>Add a bot</button></li>' : ''}</ol></aside><div class="ar-main">${pages[page]()}</div>`,
      foot: `<div class="w-sum"><span>${emblem('map')}${where}</span><span>${emblem('rounds')}<b>${r.rounds}</b> Rounds</span><span>${emblem('time')}${r.seconds} sec</span></div>
 ${local ? '' : `<button id="ar-ready" class="action ${host ? '' : 'gold'}">${mine.ready ? 'Ready ✓ · Undo' : 'Ready up'}</button>`}
 ${host ? `<button id="ar-start" class="action gold" ${local || ready ? '' : 'disabled'}>Start match</button>` : ''}`,
    }),
    'win arena-panel setup-arena',
  )
  el('ar-leave').onclick = leave
  panel.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        page = b.dataset.tab!
        again()
      }),
  )
  panel.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach(
    (b) =>
      (b.onclick = () => {
        editing = Number(b.dataset.edit)
        if (page !== 'ability') page = 'fighter'
        again()
      }),
  )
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
  if (host) {
    const change = (v: Partial<Rules>) => send('rules', { rules: { ...r, ...v } })
    if (el('ar-bot')) el('ar-bot').onclick = () => send('bot', { op: 'add', level: s.players.filter((p) => p.bot).at(-1)?.bot || 2 })
    for (const p of s.players.filter((p) => p.bot)) {
      el('drop' + p.id).onclick = () => send('bot', { op: 'drop', id: p.id })
      el('level' + p.id).onchange = () => send('bot', { op: 'level', id: p.id, level: Number((el('level' + p.id) as HTMLSelectElement).value) })
    }
    panel.querySelectorAll<HTMLButtonElement>('.ar-maps button').forEach((b) => (b.onclick = () => change({ map: Number(b.dataset.map) })))
    el('ar-start').onclick = () => send('start')
    for (const [i, preset] of [presets.competitive, presets.party].entries())
      if (el('preset' + i)) el('preset' + i).onclick = () => send('rules', { rules: { ...preset, limit: r.limit, map: r.map } })
    panel.querySelectorAll<HTMLButtonElement>('button[data-for]').forEach((b) => {
      const k = b.dataset.for!.slice(3),
        v = b.dataset.value!
      b.onclick = () => change({ [k]: k === 'pool' ? v : Number(v) })
    })
    panel.querySelectorAll<HTMLInputElement>('.r-tiles input').forEach((v) => (v.onchange = () => change({ [v.id.slice(3)]: v.checked })))
  }
  const nick = el('nick' + hero.id) as HTMLInputElement | null
  // The ability goes with the champion until somebody picks another one. Then it stays.
  const change = (skin: number, name = nick ? canonicalName(nick.value) : hero.name, kit = hero.kit === signature[hero.skin] ? signature[skin] : hero.kit) => send('hero', { id: hero.id, name, skin, kit })
  panel.querySelectorAll<HTMLButtonElement>('button[data-owner]').forEach((b) => (b.onclick = () => change(hero.skin, hero.name, Number(b.dataset.kit))))
  if (nick) nick.onchange = () => change(hero.skin)
  panel.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach(
    (b) =>
      (b.onclick = () => {
        const skin = Number(b.dataset.skin),
          name = canonicalName(nick!.value)
        // A fighter who never chose a name carries the champion's.
        greet(skin)
        change(skin, people.some((v) => v === name) ? people[champOf(skin)] : name)
      }),
  )
  if (typed !== undefined && focus === nick?.id) nick!.value = typed
  if (focus && panel.contains(el(focus))) el(focus).focus({ preventScroll: true })
}
// The pictures are painted one per frame, so opening a page never stalls. Those already made are there at once.
const shots = new Map<number, HTMLCanvasElement>()
function thumbs(panel: HTMLElement) {
  const wait = [...panel.querySelectorAll<HTMLCanvasElement>('.ar-view canvas,.ar-maps canvas')].map((c) => ({ c, map: Number(c.dataset.view ?? c.parentElement!.dataset.map) }))
  const put = ({ c, map }: (typeof wait)[number], im: HTMLCanvasElement) => c.getContext('2d')!.drawImage(im, 0, 0, 320, 180)
  const left = wait.filter((v) => {
    const im = shots.get(v.map)
    if (im) put(v, im)
    return !im
  })
  let tries = 0
  const next = () => {
    if (!left.length || !left[0].c.isConnected || tries > 400) return
    const im = preview(left[0].map)
    if (im) {
      shots.set(left[0].map, im)
      put(left.shift()!, im)
    } else tries++
    requestAnimationFrame(next)
  }
  if (left.length) requestAnimationFrame(next)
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
    frame({
      title: champ ? 'P' + (champ.slot + 1) + ' · ' + nameTag(champ.name) + ' wins!' : 'Winner left the room',
      art: 'rounds',
      sub: title ? 'Arena champion' : s.reason,
      back: back('ar-leave', 'Leave'),
      body: `<div class="ar-end"><div class="ar-podium ${title ? 'crowned' : ''}">${[1, 0, 2]
   .filter((i) => order[i])
   .map(
     (i) =>
       `<div class="ar-step s${i + 1}" style="--marker:${colors[order[i].slot]}">${look(order[i].skin, 'full')}<strong>${nameTag(order[i].name)}</strong><span>${i + 1}</span></div>`,
   )
   .join('')}</div>
 <div class="ar-awards">${awards(s)
   .map((a) => `<div style="--marker:${colors[a.p.slot]}"><b>${a.title}</b>${bust(a.p.skin)}<span>${nameTag(a.p.name)}</span><small>${a.note}</small></div>`)
   .join('')}</div>
 <div class="ar-table"><table class="ar-stats"><thead><tr><th>Fighter</th><th>Rounds</th>${title ? '<th>Title round</th>' : ''}<th>KOs</th><th>Damage</th><th>Received</th><th>Hits</th><th>Blocked</th><th>By the arena</th><th>Abilities</th><th>Boxes</th></tr></thead><tbody>
 ${order
   .map(
     (p) =>
       `<tr class="${p === champ ? 'first' : ''}"><th style="color:${colors[p.slot]}">P${p.slot + 1} · ${nameTag(p.name)}${p.bot ? ' · ' + levels[p.bot - 1] : ''}${p.online ? '' : ' · Away ' + p.away + 's'}</th><td>${p.wins}</td>${title ? '<td>' + (p.crown ? 'Won' : s.leaders.includes(p.id) ? 'Lost' : '—') + '</td>' : ''}<td>${p.kills}</td><td>${p.damage}</td><td>${p.taken}</td><td>${p.shots ? rateOf(p) + '%' : '—'}</td><td>${p.blocked}</td><td>${p.nature}</td><td>${p.casts}</td><td>${p.boxes}</td></tr>`,
   )
   .join('')}</tbody></table></div></div>`,
      foot: `${s.host === me ? `<button class="action" id="ar-lobby">Return to lobby</button><button id="ar-rematch" class="action gold" ${s.players.length < 2 || s.players.some((p) => !p.online) ? 'disabled' : ''}>Rematch</button>` : '<p>Waiting for the host…</p>'}`,
    }),
    'win arena-panel',
  )
  el('ar-leave').onclick = leave
  if (s.host === me) {
    el('ar-lobby').onclick = () => send('lobby')
    el('ar-rematch').onclick = () => send('rematch')
    // Enter starts the next match straight away.
    el('ar-rematch').focus({ preventScroll: true })
  }
}
// The switches of the practice range. What changes the stage or a fighter starts it again when the window closes.
let bench = 'weapon'
export function range(ui: UI, s: Match, me: number, b: Bench, done: (again: boolean) => void, again = false) {
  const p = s.players.find((p) => p.id === me)!,
    bots = s.players.filter((v) => v.bot),
    level = (bots[0]?.bot ?? 5) - 1
  const pages: Record<string, () => string> = {
    weapon: () =>
      `${section('Weapon', `<div class="p-guns" id="pr-gun" role="group" aria-label="Weapon"><button data-gun="0" aria-pressed="${!b.gun}">${emblem('boxes')}<span>Whatever I find</span></button>${weapons.slice(1, 13).map((w, i) => `<button data-gun="${i + 1}" aria-pressed="${b.gun === i + 1}">${arms([i + 1])}<span>${w.name}</span></button>`).join('')}</div>`)}
 ${section('Right now', `<div class="p-send"><button class="w-choice" id="pr-weapon">${emblem('weapons')}<span><b>Send a weapon</b><small>It falls from the sky</small></span></button><button class="w-choice" id="pr-box">${emblem('boxes')}<span><b>Send a Mystery Box</b><small>A strong weapon, a heal, or a blast</small></span></button></div>`)}`,
    ability: () => kits(p),
    map: () => `<div class="m-page">${view(s.rules.map)}${maps(s.rules.map, false)}</div>`,
    range: () =>
      `${section('Bots', `<div class="r-rows">${segments('pr-count', 'How many', 'bots', [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], bots.length)}${segments('pr-level', 'Bot skill', 'rounds', [...levels], [0, 1, 2, 3, 4], level)}</div>`)}
 ${section('Help', `<div class="r-tiles">${tile('pr-endless', 'Infinite ammo', 'The magazine never empties', 'weapons', b.endless)}${tile('pr-quick', 'No cooldown', 'The ability is ready at once', 'over', b.quick)}${tile('pr-shapes', 'Show hit areas', 'Outlines of what a shot can hit', 'range', b.shapes)}</div>`)}`,
  }
  ui.modal(
    'practice',
    frame({
      title: 'Practice range',
      art: 'range',
      sub: 'No rounds and no cooldowns',
      back: back('ar-leave', 'Leave'),
      tabs: tabs(
        [
          { id: 'weapon', label: 'Weapon', art: 'weapons' },
          { id: 'ability', label: 'Ability', art: powers[p.kit] },
          { id: 'map', label: 'Map', art: 'map' },
          { id: 'range', label: 'Bots and help', art: 'bots' },
        ],
        bench,
      ),
      page: bench,
      body: pages[bench](),
      foot: '<button id="pr-ok" class="action gold">Back to the range</button>',
    }),
    'win arena-panel',
  )
  const panel = el('panel'),
    redo = (more = false) => range(ui, s, me, b, done, again || more),
    each = (q: string, act: (v: HTMLButtonElement) => void) => panel.querySelectorAll<HTMLButtonElement>(q).forEach((v) => (v.onclick = () => {
      act(v)
      if (v.id) el(v.id)?.focus({ preventScroll: true })
    }))
  thumbs(panel)
  each('[data-tab]', (v) => {
    bench = v.dataset.tab!
    redo()
  })
  each('[data-gun]', (v) => {
    b.gun = Number(v.dataset.gun)
    redo()
  })
  each('[data-owner]', (v) => {
    p.kit = Number(v.dataset.kit)
    redo(true)
  })
  each('[data-map]', (v) => {
    s.rules.map = Number(v.dataset.map)
    redo(true)
  })
  each('[data-for]', (v) => {
    const n = Number(v.dataset.value),
      count = v.dataset.for === 'pr-count' ? n : bots.length,
      skill = v.dataset.for === 'pr-level' ? n : level
    s.players = s.players.filter((v) => !v.bot)
    for (let k = 0; k < count; k++) recruit(s, k + 2, skill + 1)
    redo(true)
  })
  for (const k of ['endless', 'quick', 'shapes'] as const) {
    const box = el('pr-' + k) as HTMLInputElement | null
    if (box) box.onchange = () => (b[k] = box.checked)
  }
  const close = () => {
    ui.close()
    done(again)
  }
  const bring = (id: string, gun: () => number) => {
    if (el(id))
      el(id).onclick = () => {
        supplyNow(s, gun())
        close()
      }
  }
  bring('pr-weapon', () => b.gun || 1 + Math.floor(Math.random() * 12))
  bring('pr-box', () => MYSTERY)
  el('pr-ok').onclick = close
  el('ar-leave').onclick = () => {
    ui.close()
    ui.leave?.()
  }
}
