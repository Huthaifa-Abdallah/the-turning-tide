import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalog,
  translate,
  t,
  coins,
  setLanguage,
  displayName,
  canonicalName,
  graphemes,
  shortName,
  literal,
  nameTag,
} from '../src/i18n/index.ts'
import { champions, cheers, chapters, courts } from '../src/lore.ts'
import * as story from '../src/quest/story.ts'
import { maps, profile, zones, tools, puzzleTitle, pigments } from '../src/maps.ts'
import { weapons } from '../src/arena/weapons.ts'
import { pieceNames } from '../src/tracks.ts'
import { abilities } from '../src/arena/power.ts'
import { gifts } from '../src/arena/balance.ts'
import { titles } from '../src/arena/moments.ts'
import { levels } from '../src/arena/bot.ts'
import { looks } from '../src/arena/palette.ts'
import { readFileSync } from 'node:fs'
import { stages } from '../src/arena/maps.ts'
import { people, wardrobes } from '../src/cast.ts'

const check = (strings: string[]) => {
  setLanguage('ar')
  const missing = strings.filter(
    (s) =>
      s &&
      /[a-z]/i.test(s) &&
      !s.includes(' = ') &&
      (!Object.hasOwn(catalog, s.trim()) || /[a-z]/i.test(translate(s))),
  )
  assert.deepEqual([...new Set(missing)], [])
}
test('every story conversation, stage, item, hint and enemy has a complete Arabic entry', () => {
  const lines: string[] = []
  const dialogue = (x: unknown) => {
    if (Array.isArray(x) && typeof x[0] === 'string') lines.push(x[1])
    else if (x && typeof x === 'object') Object.values(x).forEach(dialogue)
  }
  dialogue(story.talk)
  dialogue(story.bellLines)
  check([
    ...lines,
    ...story.heroName,
    ...story.lastWords,
    ...story.farewell,
    ...story.pimHello,
    ...story.hints,
    ...story.foeName,
    ...story.foeTips,
    ...Object.values(story.causes).flat(),
    ...story.stages.flatMap((s) => [s.name, s.trial, s.theme, s.about]),
    ...story.stations.map((v) => v[0]),
    ...Object.values(story.speaker).map((v) => v[0]),
    ...story.kits.flatMap((k) => [k.weapon, k.hint]),
    ...story.skills.flatMap((k) => [k.name, k.text]),
    ...story.goods.flatMap((k) => [k.name, k.text]),
    ...story.spellName,
  ])
})
test('every champion and outfit has an Arabic name', () => check([...people, ...wardrobes.flat()]))
test('every Chronicle panel, biography, bond and victory line is covered', () => {
  check([
    ...courts,
    ...champions
      .flat()
      .flatMap((c) => [
        c.name,
        c.title,
        c.role,
        c.line,
        c.motto,
        c.nature,
        c.home,
        c.attire,
        c.aura,
        c.keepsake,
        ...c.traits,
        ...c.bonds.flat(),
      ]),
    ...Object.values(cheers).flat(),
    ...chapters.flatMap((c) => [
      c.title,
      c.kicker,
      ...c.panels.flatMap((p) => [p.text, p.text2 || '', ...(p.say || []).map((s) => s.text)]),
    ]),
  ])
})
test('map titles, puzzle labels, arena weapons, abilities and drops are covered', () => {
  check([
    ...maps.map((m) => m.name),
    ...zones,
    ...tools,
    ...Object.values(puzzleTitle),
    ...pigments,
    ...stages.flatMap((m) => [m.name, m.about]),
    ...titles,
    ...levels,
    ...looks,
    'Falling crate',
    'Solar beam',
    ...Object.values(pieceNames),
    ...['Mystery Box', 'Lava', 'Geyser', 'Execution laser', 'Floor laser', 'Singularity', 'Embers', 'Blades', 'Tide', 'Fall'],
    // Announcements and the one-line weapon tips, read from their source as well.
    ...[...readFileSync('src/arena/calls.ts', 'utf8').matchAll(/say\(h, '([^']+)'/g)].map((m) => m[1]),
    ...[...readFileSync('src/arena/lobby.ts', 'utf8').matchAll(/^  \[\d+, '([^']+)'\],$/gm)].map((m) => m[1]),
    ...['FINAL SHOWDOWN', 'THE DECIDING ROUND', 'ONE LAST BATTLE', 'CHAMPIONSHIP DUEL', 'DOUBLE ELIMINATION', 'TRIPLE ELIMINATION', 'QUADRUPLE ELIMINATION', 'LAST TWO', 'FIGHT'],
    // Every label of the Arena view page, read from its source.
    ...[...readFileSync('src/arena/options.ts', 'utf8').matchAll(/(?:slider|check)\('\w+', '([^']+)'/g)].map((m) => m[1]),
    ...weapons.map((w) => w.name),
    ...abilities.flatMap((a) => [a.name, a.tip]),
    ...gifts.map((g) => g.name),
  ])
})
test('English round trip, Arabic counters and interpolation', () => {
  setLanguage('en')
  assert.equal(t('The Turning Tide'), 'The Turning Tide')
  for (const s of Object.keys(catalog)) assert.equal(translate(s), s)
  setLanguage('ar')
  assert.equal(t('The Turning Tide'), 'ميثاق الرماد')
  assert.deepEqual([0, 1, 2, 3, 11, 100].map(coins), [
    'لا نقود',
    'قطعة واحدة',
    'قطعتان',
    '3 قطع',
    '11 قطعة',
    '100 قطعة',
  ])
  assert.equal(translate('Stage 2 of 8  ·  The Quiet Road'), 'المرحلة 2 من 8 · الطريق الهادئ')
  assert.match(translate('Press S to trade with Pim'), /اضغط S/)
  assert.equal(translate('You need 2 more coins.'), 'ينقصك قطعتان.')
  assert.equal(translate('https://example.org/#arena-ARENA123'), 'https://example.org/#arena-ARENA123')
  assert.ok(translate('Room A1FACE19').includes('A1FACE19'))
  for (const equation of Object.values(puzzleTitle).filter((x) => x.includes(' = ')))
    assert.equal(translate(equation), equation)
})
test('Arabic names, mixed codenames and combining marks survive rendering and profile validation', () => {
  setLanguage('ar')
  for (const hero of champions.flat()) assert.equal(canonicalName(displayName(hero.name)), hero.name)
  assert.equal(graphemes('صوّان').length, 4)
  assert.equal(shortName('لُجين', 1), 'لُ')
  for (const name of ['مُعاذ', 'Gold', 'سيف 7', 'FireDragon', 'أمجد_W']) {
    assert.equal(profile(0, { name }).name, name)
    assert.equal(translate(literal(name)), literal(name))
    assert.ok(nameTag(name).includes('>' + name + '<'))
  }
  assert.ok(!nameTag('<img src=x>').includes('<img'))
  assert.equal(profile(1, { name: 'فارس\u202e<' }).name, 'فارس')
})
