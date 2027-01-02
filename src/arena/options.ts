import { aim, aimColors, aims, keep, looks, standard, switches, view, type Aim } from './palette.ts'
import { qualities, resetAuto } from './quality.ts'
import { crosshair } from './crosshair.ts'
import { el } from './lobby.ts'
import { back as leaving, frame, section, tile } from '../ui/window.ts'
import type { Emblem } from './emblems.ts'

// The Arena page of the settings. Every change shows at once in the strip at the top and is saved on this device.
type Modal = (type: string, html: string, cls?: string) => void
const swatches = ['Cream', 'Cyan', 'Green', 'Yellow', 'Pink', 'Red']
export function arenaOptions(modal: Modal, back: () => void, tabs: string, link: () => void) {
  const slider = (id: string, title: string, min: number, max: number, value: number, unit = '') =>
    `<label class="slider"><b>${title}</b><input id="ao-${id}" type="range" min="${min}" max="${max}" value="${value}"><output id="ao-${id}V">${Math.round(value)}${unit}</output></label>`
  const check = (id: string, title: string, tip: string, art: Emblem, on: boolean) => tile('ao-' + id, title, tip, art, on)
  modal(
    'arena-look',
    frame({
      title: 'Arena view',
      art: 'view',
      sub: 'Settings',
      back: leaving('ao-back'),
      tabs,
      body: `<div class="ao-page">${section(
        'Crosshair',
        `<canvas id="ao-try" width="640" height="112" aria-hidden="true"></canvas>
 <div class="ao-looks">${looks.map((v, i) => `<button id="ao-look${i}" aria-pressed="${aim.look === i}">${v}</button>`).join('')}</div>
 <div class="ao-colors" role="group" aria-label="Crosshair colour">${aimColors.map((v, i) => `<button id="ao-color${i}" title="${swatches[i]}" aria-label="${swatches[i]}" aria-pressed="${aim.color === i}" style="--swatch:${v}"></button>`).join('')}</div>
 <div class="ao-grid">${slider('size', 'Size', 3, 40, aim.size)}${slider('gap', 'Gap', 0, 24, aim.gap)}${slider('line', 'Outline thickness', 1, 6, aim.line)}${slider('alpha', 'Opacity', 30, 100, aim.alpha, '%')}</div>
 <div class="r-tiles">${check('dot', 'Centre dot', 'One point in the middle', 'range', aim.dot)}${check('hits', 'Hit marker', 'A cross when a shot lands', 'weapons', aim.hits)}${check('adapt', 'Adaptive contrast', 'Dark on snow, light at night', 'view', aim.adapt)}</div>`,
      )}${section(
        'Effects quality',
        `<div class="ao-looks">${qualities.map((v, i) => `<button id="ao-quality${i}" aria-pressed="${view.quality === i}">${v}</button>`).join('')}</div>
 <div class="ao-grid">${slider('particles', 'Particle density', 0, 100, view.particles, '%')}${slider('outline', 'Fighter outlines', 0, 200, view.outline, '%')}</div>`,
      )}${section(
        'Visibility',
        `<div class="r-tiles">${check('bars', 'Health above fighters', 'A small bar over every head', 'healing', view.bars)}${check('values', 'Health as a number', 'Exact points beside the bar', 'rounds', view.values)}${check('vision', 'Colour-blind safe colours', 'Player colours that stay apart', 'view', view.vision)}${check('flashes', 'Flashes and light', 'Turn off if they bother you', 'over', view.flashes)}</div>`,
      )}${section(
        'Combat feedback',
        `<div class="r-tiles">${check('vignette', 'Warm edge when hit', 'The screen edge glows', 'hazards', view.vignette)}${check('numbers', 'Damage numbers', 'How much every blow took', 'slam', view.numbers)}${check('tinted', 'Impacts in fighter colours', 'See whose shot it was', 'duel', view.tinted)}${check('deaths', 'Elimination effects', 'A burst when somebody falls', 'moments', view.deaths)}${check('ready', 'Ability ready sound', 'A note when it returns', 'sound', view.ready)}</div>`,
      )}</div>`,
      foot: '<button id="ao-reset" class="action">Reset</button><button id="ao-done" class="action gold">Done</button>',
    }),
    'win arena-look',
  )
  link()
  el('ao-back').onclick = back
  const strip = el('ao-try') as HTMLCanvasElement
  let mark = -1
  // The four grounds a crosshair has to survive: night, sand, snow and fire.
  function show() {
    const c = strip.getContext('2d')
    if (!c) return
    ;['#111a35', '#6b5f3a', '#e8f0f7', '#c9581f'].forEach((col, i) => {
      c.fillStyle = col
      c.fillRect(i * 160, 0, 160, 112)
      crosshair(c, i * 160 + 80, 56, 1, aim, undefined, i === mark ? { at: 0, kill: false } : null, 60, i === 2)
    })
  }
  const pressed = () => {
    looks.forEach((_, i) => el('ao-look' + i).setAttribute('aria-pressed', String(aim.look === i)))
    aimColors.forEach((_, i) => el('ao-color' + i).setAttribute('aria-pressed', String(aim.color === i)))
    qualities.forEach((_, i) => el('ao-quality' + i).setAttribute('aria-pressed', String(view.quality === i)))
  }
  const change = () => {
    keep()
    pressed()
    show()
  }
  const number = (id: string, set: (v: number) => void, unit = '') => {
    const input = el('ao-' + id) as HTMLInputElement
    input.oninput = () => {
      set(Number(input.value))
      el('ao-' + id + 'V').textContent = input.value + unit
      change()
    }
  }
  for (const k of ['size', 'gap', 'line', 'alpha'] as const) number(k, (v) => (aim[k] = v), k === 'alpha' ? '%' : '')
  for (const k of ['particles', 'outline'] as const) number(k, (v) => (view[k] = v), '%')
  for (const k of ['dot', 'hits', 'adapt'] as const)
    el('ao-' + k).onchange = () => {
      aim[k] = (el('ao-' + k) as HTMLInputElement).checked
      mark = k === 'hits' && aim.hits ? 0 : -1
      change()
    }
  qualities.forEach(
    (_, i) =>
      (el('ao-quality' + i).onclick = () => {
        view.quality = i
        resetAuto()
        change()
      }),
  )
  for (const k of switches)
    el('ao-' + k).onchange = () => {
      view[k] = (el('ao-' + k) as HTMLInputElement).checked
      change()
    }
  looks.forEach(
    (_, i) =>
      (el('ao-look' + i).onclick = () => {
        Object.assign(aim, aims[i], { look: i } satisfies Partial<Aim>)
        keep()
        arenaOptions(modal, back, tabs, link)
        el('ao-look' + i).focus()
      }),
  )
  aimColors.forEach(
    (_, i) =>
      (el('ao-color' + i).onclick = () => {
        aim.color = i
        change()
      }),
  )
  el('ao-reset').onclick = () => {
    Object.assign(aim, aims[0], { look: 0 })
    Object.assign(view, standard)
    resetAuto()
    keep()
    arenaOptions(modal, back, tabs, link)
  }
  el('ao-done').onclick = back
  show()
}
