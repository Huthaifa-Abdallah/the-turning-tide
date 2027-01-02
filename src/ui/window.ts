import { emblem, type Emblem } from '../arena/emblems.ts'
import { look } from './looks.ts'

// Every window with choices in it is built from these parts, so they all read the same way: what this is at the top,
// the choices in named sections in the middle, and the way on at the bottom. window.css draws them.
const arrow =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>'
export const back = (id: string, label = 'Back') => `<button class="w-back" id="${id}" aria-label="${label}">${arrow}<span>${label}</span></button>`
export type Tab = { id: string; label: string; art: Emblem }
export const tabs = (list: Tab[], at: string) =>
  `<nav class="w-tabs">${list.map((v) => `<button id="tab-${v.id}" data-tab="${v.id}" aria-pressed="${v.id === at}">${emblem(v.art)}<span>${v.label}</span></button>`).join('')}</nav>`
type Frame = {
  title: string
  art: Emblem
  sub?: string // One line under the title.
  back?: string // The finished button, from back().
  side?: string // The far end of the top bar.
  tabs?: string
  page?: string // Names the page, so a repaint of the same page keeps its scroll position.
  body: string
  foot?: string
}
export const frame = (v: Frame) =>
  `<div class="w-top">${v.back ?? ''}<div class="w-title">${emblem(v.art)}<div><h2>${v.title}</h2>${v.sub ? `<p>${v.sub}</p>` : ''}</div></div>${v.side ? `<div class="w-side">${v.side}</div>` : ''}</div>${v.tabs ?? ''}<div class="w-body" data-page="${v.page ?? v.title.replace(/<[^>]*>|"/g, '')}">${v.body}</div>${v.foot ? `<div class="w-foot">${v.foot}</div>` : ''}`
export const section = (title: string, body: string, note = '', cls = '') =>
  `<section class="w-sec ${cls}"><h3>${title}${note ? `<span>${note}</span>` : ''}</h3>${body}</section>`
// One choice out of a few short ones, all in view.
export const segments = (id: string, title: string, art: Emblem, items: (string | number)[], values: (string | number)[], value: unknown, on = true) =>
  `<div class="w-seg">${emblem(art)}<b id="${id}">${title}</b><div role="group" aria-labelledby="${id}">${items.map((v, i) => `<button id="${id}-${values[i]}" data-for="${id}" data-value="${values[i]}" aria-pressed="${values[i] === value}" ${on ? '' : 'disabled'}>${v}</button>`).join('')}</div></div>`
// On or off, with what it does written under it.
export const tile = (id: string, title: string, tip: string, art: Emblem, checked: boolean, on = true) =>
  `<label class="w-tile">${emblem(art)}<span><b>${title}</b>${tip ? `<small>${tip}</small>` : ''}</span><input type="checkbox" id="${id}" ${checked ? 'checked' : ''} ${on ? '' : 'disabled'}><i aria-hidden="true"></i></label>`
// A large button that says what it leads to.
export const choice = (id: string, title: string, tip: string, art: Emblem, cls = '') =>
  `<button class="w-choice ${cls}" id="${id}">${emblem(art)}<span><b>${title}</b><small>${tip}</small></span></button>`
// A question or a short message. It does not fill the screen.
export const notice = (art: Emblem, title: string, body: string, buttons = '') =>
  `<div class="w-note">${emblem(art)}<div><h2>${title}</h2>${body}</div></div>${buttons ? `<div class="w-acts">${buttons}</div>` : ''}`
// The same page for every room code: two champions wait at the door, the code goes in the middle.
export const joining = (v: { title: string; art: Emblem; back: string; form: string; field: string; go: string; note: string; who: [number, number] }) =>
  frame({
    title: v.title,
    art: v.art,
    sub: 'Online',
    back: back(v.back),
    body: `<form id="${v.form}" class="w-join">${look(v.who[0], 'full')}<div><p>${v.note}</p>${v.field}${v.go}</div>${look(v.who[1], 'full')}</form>`,
  })
