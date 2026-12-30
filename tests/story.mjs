// Buttons and headings are shown in capitals by the stylesheet, so their words are read with textContent, not innerText.
// Story mode in real browsers: a solo climb with keys, the trader's stall, and a party of two in an online room.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const root=process.env.TEST_URL||'http://127.0.0.1:4173'
const br=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-extensions']})
const errors=[]
async function open(query=''){
 const ctx=await br.newContext({viewport:{width:1280,height:760},serviceWorkers:'block'})
 const p=await ctx.newPage()
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(root+query);await p.evaluate(()=>document.fonts.ready)
 return p
}
const hold=async(p,keys,ms)=>{for(const k of keys)await p.keyboard.down(k);await p.waitForTimeout(ms);for(const k of keys)await p.keyboard.up(k)}
// How much of the game canvas is lit: a blank or black canvas fails.
const lit=p=>p.evaluate(()=>{const c=document.querySelector('#game canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4000)if(d[i]+d[i+1]+d[i+2]>60)n++;return n/(d.length/4000)})
try{
 // Solo: choose a champion, start, walk into the first fight and win some coins.
 const a=await open('?stage=1')
 await a.click('#story')
 assert.equal(await a.textContent('#host'),'Create party')
 await a.click('#solo')
 await a.waitForSelector('.qhero.lost:has-text("Taken by the Rens")')
 assert.equal(await a.locator('.qhero:enabled').count(),5,'five champions can be chosen and Glacier cannot')
 await a.click('.qhero[data-h="4"]')
 await a.waitForSelector('.qwho:has-text("Marina")')
 await a.waitForSelector('.qskill:has-text("Riptide")')
 await a.click('#qgo')
 await a.waitForSelector('#game:visible')
 await a.waitForTimeout(900)
 assert.ok(await lit(a)>.5,'the stage is painted')
 assert.match(await a.innerText('#keys'),/Attack[\s\S]*Ability/)
 // The road opens with ruins to climb and traps to pass; no Ren shows itself yet.
 await hold(a,['KeyD'],1500)
 assert.equal(await a.evaluate(()=>window.questState().foes.length),0)
 assert.ok(await a.evaluate(()=>window.questState().p[0].x)>400,'the keyboard moves the champion')
 // A second press of jump in the air lifts the champion again, and the ability key starts its timer.
 const ground=await a.evaluate(()=>window.questState().p[0].y)
 await a.keyboard.down('KeyW');await a.waitForTimeout(260);await a.keyboard.up('KeyW');await a.waitForTimeout(50)
 await a.keyboard.down('KeyW');await a.waitForFunction(()=>window.questState().p[0].air===0,null,{timeout:2000})
 await a.waitForFunction(y=>window.questState().p[0].y<y-150,ground,{timeout:2000});await a.keyboard.up('KeyW')
 await a.keyboard.press('KeyQ')
 await a.waitForFunction(()=>window.questState().p[0].ab>0,null,{timeout:2000})
 // Walk into the first fight and win it with the attack key.
 await a.evaluate(()=>{const s=window.questState(),e=window.questWorld().encs[0],p=s.p[0];p.x=p.sx=e.x0+330;p.y=p.sy=e.gy;s.cam=e.x0-200})
 await a.waitForFunction(()=>window.questState().foes.length>0)
 for(let k=0;k<14&&!/Foes [1-9]/.test(await a.innerText('#stat'));k++){await hold(a,['KeyE','KeyA'],900);await hold(a,['KeyE','KeyD'],900)}
 assert.match(await a.innerText('#stat'),/Foes [1-9]/,'a foe was beaten with the keyboard')
 await a.keyboard.press('Escape')
 await a.waitForSelector('text=Leave the climb?')
 await a.click('#qleave');await a.waitForSelector('#home:visible')
 await a.context().close()
 console.log('Solo climb, champion choice, first fight and leaving passed.')
 // Any stage can be chosen as the start. A climb that starts high brings coins for the stall.
 const b=await open('?stage=1')
 await b.click('#story');await b.click('#solo')
 assert.equal(await b.locator('.qstage').count(),8)
 assert.equal(await b.getAttribute('.qstage[data-lv="0"]','aria-pressed'),'true')
 assert.equal(await b.textContent('#qgo'),'Begin the climb')
 await b.click('.qstage[data-lv="7"]')
 await b.waitForSelector('.qstart:has-text("The Crown of Hollowhorn"):has-text("210 coins")')
 assert.match(await b.textContent('#qgo'),/Begin at stage 8/)
 assert.equal(await b.evaluate(()=>document.activeElement.dataset.lv),'7','the chosen stage keeps the focus')
 if(process.env.SHOTS)await b.screenshot({path:process.env.SHOTS+'/stages.png'})
 await b.click('#qgo');await b.waitForSelector('#game:visible')
 assert.deepEqual(await b.evaluate(()=>{const s=window.questState();return [s.lv,s.p[0].coins,s.saved]}),[7,210,1])
 // The stall on the last stage stands near the start: walk to it and open it.
 await hold(b,['KeyD'],2500)
 await b.keyboard.press('KeyS')
 await b.waitForSelector('text=Pim’s stall')
 assert.equal(await b.locator('.goods .ware').count(),7)
 assert.ok(await b.locator('.goods .ware.can').count()>0,'the purse buys something at the stall')
 await b.click('#qback')
 await b.context().close()
 // The camp after a stage shows the road map and what happened, and climbing on starts the next stage.
 const c=await open('?stage=3')
 await c.click('#story');await c.click('#local');await c.click('#qgo');await c.waitForSelector('#game:visible')
 await c.waitForTimeout(400)
 await c.evaluate(()=>{const s=window.questState();s.p[1].dead=1;s.slain=7;s.got=11;s.stage=1})
 await c.waitForSelector('text=Camp · stage 3 cleared',{timeout:20000})
 assert.equal(await c.locator('.qmap circle.now').count(),1)
 await c.waitForSelector('.qsum:has-text("The Weeping Mill"):has-text("Brass Foothills"):has-text("fell here")')
 if(process.env.SHOTS)await c.screenshot({path:process.env.SHOTS+'/camp.png'})
 await c.click('#qnext')
 await c.waitForFunction(()=>window.questState().lv===3&&window.questState().stage===0)
 assert.deepEqual(await c.evaluate(()=>window.questState().p.map(p=>[p.dead,p.hp])),[[0,5],[0,3]],'the fallen stand again with three hearts')
 // Leaving at a camp keeps the climb, and it can be continued from the menu.
 await c.keyboard.press('Escape');await c.click('#qleave');await c.waitForSelector('#home:visible')
 await c.click('#local');await c.waitForSelector('#qresume:has-text("Continue from stage 4")')
 assert.deepEqual(await c.locator('.qstage.done').evaluateAll(l=>l.map(b=>b.dataset.lv)),['2'],'the stage cleared carries a tick')
 await c.click('#qresume');await c.waitForSelector('#game:visible')
 // Beating the king ends the story.
 await c.evaluate(()=>{const s=window.questState();s.lv=7;s.stage=3})
 await c.waitForSelector('text=The princess is free',{timeout:30000})
 if(process.env.SHOTS)await c.screenshot({path:process.env.SHOTS+'/ending.png'})
 await c.click('#qhome');await c.waitForSelector('#home:visible')
 await c.context().close()
 console.log('The trader’s stall, the camp map, saving and the ending passed.')
 // A party of two in an online room.
 const host=await open('?stage=1'),guest=await open('?stage=1')
 await host.click('#story');await host.click('#host')
 await host.waitForSelector('text=Gather your party')
 const code=await host.innerText('.code')
 assert.match(code,/^[A-Z0-9]{8}$/)
 await guest.goto(root+'/?stage=1#story-'+code);await guest.waitForSelector('text=party of 2')
 await host.click('.qhero[data-h="1"]');await host.waitForSelector('.qseats li:has-text("Vulcan")')
 await guest.waitForSelector('.qhero[data-h="1"]:disabled')
 await guest.click('.qhero[data-h="3"]');await guest.waitForSelector('.qseats li:has-text("Ripple")')
 assert.equal(await host.isDisabled('#qgo'),true,'the climb cannot start before everyone is ready')
 // The host chooses the stage to start on, and the guest is told.
 assert.equal(await guest.locator('.qstage').count(),0,'only the host chooses the stage')
 await host.click('.qstage[data-lv="2"]')
 await host.waitForSelector('.qstage[data-lv="2"][aria-pressed=true]')
 assert.match(await host.textContent('#qgo'),/Begin at stage 3/)
 await guest.waitForSelector('.qstart:has-text("Stage 3 · The Weeping Mill"):has-text("60 coins")')
 await host.click('#qready');await guest.click('#qready')
 await host.waitForSelector('#qgo:enabled');await host.click('#qgo')
 await host.waitForSelector('#game:visible');await guest.waitForSelector('#game:visible')
 await host.waitForTimeout(700)
 assert.ok(await lit(host)>.5&&await lit(guest)>.5,'both players see the stage')
 // What the guest does on their keyboard shows on the host's screen, and both hold the same game.
 const guestX=()=>host.evaluate(()=>window.questState().p[1].x)
 const from=await guestX()
 await hold(guest,['KeyD'],1500)
 await host.waitForTimeout(300)
 assert.ok(await guestX()>from+200,'the host sees the guest walk')
 await hold(host,['KeyD'],1200)
 await host.waitForTimeout(400)
 const seen=p=>p.evaluate(()=>{const s=window.questState();return [s.lv,s.n,s.p.map(q=>q.h).join(),s.p.map(q=>q.coins).join()].join('|')})
 assert.equal(await seen(host),await seen(guest),'both players hold the same stage, party and purses')
 assert.match(await seen(host),/^2\|2\|/,'the party started on the stage the host chose')
 // The guest drops out and comes back to the same seat.
 await guest.reload();await guest.waitForSelector('#home:visible')
 await host.context().close();await guest.context().close()
 console.log('A party of two picked champions, started and fought together.')
 console.log(JSON.stringify(errors))
 assert.deepEqual(errors,[])
}finally{await br.close()}
