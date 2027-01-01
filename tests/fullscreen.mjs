import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const br = await chromium.launch({channel:'chrome',headless:true})
try {
 const p=await br.newPage({serviceWorkers:'block',viewport:{width:1280,height:720}})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('pageerror', e=>errors.push(e.message))
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 for(const [mode,steps] of Object.entries({arena:['local','ar-solo','ar-start'],story:['solo','qgo'],coop:['solo','go'],race:['local','go']})){
  await p.goto((process.env.TEST_URL||'http://127.0.0.1:4173')+'/?stage=1')
  await p.setViewportSize({width:1280,height:720})
  if(mode==='arena'){
   if (await p.locator('html').getAttribute('lang') !== 'ar') await p.click('#language')
   await p.waitForSelector('html[lang=ar]')
   await p.click('#screen')
   await p.waitForFunction(()=>!!document.fullscreenElement)
   await shot('home')
   await p.keyboard.press('Alt+Enter')
   await p.waitForFunction(()=>!document.fullscreenElement)
   await p.click('#settings')
   await p.click('#screenOption')
   await p.waitForFunction(()=>!!document.fullscreenElement)
   await p.click('#ok')
  }
  for(const id of [mode,...steps])await p.click('#'+id)
  await p.waitForSelector('#game:visible')
  await p.waitForTimeout(mode==='arena'?4200:850)
  for(const [width,height] of [[1280,720],[1440,900],[1680,720],[844,390]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(150)
   const box=await p.locator('#game canvas').boundingBox()
   assert.deepEqual(box,{x:0,y:0,width,height})
   assert.equal(await p.locator('#game canvas').evaluate(c=>getComputedStyle(c).objectFit),'fill')
   if(width===1280 || mode==='arena')await shot(mode+width)
  }
  console.log(mode,'fills four viewports')
 }
 assert.deepEqual(errors,[])
} finally {await br.close()}
