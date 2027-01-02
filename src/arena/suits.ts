import { LOOKS } from '../cast.ts'

// The colours of every outfit. base is the main cloth and acc the second one: a scarf, a hat, a plume.
// mark is the paint on the face and motif the cloud swirl that runs through all of their clothes.
export type Suit = {
  base: string; shade: string; light: string
  acc: string; accS: string; accL: string
  trim: string; trimS: string
  mark: string; iris: string; boot: string; motif: string
  skin: string; skinS: string; sleeve: string; hand: string
}
const GOLD = '#ffcf5a',
  BRASS = '#c07f2c'
const suit = (base: string, shade: string, light: string, acc: string, accS: string, accL: string, mark: string, iris: string, boot: string, motif: string, more: Partial<Suit> = {}): Suit => ({
  base, shade, light, acc, accS, accL, mark, iris, boot, motif,
  trim: GOLD, trimS: BRASS, skin: '#fff3dd', skinS: '#ecc9a4', sleeve: base, hand: boot, ...more,
})
const silver = { trim: '#e9f1ff', trimS: '#8fa3c9' }
const first: Suit[] = [
  suit('#f9802b', '#c04a1b', '#ffbe6e', '#d92f43', '#8d1832', '#ff7a80', '#d5303c', '#c96a1c', '#4a2233', '#ffedc9'),
  suit('#b4243e', '#701329', '#ec5b6c', '#2e1a33', '#1c1024', '#ff6a3c', '#d5303c', '#ffc52e', '#2c1830', '#ffcf5a', { hand: '#d9a24a', skin: '#f9ead9' }),
  suit('#ffb92e', '#cf7a1a', '#ffe48d', '#6a39b4', '#432179', '#9d6fe4', '#f08f24', '#b56c14', '#5b2f1c', '#fff1b8', { hand: '#4b2a5e' }),
  suit('#22b3bd', '#0d7288', '#8deee6', '#eafcf3', '#a6ddd6', '#ffffff', '#2c8fd6', '#12a5b4', '#0e4058', '#e9fff4', { hand: '#fff3dd' }),
  suit('#3458cf', '#1f3187', '#86a4ff', '#1d2a68', '#121a46', '#4a68d0', '#3f86e8', '#3d8cff', '#432a20', '#cfe0ff', { hand: '#f3f6ff' }),
  suit('#a9dcf3', '#5f9fd0', '#eefbff', '#9fe6d2', '#58b3b0', '#e3fff4', '#3d74d8', '#4b98f0', '#4f7fb5', '#ffffff', { hand: '#fff3dd' }),
  suit('#e2376b', '#971b4d', '#ff86a0', '#ff9a2e', '#d4561d', '#ffe07a', '#e2376b', '#e0562a', '#521733', '#ffd9a0'),
  suit('#f4f1e6', '#b9c0cf', '#ffffff', '#e2b665', '#a8763a', '#f6dc9c', '#f0662f', '#2b8f9e', '#1f4a5e', '#f0662f', { hand: '#fff3dd', sleeve: '#2f8ea3' }),
]
const second: Suit[] = [
  suit('#e8f0fb', '#93a8cc', '#ffffff', '#2f78d6', '#1c4690', '#7fb8ff', '#3b82e0', '#2f8ee0', '#33426b', '#8fc2ff', silver),
  suit('#1f9464', '#0e5440', '#6fdca0', '#20302d', '#131f1e', '#b8f070', '#178a5a', '#c9f04a', '#1a2c2a', '#ffe08a', { hand: '#d9a24a', skin: '#f9ead9' }),
  suit('#6f86c9', '#3f4f93', '#b9c8f6', '#1b2453', '#10163a', '#4b5cae', '#7c8fe0', '#6a7fe0', '#27305c', '#eef3ff', { ...silver, hand: '#1b2453' }),
  suit('#f087ac', '#b54a7c', '#ffc9da', '#e9ffe0', '#9fd39a', '#ffffff', '#e0598c', '#48a86a', '#5f2f50', '#fff3f7', { hand: '#fff3dd' }),
  suit('#e0503f', '#96282f', '#ff9c83', '#6e1a2c', '#460f1f', '#b8394a', '#e0503f', '#e0702e', '#3d2022', '#ffe0c2', { hand: '#fff6ee' }),
  suit('#f6b3cf', '#bf6c9f', '#ffe6f0', '#ffd6e6', '#d993bb', '#fff3f8', '#d0518f', '#d0518f', '#8a4a7a', '#ffffff', { hand: '#fff3dd' }),
  suit('#1593a5', '#0b5470', '#6fe6d8', '#3a5fd8', '#22368c', '#9ff07a', '#1593a5', '#1aa37a', '#15304f', '#d8ffd2'),
  suit('#ffc53d', '#c27e1c', '#ffec9e', '#8c2f2a', '#571a1c', '#cf5a48', '#d98a1a', '#b8701a', '#5a2c1c', '#fff4cf', { hand: '#fff3dd', sleeve: '#a63c33' }),
]
const third: Suit[] = [
  suit('#353052', '#1d1933', '#6d64a0', '#e0a028', '#96601a', '#ffd873', '#e0a028', '#ffb52e', '#15122a', '#ffcf5a'),
  suit('#efe6d2', '#b09f88', '#ffffff', '#a11f2f', '#64101f', '#ff5148', '#b5202f', '#ff4a36', '#3a1620', '#b5202f', { hand: '#a11f2f', skin: '#fbf3e4' }),
  suit('#8fae3a', '#56701f', '#d3e57e', '#c8571f', '#843212', '#f59245', '#d9742a', '#6d8a24', '#4d2f1b', '#fff0c0', { hand: '#843212' }),
  suit('#3b2d68', '#211741', '#8a72d8', '#c9a8ff', '#7d5cc4', '#ecdfff', '#6a48c0', '#a06aff', '#150f2c', '#b795ff', { ...silver, hand: '#e9e0ff' }),
  suit('#9fd9c8', '#549a91', '#e2fff4', '#dff5ec', '#8fbdb3', '#ffffff', '#3fa08f', '#3fc8a4', '#3b5f62', '#ffffff', { ...silver, hand: '#f6fffb', skin: '#eefaf2', skinS: '#b5d6cb' }),
  suit('#8b7cf0', '#4f3fb0', '#cfc6ff', '#7dffc6', '#35b890', '#d3ffe9', '#6a5ae0', '#35c89a', '#3a2f86', '#c2ffe6', { hand: '#fff3dd' }),
  suit('#f5f3f1', '#b3b3c6', '#ffffff', '#d9283a', '#8c1426', '#ff7c77', '#d9283a', '#c9283a', '#26233a', '#d9283a'),
  suit('#6d8f45', '#3e5a2b', '#b7d47c', '#b9a05a', '#77632f', '#e6d59a', '#5f8a35', '#6a9a30', '#33402a', '#e8f5b8', { hand: '#fff3dd', sleeve: '#4d6b36' }),
]
const fourth: Suit[] = [
  suit('#c93a26', '#84201c', '#ff8b5c', '#2f8f5b', '#1a5640', '#7fd49a', '#c93a26', '#3a9a5a', '#3a1c1c', '#ffe3a6'),
  suit('#2f4a8f', '#1a2a5c', '#7fa4f0', '#1a1f33', '#10131f', '#ffe94a', '#2f63d0', '#ffe94a', '#161b30', '#ffe94a', { ...silver, hand: '#9fb0d4' }),
  suit('#ff8fb1', '#c64f80', '#ffd0dd', '#a02f6c', '#661a48', '#e070a8', '#e0528a', '#c03a78', '#5a2040', '#fff0f5', { hand: '#661a48' }),
  suit('#f0a62c', '#a9651a', '#ffdc86', '#fff3cf', '#d9b878', '#ffffff', '#c9741a', '#b86a14', '#5a3418', '#fff6da', { hand: '#fff3dd' }),
  suit('#f2efe6', '#b4afb5', '#ffffff', '#5b2a86', '#391757', '#8c55c0', '#7a3fb0', '#8a4ad0', '#3a2440', '#ffcf5a', { hand: '#ffffff' }),
  suit('#3c3558', '#211b36', '#7f72b0', '#57486f', '#33284a', '#9a86c0', '#8a3fd0', '#c060ff', '#191428', '#c9a0ff', { ...silver, hand: '#e9e0ff' }),
  suit('#4b3a8c', '#2a1f5a', '#9a86e6', '#c64fe0', '#7a2698', '#ffb0ff', '#9a3fd0', '#b050ff', '#1e1640', '#f0c8ff'),
  suit('#262c42', '#141829', '#59658f', '#d8dce8', '#8a92ab', '#ffffff', '#d9283a', '#e04a3a', '#0f1322', '#e8402f', { ...silver, hand: '#fff3dd', sleeve: '#a5202e' }),
]
export const suits: Suit[] = [...first, ...second, ...third, ...fourth]
if (suits.length !== LOOKS) throw Error('Every look needs its colours')
// Two couriers can trade elements at a shrine. Then the main cloth takes the colour of the element, and the rest stays.
const traded: [string, string, string][] = [
  ['#e9692a', '#a83a1a', '#ffb867'],
  ['#26a5c0', '#0f6384', '#96ecf2'],
]
const mixed = new Map<number, Suit>()
export function suitOf(code: number, dye = 0) {
  if (!dye) return suits[code]
  const id = code + LOOKS * dye
  let s = mixed.get(id)
  if (!s) {
    const [base, shade, light] = traded[dye - 1]
    mixed.set(id, (s = { ...suits[code], base, shade, light, sleeve: base }))
  }
  return s
}
