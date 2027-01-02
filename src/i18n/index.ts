import { ui } from './ui.ts'
import { quest } from './quest.ts'
import { levels } from './levels.ts'
import { arena } from './arena.ts'
import { chronicle } from './chronicle.ts'

// Display only. Keep save data, simulation events and wire values canonical.
export const catalog = { ...chronicle, ...levels, ...quest, ...arena, ...ui }
export type Message = keyof typeof catalog
export type Language = 'ar' | 'en'
export let arabic = false
export function setLanguage(lang: Language) {
  arabic = lang === 'ar'
}
export function t(key: Message): string {
  return arabic ? catalog[key] : key
}

const norm = (s: string) => s.replace(/\s+/gu, ' ').trim().toLowerCase()
const entries = new Map(Object.entries(catalog).map(([key, value]) => [norm(key), value]))
const cache = new Map<string, string>()
const numberRules = new Intl.PluralRules('ar')
export function coins(n: number) {
  if (!arabic) return n + ' coins'
  switch (numberRules.select(n)) {
    case 'zero':
      return 'لا نقود'
    case 'one':
      return 'قطعة واحدة'
    case 'two':
      return 'قطعتان'
    case 'few':
      return n + ' قطع'
    default:
      return n + ' قطعة'
  }
}
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ar', { granularity: 'grapheme' }) : null
export function graphemes(s: string) {
  return segmenter ? Array.from(segmenter.segment(s), (v) => v.segment) : s.match(/\P{M}\p{M}*|\p{M}+/gu) || []
}
// The Story HUD draws this every frame. Only segment long names and
// reuse the result while the same party stays on screen.
const shortened = new Map<string, string>()
export function shortName(s: string, n: number) {
  if (s.length <= n) return s
  const key = n + '/' + s
  const hit = shortened.get(key)
  if (hit !== undefined) return hit
  const value = graphemes(s).slice(0, n).join('')
  if (shortened.size >= 48) shortened.clear()
  shortened.set(key, value)
  return value
}

// A name can legitimately be "Gold" or "Fire". Never run player text through the UI catalog.
const names = ['Cinder', 'Vulcan', 'Sol', 'Ripple', 'Marina', 'Glacier', 'Pyra', 'Koi'] as const
export function displayName(s: string) {
  if (!arabic) return s
  if (/^Climber [1-5]$/.test(s)) return translate(s)
  return names.some((v) => v === s) ? entries.get(norm(s))! : s
}
export const canonicalName = (s: string) => (arabic ? (names.find((v) => catalog[v] === s) ?? s) : s)
export function nameTag(s: string) {
  const escape = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return '<bdi data-player="' + escape(s) + '" dir="auto" translate="no">' + escape(displayName(s)) + '</bdi>'
}
export const literal = (s: string) => '\u2068' + s + '\u2069'

