// Choosing things in the arena lobby the way a player does: open the page, press the card, wait until it is chosen.
const pages = { map: 'map', preset: 'rules', rounds: 'rules', seconds: 'rules', limit: 'rules', pool: 'rules' }
const card = (what, value) =>
  what === 'map' ? `.ar-maps button[data-map="${value}"]` : what === 'preset' ? `#preset${value}` : `#ar-${what}-${value}`
export async function choose(p, what, value) {
  await p.click('#tab-' + pages[what])
  await p.click(card(what, value))
  await p.waitForSelector(card(what, value) + '[aria-pressed=true]')
}
