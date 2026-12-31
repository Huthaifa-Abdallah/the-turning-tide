import { arabic, setLanguage, translate, displayName, t, type Language } from './index.ts'

// The menus are built with HTML templates. Keep their source text on the actual
// nodes so a language change preserves focus, event handlers and an active room.
// Never translate a form value, physical key, room code or player input.
const labels = ['aria-label', 'title', 'placeholder', 'alt']
const skip = 'script,style,kbd,[translate=no],.code,#wordmark svg'
const source = new WeakMap<Node, { input: string; output: string }>()
function localize(node: Text | Attr) {
  const raw = node.nodeValue || ''
  const previous = source.get(node)
  const input = previous?.output === raw ? previous.input : raw
  const output = translate(input)
  if (raw !== output) node.nodeValue = output
  if (input !== output) source.set(node, { input, output })
  else source.delete(node)
}
function visit(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    localize(root as Text)
    return
  }
  if (!(root instanceof Element) || root.matches(skip)) return
  for (const attr of labels) {
    const a = root.getAttributeNode(attr)
    if (a) localize(a)
  }
  for (const child of root.childNodes) visit(child)
}
const observer = new MutationObserver((records) => {
  for (const record of records) {
    if (
      record.target.parentElement?.closest(skip) ||
      (record.target instanceof Element && record.target.matches(skip))
    )
      continue
    if (record.type === 'childList') {
      for (const node of record.addedNodes) if (node.isConnected) visit(node)
    } else if (record.type === 'attributes') {
      const attr = (record.target as Element).getAttributeNode(record.attributeName!)
      if (attr) localize(attr)
    } else localize(record.target as Text)
  }
})
export function putText(node: HTMLElement, input: string) {
  const previous = node.firstChild && source.get(node.firstChild)
  if (previous?.input === input || node.textContent === input) return
  node.textContent = input
}
const byId = (id: string) => document.getElementById(id)!
function apply(lang: Language) {
  observer.disconnect()
  setLanguage(lang)
  document.documentElement.lang = lang
  document.documentElement.dir = arabic ? 'rtl' : 'ltr'
  document.title = arabic
    ? t('The Turning Tide') + ' • مغامرة النار والماء'
    : 'The Turning Tide • Two-player adventure'
  const manifest = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
  if (manifest) manifest.href = arabic ? '/ar.webmanifest' : '/manifest.webmanifest'
  const description = document.querySelector<HTMLMetaElement>('meta[name=description]')
  if (description)
    description.content = arabic
      ? 'مغامرة النار والماء. حلّ الألغاز، وسابق أصدقاءك، ونافسهم في الحلبة، وأنقذ الأميرة لُجين.'
      : 'An elemental platformer with puzzles, races, arenas and a story campaign.'
  const toggle = byId('language')
  toggle.lang = arabic ? 'en' : 'ar'
  toggle.textContent = arabic ? 'English' : 'العربية'
  toggle.title = arabic ? 'Switch to English' : 'التبديل إلى العربية'
  const select = byId('languageSelect') as HTMLSelectElement | null
  if (select) select.value = lang
  for (const node of document.querySelectorAll<HTMLElement>('bdi[data-player]'))
    node.textContent = displayName(node.dataset.player!)
  visit(document.body)
  if (arabic) {
    for (const font of ['600 16px "Tide Arabic"', '700 56px "Tide Ruqaa"', '500 22px "Tide Naskh"'])
      void document.fonts.load(font).catch(() => {})
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributeFilter: labels })
  }
}
function switchTo(lang: Language) {
  apply(lang)
  try {
    localStorage.setItem('tide-language', lang)
  } catch {
    /* Memory-only when storage is denied. */
  }
}
export function initLanguage() {
  let saved: string | null = null
  try {
    saved = localStorage.getItem('tide-language')
  } catch {}
  byId('wordmark').insertAdjacentHTML(
    'beforeend',
    '<span class="arabic-title" aria-hidden="true"><span>ميثاق</span> <span>الرماد</span></span>',
  )
  byId('language').onclick = () => switchTo(arabic ? 'en' : 'ar')
  apply(saved === 'ar' ? 'ar' : 'en')
}
export const languageSetting =
  '<label class="language-setting">Language<select id="languageSelect" translate="no"><option value="en" lang="en">English</option><option value="ar" lang="ar">العربية</option></select></label>'
export function wireLanguage() {
  const select = byId('languageSelect') as HTMLSelectElement
  select.value = arabic ? 'ar' : 'en'
  select.onchange = () => switchTo(select.value === 'ar' ? 'ar' : 'en')
}