// Composite labels in the existing UI join complete phrases with punctuation,
// counters and binding names. Match the longest catalog phrase at a word boundary.
// Build the matcher once on first Arabic use. No string rewriting in shared models.
let phrases: RegExp
function composite(s: string) {
  if (!phrases) {
    const keys = Array.from(entries.keys())
      .filter((k) => k.length > 1)
      .sort((a, b) => b.length - a.length)
    phrases = new RegExp(
      '(?<![a-z])(?:' + keys.map((k) => k.replace(/[.*+?^$\\{}()|[\]]/g, '\\$&')).join('|') + ')(?![a-z])',
      'gi',
    )
  }
  return s.replace(phrases, (key) => entries.get(key.toLowerCase()) ?? key)
}
function render(s: string): string {
  const value = s.replace(/\s+/gu, ' ').trim()
  const direct = entries.get(value.toLowerCase())
  if (direct) return direct
  if (/^Climber [1-5]$/.test(value)) return 'متسلّق ' + value.at(-1)
  const stage = value.match(/^Camp · stage (\d+) cleared$/)
  if (stage) return 'المخيّم · أتممت المرحلة ' + stage[1]
  const award = value.match(/^(\d+) (foes|shots|KOs?)$/)
  if (award)
    return (
      ({ foes: 'الأعداء المهزومون', shots: 'الطلقات', KO: 'الإقصاءات', KOs: 'الإقصاءات' } as Record<string, string>)[
        award[2]
      ] +
      ' ' +
      award[1]
    )
  const heart = value.match(/^(\d+) of (\d+) hearts$/)
  if (heart) return 'القلوب المتبقّية ' + heart[1] + ' من ' + heart[2]
  const room = value.match(/^(Share room code|Room) ([A-Z0-9]{6,12})(.*)$/)
  if (room) return translate(room[1]) + ' ' + literal(room[2]) + translate(room[3])
  if (/^https?:\/\//i.test(value)) return s
  if (value.startsWith('“') && value.endsWith('”')) return '«' + translate(value.slice(1, -1)) + '»'
  const equipment = value.match(/^(Random|Fixed) weapons and pickup times · (\d+) HP · (\d+)s weapons$/)
  if (equipment)
    return (
      (equipment[1] === 'Random' ? 'أسلحة ومواعيد عشوائية' : 'أسلحة ومواعيد ثابتة') +
      ' · ' +
      equipment[2] +
      ' نقطة صحة · مدّة السلاح ' +
      equipment[3] +
      ' ث'
    )
  const traitor = value.match(/^(.+), the traitor$/)
  if (traitor)
    return displayName(traitor[1]) + (['Cinder', 'Marina', 'Glacier'].includes(traitor[1]) ? ' الخائنة' : ' الخائن')
  const needed = value.match(/^You need (\d+) more coins\.$/)
  if (needed) return 'ينقصك ' + coins(+needed[1]) + '.'
  const camp = value.match(/^(.*?) fell here\. At camp they stand again with three hearts\.$/)
  if (camp)
    return (
      'يستعيد كلّ من سقط ثلاثة قلوب في المخيّم. يعود الآن ' + camp[1].split(' and ').map(displayName).join(' و') + '.'
    )
  const chosen = value.match(/^(.+?) is now your (Fire|Water) courier\.$/)
  if (chosen) return 'اخترت ' + displayName(chosen[1]) + ' لفريق ' + translate(chosen[2]) + '.'
  const buy = value.match(/^Buy (.+) for (\d+) coins$/)
  if (buy) return 'شراء ' + translate(buy[1]) + ' مقابل ' + coins(+buy[2])
  const road = value.match(/^The road up Mount Hollowhorn\. (\d+) of (\d+) stations cleared\.$/)
  if (road) return 'طريق جبل القرن الأجوف. اجتزت ' + road[1] + ' من ' + road[2] + ' محطّات.'
  const won = value.match(/^(.+) wins!?$/)
  if (won) return 'الفوز من نصيب ' + translate(won[1])
  const line = composite(value)
  return line
    .replace(/(\d)\s*s\b/g, '$1 ث')
    .replace(/(\d)\s*m\b/g, '$1 م')
    .replace(/, /g, '، ')
    .replace(/([0-9]+) ثوانٍ/g, (_, n) => n + (+n > 10 ? ' ثانية' : ' ثوانٍ'))
    .replace(/(\d+) \/ (\d+)/g, '$1 من $2')
    .replace(/(\d+) to (\d+)/g, '$1 إلى $2')
    .replace(/(\d+) s$/, '$1 ث')
}
export function translate(s: string): string {
  if (!arabic || !/[a-z]/i.test(s) || s.includes(' = ')) return s
  if (s.includes('\u2068'))
    return s
      .split(/(\u2068[^\u2069]*\u2069)/)
      .map((v, i) => (i % 2 ? v : translate(v)))
      .join('')
  const hit = cache.get(s)
  if (hit !== undefined) return hit
  const result = s.replace(/\S(?:[\s\S]*\S)?/, render)
  if (cache.size >= 1200) cache.clear()
  cache.set(s, result)
  return result
}
