// Standalone benchmark scenes don't boot main.ts. Use the same built CSS and
// wait for real font shaping before the timed frames, just like the full client.
export async function useArabic(page, root, moduleName) {
  if (process.env.TEST_LANGUAGE !== 'ar') return
  const html = await (await fetch(root)).text()
  const path = html.match(/href="([^"]+\.css)"/)?.[1]
  if (!path) throw Error('No built stylesheet found')
  await page.addStyleTag({ url: new URL(path, root).href })
  await page.evaluate(async (name) => {
    window[name].setLanguage('ar')
    const loaded = await document.fonts.load('700 20px "Tide Arabic"')
    if (!loaded.length) throw Error('Missing Arabic UI font')
  }, moduleName)
}
