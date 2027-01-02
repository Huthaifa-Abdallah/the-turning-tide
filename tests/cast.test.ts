import { test } from 'node:test'
import assert from 'node:assert/strict'
import { champOf, CHAMPIONS, codeOf, LOOKS, OUTFITS, outfitOf, people, placeOf, roster, sideOf, wardrobes } from '../src/cast.ts'
import { heroName, profile } from '../src/maps.ts'
import { signature } from '../src/arena/balance.ts'
import { suitOf } from '../src/arena/suits.ts'

test('one number names a champion and an outfit, and the way back gives the same number', () => {
  for (let code = 0; code < LOOKS; code++) {
    assert.equal(codeOf(sideOf(code), placeOf(code) + 4 * outfitOf(code)), code)
    assert.equal(heroName(sideOf(code), placeOf(code)), people[champOf(code)])
  }
  assert.deepEqual([...roster].sort(), people.map((_, i) => i))
  assert.ok(wardrobes.length === CHAMPIONS && wardrobes.every((w) => w.length === OUTFITS))
  assert.equal(new Set(wardrobes.flat()).size, LOOKS, 'no two outfits share a name')
})
test('couriers saved before outfits existed stay who they were', () => {
  const before = [
    ['Cinder', 'Vulcan', 'Sol'],
    ['Ripple', 'Marina', 'Glacier'],
  ]
  for (const side of [0, 1])
    for (const skin of [0, 1, 2]) {
      assert.equal(profile(side, { name: '', skin }).name, before[side][skin])
      assert.equal(people[codeOf(side, skin)], before[side][skin])
      assert.equal(outfitOf(codeOf(side, skin)), 0)
    }
})
test('a skin that does not exist becomes the first one', () => {
  for (const skin of [-1, 16, 1.5, NaN, Infinity, '3', null, {}]) assert.equal(profile(0, { name: 'A', skin: skin as number }).skin, 0)
  assert.equal(profile(1, { name: 'A', skin: 15 }).skin, 15)
})
test('every champion in every outfit has a signature ability and colours', () => {
  for (let code = 0; code < LOOKS; code++) {
    assert.ok(Number.isInteger(signature[code]))
    assert.ok(suitOf(code))
  }
})
