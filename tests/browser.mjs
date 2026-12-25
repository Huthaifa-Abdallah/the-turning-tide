import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const root=process.env.TEST_URL||'http://127.0.0.1:4173'
const br=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-extensions','--disable-background-networking','--renderer-process-limit=2','--js-flags=--max-old-space-size=96']})
const errors=[]
async function open(){
 const p=await br.newPage({viewport:{width:1140,height:700}})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(11000)
 return p
}
const shot=async(p,name)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'}).catch(e=>console.log(e.message))}
try{
 const a=await open(),b=await open()
 await a.goto(root);await a.evaluate(()=>document.fonts.ready)
 await shot(a,'home')
 await a.click('#settings')
 await a.locator('#music').fill('12');await a.check('#stats')
 await a.click('#ok')
 await a.click('#local');await a.locator('.hero:nth-child(2) span').first().click()
 await a.fill('#nickname0','Nova');await shot(a,'picker')
 await a.click('#go');await a.waitForTimeout(700)
 await shot(a,'game')
 await a.click('#quit');await a.click('#exit')
 if(process.env.SHOTS)for(const n of [3,7,11,19,20,21]){
  await a.click('#local');await a.selectOption('#level',String(n));await a.click('#go')
  await a.waitForTimeout(380);await shot(a,'stage'+n);await a.click('#quit');await a.click('#exit')
 }
 await a.click('#race');await a.click('#local');await a.selectOption('#level','18');await a.click('#go')
 await a.waitForTimeout(3450);await shot(a,'race');await a.click('#quit');await a.click('#exit')
 await a.click('#arena');await shot(a,'arenaMenu')
 await a.click('#local');await a.selectOption('#level','24');await a.click('#go')
 await a.waitForTimeout(3350);await a.keyboard.down('e');await a.waitForTimeout(300);await shot(a,'arena');await a.keyboard.up('e')
 await a.click('#quit');await a.click('#exit')
 await a.click('#coop')
 await a.click('#host')
 const code=await a.innerText('.code')
 await shot(a,'lobby')
 await a.click('#edit');await a.fill('#nickname0','Empress');await a.click('#saveHero')
 await b.goto(root+'/#'+code);await b.click('#enter')
 await a.waitForSelector('#ready:enabled');await b.waitForSelector('text=Empress')
 await a.selectOption('#level','2')
 await b.waitForSelector('text=Borrowed Weather')
 await a.click('#ready');await b.click('#ready')
 await Promise.all([a,b].map(p=>p.waitForSelector('#game:visible')))
 await a.keyboard.down('d');await a.waitForTimeout(460);await a.keyboard.up('d')
 await a.waitForTimeout(350)
 await shot(a,'online')
 console.log('Two players connected');await b.reload()
 await b.waitForSelector('#game:visible')
 await a.waitForSelector('#game:visible')
 await a.waitForTimeout(300)
 console.log('Reconnected');await a.keyboard.press('r')
 await b.waitForSelector('text=Partner wants to restart')
 await b.keyboard.press('r')
 await Promise.all([a,b].map(p=>p.waitForSelector('text=Try 2')))
 await a.click('#quit');await a.click('#exit')
 await b.waitForSelector('text=Partner offline')
 await b.click('#leave')
 await a.click('#arena');await a.click('#host')
 const arenaCode=await a.innerText('.code')
 let guestRoot=root
 if(process.env.GUEST_URL){
  await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.invitation=value}}}))
  await a.click('#copy')
  await a.waitForSelector('text=Link copied')
  const invitation=await a.evaluate(()=>window.invitation)
  assert.equal(invitation,process.env.GUEST_URL+'/#'+arenaCode)
  guestRoot=process.env.GUEST_URL
  console.log('Verified local host invitation links to public guest room')
 }
 await b.goto(guestRoot+'/#'+arenaCode);await b.click('#enter')
 await a.waitForSelector('#ready:enabled')
 await a.click('#ready');await b.click('#ready')
 await a.waitForSelector('#game:visible');await b.waitForSelector('#game:visible')
 await a.keyboard.down('e')
 await a.waitForTimeout(4000);await shot(a,'duel')
 await Promise.all([a,b].map(p=>p.waitForSelector('text=Empress wins',{timeout:34000})))
 await a.keyboard.up('e')
 await shot(a,'results')
 await a.click('#next');await b.click('#next')
 await Promise.all([a,b].map(p=>p.waitForSelector('#title:has-text("Crossfire")')))
 console.log('Two Chrome players completed a laser match with identical results and went to Crossfire.')
 assert.deepEqual(errors,[])
 console.log('Local, private lobby, chamber selection, online start, refresh, joint reset and disconnect passed.')
}finally{console.log(errors);await br.close()}


